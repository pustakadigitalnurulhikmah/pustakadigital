# Laporan Penumbuhan Pohon Pengetahuan Tanya Kitab

## 2026-12-22 — Koleksi Pohon (Pohon Utama + Pohon per Kitab), Bagan Visual *Tashjir*, & Integrasi D1/Worker Tanya Kitab

- **Arsitektur Satu Sumber → Koleksi Pohon (`alat/peta/periksa.py`, `alat/peta/hal.py`, `tanya/peta/ringkas.json`)**:
  - Dari satu sumber kebenaran `tanya/peta/*.json`, `hal.py` menurunkan proyeksi utuh untuk **Pohon Utama Fikih Syafi'i** (`1.299 masalah · 8.748 butir · 42 tarjih`) sekaligus **4 Pohon Kitab**: *Matan Taqrib* (`676 masalah · 1.084 butir · 18 bab asli`), *Fathul Qarib* (`772 masalah · 2.364 butir · 17 bab asli`), *Minhaj ath-Thalibin* (`1.111 masalah · 4.425 butir · 71 bab asli`), dan *Fathul Mu'in* (`798 masalah · 1.938 butir · 61 bab asli`) tanpa duplikasi data sumber.
- **Antarmuka Koleksi Pohon & Bagan Pohon Visual (`p/peta-ilmu.html`)**:
  - Deretan kartu koleksi di atas `/p/peta-ilmu` untuk berpindah antara Pohon Utama (`/p/peta-ilmu`) dan Pohon tiap kitab (`?kitab=mt|fq|mn|fm`).
  - Pada Pohon Kitab tersedia dua susunan: **Kerangka Masalah** (4 Rubu' + tautan 1-klik *"Bandingkan masalah ini di Pohon Utama"*) dan **Urutan Bab Kitab** (mengikuti Bab/Fasal dan halaman asli kitab per jilid).
  - Menambahkan mode **Bagan Pohon Visual (*Tashjir* SVG)** (`?tampil=bagan`) interaktif dengan *pan/zoom*, layar penuh, tombol mekar/lipat cabang `+N`/`−`, dan laci samping rincian butir + tarjih + tautan flipbook.
- **Integrasi Situs (`p/daftar-kitab.html`, `index.html`, `assets/a.js` v50, `assets/t.css` v100, `sw.js` pd-5)**:
  - Menambahkan rak **Koleksi Pohon Pengetahuan** di halaman Koleksi (`/p/daftar-kitab`), tautan di Beranda & kolom cari cepat, serta tombol otomatis **"Lihat Pohon Kitab"** di bawah *"Mulai Baca"* pada seluruh halaman edisi kitab yang sudah dipetakan.
- **Pemuat D1 & Modul Worker Tanya Kitab (`alat/peta/bangun.py`, `src/tanya-peta.js`, `src/tanya.js`, `p/tanya.html`)**:
  - `alat/peta/bangun.py`: menghasilkan SQL 6 tabel D1 (`1.311` baris `peta_simpul`, `8.748` `peta_butir`, `10.759` `peta_rujuk` berindeks `unit` O(1), `1.034` `peta_tali`, `42` `peta_ganti`), lulus penuh `--uji-sqlite`.
  - `src/tanya-peta.js`: endpoint `/api/tanya/peta` (`?vektor=0..6` & `?gabung=1` + pencicilan lewat `otomatis()`), pemilihan simpul gabungan suara paragraf + vektor 1-bit + padanan, dan penyusunan jawaban AI berpagar nomor butir pohon + pemeriksa kedua dengan cache terpisah (`c5`, `r9`) di balik saklar aman `&peta=1` / `env.PETA === '1'`.
  - **Uji integrasi Node + SQLite (10 pertanyaan fikih nyata)**: **10 / 10 tepat** memilih simpul utama, catatan tarjih, dan kutipan halaman lintas 4 kitab.
  - **Uji browser lokal (PC `1280×850` & HP `390×780`)**: seluruh kartu koleksi, susunan bab asli *Fathul Mu'in*, lompatan perbandingan Pohon Utama, Bagan Pohon SVG (`0` tumpang tindih label Arab, `0` overflow HP), rak Koleksi, dan tombol halaman kitab lulus `0` galat JS.

---

## 2026-12-22 — Penyempurnaan Pohon, Indeks Ringan `ringkas.json`, & Tampilan `/p/peta-ilmu`

- **Kelengkapan simpul (`100%`)**: melengkapi **35 simpul** baru dari `fm` Jilid 2 yang sebelumnya belum memiliki istilah Arab (`ar`, tanpa harakat) dan kata kunci pertanyaan awam (`padanan`, 3–4 ungkapan sehari-hari per simpul) pada inti `hudud`, `itq`, `jihad`, `jinayah`, `muamalah`, `nikah`, dan `qadha`. Kini seluruh **1.299 / 1.299 simpul** memiliki `judul`, `ar`, dan `padanan` lengkap.
- **Tashih butir `ragu` (`0 ragu`)**: memverifikasi satu-satunya butir bertanda `ragu` (`nikah.khiyar-aib.istri` butir #4) terhadap teks Arab `fq 00670.2` (*«فَلَا يَثْبُتُ بِهِ الْخِيَارُ فِيْ فَسْخِ النِّكَاحِ وَلَوْ دَامَ، خِلَافًا لِلْمُتَوَلِّيْ»*), merapikan redaksinya, dan menghapus tanda `ragu` sehingga seluruh **8.748 butir** kini `0 ragu`.
- **Tambahan `tali` lintas inti (+13 tali; total 1.034 tali, 134 lintas inti)**: menyambungkan jembatan masalah terkait antar-inti (`nikah.wali.muhakkam` ↔ `qadha.qadhi.tahkim`, `nikah.walimah.adab-makan` ↔ `shiyam.sunah.memutus-puasa`, `qadha.bayyinah.ahli-waris` → `faraidh.ahli-waris`, `qadha.bayyinah.zhafar` → `muamalah.ghashb`, `muamalah.salam.qardh.manfaat` → `muamalah.riba`, `jinayah.diat.janin.aborsi` → `faraidh.ahli-waris.kandungan`, `nikah.mahram` → `thaharah.wudhu.batal.sentuh`, `thaharah.hadas-larangan.haid` ↔ `shiyam.batal.haid-gila-murtad`, dkk.).
- **Normalisasi transliterasi**: membersihkan **139 bidang teks** (`t`/`judul`/`padanan`) yang masih memuat diakritik Latin (`ṣ/ḍ/ṭ/ẓ/ḥ/ā/ī/ū`) menjadi transliterasi baku tanpa diakritik (`sh/dh/th/zh/h/a/i/u`, `al-ashah`, `mudhtar`) tanpa menyentuh kutipan bukti `b`.
- **Muat tunda & penyempurnaan `/p/peta-ilmu` (`alat/peta/hal.py`, `tanya/peta/ringkas.json`, `p/peta-ilmu.html`)**:
  - `hal.py` kini juga membangun `tanya/peta/ringkas.json` (267 KB) berisi statistik per inti dan indeks pencarian ringan seluruh 1.299 simpul.
  - Beban unduhan awal `/p/peta-ilmu` turun **±94%** (dari **5,14 MB** / 21 berkas JSON sekaligus menjadi **~302 KB**: `kerangka.json` + `ringkas.json` + `ganti.json`), sedangkan berkas `<inti>.json` dan `hal.json` hanya diunduh saat bab dibuka (tanpa duplikasi fetch, mendukung lompatan langsung `#hash` maupun `hashchange`).
  - Tautan rujukan kitab berjilid kini menampilkan nomor jilid secara otomatis (*Minhaj ath-Thalibin Jilid 1–4 hlm. N →*, *Fathul Mu'in Jilid 1–2 hlm. N →*).
  - Menambahkan lencana `TARJIH` dan kotak penjelasan tarjih dari `tanya/peta/ganti.json` (42 entri) beserta rincian lipat perbandingan pendapat sebelumnya dan rujukan halamannya, serta memperbarui meta description halaman.
- **Kebersihan repo & uji browser lokal**: menambahkan `_kerja/` ke `.gitignore`; validasi `python alat/peta/periksa.py` → **`1299 simpul, 8748 butir, 10759 rujukan, 0 galat, 0 peringatan`**; diuji di browser lokal (`1280×800` & HP `390×780`) dengan `0` galat JS dan `0` elemen meluber.

---

## 2026-12-21 — Tinjauan 11 `ganti_usul` Fathul Mu'in (`fm` J1–J2)

- **Diperiksa**: 11 usulan `ganti_usul` (6 dari Jilid 1, 5 dari Jilid 2) dicocokkan terhadap butir `mt`/`fq`/`mn`/`fm` di pohon dan teks Arab *Fathul Mu'in*.
- **Dimasukkan ke `tanya/peta/ganti.json` (3 entri; total menjadi 42 entri)**:
  1. `muamalah.hibah.barang` (`fm:2:00230`): hibah piutang kepada selain debitur sah bila kadarnya diketahui (nash asy-Syafi'i; tegas menyelisihi `mn:00462.2` yang menyatakannya batal *al-ashah*).
  2. `muamalah.wakaf.penerima` (`fm:2:00252`): qabul tidak disyaratkan pada wakaf bahkan dari penerima tertentu, cukup tidak menolak (mayoritas ulama, *ar-Raudhah*, *Syarh al-Wasith*; berbeda dari `mn:00454.3`).
  3. `nikah.talak.kinayah` (`fm:2:00533`): niat kinayah talak cukup menyertai awal lafaz (*muqtarinah bi awwaliha*; pegangan banyak ulama, al-Isnawi, Syaikh Zakariya; berbeda dari `mn:00631` yang mensyaratkan seluruh lafaz).
- **Tidak dimasukkan ke `ganti.json` (8 usulan)**:
  - **6 dari Jilid 1** (`shalat.jamaah`, `shiyam.qadha-fidyah.menunda-qadha`, `shiyam.sunah.ihtiraz`, `hajj`, `hajj.wajib.miqat.sejajar-lewat`, `shayd.udhhiyah.cacat`): sudah sejalan dengan `mn` di pohon atau tidak ada butir lama yang dibalik; masing-masing sudah tercatat rapi di butir `fm`.
  - **2 dari Jilid 2**: `nikah.talak.tafwidh` (`fm:2:00546`) hanya memperjelas cabang rincian *mata syi'ti* (searah `mn:00633`); `nikah.nafkah.fasakh` (`fm:2:00627`) adalah *al-mukhtar* muta'akhkhirin di luar mazhab ar-Rafi'i/an-Nawawi (tetap disimpan sebagai `khilaf`).
- **Validasi**: `python alat/peta/periksa.py` → **`1299 simpul, 8748 butir, 10759 rujukan, 0 galat, 0 peringatan`**.
- **Status berikutnya**: seluruh 4 kitab fikih utama (`mt`, `fq`, `mn` J1–J4, `fm` J1–J2) + tinjauan `ganti.json` selesai. Siap **push ke GitHub** setelah izin pengguna (disarankan lewat Claude bila GCM macet), lalu merapikan `padanan`/`tali` lintas inti atau mulai kitab non-fikih (`kifayatul-awam`).

---

## 2026-12-21 — Fathul Mu'in (`fm`), Jilid 2 (926 / 926 paragraf hukum + 984 catatan kaki) — **SELURUH `fm` J1–J2 SELESAI**

- **Kitab**: *Fathul Mu'in* — Syaikh Zainuddin al-Malibari (kode `fm`, `fathul-muin-jilid-2`, peran `syarah`, derajat `1,2`). Semua rujukan Jilid 2 memakai awalan **`2:`** (`2:00001`–`2:00926`) agar tidak bentrok dengan Jilid 1.
- **Catatan kaki**: diekstrak dari `Kitab/fath-al-muin/hasil/Terjemah_Fathul_Muin_Jilid2.docx` (**984 / 984 catatan kaki**, 0 tak terpetakan — dicocokkan terhadap teks Arab maupun terjemah), dipetakan ke paragraf hukum sebagai `[CK-n]` untuk memperjelas `t`. Bukti `b` tetap disalin persis (4–40 kata bersambung) dari terjemah utama `tanya/data/fathul-muin-jilid-2/`.
- **Eksekusi 8 batch paralel (`b1`–`b8`)** (`b1`–`b4` gelombang 1, `b5`–`b8` gelombang 2):
  - `b1_muamalah_a` (`2:00001`–`2:00117`, 117 par, 156 CK): 112 `tambah`, 3 `simpul_baru`
  - `b2_muamalah_b` (`2:00118`–`2:00237`, 120 par, 140 CK): 123 `tambah`, 2 `simpul_baru`, 1 `ganti_usul`
  - `b3_wakaf_iqrar_wasiat_faraidh` (`2:00238`–`2:00357`, 120 par, 129 CK): 125 `tambah`, 2 `simpul_baru`, 1 `ganti_usul`
  - `b4_nikah_a` (`2:00358`–`2:00494`, 137 par, 122 CK): 131 `tambah`, 5 `simpul_baru`
  - `b5_nikah_b` (`2:00495`–`2:00647`, 153 par, 154 CK): 153 `tambah`, 0 `simpul_baru`, 3 `ganti_usul`
  - `b6_jinayah_hudud_jihad` (`2:00648`–`2:00768`, 121 par, 131 CK): 112 `tambah`, 6 `simpul_baru`
  - `b7_qadha_dakwaan` (`2:00769`–`2:00853`, 85 par, 80 CK): 47 `tambah`, 11 `simpul_baru`
  - `b8_syahadah_itq` (`2:00854`–`2:00926`, 73 par, 72 CK): 62 `tambah`, 6 `simpul_baru`
- **Pertumbuhan**: **+35 simpul baru**, **+865 `tambahan_butir`**, **1.038 rujukan `fm` J2**, total pohon **`1299 simpul, 8748 butir, 10759 rujukan`**, **0 galat, 0 peringatan**, `1299 id dikunci`, `hal.json` diperbarui (`{'mt': 189, 'fq': 1354, 'mn': 1147, 'fm': 1849}`).
- **Cakupan**: **926 / 926 paragraf hukum (100%)**, 0 dilewati, 0 `ragu`.
- **Perbaikan audit**: 2 ID simpul baru disesuaikan dengan cabang pokok `kerangka.json` (`nikah.adab-jima` → `nikah.qasm.adab-jima`, `itq.penutup` → `itq.hukum.penutup`).
- **Usulan `ganti.json` (5 usulan ditahan terpisah untuk ditinjau vs `mn` derajat 1,5)**: `muamalah.hibah.barang` (`2:00230`), `muamalah.wakaf.penerima` (`2:00252`), `nikah.talak.kinayah` (`2:00533`), `nikah.talak.tafwidh` (`2:00546`), `nikah.nafkah.fasakh` (`2:00627`).
- **Sampel tashih 20 butir acak vs teks Arab (`seed=20261221`)**: **20 / 20 tepat** dan akurat.
- **Status berikutnya**: seluruh **`mt`, `fq`, `mn` J1–J4, dan `fm` J1–J2** selesai 100%; siap ditinjau usulan `ganti_usul` (6 dari J1 + 5 dari J2) dan **push ke GitHub** setelah izin pengguna.

---

## 2026-12-21 — Fathul Mu'in (`fm`), Jilid 1 (889 / 889 paragraf hukum + 1.260 catatan kaki)

- **Kitab**: *Fathul Mu'in* — Syaikh Zainuddin al-Malibari (kode `fm`, `fathul-muin-jilid-1..2`, peran `syarah`, derajat `1,2`). Didaftarkan di `alat/peta/periksa.py`. ID Jilid 1 memakai awalan **`1:`** (`1:00036`–`1:00924`) karena 923 ID bentrok dengan Jilid 2.
- **Catatan kaki**: diekstrak dari `Kitab/fath-al-muin/hasil/Terjemah_Fathul_Muin_Jilid1.docx` (1.408 catatan kaki total; **1.260** dipetakan ke paragraf hukum sebagai `[CK-n]` dan dipakai memperjelas `t`). Bukti `b` tetap disalin persis dari terjemah utama `tanya/data/fathul-muin-jilid-1/`.
- **Eksekusi 8 batch paralel (`b1`–`b8`)** (`b1`–`b4` gelombang 1, `b5`–`b8` gelombang 2; biografi & mukadimah `1:00001`–`1:00035` dikecualikan):
  - `b1_shalat_syarat_a` (`1:00036`–`1:00145`, 110 par, 139 CK): 98 `tambah`, 5 `simpul_baru`
  - `b2_shalat_syarat_b` (`1:00146`–`1:00241`, 96 par, 141 CK): 93 `tambah`, 6 `simpul_baru`
  - `b3_shalat_tatacara` (`1:00242`–`1:00382`, 141 par, 177 CK): 139 `tambah`, 1 `simpul_baru`
  - `b4_shalat_abadh_batal_azan` (`1:00383`–`1:00460`, 78 par, 88 CK): 91 `tambah`, 4 `simpul_baru`
  - `b5_shalat_sunah_jamaah` (`1:00461`–`1:00576`, 116 par, 125 CK): 109 `tambah`, 5 `simpul_baru`, 1 `ganti_usul`
  - `b6_shalat_jumat_jenazah` (`1:00577`–`1:00697`, 121 par, 171 CK): 120 `tambah`, 5 `simpul_baru`
  - `b7_zakat` (`1:00698`–`1:00775`, 78 par, 118 CK): 87 `tambah`, 3 `simpul_baru`
  - `b8_puasa_haji` (`1:00776`–`1:00924`, 149 par, 283 CK): 118 `tambah`, 16 `simpul_baru`, 5 `ganti_usul`
- **Pertumbuhan**: **+45 simpul baru**, **+855 `tambahan_butir`**, total pohon **`1264 simpul, 7763 butir, 9721 rujukan`**, **0 galat, 0 peringatan**, `1264 id dikunci`, `hal.json` diperbarui (`{'mt': 189, 'fq': 1354, 'mn': 1147, 'fm': 1849}`).
- **Cakupan**: **889 / 889 paragraf hukum (100%)**, 0 dilewati, 0 `ragu`.
- **Perbaikan audit**: 1 bukti `b7_zakat.json tambah[18]` (`1:00711`) dipotong dari 41 menjadi 35 kata agar masuk batas 4–40 kata.
- **Usulan `ganti.json` (6 usulan ditahan untuk ditinjau vs `mn` derajat 1,5)**: `shalat.jamaah`, `shiyam.qadha-fidyah.menunda-qadha`, `shiyam.sunah.ihtiraz`, `hajj`, `hajj.wajib.miqat.sejajar-lewat`, `shayd.udhhiyah.cacat` (belum ditulis ke `ganti.json` karena sebagian sudah memuat pendapat `ashah`/`azhar` dari `mn`).
- **Sampel tashih 20 butir acak vs teks Arab (`seed=20261227`)**: **20 / 20 tepat** dan akurat (termasuk konversi ukuran, istilah gharib dari `[CK-n]`, serta atribusi ulama seperti `ath-Thunbudawi`).
- **Status berikutnya**: lanjut **Fathul Mu'in Jilid 2** (`2:00001`–`2:00926`, **984 catatan kaki** dari `Terjemah_Fathul_Muin_Jilid2.docx`) di obrolan baru.

---

## 2026-12-21 — Audit & Penyelarasan `mn` Jilid 4 terhadap `Maksudnya` (`⟪M:`) & Catatan Kaki (`⟦...⟧`) — **SELURUH AUDIT J1–J4 SELESAI**

- **Cakupan**: **676 butir** *Minhaj ath-Thalibin* (`mn`) Jilid 4 di 9 inti (`jinayah`, `hudud`, `jihad`, `shayd`, `musabaqah`, `aiman`, `nadzar`, `qadha`, `itq`) mencakup **318 / 318 paragraf** dalam 6 batch paralel (`b1`–`b6`).
- **Sumber acuan**: `Kitab/minhaj/terjemah-jilid-4/minhaj.terjemah.txt` (memuat 318 blok `⟪M:` dan 147 catatan kaki `⟦...⟧`).
- **Hasil penyelarasan**: **165 `ubah`**, **43 `tambah`**, **0 `ganti_usul`** (`Validation errors: 0`):
  - `b1_jinayah` (170 diperiksa): 26 `ubah`, 3 `tambah`
  - `b2_hudud_a` (104 diperiksa): 18 `ubah`, 20 `tambah`
  - `b3_hudud_b` (99 diperiksa): 24 `ubah`, 5 `tambah`
  - `b4_jihad_shayd_musabaqah` (149 diperiksa): 33 `ubah`, 5 `tambah`
  - `b5_qadha` (77 diperiksa): 34 `ubah`, 5 `tambah`
  - `b6_aiman_nadzar_itq` (77 diperiksa): 30 `ubah`, 5 `tambah`
- **Catatan validasi**: 22 entri `tambah` yang mengirim `"q": ""` dinormalisasi menjadi tanpa field `q` pada `terapkan.py` sebelum verifikasi ulang (`0 galat`).
- **Contoh perbaikan penting**:
  - `jinayah.qasamah.pembuktian#4` (`00776.2`): koreksi fatal makna saksi ganda pada qasamah (putusan hanya dari dua saksi **pertama** bila wali membenarkan keduanya).
  - `jinayah.qishash.pemaafan#3` (`00750.3`): koreksi subjek terbalik ("Jika pelaku memotong anggota tubuh korban lalu korban memaafkan").
  - `itq.hukum.sirayah#6` (`00970`): koreksi fatal makna (`musir` → `mu'sir` / tidak mampu sesuai `والميت معسر`).
  - `aiman.lafaz.dua-perkara#2` (`00881.1`): koreksi pencampuran kasus (sumpah memakan kurma tertentu yang tercampur).
  - `qadha.adab.surat-qadhi#5` (`00916.2`): menghapus duplikasi isi `00917` dan label `q: "shahih"` yang bukan milik `00916.2`.
  - Perbaikan label `q`/`j` menyesatkan pada `jinayah.diat.mudhihah-gigi#7`, `hudud.zina.budak#2`, `hudud.riddah.istitabah#3`, `hudud.bughat.kesaksian-peradilan#2`, `hudud.bughat.tanggungan#0`, `hudud.riddah.harta#4`, dan `hudud.zina.pelaksanaan#4`.
  - Konversi ukuran modern dari `MAKSUDNYA`: 1.000 dinar (`±4,25 kg emas`), ½ dinar (`±2,125 g`), ¼ dinar (`±1,06 g`), 1 dinar (`±4,25 g`), 20 dinar (`±85 g`), jarak qashar/dua marhalah (`±89 km`), dan 1 mud (`±0,7 l` / `±0,6 kg`).
  - Qayid & wewenang imam/hakim, pengecualian serta padanan istilah gharib (`hadar`, `muhshan`, `mukafa'ah`, `hayat mustaqirrah`, `zindiq`, `hirz`, `mukhtalis`/`muntahib`, `salab`, `lihzimah`, `jallalah`, `muhallil`, `tahkim`, `istifadhah`, `nukul`, `tahammul`, `lajaj`, `ta'jiz`, dkk.).
  - 43 butir `tambah` penting: rincian bughat/Khawarij (7), riddah (2), sariqah/hirz/nisab/cara potong (9), khamar (5), shayd/buruan/daftar burung & serangga (4), munadhalah (1), qadha/sumpah/qiyafah/tobat saksi (5), aiman/nadzar/itq (5), dan jinayah/diat (3).
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1219 simpul, 6810 butir, 8768 rujukan, 0 galat, 0 peringatan`**, `1219 id dikunci`, `hal.json` diperbarui (`{'mt': 189, 'fq': 1354, 'mn': 1147}`).
- **Status berikutnya**: seluruh audit & penyelarasan `mn` Jilid 1–4 selesai; siap **push ke GitHub** setelah izin pengguna.

---

## 2026-12-21 — Audit & Penyelarasan `mn` Jilid 3 terhadap `Maksudnya` (`⟪M:`) & Catatan Kaki (`⟦...⟧`)

- **Cakupan**: **610 butir** *Minhaj ath-Thalibin* (`mn`) Jilid 3 di inti `nikah` mencakup **190 / 190 paragraf** dalam 4 batch paralel (`b1`–`b4`).
- **Sumber acuan**: `Kitab/minhaj/terjemah-jilid-3/minhaj.terjemah.txt` (memuat 190 blok `⟪M:` dan 81 catatan kaki `⟦...⟧`).
- **Hasil penyelarasan**: **57 `ubah`**, **16 `tambah`**, **0 `ganti_usul`** (`Validation errors: 0`):
  - `b1_nikah_a` (155 diperiksa): 12 `ubah`, 0 `tambah` (selesai langsung setelah subagen kena kuota 429)
  - `b2_nikah_b` (154 diperiksa): 11 `ubah`, 7 `tambah`
  - `b3_nikah_c` (152 diperiksa): 10 `ubah`, 2 `tambah`
  - `b4_nikah_d` (149 diperiksa): 24 `ubah`, 7 `tambah`
- **Contoh perbaikan penting**:
  - `nikah.khulu.wakil#0` (`00621.2`): koreksi makna terbalik (`melebihkan atas izin istri` → `melebihi batas yang diizinkan istri`).
  - `nikah.nazhar.ajnabiyah#2` (`00548`): meluruskan makna *fahl* sesuai `CATATAN_KAKI[1]` (utuh, tidak dikebiri dan tidak terpotong zakarnya).
  - `nikah.talak.sharih#5` (`00630.1`): menghilangkan ambiguitas `"kecuali orang mabuk"` menjadi `"kecuali orang mabuk (talaknya tetap berlaku)"`.
  - `nikah.zhihar.aud` (#5, #7, `00668.2`) & `nikah.lian.cara#9` (`00680.2`): menghapus label `q` (`qil`/`qadim`) yang menyesatkan pada hukum pokok/tafsil.
  - `nikah.mahar.mutah#2` (`00610`), `nikah.zhihar.kafarat.puasa-makan#2` (`00674.3`), `nikah.nafkah.istri#9` (`00712`), & `nikah.wali.adhal-ghaib#1` (`00563.1`): menambahkan konversi modern dari `MAKSUDNYA` (30 dirham ≈ ±89 g perak; 1 mud ≈ ±0,7 l / ±0,6 kg; 1,5 mud ≈ ±1,05 l; 2 mud ≈ ±1,4 l; dua marhalah ≈ ±89 km).
  - Melengkapi qayid & catatan kaki penting: *tashrih*/*ta'ridh*, *hasyiyah an-nasab*, *sultan*, *pemilik air susu*, *syubhat*, *khuntsa*, *iwadh*, izin mutlak tuan budak khulu‘, ayah berkhulu‘ dengan harta anak, *quru'*, *lahzhah*, *mut'ah*, *tahaluf*, *fulus*, *wathi' syubhat*, *rabibah*, dan rincian *nafkah*/*hadhanah*.
  - Penambahan `tambah` penting (16 butir): hukum pokok lafaz khulu‘/fasakh/mufadah (`00623.1`), larangan rujuk & riddah dalam khulu‘ (`00623.3`), khulu‘ ajnabi/ayah (`00626`), tafwidh bersyarat waktu (`00633`), jawaban `"Ya"` pada talak (`00654.2`), isyarat jari talak (`00654.1`), lafaz ila‘ (`00661.2`–`00661.3`), syarat budak kafarat zhihar (`00672`), talak mubham lalu wafat (`00696.1`), pengganti biji-bijian nafkah (`00712`), nafkah idah (`00717.3`), dan fasakh bila harta suami jauh (`00720`).
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1219 simpul, 6767 butir, 8725 rujukan, 0 galat, 0 peringatan`**, `1219 id dikunci`, `hal.json` diperbarui.
- **Status berikutnya**: lanjut audit & penyelarasan **Jilid 4** (`Kitab/minhaj/terjemah-jilid-4/minhaj.terjemah.txt`).

---

## 2026-12-21 — Audit & Penyelarasan `mn` Jilid 2 terhadap `Maksudnya` (`⟪M:`) & Catatan Kaki (`⟦...⟧`)

- **Cakupan**: **1.253 butir** *Minhaj ath-Thalibin* (`mn`) Jilid 2 di 5 inti (`muamalah`, `faraidh`, `wasiat`, `jihad`, `zakat`) covering **343 / 343 paragraf** dalam 6 batch paralel (`b1`–`b6`).
- **Sumber acuan**: `Kitab/minhaj/terjemah-jilid-2/minhaj.terjemah.txt` (memuat 343 blok `⟪M:` dan 141 catatan kaki `⟦...⟧`).
- **Hasil penyelarasan**: **91 `ubah`**, **35 `tambah`**, **0 `ganti_usul`** (`Validation errors: 0`):
  - `b1_muamalah_a` (202 diperiksa): 17 `ubah`, 4 `tambah` (selesai langsung setelah subagen kena kuota 429)
  - `b2_muamalah_b` (200 diperiksa): 12 `ubah`, 13 `tambah`
  - `b3_muamalah_c` (211 diperiksa): 9 `ubah`, 3 `tambah` (selesai langsung setelah subagen kena kuota 429)
  - `b4_muamalah_d` (199 diperiksa): 21 `ubah`, 2 `tambah`
  - `b5_muamalah_e` (183 diperiksa): 11 `ubah`, 11 `tambah`
  - `b6_faraidh_wasiat_jihad_zakat` (258 diperiksa): 21 `ubah`, 2 `tambah`
- **Contoh perbaikan penting**:
  - `muamalah.bai.qabdh#1` (`00308.4`): koreksi makna terbalik (penjual menjadi pihak yang meminjamkan tempat, bukan peminjam).
  - `muamalah.ijarah.kewajiban#4` (`00441.2`): `yubdalu` diselaraskan menjadi `hukum` (bekal makanan perjalanan boleh diganti/diisi ulang), bukan wajib ganti rugi.
  - `muamalah.bai.ijab-kabul#4` (`00283`): salah tulis `"Juallah kepadamu"` → `"Juallah kepadaku"`.
  - `muamalah.salam.syarat-barang` (#13, #15, #17–#20), `muamalah.salam.syarat-akad#35`, `muamalah.rahn.barang-utang` (#11, #14), dan `muamalah.buah.tanaman#3`: perbaikan jenis `haram` → `batal` (tidak sah).
  - `muamalah.wakalah.jual-beli#7` (`haram` → `hukum`), `muamalah.iqrar.istitsna#4` (`dhaif` → `mutamad`), `muamalah.bai.murabahah#1` (hapus `q=qil` campuran), `muamalah.rahn.tambahan-jinayah#6` (pisahkan hukum muktamad ke butir `tambah`).
  - Penambahan `tambah` penting: *'asbul fahl* (`00292.1`), *mud 'ajwah* (`00290.4`), *istibdal* & larangan jual piutang (`00308.3`), kehati-hatian & larangan safar/nafkah pekerja *qiradh* (`00426.2`–`00426.3`), kain ke penatu/penjahit tanpa upah (`00443.3`), *ariyah* (`00405.2`–`00408.2`), *ghashab* (`00414.1`–`00415.2`), *wasiat* (`00519.2`, `00523.1`), dkk.
  - Klarifikasi istilah & konversi ukuran dari `MAKSUDNYA`/`CATATAN_KAKI`: *sha'* (±2,75 l), *lima wasaq* (±650 kg), *jarak qashar/dua marhalah* (±89 km), *sawiq*, *aqith*, *tibr*, *ma'aliq*, *qafiz*, *irtifaq*, *muhaya'ah*, *musya'*, *sharih*, *umra*, *dam ihshar*, *dah yazdah*, *diqq*, *demam rib'*, *al-mu'addah*.
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1219 simpul, 6751 butir, 8709 rujukan, 0 galat, 0 peringatan`**, `1219 id dikunci`, `hal.json` diperbarui.
- **Status berikutnya**: lanjut audit & penyelarasan **Jilid 3** (`Kitab/minhaj/terjemah-jilid-3/minhaj.terjemah.txt`).

---

## 2026-12-21 — Audit & Penyelarasan `mn` Jilid 1 terhadap `Maksudnya` (`⟪M:`) & Catatan Kaki (`⟦...⟧`)

- **Cakupan**: **1.755 butir** *Minhaj ath-Thalibin* (`mn`) Jilid 1 di 7 inti (`thaharah`, `shalat`, `jenazah`, `zakat`, `shiyam`, `itikaf`, `hajj`) dalam 7 batch paralel — **mukaddimah (`00003`–`00005`) dikecualikan**.
- **Sumber acuan**: `Kitab/minhaj/terjemah-jilid-1/minhaj.terjemah.txt` (memuat 295 blok `⟪M:` dan 154 catatan kaki `⟦...⟧` yang sebelumnya belum ikut terpakai di `tanya/data/`).
- **Hasil penyelarasan**: **105 `ubah`**, **14 `tambah`**, **0 `ganti_usul`** (`Validation errors: 0`):
  - `b1_thaharah` (345 diperiksa): 29 `ubah`, 1 `tambah`
  - `b2_shalat_a` (339 diperiksa): 2 `ubah`, 10 `tambah`
  - `b3_shalat_b` (339 diperiksa): 20 `ubah`, 0 `tambah`
  - `b4_jenazah` (148 diperiksa): 4 `ubah`, 0 `tambah`
  - `b5_zakat` (204 diperiksa): 12 `ubah`, 3 `tambah`
  - `b6_shiyam_itikaf` (166 diperiksa): 24 `ubah`, 0 `tambah`
  - `b7_hajj` (214 diperiksa): 14 `ubah`, 0 `tambah`
- **Contoh perbaikan penting**:
  - `thaharah.air.qullah#2` (`00009.1`): ukuran modern (±204 l; ±270 l kehati-hatian; 1 rithl Baghdad ≈ 408 g).
  - `thaharah.wudhu.batal.keluar-dua-jalan.insidad` (`00012.1`): memperjelas *mi'dah* = **pusar**.
  - `shalat.rukun.tasyahud-akhir.doa#2` (`00076.2`): "boleh" → "wajib" mengucapkan terjemah bagi yang tidak mampu berbahasa Arab.
  - `shalat.syarat-sah.suci` (`00083`): koreksi an-Nawawi terhadap *al-Muharrar* (darah bisul/luka/bekam dimaafkan; cairan luka tak berbau hukumnya suci).
  - `shalat.sunah.azan-iqamah#5` (`00056`): diselaraskan menjadi sunah kifayah.
  - `zakat.tanaman.syarat#3` (`00192.2`) & `zakat.emas-perak.nisab#5` (`00194.1`): batasan waktu wajib vs waktu keluar, serta konversi gram emas/perak.
  - `hajj.larangan-ihram.wangi#4`: batasan definisi wewangian yang dilarang.
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1219 simpul, 6716 butir, 8674 rujukan, 0 galat, 0 peringatan`**, `1219 id dikunci`, `hal.json` diperbarui.
- **Status berikutnya**: lanjut audit & penyelarasan **Jilid 2** di obrolan baru (`Kitab/minhaj/terjemah-jilid-2/minhaj.terjemah.txt`, 343 `⟪M:` + 141 `⟦...⟧`).

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Tuntas Jilid 4 (*Rubu' Jinayat*) — **SELURUH KITAB SELESAI**

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: seluruh Jilid 4 (*Rubu' Jinayat*, `00731.1`–`00997`): **318 paragraf** dalam 10 batch (`b1`–`b10`):
  - `b1`: *Kitab Jinayah (Pelukaan)* (`00731.1`–`00750.4`, 32 par)
  - `b2`: *Kitab Diat* + *Kitab Gugatan Darah dan Qasamah* (`00752.1`–`00776.2`, 35 par)
  - `b3`: *Bughat*, *Riddah*, *Zina*, *Qadzaf*, *Sariqah* (`00778.1`–`00803`, 33 par)
  - `b4`: *Minuman Keras* + *Shiyal dan Tanggungan Penguasa* (`00805`–`00812.3`, 13 par)
  - `b5`: *Kitab Siyar (Jihad)* + *Kitab Jizyah* (`00814`–`00837`, 33 par)
  - `b6`: *Buruan dan Sembelihan*, *Kurban*, *Makanan*, *Lomba Pacuan dan Memanah* (`00839.1`–`00862.3`, 31 par)
  - `b7`: *Kitab Sumpah* + *Kitab Nazar* (`00864.1`–`00899`, 30 par)
  - `b8`: *Kitab Peradilan* (`00902`–`00927`, 33 par)
  - `b9`: *Kitab Kesaksian* + *Kitab Gugatan dan Bukti* (`00930`–`00967`, 42 par)
  - `b10`: *Memerdekakan Budak*, *Tadbir*, *Kitabah*, *Ummu Walad* (`00969.1`–`00997`, 36 par)
- **Cakupan Jilid 4**: **318 / 318 paragraf (100%)**, 0 `ragu`, 0 paragraf terlewat.
- **Catatan eksekusi & audit otomatis**: `b1`–`b5` selesai melalui subagen `flash` (dengan pemotongan 6 bukti panjang >40 kata pada `b1`). Setelah subagen `flash` terkena batas kuota (`429`), `b6`–`b10` diselesaikan langsung tanpa mengganti model subagen secara diam-diam. Perbaikan audit meliputi 3 kutipan di `b7` (2 panjang >40 kata, 1 tanda kutip) dan 1 salah ketik di `b10` (`kepadaku` → `kepadamu`). Seluruh 10 batch lulus `audit_j4.py` (**0 galat**): bukti `b` persis dari `MATAN` sebelum `⟪M:` (4–40 kata), tanpa diakritik di `t`, tanpa harakat di `ar`, seluruh cabang tingkat 1 valid di `kerangka.json`, seluruh `tali` berbentuk objek `{"j","ke"}`, dan seluruh label `q` valid.

### 1. Pertumbuhan Simpul dan Butir

| Inti | Simpul (lama → baru) | Butir (lama → baru) | Rujukan (lama → baru) |
|---|---|---|---|
| `jinayah` | 29 → 49 (**+20**) | 84 → 254 (+170) | 138 → 335 (+197) |
| `hudud` | 37 → 59 (**+22**) | 88 → 291 (+203) | 141 → 352 (+211) |
| `jihad` | 19 → 33 (**+14**) | 100 → 193 (+93) | 156 → 300 (+144) |
| `shayd` | 25 → 26 (**+1**) | 68 → 115 (+47) | 113 → 160 (+47) |
| `musabaqah` | 5 → 5 (+0) | 10 → 19 (+9) | 16 → 25 (+9) |
| `aiman` | 9 → 12 (**+3**) | 22 → 49 (+27) | 32 → 59 (+27) |
| `nadzar` | 7 → 9 (**+2**) | 16 → 28 (+12) | 24 → 36 (+12) |
| `qadha` | 26 → 28 (**+2**) | 94 → 171 (+77) | 168 → 245 (+77) |
| `itq` | 21 → 21 (+0) | 54 → 92 (+38) | 91 → 129 (+38) |
| **Total Jilid 4 (9 inti)** | **178 → 242 (+64)** | **536 → 1.212 (+676)** | **879 → 1.641 (+762)** |
| **Total pohon (21 inti)** | **1.155 → 1.219 (+64)** | **6.026 → 6.702 (+676)** | **`8.660` rujukan, 1.219 ID dikunci** |

- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1219 simpul, 6702 butir, 8660 rujukan, 0 galat, 0 peringatan`**.
- **Halaman (`hal.json`)**: `{'mt': 189, 'fq': 1354, 'mn': 1147}`.

### 2. Entri Baru `tanya/peta/ganti.json` (+16 entri; total 39 entri)

1. **`shayd.dzabh.tempat`** (`mn 00839.3`): lewat *Qultu*, hewan jatuh ke sumur tidak halal dengan melepas anjing (*al-ashah*).
2. **`shayd.udhhiyah.cacat`** (`mn 00848.3`): lewat *Qultu*, kudis ringan pun memudaratkan keabsahan hewan kurban (*ash-shahih al-manshush*).
3. **`shayd.udhhiyah.waktu`** (`mn 00849`): lewat *Qultu*, syarat masuk waktu kurban adalah terbit matahari lalu kadar dua rakaat dan dua khutbah; naiknya setinggi tombak adalah keutamaan.
4. **`shayd.makanan`** (`mn 00856`): lewat *Qultu*, daging jallalah yang berubah hukumnya makruh, bukan haram (*al-ashah*).
5. **`shayd.makanan.mudhtar`** (`mn 00857`): lewat *Qultu*, halal membunuh anak kecil dan perempuan kafir harbi untuk dimakan saat darurat (*al-ashah*).
6. **`shayd.makanan.mudhtar`** (`mn 00858.2`): lewat *Qultu*, boleh memotong sebagian tubuh sendiri untuk dimakan saat darurat bila tak ada bangkai dan bahaya lebih ringan (*al-ashah*).
7. **`aiman.lafaz`** (`mn 00866`): lewat *Qultu*, boleh mendahulukan kafarat selain puasa sebelum pelanggaran sumpah yang haram juga (*ashah*).
8. **`nadzar.macam.lajaj`** (`mn 00889`): lewat *Qultu*, nazar lajaj memberi pilihan antara kafarat sumpah atau melaksanakan yang diiltizamkan (*al-azhar*).
9. **`nadzar.hukum.puasa`** (`mn 00890`): lewat *Qultu*, perempuan haid/nifas pada nazar puasa setahun tertentu tidak wajib qadha (*al-azhar*).
10. **`nadzar.hukum.haji-dan-tempat`** (`mn 00897`): lewat *Qultu*, Masjid Madinah dan Masjidil Aqsha juga menjadi tertentu seperti Masjidil Haram (*al-azhar*).
11. **`nadzar.hukum.kadar`** (`mn 00899`): lewat *Qultu*, nazar memerdekakan budak mutlak cukup budak apa saja (*al-azhar*).
12. **`qadha.qadhi.syarat`** (`mn 00907.3`): lewat *Qultu*, kadi yang telah dipecat lalu mengingkari gugatan dibenarkan dengan sumpah (*al-ashah*).
13. **`qadha.syahid.adalah`** (`mn 00930`): lewat *Qultu*, *yara'* (seruling gembala) haram (*al-ashah*).
14. **`qadha.hak`** (`mn 00939`): lewat *Qultu*, boleh bersaksi berdasarkan *tasamu'* pada semua perkara termasuk itq, wala', wakaf, nikah, dan kepemilikan (*al-ashah*).
15. **`itq.wala`** (`mn 00977.2`): lewat *Qultu*, anak yang memiliki ayahnya tidak menarik wala' dirinya sendiri (*al-ashah al-manshush*).
16. **`itq.kitabah.sifat-akad`** (`mn 00994.2`): lewat *Qultu*, bagian yang dimerdekakan salah satu anak pada budak mukatab peninggalan ayah langsung merdeka (*al-azhar*).

### 3. Butir `ragu`

- **0 butir**.

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261226`)

20/20 sampel acak dari 676 butir Jilid 4 di pohon (`jinayah.qasamah.gugatan-darah#1`, `itq.kitabah.sifat-akad#8`, `jinayah.qishash-anggota.manfaat#2`, `jihad.ghanimah.tabassuth#2`, `hudud.riddah.harta#5`, `aiman.kafarat.memberi-makan#3`, `itq.kitabah.sifat-akad#4`, `jihad.hukum-syarat.fardu-kifayah#1`, `jinayah.diat.janin#6`, `qadha.syahid#5`, `jinayah.diat.pembayaran#7`, `qadha.bayyinah.cara-sumpah#5`, `shayd.dzabh.alat#2`, `jihad.hukum-syarat.tata-cara-perang#1`, `jihad.jizyah.bangunan-gereja#2`, `jinayah.qishash.syarat#9`, `jihad.hukum-syarat.sasaran-perang#3`, dkk.) **seluruhnya tepat** secara hukum, syarat, dan label `qaul` saat dicocokkan langsung dengan teks Arab *Minhaj*.

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Tuntas Jilid 3 (`nikah`)

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: seluruh Jilid 3 (*Rubu' Munakahat*, `00547`–`00729.2`): **190 paragraf** dalam 10 batch (`b1`–`b10`):
  - `b1`–`b2`: *Kitab Nikah* (`00547`–`00592.3`, 46 par)
  - `b3`: *Kitab Mahar* (`00594.1`–`00614.2`, 19 par)
  - `b4`: *Kitab Giliran dan Nusyuz* + *Kitab Khulu'* (`00616.1`–`00628`, 16 par)
  - `b5`–`b6`: *Kitab Talak* + *Kitab Rujuk* (`00630.1`–`00659`, 36 par)
  - `b7`: *Kitab Ila'*, *Zhihar*, *Kafarat*, *Li'an* (`00661.1`–`00683`, 23 par)
  - `b8`: *Kitab Idah* + *Bab Istibra'* (`00685.1`–`00704`, 20 par)
  - `b9`: *Kitab Persusuan* (`00706.1`–`00710.2`, 9 par)
  - `b10`: *Kitab Nafkah* & *Hadhanah* (`00712`–`00729.2`, 21 par)
- **Cakupan Jilid 3**: **190 / 190 paragraf (100%)**, 0 `ragu`, 0 paragraf terlewat.
- **Audit otomatis & perbaikan**: `b1`, `b2`, `b3`, `b6`, `b7`, `b9` dikerjakan subagen; `b4`, `b5`, `b8`, `b10` diselesaikan langsung setelah subagen `flash` mengalami error kuota/model. Normalisasi format `tali` dari daftar string menjadi objek `{"j":"lihat","ke":"..."}` diterapkan pada `b1` (60), `b2` (56), `b3` (31), dan `b7` (38). Seluruh bukti `b` cocok persis, tanpa diakritik di `t`, tanpa harakat di `ar`, seluruh cabang tingkat 1 valid di `kerangka.json`, dan seluruh `j`/`q` valid.

### 1. Pertumbuhan Simpul dan Butir

| Inti | Simpul (lama → baru) | Butir (lama → baru) | Tambahan `mn` Jilid 3 |
|---|---|---|---|
| `nikah` | 79 → 131 (**+52**) | 324 → 934 | +610 butir (+680 rujukan) |
| **Total pohon (21 inti)** | **1.103 → 1.155 (+52)** | **5.416 → 6.026 (+610)** | **`7.898` rujukan, 1.155 ID dikunci** |

- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1155 simpul, 6026 butir, 7898 rujukan, 0 galat, 0 peringatan`**.
- **Halaman (`hal.json`)**: `{'mt': 189, 'fq': 1354, 'mn': 1147}`.

### 2. Entri Baru `tanya/peta/ganti.json` (+8 entri; total 23 entri)

1. **`nikah.nazhar.ajnabiyah`** (`mn 00549`): lewat *Qultu*, haram bagi perempuan memandang laki-laki ajnabi selain antara pusar dan lutut (*al-ashah*).
2. **`nikah.rukun-syarat.shighat`** (`mn 00553`): lewat *Qultu*, tidak disunahkan menyelingi ijab-qabul nikah dengan hamdalah dan shalawat (*ash-shahih*).
3. **`nikah.nusyuz`** (`mn 00618`): lewat *Qultu*, suami boleh memukul istri pada nusyuz nyata yang tidak berulang (*al-azhar*).
4. **`nikah.talak.sharih`** (`mn 00630.1`): lewat *Qultu*, lafaz masyhur talak (*yang halal haram atasku*) adalah kinayah (*al-ashah*).
5. **`nikah.zhihar.aud`** (`mn 00668.2`): lewat *Qultu*, menyentuh istri dengan syahwat sebelum membayar kafarat zhihar boleh (*al-azhar*).
6. **`nikah.iddah.talak`** (`mn 00685.3`): lewat *Qultu*, acuan usia putus haid adalah usia putus haid seluruh wanita (*al-azhar*).
7. **`nikah.nafkah.fasakh`** (`mn 00720`): lewat *Qultu*, tidak ada fasakh karena ketidakmampuan suami menyediakan lauk (*al-ashah*).
8. **`nikah.nafkah.kerabat`** (`mn 00724`): lewat *Qultu*, ayah tidak boleh melarang istri menyusui anaknya (*al-ashah*).

### 3. Butir `ragu`

- **0 butir**.

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261225`)

20/20 sampel acak (`nikah.hukum.nikah-musyrik.pilih-istri#2`, `nikah.mahar.tafwidh#17`, `nikah.lian.akibat#8`, `nikah.talak.bilangan#6`, `nikah.nafkah.kerabat#7`, `nikah.talak.bilangan#5`, `nikah.khiyar-aib.suami#8`, `nikah.wali.tawkil#4`, `nikah.radha.fasakh-istri#14`, `nikah.lian.cara#9`, `nikah.hukum#3`, `nikah.hukum.budak-menikah#4`, `nikah.mahar.syarat#1`, `nikah.khiyar-aib.syarat-kafaah#4`, `nikah.mahar.tafwidh#18`, `nikah.zhihar.kafarat#10`, `nikah.radha.iqrar#3`, `nikah.talak.tidak-jatuh#6`, `nikah.rujuk#10`, `nikah.iddah.talak#11`) **seluruhnya tepat** secara hukum, syarat, dan label `qaul` saat dicocokkan langsung dengan teks Arab *Minhaj*.

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Tuntas Jilid 2 (`muamalah`, `faraidh`, `wasiat`, `jihad`, `zakat`)

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: seluruh Jilid 2 (*Rubu' Muamalat* + pembagian fai'/ghanimah & zakat, `00283`–`00544`): **343 paragraf** dalam 10 batch paralel (`b1`–`b10`):
  - `b1`–`b2`: *Kitab Jual Beli* (`00283`–`00325.2`, 53 par)
  - `b3`: *Kitab Salam* & *Kitab Gadai* (`00327`–`00351`, 34 par)
  - `b4`: *Kitab Taflis/Hajr/Shulh/Jalan Umum/Hawalah/Dhaman/Kafalah* (`00353.1`–`00378.3`, 39 par)
  - `b5`: *Kitab Syirkah*, *Wakalah*, *Iqrar* (`00380.1`–`00403.3`, 40 par)
  - `b6`: *Kitab Ariyah*, *Ghashab*, *Syuf'ah*, *Qiradh*, *Musaqah* (`00405.1`–`00432.4`, 44 par)
  - `b7`: *Kitab Ijarah*, *Ihya Mawat*, *Wakaf*, *Hibah* (`00434.1`–`00462.5`, 43 par)
  - `b8`: *Kitab Luqathah*, *Laqith*, *Ji'alah*, *Wadi'ah* (`00464.1`–`00481.3`, `00526`–`00527.7`, 27 par)
  - `b9`: *Kitab Faraidh* (`00483`–`00508`, 28 par)
  - `b10`: *Kitab Wasiat* (`00510.1`–`00523.2`, 21 par), *Kitab Pembagian Fai' dan Ghanimah* (`00529.1`–`00532.2`, 7 par), *Kitab Pembagian Zakat* (`00534.1`–`00544`, 7 par)
- **Cakupan Jilid 2**: **343 / 343 paragraf (100%)**, 0 `ragu`, 0 paragraf terlewat.
- **Audit otomatis & perbaikan**: seluruh `t` bersih tanpa diakritik Latin, seluruh `ar` bersih tanpa harakat, seluruh cabang tingkat 1 terdaftar di `kerangka.json`, seluruh `j`/`q` valid. Saat audit ditemukan 2 salah ketik bukti `b` (`out_b1.json` `00283`: *kepadamu* → *kepadaku*; `out_b3.json` `00340.1`: *kabul* → *qabul*) dan 1 bukti panjang (`muamalah.ijarah.batal#9` `mn 00445.1`, 65 kata → diringkas menjadi 1 kalimat persis), seluruhnya sudah diperbaiki.

### 1. Pertumbuhan Simpul dan Butir

| Inti | Simpul (lama → baru) | Butir (lama → baru) | Tambahan `mn` Jilid 2 |
|---|---|---|---|
| `muamalah` | 121 → 183 (**+62**) | 397 → 1.392 | +995 butir (+1.190 rujukan) |
| `faraidh` | 27 → 40 (**+13**) | 60 → 179 | +119 butir (+122 rujukan) |
| `wasiat` | 8 → 15 (**+7**) | 21 → 97 | +76 butir (+91 rujukan) |
| `jihad` | 18 → 19 (**+1**) | 75 → 100 | +25 butir (+34 rujukan) |
| `zakat` | 66 → 70 (**+4**) | 314 → 352 | +38 butir (+47 rujukan) |
| **Total pohon (21 inti)** | **1.016 → 1.103 (+87)** | **4.163 → 5.416 (+1.253)** | **`7.218` rujukan, 1.103 ID dikunci** |

- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1103 simpul, 5416 butir, 7218 rujukan, 0 galat, 0 peringatan`**.
- **Halaman (`hal.json`)**: `{'mt': 189, 'fq': 1354, 'mn': 1147}`.

### 2. Entri Baru `tanya/peta/ganti.json` (+6 entri; total 15 entri)

1. **`muamalah.bai.macam`** (`mn 00288.2`): jual beli barang gaib tidak sah (*al-azhar*), dan menyifatinya dengan sifat salam tetap tidak mencukupi (*al-ashah*).
2. **`muamalah.buah.sebelum-matang`** (`mn 00320`): lewat *Qultu*, jika pohon milik pembeli dan disyaratkan pemetikan, pembeli tidak wajib memenuhi syarat pemetikan itu.
3. **`muamalah.rahn.barang-utang`** (`mn 00343.1`): membalik `fq 00501.3` — gadai untuk harga barang dalam masa khiyar dinyatakan boleh secara jazm di *Minhaj*.
4. **`faraidh.ashabah.wala`** (`mn 00485.3`): bila urusan baitulmal tidak teratur, ulama muta'akhkhirin berfatwa dilakukan *radd* kepada *ashabul furudh* selain suami-istri lalu *dzawul arham*.
5. **`faraidh.penghalang.hajb.nenek-kakek`** (`mn 00489.2`): merinci `fq 00629` — nenek pihak ayah terhalang ayah atau ibu; nenek dekat pihak ayah tidak menghalangi nenek jauh pihak ibu (*al-azhar*).
6. **`jihad.ghanimah.radhkh`** (`mn 00532.2`): lewat *Qultu*, *radhkh* hanya diberikan kepada *dzimmi* yang hadir tanpa upah dan dengan izin imam (*ash-shahih*).

> Catatan: 16 kandidat *Qultu* lainnya yang mengoreksi/menambah atas *al-Muharrar* (di mana `mt`/`fq` belum menetapkan hukum berbeda) tidak dimasukkan ke `ganti.json` agar konsisten dengan konvensi Jilid 1, tetapi sudah tersimpan lengkap sebagai butir `mn` di simpul masing-masing (di antaranya: syarat bebas paksa `00283`, *tsaman mu'ayyan* `00310`, *murabahah* `00313.3`, pakaian budak `00316.3`, salam kain celup `00333.2`, jaminan satu sampai sepuluh `00373.2`, meratakan tanah pinjaman `00407`, tinta/benang/celak *ijarah* `00438`, pengumuman terpisah `00467.4`, *luqathah* Tanah Haram `00472.2`, urutan hak *tirkah* `00483`, dua jalur waris Majusi `00502`, *gharim* maksiat/jatuh tempo `00534.2`, kadar fakir-miskin `00538`, cap wajah ternak zakat `00541.2`, dan haram sedekah saat butuh nafkah/utang `00544`).

### 3. Butir `ragu`

- **0 butir**.

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261224`)

20/20 sampel acak (`muamalah.dhaman#3`, `muamalah.hajr.muflis.tarik-barang#6`, `faraidh.penghalang.murtad#3`, `zakat.mustahiq.sabilillah#2`, `faraidh.ashabah.urutan#3`, `muamalah.luqathah.memiliki#8`, `muamalah.khiyar.majelis#7`, `muamalah.bai.terlarang-sah#1`, `faraidh.ashabah.urutan#6`, `muamalah.ghashb#5`, `muamalah.bai.macam#8`, `wasiat.washi#7`, `muamalah.bai.ijab-kabul#4`, `muamalah.qiradh.hukum-akad#12`, `muamalah.rahn.barang-utang#15`, `muamalah.ijarah.batal#14`, `muamalah.bai.terlarang#3`, `muamalah.bai.syarat-aqid#4`, `faraidh.penghalang.hajb.saudara-sekandung#3`, `muamalah.qiradh.hukum-akad#9`) **seluruhnya tepat** secara hukum, syarat, dan label `qaul` saat dicocokkan langsung dengan teks Arab *Minhaj*. (Catatan kecil: pada `muamalah.dhaman#3`, label `ashah` melekat pada klausa budak tanpa izin; pada `muamalah.rahn.barang-utang#15`, redaksi Arab berbunyi *«وَلَا يَجُوْزُ»* [tidak boleh/tidak sah].)

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Tuntas Jilid 1 (`ulama`, `jenazah`, `zakat`, `shiyam`, `itikaf`, `hajj`)

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: seluruh sisa Jilid 1 — Mukadimah (`00003`–`00005`, 6 par), *Kitab Jenazah* (`00163.1`–`00182.8`, 26 par), *Kitab Zakat* (`00185.1`–`00209.4`, 35 par), *Kitab Puasa* (`00211.1`–`00231`, 19 par), *Kitab Iktikaf* (`00233.1`–`00235.3`, 7 par), dan *Kitab Haji* (`00237.1`–`00281`, 43 par) = **136 paragraf**.
- **Cakupan Jilid 1 utuh** (termasuk `thaharah` 42 par + `shalat` 118 par): **296 / 296 paragraf (100%)**, 0 `ragu`, 0 paragraf terlewat.
- **Kerangka**: menambahkan cabang tingkat 1 `ulama.nawawi` di `tanya/peta/kerangka.json` (untuk biografi/metode/istilah tarjih an-Nawawi di mukadimah *Minhaj*).

### 1. Pertumbuhan Simpul dan Butir

| Inti | Simpul (lama → baru) | Butir (lama → baru) | Tambahan `mn` |
|---|---|---|---|
| `ulama` | 11 → 15 (**+4**) | 33 → 56 | +23 butir (+30 rujukan) |
| `itikaf` | 7 → 10 (**+3**) | 15 → 59 | +44 butir (+46 rujukan) |
| `jenazah` | 12 → 36 (**+24**) | 45 → 193 | +148 butir (+169 rujukan) |
| `zakat` | 37 → 66 (**+29**) | 110 → 314 | +204 butir (+234 rujukan) |
| `shiyam` | 27 → 49 (**+22**) | 61 → 183 | +122 butir (+135 rujukan) |
| `hajj` | 45 → 70 (**+25**) | 129 → 343 | +214 butir (+250 rujukan) |
| **Total pohon (21 inti)** | **909 → 1.016 (+107)** | **3.408 → 4.163 (+755)** | **`5.734` rujukan, 1.016 ID dikunci** |

- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **`1016 simpul, 4163 butir, 5734 rujukan, 0 galat, 0 peringatan`**.
- **Perapian label qaul saat audit**: `jenazah.shalat.keadaan-khusus#4` (`ashah` → `shahih`), `zakat.dagang.haul#1` (`ashah` → `azhar`).

### 2. Entri Baru `tanya/peta/ganti.json` (+3 entri; total 9 entri)

1. **`shiyam.qadha-fidyah.mayat`** (`mn 00226`): di `mt`/`fq`, kewajiban wali mengeluarkan satu mud per hari (*qaul jadid*) menjadi butir utama; di `mn`, Imam an-Nawawi menarjihkan *qaul qadim* (wali boleh berpuasa untuk mayat) melalui *«قُلْتُ: الْقَدِيْمُ فِيْ هٰذَا أَظْهَرُ»*.
2. **`hajj.larangan-ihram.tanah-haram`** (`mn 00277`): di `fq 00474.2`, larangan memotong tumbuhan Tanah Haram dibatasi pada tumbuhan liar; di `mn`, ditegaskan lewat *Qultu*: *«قُلْتُ: الْمُسْتَنْبَتُ كَغَيْرِهِ عَلَى الْمَذْهَبِ»* (tumbuhan yang biasa ditanam sama hukumnya menurut *al-madzhab*).
3. **`hajj.dam.tinggal-nusuk`** (`mn 00278.1`): di `mt 0124` / `fq 00465.2`, dam meninggalkan wajib haji ditetapkan kambing lalu langsung puasa 10 hari; di `mn`, ditarjihkan *al-ashah* sebagai dam *tartib-ta'dil*: kambing → makanan seharga kambing → puasa 1 hari per mud.

### 3. Butir `ragu`

- **0 butir**.

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261223`)

20/20 sampel acak (`hajj.ihram.mandi-wangi#1`, `hajj.rukun.thawaf#3`, `shiyam.batal.terbit-fajar#1`, `hajj.ihram.niat-macam#6`, `jenazah.kewajiban.kafir#6`, `hajj.rukun.sai#3`, `hajj.fawat.tahallul-izin#3`, `jenazah.shalat#12`, `jenazah.shalat#10`, `jenazah.kubur.bentuk#3`, `jenazah.shalat.syarat-sah#2`, `hajj.rukun.thawaf#7`, `hajj.wajib.miqat.sejajar-lewat#3`, `zakat.fitrah.tanggungan#10`, `shiyam.sunah.ihtiraz#1`, `itikaf.hukum-syarat.syarat#7`, `hajj.sunah.urutan-nahar#2`, `zakat.dagang.rangkap#1`, `itikaf.batal#8`, `hajj.syarat-wajib.badal#3`) **seluruhnya tepat** secara hukum, syarat, dan label `qaul` saat dicocokkan langsung dengan teks Arab *Minhaj*.

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Inti `shalat`

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: *Kitab Shalat* (60 paragraf: `00050`–`00100`) dan *Kitab Shalat Berjamaah* (58 paragraf: `00105`–`00160.1`) di Jilid 1.
- **Cakupan paragraf**: **118 / 118 paragraf (100%)** terrujuk penuh hingga seluruh kalimat hukum, syarat, *istitsna'*, khilaf, dan tarjih *Qultu* («قُلْتُ»).
- **Penguatan pemeriksa**: `alat/peta/periksa.py` kini juga menolak cabang tingkat 1 yang tidak terdaftar di `tanya/peta/kerangka.json`.

### 1. Pertumbuhan Simpul dan Butir

| Ukuran | Sebelum (`+ mn thaharah`) | Sesudah (`+ mn shalat`) | Pertambahan |
|---|---:|---:|---:|
| Simpul `shalat` | 102 | 187 | **+85 simpul baru** (93 simpul lama diperkaya) |
| Butir `shalat` | 331 | 1.009 | **+678 butir baru `mn`** (+763 rujukan `mn`) |
| Total pohon (21 inti) | 824 simpul / 2.730 butir | 909 simpul / 3.408 butir | +85 simpul / +678 butir (`4.870` rujukan, **909 ID dikunci**) |

- **Sebaran derajat qaul butir `mn` (`shalat`)**: jazm/tanpa label `120`, `mutamad` (*al-mazhab* / *al-masyhur* / *qaul jadid* / *an-nash*) `297`, `ashah` `108`, `azhar` `43`, `shahih` `38`, `qil` `52`, `dhaif` `18`, `qadim` `2`.
- **Simpul baru utama (85 simpul)**: mencakup waktu *ikhtiyar/ibrad/qadha* & ijtihad waktu, hilang penghalang wajib shalat di akhir waktu, rincian azan/muazin/menjawab azan, shalat di dalam Ka'bah & ijtihad kiblat, niat shalat sunah, uzur bahasa Arab pada takbir/Fatihah/tasyahud, tertib-muwalah & pengganti Fatihah, qunut nazilah, duduk istirahah, lupa rukun & beberapa sujud, adab khusyuk & zikir usai shalat, samar najis, menyambung tulang najis, rincian najis dimaafkan dalam shalat, kurang penutup aurat, uzur bicara, tasbih-tepuk tangan, sutrah, hal & tempat makruh shalat, sujud sahwi makmum & larangan lupa, sujud tilawah & sujud syukur, tahiyatul masjid, qadha shalat sunah berwaktu, seluruh rincian berjamaah (*i'adah*, uzur, keutamaan imam, *ummi*, jarak dua bangunan, *mutaba'ah*, *masbuq*, *mufaraqah*, beda shalat imam-makmum), titik awal safar & batas mukim 4/18 hari, *ta'addud* Jumat, safar hari Jumat, *istikhlaf* & *ziham* sujud, shalat khauf Bathn Nakhl, rincian hari raya/gerhana/istisqa', serta `shalat.tinggal-shalat` (tersambung tali `sama` ke `hudud.tarik-shalat`).
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **0 galat, 0 peringatan**.

### 2. Entri Baru `tanya/peta/ganti.json` (+3 entri; total 6 entri)

1. **`shalat.fardhu-waktu.maghrib`** (`mn 00050`): di pohon `mt`/`fq`, *qaul jadid* (waktu Maghrib hanya sekadar wudhu, menutup aurat, azan, iqamah, dan 5 rakaat) menjadi butir utama dan *qaul qadim* dicatat sebagai `khilaf`; di `mn`, Imam an-Nawawi menarjihkan *qaul qadim* (memanjang hingga hilangnya mega merah) melalui *«قُلْتُ: الْقَدِيْمُ أَظْهَرُ»*.
2. **`shalat.rukun`** (`mn 00063`, `00078`): di `mt 0052` / `fq 00207.1`, rukun shalat dihitung 18 (dengan 4 *thuma'ninah* dan niat keluar shalat sebagai rukun tersendiri); di `mn`, rukun shalat ditetapkan 13 dengan menyertakan *thuma'ninah* pada rukun terkait dan tidak mewajibkan niat keluar shalat menurut *al-ashah*.
3. **`shalat.id.takbir`** (`mn 00151.1`): di `mt 0072` / `fq 00305`, takbir muqayyad Idul Adha sejak Subuh hari Arafah hingga Asar akhir Tasyrik menjadi butir utama; di `mn`, ditetapkan menurut *al-azhar* bahwa selain orang berhaji mengikuti waktu orang berhaji (Zuhur hari Nahar hingga Subuh akhir Tasyrik), sedangkan permulaan Subuh Arafah–Asar akhir Tasyrik disebut dengan *shighat* *«وَفِيْ قَوْلٍ ... وَالْعَمَلُ عَلَى هٰذَا»*.

### 3. Butir `ragu`

- **0 butir**.

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261222`)

| # | Simpul | Rujukan | Jenis / Qaul | Hasil Tashih Teks Arab |
|---|---|---|---|---|
| 1 | `shalat.jamaah.keringanan` (#5) | `mn 00106` | `makruh` / `mutamad` | **Diperbaiki nuansa hukumnya** (*«وَلَا يَنْتَظِرُ فِيْ غَيْرِهِمَا»* — setelah *«وَيُكْرَهُ التَّطْوِيْلُ»*; diubah dari "tidak boleh menunggu" menjadi `makruh`: imam tidak menunggu/dimakruhkan memanjangkan rukun selain ruku & tasyahud akhir). |
| 2 | `shalat.jamaah.niat` (#9) | `mn 00121.1` | `tafsil` / `mutamad` | **Tepat** (*«فَإِنْ فَرَغَ الْإِمَامُ أَوَّلًا فَهُوَ كَمَسْبُوْقٍ، أَوْ هُوَ فَإِنْ شَاۤءَ فَارَقَهُ، وَإِنْ شَاۤءَ انْتَظَرَهُ لِيُسَلِّمَ مَعَهُ»*). |
| 3 | `shalat.rukun.salam` (#5) | `mn 00078` | `cara` / — | **Tepat** (*«وَأَكْمَلُهُ: السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ مَرَّتَيْنِ يَمِيْنًا وَشِمَالًا...»*). |
| 4 | `shalat.jamaah.keutamaan-imam` (#1) | `mn 00110` | `hukum` / `mutamad` | **Tepat** (*«وَالْعَدْلُ أَوْلَى مِنَ الْفَاسِقِ»*). |
| 5 | `shalat.qashar.niat-makmum` (#7) | `mn 00128.2` | `wajib` / `mutamad` | **Tepat** (*«وَلَوْ لَزِمَ الْإِتْمَامُ مُقْتَدِيًا فَفَسَدَتْ صَلَاتُهُ أَوْ صَلَاةُ إِمَامِهِ أَوْ بَانَ إِمَامُهُ مُحْدِثًا أَتَمَّ»*). |
| 6 | `shalat.sunah-rawatib.tahiyat-masjid` (#1) | `mn 00098` | `kadar` / `mutamad` | **Tepat** (*«وَتَحِيَّةُ الْمَسْجِدِ رَكْعَتَانِ»*). |
| 7 | `shalat.jamaah.keutamaan-imam` (#4) | `mn 00110` | `tafsil` / `mutamad` | **Tepat** (*«فَإِنِ اسْتَوَيَا فَنَظَافَةُ الثَّوْبِ وَالْبَدَنِ، وَحُسْنُ الصَّوْتِ، وَطِيْبُ الصَّنْعَةِ، وَنَحْوُهَا»*). |
| 8 | `shalat.jamaah.mutabaah` (#1) | `mn 00119.1` | `wajib` / `mutamad` | **Tepat** (*«تَجِبُ مُتَابَعَةُ الْإِمَامِ فِيْ أَفْعَالِ الصَّلَاةِ؛ بِأَنْ يَتَأَخَّرَ ابْتِدَاۤءُ فِعْلِهِ عَنِ ابْتِدَاۤئِهِ، وَيَتَقَدَّمَ عَلَى فَرَاغِهِ مِنْهُ»*). |
| 9 | `shalat.batal.aurat` (#3) | `mn 00082.2` | `kecuali` / `mutamad` | **Tepat** (*«فَإِنْ أَمْكَنَ بِأَنْ كَشَفَتْهُ رِيْحٌ فَسَتَرَ فِي الْحَالِ لَمْ تَبْطُلْ»*). |
| 10 | `shalat.id.sunah` (#3) | `mn 00148.2` | `hukum` / — | **Tepat** (*«وَفِعْلُهَا بِالْمَسْجِدِ أَفْضَلُ... وَيَسْتَخْلِفُ مَنْ يُصَلِّيْ بِالضَّعَفَةِ»*). |
| 11 | `shalat.rukun.tasyahud-akhir.doa` (#3) | `mn 00076.2` | `tafsil` / — | **Tepat** (*«وَمَنْ عَجَزَ عَنْهُمَا تَرْجَمَ»*). |
| 12 | `shalat.rukun.tertib` (#4) | `mn 00079.1` | `tafsil` / — | **Tepat** (*«وَإِنْ سَهَا فَمَا بَعْدَ الْمَتْرُوْكِ لَغْوٌ»*). |
| 13 | `shalat.sujud-sahwi` (#8) | `mn 00091.3` | `hukum` / `ashah` | **Tepat** (*«وَإِذَا سَجَدَ صَارَ عَاۤئِدًا إِلَى الصَّلَاةِ فِي الْأَصَحِّ»*). |
| 14 | `shalat.sunah.azan-iqamah.muazin` (#6) | `mn 00057.2` | `syarat` / — | **Tepat** (*«وَشَرْطُهُ الْوَقْتُ إِلَّا الصُّبْحَ فَمِنْ نِصْفِ اللَّيْلِ»*). |
| 15 | `shalat.jumat.taaddud` (#1) | `mn 00134.2` | `syarat` / `mutamad` | **Tepat** (*«الثَّالِثُ: أَنْ لَا يَسْبِقَهَا وَلَا يُقَارِنَهَا جُمُعَةٌ فِيْ بَلْدَتِهَا، إِلَّا إِذَا كَبُرَتْ وَعَسُرَ اجْتِمَاعُهُمْ فِيْ مَكَانٍ»*). |
| 16 | `shalat.sujud-sahwi` (#6) | `mn 00091.3` | `kadar` / `mutamad` | **Tepat** (*«وَسُجُوْدُ السَّهْوِ وَإِنْ كَثُرَ سَجْدَتَانِ كَسُجُوْدِ الصَّلَاةِ، وَالْجَدِيْدُ أَنَّ مَحَلَّهُ بَيْنَ تَشَهُّدِهِ وَسَلَامِهِ»*). |
| 17 | `shalat.tinggal-shalat` (#2) | `mn 00160.1` | `hukum` / — | **Tepat** (*«أَوْ كَسَلًا قُتِلَ حَدًّا»*). |
| 18 | `shalat.sunah-rawatib.qadha` (#1) | `mn 00098` | `sunah` / `azhar` | **Tepat** (*«وَلَوْ فَاتَ النَّفْلُ الْمُؤَقَّتُ نُدِبَ قَضَاۤؤُهُ فِي الْأَظْهَرِ»*). |
| 19 | `shalat.jamak.hujan` (#6) | `mn 00131` | `syarat` / `ashah` | **Tepat** (*«وَشَرْطُ التَّقْدِيْمِ وُجُوْدُهُ أَوَّلَهُمَا، وَالْأَصَحُّ اشْتِرَاطُهُ عِنْدَ سَلَامِ الْأُوْلَى»*). |
| 20 | `shalat.rukun.niat-keluar` (#3) | `mn 00078` | `hukum` / `ashah` | **Tepat, gaya dirapikan** (*«وَأَنَّهُ لَا تَجِبُ نِيَّةُ الْخُرُوْجِ»* — awalan meta "Minhaj ath-Thalibin menegaskan bahwa" dibuang agar langsung berbunyi kaidah hukum). |

---

## 2026-12-21 — Minhaj ath-Thalibin (`mn`), Inti `thaharah`

- **Kitab**: *Minhaj ath-Thalibin* — Imam an-Nawawi (kode `mn`, `minhajut-thalibin-jilid-1..4`, peran `matan`, derajat `1,5`).
- **Bagian yang dicerna**: *Kitab Bersuci* (Jilid 1, paragraf `00007.1` s.d. `00048.3`).
- **Cakupan paragraf**: **42 / 42 paragraf (100%)** terrujuk penuh hingga seluruh kalimat hukum, syarat, *istitsna'*, khilaf, dan tarjih *Qultu* («قُلْتُ»).
- **Pembaruan alat**:
  - `alat/peta/periksa.py`: pendaftaran `mn` (derajat `1,5`), pembacaan kitab berjilid (`slug` berupa daftar dengan awalan `jilid:` otomatis bila ID antarjilid bentrok; pada `mn` ID `00003`–`00997` berkesinambungan tanpa bentrok), dukungan validasi berkas delta terhadap `kunci-terkunci.txt`, serta validasi struktur & bukti `tanya/peta/ganti.json`.
  - `alat/peta/hal.py`: penyelarasan pembacaan multi-jilid dengan `periksa.py` (`mt`: 189, `fq`: 1.354, `mn`: 1.147 paragraf) dan UTF-8 eksplisit.
  - `alat/peta/gabung.py`: deduplikasi `tali` saat penggabungan dan pencegahan kunci `tali`/`padanan` kosong.

### 1. Pertumbuhan Simpul dan Butir

| Ukuran | Sebelum (`mt` + `fq`) | Sesudah (`+ mn`) | Pertambahan |
|---|---:|---:|---:|
| Simpul `thaharah` | 126 | 171 | **+45 simpul baru** (95 simpul lama diperkaya) |
| Butir `thaharah` | 348 | 693 | **+345 butir baru `mn`** (+361 rujukan `mn`) |
| Total pohon (21 inti) | 779 simpul / 2.385 butir | 824 simpul / 2.730 butir | +45 simpul / +345 butir (`4.107` rujukan, **824 ID dikunci**) |

- **Sebaran derajat qaul butir `mn` (`thaharah`)**: jazm/tanpa label khilaf `206`, `mutamad` (*al-mazhab* / *al-masyhur* / *qaul jadid*) `20`, `ashah` `51`, `azhar` `29`, `shahih` `8`, `qil` `14`, `dhaif` `15`, `qadim` `2`.
- **Simpul baru utama (45 simpul)**: meliputi rincian menyucikan air najis, air mengalir, ijtihad air tersamar & berubahnya dugaan, *insidad* jalan keluar hadas, ragu hadas/suci, membawa mushaf bersama barang/tafsir, membalik mushaf dengan kayu (*Qultu*), anak kecil menyentuh mushaf, doa kakus, niat *da'imul hadas* & perkara sunah, batas *ghamam/tahdzif/naza'ah*, bulu wajah, anggota wudhu terpotong, mandi orang berhadas kecil (*Qultu*), *ghurrah-tahjil*, doa usai wudhu, makruh wudhu, ragu masa khuf, mandi rangkap (*tadakhul*), susu hewan tak dimakan, potongan hewan hidup, *'alaqah/mudhghah/ruthubah*, sisa warna & bau najis (*Qultu*), *wurudul ma'*, benda cair najis, mencari & membeli air tayamum, dahaga makhluk *muhtaram*, tayamum dingin, rukun *naqlut turab*, *faqid ath-thahurain*, rincian qadha tayamum, masa berhenti haid sebelum mandi, haid wanita hamil, masa *naqa'*, serta 7 simpul rincian *mustahadhah* (*mubtada'ah mumayyizah*, *ghairu mumayyizah*, *mu'tadah*, *mutahayyirah* ibadah & puasa) dan nifas melampaui 60 hari.
- **Tali lintas inti baru**: ditambahkan sambungan dari `thaharah` ke `muamalah.ghashb`, `shalat.syarat-sah.suci`, `shalat.syarat-wajib`, `shalat.qashar`, `shalat.qashar.safar-maksiat`, `hajj.rukun.thawaf`, `jenazah.shalat`, `shayd.makanan`, `shayd.dzabh.potongan-hewan-hidup`, `hudud.khamar`, `shiyam.qadha-fidyah`, `shiyam.batal.haid-gila-murtad`, `nikah.talak.sunni-bidi`, dan `nikah.iddah`.
- **Pemeriksaan mesin**: `python alat/peta/periksa.py` → **0 galat, 0 peringatan**.

### 2. Entri `tanya/peta/ganti.json` (3 entri)

Tidak ada butir lama (`mt`/`fq`) yang diubah atau dihapus; penguatan tarjih oleh `mn` (derajat `1,5`) dicatat di `tanya/peta/ganti.json`:

1. **`thaharah.mandi.fardhu.najis`** (`mn 00030.3`): di pohon `mt`/`fq`, pendapat ar-Rafi'i (satu basuhan tidak cukup untuk hadas dan najis sekaligus) menjadi butir utama dan pilihan an-Nawawi tercatat sebagai `khilaf`; di `mn`, Imam an-Nawawi menarjihkan secara tegas lewat *Qultu*: *«قُلْتُ: الْأَصَحُّ تَكْفِيْهِ»* (satu basuhan mencukupi untuk najis sekaligus mandi/wudhu menurut *al-ashah*).
2. **`thaharah.tayamum.debu`** (`mn 00041`): di `fq 00120`, ketidakbolehan debu bercampur tepung/kapur dicatat sebagai `khilaf` varian naskah; di `mn`, ketidakbolehannya ditetapkan secara *jazm* dan pendapat yang membolehkan campuran sedikit diturunkan dengan *shighat tadh'if* *«وَقِيْلَ: إِنْ قَلَّ الْخَلِيْطُ جَازَ»* (`qil`).
3. **`thaharah.jabirah.iadah`** (`mn 00044.3`): di `fq 00134`, tidak wajib mengulang shalat dibatasi pada jabirah di luar anggota tayamum (mengikuti *ar-Raudhah*), sedangkan kemutlakan *al-Majmu'* dicatat sebagai `khilaf`; di `mn`, hukum tidak mengqadha bila penutup dipasang saat suci ditetapkan secara mutlak menurut *al-azhar* (*«لَمْ يَقْضِ فِي الْأَظْهَرِ إِنْ وُضِعَ عَلَى طُهْرٍ»*).

### 3. Butir `ragu`

- **0 butir** (seluruh kalimat matan jelas maknanya setelah dicocokkan dengan teks Arab).

### 4. Hasil Sampel Tashih 20 Butir Acak terhadap Teks Arab (`seed=20261221`)

| # | Simpul | Rujukan | Jenis / Qaul | Hasil Tashih Teks Arab |
|---|---|---|---|---|
| 1 | `thaharah.bejana` (#2) | `mn 00009.2` | `hukum` / — | **Tepat** (*«وَيَحِلُّ اسْتِعْمَالُ كُلِّ إِنَاۤءٍ طَاهِرٍ إِلَّا ذَهَبًا وَفِضَّةً فَيَحْرُمُ»*). |
| 2 | `thaharah.siwak` (#3) | `mn 00024` | `sunah` / — | **Tepat** (*«وَسُنَنُهُ: السِّوَاكُ عَرْضًا»*). |
| 3 | `thaharah.air.menyucikan-air-najis` (#6) | `mn 00007.2` | `khilaf` / `qil` | **Tepat** (*«وَقِيْلَ: طَاهِرٌ لَا طَهُوْرٌ»*). |
| 4 | `thaharah.najis.menyucikan.wurud-air` (#2) | `mn 00035` | `kecuali` / `ashah` | **Tepat** (*«وَيُشْتَرَطُ وُرُوْدُ الْمَاۤءِ لَا الْعَصْرُ فِي الْأَصَحِّ»*). |
| 5 | `thaharah.bejana.tambalan` (#9) | `mn 00009.2` | `haram` / `mutamad` | **Tepat** (*«قُلْتُ: الْمَذْهَبُ تَحْرِيْمُ ضَبَّةِ الذَّهَبِ مُطْلَقًا»*). |
| 6 | `thaharah.mandi.fardhu.niat` (#4) | `mn 00030.2` | `rukun` / — | **Tepat** (*«وَأَقَلُّهُ: نِيَّةُ رَفْعِ جَنَابَةٍ، أَوِ اسْتِبَاحَةِ مُفْتَقِرٍ إِلَيْهِ، أَوْ أَدَاۤءِ فَرْضِ الْغُسْلِ»*). |
| 7 | `thaharah.mandi.fardhu.niat` (#5) | `mn 00030.2` | `cara` / — | **Tepat** (*«مَقْرُوْنَةً بِأَوَّلِ فَرْضٍ»*). |
| 8 | `thaharah.wudhu.sunah.tayamun` (#3) | `mn 00025` | `sunah` / — | **Tepat** (*«وَتَقْدِيْمُ الْيُمْنَى»*). |
| 9 | `thaharah.bejana.emas-perak` (#6) | `mn 00009.2` | `hukum` / `ashah` | **Tepat** (*«وَيَحِلُّ الْمُمَوَّهُ فِي الْأَصَحِّ»*). |
| 10 | `thaharah.istinja.kiblat` (#5) | `mn 00015.1` | `haram` / — | **Tepat** (*«وَلَا يَسْتَقْبِلُ الْقِبْلَةَ وَلَا يَسْتَدْبِرُهَا، وَيَحْرُمَانِ بِالصَّحْرَاۤءِ»*). |
| 11 | `thaharah.khuf.berlapis` (#4) | `mn 00027` | `hukum` / `azhar` | **Tepat, redaksi diperjelas** (*«وَلَا جُرْمُوْقَانِ فِي الْأَظْهَرِ»* — diperjelas bahwa *dua jurmuq* ialah sepasang sepatu luar/khuf rangkap di atas khuf dalam). |
| 12 | `thaharah.haid.istihadhah.mutadah` (#3) | `mn 00048.1` | `syarat` / `ashah` | **Tepat** (*«وَتَثْبُتُ بِمَرَّةٍ فِي الْأَصَحِّ»*). |
| 13 | `thaharah.haid.istihadhah.mutahayyirah` (#6) | `mn 00048.2` | `hukum` / `ashah` | **Tepat** (*«وَكَذَا النَّفْلُ فِي الْأَصَحِّ»*). |
| 14 | `thaharah.wudhu.fardhu.wajah.ghamam-tahdzif` (#4) | `mn 00018` | `khilaf` / `dhaif` | **Tepat** (mencatat pendapat pra-*Qultu* yang dikoreksi jumhur melalui *«قُلْتُ: صَحَّحَ الْجُمْهُوْرُ أَنَّ مَوْضِعَ التَّحْذِيْفِ مِنَ الرَّأْسِ»* pada butir #3). |
| 15 | `thaharah.wudhu.sunah.ghurrah-tahjil` (#1) | `mn 00025` | `sunah` / — | **Tepat** (*«وَإِطَالَةُ غُرَّتِهِ وَتَحْجِيْلِهِ»*). |
| 16 | `thaharah.mandi.sebab.mani` (#4) | `mn 00030.1` | `takrif` / — | **Tepat** (*«وَيُعْرَفُ بِتَدَفُّقِهِ، أَوْ لَذَّةٍ بِخُرُوْجِهِ، أَوْ رِيْحِ عَجِيْنٍ رَطْبًا، وَبَيَاضِ بَيْضٍ جَاۤفًّا»*). |
| 17 | `thaharah.haid.hamil` (#1) | `mn 00048.3` | `hukum` / `azhar` | **Tepat** (*«وَالْأَظْهَرُ أَنَّ دَمَ الْحَامِلِ وَالنَّقَاۤءَ بَيْنَ الدَّمِ حَيْضٌ»*). |
| 18 | `thaharah.wudhu.fardhu.tertib` (#4) | `mn 00023` | `rukun` / — | **Tepat** (*«السَّادِسُ: تَرْتِيْبُهُ هٰكَذَا»*). |
| 19 | `thaharah.wudhu.batal.sentuh` (#5) | `mn 00012.2` | `batal` / `azhar` | **Tepat, redaksi diperjelas** (*«الْتِقَاۤءُ بَشَرَتَيِ الرَّجُلِ وَالْمَرْأَةِ إِلَّا مَحْرَمًا فِي الْأَظْهَرِ»* — diperjelas agar keterangan *al-azhar* tampak kembali pada pengecualian *mahram*). |
| 20 | `thaharah.wudhu.fardhu.wajah.bulu-rambut` (#4) | `mn 00019` | `khilaf` / `dhaif` | **Tepat** (*«وَفِيْ قَوْلٍ: لَا يَجِبُ غَسْلُ خَارِجٍ عَنِ الْوَجْهِ»*). |
