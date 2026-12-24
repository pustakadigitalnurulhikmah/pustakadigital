#!/usr/bin/env node
// Bukukan draf Tanya Kitab yang sudah DISETUJUI Teungku ke bank berkas (docs/POHON.md §11).
//   1. Unduh JSON dari /api/admin/tanya-draf/ekspor (masuk sebagai admin), simpan mis. /tmp/draf.json
//   2. node alat/peta/draf-bank.mjs /tmp/draf.json      → menulis tanya/peta/jawab/draf.txt + menambah luar.json
//   3. node alat/peta/jawab.mjs --uji                   → harus 0 galat; lalu commit, dan di admin tandai drafnya "dibukukan"
// Ibarat koleksi dirujuk lewat butir pohon yang memuat paragraf itu (/simpul:no); ibarat luar koleksi masuk luar.json (luar:draf-ID-N).
// Kalimat yang hanya bersandar pada ibarat koleksi tanpa butir pohon dicatat sebagai masalah dan tidak ditulis.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const P = (...x) => path.join(AKAR, ...x);
const baca = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const masuk = process.argv[2];
if (!masuk) { console.error('pakai: node alat/peta/draf-bank.mjs <ekspor.json>'); process.exit(2); }
const E = baca(masuk);

// paragraf koleksi (slug:pid) → butir pohon yang merujuknya
const py = fs.readFileSync(P('alat/peta/periksa.py'), 'utf8');
const KITAB = {};
for (const m of py.matchAll(/^ {4}'(\w+)': \{\s*'slug': (\[[^\]]*\]|'[^']*')/gm)) KITAB[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map(x => x[1]);
const PAR = {};
for (const [kd, slugs] of Object.entries(KITAB)) {
  const h = {}, per = slugs.map(s => fs.readdirSync(P('tanya/data', s)).filter(f => /^p\d+\.json$/.test(f)).sort().flatMap(f => baca(P('tanya/data', s, f))));
  per.forEach(r => r.forEach(x => { h[x[0]] = (h[x[0]] || 0) + 1; }));
  const bentrok = slugs.length > 1 && Object.values(h).some(n => n > 1);
  PAR[kd] = {};
  per.forEach((r, j) => r.forEach(x => { PAR[kd][bentrok ? `${j + 1}:${x[0]}` : String(x[0])] = slugs[j] + ':' + x[0]; }));
}
const BUTIR = {};
for (const f of fs.readdirSync(P('tanya/peta')).filter(f => f.endsWith('.json') && !['kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json'].includes(f)))
  for (const s of baca(P('tanya/peta', f)).simpul) (s.butir || []).forEach((b, n) => { for (const r of b.r || []) { const k = PAR[r.k] && PAR[r.k][r.p]; if (k) (BUTIR[k] ||= []).push(`/${s.id}:${n + 1}`); } });

const fl = P('tanya/peta/jawab/luar.json'), LUAR = baca(fl);
const ft = P('tanya/peta/jawab/draf.txt');
let teks = fs.existsSync(ft) ? fs.readFileSync(ft, 'utf8') : '# Jawaban baku dari draf jalur pertanyaan baru yang sudah ditashih Teungku (alat/peta/draf-bank.mjs). Bentuk sama dengan modern.txt.\n';
const masalah = [], ditulis = [];
const bersih = t => String(t || '').replace(/[|\n~#]/g, ' ').replace(/\s+/g, ' ').trim();
for (const d of E.draf || []) {
  const id = `soal.draf-${d.id}`;
  if (teks.includes(`## ${id} =`)) { masalah.push(`${id}: sudah ada di draf.txt, dilewati`); continue; }
  const rujuk = d.ibarat.map((b, n) => {
    if (b.jenis === 'luar') { const k = `draf-${d.id}-${n + 1}`; LUAR[k] = { kitab: b.pemilik && b.pemilik !== b.penulis ? `${b.pemilik} (${b.kitab})` : b.kitab, penulis: b.pemilik || b.penulis, hal: [b.juz, b.hal].filter(Boolean).join('/') || '-', bab: b.bab || '', url: b.url, ar: b.ar, tr: b.tr }; return `luar:${k}`; }
    const bt = BUTIR[`${b.slug}:${b.pid}`];
    return bt ? bt[0] : null;
  });
  const baris = [];
  for (const k of d.kalimat) {
    const r = [...new Set(k.i.map(n => rujuk[n - 1]).filter(Boolean))];
    if (!r.length) { masalah.push(`${id}: kalimat tanpa butir pohon/luar: "${k.k.slice(0, 60)}…"`); continue; }
    baris.push(`${bersih(k.k)} | ${r.join(', ')}`);
  }
  if (!baris.length) { masalah.push(`${id}: tidak ada kalimat yang dapat dibukukan`); continue; }
  if (baris[0].split('|').pop().trim().split(', ').every(x => x.startsWith('luar:'))) masalah.push(`${id}: kalimat pertama belum bersandar pada kitab koleksi; jawab.mjs akan menolaknya — sunting dulu`);
  teks += `\n## ${id} = ${bersih(d.judul || d.q)} | ${bersih(d.arab || '-')}\n~ ${[...new Set([d.q, ...(d.frasa || [])])].map(bersih).filter(Boolean).join('; ')}\n${baris.join('\n')}\n`;
  ditulis.push(d.id);
}
fs.writeFileSync(ft, teks);
fs.writeFileSync(fl, JSON.stringify(LUAR, null, 1));
console.log(`dibukukan: ${ditulis.length} draf (${ditulis.join(', ') || '-'})`);
if (masalah.length) console.log('perlu dilihat:\n  ' + masalah.join('\n  '));
console.log('lanjut: node alat/peta/jawab.mjs --uji');
