#!/usr/bin/env node
// Uji simpan → setujui → dipakai menjawab → ekspor draf, dengan D1 tiruan (node:sqlite, Node 22+).   node alat/peta/uji-draf-d1.mjs
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
const D1 = { prepare(sql) { const st = { args: [], bind(...a) { st.args = a; return st; },
  async first() { return db.prepare(sql).get(...st.args) || null; },
  async all() { return { results: db.prepare(sql).all(...st.args) }; },
  async run() { const r = db.prepare(sql).run(...st.args); return { meta: { last_row_id: Number(r.lastInsertRowid) } }; } }; return st; },
  async batch(ops) { for (const o of ops) await o.run(); } };
const T = await import(new URL('../../src/tanya-draf.js', import.meta.url).href);
for (const s of T.SKEMA) db.exec(s);
db.exec('CREATE TABLE tanya_ai (w INTEGER, tahap TEXT, ok INTEGER)'); db.exec('CREATE TABLE tanya_belum (q TEXT, n INTEGER, w INTEGER, tepat INTEGER)');
const env = { DRAF: '1', DB: D1 };
const h = { status: 'ok', judul: 'Uji', arab: 'x', tegas: true, model: 'gemini:x', ms: 1000, sumber: 3,
  ibarat: [{ jenis: 'koleksi', kitab: 'Matan Taqrib', slug: 'matan-taqrib', pid: '0014', penulis: 'Abu Syuja', pemilik: 'Abu Syuja', hal: '12', bab: 'Air', url: '/baca/matan-taqrib#hal-12', ar: 'نص', tr: 'teks terjemah' },
           { jenis: 'luar', kitab: 'تحفة', penulis: 'ابن حجر', pemilik: 'حاشية الشرواني', juz: '1', hal: '70', bab: '', url: 'https://app.turath.io/book/1?page=1', ar: 'نص ٢', tr: 'terjemah dua' }],
  kalimat: [{ k: 'Kalimat satu dari koleksi.', i: [1] }, { k: 'Kalimat dua dari hasyiyah.', i: [2] }], buang: [], cat: [] };
const id = await T.simpanDraf(env, 'apa hukum uji coba air', h);
console.log('id', id, await T.adaDraf(env, 'apa hukum uji coba air'));
console.log('sebelum setuju:', await T.drafDisetujui(env, 'apa hukum uji coba air'));
const mk = (m, path, body) => new Request('https://x' + path, { method: m, body: body ? JSON.stringify(body) : undefined, headers: { 'content-type': 'application/json' } });
let r = await T.adminDraf(mk('GET', '/api/admin/tanya-draf'), env, new URL('https://x/api/admin/tanya-draf'), async () => ({}));
console.log('daftar', (await r.json()).draf.length);
r = await T.adminDraf(mk('POST', '/api/admin/tanya-draf/' + id, { status: 'disetujui', frasa: ['uji coba air bagaimana'], kalimat: [{ k: 'Kalimat satu dari koleksi, disunting.', i: [1] }, { k: 'Kalimat dua dari hasyiyah.', i: [2] }] }), env, new URL('https://x/api/admin/tanya-draf/' + id), async () => ({}));
console.log('setuju', await r.json());
const dd = await T.drafDisetujui(env, 'uji coba air bagaimana');
console.log('dipakai:', dd && dd.jawab.ringkas, dd && dd.hasil.length, dd && dd.jawab.luar.length, dd && dd.jawab.sumber);
r = await T.adminDraf(mk('GET', '/api/admin/tanya-draf/ekspor'), env, new URL('https://x/api/admin/tanya-draf/ekspor'), async () => ({}));
console.log('ekspor', (await r.json()).draf.length);
