# Kunci terjemah di server (R2)

Halaman terjemah sesudah pratinjau tidak lagi berupa aset statis; Worker mengambilnya dari R2 privat `pustakadigital-flipbook` setelah memeriksa akses. Edisi Arab, pratinjau, dan sampul belakang tetap aset statis (gratis tanpa batas).

## Cara kerja
1. Perintah pemasangan Workers Builds: `node alat/kunci/siapkan.mjs && npx wrangler deploy`.
2. `siapkan.mjs` meng-gzip halaman terkunci tiap kitab menjadi SATU paket `kunci/<slug>/<sidik>.bin` + indeks `.json` di R2. Kitab yang isinya tidak berubah tidak diolah ulang. Lalu ia menulis `src/kunci-daftar.js`, `.assetsignore`, dan `run_worker_first` **hanya di mesin build**. Gagal = pemasangan batal, situs lama tetap jalan.
3. `src/kunci.js` menyajikan halaman: alamat tetap `/flipbook/…/idN/NN.svg`. Jawaban `private`, akses sah diingat 5 menit.
4. SVG tetap di repo sebagai sumber; tidak perlu dihapus. Di repo `src/kunci-daftar.js` harus tetap `{}`.
5. Teks terjemah di halaman kitab dipotong sebatas pratinjau (`alat/kunci/potong.mjs`, disetujui Teungku 26 Des 2026) hanya ketika sakelar nyala; repo tetap lengkap. Hanya Jurumiyah dan Matan Taqrib yang memuat terjemah lengkap.

Rumus pratinjau di `siapkan.mjs` harus sama dengan `GRATIS` di `assets/pro.js` (12–30 halaman, 15%). Nama berkas halaman wajib dua angka (`01.svg`); `siapkan.mjs` membatalkan pemasangan bila ada halaman kitab terkunci yang hilang.

## Sakelar `KUNCI_TERJEMAH` (`wrangler.jsonc`)
- `"0"` (sekarang): hanya kitab di `alat/kunci/kitab.json` yang lewat R2, dan semua orang boleh membaca. Kitab lain statis agar tidak memakai jatah 100.000 permintaan Worker per hari. `"hangat": true` di berkas itu mengunggah paket semua kitab tanpa mengunci; nyalakan sekali saja bila perlu.
- `"1"`: SEMUA terjemah otomatis terkunci, termasuk seri Ihya. Tidak ada daftar yang perlu diisi.

## Seri Ihya
Worker `pustakadigital-ihya` tidak diberi kode. Saat sakelar nyala, pratinjau Ihya disalin ke aset Worker utama dan sisanya masuk R2, jadi satu kunci untuk semua (aset utama turun dari ±11.100 ke ±7.100 berkas). Selama rute Worker Ihya masih ada, seri Ihya belum terkunci.

## Langkah hari peluncuran Pro
1. Satu commit: `KUNCI_TERJEMAH` → `"1"`, `PRO_AKTIF` → `true` di `assets/pro.js` dan `assets/a.js`, naikkan `?v=` keduanya. Tunggu pemasangan berhasil.
2. Hapus dua rute Worker `pustakadigital-ihya` (`pustakadigital.com/flipbook/ihya/*` dan `www.…`) dan matikan pemicu build-nya, supaya rute tidak terpasang lagi.
3. Uji: tamu ditolak (401) di hlm terkunci Jurumiyah dan satu kitab Ihya; akun Pro bisa membaca.
4. Jadikan repo GitHub privat (sampai itu dilakukan, SVG terjemah masih bisa diunduh dari sana).

Mundur: kembalikan commit, pasang lagi dua rute Ihya.

## Uji lokal
Salin repo ke folder lain, lalu `node alat/kunci/siapkan.mjs --lokal`, `wrangler r2 object put … --local`, `wrangler dev`. Diuji 26 Des 2026 untuk Jurumiyah, Arbain, dan satu kitab Ihya: tamu 401; akun gratis dan pembeli kitab lain 403; Pro dan pembeli 200; isi identik dengan sumber.
