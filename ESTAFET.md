# ESTAFET — Pustaka Digital Nurul Hikmah (`pustakadigital.com`)

> Dibaca PERTAMA oleh agen mana pun (Claude / Antigravity). Diperbarui SEBELUM berhenti.

## Terakhir dikerjakan
- Tanggal & agen: 2026-12-22, Antigravity (Orkestrator Carbon + 2 Subagen Neon)
- Tahap: Modernisasi menyeluruh tampilan UI/UX Beranda, Halaman Koleksi, dan Halaman Detail Kitab (`revisi 101`)
- Posisi terakhir: Uji visual Desktop (`1440×900`) & Mobile (`390×844`) lulus 100% (0 console error, 0 overflow); siap/sudah commit & push ke `main`

## Sudah selesai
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
