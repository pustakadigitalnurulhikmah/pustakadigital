#!/usr/bin/env node
// Uji lokal Tanya Kitab tanpa jaringan: berkas repo sebagai ASSETS, pohon di SQLite, AI & vektor dimatikan.
//   python3 alat/peta/bangun.py --sql _kerja/peta.sql && node alat/peta/uji.mjs _kerja/peta.sql ["pertanyaan" …]
// Tanpa pertanyaan: menjalankan tanya/uji-umum.json lewat jalur Worker yang sebenarnya.
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { simpulFrasa, hasilBaku, cariDenganPeta } from '../../src/tanya-peta.js';
import * as T from '../../src/tanya.js';
const AKAR = new URL('../../', import.meta.url).pathname;
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(process.argv[2], 'utf8'));
const stmt = (sql, a = []) => ({ bind: (...x) => stmt(sql, x), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a), run: async () => db.prepare(sql).run(...a) });
const env = { PETA: '1', DB: { prepare: s => stmt(s), batch: l => Promise.all(l.map(x => x.all())) }, TANYA: { get: async () => null } };
const url = new URL('https://x/api/tanya'), aset = async (e, u, p) => JSON.parse(fs.readFileSync(AKAR + p.slice(1), 'utf8'));
// pintu Worker: /api/tanya lalu /api/tanya/ringkas; jawaban baku tidak boleh memanggil AI atau jaringan
let panggilAI = 0;
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
globalThis.fetch = async () => { panggilAI++; throw new Error('jaringan dimatikan'); };
Object.assign(env, { GEMINI_API_KEY: 'x', AI: { run: async () => { panggilAI++; throw new Error('AI dimatikan'); } }, ASSETS: { fetch: async r => { const f = AKAR + new URL(r.url).pathname.slice(1); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); } } });
env.TANYA = { get: async () => null, put: async () => {}, getWithMetadata: async () => ({}) };
const pintu = async (jalur, q) => (await (u => T.tanya(new Request(u), env, u, { waitUntil() {} }))(new URL('https://x' + jalur + '?q=' + encodeURIComponent(q)))).json();
const D = await aset(0, 0, '/tanya/data/daftar.json'), info = Object.fromEntries(D.kitab.map(k => [k.slug, k]));
const HENTI = new Set('apa apakah bagaimana siapa saja yang dan atau di ke dari dalam pada untuk dengan itu ini adalah ada berapa hukum bagi orang'.split(' '));
const kata = t => [...new Set(t.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !HENTI.has(w)))];
async function satu(q, P = null) {
  const f = await simpulFrasa(env, url, q, aset); let jalur = f ? (f.baku ? 'baku' : 'pasti') : 'cari';
  let h = f && f.baku ? await hasilBaku(env, url, f.id, { info, asetFn: aset }) : null;
  if (!h) h = await cariDenganPeta(env, url, { q, P, TA: null, calon: [], hasilLama: [], info, pilih: D.kitab, kataFn: kata, asetFn: aset, pasti: f && f.id });
  return { jalur, h };
}
const arg = process.argv.slice(3);
if (arg.length) for (const q of arg) {
  const { jalur, h } = await satu(q);
  console.log(`\n# ${q} [${jalur}]`); if (!h) { console.log('  (kosong)'); continue; }
  console.log('  simpul:', h.pohon.simpul.map(s => s.id).join(', '), h.pohon.umum ? '(umum)' : '', h.pohon.bakuId ? '→ baku' : '');
  if (h.pohon.baku) console.log('  ' + h.pohon.baku.teks); else console.log(h.pohon.butir.map(b => `  ${b.no}. [${b.simpul}] ${b.t.slice(0, 90)}`).join('\n'));
  console.log(h.hasil.map((x, i) => `  kutipan ${i + 1}: ${x.judul} hlm ${x.hal} ${x.tr.length} huruf`).join('\n'));
} else {
  const U = JSON.parse(fs.readFileSync(AKAR + 'tanya/uji-umum.json', 'utf8')); let ok = 0, ringkas = 0, sandar = 0, kotor = 0, frasa = 0;
  for (const [q, sid] of U) {
    const { jalur, h } = await satu(q), id = h && h.pohon.simpul[0] && h.pohon.simpul[0].id;
    if (id === sid) ok++; else console.log('  luput:', q, '→', id, `(mestinya ${sid}) [${jalur}]`);
    if (jalur === 'baku') { frasa++; const a = panggilAI, r = await pintu('/api/tanya/ringkas', q); if (r.model === 'pohon-baku' && r.ringkas && r.sumber.length && panggilAI === a) ringkas++; else console.log('  ringkasan gagal:', q, r.model, r.galat || '', 'AI', panggilAI - a); }
    if (h && h.pohon.baku && h.pohon.baku.sumber.length) sandar++;
    if (h && h.hasil.some(x => /[⟪⟫¶]|\(\s*\)/.test(x.tr + x.ar))) { kotor++; console.log('  kode mentah:', q); }
  }
  console.log(`simpul tepat ${ok}/${U.length}, langsung baku ${frasa}, ringkasan tanpa AI ${ringkas}, bersandar kutipan ${sandar}, kode mentah ${kotor}`);
  process.exit(ok >= U.length - 2 && ringkas === frasa && !kotor ? 0 : 1);
}
