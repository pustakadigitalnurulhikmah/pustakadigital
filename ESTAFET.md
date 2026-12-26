# ESTAFET — Pustaka Digital Nurul Hikmah (`pustakadigital.com`)

> Dibaca PERTAMA oleh agen mana pun (Claude / Antigravity). Diperbarui SEBELUM berhenti.

## Terakhir dikerjakan
- Tanggal & agen: 2026-12-24, Claude
- Tahap: **Tanya Kitab: jawaban lengkap untuk pertanyaan umum + kutipan bersih**.
- Posisi terakhir:
  1. Pohon diperiksa: isinya lengkap; yang keliru cara mengambilnya (memilih simpul anak, paling banyak 5 anak, lalu menunggu AI gratis sampai ±110 detik).
  2. 108 jawaban baku (`tanya/peta/jawab/jawab.txt`) dan ±6.700 frasa pertanyaan dijawab langsung tanpa AI. Panduan: `docs/POHON.md` §6.
  3. Pertanyaan umum lain: semua cabang diambil, AI diminta menyebut seluruh butir; model yang macet dilewati 10 menit; Mistral dikeluarkan dari urutan (paket tidak aktif).
  4. `⟪M: … ¶ …⟫` tampil sebagai paragraf "Maksudnya", `()` kosong dibuang (saat tampil saja; data kitab tidak diubah).
  5. Uji lokal: `node alat/peta/uji.mjs` (114 soal).
  6. 108 jawaban baku sudah ditashih (`docs/TASHIH-JAWABAN.md`); keputusan rancangan di `docs/POHON.md` §7.
- **Pohon akidah Kifayatul Awam SELESAI dan tayang (24 Des 2026, Claude Duet)**: 95 simpul, 305 butir, 55 jawaban baku akidah (tashih `docs/TASHIH-AKIDAH.md`), uji 183/183, D1 dan vektor 1.410 simpul, Peta Ilmu punya Pohon Akidah Ahlus Sunnah dan Pohon Kifayatul Awam. Rincian dan catatan di `docs/DUET-AKIDAH.md` (tabel Progres). Tashih kedua oleh Claude (24 Des): 305 butir sesuai kitab, 8 jawaban akidah dirapikan, jawaban baku jarak qashar ditambah, uji 186/186; catatan al-Bajuri tentang orang yang meyakini arah disetujui Teungku dan sudah masuk jawaban (`luar:`, lihat `docs/POHON.md` §8).
- **Alur jawaban diganti (24 Des 2026, `docs/POHON.md` §9)**: jawaban baku → butir pohon → kutipan saja; AI hanya memahami pertanyaan dan menunjuk masalahnya. Pekerjaan utama sekarang: memperkaya jawaban baku per bab, mulai thaharah (`docs/DUET-JAWABAN-BAKU.md`, cabang `jawab-thaharah`).
- **Jawaban baku thaharah (24 Des 2026, Claude Duet, digabung ke `main` dan ditayangkan 24 Des 2026 atas izin Teungku)**: 150 jawaban baru di `tanya/peta/jawab/thaharah.txt`, semua 179 simpul thaharah berjawaban; uji frasa dan jalur Worker lulus; tashih terhadap teks Arab di `docs/TASHIH-THAHARAH.md` (keterangan penerjemah dibuang, 4 titik keputusan Teungku). Kunci simpanan c17/r22. Pemeriksaan kedua Claude chat selesai 24 Des (rincian di akhir `docs/TASHIH-THAHARAH.md`; uji 353/353). Keputusan Teungku: ikut saran; konversi ukuran, dua pendapat pada khilaf, contoh tisu dan sabun dipertahankan; empat syarat dari syarah sudah dikembalikan sebagai `luar:` (as-Siraj al-Wahhaj).
- **Tanya Kitab: masalah baru (25 Des 2026, Claude, setelah membedah turatsai.com)**: 13 jawaban di `modern.txt`, saringan kutipan, peringatan premis, sumber luar diperbaiki, tombol salin jawaban dan sumber; kunci c18/r23/l3/p4. Rincian `docs/POHON.md` §10; menunggu tashih Teungku atas `docs/TASHIH-MODERN.md`.
- **Jalur pertanyaan baru (25 Des 2026, Claude Duet, tayang atas izin Teungku, cara gabungan)**: penanya tidak lagi menunggu pencarian luar (dulu ±86 dtk); yang tidak punya jawaban pasti mendapat masalah terdekat dari pohon berlabel "bukan jawaban pasti", lalu Gemini 3.5 Flash menyiapkan draf ibarat di belakang layar (pemeriksa ibarat oleh kode, uji `alat/peta/uji-draf.mjs` 27/27) ke panel Admin → Draf Tanya Kitab; yang disetujui langsung menjawab pembaca lalu dibukukan dengan `alat/peta/draf-bank.mjs`. D1: `tanya_draf`, `tanya_draf_kunci`; var `DRAF="1"`. Rincian `docs/POHON.md` §11. Titik lanjut: pantau log `tanya_ai` tahap `ibarat` (galat/waktu), bukukan draf yang disetujui.
- **Pemeriksaan kerja Duet (25 Des 2026, Claude chat)**: masukan pemindai celah ditolak sebelum AI, antrean draf tidak macet, masalah terdekat yang jauh tidak ditampilkan; kunci c20/r24; pembatas pengunjung dipasang (WAF zona + `LAJU` + `DRAF_PER_IP`, `docs/POHON.md` §11). Kuota Gemini draf hari itu habis oleh pemindai, jadi draf pertanyaan nyata belum pernah terbukti; periksa panel admin.
- **Kunci terjemah di server (26 Des 2026, Claude chat)**: Jurumiyah disajikan dari R2 privat lewat Worker (`docs/KUNCI-TERJEMAH.md`); sakelar masih mati (`KUNCI_TERJEMAH="0"`), semua tetap gratis. Sekalian dibetulkan: kitab offline tidak lagi hilang saat service worker diperbarui.
- **Minhajut Thalibin jilid 3 (26 Des 2026)**: hlm 1–9 terjemah tidak tampil karena berkas bernama `1.svg`; dinamai ulang dua angka di folder baru `id3`.
- **Paket kunci semua kitab sudah di R2 (26 Des 2026)**: 58 kitab, 1,43 GB; `hangat` dimatikan lagi.
- **Beranda megah (26 Des 2026, Claude)**: pembuka dan rak koleksi diganti perjalanan Baghdad → pustaka (`alat/beranda-megah/README.md`, hasil di `/assets/megah/`); bagian lain beranda tetap. Beranda lama: `/p/beranda-lama` (noindex).
- **Pustaka dan rak beranda diganti (26 Des 2026, Claude)**: bagian dalam pustaka (juga yang terlihat di balik pintu) dan rak koleksi memakai dua gambar kiriman Teungku; bahan dibuat `alat/beranda-megah/bahan.py` dan `bahan_rak.py` (rak kosong + tanaman, tanpa kitab hiasan bertulisan AI).
- Langkah berikutnya: tasawuf dari Bidayatul Hidayah, disiapkan untuk Claude Duet (`docs/DUET-TASAWUF.md`, cabang `tasawuf`, berhenti sebelum tayang); tambah jawaban baku dari pertanyaan nyata (pisahkan soal uji di `tanya_log`).

## Sudah selesai
- **25 Des 2026 (Antigravity)**: Optimasi SEO seluruh **56 halaman terjemah kitab** (+ 2 deskripsi Arab Ihya) + `404.html`:
  - 4 halaman Ihya terjemah (`al-muraqabah-muhasabah`, `at-tauhid-wa-tawakkul`, `dzamm-al-jah-wa-riya`, `dzamm-al-kibr-wa-ujb`) kini memakai kata kunci **Terjemah** di awal `<title>` & `og:title`.
  - Seluruh 15 `<title>` & `og:title` yang sebelumnya >62 karakter dipadatkan ke ≤62 karakter agar tidak terpotong di hasil Google.
  - Seluruh 50 `<meta name="description">`, `og:description`, dan `JSON-LD` `description` yang terpotong `…` dirapikan menjadi kalimat utuh (≤160 karakter).
  - Variasi ejaan `alternateName` (`Terjemahan ...`, `Jarumiyah`, `Terjemah Lubabul Hadis`, `Terjemahan Ihya Ulumuddin ...`, dll.) dilengkapi pada `JSON-LD` `Book`.
  - `sitemap.xml` `lastmod` diperbarui ke `2026-12-25` untuk 59 URL terkait.
  - `404.html` ditambah tombol navigasi cepat ke `/p/daftar-kitab` dan `/p/tanya`. (24 URL 404 di GSC terverifikasi mayoritas sisa `/produk/*` WordPress lama; sengaja dibiarkan 404 agar tidak memicu Soft 404.)
- **23 Des 2026 (Antigravity)**, catatan sebelumnya:
  - Tanggal & agen: 2026-12-23, Antigravity
  - Tahap: **Audit & Optimasi SEO Teknis Lanjutan** (`og:image`, CLS `width`/`height`, JSON-LD, Image Sitemap, IndexNow).
  - Posisi terakhir:
    1. Perbaiki `og:image` rusak di `p/ihya-ulumiddin.html` (`og-ihya-kitab-al-ilm.jpg` → `og-ihya-kitab-al-ilm-v3.jpg`), rapikan `<title>` & `<meta description>`.
    2. Ringkas `<meta description>` / `og:description` `p/peta-ilmu.html` & `p/tanya.html` ke ≤155 karakter (`Long descs >165: 0`).
    3. Lengkapi `sameAs` & `email` di `Organization` JSON-LD `index.html`, serta tambah JSON-LD (`ContactPage`/`OfferCatalog`/`WebPage` + `BreadcrumbList`) pada `p/kontak.html`, `p/pro.html`, dan `p/kebijakan-privasi.html`.
    4. Tambah atribut `width` & `height` akurat (CLS) ke **151 `<img>`** di 77 HTML.
    5. Upgrade `sitemap.xml` dengan **75 `<image:image>`** (Google Image Sitemap).
    6. Tambah kunci IndexNow (`5a60ed2a44b5e462df1820eb6b0440ca.txt`) & kirim **85 URL (`HTTP 202`)**; tambah `User-agent: Applebot` (Safari/Siri/Spotlight), `OAI-SearchBot`, dan `PerplexityBot` di `robots.txt`.
    7. Perbaiki rasio `width`/`height` pada 12 berkas kitab (`250×375`, nol distorsi), bersihkan `&amp;` di JSON-LD `/p/peta-ilmu`, serta tambah `ItemList` 75 kitab di JSON-LD `/p/daftar-kitab`.
    8. Optimasi Core Web Vitals & keamanan: Google Fonts non-blocking di 89 HTML (`media="print" onload`), `fetchpriority="high"` di preload LCP beranda, judul beranda 60 karakter, deskripsi `/p/penulis` 148 karakter, header keamanan di `_headers`, dan rute hangat `sw.js` diperbarui (`/p/pro`, `/p/ihya-ulumiddin`, `/p/tanya`).
    9. Di **Google Search Console**, `sitemap.xml` dikirim ulang & dibaca **`23 Des 2026`** status **`Sukses`** (`85` halaman ditemukan).
- **24 Des 2026 (Claude)**: `.wrangler/` (sisa pengembangan) dikeluarkan dari repo dan `.assetsignore` agar tidak ikut terbit. Pembagian peran baru: Claude orkestrator (`Panduan-AI/ALUR-KOLABORASI.md`).
- **Optimasi SEO Halaman Kitab (23 Des 2026, `t.css?v=105`)**:
  - Pre-render hero & info kitab ke HTML statis pada seluruh 75 halaman kitab (mengatasi *thin HTML* akibat konten tersembunyi di `data-*`).
  - Tambah seksi statis **Pilihan Edisi & Jilid** (`.k-edisi`) untuk 16 keluarga kitab multi-edisi/jilid (Fathul Mu‘in Jilid 1–2 + Arab, Minhajut Thalibin Jilid 1–4 + Arab, Fathul Qarib Terjemah + Tahqiq + Matan Taqrib, dll.) + tautan Pohon Pengetahuan.
  - Tambah seksi statis **Daftar Isi Kitab** (`.k-toc-seo`) dari `#toc` seluruh 75 flipbook dengan tautan langsung `/baca/<slug>#hal-NN` (14 bab tampil + `<details>` sisanya agar ringkas namun 100% terindeks Google).
  - Optimasi `<title>` (tajam kata kunci di awal), `<meta description>` (≤158 karakter), `og:site_name` (*Pustaka Digital Nurul Hikmah*), `JSON-LD` `@graph` (`Book` + `numberOfPages` + `translator` + `alternateName` variasi ejaan populer + `BreadcrumbList`), dan `sitemap.xml` (`lastmod 2026-12-23`).
- **Integrasi DOKU Checkout & Akses Terjemah (22 Des 2026)**:
  - `src/doku.js` + `src/index.js`: endpoint `POST /api/bayar/buat`, `GET /api/bayar/status`, `GET /api/bayar/riwayat`, `GET /api/harga`, webhook `POST /api/doku/webhook` (verifikasi HMAC-SHA256), serta admin `GET /api/admin/transaksi`, `POST /api/admin/harga`, `POST /api/admin/kitab`. Tabel D1 baru: `beli_kitab`, `harga_kitab`, `pesanan`.
  - `assets/pro.js?v=3`, `assets/flip.css?v=76`, `assets/akun.js?v=6`, `assets/a.js?v=52`: saklar `PRO_AKTIF = true`, pratinjau gratis 12–30 halaman awal terjemah, ajakan sopan 2 pilihan (Buka Kitab Ini Rp10.000 / Buka Semua Kitab Rp100.000), redirect login Google otomatis kembali ke checkout.
  - `p/pro.html`, `p/admin.html`, `index.html`: halaman Akses Penuh terhubung langsung ke DOKU Checkout (tanpa transfer manual WA), panel Admin transaksi & harga khusus, seksi `#donasi` diganti `#akses` yang sopan.
  - Pengarsipan Donasi: `p/donasi.html` → `alat/arsip-donasi.html`, `_redirects` 301 `/p/donasi` → `/p/pro`, menu & footer 162 HTML diganti `Akses Penuh` (`/p/pro`), `sitemap.xml` diperbarui.
- **Optimasi SEO & Pengindeksan Google (22 Des 2026)**:
  - `_redirects`: tambah redirect 301 `https://www.pustakadigital.com/*` → `https://pustakadigital.com/:splat` untuk mencegah duplikasi `www` vs apex.
  - `robots.txt`: tambah `Disallow: /api/` dan `Disallow: /tanya/data/`.
  - `search.html`: tambah `<meta name="robots" content="noindex,follow">` agar halaman pencarian/label tipis tidak menguras crawl budget.
  - `index.html`: perluas `<title>` & `og:title` (*Pustaka Digital Nurul Hikmah – Perpustakaan Kitab Islam & Terjemah Online*) dan `alternateName` di JSON-LD `WebSite`.
  - Tambah JSON-LD terstruktur (`Book`, `CollectionPage`, `WebApplication`, `AboutPage`, `BreadcrumbList`) pada `2026/12/al-quran.html`, `p/daftar-kitab.html`, `p/peta-ilmu.html`, `p/tanya.html`, `p/tentang.html`, dan `p/penulis.html`.
  - `p/daftar-kitab.html`: lengkapi 20 tautan statis kitab yang sebelumnya belum masuk blok `<!--kitab-statis-->` sehingga seluruh 75 kitab tertaut statis.
  - `sitemap.xml`: rapikan 1 URL per baris dengan `<lastmod>` akurat dari riwayat git (84 URL).
  - Google Search Console (`sc-domain:pustakadigital.com`): 5 entri sitemap lama 2016 yang error telah dihapus.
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
1. **Tanya Kitab** (tugas 1 estafet pusat): pertanyaan umum harus menampilkan semua butir. Uji 24 Des "apa yang membatalkan wudhu" hanya memunculkan sebab pertama dari empat. Bersihkan juga kode mentah `⟪M: … ¶ …⟫` dan `()` di kutipan.
2. Kunci terjemah: siap untuk semua kitab termasuk seri Ihya, sakelar masih mati. Hari peluncuran ikuti `docs/KUNCI-TERJEMAH.md` bagian "Langkah hari peluncuran Pro".
3. Tambah Mawa'izh al-Badi'ah ke indeks Tanya Kitab.

## Keputusan pengguna (khusus proyek ini)
- Seluruh 6 poin saran modernisasi UI/UX Pustaka Digital disetujui untuk dirapikan sekaligus (22 Des 2026).

## Masalah / yang ragu
- Tidak ada.
