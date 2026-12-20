// Tanya Kitab: pertanyaan pembaca dicocokkan (vektor bge-m3, Workers AI) dengan paragraf terjemah kitab.
// Tanpa jawaban karangan AI: hasilnya kutipan kitab apa adanya + tautan ke halaman flipbook.
//   Data teks : /tanya/data/<slug>/indeks.json (teks yang divektorkan) + pNN.json (kutipan, 100 per berkas)
//   Vektor    : KV TANYA, kunci "vek:<slug>" = [n × float32 skala][n × 1024 int8], metadata {versi,n}
//   Indeks    : GET /api/tanya/indeks  (mengindeks kitab yang versinya berubah, satu kitab per panggilan)

const MODEL = '@cf/baai/bge-m3';
const DIM = 1024;
const MEM = new Map(); // slug -> { versi, n, sk, v, t }

const json = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...h } });

async function aset(env, url, path) {
  const r = await env.ASSETS.fetch(new Request(new URL(path, url.origin)));
  if (!r.ok) throw new Error('aset ' + path + ' ' + r.status);
  return r.json();
}

async function vektor(env, slug) {
  const m = MEM.get(slug);
  if (m && Date.now() - m.t < 300000) return m;
  const { value, metadata } = await env.TANYA.getWithMetadata('vek:' + slug, { type: 'arrayBuffer', cacheTtl: 300 });
  if (!value || !metadata) return null;
  const n = metadata.n;
  const o = { versi: metadata.versi, n, sk: new Float32Array(value, 0, n), v: new Int8Array(value, n * 4, n * DIM), t: Date.now() };
  MEM.set(slug, o);
  return o;
}

async function benam(env, teks) {
  const r = await env.AI.run(MODEL, { text: teks });
  return r.data;
}

// --- mengindeks: satu kitab per panggilan ---
async function indeks(env, url) {
  const daftar = await aset(env, url, '/tanya/data/daftar.json');
  const paksa = url.searchParams.get('paksa');
  const laporan = [];
  for (const k of daftar) {
    const lama = await env.TANYA.getWithMetadata('vek:' + k.slug, { type: 'stream' });
    if (lama.value) lama.value.cancel();
    if (lama.metadata && lama.metadata.versi === k.versi && paksa !== k.slug) { laporan.push({ kitab: k.slug, status: 'sudah', n: lama.metadata.n }); continue; }
    const { versi, teks } = await aset(env, url, '/tanya/data/' + k.slug + '/indeks.json');
    const n = teks.length;
    const buf = new ArrayBuffer(n * 4 + n * DIM);
    const sk = new Float32Array(buf, 0, n), v = new Int8Array(buf, n * 4, n * DIM);
    const B = 50;
    for (let i = 0; i < n; i += B) {
      const d = await benam(env, teks.slice(i, i + B));
      d.forEach((x, j) => {
        let mx = 0; for (let t = 0; t < DIM; t++) { const a = Math.abs(x[t]); if (a > mx) mx = a; }
        const s = mx / 127 || 1; sk[i + j] = s;
        const o = (i + j) * DIM; for (let t = 0; t < DIM; t++) v[o + t] = Math.round(x[t] / s);
      });
    }
    await env.TANYA.put('vek:' + k.slug, buf, { metadata: { versi, n } });
    MEM.delete(k.slug);
    laporan.push({ kitab: k.slug, status: 'diindeks', n, versi });
    return json({ selesai: false, laporan }, 200, { 'cache-control': 'no-store' }); // satu kitab per panggilan
  }
  return json({ selesai: true, laporan }, 200, { 'cache-control': 'no-store' });
}

// --- mencari ---
async function cari(env, url, ctx) {
  const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return json({ galat: 'Pertanyaan terlalu pendek.' }, 400);
  const pilih = (url.searchParams.get('kitab') || '').split(',').filter(Boolean);

  const kunci = new Request(url.origin + '/api/tanya?q=' + encodeURIComponent(q.toLowerCase()) + '&kitab=' + pilih.join(','));
  const c = caches.default;
  const ada = await c.match(kunci);
  if (ada) return ada;

  let daftar = await aset(env, url, '/tanya/data/daftar.json');
  if (pilih.length) daftar = daftar.filter(k => pilih.includes(k.slug));
  const [qv] = await benam(env, [q]);
  const Q = Float32Array.from(qv);

  // skor semua paragraf (int8 × float), simpan 24 teratas
  const top = [];
  for (const k of daftar) {
    const V = await vektor(env, k.slug);
    if (!V) continue;
    for (let i = 0, o = 0; i < V.n; i++, o += DIM) {
      let s = 0;
      for (let t = 0; t < DIM; t++) s += V.v[o + t] * Q[t];
      s *= V.sk[i];
      if (top.length < 24 || s > top[top.length - 1].s) {
        top.push({ k, i, s }); top.sort((a, b) => b.s - a.s); if (top.length > 24) top.pop();
      }
    }
  }
  // paling banyak 3 dari satu kitab, total 5
  const per = {}, hasil = [];
  for (const x of top) {
    if (x.s < 0.42) break; // di bawah ini praktis tidak berkaitan
    if ((per[x.k.slug] = (per[x.k.slug] || 0) + 1) > 3) continue;
    hasil.push(x); if (hasil.length === 5) break;
  }
  // ambil kutipan dari potongan berkas
  const pot = {};
  const keluar = [];
  for (const x of hasil) {
    const f = '/tanya/data/' + x.k.slug + '/p' + String(Math.floor(x.i / 100)).padStart(2, '0') + '.json';
    pot[f] = pot[f] || aset(env, url, f);
    const [pid, bab, sub, hal, ar, tr] = (await pot[f])[x.i % 100];
    keluar.push({ kitab: x.k.slug, judul: x.k.judul, penulis: x.k.penulis, pid, bab, sub, hal, ar, tr,
      url: x.k.baca + (hal ? '#hal-' + hal : ''), skor: Math.round(x.s * 1000) / 1000 });
  }
  const res = json({ q, hasil: keluar }, 200, { 'cache-control': 'public, max-age=3600' });
  ctx && ctx.waitUntil(c.put(kunci, res.clone()));
  return res;
}

export async function tanya(req, env, url, ctx) {
  if (!env.AI || !env.TANYA) return json({ galat: 'Tanya Kitab belum aktif.' }, 503);
  if (url.pathname === '/api/tanya/indeks') return indeks(env, url);
  if (url.pathname === '/api/tanya/daftar') return json(await aset(env, url, '/tanya/data/daftar.json'), 200, { 'cache-control': 'public, max-age=300' });
  return cari(env, url, ctx);
}
