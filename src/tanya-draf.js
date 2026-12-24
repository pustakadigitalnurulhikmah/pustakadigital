// Tanya Kitab — jalur pertanyaan yang belum disiapkan jawabannya (docs/POHON.md §11).
//   1. Pencari ibarat: SATU model kuat (variabel MODEL_IBARAT, baku gemini:gemini-3.5-flash), tanpa rantai cadangan.
//      Ia membaca kutipan kitab koleksi (K) dan halaman Turath (H), memilih ibarat, lalu menulis draf jawaban.
//   2. Pemeriksa kode (src/tanya-periksa.js): ibarat harus tertulis persis di sumbernya, kalimat harus bersandar pada ibarat yang lolos.
//   3. Draf disimpan di D1 "tanya_draf" (status draf) untuk ditashih Teungku di /p/admin. Tidak ada yang masuk bank tanpa tashih:
//      yang disetujui (status disetujui) baru dipakai menjawab pembaca, lalu dibukukan ke tanya/peta/jawab/*.txt lewat alat/peta/draf-bank.mjs.
// Aktif hanya bila var DRAF="1" dan tabel sudah dibuat (alat/migrasi/0001-tanya-draf.sql).
import { llm, ambilJSON } from './tanya-llm.js';
import { periksaIbarat, periksaKalimat, sekitar } from './tanya-periksa.js';
import { kunciFrasa, bersihKutip } from './tanya-kunci.js';

export const MODEL_BAKU = 'gemini:gemini-3.5-flash,gemini:gemini-3.8-flash'; // dua Gemini Flash setara; yang kedua hanya bila yang pertama sibuk
export const modelIbarat = env => env.MODEL_IBARAT || MODEL_BAKU;
export const drafAktif = env => env.DRAF === '1' && !!env.DB;
const STATUS = new Set(['draf', 'disetujui', 'ditolak', 'dibukukan']);

const SIS = `Anda peneliti kitab-kitab Arab klasik mazhab Syafi'i (fikih) dan Ahlus Sunnah (akidah, tasawuf) yang menyiapkan draf jawaban untuk ditashih seorang guru.
Diberikan pertanyaan pembaca dan sumber bernomor:
- K1, K2, … = kutipan kitab koleksi Pustaka Digital (teks Arab + terjemah Indonesianya);
- H1, H2, … = halaman kitab lain dari perpustakaan Turath (teks Arab saja; bagian hasyiyah ditandai "(bagian: …)").

Langkah 1 — ibarat. Pilih paling banyak 6 ibarat yang BENAR-BENAR membahas pokok pertanyaan secara langsung. Abaikan sumber yang hanya memuat kata yang sama.
Untuk tiap ibarat: "s" = kode sumbernya; "ibarat" = salinan PERSIS dari teks Arab sumber itu, huruf demi huruf, satu bagian yang bersambung (8–80 kata), tanpa menambah, membuang, menggabungkan dua tempat, atau mengubah kata; "arti" = terjemah Indonesia yang setia (untuk K boleh memakai terjemah yang diberikan bila setia); "pemilik" = siapa yang berpendapat (penulis hasyiyah untuk bagian hasyiyah; bila ia menukil, sebut yang dinukil).
Dahulukan sumber K bila membahas pertanyaan. Bila ulama berselisih, ambil ibarat dari tiap pihak; pendapat ulama Syafi'iyyah didahulukan.

Langkah 2 — draf jawaban 2–6 kalimat bahasa Indonesia yang jernih untuk orang awam. Kalimat pertama langsung menjawab (hukumnya / ya-tidak / pengertiannya) dan sedapat mungkin bersandar pada ibarat dari sumber K. Tiap kalimat: "k" = kalimatnya, "i" = nomor urut ibarat pendukung dalam daftar "ibarat" di atas (mulai 1).
Jangan menulis angka, syarat, nama ulama, atau klaim ijmak/sepakat yang tidak tertulis di ibarat pendukungnya. Sebut pemilik pendapat bila berselisih. Jangan berfatwa untuk kasus pribadi, jangan basa-basi, jangan menulis [1] di dalam kalimat.
Bila tidak ada sumber yang membahas langsung, kembalikan "ibarat": [] dan "kalimat": [].

Balas HANYA dengan JSON:
{"judul": "nama masalah singkat", "arab": "istilah Arab masalahnya", "tegas": true, "ibarat": [{"s": "K1", "ibarat": "…", "arti": "…", "pemilik": "…"}], "kalimat": [{"k": "…", "i": [1]}]}`;

// sumber dari kutipan koleksi (bentuk bentukKutipan) dan halaman Turath (bentuk turath())
export function susunSumber(kutipan, halaman) {
  const s = [];
  for (const h of (kutipan || []).slice(0, 8)) if (h && h.ar) s.push({ kode: 'K' + (s.filter(x => x.jenis === 'koleksi').length + 1), jenis: 'koleksi', teks: bersihKutip(h.ar), terjemah: bersihKutip(h.tr || ''), kitab: h.judul || h.kitab, slug: h.kitab, pid: h.pid, penulis: h.penulis || '', bab: [h.bab, h.sub].filter(Boolean).join(' › '), hal: h.hal || '', url: h.url || '' });
  (halaman || []).forEach((x, i) => s.push({ kode: 'H' + (i + 1), jenis: 'luar', teks: x.teks, kueri: x.k || '', kitab: x.kitab, penulis: x.penulis || '', juz: x.vol || '', hal: x.page || '', bab: x.bab || '', url: `https://app.turath.io/book/${x.book_id}?page=${x.page_id}` }));
  return s;
}
// ringan: untuk pekerjaan latar dalam waitUntil (±30 dtk) — sumber lebih sedikit dan lebih pendek supaya model selesai ±15 dtk
function pesan(q, P, S, ringan) {
  const kepala = `Pertanyaan: ${q}` + (P && P.ulang ? `\nMaksud: ${P.ulang}` : '');
  const nK = ringan ? 1200 : 2400, nH = ringan ? 1800 : 3200;
  return kepala + '\n\n' + S.map(s => s.jenis === 'koleksi'
    ? `${s.kode} — ${s.kitab} (${s.penulis})${s.bab ? ', ' + s.bab : ''}:\nArab: ${s.teks.slice(0, nK)}\nTerjemah: ${s.terjemah.slice(0, nK)}`
    : `${s.kode} — ${s.kitab} (${s.penulis}), juz ${s.juz || '-'} hlm ${s.hal || '-'}${s.bab ? ', bab: ' + s.bab : ''}:\n${sekitar(s.teks, s.kueri, nH)}`).join('\n\n');
}

// → {status: 'ok'|'kosong'|'kuota'|'galat', judul, arab, tegas, ibarat:[...], kalimat:[...], buang:[...], cat:[...], model, ms}
export async function cariIbarat(env, ctx, { q, P, kutipan, halaman, waktu, ringan }) {
  const S = susunSumber(ringan ? (kutipan || []).slice(0, 5) : kutipan, ringan ? (halaman || []).slice(0, 8) : halaman), spek = modelIbarat(env);
  if (!S.length) return { status: 'kosong', alasan: 'tidak ada sumber', ibarat: [], kalimat: [], buang: [], cat: [], model: spek };
  const t0 = Date.now();
  let j;
  try {
    const o = await llm(env, {
      sistem: SIS, hanya: spek, tahap: 'ibarat', json: true, maks: 8192, suhu: 0, waktu: waktu || +(env.IBARAT_WAKTU || 50000),
      pesan: pesan(q, P, S, ringan), pikir: env.IBARAT_PIKIR || 'low',
      cek: t => { const x = ambilJSON(t); return !!(x && Array.isArray(x.ibarat)); },
    }, ctx);
    j = ambilJSON(o.teks);
  } catch (e) {
    const m = String(e && e.message || e);
    return { status: /kuota|429|PerDay|batas|dilewati/i.test(m) ? 'kuota' : 'galat', alasan: m.slice(0, 200), ibarat: [], kalimat: [], buang: [], cat: [], model: spek, ms: Date.now() - t0 };
  }
  const ms = Date.now() - t0;
  const { lolos, buang } = periksaIbarat(j.ibarat, S);
  const asal = new Map(lolos.map((y, n) => [y.asal, n + 1]));
  const kal = (Array.isArray(j.kalimat) ? j.kalimat : []).map(x => ({ k: x && x.k, i: (Array.isArray(x && x.i) ? x.i : [x && x.i]).map(n => asal.get(Number(n))).filter(Boolean) }));
  const pk = periksaKalimat(kal, lolos);
  const peta = new Map(S.map(s => [s.kode, s]));
  const ibarat = lolos.map(y => { const s = peta.get(y.s); return { jenis: y.jenis, kitab: s.kitab, slug: s.slug, pid: s.pid, penulis: s.penulis, pemilik: y.pemilik, juz: s.juz || '', hal: s.hal, bab: s.bab, url: s.url, ar: y.ar, tr: y.tr, ragu: y.ragu }; });
  return {
    status: ibarat.length ? 'ok' : 'kosong', judul: String(j.judul || '').slice(0, 120), arab: String(j.arab || '').slice(0, 120), tegas: j.tegas !== false && pk.kalimat.length > 0,
    ibarat, kalimat: pk.kalimat, buang: [...buang.map(x => ({ ...x, jenis: 'ibarat' })), ...pk.buang.map(x => ({ ...x, jenis: 'kalimat' }))], cat: pk.cat, model: spek, ms, sumber: S.length,
  };
}

// ---------- D1 ----------
export const SKEMA = [
  'CREATE TABLE IF NOT EXISTS tanya_draf (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, kunci TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT \'draf\', isi TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, model TEXT, ms INTEGER, dibuat INTEGER NOT NULL, diubah INTEGER NOT NULL, catatan TEXT)',
  'CREATE INDEX IF NOT EXISTS idx_tanya_draf_status ON tanya_draf(status, diubah DESC)',
  'CREATE TABLE IF NOT EXISTS tanya_draf_kunci (kunci TEXT PRIMARY KEY, id INTEGER NOT NULL)',
];

export async function simpanDraf(env, q, h) {
  if (!drafAktif(env) || !h || h.status === 'kuota' || h.status === 'galat') return null;
  const kunci = kunciFrasa(q) || q.toLowerCase(), w = Date.now();
  const isi = JSON.stringify({ judul: h.judul, arab: h.arab, tegas: h.tegas, kalimat: h.kalimat, ibarat: h.ibarat, buang: h.buang, cat: h.cat, frasa: [q], sumber: h.sumber || 0 });
  const ada = await env.DB.prepare('SELECT id, status, isi FROM tanya_draf WHERE kunci = ?').bind(kunci).first();
  if (!ada) {
    const r = await env.DB.prepare('INSERT INTO tanya_draf (q,kunci,status,isi,n,model,ms,dibuat,diubah) VALUES (?,?,\'draf\',?,1,?,?,?,?)').bind(q, kunci, isi, h.model || '', h.ms || 0, w, w).run();
    return r.meta && r.meta.last_row_id;
  }
  let lama = {}; try { lama = JSON.parse(ada.isi); } catch (e) {}
  // draf yang belum ditashih boleh diganti hasil yang lebih kaya; yang sudah ditashih tidak disentuh
  if (ada.status === 'draf' && (h.kalimat.length > (lama.kalimat || []).length || h.ibarat.length > (lama.ibarat || []).length))
    await env.DB.prepare('UPDATE tanya_draf SET isi = ?, n = n + 1, model = ?, ms = ?, diubah = ? WHERE id = ?').bind(isi, h.model || '', h.ms || 0, w, ada.id).run();
  else await env.DB.prepare('UPDATE tanya_draf SET n = n + 1 WHERE id = ?').bind(ada.id).run();
  return ada.id;
}

export async function adaDraf(env, q) {
  if (!drafAktif(env)) return null;
  try { return await env.DB.prepare('SELECT id, status FROM tanya_draf WHERE kunci = ?').bind(kunciFrasa(q) || q.toLowerCase()).first(); } catch (e) { return null; }
}

// Jawaban yang sudah ditashih Teungku dipakai menjawab pembaca (sebelum dibukukan ke bank berkas).
// → {hasil, jawab} dengan bentuk yang sama seperti jawaban baku.
export async function drafDisetujui(env, q) {
  if (!drafAktif(env)) return null;
  let r;
  try {
    r = await env.DB.prepare('SELECT d.id, d.isi FROM tanya_draf_kunci k JOIN tanya_draf d ON d.id = k.id WHERE k.kunci = ? AND d.status IN (\'disetujui\',\'dibukukan\')').bind(kunciFrasa(q)).first();
  } catch (e) { return null; }
  if (!r) return null;
  let d; try { d = JSON.parse(r.isi); } catch (e) { return null; }
  const kol = d.ibarat.map((x, n) => [x, n]).filter(([x]) => x.jenis === 'koleksi');
  const nomor = new Map(kol.map(([, n], j) => [n + 1, j + 1]));
  const hasil = kol.map(([x]) => ({ kitab: x.slug, judul: x.kitab, penulis: x.penulis, pid: String(x.pid || ''), bab: x.bab, sub: '', hal: x.hal, ar: x.ar, tr: x.tr, url: x.url, tashih: true }));
  const luar = d.ibarat.filter(x => x.jenis === 'luar').map(x => ({ kitab: x.pemilik && x.pemilik !== x.penulis ? `${x.pemilik} (${x.kitab})` : x.kitab, penulis: x.pemilik || x.penulis, hal: [x.juz, x.hal].filter(Boolean).join('/'), bab: x.bab, url: x.url, ar: x.ar, tr: x.tr }));
  const teks = d.kalimat.length > 2 ? d.kalimat[0].k + '\n\n' + d.kalimat.slice(1).map(x => x.k).join(' ') : d.kalimat.map(x => x.k).join(' ');
  const sumber = [...new Set(d.kalimat.flatMap(x => x.i.map(n => nomor.get(n)).filter(Boolean)))].sort((a, b) => a - b);
  return { id: r.id, hasil, jawab: { ringkas: teks, n: hasil.length, model: 'draf-tashih', tegas: true, sumber, sorot: {}, luar, cek: { kalimat: d.kalimat.length, lolos: d.kalimat.length, ai: false, buang: [] } } };
}

// ---------- panel admin ----------
const jsonR = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hariIni = () => { const d = new Date(Date.now() + 7 * 3600000); d.setUTCHours(0, 0, 0, 0); return d.getTime() - 7 * 3600000; };
export async function pakaiHariIni(env) {
  try { return (await env.DB.prepare('SELECT count(*) n FROM tanya_ai WHERE tahap = \'ibarat\' AND ok = 1 AND w >= ?').bind(hariIni()).first()).n; } catch (e) { return 0; }
}

// buat(q) = jalankan jalur untuk satu pertanyaan sekarang (disediakan src/tanya.js, memakai kuota model)
export async function adminDraf(req, env, url, buat) {
  if (!drafAktif(env)) return jsonR({ galat: 'Draf Tanya Kitab belum diaktifkan (DRAF=1 dan migrasi alat/migrasi/0001-tanya-draf.sql).' }, 503);
  const p = url.pathname, m = req.method;
  if (p === '/api/admin/tanya-draf' && m === 'GET') {
    const st = url.searchParams.get('status') || 'draf';
    const { results } = await env.DB.prepare('SELECT id, q, status, isi, n, model, ms, dibuat, diubah, catatan FROM tanya_draf WHERE (?1 = \'semua\' OR status = ?1) ORDER BY n DESC, diubah DESC LIMIT 200').bind(st).all();
    const belum = (await env.DB.prepare('SELECT b.q, b.n FROM tanya_belum b WHERE b.tepat = 0 ORDER BY b.n DESC, b.w DESC LIMIT 40').all().catch(() => ({ results: [] }))).results;
    return jsonR({ draf: results.map(r => { let d = {}; try { d = JSON.parse(r.isi); } catch (e) {} return { ...r, isi: undefined, judul: d.judul, kalimat: (d.kalimat || []).length, ibarat: (d.ibarat || []).length }; }), belum, model: modelIbarat(env), hariIni: await pakaiHariIni(env), batas: +(env.DRAF_HARIAN || 12) });
  }
  if (p === '/api/admin/tanya-draf/ekspor' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, q, isi, diubah FROM tanya_draf WHERE status = \'disetujui\' ORDER BY id').all();
    return jsonR({ draf: results.map(r => ({ id: r.id, q: r.q, diubah: r.diubah, ...JSON.parse(r.isi) })) });
  }
  if (p === '/api/admin/tanya-draf/buat' && m === 'POST') {
    const b = await req.json().catch(() => ({}));
    const q = String(b.q || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (q.length < 3) return jsonR({ galat: 'Pertanyaan terlalu pendek.' }, 400);
    const h = await buat(q, true);
    return jsonR({ status: h.status, alasan: h.alasan || '', id: h.id || null, ms: h.ms || 0 });
  }
  const mm = /^\/api\/admin\/tanya-draf\/(\d+)$/.exec(p);
  if (!mm) return jsonR({ galat: 'tidak ditemukan' }, 404);
  const id = +mm[1];
  const r = await env.DB.prepare('SELECT * FROM tanya_draf WHERE id = ?').bind(id).first();
  if (!r) return jsonR({ galat: 'Draf tidak ditemukan.' }, 404);
  if (m === 'GET') return jsonR({ ...r, isi: JSON.parse(r.isi) });
  if (m !== 'POST') return jsonR({ galat: 'metode' }, 405);
  const b = await req.json().catch(() => ({}));
  if (b.ulang) { const h = await buat(r.q, true); return jsonR({ status: h.status, alasan: h.alasan || '', id }); }
  const isi = JSON.parse(r.isi);
  const status = b.status && STATUS.has(b.status) ? b.status : r.status;
  if (Array.isArray(b.kalimat)) {
    // suntingan Teungku dipakai apa adanya; pemeriksa kode hanya memberi peringatan, tidak membuang
    const k = b.kalimat.map(x => ({ k: String(x.k || '').replace(/\s+/g, ' ').trim(), i: (Array.isArray(x.i) ? x.i : []).map(Number).filter(n => n >= 1 && n <= isi.ibarat.length) })).filter(x => x.k);
    const cek = periksaKalimat(k, isi.ibarat.map(y => ({ ...y, jenis: y.jenis })));
    isi.kalimat = k; isi.peringatan = cek.buang.map(x => x.k.slice(0, 60) + '… ' + x.alasan);
  }
  if (Array.isArray(b.buangIbarat)) {
    const buang = new Set(b.buangIbarat.map(Number)), baru = new Map(); let n = 0;
    isi.ibarat = isi.ibarat.filter((_, j) => { if (buang.has(j + 1)) return false; baru.set(j + 1, ++n); return true; });
    isi.kalimat = isi.kalimat.map(x => ({ ...x, i: x.i.map(j => baru.get(j)).filter(Boolean) })).filter(x => x.i.length);
  }
  if (Array.isArray(b.arti)) b.arti.forEach((t, j) => { if (isi.ibarat[j] && typeof t === 'string' && t.trim()) isi.ibarat[j].tr = t.trim(); });
  if (typeof b.judul === 'string') isi.judul = b.judul.trim().slice(0, 120);
  if (Array.isArray(b.frasa)) isi.frasa = [...new Set([r.q, ...b.frasa.map(x => String(x).replace(/\s+/g, ' ').trim()).filter(x => x.length > 2)])].slice(0, 40);
  if (status === 'disetujui' && !isi.kalimat.length) return jsonR({ galat: 'Draf tanpa kalimat tidak dapat disetujui.' }, 400);
  const w = Date.now(), ops = [env.DB.prepare('UPDATE tanya_draf SET status = ?, isi = ?, catatan = ?, diubah = ? WHERE id = ?').bind(status, JSON.stringify(isi), typeof b.catatan === 'string' ? b.catatan.slice(0, 2000) : r.catatan, w, id), env.DB.prepare('DELETE FROM tanya_draf_kunci WHERE id = ?').bind(id)];
  if (status === 'disetujui' || status === 'dibukukan') for (const f of new Set((isi.frasa || [r.q]).map(x => kunciFrasa(x)).filter(Boolean))) ops.push(env.DB.prepare('INSERT INTO tanya_draf_kunci (kunci, id) VALUES (?, ?) ON CONFLICT(kunci) DO UPDATE SET id = excluded.id').bind(f, id));
  await env.DB.batch(ops);
  return jsonR({ ok: true, status, peringatan: isi.peringatan || [] });
}
