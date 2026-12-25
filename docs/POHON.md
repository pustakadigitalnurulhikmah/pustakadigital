# Pohon Pengetahuan Tanya Kitab — panduan dan titik lanjut

Pohon pengetahuan (peta pemahaman) = kitab dicerna sekali secara mendalam menjadi jaringan masalah. Tanya Kitab memakainya untuk menyusun
**jawaban atas** seperti penjelasan guru. **Kutipan di bawah jawaban tetap diambil persis dari teks kitab** (`tanya/data/<kitab>/pNNN.json`), tidak dari pohon.

Rincian bentuk data: `tanya/peta/SKEMA.md`. Panduan ini merangkum dan mencatat titik lanjut.

## 1. Susunan pohon

- **Akar: empat rubu' fikih Syafi'i** (urutan Matan Taqrib/Fathul Qarib), dicatat di `tanya/peta/kerangka.json` → `rubu`:
  ibadat (thaharah, shalat, jenazah, zakat, shiyam, itikaf, hajj) · muamalat (muamalah, faraidh, wasiat) · munakahat (nikah) ·
  jinayat (jinayah, hudud, jihad, shayd, musabaqah, aiman, nadzar, qadha, itq) · pengantar (ulama).
- **Akar kedua: akidah Ahlus Sunnah (Asy'ariyah)**, rubu' `akidah`: tauhid (dasar ilmu tauhid) · ilahiyat (ketuhanan) · nubuwwat (kenabian) · samiyyat (perkara akhirat). `kerangka.json` → `akar` memisahkan `fikih` dan `akidah`; mesin (`akarSimpul` di `src/tanya-peta.js`) dan tampilan (`ringkas.json` → `akar`) memakai pembagian ini. Tasawuf kelak akar ketiga.
- **Inti** (tingkat 0, mis. `thaharah`) dan **cabang pokok** (tingkat 1, mis. `thaharah.wudhu`) tetap, di `kerangka.json`.
- **Simpul** = satu masalah, id jalur bertitik `inti.cabang.masalah[.rincian]` (mis. `thaharah.wudhu.batal.sentuh`). Induk = id tanpa ruas terakhir.
- **Butir** = satu gagasan dalam simpul (jenis: takrif, hukum, syarat, rukun, sunah, batal, kecuali, tafsil, kadar, khilaf, dalil, contoh, …),
  **wajib** punya rujukan `{kitab, id paragraf, bukti}`; bukti = potongan yang disalin persis dari terjemah paragraf itu dan diperiksa mesin.
  Butir yang merujuk `mt` dan `fq` sekaligus = matan dan syarahnya terikat.
- **Tali** = hubungan antarsimpul: syarat, kecuali, khilaf, dalil, contoh, lihat, sebab, akibat, sama.
- **Qaul**: `mutamad/ashah/azhar/shahih` (kuat), `qil/dhaif` (lemah dalam mazhab), `mazhab-lain`. Pendapat lemah tidak dihapus, jadi cabang samping.
- **Bobot dan tukar cabang** (SKEMA.md §3): bobot butir = derajat kitab × faktor qaul; bobot simpul = butir + ½ anak. Cabang hanya bertukar posisi
  lewat entri tertulis di `tanya/peta/ganti.json` (bobot lebih tinggi + ibarat tarjih), bisa dibatalkan, inti tidak pernah ikut ditukar.

## 2. Yang sudah selesai (22 Des 2026)

- **4 kitab fikih pokok dicerna utuh ke dalam satu Pohon Utama**:
  - *Matan Taqrib* (`mt`, derajat 1,0): 676 masalah · 1.084 butir
  - *Fathul Qarib* (`fq`, derajat 1,0): 772 masalah · 2.364 butir
  - *Minhaj ath-Thalibin* (`mn` Jilid 1–4 + audit *Maksudnya* & catatan kaki, derajat 1,5): 1.111 masalah · 4.425 butir
  - *Fathul Mu'in* (`fm` Jilid 1–2 + 2.244 catatan kaki, derajat 1,2): 798 masalah · 1.938 butir
  - **Total Pohon Utama**: **21 inti, 1.299 simpul (100% ber-`ar` & `padanan`, semuanya dikunci), 8.748 butir (`0 ragu`), 10.759 rujukan, 1.034 tali (134 lintas inti), 42 entri `ganti.json`**, `0 galat, 0 peringatan`.
- **Koleksi Pohon Pengetahuan & Mode Bagan Visual (*Tashjir*) di `/p/peta-ilmu`**:
  - Prinsip **Satu Sumber, Banyak Tampilan**: dari satu sumber `tanya/peta/*.json`, `alat/peta/hal.py` otomatis membangun `hal.json` + `ringkas.json` yang menyajikan **Pohon Utama Fikih Syafi'i** sekaligus **Pohon masing-masing kitab** (`?kitab=mt|fq|mn|fm`), lengkap dengan pilihan **Kerangka Masalah** maupun **Urutan Bab Asli Kitab**, serta dua mode baca: **Daftar Rincian** dan **Bagan Pohon Visual SVG (`?tampil=bagan`)**.
  - Terhubung dengan halaman Koleksi (`/p/daftar-kitab`), Beranda (`/`), kolom cari cepat, dan tombol otomatis **"Lihat Pohon Kitab"** di halaman masing-masing kitab (`assets/a.js` v50, `assets/t.css` v100, `sw.js` pd-5).
- **Pemuat D1 & Sambungan Worker Tanya Kitab (`alat/peta/bangun.py` & `src/tanya-peta.js`)**:
  - `alat/peta/bangun.py`: membangun SQL ke-6 tabel D1 (`peta_kitab, peta_simpul, peta_butir, peta_rujuk, peta_tali, peta_ganti`), menghitung bobot rekursif & cabang samping, mengangkat status qaul butir tarjih dari `ganti.json`, serta lulus `--uji-sqlite` (`1.311` baris `peta_simpul` termasuk induk kerangka).
  - `src/tanya-peta.js` (tersambung ke `src/tanya.js` & `p/tanya.html` di balik saklar `&peta=1` / `env.PETA === '1'`): mendukung pembangunan vektor simpul 1-bit (`/api/tanya/peta?vektor=0..6` & `?gabung=1` + otomatis lewat `otomatis()`), pemilihan simpul gabungan suara paragraf + vektor + padanan, dan penyusunan jawaban AI berpagar nomor butir pohon + pemeriksa kedua (`c5` / `r9`).

- **Pohon akidah dari Kifayatul Awam (24 Des 2026, Claude Duet)**: `ka` (derajat 1,0) dicerna utuh: **4 inti, 95 simpul, 305 butir (0 ragu)**, 333 dari 334 paragraf dirujuk, ditambah `ulama.al-fudhali`. 55 jawaban baku akidah (total 162), tashih di `docs/TASHIH-AKIDAH.md`, 69 soal uji akidah (uji umum 183/183). Tampil sebagai **Pohon Akidah Ahlus Sunnah** (`?pohon=akidah`) dan **Pohon Kifayatul Awam** (`?kitab=ka`); angka Pohon Utama Fikih tetap 1.299. Rincian kerja: `docs/DUET-AKIDAH.md`.

## 3. Status tayang produksi (22 Des 2026)

1. **Tayang produksi aktif (`"PETA": "1"` di `wrangler.jsonc`)**:
   - `/p/peta-ilmu` (Koleksi Pohon Utama & per Kitab + Bagan Visual *Tashjir* SVG), `/p/daftar-kitab`, dan tombol *Lihat Pohon Kitab* sudah tayang di `pustakadigital.com`.
   - D1 `pustakadigital` sudah dimuat penuh (`4` kitab, `1.311` simpul, `8.748` butir, `10.759` rujukan, `1.034` tali, `42` tarjih).
   - Indeks vektor simpul 1-bit di KV (`peta-b` & `peta-m`) sudah dibangun utuh (`1.311 / 1.311`, 7 bagian).
   - Uji A/B produksi 8 soal fikih & tarjih lulus (8/8 tepat simpul & tarjih); kutipan di bawah jawaban murni dari rujukan butir pohon (tanpa 2 paragraf pelengkap alur lama); AI tetap jalur gratis (Gemini → Groq).
2. **24 Des 2026**: akidah tayang. D1 kini `5` kitab, `1.410` simpul, `9.053` butir, `11.178` rujukan, `1.072` tali, `42` tarjih; vektor `1.410 / 1.410` (8 bagian). Vektor dibangun lewat `/api/tanya/oto` (sekali panggil satu bagian) atau otomatis saat `/api/tanya/daftar` dibuka; akun tidak memakai Cron.
3. **Titik lanjut berikutnya**: tasawuf dari *Bidayatul Hidayah* (akar ketiga, pola sama dengan akidah: `akar` baru di `kerangka.json`, `akarSimpul`, `ringkas.json` → `akar`, kartu Peta Ilmu), lalu *Ihya' 'Ulumiddin* dan *Al-Jurumiyah*.

## 4. Memakai ulang yang sudah ada (bukan mengganti)

- **Peta topik** (±2.250 judul bab › sub, KV `topik`) tetap dipakai untuk mencari paragraf; paragraf mt/fq terpilih menjadi suara untuk simpul pohon,
  dan judul topik kitab lain menjadi petunjuk ke mana kitab baru ditempel.
- **Arsip pintar** (jawaban lolos pemeriksaan) = soal nyata untuk menguji penelusuran pohon.
- **Pemeriksa kalimat** (`periksaJawaban`) tetap jadi penjaga akhir jawaban dari pohon.
- **Indeks otomatis kitab baru** (`otomatis()`) tetap mengindeks paragraf; penempelan ke pohon menyusul dengan langkah §5 (perlu pencerna kuat, bukan otomatis).

## 6. Jawaban baku untuk pertanyaan umum (24 Des 2026)

Pertanyaan yang jawabannya beberapa butir (rukun, syarat, pembatal, golongan) tidak lagi diserahkan ke AI saat pembaca bertanya.
- Sumber: `tanya/peta/jawab/jawab.txt` — kalimat jawaban + nomor butir sandarannya + baris `~` (cara orang bertanya). Kalimat hanya boleh berisi apa yang ada pada butirnya.
- `node alat/peta/jawab.mjs --uji` memeriksa dan membangun `tanya/jawab/*.json` (32 laci frasa + jawaban per inti). `kunci.json` mengikat rujukan ke isi butir: bila butirnya berubah, skrip berhenti dengan galat.
- Urutan mesin: frasa pertanyaan cocok → jawaban baku (tanpa AI); cocok tetapi belum ada jawaban baku → simpulnya pasti, AI menyusun dari butir; tidak cocok → AI memahami pertanyaan, maksud bakunya dicocokkan lagi; terakhir pencarian vektor.
- Padanan kata & pangkal kata: `src/tanya-kunci.js` (satu sumber untuk Worker dan skrip). Setelah mengubahnya, bangun ulang.
- Uji: `tanya/uji-umum.json` lewat `node alat/peta/uji.mjs <peta.sql>` (tanpa jaringan, tanpa AI).
- Tidak perlu memuat ulang D1; cukup push. Jika **padanan** simpul diubah, jalankan ulang `jawab.mjs`.
- Setelah **mengubah** jawaban baku yang sudah tayang, naikkan nomor kunci simpanan di `src/tanya.js` (`/api/tanya/cNN` dan `/api/tanya/rNN`); tanpa itu pembaca masih menerima jawaban lama.
- Titik lanjut: tambah jawaban baku untuk simpul lain yang sering ditanya (lihat tabel D1 `tanya_log`).

## 5. Menambah kitab baru ke pohon

1. Pastikan kitab sudah ada di `tanya/data/<slug>/` (alur Tanya Kitab biasa).
2. Daftarkan di `KITAB` (alat/peta/periksa.py): kode pendek, slug, peran (matan/syarah/hasyiyah/mandiri), syarah_dari, derajat (SKEMA.md §3).
3. Siapkan masukan per inti: daftar paragraf `[kode id] terjemah` (lihat cara di bawah) + `python3 alat/peta/periksa.py --kunci <inti>` (id yang sudah ada).
4. Pencerna (model kuat) mengikuti `docs/BRIEF-PENCERNA.md`: masalah yang sudah ada → tambah butir ke simpul itu; rincian baru → cabang baru;
   beda pendapat → butir `khilaf` + `q`. Jangan menulis ulang butir lama, jangan mengganti id.
5. `python3 alat/peta/gabung.py <inti> lama.json baru-*.json` → `python3 alat/peta/periksa.py` = 0 galat → `--kunci-simpan` → bangun.py → muat D1 → vektor.

Masukan per bab dibuat dengan skrip kecil: baca `tanya/data/<slug>/p*.json` (tiap baris `[id, bab, sub, hal, arab, terjemah]`), tulis
`[kode id] (sub; hlm) terjemah` per paragraf, dan berkas `.ar.txt` untuk teks Arab.

## 7. Keputusan rancangan (24 Des 2026)

Tidak melatih model AI sendiri. "Sarafnya" ialah pohon dan tali antarsimpul; AI hanya membaca pertanyaan dan merangkai kalimat.
1. **Bank jawaban tertashih** (§6) menjawab lebih dulu, tanpa AI.
2. **Pohon** menjawab yang belum ada di bank; AI merangkai hanya dari butir dan diperiksa.
3. **Kutipan saja** bila susunan AI tidak lolos pemeriksaan.
4. **Putaran belajar**: pertanyaan nyata di `tanya_log` yang belum punya jawaban baku → ditulis dan ditashih (aturan di `docs/TASHIH-JAWABAN.md`) → masuk bank.
Urutan pohon berikutnya: akidah (Kifayatul Awam) sudah selesai 24 Des 2026; berikutnya tasawuf dan adab (Bidayatul Hidayah, Ihya'), disambung dengan tali ke pohon fikih dan akidah.
Catatan: `tanya_log` sampai 24 Des 2026 sebagian besar berisi soal uji, jadi pisahkan dulu dari pertanyaan pembaca.

## 8. Keterangan syarah di luar koleksi (24 Des 2026)

Kalimat jawaban baku boleh dirujuk dengan `| luar:kode`; ibaratnya dicatat di `tanya/peta/jawab/luar.json` (kitab, penulis, hal, bab, url, ar, tr).
Pembaca melihatnya sebagai kartu "Keterangan dari kitab syarah", terpisah dari kutipan kitab koleksi. Kalimat pertama jawaban selalu dari kitab koleksi (diperiksa `jawab.mjs`).
Ibarat disalin dari halaman yang benar-benar dibuka, disertai tautan; harakat boleh ditambahkan, lafaz tidak diubah.
Berlaku untuk semua jawaban baku (disetujui Teungku 24 Des 2026), dua tingkat:
1. **Keterangan** (`luar:`), hanya bila perlu: membatasi hukum yang mutlak, menyebut pendapat yang kuat, menjelaskan lafaz sulit, atau mencegah salah paham.
2. **Kitab penuh**: syarah yang paling sering dirujuk disiapkan utuh dan masuk pohon lewat §5; sesudah itu rujukan `luar:` kitab tersebut diganti rujukan butir.

Kalimat syarah menyebut nama kitab dan pemilik pendapatnya. Bila syarah berbeda dengan matan, sebut keduanya. Yang tidak ditemukan ibaratnya tidak ditulis.
Tersedia di Thahabi: Tuhfatul Murid (25756), I'anatut Thalibin (231), Ithafus Sadah al-Muttaqin (15488). Maraqil 'Ubudiyyah belum ditemukan.

## 9. Alur jawaban (keputusan Teungku, 24 Des 2026): AI tidak menulis jawaban saat pembaca bertanya

1. **Jawaban baku** → langsung tampil, tanpa AI.
2. **Belum ada jawaban baku** → butir pohon apa adanya (`jawabanButir`): matan didahulukan, butir yang paling cocok dengan pertanyaan di depan, pendapat lemah tidak ikut.
3. **Tidak ada di pohon** → kutipan kitab saja, dengan keterangan bahwa jawabannya belum disiapkan.

AI hanya memahami kalimat pertanyaan (`paham`) dan menunjuk masalah yang tepat di antara calon (`pilihMasalah`, boleh menjawab 0). Bila ia menjawab 0, atau persoalannya modern (mis. asuransi), pohon tidak dipakai dan hanya kutipan yang tampil, supaya masalah yang sekadar mirip tidak terbaca sebagai hukum. Bila AI tidak tersedia, butir tampil dengan catatan "masalah yang paling dekat".
Bahasa dipoles saat jawaban baku ditulis, bukan saat ditanyakan. Alur lama (AI menyusun) masih ada di kode dan hidup lagi dengan var `SUSUN_AI=1`.
Pertanyaan yang belum punya jawaban baku tercatat di D1 `tanya_belum` (q, simpul, tepat, n): bahan jawaban baku berikutnya.
Jawaban baku per bab ditulis di `tanya/peta/jawab/<inti>.txt`; `jawab.txt` untuk yang sudah ada.

## 10. Masalah baru, saringan kutipan, dan sumber luar (25 Des 2026)

- **Bank masalah lepas** `tanya/peta/jawab/modern.txt`: `## modern.<nama> = Judul | Arab` (masalah baru) dan `## soal.<nama> = …` (pertanyaan yang tidak punya simpul). Rujukan butir selalu lengkap (`/id-simpul:no`), tambahan `luar:kode`. Tidak masuk pohon, D1, atau Peta Ilmu. Kalimat pertama tetap bersandar pada kitab koleksi; khilaf ditulis semua pihaknya; penerapan (ilhaq) dicatat di `docs/TASHIH-MODERN.md`.
- `tanya/jawab/lepas.json` = daftar yang ditunjuk AI. Pertanyaan modern (`langsung`=false): frasa → AI menunjuk dari daftar itu → jawaban baku, tanpa pencarian vektor. Pertanyaan biasa: daftar yang sama ikut menjadi calon di `pilihMasalah`.
- **Saringan kutipan** (`saringKutipan`): bila tidak ada jawaban pohon/bank, AI membuang kutipan yang hanya mirip katanya. Boleh kosong.
- **Premis**: `paham.premis` = pertanyaan sudah menisbatkan sesuatu kepada kitab; `ulang` dibuat netral dan halaman menampilkan peringatan.
- **Sumber luar**: `paham.luar` = istilah ulama belakangan (rokok → الدخان, التنباك); 5 kueri bergiliran, sampai 14 halaman, potongan diambil di sekitar istilahnya; gangguan jaringan tidak lagi dilaporkan "tidak ditemukan" dan tidak disimpan.
- **Pemilik ucapan di halaman berhasyiyah** ditentukan dari penanda `[حاشية …]` (`bagian`), bukan dari nama kitab; ibarat yang menyeberang dibuang.

## 11. Jalur pertanyaan yang belum disiapkan: satu model, pemeriksa kode, draf tashih (25 Des 2026, tayang)

**Cara gabungan (keputusan Teungku 25 Des 2026):** penanya tidak menunggu pencarian luar. Bila AI menyatakan tidak ada masalah yang tepat (`pilihMasalah` = 0, AI tidak tersedia, atau persoalan modern tanpa jawaban baku), butir simpul teratas tetap tampil dengan `pohon.terdekat` dan catatan "Jawaban pasti … belum tersedia … masalah terdekat … bukan jawaban pastinya" (±5–9 dtk). Pada saat yang sama `drafLatar` (waitUntil, model 24 dtk) membuat draf ibarat dari kutipan yang tampil + halaman Turath, masuk panel admin. Halaman tidak lagi memanggil `/api/tanya/luar` (tetap ada untuk uji dan admin). Kunci simpanan c20/r24, halaman `v=20`. **Penyempurnaan 25 Des (disetujui Teungku):** masalah terdekat hanya tampil bila AI menilainya memang dasar pembahasan (`dekat` pada `SIS_PILIH`); yang jauh diganti kutipan tersaring atau keterangan "dicatat".


Alur pembaca tetap §9: frasa bank → pemahaman AI → simpul pohon → jawaban baku/butir. Jalur ini hanya berjalan bila pohon/bank tidak menjawab tegas (halaman memanggil `/api/tanya/luar`).
- **Ukuran sebelum** (D1 `tanya_ai`, 24–25 Des): satu pencarian luar ±86 dtk = paham 4 + Turath ±1 + `gemini-flash-latest` macet sampai batas 60 + model berikutnya 3 + pemeriksa AI kedua 11–17. Penyebab utama: model pertama rantai hampir selalu habis waktu (3 hari: 1 berhasil dari 16), lalu rantai turun ke model lain; pemeriksa AI kedua dan batas token per menit Groq menambah waktu.
- **Sesudah**: satu model `MODEL_IBARAT` (baku `gemini:gemini-3.5-flash,gemini:gemini-3.8-flash`: Flash kedua hanya bila yang pertama sibuk/503; `llm({hanya})`, tanpa model lemah, tanpa pemeriksa AI kedua; 503 dicoba ulang sekali sesudah 4 dtk dan dilewati 1 menit). Perkiraan dari log: paham biasanya sudah tersimpan (KV `p4:`), Turath ±1 dtk, model 13–27 dtk. Bila kuota habis, jawaban langsung "dicatat untuk disiapkan" (tidak turun ke model lemah). Kuota gratis Gemini 3.5 Flash ±15–20 panggilan berhasil per hari.
- **Sumber yang dibaca model**: kutipan koleksi dari simpanan jawaban utama (K1…) + ≤14 halaman Turath fikih Syafi'i (H1…). Model memilih ibarat dan menulis draf 2–6 kalimat dengan nomor ibarat.
- **Pemeriksa kode** `src/tanya-periksa.js` (uji `node alat/peta/uji-draf.mjs`, halaman Turath asli di `tanya/uji-draf.json`): ibarat ≥6 kata, tertulis huruf demi huruf (harakat & tanda baca dinormalkan) di sumber yang diambil, tidak menyeberang matan→hasyiyah, tidak ganda; pemilik ucapan dari bagian halaman. Kalimat dibuang bila tanpa ibarat lolos, memuat angka yang tidak ada di ibaratnya, mengklaim ijmak/sepakat yang tidak tertulis, atau menyebut ulama yang tidak ada di ibarat/pemiliknya. Kalimat bersandar koleksi dipindah ke depan.
- **`/api/tanya/luar`** (uji & admin) mengembalikan ibarat Turath yang lolos dengan terjemah bertanda "disusun mesin dan belum ditashih"; kalimat draf tidak pernah tampil kepada pembaca sebelum disetujui. Simpanan `l4:`.
- **Draf** → D1 `tanya_draf` (+ `tanya_draf_kunci`), panel **Admin → Draf Tanya Kitab**: sunting kalimat/terjemah/frasa, buang ibarat, Setujui / Tolak / Cari ulang. Yang **disetujui** langsung menjawab pembaca (`drafDisetujui`, model `draf-tashih`), lalu dibukukan ke `tanya/peta/jawab/draf.txt` dengan `node alat/peta/draf-bank.mjs <ekspor.json>` (ekspor: `/api/admin/tanya-draf/ekspor`), periksa `node alat/peta/jawab.mjs --uji`, tandai "dibukukan".
- **Pekerjaan latar**: tiap ≤15 menit (saat halaman Tanya Kitab dibuka) satu pertanyaan `tanya_belum` (tepat=0) tanpa draf dikerjakan, berhenti bila panggilan model hari itu ≥ `DRAF_HARIAN` (baku 12); batas yang sama berlaku untuk `drafLatar`.
- **Saringan masukan** (`bukanPertanyaan`, `src/tanya-kunci.js`): pola pemindai celah (SQL injection, skrip) ditolak sebelum memakai AI, tidak dicatat, tidak dibuatkan draf. Antrean latar melewati pertanyaan yang sudah punya draf dan mencatat draf kosong bila sumbernya tidak ada, supaya tidak macet di satu pertanyaan.
- **Pembatas pengunjung**: aturan WAF zona (`/api/tanya*`, 50 permintaan/10 dtk per IP, tolak 10 dtk) untuk banjir; binding `LAJU` (10 pertanyaan ber-AI/menit per IP, jawaban baku tidak dihitung); `DRAF_PER_IP` (baku 4 draf/hari per IP). Panel admin tidak dibatasi.
- **Menyala** sejak 25 Des 2026: tabel dari `alat/migrasi/0001-tanya-draf.sql` sudah dibuat di D1, var `DRAF="1"`. Claude berbayar: pasang Secret `ANTHROPIC_API_KEY` dan var `MODEL_IBARAT="claude:claude-sonnet-5-6"` (±$0,06/pertanyaan; keputusan Teungku, 25 Des: Gemini dulu).
