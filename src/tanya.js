// Tanya Kitab: pertanyaan pembaca dipahami dulu maksudnya, lalu dicocokkan dengan paragraf terjemah SEMUA kitab.
// Hasil utama = kutipan kitab apa adanya (Arab + terjemah + halaman flipbook). Ringkasan AI di atas kutipan, hanya dari kutipan itu.
//
//   Data teks : /tanya/data/daftar.json, /tanya/data/<slug>/pNNN.json (20 unit per berkas), <slug>/teks.json (yang divektorkan)
//   Vektor    : bge-m3 (Workers AI), 1 bit per dimensi (128 byte per potongan)
//               KV TANYA "b:<slug>:<i>" = satu bagian, "semua" = gabungan (lihat indeks)
//   Topik     : judul bab › sub-bab tiap kitab + padanan kata awam (LLM), vektor int8; KV "tk:<slug>", "topik", "topik-m"
//   Mencari   : 1) pahami pertanyaan (LLM → maksud baku, istilah kitab, istilah Arab, bidang, dugaan bunyi teks)
//               2) vektor pertanyaan + maksud + dugaan  3) skor topik (bab yang paling sesuai mendapat dorongan)
//               4) pindai semua paragraf  5) reranker + kecocokan istilah/Arab → saring yang benar-benar berkaitan
//   Indeks    : GET /api/tanya/indeks?no=0..N-1 lalu ?gabung ; GET /api/tanya/topik?no=0..K-1 (ulang sampai "sudah") lalu ?gabung
//   Ringkasan : /api/tanya/ringkas — tiap kalimat wajib menyebut kutipan + bukti yang disalin persis; bukti dicocokkan tanpa AI,
//               lalu pemeriksa AI membuang kalimat yang tidak didukung; bila banyak yang dibuang, diulang dengan model berikutnya.
//   Arsip     : KV "arsip-v"/"arsip-m"/"ad:<hash>" — jawaban yang lolos pemeriksaan dipakai lagi untuk pertanyaan yang maknanya sama.
//   Luar      : /api/tanya/luar — bila koleksi tidak menjawab tegas: halaman fikih Syafi'i dari api.turath.io, ibarat dicocokkan huruf demi huruf.
//   Otomatis  : saat /api/tanya/daftar dibuka (paling sering tiap 15 menit) otomatis() berjalan: kitab baru di daftar.json diindeks + dipetakan topiknya tanpa langkah manual.
//   Model     : src/tanya-llm.js — Claude (bila ANTHROPIC_API_KEY ada) → Gemini → Groq → Workers AI; log ke D1 "tanya_ai".
//   Uji mutu  : tanya/uji.json (pertanyaan + pola bab yang diharapkan), jalankan di /tanya/uji

const EMB = '@cf/baai/bge-m3';
const RR = '@cf/baai/bge-reranker-base';
const DIM = 1024, NB = 128;
const BATAS = { padat: 0.60, rr: 0.03, gabung: 0.62 }; // ambang "berkaitan" (lihat fungsi nilai)

import { llm, ambilJSON } from './tanya-llm.js';
import { arNorm } from './tanya-periksa.js';
import { bukanPertanyaan, kunciFrasa } from './tanya-kunci.js';
import { cariIbarat, simpanDraf, adaDraf, drafAktif, drafDisetujui, pakaiHariIni } from './tanya-draf.js';
import { petaAktif, apiPeta, otoPeta, cariDenganPeta, ringkasDenganPeta, simpulFrasa, hasilBaku, bentukKutipan, akarSimpul, pilihMasalah, daftarLepas, jawabanButir } from './tanya-peta.js';

const json = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...h } });

async function aset(env, url, path) {
  const r = await env.ASSETS.fetch(new Request(new URL(path, url.origin)));
  if (!r.ok) throw new Error('aset ' + path + ' ' + r.status);
  return r.json();
}

let DAF = null, DAF_T = 0;
async function daftar(env, url) {
  if (DAF && Date.now() - DAF_T < 300000) return DAF;
  DAF = await aset(env, url, '/tanya/data/daftar.json'); DAF_T = Date.now();
  return DAF;
}

async function benam(env, teks) {
  const r = await env.AI.run(EMB, { text: teks });
  return r.data;
}

function bit(vs) { // float[][] -> Uint8Array k×128
  const out = new Uint8Array(vs.length * NB);
  vs.forEach((x, i) => {
    const o = i * NB;
    for (let t = 0; t < DIM; t++) if (x[t] > 0) out[o + (t >> 3)] |= 1 << (t & 7);
  });
  return out;
}

// ---------- mengindeks ----------
// ?no=i  : kerjakan bagian ke-i (urutan daftar), dilewati bila versinya sudah sama
// ?gabung : bangun blok "semua" dari semua bagian
// tanpa parameter: laporan jumlah bagian
async function indeks(env, url) {
  const D = await daftar(env, url);
  const semuaBag = [];
  for (const k of D.kitab) k.bag.forEach((b, i) => semuaBag.push({ k, i, b, key: `b:${k.slug}:${i}` }));
  const no = url.searchParams.get('no');
  if (no !== null) {
    const x = semuaBag[+no];
    if (!x) return json({ galat: 'tidak ada bagian ' + no }, 404);
    const { k, b, key } = x;
    const lama = await env.TANYA.getWithMetadata(key, { type: 'stream' });
    if (lama.value) await lama.value.cancel();
    if (lama.metadata && lama.metadata.versi === k.versi) return json({ no: +no, key, status: 'sudah' }, 200, { 'cache-control': 'no-store' });
    const teks = (await aset(env, url, `/tanya/data/${k.slug}/teks.json`)).slice(b[0], b[1]);
    const n = teks.length, B = 50, vek = new Array(n);
    for (let i = 0; i < n; i += B * 4) { // 4 permintaan sekaligus
      const tugas = [];
      for (let j = i; j < Math.min(n, i + B * 4); j += B) tugas.push(benam(env, teks.slice(j, j + B).map(x => x[1])).then(d => d.forEach((v, z) => { vek[j + z] = v; })));
      await Promise.all(tugas);
    }
    const buf = new Uint8Array(n * NB + n * 2);
    buf.set(bit(vek), 0);
    const u = new Uint16Array(buf.buffer, n * NB, n);
    teks.forEach((x, i) => { u[i] = x[0]; });
    await env.TANYA.put(key, buf, { metadata: { versi: k.versi } });
    return json({ no: +no, key, status: 'diindeks', n }, 200, { 'cache-control': 'no-store' });
  }
  if (!url.searchParams.has('gabung')) return json({ bagian: semuaBag.length, versi: D.versi }, 200, { 'cache-control': 'no-store' });
  const ada = new Map(); let cursor;
  do {
    const l = await env.TANYA.list({ prefix: 'b:', cursor });
    for (const k of l.keys) ada.set(k.name, k.metadata && k.metadata.versi);
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);

  const s = await env.TANYA.getWithMetadata('semua', { type: 'stream' });
  if (s.value) await s.value.cancel();

  // gabungkan semua bagian menjadi satu blok
  const bagian = [], kepala = [];
  let N = 0;
  for (const k of D.kitab) {
    let nk = 0;
    for (let i = 0; i < k.bag.length; i++) {
      const g = await env.TANYA.getWithMetadata(`b:${k.slug}:${i}`, { type: 'arrayBuffer' });
      if (!g.value || !g.metadata || g.metadata.versi !== k.versi) return json({ galat: 'bagian belum siap', key: `b:${k.slug}:${i}` }, 409, { 'cache-control': 'no-store' });
      const v = new Uint8Array(g.value);
      const n = v.length / (NB + 2); bagian.push({ v, n }); nk += n;
    }
    kepala.push({ slug: k.slug, nv: nk }); N += nk;
  }
  const h = new TextEncoder().encode(JSON.stringify({ versi: D.versi, k: kepala }));
  const hp = 4 + h.length + ((4 - ((4 + h.length) % 4)) % 4);
  const out = new Uint8Array(hp + N * NB + N * 2);
  new DataView(out.buffer).setUint32(0, h.length, true);
  out.set(h, 4);
  let o = 0;
  for (const { v, n } of bagian) {
    out.set(v.subarray(0, n * NB), hp + o * NB);
    out.set(v.subarray(n * NB), hp + N * NB + o * 2);
    o += n;
  }
  await env.TANYA.put('semua', out, { metadata: { versi: D.versi, n: N } });
  // bersihkan kunci lama
  const sah = new Set(D.kitab.flatMap(k => k.bag.map((_, i) => `b:${k.slug}:${i}`)));
  for (const key of ada.keys()) if (!sah.has(key)) await env.TANYA.delete(key);
  const lama = await env.TANYA.list({ prefix: 'vek:' });
  for (const k of lama.keys) await env.TANYA.delete(k.name);
  return json({ selesai: true, digabung: N, versi: D.versi }, 200, { 'cache-control': 'no-store' });
}

// ---------- blok vektor gabungan ----------
let SEM = null;
async function semua(env) {
  if (SEM && Date.now() - SEM.t < 600000) return SEM;
  const buf = await env.TANYA.get('semua', { type: 'arrayBuffer', cacheTtl: 3600 });
  if (!buf) return null;
  const hl = new DataView(buf).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const hp = 4 + hl + ((4 - ((4 + hl) % 4)) % 4);
  let N = 0; const pos = {};
  for (const k of h.k) { pos[k.slug] = [N, N + k.nv]; N += k.nv; }
  SEM = { versi: h.versi, kepala: h.k, pos, N, bit: new Uint8Array(buf, hp, N * NB), unit: new Uint16Array(buf, hp + N * NB, N), t: Date.now() };
  return SEM;
}

// ---------- teks: normalisasi & kecocokan kata ----------
const HENTI = new Set('apa apakah bagaimana gimana mengapa kenapa siapa kapan dimana mana berapa yang dan atau di ke dari dalam pada untuk dengan itu ini adalah ialah tentang hukum hukumnya boleh bolehkah tidak bukan jika kalau bila maka saja seperti oleh kepada bagi para sang orang ada menurut kitab dalil cara apabila sebuah suatu agar supaya juga lagi sudah belum akan bisa dapat harus wajib sunah saya aku kami kita dia mereka nya gak nggak enggak dong sih kok tolong mohon jelaskan'.split(' '));
const lat = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`ʿʾ]/g, '');
function kata(t) {
  return [...new Set(lat(t).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !HENTI.has(w)))];
}
function cocokKata(qk, teks) {
  if (!qk.length) return 0;
  const t = ' ' + lat(teks) + ' ';
  let n = 0;
  for (const w of qk) if (t.includes(w)) n++;
  return n / qk.length;
}
// istilah berupa frasa: dihitung cocok bila semua kata pentingnya ada
function cocokFrasa(fr, teks) {
  if (!fr.length) return 0;
  const t = ' ' + lat(teks).replace(/[^a-z0-9]+/g, ' ') + ' ';
  let n = 0;
  for (const f of fr) { const w = kata(f); if (w.length && w.every(x => t.includes(x))) n++; }
  return n / fr.length;
}

function cocokArab(ar, teks) {
  if (!ar.length || !teks) return 0;
  const t = arNorm(teks);
  let n = 0;
  for (const a of ar) { const x = arNorm(a).replace(/^ال/, '').trim(); if (x.length > 1 && t.includes(x)) n++; }
  return n / ar.length;
}

async function hashKunci(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}

// ---------- memahami pertanyaan ----------
const SIS_PAHAM = `Anda membantu mesin pencari kitab Arab klasik (fikih Syafi'i, akidah Asy'ari, tasawuf al-Ghazali, hadis, sirah, adab menuntut ilmu, nahwu) beserta terjemah Indonesianya.
Pembaca sering bertanya dengan bahasa sehari-hari. Ubahlah pertanyaannya menjadi bahan pencarian yang memakai bahasa dan istilah kitab.
Contoh: "kentut waktu shalat" berarti hadats kecil, keluar angin dari dubur, yang membatalkan wudhu dan shalat; "istri tidak mau melayani suami" berarti nusyuz; "air bekas wudhu" berarti air musta'mal; "orang tua melarang mondok" berarti izin orang tua dalam menuntut ilmu dan berbakti kepada orang tua.

Balas HANYA dengan JSON:
{"ulang": "pertanyaan baku yang lengkap dan jelas maksudnya, dengan istilah kitab",
 "istilah": ["3-8 istilah atau nama pembahasan dalam bahasa Indonesia sebagaimana judul bab kitab, mis. 'pembatal wudhu', 'sujud sahwi'"],
 "arab": ["2-5 istilah Arab kunci tanpa harakat, mis. 'نواقض الوضوء'"],
 "bidang": "salah satu: Fikih, Tauhid, Tasawuf, Hadis, Sirah, Adab Ilmu, Nahwu; kosongkan bila ragu",
 "dugaan": "1-2 kalimat yang kira-kira berbunyi seperti terjemah teks kitab yang membahas hal ini (untuk pencarian saja, bukan jawaban)",
 "lanjutan": true/false,
 "langsung": true/false,
 "premis": true/false,
 "luar": ["3-5 frasa Arab pendek (1-3 kata, tanpa harakat) yang benar-benar dipakai ulama fikih untuk masalah ini, dari yang paling khusus; untuk benda baru pakai sebutan ulama belakangan, mis. rokok: 'شرب الدخان', 'التنباك', 'التتن'; bekerja jarak jauh lewat pesan: 'الكتابة كناية'"]}
"langsung" = false bila persoalan spesifiknya (benda, teknologi, atau praktik modern seperti rokok, telepon genggam, game, bank, asuransi, vaksin) belum ada di zaman para pengarang kitab klasik sehingga tidak mungkin dibahas secara langsung; selain itu true.
Bila ada "Pertanyaan sebelumnya" dan pertanyaan baru adalah kelanjutannya (mis. "kalau perempuan bagaimana?"), lengkapi maksudnya dengan konteks itu dan isi lanjutan=true; bila tidak berkaitan, abaikan pertanyaan sebelumnya.
"premis" = true bila pertanyaan sudah memuat pernyataan yang dinisbatkan kepada kitab atau ulama (mis. "kitab X menyebutkan Y, di halaman berapa?"). Pernyataan itu BELUM TENTU BENAR: jangan membenarkannya. Jadikan "ulang" pertanyaan netral tentang hukumnya, mis. "apakah Y membatalkan wudhu".
Jangan memberi fatwa. Istilah harus umum dipakai dalam kitab, bukan istilah modern yang tidak ada di kitab.`;

async function pahami(env, q, sebelum, ctx) {
  const kv = 'p4:' + await hashKunci(q.toLowerCase() + '|' + (sebelum || '').toLowerCase());
  const ada = await env.TANYA.get(kv, { type: 'json', cacheTtl: 86400 });
  if (ada) return ada;
  try {
    const o = await llm(env, {
      sistem: SIS_PAHAM, tingkat: 'cepat', tahap: 'paham', json: true, maks: 900, suhu: 0.2, waktu: 9000,
      pesan: (sebelum ? `Pertanyaan sebelumnya: ${sebelum}\n` : '') + `Pertanyaan: ${q}`,
      cek: t => { const j = ambilJSON(t); return !!(j && typeof j.ulang === 'string'); },
    }, ctx);
    const j = ambilJSON(o.teks);
    const arr = (x, n) => (Array.isArray(x) ? x : []).map(s => String(s).trim()).filter(Boolean).slice(0, n);
    const p = {
      ulang: String(j.ulang || q).slice(0, 300), istilah: arr(j.istilah, 8), arab: arr(j.arab, 5),
      premis: j.premis === true, luar: arr(j.luar, 5), bidang: String(j.bidang || '').trim(), dugaan: String(j.dugaan || '').slice(0, 400), lanjutan: !!j.lanjutan, langsung: j.langsung !== false, model: o.model,
    };
    await env.TANYA.put(kv, JSON.stringify(p), { expirationTtl: 90 * 86400 });
    return p;
  } catch (e) { return null; }
}

// ---------- peta topik (judul bab › sub-bab semua kitab) ----------
// Dibangun dari baris pertama teks.json ("Judul · Bab · Sub") — otomatis ikut kitab baru.
//   GET /api/tanya/topik            → jumlah kitab
//   GET /api/tanya/topik?no=i       → kitab ke-i: padanan kata (LLM) + vektor judul, KV "tk:<slug>"
//   GET /api/tanya/topik?gabung     → gabungkan ke KV "topik" (vektor int8) + "topik-m" (meta)
const POTONG = 60;
const SIS_TOPIK = `Anda menyusun indeks kitab Arab klasik (terjemah Indonesia) agar mudah dicari orang awam.
Untuk setiap judul pembahasan, tuliskan padanan pencarian: istilah kitab yang semakna, istilah Arabnya dalam huruf Latin, kata-kata sehari-hari yang dipakai orang awam, dan bentuk pertanyaan singkat yang biasa diajukan. 6-12 frasa pendek, dipisah koma, dalam satu string.
Contoh: "Pembatal Wudhu" → "hal yang membatalkan wudhu, nawaqidh al-wudhu, batal wudhu, kentut, buang angin, buang air, tidur, menyentuh lawan jenis, menyentuh kemaluan, hilang akal, apakah wudhu batal".
Balas HANYA dengan JSON {"p": ["padanan judul 1", "padanan judul 2", ...]} dengan urutan dan jumlah persis sama dengan daftar judul.`;

function judulTopik(k, baris) {
  const b = baris.split('\n')[0].split(' · ').map(x => x.trim()).filter(Boolean);
  b.shift(); // nama kitab/seri
  return b.join(' › ');
}

async function topikKitab(env, url, D, no) {
  const k = D.kitab[no];
  if (!k) return json({ galat: 'tidak ada kitab ' + no }, 404);
  const key = 'tk:' + k.slug;
  const lama = await env.TANYA.get(key, { type: 'json' });
  if (lama && lama.versi === k.versi && lama.lengkap && !url.searchParams.has('ulang')) { await env.TANYA.put('tkv:' + k.slug, k.versi); return json({ no, slug: k.slug, status: 'sudah', nt: lama.t.length }, 200, { 'cache-control': 'no-store' }); }
  const teks = await aset(env, url, `/tanya/data/${k.slug}/teks.json`);
  const idx = new Map(), t = [], um = [];
  for (const [u, x] of teks) {
    const j = judulTopik(k, x);
    if (!idx.has(j)) { idx.set(j, t.length); t.push(j); }
    um.push([u, idx.get(j)]);
  }
  // padanan kata per potongan, disimpan agar ulangan tidak meminta lagi
  const syn = new Array(t.length).fill('');
  let lengkap = true, minta = 0;
  for (let c = 0; c < t.length; c += POTONG) {
    const ck = `ts:${k.slug}:${k.versi}:${c}`;
    let p = await env.TANYA.get(ck, { type: 'json' });
    if (!p && minta >= 2) { lengkap = false; continue; } // 2 permintaan LLM per panggilan agar tidak melampaui batas per menit
    if (!p) {
      minta++;
      const bag = t.slice(c, c + POTONG);
      try {
        const o = await llm(env, {
          sistem: SIS_TOPIK, tingkat: 'cepat', tahap: 'topik', json: true, maks: 8000, suhu: 0.2, waktu: 60000,
          pesan: `Kitab: ${k.judul} (bidang ${k.bidang})\nDaftar judul:\n` + bag.map((x, i) => `${i + 1}. ${x || k.judul}`).join('\n'),
          cek: s => { const j = ambilJSON(s); return !!(j && Array.isArray(j.p) && j.p.length === bag.length); },
        });
        p = ambilJSON(o.teks).p.map(x => String(x).slice(0, 400));
        await env.TANYA.put(ck, JSON.stringify(p), { expirationTtl: 365 * 86400 });
      } catch (e) { p = null; lengkap = false; }
    }
    if (p) p.forEach((s, i) => { syn[c + i] = s; });
  }
  if (!lengkap && !url.searchParams.has('paksa')) return json({ no, slug: k.slug, status: 'lanjut', nt: t.length }, 200, { 'cache-control': 'no-store' });
  // vektor: judul kitab + jalur bab + padanan
  const isi = t.map((j, i) => `${k.judul}${j ? ' — ' + j : ''}. ${syn[i]}`.slice(0, 1500));
  const v = [];
  for (let i = 0; i < isi.length; i += 50) v.push(...await benam(env, isi.slice(i, i + 50)));
  const q8 = new Int8Array(t.length * DIM), sk = new Float32Array(t.length);
  v.forEach((x, i) => {
    let m = 0; for (let d = 0; d < DIM; d++) m = Math.max(m, Math.abs(x[d]));
    let nn = 0; for (let d = 0; d < DIM; d++) nn += x[d] * x[d];
    m = m || 1; sk[i] = m / 127 / Math.sqrt(nn || 1);
    for (let d = 0; d < DIM; d++) q8[i * DIM + d] = Math.round(x[d] / m * 127);
  });
  const b64 = a => { let s = ''; const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  await env.TANYA.put(key, JSON.stringify({ versi: k.versi, lengkap, t, syn, um, v: b64(q8), s: b64(sk) }));
  if (lengkap) await env.TANYA.put('tkv:' + k.slug, k.versi);
  return json({ no, slug: k.slug, status: 'diindeks', nt: t.length, lengkap }, 200, { 'cache-control': 'no-store' });
}

async function topikGabung(env, D) {
  const ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const S = await semua(env);
  if (!S || S.versi !== D.versi) return json({ galat: 'indeks paragraf belum digabung untuk versi ini' }, 409, { 'cache-control': 'no-store' });
  const meta = { versi: D.versi, t: [], r: {} }, vs = [], tv = new Int16Array(S.N).fill(-1);
  for (const k of D.kitab) {
    const x = await env.TANYA.get('tk:' + k.slug, { type: 'json' });
    if (!x || x.versi !== k.versi) return json({ galat: 'topik belum siap', slug: k.slug }, 409, { 'cache-control': 'no-store' });
    const t0 = meta.t.length;
    x.t.forEach((j, i) => meta.t.push([k.slug, j, x.syn[i] || '']));
    meta.r[k.slug] = [t0, meta.t.length];
    let mx = 0; for (const [u] of x.um) mx = Math.max(mx, u);
    const arr = new Int32Array(mx + 1).fill(-1);
    for (const [u, ti] of x.um) arr[u] = t0 + ti;
    const r = S.pos[k.slug];
    if (r) for (let i = r[0]; i < r[1]; i++) { const u = S.unit[i]; if (u < arr.length) tv[i] = arr[u]; }
    vs.push(new Int8Array(ub(x.v).buffer));
  }
  const n = meta.t.length;
  // 1 bit per dimensi (tanda), sama seperti vektor paragraf → hemat CPU
  const out = new Uint8Array(n * NB + S.N * 2);
  out.set(new Uint8Array(tv.buffer), n * NB);
  let o = 0;
  for (const v of vs) { const m = v.length / DIM; for (let i = 0; i < m; i++, o++) for (let d = 0; d < DIM; d++) if (v[i * DIM + d] > 0) out[o * NB + (d >> 3)] |= 1 << (d & 7); }
  await env.TANYA.put('topik', out, { metadata: { versi: D.versi, n, N: S.N } });
  await env.TANYA.put('topik-m', JSON.stringify(meta));
  TOP = null;
  return json({ selesai: true, topik: n, versi: D.versi }, 200, { 'cache-control': 'no-store' });
}

let TOP = null;
async function topik(env) {
  if (TOP && Date.now() - TOP.w < 600000) return TOP;
  const [b, m, S] = await Promise.all([env.TANYA.get('topik', { type: 'arrayBuffer', cacheTtl: 3600 }), env.TANYA.get('topik-m', { type: 'json', cacheTtl: 3600 }), semua(env)]);
  if (!b || !m || !S || m.versi !== S.versi) return null;
  const n = m.t.length;
  if (b.byteLength !== n * NB + S.N * 2) return null;
  TOP = { n, bit: new Uint8Array(b, 0, n * NB), tv: new Int16Array(b, n * NB, S.N), t: m.t, r: m.r, w: Date.now() };
  return TOP;
}

// ---------- mencari ----------
function saring(D, sp) {
  const bid = (sp.get('bidang') || '').split(',').filter(Boolean);
  const grp = (sp.get('grup') || '').split(',').filter(Boolean);
  const kit = (sp.get('kitab') || '').split(',').filter(Boolean);
  return D.kitab.filter(k => (!bid.length || bid.includes(k.bidang)) && (!grp.length || grp.includes(k.grup)) && (!kit.length || kit.includes(k.slug)));
}
function normal(v) { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return v.map(x => x / n); }
function tabel(qv) { // 128 × 256: jumlah ±q untuk tiap nilai byte
  const T = new Float32Array(NB * 256);
  for (let b = 0; b < NB; b++) {
    const o = b * 256; let s0 = 0;
    for (let j = 0; j < 8; j++) s0 -= qv[b * 8 + j];
    T[o] = s0;
    for (let v = 1; v < 256; v++) { const lo = v & -v; T[o + v] = T[o + (v ^ lo)] + 2 * qv[b * 8 + (31 - Math.clz32(lo))]; }
  }
  return T;
}

// ---------- pembatas per pengunjung (docs/POHON.md §11) ----------
// env.IP diisi tanya(); panel admin dan pekerjaan latar tidak memilikinya, jadi tidak dibatasi. Bila pembatasnya sendiri galat, pembaca tetap dilayani.
const PESAN_LAJU = 'Terlalu banyak pertanyaan dalam waktu singkat. Tunggu sekitar satu menit, lalu coba lagi.';
async function lajuPenuh(env) {
  if (!env.LAJU || !env.IP) return false;
  try { return !(await env.LAJU.limit({ key: 'tanya:' + env.IP })).success; } catch (e) { return false; }
}
// draf memakai kuota model terkecil: paling banyak DRAF_PER_IP (baku 4) sehari per pengunjung; IP disimpan sebagai sidik SHA-256, hilang dalam sehari
async function jatahDraf(env) {
  if (!env.IP) return true;
  const k = 'di:' + await hashKunci(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) + '|' + env.IP);
  const n = +(await env.TANYA.get(k) || 0);
  if (n >= +(env.DRAF_PER_IP || 4)) return false;
  await env.TANYA.put(k, String(n + 1), { expirationTtl: 86400 });
  return true;
}

async function hasilCari(env, url, ctx) {
  const sp = url.searchParams;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const sebelum = (sp.get('sebelum') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return { status: 400, data: { galat: 'Pertanyaan terlalu pendek.' } };
  if (bukanPertanyaan(q)) return { status: 400, data: { galat: 'Tulis pertanyaannya dengan kalimat biasa.' } };
  // jalan pintas pohon: pertanyaan (atau maksud bakunya) sama dengan salah satu frasa di pohon → jawaban baku tanpa AI, atau simpulnya sudah pasti
  const pintas = petaAktif(env, url) && !['bidang', 'grup', 'kitab', 'mesin', 'debug'].some(k => sp.get(k));
  const lewatPohon = async (teks, P) => {
    const f = await simpulFrasa(env, url, teks, aset).catch(() => null);
    if (!f) return null;
    // bidang yang dipahami AI harus sejalan dengan akar simpulnya (Tauhid → akidah, Fikih → fikih)
    if (P && P.bidang && ({ Fikih: 'fikih', Tauhid: 'akidah' })[P.bidang] && ({ Fikih: 'fikih', Tauhid: 'akidah' })[P.bidang] !== akarSimpul(f.id)) return null;
    const D = await daftar(env, url), info = Object.fromEntries(D.kitab.map(k => [k.slug, k]));
    let h = f.baku ? await hasilBaku(env, url, f.id, { info, asetFn: aset }).catch(() => null) : null;
    if (!h) h = await cariDenganPeta(env, url, { q, P, TA: null, calon: [], hasilLama: [], info, pilih: D.kitab, kataFn: kata, asetFn: aset, pasti: f.id }).catch(() => null);
    if (!h || !h.hasil || !h.hasil.length) return null;
    const data = { q, hasil: h.hasil, kitab: D.kitab.length, pohon: h.pohon };
    if (P) data.paham = { ulang: P.ulang, istilah: P.istilah, lanjutan: P.lanjutan, langsung: true, premis: !!P.premis };
    catat(env, ctx, q, sp, h.hasil, null, P);
    return { status: 200, data };
  };
  const cepat = pintas ? await lewatPohon(q, null) : null;
  if (cepat) return cepat;
  if (await lajuPenuh(env)) return { status: 429, data: { galat: PESAN_LAJU } };
  const [D, S, TP, P] = await Promise.all([daftar(env, url), semua(env), topik(env).catch(() => null), sp.get('mesin') === '1' ? null : pahami(env, q, sebelum, ctx)]);
  if (pintas && P && P.langsung !== false && (!P.bidang || ['Fikih', 'Tauhid'].includes(P.bidang))) { const h = await lewatPohon(P.ulang, P); if (h) return h; }
  // masalah baru (rokok, paylater, …): jawabannya sudah disiapkan di bank; AI hanya menunjuk masalahnya, sebelum pencarian vektor
  const lepas = pintas ? await daftarLepas(env, url, aset) : [];
  if (pintas && P && P.langsung === false) {
    const f = await simpulFrasa(env, url, P.ulang, aset).catch(() => null);
    const id = f && /^(modern|soal)\./.test(f.id) ? f.id : await pilihMasalah(env, ctx, { q, P, ids: [], lepas }).catch(() => null);
    const info0 = Object.fromEntries(D.kitab.map(k => [k.slug, k]));
    const h = id ? await hasilBaku(env, url, id, { info: info0, asetFn: aset }).catch(() => null) : null;
    if (h && h.hasil.length) {
      catat(env, ctx, q, sp, h.hasil, null, P);
      return { status: 200, data: { q, hasil: h.hasil, kitab: D.kitab.length, pohon: h.pohon, paham: { ulang: P.ulang, istilah: P.istilah, lanjutan: P.lanjutan, langsung: false, premis: !!P.premis } } };
    }
  }
  if (!S) return { status: 503, data: { galat: 'Tanya Kitab sedang disiapkan. Coba lagi beberapa menit lagi.' } };
  const pilih = saring(D, sp);
  const info = Object.fromEntries(D.kitab.map(k => [k.slug, k]));

  // 1. vektor: pertanyaan asli + maksud yang dipahami + dugaan teks kitab
  const masuk = [q];
  if (P) { masuk.push(P.ulang + (P.istilah.length ? '. ' + P.istilah.join(', ') : '')); if (P.dugaan) masuk.push(P.dugaan); }
  let ev;
  try { ev = await benam(env, masuk); }
  catch (e) {
    // jatah Workers AI habis / galat: tetap mencari tanpa vektor (peta topik + kecocokan kata), tanpa neuron
    console.log('benam gagal, pakai cariKata:', String(e && e.message).slice(0, 160));
    return cariKata(env, url, q, P, S, TP, pilih, info, sp, ctx);
  }
  const vA = P ? normal(ev[0].map((x, i) => 0.35 * x + 0.65 * ev[1][i])) : ev[0];
  const vS = ev[2] ? normal(vA.map((x, i) => 0.6 * x + 0.4 * ev[2][i])) : vA; // + dugaan bunyi teks kitab
  const TA = tabel(vA), TS = vS === vA ? TA : tabel(vS);

  // 2. peta topik: kemiripan setiap judul bab dengan maksud pertanyaan
  let tsk = null, tPuncak = 0;
  if (TP) {
    tsk = new Float32Array(TP.n).fill(-1);
    for (const k of pilih) {
      const r = TP.r[k.slug]; if (!r) continue;
      for (let t = r[0]; t < r[1]; t++) {
        const o = t * NB; let s = 0;
        for (let z = 0; z < NB; z++) s += TA[(z << 8) | TP.bit[o + z]];
        s /= 25.5; tsk[t] = s; if (s > tPuncak) tPuncak = s;
      }
    }
  }
  const dorong = t => (tsk && t >= 0) ? Math.max(0, tsk[t] - (tPuncak - 0.08)) * 0.9 : 0; // ≤ ±0.07 untuk topik teratas

  // 3. pindai semua paragraf
  const K = 120, topS = new Float32Array(K).fill(-1e9), topI = new Int32Array(K).fill(-1), topB = new Float32Array(K);
  let minI = 0;
  const terbaikT = new Map(); // topik → [skor, i] paragraf terbaik di topik itu
  for (const k of pilih) {
    const r = S.pos[k.slug]; if (!r) continue;
    const TV = TP && TP.tv;
    for (let i = r[0]; i < r[1]; i++) {
      const o = i * NB; let a = 0;
      for (let z = 0; z < NB; z++) a += TS[(z << 8) | S.bit[o + z]];
      const padat = a / 25.5;
      const ti = TV ? TV[i] : -1;
      const dr = dorong(ti), s = padat + dr;
      if (ti >= 0 && dr > 0) { const x = terbaikT.get(ti); if (!x || x[0] < s) terbaikT.set(ti, [s, i, padat, dr]); }
      if (s > topS[minI]) {
        topS[minI] = s; topI[minI] = i; topB[minI] = dr;
        for (let z = 0; z < K; z++) if (topS[z] < topS[minI]) minI = z;
      }
    }
  }
  const slugDari = i => { for (const k of S.kepala) { const r = S.pos[k.slug]; if (i >= r[0] && i < r[1]) return k.slug; } };
  const unit = new Map();
  const tambah = (i, s, dr) => {
    const slug = slugDari(i), u = S.unit[i], key = slug + ':' + u;
    if (!unit.has(key) || unit.get(key).s < s) unit.set(key, { slug, u, s, padat: s - dr, dr, ti: TP ? TP.tv[i] : -1 });
  };
  for (let z = 0; z < K; z++) if (topI[z] >= 0) tambah(topI[z], topS[z], topB[z]);
  // pastikan paragraf terbaik dari 5 topik teratas ikut dinilai
  [...terbaikT.entries()].sort((a, b) => tsk[b[0]] - tsk[a[0]]).slice(0, 5).forEach(([, [s, i, , dr]]) => tambah(i, s, dr));
  const calon = [...unit.values()].sort((a, b) => b.s - a.s).slice(0, 30);

  // 4. ambil teks, reranker, kecocokan kata/istilah/Arab
  const berkas = {};
  await Promise.all(calon.map(async c => {
    const f = `/tanya/data/${c.slug}/p${String(Math.floor(c.u / 20)).padStart(3, '0')}.json`;
    berkas[f] = berkas[f] || aset(env, url, f);
    c.d = (await berkas[f])[c.u % 20];
  }));
  const qk = kata(q);
  const rq = P ? (P.lanjutan ? P.ulang : q + ' — ' + P.ulang) : q;
  let rr = [];
  if (calon.length) {
    try {
      const r = await env.AI.run(RR, { query: rq.slice(0, 500), contexts: calon.map(c => ({ text: ([c.d[1], c.d[2]].filter(Boolean).join(' · ') + '\n' + c.d[5].replace(/\*\*/g, '')).slice(0, 1200) })), top_k: calon.length });
      rr = r.response || [];
    } catch (e) { rr = []; }
  }
  for (const x of rr) if (calon[x.id]) calon[x.id].rr = x.score;
  for (const c of calon) {
    const jud = (c.d[1] || '') + ' ' + (c.d[2] || '') + (TP && c.ti >= 0 ? ' ' + TP.t[c.ti][2] : '');
    c.rr = c.rr || 0;
    c.kj = cocokKata(qk, jud);
    c.kt = cocokKata(qk, c.d[5]);
    c.ki = P ? Math.max(cocokFrasa(P.istilah, jud), 0.7 * cocokFrasa(P.istilah, c.d[5])) : 0;
    c.ka = P ? cocokArab(P.arab, c.d[4]) : 0;
    c.bd = P && P.bidang && info[c.slug].bidang === P.bidang ? 1 : 0;
    c.nilai = c.padat + c.dr + 0.25 * c.rr + 0.05 * c.kj + 0.04 * c.kt + 0.05 * c.ki + 0.03 * c.ka + 0.015 * c.bd;
    c.kait = c.padat >= BATAS.padat || c.rr >= BATAS.rr || (c.nilai >= BATAS.gabung && (c.kt > 0 || c.ki > 0 || c.dr > 0.03));
  }
  calon.sort((a, b) => b.nilai - a.nilai);
  // keragaman: paling banyak 2 per kitab, 3 per kelompok, total 6
  const perK = {}, perG = {}, pilihan = [];
  const puncak = calon.length ? calon[0].nilai : 0;
  for (const c of calon) {
    if (!c.kait || c.nilai < puncak - 0.22) continue;
    const g = info[c.slug].grup;
    if ((perK[c.slug] || 0) >= 2 || (perG[g] || 0) >= 3) continue;
    perK[c.slug] = (perK[c.slug] || 0) + 1; perG[g] = (perG[g] || 0) + 1;
    pilihan.push(c); if (pilihan.length === 6) break;
  }
  const bentuk = c => {
    return bentukKutipan(info[c.slug], c.d, c.slug, Math.round(c.nilai * 1000) / 1000);
  };
  const hasil = pilihan.map(bentuk);
  let data = { q, hasil, kitab: pilih.length };
  // Persoalan modern juga ditelusuri pohonnya: bila tidak ada masalah yang tepat, simpul terdekat yang layak ditampilkan dengan label
  // "bukan jawaban pasti" (keputusan Teungku 25 Des 2026, cara gabungan), sementara drafnya disiapkan di belakang layar (§11).
  if (petaAktif(env, url)) {
    let hp = await cariDenganPeta(env, url, { q, P, TA, calon, hasilLama: hasil, info, pilih, kataFn: kata, asetFn: aset }).catch(() => null);
    // pertanyaan umum dengan kata tambahan ("yang bikin puasa rusak"): simpul teratasnya punya jawaban baku dan frasanya termuat utuh → pakai yang baku
    if (hp && hp.pohon && hp.pohon.bakuId && pintas) {
      const hb = await hasilBaku(env, url, hp.pohon.bakuId, { info, asetFn: aset }).catch(() => null);
      if (hb) { hp.hasil = hb.hasil; hp.pohon = hb.pohon; }
    }
    // AI hanya menunjuk masalah yang tepat di antara calon; isi jawabannya dari jawaban baku atau butir pohon
    if (hp && hp.pohon && !hp.pohon.baku && pintas) {
      const kabar = {};
      const id = await pilihMasalah(env, ctx, { q, P, ids: hp.pohon.kandidat, lepas, kabar }).catch(() => null);
      // tidak ada yang tepat: "masalah terdekat" hanya tampil bila AI menilainya memang menjadi dasar pembahasan; yang jauh tidak ditampilkan.
      // AI tidak tersedia (null) pada persoalan modern atau bidang yang meragukan: tidak dapat dinilai, jadi tidak ditampilkan juga.
      if (id === '') {
        hp = kabar.dekat ? await cariDenganPeta(env, url, { q, P, TA: null, calon: [], hasilLama: [], info, pilih, kataFn: kata, asetFn: aset, pasti: kabar.dekat }).catch(() => null) : null;
        if (hp && hp.pohon) { hp.pohon.terdekat = true; delete hp.pohon.tepat; }
      } else if (id === null && (hp.pohon.ragu || (P && P.langsung === false))) hp = null;
      if (id) {
        const hb = await hasilBaku(env, url, id, { info, asetFn: aset }).catch(() => null)
          || await cariDenganPeta(env, url, { q, P, TA: null, calon: [], hasilLama: [], info, pilih, kataFn: kata, asetFn: aset, pasti: id }).catch(() => null);
        if (hb && hb.hasil && hb.hasil.length) { hp.hasil = hb.hasil; hp.pohon = hb.pohon; }
      }
    }
    if (hp && hp.pohon) { delete hp.pohon.kandidat; delete hp.pohon.ragu; }
    if (hp && hp.hasil && hp.hasil.length) {
      data = { q, hasil: hp.hasil, kitab: pilih.length, pohon: hp.pohon };
    }
  }
  // tanpa jawaban dari pohon/bank: kutipan disaring dulu, supaya bab yang hanya mirip katanya tidak ikut tampil
  if (pintas && !data.pohon && hasil.length) {
    const sr = await saringKutipan(env, ctx, { q, P, pilihan });
    data.hasil = hasil.filter((_, i) => sr.has(i));
    if (data.hasil.length < hasil.length) data.disaring = hasil.length - data.hasil.length;
  }
  if (P) data.paham = { ulang: P.ulang, istilah: P.istilah, lanjutan: P.lanjutan, langsung: P.langsung !== false, premis: !!P.premis };
  if (!hasil.length && !(P && P.langsung === false)) { // pembahasan terdekat (diberi label di halaman)
    const sudah = {};
    data.terdekat = calon.filter(c => !sudah[c.slug] && (sudah[c.slug] = 1)).slice(0, 3).map(bentuk);
  }
  if (sp.get('debug') === '1') data.debug = calon.slice(0, 10).map(c => [c.slug, c.d[2] || c.d[1], +c.padat.toFixed(3), +c.dr.toFixed(3), +c.rr.toFixed(3), +c.ki.toFixed(2), +c.kt.toFixed(2), +c.ka.toFixed(2), +c.nilai.toFixed(3), c.kait]);
  catat(env, ctx, q, sp, hasil, calon[0], P);
  return { status: 200, data };
}

const SIS_SARING = `Anda memeriksa kutipan kitab untuk pembaca awam. Anda TIDAK menjawab pertanyaannya.
Pilih nomor kutipan yang isinya benar-benar membahas masalah yang ditanyakan, atau memuat kaidah/hukum yang langsung menjadi dasar masalah itu.
Buang kutipan yang hanya memuat kata yang sama (mis. sama-sama memuat kata "haram"), atau membahas bab lain. Bila tidak ada yang layak, kembalikan daftar kosong.
Balas HANYA dengan JSON: {"pilih": [1, 3]}`;
// → himpunan indeks kutipan yang layak; bila AI tidak tersedia, dipakai nilai reranker (hanya untuk persoalan modern)
async function saringKutipan(env, ctx, { q, P, pilihan }) {
  try {
    const o = await llm(env, {
      sistem: SIS_SARING, tingkat: 'cepat', tahap: 'saring', json: true, maks: 300, suhu: 0, waktu: 6000,
      pesan: `Pertanyaan: ${q}${P && P.ulang ? `\nMaksudnya: ${P.ulang}` : ''}\n\n` + pilihan.map((c, i) => `${i + 1}. [${[c.d[1], c.d[2]].filter(Boolean).join(' › ')}] ${c.d[5].replace(/\*\*/g, '').slice(0, 600)}`).join('\n\n'),
      cek: t => { const j = ambilJSON(t); return !!(j && Array.isArray(j.pilih)); },
    }, ctx);
    return new Set(ambilJSON(o.teks).pilih.map(n => Number(n) - 1).filter(n => n >= 0 && n < pilihan.length));
  } catch (e) {
    return new Set(pilihan.map((c, i) => (c.rr >= 0.1 || !(P && P.langsung === false)) ? i : -1).filter(i => i >= 0));
  }
}

// ---------- cadangan tanpa AI vektor: peta topik + kecocokan kata/istilah/Arab ----------
async function cariKata(env, url, q, P, S, TP, pilih, info, sp, ctx) {
  const qk = kata(q + (P ? ' ' + P.ulang + ' ' + P.istilah.join(' ') : ''));
  const qkAsli = kata(q);
  const ist = P ? P.istilah : [];
  if (!TP || !qk.length) return { status: 200, data: { q, hasil: [], kitab: pilih.length, cadangan: true } };
  if (!TP.lt) TP.lt = TP.t.map(x => ' ' + lat(x[1] + ' ' + (x[2] || '')).replace(/[^a-z0-9]+/g, ' ') + ' ');
  const nilaiT = [];
  for (const k of pilih) {
    const r = TP.r[k.slug]; if (!r) continue;
    for (let t = r[0]; t < r[1]; t++) {
      const L = TP.lt[t]; let a = 0, b = 0;
      for (const w of qk) if (L.includes(w)) a++;
      for (const f of ist) { const w = kata(f); if (w.length && w.every(x => L.includes(x))) b++; }
      const s = a / qk.length + (ist.length ? 0.8 * b / ist.length : 0);
      if (s > 0) nilaiT.push([s, t]);
    }
  }
  nilaiT.sort((x, y) => y[0] - x[0]);
  const topT = new Map(nilaiT.slice(0, 8).map(([s, t]) => [t, s]));
  if (!topT.size) return { status: 200, data: { q, hasil: [], kitab: pilih.length, cadangan: true } };
  const slugDari = i => { for (const k of S.kepala) { const r = S.pos[k.slug]; if (i >= r[0] && i < r[1]) return k.slug; } };
  const unit = new Map(), perT = new Map();
  for (const k of pilih) {
    const r = S.pos[k.slug]; if (!r) continue;
    for (let i = r[0]; i < r[1]; i++) {
      const t = TP.tv[i]; if (!topT.has(t)) continue;
      const n = perT.get(t) || 0; if (n >= 6) continue;
      const u = S.unit[i], key = k.slug + ':' + u;
      if (unit.has(key)) continue;
      perT.set(t, n + 1); unit.set(key, { slug: k.slug, u, ti: t, st: topT.get(t) });
    }
  }
  const calon = [...unit.values()].slice(0, 40);
  const berkas = {};
  await Promise.all(calon.map(async c => {
    const f = `/tanya/data/${c.slug}/p${String(Math.floor(c.u / 20)).padStart(3, '0')}.json`;
    berkas[f] = berkas[f] || aset(env, url, f);
    c.d = (await berkas[f])[c.u % 20];
  }));
  for (const c of calon) {
    c.kt = cocokKata(qk, c.d[5]);
    c.kq = cocokKata(qkAsli, c.d[5]);
    c.ki = ist.length ? cocokFrasa(ist, c.d[5]) : 0;
    c.ka = P ? cocokArab(P.arab, c.d[4]) : 0;
    c.nilai = 0.5 * c.st + 0.3 * c.kt + 0.2 * c.kq + 0.3 * c.ki + 0.2 * c.ka;
  }
  calon.sort((a, b) => b.nilai - a.nilai);
  const perK = {}, pilihan = [], puncak = calon.length ? calon[0].nilai : 0;
  for (const c of calon) {
    if (c.nilai < puncak * 0.6 || (c.kt === 0 && c.ki === 0 && c.ka === 0)) continue;
    if ((perK[c.slug] || 0) >= 2) continue;
    perK[c.slug] = (perK[c.slug] || 0) + 1;
    pilihan.push(c); if (pilihan.length === 6) break;
  }
  const hasil = pilihan.map(c => {
    return bentukKutipan(info[c.slug], c.d, c.slug, Math.round(c.nilai * 1000) / 1000);
  });
  const data = { q, hasil, kitab: pilih.length, cadangan: true };
  if (P) data.paham = { ulang: P.ulang, istilah: P.istilah, lanjutan: P.lanjutan, langsung: P.langsung !== false, premis: !!P.premis };
  if (sp.get('debug') === '1') data.debug = calon.slice(0, 10).map(c => [c.slug, c.d[2] || c.d[1], +c.st.toFixed(2), +c.kt.toFixed(2), +c.ki.toFixed(2), +c.ka.toFixed(2), +c.nilai.toFixed(3)]);
  catat(env, ctx, q, sp, hasil, pilihan[0] || null, P);
  return { status: 200, data };
}

let LOG_SIAP = false;
function catat(env, ctx, q, sp, hasil, puncak, P) {
  if (!env.DB || !ctx) return;
  ctx.waitUntil((async () => {
    try {
      if (!LOG_SIAP) {
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS tanya_log (id INTEGER PRIMARY KEY AUTOINCREMENT, w INTEGER, q TEXT, saring TEXT, n INTEGER, skor REAL, teratas TEXT)').run();
        try { await env.DB.prepare('ALTER TABLE tanya_log ADD COLUMN paham TEXT').run(); } catch (e) {}
        LOG_SIAP = true;
      }
      const f = ['bidang', 'grup', 'kitab', 'sebelum'].map(k => sp.get(k) ? k + '=' + sp.get(k) : '').filter(Boolean).join('&');
      await env.DB.prepare('INSERT INTO tanya_log (w,q,saring,n,skor,teratas,paham) VALUES (?,?,?,?,?,?,?)')
        .bind(Date.now(), q, f, hasil.length, puncak ? Math.round(puncak.nilai * 1000) / 1000 : null,
          hasil[0] ? hasil[0].kitab + ' ' + hasil[0].pid : (puncak ? '(tak berkaitan) ' + puncak.slug + ' ' + puncak.d[0] : ''),
          P ? P.ulang : null).run();
    } catch (e) {}
  })());
}

function kunciCache(url, jalur) {
  const sp = url.searchParams, u = new URL(url.origin + jalur);
  u.searchParams.set('q', (sp.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase());
  for (const k of ['bidang', 'grup', 'kitab', 'sebelum', 'mesin', 'debug', 'peta']) if (sp.get(k)) u.searchParams.set(k, k === 'sebelum' ? sp.get(k).replace(/\s+/g, ' ').trim().toLowerCase() : sp.get(k));
  return new Request(u.toString());
}

// Jawaban disiapkan sebelum pembaca datang: bank baku → butir pohon → kutipan saja. AI tidak menulis isi jawaban (keputusan Teungku 24 Des 2026).
const susunAI = env => env.SUSUN_AI === '1';
async function jawabSiap(env, ctx, d) {
  if (!d.hasil || !d.hasil.length) return d.paham && d.paham.langsung === false ? { ringkas: null, tegas: false, model: 'kosong', galat: 'Persoalan ini belum dibahas secara langsung dalam kitab-kitab koleksi.' } : null;
  if (d.pohon && d.pohon.baku) {
    return ringkasDenganPeta(env, ctx, { d, kut: d.hasil });
  }
  return jawabanButir(d) || { ringkas: null, tegas: false, model: 'kutipan', galat: d.paham && d.paham.langsung === false
    ? 'Persoalan ini tidak dibahas secara langsung dalam kitab-kitab di sini, jadi tidak dijawab dengan masalah lain yang sekadar mirip. Kutipan yang mungkin berkaitan ada di bawah; hukumnya tanyakan kepada guru/teungku.'
    : 'Jawaban untuk pertanyaan ini belum disiapkan. Kutipan kitab yang paling dekat ada di bawah.' };
}

// daftar kerja: pertanyaan yang belum punya jawaban baku (tabel tanya_belum; n = berapa kali ditanyakan)
function catatBelum(env, ctx, d) {
  if (!env.DB || !ctx) return;
  ctx.waitUntil((async () => {
    try {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS tanya_belum (q TEXT PRIMARY KEY, simpul TEXT, tepat INTEGER, n INTEGER, w INTEGER)').run();
      await env.DB.prepare('INSERT INTO tanya_belum (q,simpul,tepat,n,w) VALUES (?,?,?,1,?) ON CONFLICT(q) DO UPDATE SET n = n + 1, w = excluded.w, simpul = excluded.simpul, tepat = excluded.tepat')
        .bind(d.q.toLowerCase(), d.pohon && d.pohon.simpul && d.pohon.simpul[0] ? d.pohon.simpul[0].id : '', d.jawab.tegas ? 1 : 0, Date.now()).run();
    } catch (e) {}
  })());
}

async function cari(env, url, ctx) {
  const pakaiPeta = petaAktif(env, url);
  const kunci = kunciCache(url, pakaiPeta ? '/api/tanya/c20' : '/api/tanya/c4b'), c = caches.default;
  const ada = url.searchParams.has('segar') ? null : await c.match(kunci);
  if (ada) { const d = await ada.clone().json(); if (ctx) catat(env, ctx, d.q, url.searchParams, d.hasil, null, d.paham); return ada; }
  // arsip pintar: pertanyaan yang maknanya sama dengan yang pernah dijawab dan lolos pemeriksaan → pakai hasil arsip (tanpa AI)
  const arsip = (url.searchParams.has('segar') || pakaiPeta) ? null : await arsipCari(env, url).catch(() => null);
  const { status, data } = arsip ? { status: 200, data: arsip } : await hasilCari(env, url, ctx);
  if (status === 200 && pakaiPeta && !susunAI(env)) {
    data.jawab = await jawabSiap(env, ctx, data);
    // jawaban yang sudah ditashih Teungku di panel admin (jalur pertanyaan baru) dipakai sebelum dibukukan ke bank berkas
    const dd = (!data.jawab || data.jawab.model !== 'pohon-baku') ? await drafDisetujui(env, data.q || '').catch(() => null) : null;
    if (dd) { if (dd.hasil.length) data.hasil = dd.hasil; data.jawab = dd.jawab; }
    else if (data.jawab && data.jawab.model !== 'pohon-baku') {
      catatBelum(env, ctx, data);
      // belum ada jawaban pasti: Gemini menyiapkan draf ibarat di belakang layar (penanya tidak menunggu), masuk panel admin untuk ditashih
      if (ctx && data.jawab.tegas !== true) ctx.waitUntil(drafLatar(env, ctx, url, [...(data.hasil || []), ...(data.terdekat || [])]).catch(() => {}));
    }
  }
  const res = json(data, status, { 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' });
  if (status === 200 && !data.cadangan && ctx) ctx.waitUntil(c.put(kunci, res.clone()));
  return res;
}

// ---------- ringkasan AI yang diperiksa (di atas kutipan) ----------
// 1. Penyusun menulis jawaban per kalimat; tiap kalimat wajib menyebut nomor kutipan + potongan bukti yang disalin persis dari kutipan.
// 2. Pagar tanpa AI: bukti harus benar-benar tertulis di kutipan yang disebut (huruf demi huruf, setelah dinormalkan). Yang tidak cocok dibuang.
// 3. Pemeriksa AI: tiap kalimat ditimbang terhadap kutipannya (tambahan hukum/angka/syarat, salah paham istilah, tidak relevan) → dibuang.
// 4. Bila yang lolos sedikit, penyusun diulang sekali dengan model berikutnya; hasil terbaik dipakai.
const SIS_JAWAB = `Anda adalah penyusun jawaban di Pustaka Digital Nurul Hikmah, perpustakaan kitab Arab klasik beserta terjemahnya.
Tugas: menjawab pertanyaan pembaca HANYA berdasarkan kutipan kitab yang diberikan (teks Arab dan terjemahnya). Ketepatan lebih penting daripada kelengkapan.

Aturan:
- Pahami dulu maksud pembaca ("maksud pertanyaan" diberikan sebagai bantuan), lalu jawab maksud itu.
- Kalimat pertama langsung menjawab inti pertanyaan (hukumnya, ya/tidak, pengertiannya, atau caranya); kalimat berikutnya menjelaskan alasan, syarat, rincian, atau pengecualian yang ADA dalam kutipan.
- Setiap kalimat wajib bersandar pada kutipan: isi "s" dengan nomor kutipan pendukung, dan "b" dengan potongan bukti 4–30 kata yang disalin PERSIS dari terjemah kutipan itu, huruf demi huruf, tanpa mengubah, menyingkat, atau menggabungkan dua tempat.
- Jangan menambah dalil, pendapat, angka, syarat, atau hukum yang tidak tertulis dalam kutipan. Jangan berfatwa untuk kasus pribadi.
- Bila kutipan memuat beberapa pendapat, sebutkan perbedaannya dengan adil tanpa memilih sendiri.
- 2–6 kalimat, bahasa Indonesia baku yang jernih, hangat, dan mudah dipahami orang awam. Istilah kitab boleh dipakai bila sekaligus dijelaskan singkat. Sebut nama kitab secara wajar bila perlu (misalnya "Dalam Matan Taqrib disebutkan…").
- Di dalam kalimat jangan memakai nomor, poin, penanda rujukan seperti [1], atau basa-basi pembuka.
- "tegas" = true bila kutipan benar-benar menjawab pertanyaan secara langsung; false bila kutipan hanya berkaitan. Bila false, kalimat pertama menyatakan bahwa kutipan di bawah belum menjawab pertanyaan ini secara tegas, lalu jelaskan singkat apa yang dibahas kutipan.

Balas HANYA dengan JSON:
{"tegas": true, "kalimat": [{"k": "kalimat jawaban", "s": [1], "b": "potongan bukti persis dari terjemah kutipan 1"}]}`;

const SIS_PERIKSA = `Anda adalah pemeriksa (mushahih) jawaban di perpustakaan kitab klasik. Diberikan pertanyaan, kutipan kitab bernomor (Arab + terjemah), dan kalimat-kalimat jawaban bernomor beserta nomor kutipan sandarannya.
Periksa setiap kalimat dengan ketat. Buang kalimat bila:
- isinya tidak tertulis atau tidak tersirat jelas dalam kutipan yang disebut;
- menambah hukum, syarat, angka, dalil, atau pengecualian yang tidak ada dalam kutipan;
- salah memahami istilah, salah menerjemahkan, atau menisbatkan pendapat kepada yang bukan pemiliknya;
- (perhatian istilah: istri BUKAN mahram suaminya; dalam bab wudhu istri termasuk perempuan ajnabiyah, jadi kalimat yang menyatakan demikian benar)
- menyimpulkan lebih jauh dari kutipan, atau tidak menjawab pertanyaan (tidak relevan).
Kalimat yang menyatakan bahwa kutipan belum menjawab secara tegas dipertahankan bila memang demikian.
Balas HANYA dengan JSON: {"buang": [nomor kalimat yang harus dibuang], "alasan": {"nomor": "alasan singkat"}, "tegas": true/false}
"tegas" = apakah kalimat yang tersisa menjawab pertanyaan secara langsung.`;

const latSpasi = t => ' ' + lat(t).replace(/\*\*/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
// bukti harus tertulis di terjemah kutipan (huruf kecil, tanda baca & diakritik dinormalkan): persis, atau paling sedikit
// 6 kata berurutan yang sama persis (≥ 70% kata bukti) — tetap terikat pada teks nyata, tidak bisa dikarang.
function buktiAda(b, tr) {
  const x = latSpasi(b);
  const wb = x.trim().split(' ');
  if (wb.length < 4) return 0;
  const T = latSpasi(tr);
  if (T.includes(x)) return 2; // persis
  const wt = T.trim().split(' ');
  let best = 0; const prev = new Uint16Array(wt.length + 1), cur = new Uint16Array(wt.length + 1);
  for (let i = 1; i <= wb.length; i++) {
    for (let j = 1; j <= wt.length; j++) { cur[j] = wb[i - 1] === wt[j - 1] ? prev[j - 1] + 1 : 0; if (cur[j] > best) best = cur[j]; }
    prev.set(cur);
  }
  return best >= 6 && best >= 0.7 * wb.length ? 1 : 0;
}

async function susunJawaban(env, ctx, pesan, kut, mulai, lewati) {
  const o = await llm(env, {
    sistem: SIS_JAWAB, pesan, tingkat: 'mutu', tahap: 'ringkas', json: true, maks: 4096, suhu: 0.2, mulai, lewati,
    cek: t => { const j = ambilJSON(t); return !!(j && Array.isArray(j.kalimat) && j.kalimat.length); },
  }, ctx);
  const j = ambilJSON(o.teks);
  const kal = j.kalimat.map(x => ({ k: String(x.k || '').replace(/\s*\[\d+(?:[,\s]+\d+)*\]/g, '').replace(/[*_#`]+/g, '').trim(), s: (Array.isArray(x.s) ? x.s : [x.s]).map(Number).filter(n => n >= 1 && n <= kut.length), b: String(x.b || '').trim() })).filter(x => x.k.length > 8).slice(0, 8);
  // pagar tanpa AI: bukti wajib ada di kutipan yang disebut (bila ada di kutipan lain, nomornya dibetulkan)
  const lulus = [];
  for (const x of kal) {
    let s = x.s.filter(n => buktiAda(x.b, kut[n - 1].tr));
    if (!s.length) { const n = kut.findIndex(h => buktiAda(x.b, h.tr)); if (n >= 0) s = [n + 1]; }
    if (s.length) lulus.push({ ...x, s, persis: s.some(n => buktiAda(x.b, kut[n - 1].tr) === 2) });
  }
  return { model: o.model, ke: o.ke, tegas: j.tegas !== false, kal, lulus };
}

async function periksaJawaban(env, ctx, q, kutTeks, lulus, sandar) { // sandar: teks sandaran per kalimat (pohon memakai nomor butir)
  if (!lulus.length) return { lulus, buang: [], tegas: false, model: null };
  try {
    const o = await llm(env, {
      sistem: SIS_PERIKSA, tingkat: 'mutu', tahap: 'periksa', json: true, maks: 2048, suhu: 0,
      pesan: `Pertanyaan: ${q}\n\n${kutTeks}\n\nKalimat jawaban:\n` + lulus.map((x, i) => `${i + 1}. ${x.k} (sandaran: ${sandar ? sandar(x) : 'kutipan ' + x.s.join(', ')})`).join('\n'),
      cek: t => { const j = ambilJSON(t); return !!(j && Array.isArray(j.buang)); },
    }, ctx);
    const j = ambilJSON(o.teks);
    const bu = new Set(j.buang.map(Number));
    const alasan = j.alasan && typeof j.alasan === 'object' ? j.alasan : {};
    return { lulus: lulus.filter((_, i) => !bu.has(i + 1)), buang: [...bu].map(n => String(alasan[n] || alasan[String(n)] || '').slice(0, 160)), tegas: j.tegas !== false, model: o.model };
  } catch (e) {
    // pemeriksa AI tidak tersedia: hanya kalimat yang lolos pagar tanpa AI yang dipakai, dan ditandai
    return { lulus, buang: [], tegas: null, model: null, gagal: true };
  }
}

async function ringkas(env, url, ctx) {
  // ?penyedia=mistral (dst.): uji satu penyedia saja, tanpa cache dan tanpa menyimpan (untuk /tanya/uji)
  const uji = (url.searchParams.get('penyedia') || '').replace(/[^a-z,-]/g, '');
  if (uji) env = { ...env, URUTAN: uji };
  const pakaiPeta = petaAktif(env, url);
  const kunci = kunciCache(url, pakaiPeta ? '/api/tanya/r24' : '/api/tanya/r8b'), c = caches.default;
  const ada = uji ? null : await c.match(kunci);
  if (ada) return ada;
  const r = await cari(env, url, ctx);
  const d = await r.json();
  if (!d.hasil || !d.hasil.length) return json({ ringkas: null, tegas: false });
  if (!uji && d.jawab) return json(d.jawab, 200, { 'cache-control': 'public, max-age=3600' });
  const q0 = d.arsip || d.q;
  const awalanKV = (d.pohon ? 'r13:' : 'r8b:');
  const kv = awalanKV + await hashKunci(q0.toLowerCase() + '|' + (url.searchParams.get('sebelum') || '').toLowerCase() + '|' + d.hasil.map(h => h.kitab + ':' + h.pid).join(','));
  const simpan = uji ? null : await env.TANYA.get(kv, { type: 'json' });
  const kirim = (o, umur) => {
    const res = json(o, 200, { 'cache-control': uji ? 'no-store' : 'public, max-age=' + umur });
    if (ctx && !uji) ctx.waitUntil(c.put(kunci, res.clone()));
    return res;
  };
  if (simpan) return kirim(simpan, 86400);

  const kut = d.hasil.map(h => ({ ...h, tr: String(h.tr || '').replace(/\*\*/g, '') }));
  const kutTeks = kut.map((h, i) => `Kutipan ${i + 1} — ${h.judul}${h.bab ? ' – ' + h.bab : ''}${h.sub ? ' › ' + h.sub : ''}${h.hal ? ' (hlm ' + h.hal + ')' : ''}:\nArab: ${String(h.ar || '').slice(0, 900)}\nTerjemah: ${h.tr.slice(0, 1800)}`).join('\n\n');

  if (d.pohon && (d.pohon.baku || (d.pohon.butir && d.pohon.butir.length))) {
    const hp = await ringkasDenganPeta(env, ctx, { d, kut, periksaJawabanFn: periksaJawaban }).catch(() => null);
    if (hp && hp.ringkas) {
      // butir apa adanya (AI sedang penuh) hanya disimpan sebentar supaya nanti dicoba lagi; jawaban baku tidak perlu disimpan di KV
      if (ctx && !uji && !/^pohon-/.test(hp.model)) ctx.waitUntil(env.TANYA.put(kv, JSON.stringify(hp), { expirationTtl: 60 * 86400 }));
      return kirim(hp, hp.model === 'pohon-langsung' ? 300 : 86400);
    }
  }
  const pesan = `Pertanyaan: ${d.q}` + (d.paham ? `\nMaksud pertanyaan: ${d.paham.ulang}` : '') +
    (d.paham && d.paham.langsung === false ? '\nCatatan: persoalan ini tidak ada di zaman para pengarang kitab sehingga tidak dibahas secara langsung. Mulailah dengan menyatakan bahwa kitab-kitab ini tidak membahasnya secara langsung, lalu jelaskan apa yang dibahas kutipan yang berkaitan, tanpa menyimpulkan hukum persoalan itu.' : '') +
    `\n\n${kutTeks}`;

  let terbaik = null;
  const coba = async (mulai, lewati) => {
    const a = await susunJawaban(env, ctx, pesan, kut, mulai, lewati);
    const p = await periksaJawaban(env, ctx, d.paham ? d.paham.ulang : d.q, kutTeks, a.lulus);
    const hasil = { ...a, akhir: p.lulus, buang: p.buang, tegasP: p.tegas, pemeriksa: p.model, periksaGagal: !!p.gagal };
    if (!terbaik || hasil.akhir.length > terbaik.akhir.length) terbaik = hasil;
    return hasil;
  };
  try {
    const h1 = await coba(0);
    // naik ke model berikutnya bila kurang dari separuh kalimat lolos, atau tidak ada yang lolos
    if (!h1.akhir.length || h1.akhir.length < h1.kal.length / 2) await coba(h1.ke + 1, [h1.model]).catch(() => {});
  } catch (e) {}
  if (!terbaik || !terbaik.akhir.length) {
    return json({ ringkas: null, tegas: false, galat: 'Belum ada ringkasan yang lolos pemeriksaan. Silakan baca kutipan di bawah.' }, 200, { 'cache-control': 'no-store' });
  }
  const t = terbaik;
  const teks = t.akhir.map(x => x.k.replace(/\s+/g, ' ').replace(/([^.!?])$/, '$1.')).join(' ');
  const sorot = {};
  for (const x of t.akhir) if (x.persis) for (const n of x.s) (sorot[n] = sorot[n] || []).push(x.b);
  const tegas = t.tegas && t.tegasP !== false && !(d.paham && d.paham.langsung === false);
  const o = {
    ringkas: teks, n: d.hasil.length, model: t.model, pemeriksa: t.pemeriksa, tegas,
    sumber: [...new Set(t.akhir.flatMap(x => x.s))].sort((a, b) => a - b), sorot,
    cek: { kalimat: t.kal.length, lolos: t.akhir.length, ai: !t.periksaGagal, buang: t.buang.filter(Boolean).slice(0, 6) },
  };
  if (ctx && !uji) {
    ctx.waitUntil(env.TANYA.put(kv, JSON.stringify(o), { expirationTtl: 60 * 86400 }));
    if (tegas && !t.periksaGagal && !d.arsip) ctx.waitUntil(arsipTambah(env, url, d).catch(() => {}));
  }
  return kirim(o, 86400);
}

// ---------- arsip pintar ----------
// Hanya pertanyaan tanpa saringan/konteks, yang ringkasannya lolos pemeriksaan dan tegas.
// Cocok bila kemiripan vektor ≥ 0,94, beda kata pentingnya paling banyak 2, dan tidak ada kata pembeda makna yang berbeda.
const PEMBEDA = new Set('tidak bukan belum tanpa jangan sengaja lupa terpaksa darurat sudah setelah sebelum sesudah selama sedang wanita perempuan laki pria istri suami anak bayi haid nifas junub musafir sakit mati sunah sunnah wajib haram makruh mubah batal sah'.split(' '));
const ARSIP_MAKS = 1500;
const tanpaKonteks = sp => !['bidang', 'grup', 'kitab', 'sebelum', 'mesin', 'debug'].some(k => sp.get(k));
async function vektorQ(env, q) {
  const v = normal((await benam(env, [q]))[0]);
  const i8 = new Int8Array(DIM);
  for (let d = 0; d < DIM; d++) i8[d] = Math.max(-127, Math.min(127, Math.round(v[d] * 127 / 0.2)));
  return { v, i8 };
}
async function arsipCari(env, url) {
  const sp = url.searchParams;
  if (!tanpaKonteks(sp)) return null;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return null;
  const [buf, meta] = await Promise.all([env.TANYA.get('arsip-v', { type: 'arrayBuffer', cacheTtl: 300 }), env.TANYA.get('arsip-m', { type: 'json', cacheTtl: 300 })]);
  if (!buf || !meta || !meta.length || buf.byteLength !== meta.length * DIM) return null;
  const { v } = await vektorQ(env, q);
  const A = new Int8Array(buf), kq = new Set(kata(q));
  let best = -1, bi = -1;
  for (let i = 0; i < meta.length; i++) {
    const o = i * DIM; let s = 0;
    for (let d = 0; d < DIM; d++) s += A[o + d] * v[d];
    s = s * 0.2 / 127 / (meta[i].n || 1);
    if (s > best) { best = s; bi = i; }
  }
  if (best < 0.94) return null;
  const m = meta[bi], km = new Set(m.k.split(' ').filter(Boolean));
  const beda = [...kq].filter(w => !km.has(w)).concat([...km].filter(w => !kq.has(w)));
  if (beda.length > 2 || beda.some(w => PEMBEDA.has(w))) return null;
  const d = await env.TANYA.get('ad:' + m.h, { type: 'json' });
  if (!d) return null;
  return { ...d, q, arsip: m.q, mirip: Math.round(best * 1000) / 1000 };
}
async function arsipTambah(env, url, d) {
  if (!tanpaKonteks(url.searchParams)) return;
  const q = d.q, h = await hashKunci(q.toLowerCase());
  const meta = (await env.TANYA.get('arsip-m', { type: 'json' })) || [];
  if (meta.some(m => m.h === h)) return;
  const buf = await env.TANYA.get('arsip-v', { type: 'arrayBuffer' });
  const lama = buf && buf.byteLength === meta.length * DIM ? new Int8Array(buf) : new Int8Array(0);
  const m0 = lama.length ? meta : [];
  const { i8 } = await vektorQ(env, q);
  let nn = 0; for (let x = 0; x < DIM; x++) nn += i8[x] * i8[x];
  const buang = Math.max(0, m0.length + 1 - ARSIP_MAKS);
  const out = new Int8Array((m0.length - buang + 1) * DIM);
  out.set(lama.subarray(buang * DIM), 0); out.set(i8, (m0.length - buang) * DIM);
  const metaB = m0.slice(buang).concat([{ q, h, k: kata(q).join(' '), n: Math.sqrt(nn) * 0.2 / 127 }]);
  await env.TANYA.put('ad:' + h, JSON.stringify({ q: d.q, hasil: d.hasil, kitab: d.kitab, paham: d.paham }), { expirationTtl: 120 * 86400 });
  await env.TANYA.put('arsip-v', out);
  await env.TANYA.put('arsip-m', JSON.stringify(metaB));
}

// ---------- jalur pertanyaan yang belum disiapkan (sumber luar koleksi + draf tashih) ----------
// Dipakai bila pohon/bank tidak menjawab. Sumber luar: perpustakaan Turath (api.turath.io), kategori fikih Syafi'i.
// SATU model kuat (src/tanya-draf.js) memilih ibarat dari kutipan koleksi + halaman Turath dan menulis draf jawaban; pemeriksaan ibarat
// dan kalimat dilakukan kode (src/tanya-periksa.js). Pembaca hanya melihat ibarat Turath yang lolos, dengan terjemah bertanda "belum ditashih";
// draf jawaban masuk panel admin untuk ditashih Teungku. Matikan sumber luar dengan variabel LUAR=0.
// Sebelum 25 Des 2026: rantai model + pemeriksa AI kedua, ±86 dtk (model pertama macet 60 dtk). Lihat docs/POHON.md §11.
const TURATH_KAT = { Fikih: 16 };
const bersihHTML = t => String(t || '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').trim();

async function turath(q, kat) {
  const u = 'https://api.turath.io/search?ver=3&q=' + encodeURIComponent(q) + (kat ? '&cat_id=' + kat : '');
  const r = await fetch(u, { headers: { accept: 'application/json', 'user-agent': 'PustakaDigital-TanyaKitab/1.0 (+https://pustakadigital.com/p/tanya)' }, signal: AbortSignal.timeout(15000), cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) throw new Error('turath ' + r.status);
  const d = await r.json();
  return (d.data || []).map(x => { let m = {}; try { m = JSON.parse(x.meta || '{}'); } catch (e) {} return { book_id: x.book_id, page_id: m.page_id, page: m.page, vol: m.vol, kitab: m.book_name || '', penulis: m.author_name || '', bab: (m.headings || []).slice(-1)[0] || '', teks: bersihHTML(x.text) }; }).filter(x => x.book_id && x.page_id && x.teks.length > 40);
}

// halaman Turath untuk istilah yang dipahami (istilah khusus ulama belakangan didahulukan, mis. rokok = الدخان, التنباك, lalu istilah umum bab)
async function halamanTurath(P) {
  const kat = TURATH_KAT[P && P.bidang ? P.bidang : 'Fikih'];
  if (!kat) return { hal: [], alasan: 'Sumber luar koleksi baru tersedia untuk fikih mazhab Syafi\'i.' };
  const bersih = a => [...new Set((a || []).map(x => arNorm(x).trim()).filter(x => x.length > 2))];
  const khusus = bersih(P && P.luar), umum = bersih(P && P.arab);
  const kueri = [...new Set([...khusus.slice(0, 4), ...(khusus.length ? umum.slice(0, 1) : [umum.slice(0, 2).join(' '), ...umum.slice(0, 3)])].filter(Boolean))].slice(0, 5);
  if (!kueri.length) return { hal: [], alasan: 'Istilah Arab pertanyaan belum dapat dirumuskan.' };
  const hal = [], lihat = new Set();
  let gagal = 0;
  const hs = await Promise.all(kueri.map(k => turath(k, kat).then(r => ({ k, r })).catch(() => { gagal++; return { k, r: [] }; })));
  // bergiliran antarkueri supaya satu istilah umum tidak menghabiskan jatah halaman
  for (let i = 0; i < 8 && hal.length < 14; i++) for (const { k, r } of hs) {
    const x = r[i]; if (!x) continue;
    const id = x.book_id + ':' + x.page_id;
    if (!lihat.has(id) && hal.length < 14) { lihat.add(id); hal.push({ ...x, k }); }
  }
  return { hal, gagal: gagal === kueri.length };
}

// kutipan koleksi untuk pertanyaan ini: dari simpanan jawaban utama (pembaca baru saja bertanya), atau dicari ulang (pekerjaan latar)
async function kutipanKoleksi(env, url, ctx, cariUlang) {
  const u = new URL(url.origin + '/api/tanya'); u.searchParams.set('q', url.searchParams.get('q') || '');
  for (const k of ['sebelum', 'peta']) if (url.searchParams.get(k)) u.searchParams.set(k, url.searchParams.get(k));
  try {
    const ada = await caches.default.match(kunciCache(u, petaAktif(env, u) ? '/api/tanya/c20' : '/api/tanya/c4b'));
    if (ada) return ((await ada.json()).hasil || []);
    if (cariUlang) { const r = await hasilCari(env, u, ctx); return (r.status === 200 && r.data.hasil) || []; }
  } catch (e) {}
  return [];
}

// satu pertanyaan → ibarat terperiksa + draf (disimpan bila DRAF=1). Dipakai /api/tanya/luar, panel admin, dan pekerjaan latar.
export async function jalurBaru(env, ctx, url, { cariUlang = false, simpan = true, kutipan: kutipanAda = null, waktu: batasModel = 0, ringan = false } = {}) {
  const sp = url.searchParams;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const sebelum = (sp.get('sebelum') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const t0 = Date.now(), waktu = {};
  const P = await pahami(env, q, sebelum, ctx); waktu.paham = Date.now() - t0;
  const t1 = Date.now();
  const [T, kutipan] = await Promise.all([env.LUAR === '0' ? { hal: [], alasan: 'Sumber luar sedang dinonaktifkan.' } : halamanTurath(P), kutipanAda || kutipanKoleksi(env, url, ctx, cariUlang)]);
  waktu.sumber = Date.now() - t1;
  const h = await cariIbarat(env, ctx, { q, P, kutipan, halaman: T.hal, waktu: batasModel, ringan });
  waktu.model = h.ms || 0; waktu.total = Date.now() - t0;
  if (simpan && (h.status === 'ok' || (h.status === 'kosong' && h.sumber))) {
    const kerja = simpanDraf(env, q, h).then(id => { h.id = id; }).catch(() => {});
    if (ctx) ctx.waitUntil(kerja); else await kerja;
  }
  return { q, sebelum, P, T, h, waktu };
}

async function luar(env, url, ctx) {
  const sp = url.searchParams;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const sebelum = (sp.get('sebelum') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3 || bukanPertanyaan(q)) return json({ luar: true, hasil: [], galat: 'Pertanyaan terlalu pendek.' }, 400);
  if (env.LUAR === '0') return json({ luar: true, hasil: [], alasan: 'Sumber luar sedang dinonaktifkan.' });
  const kunci = kunciCache(url, '/api/tanya/l4'), c = caches.default;
  const ada = await c.match(kunci);
  if (ada) return ada;
  const kv = 'l4:' + await hashKunci(q.toLowerCase() + '|' + sebelum.toLowerCase());
  const kirim = (o, umur) => { const res = json(o, 200, { 'cache-control': 'public, max-age=' + umur }); if (ctx) ctx.waitUntil(c.put(kunci, res.clone())); return res; };
  const simpan = await env.TANYA.get(kv, { type: 'json' });
  if (simpan) return kirim(simpan, 86400);

  if (await lajuPenuh(env) || !(await jatahDraf(env))) return json({ luar: true, hasil: [], galat: PESAN_LAJU }, 429, { 'cache-control': 'no-store' });
  const { P, T, h, waktu } = await jalurBaru(env, ctx, url);
  if (!T.hal.length && T.alasan) return kirim({ luar: true, hasil: [], alasan: T.alasan }, 3600);
  if (!T.hal.length) return T.gagal
    ? json({ luar: true, hasil: [], galat: 'Sumber luar belum dapat dihubungi. Silakan coba lagi nanti.' }, 200, { 'cache-control': 'no-store' })
    : kirim({ luar: true, hasil: [], alasan: 'Tidak ditemukan pembahasan di sumber luar.' }, 3600);
  if (h.status === 'kuota' || h.status === 'galat') return json({ luar: true, hasil: [], waktu, galat: h.status === 'kuota'
    ? 'Pencarian di luar koleksi sudah mencapai batas hari ini. Pertanyaan ini dicatat untuk disiapkan jawabannya.'
    : 'Sumber luar belum dapat diperiksa saat ini. Pertanyaan ini dicatat untuk disiapkan jawabannya.' }, 200, { 'cache-control': 'no-store' });
  const hasil = h.ibarat.filter(x => x.jenis === 'luar').map(x => ({
    kitab: x.pemilik && x.pemilik !== x.penulis ? x.pemilik + ' (' + x.kitab + ')' : x.kitab, penulis: x.pemilik || x.penulis, juz: x.juz, hal: x.hal, bab: x.bab,
    url: x.url, ar: x.ar, tr: x.tr, tashih: false,
  }));
  const o = { luar: true, sumber: 'Turath', hasil, diambil: T.hal.length, dicocok: h.ibarat.length, model: h.model, waktu, paham: P ? P.ulang : '' };
  if (ctx) ctx.waitUntil(env.TANYA.put(kv, JSON.stringify(o), { expirationTtl: 30 * 86400 }));
  return kirim(o, hasil.length ? 86400 : 3600);
}

// dipanggil dari cari() dalam waitUntil (batas ±30 dtk sesudah jawaban terkirim): model diberi waktu 24 dtk; bila gagal, pekerjaan latar mencoba lagi nanti
async function drafLatar(env, ctx, url, kutipan) {
  if (!drafAktif(env)) return;
  const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3 || await adaDraf(env, q)) return;
  const tanda = 'dl:' + await hashKunci(q.toLowerCase());
  if (await env.TANYA.get(tanda)) return; // sudah dicoba dalam satu jam terakhir
  await env.TANYA.put(tanda, '1', { expirationTtl: 3600 });
  if (await pakaiHariIni(env) >= +(env.DRAF_HARIAN || 12) || !(await jatahDraf(env))) return; // yang melewati jatah tetap dikerjakan antrean latar
  await jalurBaru(env, ctx, url, { kutipan, waktu: +(env.IBARAT_WAKTU_LATAR || 22000), ringan: true });
}

// pekerjaan latar: pertanyaan nyata yang belum berjawaban (tanya_belum) dan belum punya draf (mis. saat itu kuota habis) → draf,
// satu per putaran (paling sering tiap 15 menit), berhenti bila panggilan model hari ini sudah mencapai DRAF_HARIAN (baku 10)
async function drafOtomatis(env, ctx) {
  if (!drafAktif(env)) return 'draf tidak aktif';
  if (await pakaiHariIni(env) >= +(env.DRAF_HARIAN || 12)) return 'batas harian draf';
  const { results } = await env.DB.prepare('SELECT q FROM tanya_belum WHERE tepat = 0 ORDER BY n DESC, w DESC LIMIT 300').all();
  const sudah = new Set((await env.DB.prepare('SELECT kunci FROM tanya_draf').all()).results.map(x => x.kunci));
  for (const r of results) {
    if (bukanPertanyaan(r.q) || sudah.has(kunciFrasa(r.q) || r.q.toLowerCase())) continue;
    const u = new URL('https://pustakadigital.com/api/tanya'); u.searchParams.set('q', r.q);
    // berjalan dalam waitUntil (batas ±30 dtk sesudah jawaban): tanpa pencarian koleksi ulang; kutipan koleksi ditambahkan lewat "Cari ulang" di admin
    const j = await jalurBaru(env, ctx, u, { cariUlang: false, ringan: true });
    // tanpa satu pun sumber (mis. bidang di luar fikih): catat sebagai draf kosong, supaya antrean tidak berhenti di pertanyaan ini terus
    if (j.h.status === 'kosong' && !j.h.sumber && j.P && !j.T.gagal) await simpanDraf(env, r.q, { ...j.h, cat: ['Tidak ada sumber yang ditemukan otomatis. Tekan "Cari ulang" untuk mencari di koleksi.'] });
    return 'draf ' + j.h.status + ': ' + r.q;
  }
  return 'tidak ada pertanyaan baru';
}
export async function buatDraf(env, ctx, q) {
  const u = new URL('https://pustakadigital.com/api/tanya'); u.searchParams.set('q', q);
  const j = await jalurBaru(env, ctx, u, { cariUlang: true, simpan: false });
  if (j.h.status === 'ok' || (j.h.status === 'kosong' && j.h.sumber)) j.h.id = await simpanDraf(env, q, j.h);
  return j.h;
}

// ---------- indeks otomatis untuk kitab baru ----------
let OTO_W = 0;
async function jadwalOto(env) {
  if (Date.now() - OTO_W < 900000) return;
  OTO_W = Date.now();
  const w = +(await env.TANYA.get('oto-w') || 0);
  if (Date.now() - w < 900000) return;
  await env.TANYA.put('oto-w', String(Date.now()));
  const st = await otomatis(env);
  const dr = await drafOtomatis(env, null).catch(e => 'draf galat: ' + String(e && e.message || e).slice(0, 120));
  await env.TANYA.put('oto-status', JSON.stringify({ w: Date.now(), st, dr }));
}
// Tiap kali dijalankan: bila daftar.json berubah (kitab baru/diperbarui), kerjakan sedikit demi sedikit: indeks paragraf → gabung → peta topik → gabung.
export async function otomatis(env) {
  if (!env.TANYA || !env.ASSETS) return 'tidak aktif';
  const url = new URL('https://pustakadigital.com/api/tanya/oto');
  const D = await daftar(env, url);
  const sm = await env.TANYA.getWithMetadata('semua', { type: 'stream' });
  if (sm.value) await sm.value.cancel();
  const semVersi = sm.metadata && sm.metadata.versi;
  if (semVersi !== D.versi) {
    const versi = new Map(); let cursor;
    do { const l = await env.TANYA.list({ prefix: 'b:', cursor }); for (const k of l.keys) versi.set(k.name, k.metadata && k.metadata.versi); cursor = l.list_complete ? null : l.cursor; } while (cursor);
    let no = 0, kerja = 0;
    for (const k of D.kitab) for (let i = 0; i < k.bag.length; i++, no++) {
      if (versi.get(`b:${k.slug}:${i}`) === k.versi) continue;
      if (kerja >= 2) return 'indeks berlanjut';
      const u = new URL(url); u.searchParams.set('no', no); await indeks(env, u); kerja++;
    }
    if (kerja) return 'indeks ' + kerja + ' bagian';
    const u = new URL(url); u.searchParams.set('gabung', '1');
    await indeks(env, u); SEM = null;
    return 'paragraf digabung';
  }
  const tm = await env.TANYA.get('topik-m', { type: 'json' });
  if (tm && tm.versi === D.versi) {
    // tanda versi peta topik per kitab (sekali saja), agar kitab baru nanti cukup diperiksa dari tanda kecil ini
    if ((await env.TANYA.get('tkv-siap')) !== D.versi) { for (const k of D.kitab) await env.TANYA.put('tkv:' + k.slug, k.versi); await env.TANYA.put('tkv-siap', D.versi); }
    const stPeta = await otoPeta(env).catch(() => null);
    return stPeta || 'sudah terbaru';
  }
  for (let no = 0; no < D.kitab.length; no++) {
    const k = D.kitab[no];
    if ((await env.TANYA.get('tkv:' + k.slug)) === k.versi) continue;
    const r = await topikKitab(env, url, D, no);
    const j = await r.json();
    return 'topik ' + k.slug + ' ' + j.status;
  }
  await topikGabung(env, D);
  return 'topik digabung';
}

export async function tanya(req, env, url, ctx) {
  if (!env.AI || !env.TANYA) return json({ galat: 'Tanya Kitab belum aktif.' }, 503);
  const p = url.pathname;
  env = { ...env, IP: req.headers.get('cf-connecting-ip') || '' };
  if (p === '/api/tanya/indeks') return indeks(env, url);
  if (p === '/api/tanya/topik') {
    const D = await daftar(env, url);
    if (url.searchParams.has('gabung')) return topikGabung(env, D);
    const no = url.searchParams.get('no');
    if (no !== null) return topikKitab(env, url, D, +no);
    return json({ kitab: D.kitab.length, versi: D.versi }, 200, { 'cache-control': 'no-store' });
  }
  if (p === '/api/tanya/peta') return apiPeta(env, url);
  if (p === '/api/tanya/ringkas') return ringkas(env, url, ctx);
  if (p === '/api/tanya/luar') return luar(env, url, ctx);
  if (p === '/api/tanya/oto') return json({ status: await otomatis(env) }, 200, { 'cache-control': 'no-store' });
  if (p === '/api/tanya/daftar') {
    // akun gratis sudah memakai 5 jadwal Cron, jadi indeks otomatis dijalankan saat halaman Tanya Kitab dibuka (paling sering tiap 15 menit)
    if (ctx) ctx.waitUntil(jadwalOto(env).catch(() => {}));
    const D = await daftar(env, url);
    return json(D.kitab.map(({ slug, judul, penulis, bidang, grup, n }) => ({ slug, judul, penulis, bidang, grup, n })), 200, { 'cache-control': 'public, max-age=300' });
  }
  return cari(env, url, ctx);
}
