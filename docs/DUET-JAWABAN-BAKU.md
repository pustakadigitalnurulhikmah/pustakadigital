# TUGAS UNTUK CLAUDE DUET — Memperkaya jawaban baku, bab demi bab

Tujuan: setiap masalah di pohon punya jawaban baku yang lengkap, enak dibaca, dan tepat menurut kitab, sehingga Tanya Kitab menjawab seketika tanpa AI. Mulai dari **thaharah** (179 simpul, 29 sudah berjawaban).
Laporan: bahasa Indonesia, singkat, tanpa emoji.
**Batas: bekerja di cabang `jawab-thaharah`, lalu berhenti dan lapor. Menggabung ke `main` menunggu pemeriksaan kedua oleh Claude chat dan izin Teungku.**

## Baca dulu
`ESTAFET.md` → `docs/POHON.md` §6, §8, §9 → aturan di akhir `docs/TASHIH-JAWABAN.md` → sepuluh jawaban pertama `tanya/peta/jawab/jawab.txt` sebagai contoh bentuk. Cara klon: `docs/DUET-AKIDAH.md` §1.

## Bahan
Butir dan rujukan: `tanya/peta/thaharah.json`. Teks kitab: `tanya/data/<slug>/p*.json`, baris `[id, bab, sub, hal, arab, terjemah]`. Tulis di berkas baru `tanya/peta/jawab/thaharah.txt`; jangan mengubah `jawab.txt` dan jangan mengubah butir pohon.

## Bentuk tiap jawaban
1. **Kalimat pertama menjawab inti** (boleh/tidak, sah/batal, berapa, apa saja). Harus dapat dipahami tanpa membaca lanjutannya.
2. Lanjutannya 1–5 kalimat menurut kebutuhan: syarat, rincian, pengecualian, contoh, khilaf dengan nama pemegangnya. Yang tidak perlu tidak ditulis; jawaban pendek boleh tetap pendek.
3. Bahasa mengalir seperti guru menjelaskan kepada orang awam. Istilah kitab diberi arti singkat pada pemakaian pertama. Butir tidak disalin mentah berderet.
4. Setiap kalimat merujuk butirnya. Tidak ada hukum, angka, atau syarat yang tidak ada pada butir. Keterangan syarah luar koleksi hanya menurut POHON §8.
5. Matan berbeda dengan pendapat kuat: sebut keduanya dan jelaskan mana yang kuat. Baca juga simpul anak dan butir ber-`q` sebelum menulis.
6. Baris `~`: 4–10 cara orang awam bertanya, dengan ragam kata sehari-hari (kentut, pipis, mandi wajib, darah haid keluar lagi). Setiap frasa harus benar-benar dijawab oleh jawaban itu; frasa ganda ditolak skrip.
7. Ejaan: shalat, wudhu, qadha; transliterasi tanpa titik.
8. Simpul yang isinya hanya potongan dari induknya boleh tidak ditulis; catat alasannya.

## Tahap (commit + push ke cabang tiap cabang pokok selesai, dengan `[skip ci]`)
1. Tulis per cabang pokok, urut `kerangka.json`: air, bejana, kulit-bangkai, siwak, wudhu, istinja, mandi, khuf, tayamum, jabirah, najis, haid, hadas-larangan.
2. Sesudah tiap cabang: `node alat/peta/jawab.mjs --uji` harus 0 galat dan soal lama tetap 186/186. Tambah 1–2 soal per jawaban ke `tanya/uji-umum.json`.
3. Tashih: baca ulang semua jawaban terhadap butir **dan** kolom Arab paragrafnya. Titik yang meragukan dicek ke syarah lewat konektor kitab. Catat perubahan di `docs/TASHIH-THAHARAH.md`.
4. Berhenti dan lapor: jumlah jawaban, simpul yang dilewati beserta alasan, titik khilaf yang perlu diputuskan Teungku, hasil uji.

Bab berikutnya memakai panduan yang sama dengan cabang dan berkas baru, urut: shalat, jenazah, shiyam, zakat, nikah, muamalah, hajj, lalu sisanya.

## Progres
Status 24 Des 2026: thaharah selesai di cabang `jawab-thaharah` (150 jawaban baru, uji 354/354), belum digabung ke `main`; menunggu pemeriksaan kedua Claude chat dan izin Teungku.

| Cabang pokok | Jawaban baru | Tashih |
|---|---|---|
| air | 11 (2 sudah ada di jawab.txt) | sudah (docs/TASHIH-THAHARAH.md) |
| bejana | 4 | sudah (docs/TASHIH-THAHARAH.md) |
| kulit-bangkai | 3 | sudah (docs/TASHIH-THAHARAH.md) |
| siwak | 4 | sudah (docs/TASHIH-THAHARAH.md) |
| wudhu | 31 (8 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| istinja | 9 (1 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| mandi | 17 (3 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| khuf | 6 (2 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| tayamum | 16 (4 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| jabirah | 2 | sudah (docs/TASHIH-THAHARAH.md) |
| najis | 22 (2 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| haid | 17 (3 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| hadas-larangan | 7 (4 sudah ada) | sudah (docs/TASHIH-THAHARAH.md) |
| thaharah (simpul induk) | 1 | sudah (docs/TASHIH-THAHARAH.md) |
