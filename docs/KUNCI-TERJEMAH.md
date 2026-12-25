# Kunci terjemah di server (R2)

Halaman terjemah sesudah pratinjau tidak lagi berupa aset statis; Worker mengambilnya dari R2 privat `pustakadigital-flipbook` setelah memeriksa akses. Edisi Arab, pratinjau, dan sampul belakang tetap aset statis (gratis tanpa batas).

## Cara kerja
1. Perintah pemasangan Workers Builds: `node alat/kunci/siapkan.mjs && npx wrangler deploy`.
2. `siapkan.mjs` membaca `alat/kunci/kitab.json`. Tiap kitab: halaman terkunci di-gzip, digabung menjadi SATU paket `kunci/<slug>/<sidik>.bin` di R2 (dilewati bila sudah ada), lalu menulis `src/kunci-daftar.js`, `.assetsignore`, dan `run_worker_first` **hanya di mesin build**. Gagal = pemasangan batal, situs lama tetap jalan.
3. `src/kunci.js` menyajikan halaman: alamat tetap `/flipbook/<kitab>/idN/NN.svg`. Jawaban `private`, akses sah diingat 5 menit.
4. SVG tetap di repo sebagai sumber; tidak perlu dihapus. Di repo `src/kunci-daftar.js` harus tetap `{}`; jangan commit hasil `--lokal`.

Rumus pratinjau di `siapkan.mjs` harus sama dengan `GRATIS` di `assets/pro.js` (12–30 halaman, 15%).

## Sakelar
| Tempat | Sekarang | Saat Pro diluncurkan |
|---|---|---|
| `wrangler.jsonc` `KUNCI_TERJEMAH` | `"0"` (semua boleh baca) | `"1"` |
| `assets/pro.js` & `assets/a.js` `PRO_AKTIF` | `false` | `true` (naikkan `?v=`) |

Ketiganya dinyalakan dalam satu commit.

## Menambah kitab
Tambahkan slug ke `alat/kunci/kitab.json` (slug = nama `baca/<slug>-terjemah.html`), push. Selama Pro masih gratis, kitab lain sengaja dibiarkan statis agar tidak memakai jatah 100.000 permintaan Worker per hari.

## Uji lokal
`node alat/kunci/siapkan.mjs --lokal`, `wrangler r2 object put … --local`, `wrangler dev --var KUNCI_TERJEMAH:1`. Yang diuji 26 Des 2026: tamu 401; akun gratis, pembeli kitab lain, sesi habis 403; Pro dan pembeli 200; 31 halaman identik dengan sumber; simpan offline lengkap.

## Belum selesai sebelum Pro diluncurkan
1. Masukkan semua kitab terjemah di Worker utama ke `kitab.json`.
2. Seri Ihya ada di Worker `pustakadigital-ihya` yang hanya berisi aset; perlu kode Worker + binding R2 dan D1 sendiri.
3. (Sudah siap) Teks terjemah di halaman kitab: Teungku setuju 26 Des 2026 dipotong sebatas pratinjau saat Pro diluncurkan. `alat/kunci/potong.mjs` melakukannya otomatis di mesin build ketika `KUNCI_TERJEMAH="1"`, untuk kitab di `kitab.json`; Arab dan judul bab tetap utuh, repo tetap lengkap. Hanya Jurumiyah dan Matan Taqrib yang memuat terjemah lengkap; kitab lain hanya cuplikan. Pemasangan dibatalkan bila `PRO_AKTIF` belum ikut `true`.
4. Repo publik: SVG terjemah bisa diunduh dari GitHub sampai repo dijadikan privat.
