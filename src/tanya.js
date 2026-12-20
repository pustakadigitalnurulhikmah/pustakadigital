// Tanya Kitab: pertanyaan pembaca dicocokkan dengan paragraf terjemah SEMUA kitab di Pustaka Digital.
// Hasil utama = kutipan kitab apa adanya (Arab + terjemah + halaman flipbook). Ringkasan AI otomatis di atas kutipan, hanya dari kutipan itu.
//
//   Data teks : /tanya/data/daftar.json, /tanya/data/<slug>/pNNN.json (20 unit per berkas), <slug>/teks.json (yang divektorkan)
//   Vektor    : bge-m3 (Workers AI), disimpan 1 bit per dimensi (128 byte per potongan)
//               KV TANYA "b:<slug>:<i>" = satu bagian  [k×128 bit][k×uint16 unit], metadata {versi}
//               KV TANYA "semua"         = gabungan    [u32 panjang header][header JSON][bit][unit], metadata {versi}
//   Mencari   : skor asimetris (vektor pertanyaan float × bit) atas semua potongan → 30 unit teratas
//               → reranker bge + kecocokan kata → saring yang benar-benar berkaitan
//   Indeks    : GET /api/tanya/indeks?no=0..N-1 (satu bagian per panggilan), lalu /api/tanya/indeks?gabung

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

// ---------- mencari ----------
const HENTI = new Set('apa apakah bagaimana gimana mengapa kenapa siapa kapan dimana mana berapa yang dan atau di ke dari dalam pada untuk dengan itu ini adalah ialah tentang hukum hukumnya boleh bolehkah tidak bukan jika kalau bila maka saja seperti oleh kepada bagi para sang orang ada menurut kitab dalil cara apabila sebuah suatu agar supaya juga lagi sudah belum akan bisa dapat harus wajib sunah'.split(' '));
function kata(t) {
  return [...new Set(t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !HENTI.has(w)))];
}
function cocokKata(qk, teks) {
  if (!qk.length) return 0;
  const t = ' ' + teks.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`]/g, '') + ' ';
  let n = 0;
  for (const w of qk) if (t.includes(w)) n++;
  return n / qk.length;
}

function saring(D, sp) {
  const bid = (sp.get('bidang') || '').split(',').filter(Boolean);
  const grp = (sp.get('grup') || '').split(',').filter(Boolean);
  const kit = (sp.get('kitab') || '').split(',').filter(Boolean);
  return D.kitab.filter(k => (!bid.length || bid.includes(k.bidang)) && (!grp.length || grp.includes(k.grup)) && (!kit.length || kit.includes(k.slug)));
}

async function hasilCari(env, url, ctx) {
  const sp = url.searchParams;
  const q = (sp.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return { status: 400, data: { galat: 'Pertanyaan terlalu pendek.' } };
  const D = await daftar(env, url);
  const S = await semua(env);
  if (!S) return { status: 503, data: { galat: 'Tanya Kitab sedang disiapkan. Coba lagi beberapa menit lagi.' } };
  const pilih = saring(D, sp);
  const info = Object.fromEntries(D.kitab.map(k => [k.slug, k]));

  const [qv] = await benam(env, [q]);
  // tabel 128 × 256: jumlah ±q untuk tiap nilai byte
  const T = new Float32Array(NB * 256);
  for (let b = 0; b < NB; b++) {
    const o = b * 256; let s0 = 0;
    for (let j = 0; j < 8; j++) s0 -= qv[b * 8 + j];
    T[o] = s0;
    for (let v = 1; v < 256; v++) { const lo = v & -v; T[o + v] = T[o + (v ^ lo)] + 2 * qv[b * 8 + (31 - Math.clz32(lo))]; }
  }
  const K = 90, topS = new Float32Array(K).fill(-1e9), topI = new Int32Array(K).fill(-1);
  let minI = 0;
  for (const k of pilih) {
    const r = S.pos[k.slug]; if (!r) continue;
    for (let i = r[0]; i < r[1]; i++) {
      const o = i * NB; let s = 0;
      for (let b = 0; b < NB; b++) s += T[(b << 8) | S.bit[o + b]];
      if (s > topS[minI]) {
        topS[minI] = s; topI[minI] = i;
        for (let z = 0; z < K; z++) if (topS[z] < topS[minI]) minI = z;
      }
    }
  }
  // vektor -> unit (ambil skor terbaik per unit)
  const slugDari = i => { for (const k of S.kepala) { const r = S.pos[k.slug]; if (i >= r[0] && i < r[1]) return k.slug; } };
  const unit = new Map();
  for (let z = 0; z < K; z++) {
    if (topI[z] < 0) continue;
    const slug = slugDari(topI[z]), u = S.unit[topI[z]], key = slug + ':' + u, sk = topS[z] / 25.5; // ≈ kosinus
    if (!unit.has(key) || unit.get(key).padat < sk) unit.set(key, { slug, u, padat: sk });
  }
  const calon = [...unit.values()].sort((a, b) => b.padat - a.padat).slice(0, 24);
  // ambil teksnya
  const berkas = {};
  await Promise.all(calon.map(async c => {
    const f = `/tanya/data/${c.slug}/p${String(Math.floor(c.u / 20)).padStart(3, '0')}.json`;
    berkas[f] = berkas[f] || aset(env, url, f);
    c.d = (await berkas[f])[c.u % 20];
  }));
  // reranker + kecocokan kata
  const qk = kata(q);
  let rr = [];
  if (calon.length) {
    try {
      const r = await env.AI.run(RR, { query: q, contexts: calon.map(c => ({ text: ([c.d[1], c.d[2]].filter(Boolean).join(' · ') + '\n' + c.d[5].replace(/\*\*/g, '')).slice(0, 1200) })), top_k: calon.length });
      rr = r.response || [];
    } catch (e) { rr = []; }
  }
  for (const x of rr) if (calon[x.id]) calon[x.id].rr = x.score;
  for (const c of calon) {
    c.rr = c.rr || 0;
    c.kj = cocokKata(qk, (c.d[1] || '') + ' ' + (c.d[2] || ''));
    c.kt = cocokKata(qk, c.d[5]);
    c.nilai = c.padat + 0.25 * c.rr + 0.06 * c.kj + 0.05 * c.kt;
    c.kait = c.padat >= BATAS.padat || c.rr >= BATAS.rr || (c.nilai >= BATAS.gabung && c.kt > 0);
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
  const hasil = pilihan.map(c => {
    const k = info[c.slug], [pid, bab, sub, hal, ar, tr] = c.d;
    return { kitab: c.slug, judul: k.judul, grup: k.grup, bidang: k.bidang, penulis: k.penulis, pid, bab, sub, hal, ar, tr,
      url: k.baca + (hal ? '#hal-' + hal : ''), halaman: k.halaman, skor: Math.round(c.nilai * 1000) / 1000 };
  });
  catat(env, ctx, q, sp, hasil, calon[0]);
  return { status: 200, data: { q, hasil, kitab: pilih.length } };
}

let LOG_SIAP = false;
function catat(env, ctx, q, sp, hasil, puncak) {
  if (!env.DB || !ctx) return;
  ctx.waitUntil((async () => {
    try {
      if (!LOG_SIAP) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS tanya_log (id INTEGER PRIMARY KEY AUTOINCREMENT, w INTEGER, q TEXT, saring TEXT, n INTEGER, skor REAL, teratas TEXT)').run(); LOG_SIAP = true; }
      const f = ['bidang', 'grup', 'kitab'].map(k => sp.get(k) ? k + '=' + sp.get(k) : '').filter(Boolean).join('&');
      await env.DB.prepare('INSERT INTO tanya_log (w,q,saring,n,skor,teratas) VALUES (?,?,?,?,?,?)')
        .bind(Date.now(), q, f, hasil.length, puncak ? Math.round(puncak.nilai * 1000) / 1000 : null, hasil[0] ? hasil[0].kitab + ' ' + hasil[0].pid : (puncak ? '(tak berkaitan) ' + puncak.slug + ' ' + puncak.d[0] : '')).run();
    } catch (e) {}
  })());
}

function kunciCache(url, jalur) {
  const sp = url.searchParams, u = new URL(url.origin + jalur);
  u.searchParams.set('q', (sp.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase());
  for (const k of ['bidang', 'grup', 'kitab']) if (sp.get(k)) u.searchParams.set(k, sp.get(k));
  return new Request(u.toString());
}

async function cari(env, url, ctx) {
  const kunci = kunciCache(url, '/api/tanya/c2'), c = caches.default;
  const ada = await c.match(kunci);
  if (ada) { const d = await ada.clone().json(); if (ctx) catat(env, ctx, d.q, url.searchParams, d.hasil, null); return ada; }
  const { status, data } = await hasilCari(env, url, ctx);
  const res = json(data, status, { 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' });
  if (status === 200 && ctx) ctx.waitUntil(c.put(kunci, res.clone()));
  return res;
}

// ---------- ringkasan AI (otomatis di atas kutipan) ----------
// Model: secret GEMINI_API_KEY (AI Studio). Urutan model dicoba satu per satu (GEMINI_MODEL boleh berisi
// beberapa nama dipisah koma); bila semua gagal/kuota habis → cadangan Workers AI.
// Jawaban berupa satu uraian utuh (tanpa nomor/daftar), langsung menjawab inti pertanyaan, hanya dari kutipan.
const MODEL_GEMINI = 'gemini-3.1-pro-preview,gemini-4-argon,gemini-3.8-flash';
const SISTEM = `Anda adalah penyusun jawaban di Pustaka Digital Nurul Hikmah, perpustakaan kitab Arab klasik beserta terjemahnya.
Tugas: menjawab pertanyaan pembaca HANYA berdasarkan kutipan kitab yang diberikan.

Cara menulis:
- Kalimat pertama langsung menjawab inti pertanyaan (misalnya: hukumnya, jawabannya ya/tidak, pengertiannya, atau caranya), lalu kalimat berikutnya menjelaskan alasan, syarat, rincian, atau pengecualian yang ada dalam kutipan.
- Tulis sebagai satu uraian utuh yang mengalir, satu paragraf; dua paragraf hanya bila memang perlu. Jangan memakai nomor, poin, daftar, judul, atau penanda rujukan seperti [1].
- Panjang sekitar 60–150 kata. Bahasa Indonesia baku yang jernih, hangat, dan mudah dipahami orang awam; istilah fikih boleh dipakai bila sekaligus dijelaskan singkat.
- Bila perlu menyandarkan keterangan, sebut nama kitabnya secara wajar dalam kalimat (misalnya "Dalam Matan Taqrib disebutkan…").
- Bila kutipan memuat beberapa pendapat, sebutkan perbedaannya dengan adil tanpa memilih sendiri.
- Jangan menambah dalil, pendapat, angka, atau keterangan yang tidak ada dalam kutipan, dan jangan berfatwa untuk kasus pribadi.
- Jangan membuka dengan "Berdasarkan kutipan", "Pertanyaan Anda", atau basa-basi lain; jangan menutup dengan saran umum.
- Bila kutipan belum menjawab pertanyaan secara tegas, katakan itu dalam satu kalimat, lalu jelaskan singkat apa yang dibahas kutipan yang berkaitan.
Tulis teks biasa tanpa markdown.`;

async function gemini1(env, model, pesan) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SISTEM }] },
      contents: [{ role: 'user', parts: [{ text: pesan }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 4096 },
    }),
  });
  if (!r.ok) throw new Error('gemini ' + model + ' ' + r.status);
  const d = await r.json();
  const t = ((d.candidates || [])[0]?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
  if (!t.trim()) throw new Error('gemini kosong');
  return t;
}

async function gemini(env, pesan) {
  if (!env.GEMINI_API_KEY) throw new Error('tanpa kunci');
  const daftarModel = String(env.GEMINI_MODEL || MODEL_GEMINI).split(',').map(x => x.trim()).filter(Boolean);
  let galat;
  for (const m of daftarModel) {
    try { return { teks: await gemini1(env, m, pesan), model: m }; } catch (e) { galat = e; }
  }
  throw galat || new Error('gemini gagal');
}

async function workersAI(env, pesan) {
  const o = await env.AI.run(LLM, { messages: [{ role: 'system', content: SISTEM }, { role: 'user', content: pesan }], max_tokens: 600, temperature: 0.3 });
  return { teks: (o && (o.response || o.choices?.[0]?.message?.content)) || '', model: 'workers' };
}

// rapikan: buang penanda rujukan, markdown, nomor/poin daftar, pembuka basa-basi; pertahankan paragraf
function rapikan(teks) {
  let t = String(teks).replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\r/g, '');
  t = t.replace(/\s*\[(?:\d+(?:\s*[,–-]\s*\d+)*)\]/g, '').replace(/[*_#`]+/g, '');
  const par = t.split(/\n\s*\n/).map(p => p.split('\n').map(b => b.replace(/^\s*(?:[-•–]|\d+[.)])\s+/, '').trim()).filter(Boolean).join(' '))
    .map(p => p.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim()).filter(Boolean);
  if (par.length) par[0] = par[0].replace(/^(?:berdasarkan|menurut) (?:kutipan|keterangan)[^,]*,\s*/i, '').replace(/^./, c => c.toUpperCase());
  return par.slice(0, 3).join('\n\n');
}

async function hashKunci(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}

async function ringkas(env, url, ctx) {
  const kunci = kunciCache(url, '/api/tanya/r4'), c = caches.default;
  const ada = await c.match(kunci);
  if (ada) return ada;
  const r = await cari(env, url, null);
  const d = await r.json();
  if (!d.hasil || !d.hasil.length) return json({ ringkas: null });
  // cache tetap (KV) per pertanyaan + kutipan yang sama
  const kv = 'r4:' + await hashKunci(d.q.toLowerCase() + '|' + d.hasil.map(h => h.kitab + ':' + h.pid).join(','));
  const simpan = await env.TANYA.get(kv, { type: 'json' });
  const kirim = (o, umur) => {
    const res = json(o, 200, { 'cache-control': 'public, max-age=' + umur });
    if (ctx) ctx.waitUntil(c.put(kunci, res.clone()));
    return res;
  };
  if (simpan) return kirim(simpan, 86400);

  const kutipan = d.hasil.map((h, i) => `Kutipan ${i + 1} — ${h.judul}${h.bab ? ' – ' + h.bab : ''}${h.sub ? ' › ' + h.sub : ''}:\n${h.tr.replace(/\*\*/g, '').slice(0, 1600)}`).join('\n\n');
  const pesan = `Pertanyaan: ${d.q}\n\nKutipan kitab:\n\n${kutipan}`;
  let teks = '', model = '';
  for (const f of [gemini, workersAI]) {
    try {
      const o = await f(env, pesan);
      const t = rapikan(o.teks);
      if (t.length > 40) { teks = t; model = o.model; break; }
    } catch (e) {}
  }
  if (!teks) return json({ ringkas: null, galat: 'Ringkasan belum dapat dibuat. Silakan baca kutipan di bawah.' }, 200, { 'cache-control': 'no-store' });
  const o = { ringkas: teks, n: d.hasil.length, model };
  if (ctx) ctx.waitUntil(env.TANYA.put(kv, JSON.stringify(o), { expirationTtl: 60 * 86400 }));
  return kirim(o, 86400);
}

export async function tanya(req, env, url, ctx) {
  if (!env.AI || !env.TANYA) return json({ galat: 'Tanya Kitab belum aktif.' }, 503);
  const p = url.pathname;
  if (p === '/api/tanya/indeks') return indeks(env, url);
  if (p === '/api/tanya/ringkas') return ringkas(env, url, ctx);
  if (p === '/api/tanya/uji-gemini') { // diagnosis sementara: tanpa menampilkan kunci
    const out = { kunci: !!env.GEMINI_API_KEY };
    try {
      const l = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY || '' } });
      const j = await l.json();
      out.daftar = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''));
      if (!l.ok) out.daftarGalat = JSON.stringify(j).slice(0, 300);
    } catch (e) { out.daftarGalat = String(e); }
    out.uji = [];
    for (const m of String(url.searchParams.get('m') || env.GEMINI_MODEL || MODEL_GEMINI).split(',')) {
      const t = Date.now();
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY || '' }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Jawab satu kata: ibu kota Indonesia?' }] }] }) });
        const tx = await r.text();
        out.uji.push({ m, s: r.status, ms: Date.now() - t, isi: tx.slice(0, 300) });
      } catch (e) { out.uji.push({ m, ms: Date.now() - t, galat: String(e) }); }
    }
    return json(out, 200, { 'cache-control': 'no-store' });
  }
  if (p === '/api/tanya/daftar') {
    const D = await daftar(env, url);
    return json(D.kitab.map(({ slug, judul, penulis, bidang, grup, n }) => ({ slug, judul, penulis, bidang, grup, n })), 200, { 'cache-control': 'public, max-age=300' });
  }
  return cari(env, url, ctx);
}
