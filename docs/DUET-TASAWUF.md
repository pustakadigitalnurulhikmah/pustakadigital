# TUGAS UNTUK CLAUDE DUET — Pohon Tasawuf dan Adab dari Bidayatul Hidayah

Laporan: bahasa Indonesia, singkat, tanpa emoji.
Tujuan: pembaca bertanya adab dan penyakit hati di `/p/tanya` ("cara mengobati riya", "adab murid kepada guru") dan mendapat jawaban lengkap yang sudah ditashih; pohonnya tampil di `/p/peta-ilmu`.
**Batas: kerjakan Tahap 1–5 di cabang `tasawuf`, lalu berhenti dan lapor. Menggabung ke `main`, menayangkan, dan mengubah D1 menunggu izin Teungku dan pemeriksaan kedua oleh Claude chat.**

## 0. Baca dulu (urut)
`ESTAFET.md` → `docs/POHON.md` (§1, §5, §6, §7, §8) → `tanya/peta/SKEMA.md` → `docs/BRIEF-PENCERNA.md` → `docs/DUET-AKIDAH.md` (contoh cara kerja; bagian Wewenang di sana hanya untuk tugas akidah) → aturan di akhir `docs/TASHIH-JAWABAN.md` dan `docs/TASHIH-AKIDAH.md`.

## 1. Cara kerja di repo
Klon seperti `DUET-AKIDAH.md` §1. Commit + push ke cabang `tasawuf` tiap tahap selesai, dengan `[skip ci]`. Jangan force-push. Perbarui tabel Progres setiap berhenti.

## 2. Bahan
`tanya/data/bidayatul-hidayah/p*.json`: 390 paragraf, id 00003–00453 (nomor melompat), ±152 ribu huruf terjemah. Baris: `[id, bab, sub, hal, arab, terjemah]`. Kolom bab dan sub sudah terisi.

| id | isi |
|---|---|
| 00003–00027 | mukadimah; pengantar ketaatan |
| 00028–00072 | bangun tidur, buang hajat, wudhu, mandi, tayamum, keluar ke masjid |
| 00073–00166 | masuk masjid, waktu dari terbit matahari sampai tidur |
| 00167–00234 | adab shalat, imam dan makmum, Jumat, puasa |
| 00235–00316 | menjauhi maksiat; mata, telinga, lisan (delapan perkara), perut, kemaluan, tangan, kaki |
| 00317–00362 | maksiat hati: hasad, riya', 'ujub dan takabur; hadis yang menghimpunnya |
| 00363–00453 | adab bergaul: dengan Allah, orang alim, murid, orang tua, orang awam, sahabat, kenalan; penutup |

## 3. Rancangan
- **Akar ketiga**. `kerangka.json`: `rubu` → `"tasawuf": ["ketaatan","maksiat-anggota","maksiat-hati","pergaulan"]`; `akar` → `"tasawuf": ["tasawuf"]`.
- **Inti dan cabang pokok** (boleh menambah cabang bila teks menuntut):
  - `ketaatan`: `niat-ilmu`, `bangun-tidur`, `buang-hajat`, `bersuci`, `masjid`, `waktu`, `tidur`, `shalat`, `imam-makmum`, `jumat`, `puasa`
  - `maksiat-anggota`: `mata`, `telinga`, `lisan`, `perut`, `kemaluan`, `tangan`, `kaki`
  - `maksiat-hati`: `hasad`, `riya`, `ujub-takabur`, `hadis-himpunan`
  - `pergaulan`: `dengan-allah`, `orang-alim`, `murid`, `orang-tua`, `orang-awam`, `sahabat`, `kenalan`
  - Tiap bahaya lisan = satu simpul, mis. `maksiat-anggota.lisan.ghibah`. Pengarang: `ulama.al-ghazali`.
- **Kitab**: kode `bh`, slug `bidayatul-hidayah`, peran `mandiri`, derajat 1,0, penulis `Imam al-Ghazali`, sampul `/assets/sampul-bidayatul-hidayah.webp`, url `/2026/11/bidayatul-hidayah`, `akar: tasawuf`. Tambahkan `bh` ke `URUT` (`alat/peta/jawab.mjs`) dan `KITAB_URUT` (`src/tanya-peta.js`).
- **Nama tampil**: "Pohon Tasawuf dan Adab", "Pohon Bidayatul Hidayah". Angka pohon fikih dan akidah tidak boleh berubah.
- **Hubungan dengan pohon lain**: adab wudhu, shalat, Jumat, puasa tetap di `ketaatan`, diberi tali `lihat` ke simpul fikihnya. Jangan menambah butir ke simpul lama dan jangan mengambil frasa yang sudah dipunyai jawaban fikih atau akidah; frasa yang bentrok dicatat untuk diputuskan Teungku.

## 4. Kehati-hatian khusus
1. Hanya dari teks kitab. Yang tidak yakin: `ragu: true`.
2. **Bedakan adab dari hukum**: "hendaknya" bukan wajib. Bila berbeda dengan pendapat kuat mazhab, sebut keduanya.
3. **Hadis**: jangan menyebut sahih, dan sebut "dalam Bidayatul Hidayah disebutkan hadis…". Hadis yang menjadi inti jawaban diperiksa takhrijnya dan dicatat. Yang dinilai lemah sekali atau palsu jangan dijadikan sandaran; laporkan.
4. Kalimat keras tentang ulama su' atau orang awam ditulis sebagai nasihat kitab, tidak diarahkan kepada orang atau kelompok masa kini.
5. Ejaan: shalat, wudhu; transliterasi tanpa titik; "shallallahu 'alaihi wa sallam". Ayat mengikuti Mushaf Standar Indonesia.

## 5. Tahap
1. **Cerna** empat inti. `periksa.py` = 0 galat; isi `ar` dan 2–6 `padanan` per simpul.
2. **Tashih butir**: SEMUA butir dibandingkan dengan kolom Arab. Lalu `--kunci-simpan` dan `hal.py`.
3. **Jawaban baku**, sedikitnya 45, menurut POHON §6: niat menuntut ilmu; adab harian dan ibadah; menjaga tujuh anggota; tiap bahaya lisan; hasad, riya', 'ujub, takabur beserta pengobatannya; adab alim, murid, anak kepada orang tua; memilih sahabat dan haknya; bergaul dengan orang awam dan kenalan. Baris `~` memakai cara orang awam bertanya.
4. **Tashih jawaban** ke butir; titik meragukan ke Ihya' (`tanya/data/ihya-*`) dan Ithafus Sadah al-Muttaqin (Thahabi 15488). Maraqil 'Ubudiyyah belum ditemukan di Thahabi atau Turath. Hasil di `docs/TASHIH-TASAWUF.md`.
5. **Mesin dan tampilan** (di cabang; contoh: commit akidah 049dbf42): `src/tanya-peta.js`, `src/tanya.js`, `alat/peta/hal.py`, `p/peta-ilmu.html`, `p/daftar-kitab.html`, `index.html`, `assets/a.js`. Tambah ≥50 soal ke `tanya/uji-umum.json`; `jawab.mjs --uji`, `bangun.py --uji-sqlite`, `uji.mjs` lulus semua, termasuk 186 soal lama.

**Berhenti di sini dan lapor**: jumlah simpul, butir, jawaban; yang diubah saat tashih; hadis dan frasa yang perlu keputusan; hasil uji. Tahap berikutnya (tayang, D1, uji situs asli) sesudah izin.

## Progres
| Tahap | Status | Catatan |
|---|---|---|
| 1 Cerna | selesai (25 Des) | 4 inti + `ulama.al-ghazali` (dan `.penutup`): 158 simpul (ketaatan 92, maksiat-anggota 20, maksiat-hati 13, pergaulan 31, ulama 2), 715 butir, 0 ragu; 385 dari 390 paragraf dirujuk (00164 ayat lepas, 00165/00359/00415 peralihan, 00453 salam penutup); `periksa.py` 0 galat; semua simpul ber-`ar` dan 2–6 padanan. Kerangka: akar `tasawuf`, kitab `bh` di `periksa.py` |
| 2 Tashih butir | selesai (25 Des) | 715 butir dibandingkan dengan teks Arab (pemeriksa berbeda dari pencerna): 124 diubah, 5 ditambah, jadi 720 butir; 0 ragu; `--kunci-simpan` (1.552 id) dan `hal.py` (fikih tetap 1.299, akidah 95, tasawuf 158; `hal.py` mengenali `ulama.al-ghazali` sebagai tasawuf). Catatan: `docs/TASHIH-TASAWUF.md` |
| 3 Jawaban baku | selesai (25 Des) | 69 jawaban baku (247 kalimat) di `tanya/peta/jawab/ketaatan.txt` (24, termasuk `ulama.al-ghazali`), `maksiat-anggota.txt` (19), `maksiat-hati.txt` (12), `pergaulan.txt` (14, termasuk penutup); total bank 395. Perbedaan dengan fikih disebut dengan rujukan butir fikih: doa anggota wudhu (an-Nawawi), qunut (ash-shahih mengangkat tangan), harta mayoritas haram (makruh), kiblat saat buang hajat. 61 padanan/judul tasawuf yang bentrok dengan pohon fikih/akidah dibuang atau diganti; frasa lama fikih/akidah: 0 hilang, 0 pindah. `jawab.mjs --uji` 370/370, 0 galat |
| 4 Tashih jawaban | dijeda (25 Des, batas kredit Duet) | Titik lanjut: cek 69 jawaban di `tanya/peta/jawab/{ketaatan,maksiat-anggota,maksiat-hati,pergaulan}.txt` ke butirnya; titik meragukan ke Ihya' (`tanya/data/ihya-*`) dan Ithafus Sadah (Thahabi 15488); takhrij hadis inti (daftar per bagian di lampiran `docs/TASHIH-TASAWUF.md`); tulis bagian Tahap 4 di `docs/TASHIH-TASAWUF.md`. Sesudah itu Tahap 5 (≥50 soal uji ke `tanya/uji-umum.json`, mesin `akarSimpul`/bidang Tasawuf, tampilan). Pemeriksa bentrok frasa: bandingkan `tanya/jawab/frasa-*.json` dengan `origin/main` (0 frasa lama hilang/pindah saat dijeda) |
| 5 Mesin dan tampilan | belum | |
| Pemeriksaan kedua dan izin tayang | belum | Claude chat, Teungku |
