# Pohon Pengetahuan Tanya Kitab — panduan dan titik lanjut

Pohon pengetahuan (peta pemahaman) = kitab dicerna sekali secara mendalam menjadi jaringan masalah. Tanya Kitab memakainya untuk menyusun
**jawaban atas** seperti penjelasan guru. **Kutipan di bawah jawaban tetap diambil persis dari teks kitab** (`tanya/data/<kitab>/pNNN.json`), tidak dari pohon.

Rincian bentuk data: `tanya/peta/SKEMA.md`. Panduan ini merangkum dan mencatat titik lanjut.

## 1. Susunan pohon

- **Akar: empat rubu' fikih Syafi'i** (urutan Matan Taqrib/Fathul Qarib), dicatat di `tanya/peta/kerangka.json` → `rubu`:
  ibadat (thaharah, shalat, jenazah, zakat, shiyam, itikaf, hajj) · muamalat (muamalah, faraidh, wasiat) · munakahat (nikah) ·
  jinayat (jinayah, hudud, jihad, shayd, musabaqah, aiman, nadzar, qadha, itq) · pengantar (ulama). Akidah dan tasawuf kelak pohon tersendiri yang disambung.
- **Inti** (tingkat 0, mis. `thaharah`) dan **cabang pokok** (tingkat 1, mis. `thaharah.wudhu`) tetap, di `kerangka.json`.
- **Simpul** = satu masalah, id jalur bertitik `inti.cabang.masalah[.rincian]` (mis. `thaharah.wudhu.batal.sentuh`). Induk = id tanpa ruas terakhir.
- **Butir** = satu gagasan dalam simpul (jenis: takrif, hukum, syarat, rukun, sunah, batal, kecuali, tafsil, kadar, khilaf, dalil, contoh, …),
  **wajib** punya rujukan `{kitab, id paragraf, bukti}`; bukti = potongan yang disalin persis dari terjemah paragraf itu dan diperiksa mesin.
  Butir yang merujuk `mt` dan `fq` sekaligus = matan dan syarahnya terikat.
- **Tali** = hubungan antarsimpul: syarat, kecuali, khilaf, dalil, contoh, lihat, sebab, akibat, sama.
- **Qaul**: `mutamad/ashah/azhar/shahih` (kuat), `qil/dhaif` (lemah dalam mazhab), `mazhab-lain`. Pendapat lemah tidak dihapus, jadi cabang samping.
- **Bobot dan tukar cabang** (SKEMA.md §3): bobot butir = derajat kitab × faktor qaul; bobot simpul = butir + ½ anak. Cabang hanya bertukar posisi
  lewat entri tertulis di `tanya/peta/ganti.json` (bobot lebih tinggi + ibarat tarjih), bisa dibatalkan, inti tidak pernah ikut ditukar.

## 2. Yang sudah selesai (21 Des 2026)

- Matan Taqrib + Fathul Qarib dicerna utuh: **21 inti, 779 simpul, 2.385 butir, 3.746 rujukan**, 0 galat.
  Semua 189 paragraf mt dirujuk; fq 1.341 dari 1.354 (13 sisanya judul/peralihan/doa tanpa hukum).
- Berkas: `tanya/peta/<inti>.json`, kerangka, SKEMA.md, `kunci-terkunci.txt` (779 id dikunci; id terkunci tidak boleh hilang).
- Alat: `alat/peta/periksa.py` (pemeriksa bukti, induk, tali, kunci; `--kunci <inti>` daftar id; `--kunci-simpan`), `alat/peta/gabung.py`.
- Tashih 21 Des 2026 (thaharah): tali haid → junub.masjid; label qaul `qadim` (sentuh-dubur, diat.pembayaran); kalimat wajah butir 5 dirapikan.
- Halaman publik **/p/peta-ilmu** (21 Des 2026): membaca langsung `tanya/peta/*.json` + `hal.json`, jadi otomatis ikut berkembang setiap pohon di-push. Kitab baru: jalankan `alat/peta/hal.py`.
- Penumbuhan pohon oleh Antigravity: `docs/BRIEF-ANTIGRAVITY.md`.
- Belum: pemuatan ke D1, vektor simpul, sambungan ke Tanya Kitab, uji. Situs belum berubah sama sekali.

## 3. Titik lanjut (urut)

1. **`alat/peta/bangun.py`**: baca `tanya/peta/*.json` → SQL D1: tabel `peta_kitab, peta_simpul, peta_butir, peta_rujuk, peta_tali, peta_ganti`
   (kolom di SKEMA.md §4). Hitung bobot dan `samping`. Lewati butir `ragu`. Muat ke D1 `pustakadigital` (32c3ac27-b069-431f-b706-67d5e4aa9744)
   lewat API Cloudflare D1 (akun ef9c456ad479d3936e48136390d51140), per kelompok ±500 baris.
2. **`src/tanya-peta.js`**:
   - `/api/tanya/peta?vektor=N`: bge-m3 untuk teks simpul (judul + padanan + 2 butir pertama), 1 bit (seperti topik), simpan KV `peta-b` per bagian lalu gabung.
   - Saat mencari (`hasilCari`, saklar `env.PETA==='1'` atau `&peta=1`): skor simpul = kemiripan vektor + suara dari paragraf mt/fq yang terpilih
     (D1 `peta_rujuk` where slug,pid). Ambil 1–3 simpul + anak + tujuan tali dari D1.
   - Kutipan: paragraf persis dari rujukan butir yang dipakai (mt dulu, lalu fq), ≤4, ditambah ≤2 kutipan kitab lain dari alur lama.
   - Ringkasan: AI menulis jawaban **hanya dari butir** bernomor (tiap kalimat menyebut nomor butir), kalimat tanpa butir dibuang mesin,
     lalu pemeriksa kalimat yang sudah ada (`periksaJawaban`) menimbang kalimat terhadap butir + kutipan. AI gagal → butir simpul utama tampil apa adanya.
     `sorot` = bukti butir yang dipakai. Kunci cache baru (mis. `c5`, `r9`) supaya alur lama tidak tercampur.
3. **Uji sebelum-sesudah**: soal fikih ibadah/muamalah dari `tanya/uji.json` + 10 soal kata-lain, dengan `&peta=1` vs tanpa. Hemat jatah AI gratis
   (pulih 07.00 WIB). Tayang (`PETA=1` di wrangler.jsonc `vars`) hanya bila jawaban lebih baik dan tidak ada kalimat tanpa butir.

## 4. Memakai ulang yang sudah ada (bukan mengganti)

- **Peta topik** (±2.250 judul bab › sub, KV `topik`) tetap dipakai untuk mencari paragraf; paragraf mt/fq terpilih menjadi suara untuk simpul pohon,
  dan judul topik kitab lain menjadi petunjuk ke mana kitab baru ditempel.
- **Arsip pintar** (jawaban lolos pemeriksaan) = soal nyata untuk menguji penelusuran pohon.
- **Pemeriksa kalimat** (`periksaJawaban`) tetap jadi penjaga akhir jawaban dari pohon.
- **Indeks otomatis kitab baru** (`otomatis()`) tetap mengindeks paragraf; penempelan ke pohon menyusul dengan langkah §5 (perlu pencerna kuat, bukan otomatis).

## 5. Menambah kitab baru ke pohon

1. Pastikan kitab sudah ada di `tanya/data/<slug>/` (alur Tanya Kitab biasa).
2. Daftarkan di `KITAB` (alat/peta/periksa.py): kode pendek, slug, peran (matan/syarah/hasyiyah/mandiri), syarah_dari, derajat (SKEMA.md §3).
3. Siapkan masukan per inti: daftar paragraf `[kode id] terjemah` (lihat cara di bawah) + `python3 alat/peta/periksa.py --kunci <inti>` (id yang sudah ada).
4. Pencerna (model kuat) mengikuti `docs/BRIEF-PENCERNA.md`: masalah yang sudah ada → tambah butir ke simpul itu; rincian baru → cabang baru;
   beda pendapat → butir `khilaf` + `q`. Jangan menulis ulang butir lama, jangan mengganti id.
5. `python3 alat/peta/gabung.py <inti> lama.json baru-*.json` → `python3 alat/peta/periksa.py` = 0 galat → `--kunci-simpan` → bangun.py → muat D1 → vektor.

Masukan per bab dibuat dengan skrip kecil: baca `tanya/data/<slug>/p*.json` (tiap baris `[id, bab, sub, hal, arab, terjemah]`), tulis
`[kode id] (sub; hlm) terjemah` per paragraf, dan berkas `.ar.txt` untuk teks Arab.
