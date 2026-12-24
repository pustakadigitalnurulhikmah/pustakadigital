#!/usr/bin/env node
// Bangun jawaban baku & indeks frasa Tanya Kitab dari pohon.
//   node alat/peta/jawab.mjs          periksa + tulis tanya/jawab/*.json
//   node alat/peta/jawab.mjs --uji    juga jalankan uji-umum.json (pencocokan frasa) tanpa AI
// Sumber: tanya/peta/jawab/jawab.txt (kalimat | rujukan butir). kunci.json mengikat "simpul:no" ke isi butir,
// jadi rujukan tetap benar walau butir baru disisipkan. Keluar kode 1 bila ada galat.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { kunciFrasa, tokenKunci, laci, JML_LACI, bersihKutip } from '../../src/tanya-kunci.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const P = (...x) => path.join(AKAR, ...x);
const baca = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const galat = [];

// 1. pohon
const S = {};
for (const f of fs.readdirSync(P('tanya/peta')).filter(f => f.endsWith('.json') && !['kerangka.json', 'ganti.json', 'hal.json', 'ringkas.json'].includes(f)))
  for (const s of baca(P('tanya/peta', f)).simpul) S[s.id] = s;

// 2. paragraf kitab: kode → pid peta → [slug, pid asli, unit] (jilid yang nomornya bentrok memakai awalan "jilid:")
const py = fs.readFileSync(P('alat/peta/periksa.py'), 'utf8');
const KITAB = {};
for (const m of py.matchAll(/^ {4}'(\w+)': \{\s*'slug': (\[[^\]]*\]|'[^']*')/gm)) KITAB[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map(x => x[1]);
const PAR = {}, TR = {};
for (const [kd, slugs] of Object.entries(KITAB)) {
  const h = {}, per = slugs.map(s => fs.readdirSync(P('tanya/data', s)).filter(f => /^p\d+\.json$/.test(f)).sort().flatMap(f => baca(P('tanya/data', s, f))));
  per.forEach(r => r.forEach(x => { h[x[0]] = (h[x[0]] || 0) + 1; }));
  const bentrok = slugs.length > 1 && Object.values(h).some(n => n > 1);
  PAR[kd] = {};
  per.forEach((r, j) => r.forEach((x, u) => { PAR[kd][bentrok ? `${j + 1}:${x[0]}` : String(x[0])] = [slugs[j], String(x[0]), u]; TR[slugs[j] + ':' + x[0]] = x[5]; }));
}

// 3. jawaban baku
const fk = P('tanya/peta/jawab/kunci.json');
const KUNCI = fs.existsSync(fk) ? baca(fk) : {}, kunciBaru = {};
const sidik = t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 10);
const URUT = { mt: 0, mn: 1, fm: 2, fq: 3, ka: 4 };
// Syarah/hasyiyah di luar koleksi: "| luar:kode" (tanya/peta/jawab/luar.json); tampil sebagai kartu "Luar koleksi", terpisah dari kutipan kitab
const LUAR = baca(P('tanya/peta/jawab/luar.json'));
for (const [k, x] of Object.entries(LUAR)) for (const f of x.fatwa ? ['kitab', 'penulis', 'url', 'tr'] : ['kitab', 'penulis', 'hal', 'url', 'ar', 'tr']) if (!x[f]) galat.push(`luar.json: ${k} tanpa ${f}`);
const J = {}, FR = {};
let id = null;
// jawab.txt (umum) + satu berkas per bab, mis. thaharah.txt; satu simpul hanya boleh ada di satu berkas
for (const nf of fs.readdirSync(P('tanya/peta/jawab')).filter(f => f.endsWith('.txt')).sort()) { id = null; fs.readFileSync(P('tanya/peta/jawab', nf), 'utf8').split('\n').forEach((b, no) => {
  b = b.trim();
  if (!b || /^#(?!#)/.test(b)) return;
  const G = p => galat.push(`${nf}:${no + 1} ${p}`);
  const mb = /^## ((?:modern|soal)\.[a-z0-9-]+) = ([^|]+)\|(.+)$/.exec(b); // masalah baru / pertanyaan lepas: simpulnya hanya di bank jawaban
  if (mb) S[mb[1]] = { id: mb[1], judul: mb[2].trim(), ar: mb[3].trim(), butir: [], padanan: [] };
  if (b.startsWith('## ')) { id = mb ? mb[1] : b.slice(3).trim(); if (!S[id]) G('simpul tidak ada: ' + id); if (J[id]) G('ganda: ' + id); J[id] = { k: [], r: [] }; return; }
  if (b.startsWith('~')) { (FR[id] = FR[id] || []).push(...b.slice(1).split(';').map(x => x.trim()).filter(Boolean)); return; }
  const i = b.lastIndexOf('|');
  if (i < 0) return G('tanpa rujukan');
  const kal = b.slice(0, i).trim(), nos = [];
  let adaLuar = false;
  for (const x of b.slice(i + 1).split(',').map(x => x.trim()).filter(Boolean)) {
    const l = /^luar:([a-z0-9-]+)$/.exec(x);
    if (l) {
      if (!LUAR[l[1]]) { G('tidak ada di luar.json: ' + l[1]); continue; }
      adaLuar = true; if (!(J[id].l ||= []).includes(LUAR[l[1]])) J[id].l.push(LUAR[l[1]]);
      continue;
    }
    const m = /^(?:(\/)?([a-z0-9.-]+):)?(\d+)$/.exec(x);
    if (!m) { G('rujukan rusak: ' + x); continue; }
    const sid = !m[2] ? id : m[1] ? m[2] : id + '.' + m[2], kn = sid + ':' + m[3], s = S[sid];
    if (!s) { G('simpul rujukan tidak ada: ' + sid); continue; }
    const bt = KUNCI[kn] ? s.butir.find(y => sidik(y.t) === KUNCI[kn]) : s.butir[m[3] - 1];
    if (!bt) { G('butir tidak ada / isinya berubah: ' + kn); continue; }
    kunciBaru[kn] = sidik(bt.t);
    // satu kitab satu rujukan per butir: cukup untuk sandaran, tanpa membanjiri kutipan
    const lihat = {};
    for (const r of [...bt.r].sort((a, c) => URUT[a.k] - URUT[c.k])) {
      const q = PAR[r.k][r.p];
      if (!q) { G('paragraf tidak ada: ' + r.k + ' ' + r.p); continue; }
      lihat[r.k] = (lihat[r.k] || 0) + 1;
      if (lihat[r.k] > 4) continue;
      let n = J[id].r.findIndex(y => y[0] === q[0] && y[1] === q[1] && y[3] === r.b);
      if (n < 0) n = J[id].r.push([...q, r.b]) - 1;
      if (!nos.includes(n)) nos.push(n);
    }
  }
  if (!nos.length && !adaLuar) G('tanpa rujukan sah');
  if (!nos.length && !J[id].k.length) G('kalimat pertama harus bersandar pada kitab koleksi');
  J[id].k.push([kal, nos]);
}); }

// 4. frasa → simpul. Bentrok: simpul berjawaban baku didahulukan, lalu leluhur; selain itu dibuang (biar mesin pencari yang memilih).
const F = {}, kunciManual = {};
const anakDari = {}; for (const k in S) if (k.includes('.')) (anakDari[k.slice(0, k.lastIndexOf('.'))] ||= []).push(k);
for (const [sid, s] of Object.entries(S)) {
  if (s.alih) continue;
  const j = String(s.judul).replace(/\([^)]*\)/g, ' ').trim();
  for (const [t, kuat] of [...(FR[sid] || []).map(x => [x, 2]), [j, 1], [j.split(':')[0], 0], ...(s.padanan || []).map(x => [x, 1])]) {
    const k = kunciFrasa(t);
    if (!k || (k.split(' ').length < 2 && kuat < 2)) continue;
    if (kuat === 2 && kunciManual[k] && kunciManual[k] !== sid) galat.push(`frasa ganda "${t}": ${sid} dan ${kunciManual[k]}`);
    if (kuat === 2) kunciManual[k] = sid;
    ((F[k] ||= {})[sid] = Math.max(F[k][sid] || 0, kuat + (J[sid] ? 0.5 : 0)));
  }
}
const kunciAkhir = {}; let buang = 0;
for (const [k, o] of Object.entries(F)) {
  const maks = Math.max(...Object.values(o)), c = Object.keys(o).filter(x => o[x] === maks).sort((a, b) => a.length - b.length);
  if (c.length === 1 || c.slice(1).every(x => x.startsWith(c[0] + '.'))) kunciAkhir[k] = c[0]; else buang++;
}

if (process.argv.includes('--uji')) {
  const U = baca(P('tanya/uji-umum.json')); let ok = 0;
  for (const [q, sid] of U) { const h = kunciAkhir[kunciFrasa(q)]; if (h === sid) ok++; else console.log('  luput:', q, '→', kunciFrasa(q), '→', h || '-', '(mestinya ' + sid + ')'); }
  console.log(`uji frasa langsung: ${ok}/${U.length}`);
}
for (const [sid, j] of Object.entries(J)) {
  if (!j.k.length) galat.push('kosong: ' + sid);
  for (const [k] of j.k) if (/[⟪⟫¶@|]|\(\s*\)/.test(k)) galat.push('kode mentah di ' + sid);
  for (const [sl, pid, , b] of j.r) { const n = t => t.toLowerCase().replace(/\*\*/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); if (!n(bersihKutip(TR[sl + ':' + pid]).replace(/Maksudnya:/g, '')).includes(n(b))) console.log('  bukti tidak bersambung (sorotan dilewati):', sid, sl, pid); }
}
if (galat.length) { console.error(galat.join('\n') + `\n${galat.length} galat`); process.exit(1); }

fs.mkdirSync(P('tanya/jawab'), { recursive: true });
const inti = {}; for (const [sid, j] of Object.entries(J)) (inti[sid.split('.')[0]] ||= {})[sid] = { j: S[sid].judul, a: S[sid].ar || '', ...j };
for (const [n, o] of Object.entries(inti)) fs.writeFileSync(P('tanya/jawab', n + '.json'), JSON.stringify(o));
const L = Array.from({ length: JML_LACI }, () => ({}));
for (const [k, v] of Object.entries(kunciAkhir)) L[laci(k)][k] = [v, J[v] ? 1 : 0];
L.forEach((o, i) => fs.writeFileSync(P('tanya/jawab', `frasa-${i}.json`), JSON.stringify(o)));
// daftar masalah lepas untuk ditunjuk AI (id, judul, contoh pertanyaan)
fs.writeFileSync(P('tanya/jawab/lepas.json'), JSON.stringify(Object.keys(J).filter(k => /^(modern|soal)\./.test(k)).map(k => [k, S[k].judul, (FR[k] || []).slice(0, 4).join('; ')])));
fs.writeFileSync(fk, JSON.stringify(kunciBaru, null, 0));
console.log(`${Object.keys(J).length} jawaban baku, ${Object.values(J).reduce((a, j) => a + j.k.length, 0)} kalimat, ${Object.keys(kunciAkhir).length} frasa (${buang} bentrok dibuang), 0 galat`);
