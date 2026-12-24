#!/usr/bin/env node
// Uji pemeriksa kode jalur pertanyaan baru (src/tanya-periksa.js) dengan halaman Turath asli (tanya/uji-draf.json)
// dan paragraf koleksi asli (tanya/data/matan-taqrib). Tanpa AI dan tanpa jaringan.   node alat/peta/uji-draf.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { periksaIbarat, periksaKalimat } from '../../src/tanya-periksa.js';
import { susunSumber } from '../../src/tanya-draf.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const F = JSON.parse(fs.readFileSync(path.join(AKAR, 'tanya/uji-draf.json'), 'utf8'));
const MT = JSON.parse(fs.readFileSync(path.join(AKAR, 'tanya/data/matan-taqrib/p000.json'), 'utf8'));
const kut = MT.slice(0, 2).map(x => ({ kitab: 'matan-taqrib', judul: 'Matan Taqrib', penulis: 'Abu Syuja‘', pid: x[0], bab: x[1], hal: x[3], ar: x[4], tr: x[5], url: '/baca/matan-taqrib' }));
const S = susunSumber(kut, F.halaman);
let lulus = 0, gagal = 0;
const uji = (nama, ok) => { if (ok) lulus++; else { gagal++; console.log('  GAGAL:', nama); } };
const kata = (t, a, n) => t.replace(/\s+/g, ' ').trim().split(' ').slice(a, a + n).join(' ');
const gundul = t => t.replace(/[\u064B-\u065F\u0670]/g, '');

const H1 = S.find(s => s.kode === 'H1'), H2 = S.find(s => s.kode === 'H2'), K1 = S.find(s => s.kode === 'K1');
const iH = H2.teks.indexOf('[حاشية الشرواني]');
const matan = H2.teks.slice(0, iH), hasy = H2.teks.slice(iH + 17);
const ibH1 = kata(H1.teks.slice(H1.teks.indexOf('فَإِن كَانَ فِيهِ مصلحَة')), 0, 14);
const ibMatan = kata(matan, 20, 15);
const ibHasy = kata(hasy, 3, 15);
const seberang = matan.replace(/\s+/g, ' ').trim().split(' ').slice(-6).join(' ') + ' [حاشية الشرواني] ' + kata(hasy, 0, 6);
const ibK1 = kata(K1.teks, 0, 10);

const pilih = [
  { s: 'H1', ibarat: ibH1, arti: 'jika perkara mubah itu mengandung kemaslahatan umum seperti meninggalkan rokok, maka wajib (ditaati)' }, // 1 lolos
  { s: 'H2', ibarat: gundul(ibMatan), arti: 'terjemah ibarat matan Tuhfah sebagai contoh yang cukup panjang' }, // 2 lolos walau harakat dibuang
  { s: 'h2', ibarat: ibHasy, arti: 'terjemah ibarat hasyiyah asy-Syarwani sebagai contoh yang cukup panjang' }, // 3 lolos, pemilik = hasyiyah
  { s: 'H2', ibarat: seberang, arti: 'ibarat yang menyeberang dari matan ke hasyiyah, harus dibuang' }, // 4 dibuang
  { s: 'H1', ibarat: ibH1.replace('وَجب', 'حرم'), arti: 'ibarat yang diubah satu katanya, harus dibuang' }, // 5 dibuang
  { s: 'H9', ibarat: ibH1, arti: 'sumber yang tidak ada' }, // 6 dibuang
  { s: 'H1', ibarat: kata(ibH1, 0, 4), arti: 'ibarat terlalu pendek untuk diperiksa' }, // 7 dibuang
  { s: 'H1', ibarat: ibH1, arti: 'ganda dari ibarat pertama, harus dibuang' }, // 8 dibuang
  { s: 'K1', ibarat: ibK1, arti: K1.terjemah.slice(0, 120) }, // 9 lolos (koleksi)
];
const { lolos, buang } = periksaIbarat(pilih, S);
uji('jumlah lolos 4', lolos.length === 4);
uji('ibarat diubah dibuang', buang.some(x => x.alasan === 'tidak tertulis persis di sumber'));
uji('menyeberang dibuang', buang.some(x => x.alasan === 'menyeberang dari kitab ke hasyiyah'));
uji('sumber tak ada dibuang', buang.some(x => x.alasan === 'sumber tidak ada'));
uji('pendek dibuang', buang.some(x => x.alasan === 'ibarat kurang dari 6 kata'));
uji('ganda dibuang', buang.some(x => x.alasan === 'ganda'));
uji('pemilik hasyiyah dari kode', lolos.find(x => x.asal === 3).pemilik === 'حاشية الشرواني');
uji('pemilik matan = pengarang halaman', lolos.find(x => x.asal === 2).pemilik === H2.penulis);
uji('koleksi lolos', lolos.some(x => x.jenis === 'koleksi'));

// kalimat: nomor ibarat model (asal) dipetakan ulang ke daftar yang lolos, seperti di cariIbarat
const asal = new Map(lolos.map((y, n) => [y.asal, n + 1]));
const peta = a => a.map(n => asal.get(n)).filter(Boolean);
const kal = [
  { k: 'Meninggalkan rokok wajib bila diperintahkan imam karena ada kemaslahatan umum.', i: peta([1]) }, // lolos (dipindah ke belakang kalimat koleksi)
  { k: 'Hal ini disepakati seluruh ulama tanpa perselisihan.', i: peta([1]) }, // dibuang: ijmak
  { k: 'Puasanya wajib tiga hari berturut-turut.', i: peta([1]) }, // lolos: angka yang ditulis dengan huruf tidak diperiksa kode, tugas tashih
  { k: 'Puasa itu 4 hari menurut keterangan ini.', i: peta([1]) }, // dibuang: angka 4 tidak ada di ibarat 1
  { k: 'Menurut Ibnu Hajar hal ini makruh.', i: peta([1]) }, // dibuang: nama (ibarat 1 milik Nawawi al-Jawi)
  { k: 'Menurut an-Nawawi al-Jawi perintah itu wajib ditaati.', i: peta([1]) }, // lolos: pemilik ibarat 1 = نووي الجاوي
  { k: 'Kalimat ini menunjuk ibarat yang dibuang.', i: peta([5]) }, // dibuang: tanpa ibarat
  { k: 'Abu Syuja‘ adalah al-Qadhi Syihabuddin Ahmad bin al-Husain.', i: peta([9]) }, // lolos, koleksi
];
const pk = periksaKalimat(kal, lolos);
uji('kalimat lolos 4', pk.kalimat.length === 4);
uji('ijmak dibuang', pk.buang.some(x => /ijmak/.test(x.alasan)));
uji('angka dibuang', pk.buang.some(x => /angka 4/.test(x.alasan)));
uji('nama dibuang', pk.buang.some(x => /hajar/.test(x.alasan)));
uji('tanpa ibarat dibuang', pk.buang.some(x => /tidak menunjuk/.test(x.alasan)));
uji('kalimat koleksi di depan', lolos[pk.kalimat[0].i[0] - 1].jenis === 'koleksi');
console.log(`uji pemeriksa draf: ${lulus}/${lulus + gagal}`);
if (gagal) process.exit(1);
