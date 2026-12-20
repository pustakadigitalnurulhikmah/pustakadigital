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
//   Uji mutu  : tanya/uji.json (pertanyaan + pola bab yang diharapkan)

const EMB = '@cf/baai/bge-m3';
const RR = '@cf/baai/bge-reranker-base';
const LLM = '@cf/aisingapore/gemma-sea-lion-v4-27b-it';
const DIM = 1024, NB = 128;
const BATAS = { padat: 0.60, rr: 0.03, gabung: 0.62 }; // ambang "berkaitan" (lihat fungsi nilai)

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
const arNorm = t => String(t || '').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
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

// ---------- model bahasa: Gemini → Groq → Workers AI ----------
// Secret: GEMINI_API_KEY (AI Studio, gratis), GROQ_API_KEY (console.groq.com, gratis, opsional).
// Nama model boleh diganti lewat variabel GEMINI_MODEL / GEMINI_MODEL_CEPAT / GROQ_MODEL (dipisah koma).
const GEM_MUTU = 'gemini-flash-latest,gemini-flash-lite-latest';
const GEM_CEPAT = 'gemini-flash-lite-latest,gemini-flash-latest';
const GROQ = 'openai/gpt-oss-120b,openai/gpt-oss-20b';
const daftarM = (v, d) => String(v || d).split(',').map(x => x.trim()).filter(Boolean);

async function gemini1(env, model, o) {
  const cfg = { temperature: o.suhu ?? 0.3, maxOutputTokens: o.maks || 2048 };
  if (o.json) cfg.responseMimeType = 'application/json';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(o.waktu || 25000),
    body: JSON.stringify({ systemInstruction: { parts: [{ text: o.sistem }] }, contents: [{ role: 'user', parts: [{ text: o.pesan }] }], generationConfig: cfg }),
  });
  if (!r.ok) throw new Error('gemini ' + model + ' ' + r.status);
  const d = await r.json();
  const t = ((d.candidates || [])[0]?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
  if (!t.trim()) throw new Error('gemini kosong');
  return t;
}
async function groq1(env, model, o) {
  const body = { model, messages: [{ role: 'system', content: o.sistem }, { role: 'user', content: o.pesan }], temperature: o.suhu ?? 0.3, max_completion_tokens: o.maks || 2048 };
  if (o.json) body.response_format = { type: 'json_object' };
  if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY },
    signal: AbortSignal.timeout(o.waktu || 25000), body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('groq ' + model + ' ' + r.status);
  const d = await r.json();
  const t = d.choices?.[0]?.message?.content || '';
  if (!t.trim()) throw new Error('groq kosong');
  return t;
}
async function workers1(env, o) {
  const x = await env.AI.run(LLM, { messages: [{ role: 'system', content: o.sistem + (o.json ? '\nBalas HANYA dengan JSON yang sah.' : '') }, { role: 'user', content: o.pesan }], max_tokens: Math.min(o.maks || 1024, 1500), temperature: o.suhu ?? 0.3 });
  const t = (x && (x.response || x.choices?.[0]?.message?.content)) || '';
  if (!String(t).trim()) throw new Error('workers kosong');
  return typeof t === 'string' ? t : JSON.stringify(t);
}
// o: {sistem, pesan, json, cepat, maks, suhu, waktu, cek(teks)->bool}
async function llm(env, o) {
  const urut = [];
  if (env.GEMINI_API_KEY) for (const m of daftarM(o.cepat ? env.GEMINI_MODEL_CEPAT : env.GEMINI_MODEL, o.cepat ? GEM_CEPAT : GEM_MUTU)) urut.push(['gemini', m]);
  if (env.GROQ_API_KEY) for (const m of daftarM(env.GROQ_MODEL, GROQ)) urut.push(['groq', m]);
  urut.push(['workers', 'workers']);
  let galat;
  for (const [p, m] of urut) {
    try {
      const t = p === 'gemini' ? await gemini1(env, m, o) : p === 'groq' ? await groq1(env, m, o) : await workers1(env, o);
      const t2 = String(t).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (o.cek && !o.cek(t2)) throw new Error('tidak sah ' + m);
      return { teks: t2, model: p === 'workers' ? 'workers' : m };
    } catch (e) { galat = e; }
  }
  throw galat || new Error('llm gagal');
}
function ambilJSON(t) {
  try { return JSON.parse(t); } catch (e) {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {}
  const c = t.indexOf('['), d = t.lastIndexOf(']');
  if (c >= 0 && d > c) try { return JSON.parse(t.slice(c, d + 1)); } catch (e) {}
  return null;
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
 "langsung": true/false}
"langsung" = false bila persoalan spesifiknya (benda, teknologi, atau praktik modern seperti rokok, telepon genggam, game, bank, asuransi, vaksin) belum ada di zaman para pengarang kitab klasik sehingga tidak mungkin dibahas secara langsung; selain itu true.
Bila ada "Pertanyaan sebelumnya" dan pertanyaan baru adalah kelanjutannya (mis. "kalau perempuan bagaimana?"), lengkapi maksudnya dengan konteks itu dan isi lanjutan=true; bila tidak berkaitan, abaikan pertanyaan sebelumnya.
Jangan memberi fatwa. Istilah harus umum dipakai dalam kitab, bukan istilah modern yang tidak ada di kitab.`;

async function pahami(env, q, sebelum) {
  const kv = 'p3:' + await hashKunci(q.toLowerCase() + '|' + (sebelum || '').toLowerCase());
  const ada = await env.TANYA.get(kv, { type: 'json', cacheTtl: 86400 });
  if (ada) return ada;
  try {
    const o = await llm(env, {
      sistem: SIS_PAHAM, cepat: true, json: true, maks: 700, suhu: 0.2, waktu: 6000,
      pesan: (sebelum ? `Pertanyaan sebelumnya: ${sebelum}\n` : '') + `Pertanyaan: ${q}`,
      cek: t => { const j = ambilJSON(t); return !!(j && typeof j.ulang === 'string'); },
    });
    const j = ambilJSON(o.teks);
    const arr = (x, n) => (Array.isArray(x) ? x : []).map(s => String(s).trim()).filter(Boolean).slice(0, n);
    const p = {
      ulang: String(j.ulang || q).slice(0, 300), istilah: arr(j.istilah, 8), arab: arr(j.arab, 5),
      bidang: String(j.bidang || '').trim(), dugaan: String(j.dugaan || '').slice(0, 400), lanjutan: !!j.lanjutan, langsung: j.langsung !== false, model: o.model,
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
  if (lama && lama.versi === k.versi && lama.lengkap && !url.searchParams.has('ulang')) return json({ no, slug: k.slug, status: 'sudah', nt: lama.t.length }, 200, { 'cache-control': 'no-store' });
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
          sistem: SIS_TOPIK, cepat: true, json: true, maks: 8000, suhu: 0.2, waktu: 40000,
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

async function hasilCari(env, url, ctx) {
  const sp = url.searchParams;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const sebelum = (sp.get('sebelum') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return { status: 400, data: { galat: 'Pertanyaan terlalu pendek.' } };
  const [D, S, TP, P] = await Promise.all([daftar(env, url), semua(env), topik(env).catch(() => null), sp.get('mesin') === '1' ? null : pahami(env, q, sebelum)]);
  if (!S) return { status: 503, data: { galat: 'Tanya Kitab sedang disiapkan. Coba lagi beberapa menit lagi.' } };
  const pilih = saring(D, sp);
  const info = Object.fromEntries(D.kitab.map(k => [k.slug, k]));

  // 1. vektor: pertanyaan asli + maksud yang dipahami + dugaan teks kitab
  const masuk = [q];
  if (P) { masuk.push(P.ulang + (P.istilah.length ? '. ' + P.istilah.join(', ') : '')); if (P.dugaan) masuk.push(P.dugaan); }
  const ev = await benam(env, masuk);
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
    const k = info[c.slug], [pid, bab, sub, hal, ar, tr] = c.d;
    return { kitab: c.slug, judul: k.judul, grup: k.grup, bidang: k.bidang, penulis: k.penulis, pid, bab, sub, hal, ar, tr,
      url: k.baca + (hal ? '#hal-' + hal : ''), halaman: k.halaman, skor: Math.round(c.nilai * 1000) / 1000 };
  };
  const hasil = pilihan.map(bentuk);
  const data = { q, hasil, kitab: pilih.length };
  if (P) data.paham = { ulang: P.ulang, istilah: P.istilah, lanjutan: P.lanjutan, langsung: P.langsung !== false };
  if (!hasil.length) { // pembahasan terdekat (diberi label di halaman)
    const sudah = {};
    data.terdekat = calon.filter(c => !sudah[c.slug] && (sudah[c.slug] = 1)).slice(0, 3).map(bentuk);
  }
  if (sp.get('debug') === '1') data.debug = calon.slice(0, 10).map(c => [c.slug, c.d[2] || c.d[1], +c.padat.toFixed(3), +c.dr.toFixed(3), +c.rr.toFixed(3), +c.ki.toFixed(2), +c.kt.toFixed(2), +c.ka.toFixed(2), +c.nilai.toFixed(3), c.kait]);
  catat(env, ctx, q, sp, hasil, calon[0], P);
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
  for (const k of ['bidang', 'grup', 'kitab', 'sebelum', 'mesin', 'debug']) if (sp.get(k)) u.searchParams.set(k, k === 'sebelum' ? sp.get(k).replace(/\s+/g, ' ').trim().toLowerCase() : sp.get(k));
  return new Request(u.toString());
}

async function cari(env, url, ctx) {
  const kunci = kunciCache(url, '/api/tanya/c4'), c = caches.default;
  const ada = url.searchParams.has('segar') ? null : await c.match(kunci);
  if (ada) { const d = await ada.clone().json(); if (ctx) catat(env, ctx, d.q, url.searchParams, d.hasil, null, d.paham); return ada; }
  const { status, data } = await hasilCari(env, url, ctx);
  const res = json(data, status, { 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' });
  if (status === 200 && ctx) ctx.waitUntil(c.put(kunci, res.clone()));
  return res;
}

// ---------- ringkasan AI (otomatis di atas kutipan) ----------
// Satu uraian utuh (tanpa nomor/daftar), langsung menjawab inti pertanyaan, hanya dari kutipan.
const SISTEM = `Anda adalah penyusun jawaban di Pustaka Digital Nurul Hikmah, perpustakaan kitab Arab klasik beserta terjemahnya.
Tugas: menjawab pertanyaan pembaca HANYA berdasarkan kutipan kitab yang diberikan.

Cara menulis:
- Pahami dulu maksud pembaca (pertanyaan sering memakai bahasa sehari-hari; "maksud pertanyaan" diberikan sebagai bantuan), lalu jawab maksud itu.
- Kalimat pertama langsung menjawab inti pertanyaan (misalnya: hukumnya, jawabannya ya/tidak, pengertiannya, atau caranya), lalu kalimat berikutnya menjelaskan alasan, syarat, rincian, atau pengecualian yang ada dalam kutipan.
- Tulis sebagai satu uraian utuh yang mengalir, satu paragraf; dua paragraf hanya bila memang perlu. Jangan memakai nomor, poin, daftar, judul, atau penanda rujukan seperti [1].
- Panjang sekitar 60–150 kata. Bahasa Indonesia baku yang jernih, hangat, dan mudah dipahami orang awam; istilah kitab boleh dipakai bila sekaligus dijelaskan singkat.
- Bila perlu menyandarkan keterangan, sebut nama kitabnya secara wajar dalam kalimat (misalnya "Dalam Matan Taqrib disebutkan…").
- Bila kutipan memuat beberapa pendapat, sebutkan perbedaannya dengan adil tanpa memilih sendiri.
- Jangan menambah dalil, pendapat, angka, atau keterangan yang tidak ada dalam kutipan, dan jangan berfatwa untuk kasus pribadi.
- Jangan membuka dengan "Berdasarkan kutipan", "Pertanyaan Anda", atau basa-basi lain; jangan menutup dengan saran umum.
- Bila kutipan belum menjawab pertanyaan secara tegas, katakan itu dalam satu kalimat, lalu jelaskan singkat apa yang dibahas kutipan yang berkaitan.
Tulis teks biasa tanpa markdown.`;

// rapikan: buang penanda rujukan, markdown, nomor/poin daftar, pembuka basa-basi; pertahankan paragraf
function rapikan(teks) {
  let t = String(teks).replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\r/g, '');
  t = t.replace(/\s*\[(?:\d+(?:\s*[,–-]\s*\d+)*)\]/g, '').replace(/[*_#`]+/g, '');
  const par = t.split(/\n\s*\n/).map(p => p.split('\n').map(b => b.replace(/^\s*(?:[-•–]|\d+[.)])\s+/, '').trim()).filter(Boolean).join(' '))
    .map(p => p.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim()).filter(Boolean);
  if (par.length) par[0] = par[0].replace(/^(?:berdasarkan|menurut) (?:kutipan|keterangan)[^,]*,\s*/i, '').replace(/^./, c => c.toUpperCase());
  return par.slice(0, 3).join('\n\n');
}

async function ringkas(env, url, ctx) {
  const kunci = kunciCache(url, '/api/tanya/r7'), c = caches.default;
  const ada = await c.match(kunci);
  if (ada) return ada;
  const r = await cari(env, url, null);
  const d = await r.json();
  if (!d.hasil || !d.hasil.length) return json({ ringkas: null });
  const kv = 'r7:' + await hashKunci(d.q.toLowerCase() + '|' + (url.searchParams.get('sebelum') || '').toLowerCase() + '|' + d.hasil.map(h => h.kitab + ':' + h.pid).join(','));
  const simpan = await env.TANYA.get(kv, { type: 'json' });
  const kirim = (o, umur) => {
    const res = json(o, 200, { 'cache-control': 'public, max-age=' + umur });
    if (ctx) ctx.waitUntil(c.put(kunci, res.clone()));
    return res;
  };
  if (simpan) return kirim(simpan, 86400);

  const kutipan = d.hasil.map((h, i) => `Kutipan ${i + 1} — ${h.judul}${h.bab ? ' – ' + h.bab : ''}${h.sub ? ' › ' + h.sub : ''}:\n${h.tr.replace(/\*\*/g, '').slice(0, 1600)}`).join('\n\n');
  const pesan = `Pertanyaan: ${d.q}` + (d.paham ? `\nMaksud pertanyaan: ${d.paham.ulang}` : '') + (d.paham && d.paham.langsung === false ? '\nCatatan: persoalan ini tidak ada di zaman para pengarang kitab sehingga tidak dibahas secara langsung. Mulailah dengan menyatakan bahwa kitab-kitab ini tidak menyebutnya secara langsung, lalu jelaskan pembahasan terkait dalam kutipan yang dapat menjadi dasar pertimbangan, tanpa menyimpulkan sendiri hukum persoalan itu, dan sarankan menanyakan kepada guru.' : '') + `\n\nKutipan kitab:\n\n${kutipan}`;
  let teks = '', model = '';
  try {
    const o = await llm(env, { sistem: SISTEM, pesan, maks: 4096, suhu: 0.3, cek: t => rapikan(t).length > 40 });
    teks = rapikan(o.teks); model = o.model;
  } catch (e) {}
  if (!teks) return json({ ringkas: null, galat: 'Ringkasan belum dapat dibuat. Silakan baca kutipan di bawah.' }, 200, { 'cache-control': 'no-store' });
  const o = { ringkas: teks, n: d.hasil.length, model };
  if (ctx) ctx.waitUntil(env.TANYA.put(kv, JSON.stringify(o), { expirationTtl: 60 * 86400 }));
  return kirim(o, 86400);
}

export async function tanya(req, env, url, ctx) {
  if (!env.AI || !env.TANYA) return json({ galat: 'Tanya Kitab belum aktif.' }, 503);
  const p = url.pathname;
  if (p === '/api/tanya/indeks') return indeks(env, url);
  if (p === '/api/tanya/topik') {
    const D = await daftar(env, url);
    if (url.searchParams.has('gabung')) return topikGabung(env, D);
    const no = url.searchParams.get('no');
    if (no !== null) return topikKitab(env, url, D, +no);
    return json({ kitab: D.kitab.length, versi: D.versi }, 200, { 'cache-control': 'no-store' });
  }
  if (p === '/api/tanya/ringkas') return ringkas(env, url, ctx);
  if (p === '/api/tanya/daftar') {
    const D = await daftar(env, url);
    return json(D.kitab.map(({ slug, judul, penulis, bidang, grup, n }) => ({ slug, judul, penulis, bidang, grup, n })), 200, { 'cache-control': 'public, max-age=300' });
  }
  return cari(env, url, ctx);
}
