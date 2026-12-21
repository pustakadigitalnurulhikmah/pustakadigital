# ESTAFET — Pustaka Digital Nurul Hikmah (`pustakadigital.com`)

> Dibaca PERTAMA oleh agen mana pun (Claude / Antigravity). Diperbarui SEBELUM berhenti.

## Terakhir dikerjakan
- Tanggal & agen: 2026-12-22, Antigravity
- Tahap: Penyempurnaan Koleksi Pohon (penamaan "Pohon …", statistik inti/cabang/masalah, tampilan fokus 1 pohon & 2 tingkat opsi), Koleksi Kitab, dan Tanya Kitab (`revisi 103`, `t.css?v=104`)
- Posisi terakhir: Uji visual Desktop (`1440×900`) & Mobile (`390×844`) lulus; siap/sudah commit & push ke `main`

## Sudah selesai
- **Revisi 103 (22 Des 2026)**:
  - Penamaan seragam seluruh pohon menjadi **Pohon Utama Fikih Syafi‘i**, **Pohon Matan Taqrib**, **Pohon Fathul Qarib**, **Pohon Minhaj ath-Thalibin**, dan **Pohon Fathul Mu‘in** di Beranda, `/p/daftar-kitab`, dan `/p/peta-ilmu`.
  - Statistik tiap pohon diubah ke format **inti · cabang · masalah** (dihitung akurat dari `kerangka.json` & `ringkas.json`: mis. Pohon Utama `5 inti · 21 cabang · 1.299 masalah`, Pohon Fathul Mu‘in `4 inti · 19 cabang · 798 masalah`).
  - `/p/daftar-kitab`: tautan `Buka Bagan Pohon →` dihapus karena sudah otomatis tersedia saat pohon dibuka.
  - `/p/peta-ilmu`: mode galeri vs **mode fokus 1 pohon** (saat satu pohon dipilih, pohon lain tidak ditampilkan di sampingnya; tombol `← Semua Pohon` untuk kembali; kotak cari masalah tepat di bawah gambar & profil pohon; 2 tingkat pilihan jelas dengan penjelasan singkat: **1. Bentuk Tampilan** [`Pohon dalam Bentuk Rincian` / `Pohon dalam Bentuk Bagan`] dan **2. Urutan Susunan** [`Urutan Pembahasan` / `Urutan Kitab`]).
  - Di bawah kolom pencarian Tanya Kitab (Beranda `#tanya` & `/p/tanya`): teks *"Dibuat berdasarkan pohon pengetahuan yang dibentuk dari kumpulan kitab-kitab."* diikuti tombol `Jelajahi Pohon →`.
  - Cache-busting dinaikkan ke `/assets/t.css?v=104` di seluruh 89 HTML.
- **Revisi 102 (22 Des 2026)**:
  - **Urutan Beranda (`index.html`)**: Koleksi Kitab (`#koleksi`) → Ulama (`#ulama`) → Bidang Ilmu (`#bidang`) → Keunggulan (`#keunggulan`) → Koleksi Pohon Pengetahuan (`#pohon`) → Ayat → Donasi → Kontak.
  - **Latar Masjid Samar di Koleksi Kitab**: `#koleksi` di beranda dan `.kol-masjid-wrap` di `/p/daftar-kitab` menggunakan `/assets/hero-masjid.webp` (dan `-1000.webp` di HP) dengan blur lembut & fade gradient atas-bawah + kartu kaca tipis agar kontras tetap tajam.
  - **Koleksi Pohon Pengetahuan bersampul Gambar Pohon**: Membuat 3 ilustrasi SVG pohon (`assets/pohon-utama.svg`, `assets/pohon-matan.svg`, `assets/pohon-syarah.svg`), dipasang di Beranda (`#pohon`), `/p/daftar-kitab`, dan `/p/peta-ilmu` (menggantikan sampul kitab).
  - **Halaman Tanya Kitab (`/p/tanya.html`)**: Contoh pertanyaan (`#tkContoh`) otomatis disembunyikan begitu pertanyaan diajukan (muncul lagi saat tombol hapus `×` diklik); filter diringkas menjadi 2 dropdown (Bidang & Kitab) sebaris; teks catatan/disclaimer berulang dibuang agar fokus dan lapang.
  - **Halaman Pohon Ilmu & Bagan Vertikal (`/p/peta-ilmu.html`)**: Menu disatukan ke dalam 1 panel kendali terpadu (`.pt-kendali`); bagan SVG diubah menjadi **bercabang ke bawah (top-down)** dengan tombol `+`/`−` di tengah bawah induk, HUD zoom/pusat mengambang, tombol **Pas Layar** & **Layar Penuh**, serta anti-tabrakan dengan scroll layar utama (scroll halaman tidak dibajak saat mode normal; zoom bebas via `Ctrl+gulir`, pinch 2 jari, tombol HUD, atau mode Layar Penuh).
  - **Cache-busting**: `/assets/t.css?v=103` diperbarui pada seluruh 89 berkas HTML.
- **Koleksi Beranda & Rak Seri *Ihya’ ‘Ulumiddin***: Beranda kini menampilkan 15 judul kitab unik (tanpa sampul kembar), dilengkapi *segmented tabs* saring edisi (`Semua Edisi` · `Terjemah` · `Arab / Tahqiq`), pembaruan angka chip kategori otomatis, serta **Rak Seri *Ihya’ ‘Ulumiddin*** (42 kitab) bergaya kipas 3 sampul yang dapat dibuka/tutup.
- **Kartu Kitab & Keunggulan**: Penambahan lencana edisi (`.ed-b`: `Terjemah`, `Arab`, `Tahqiq`, `Jawi`, `Mushaf`) di sudut kanan bawah sampul, efek lipatan punggung buku (`.cover:after`), serta 4 ikon garis tipis (`.ft-ic`) pada seksi `#keunggulan`.
- **Koleksi per Ulama (`#ulama`)**: Dibatasi maksimal 5 judul unik per kartu ulama + tautan `Lihat +N kitab lainnya →` dalam CSS Grid 4 kolom yang sejajar tingginya.
- **Kontras Visual**: Penguatan *directional scrim* pada Hero Slider (PC & HP), navbar transparan & *frosted glass* saat digulir, kartu statistik `.h-bar`, banner ayat *QS. Al-Mujadalah: 11* (`.h-ayat-in`), dan kartu `#donasi`.
- **Halaman Detail Kitab (PC & HP)**: Penyelarasan rata kiri kolom nilai *Judul Arab* pada kartu *Informasi Kitab* (`.kh-info dd.ar`); di layar HP judul kitab, judul Arab, dan pengarang dinaikkan ke atas sampul, tombol *Tambah ke Favorit* & *Bagikan* disusun 2 kolom kompak sebaris tanpa terpotong di bawah *Mulai Baca*, dan `.kh-meta` dijadikan grid rapi.
- **Detail Kerapian**: Alamat email di `#kontak` tampil utuh 1 baris di PC maupun HP (`390px`); tombol musik `♫` (`.mus-situs`) otomatis mengecil/meredup halus (`mus-gulir`) saat halaman digulir di HP.
- **Cache-busting**: Penaikan versi `/assets/t.css?v=102` dan `/assets/a.js?v=51` pada seluruh 89 berkas HTML yang memakainya.

## File yang diubah
- `assets/t.css` (blok `revisi 101`, baris 1435–1586; dinaikkan ke `?v=102`)
- `assets/a.js` (`infoEdisi`, `slugDasar`, badge `.ed-b`, tab edisi, rak Ihya, `mus-gulir`, animasi angka `.h-bar`; dinaikkan ke `?v=51`)
- `index.html` (angka awal `75/8/12`, ikon `.ft-ic`, 12 kartu statis awal, deduplikasi `#bUlama` maks. 5 + `.u-more`)
- 88 berkas `*.html` lainnya (pembaruan `?v=102` untuk `t.css` dan `?v=51` untuk `a.js`)

## Langkah berikutnya (urut)
1. Pantau hasil tayang produksi di `https://pustakadigital.com` setelah Cloudflare Workers Builds selesai memasang commit terbaru.
2. Lanjutkan penerbitan kitab baru sesuai jadwal di `ESTAFET-PUSAT.md` (mis. *Fathul Qarib* Terjemah + Tahqiq).

## Keputusan pengguna (khusus proyek ini)
- Seluruh 6 poin saran modernisasi UI/UX Pustaka Digital disetujui untuk dirapikan sekaligus (22 Des 2026).

## Masalah / yang ragu
- Tidak ada.
