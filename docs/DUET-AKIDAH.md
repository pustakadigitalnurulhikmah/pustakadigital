# TUGAS UNTUK CLAUDE DUET — Pohon Akidah dari Kifayatul Awam, sampai tayang

Pemberi tugas: Teungku Muhammad Iqbal. Laporan: bahasa Indonesia, singkat, tanpa emoji.
Repo: `pustakadigitalnurulhikmah/pustakadigital`. Tujuan: pembaca bertanya akidah di `/p/tanya` ("sifat wajib bagi Allah ada berapa") dan
mendapat jawaban lengkap yang sudah ditashih, dan pohonnya tampil di `/p/peta-ilmu`.

## 0. Baca dulu (urut)
`ESTAFET.md` (bagian "Terakhir dikerjakan") → `docs/POHON.md` (§1, §5, §6, §7) → `tanya/peta/SKEMA.md` → `docs/BRIEF-PENCERNA.md` → `docs/TASHIH-JAWABAN.md` (aturan di akhir).
Di BRIEF-PENCERNA, jalur `/mnt/...` dan larangan commit milik sesi lama: abaikan. Larangan menyentuh `src/` di BRIEF-ANTIGRAVITY tidak berlaku untuk tugas ini.
Skill yang membantu bila ada: `pustakadigital-situs`, `teks-arab`.

## 1. Cara kerja di repo
- Repo besar (±1,3 GB): `git clone --depth 1 --filter=blob:none --no-checkout`, lalu sparse-checkout tanpa `/flipbook/` dan `/ihya-cdn/`.
- Kerja di cabang `akidah`. Commit + push tiap tahap selesai, pesan berakhiran `[skip ci]`. Push ke `main` = situs terbit, jadi hanya sekali di Tahap 6.
- Jangan force-push. Sebelum menggabung, ambil `main` terbaru; agen lain (Claude chat, Antigravity) bisa ikut mengubahnya.
- Perbarui tabel Progres di bawah setiap berhenti, supaya putaran berikutnya langsung lanjut.

## 2. Bahan
`tanya/data/kifayatul-awam/p*.json`: 334 paragraf (id 00001–00335; 00291 memang tidak ada), ±82 ribu huruf terjemah. Baris: `[id, bab, sub, hal, arab, terjemah]`.
Kolom bab dan sub kosong, jadi `hal.py` akan menaruh semuanya di "Mukadimah". Buat peta bab dari rentang id berikut (di `alat/peta/`, jangan mengubah data kitab):

| id | isi |
|---|---|
| 00001–00009 | pembukaan pengarang |
| 00010–00014 | wajib mengetahui 50 akidah, dalil ijmali dan tafshili, taklid |
| 00015–00037 | hukum akal: wajib, mustahil, jaiz; ringkasan 50 akidah |
| 00038–00127 | sifat 1–6: wujud, qidam, baqa', mukhalafatu lil-hawadits, qiyamuhu bin-nafsi, wahdaniyah |
| 00128–00203 | sifat 7–13 (ma'ani): qudrah, iradah, 'ilmu, hayah, sama', bashar, kalam |
| 00204–00226 | sifat 14–20 (ma'nawiyah); tambahan takwin Maturidiyah |
| 00227–00259 | 20 sifat mustahil; ahwal dan i'tibarat; hitungan 13 sifat |
| 00260–00280 | jaiz bagi Allah, qadha dan qadar, perbuatan hamba, melihat Allah, mengutus rasul |
| 00281–00301 | keutamaan, mukjizat, jumlah rasul, sahabat, nasab, putra-putri Nabi |
| 00302–00317 | sifat wajib, mustahil, dan jaiz bagi rasul beserta dalilnya |
| 00318–00326 | penyempurna 50 akidah, telaga, syafaat, dosa besar, takabur, hasad, ghibah, namimah |
| 00327–00335 | iman, nasab, sifat fisik Nabi, penutup |

Batas rentang ditaksir dari kalimat pertama tiap paragraf; betulkan bila isinya berkata lain.

## 3. Keputusan rancangan (sudah ditetapkan)
- **Pohon tersendiri**, bukan cabang fikih. Di `kerangka.json` → `rubu` tambahkan `"akidah": ["tauhid","ilahiyat","nubuwwat","samiyyat"]`, dan kunci baru
  `"akar": {"fikih": ["ibadat","muamalat","munakahat","jinayat","pengantar"], "akidah": ["akidah"]}`. Bila ada kode yang membaca semua `rubu` sebagai fikih, saring lewat `akar`.
- **Inti dan cabang pokok** (id terkunci selamanya, jadi pakai persis; boleh menambah cabang bila teks menuntut):
  - `tauhid` (Dasar ilmu tauhid): `lima-puluh-akidah`, `dalil`, `taklid`, `hukum-akal`, `iman`
  - `ilahiyat` (Ketuhanan): `sifat-wajib`, `sifat-mustahil`, `sifat-jaiz`, `qadha-qadar`, `perbuatan-hamba`, `ruyatullah`, `quran`
  - `nubuwwat` (Kenabian): `sifat-wajib`, `sifat-mustahil`, `sifat-jaiz`, `jumlah-rasul`, `keutamaan`, `mukjizat`, `nabi-muhammad`, `sahabat`
  - `samiyyat` (Perkara akhirat dan yang mengiringinya): `telaga`, `syafaat`, `dosa-besar`
  - Tiap sifat = satu simpul, mis. `ilahiyat.sifat-wajib.qudrah`, dengan anak `.taalluq` dan `.dalil` bila isinya cukup. Pembukaan pengarang: `ulama.al-fudhali`.
- **Kitab**: kode `ka`, slug `kifayatul-awam`, peran `matan`, derajat 1,0, judul `Kifayatul Awam`, penulis `Muhammad al-Fudhali`; sampul dan url ambil dari halaman kitabnya di repo.
  Tambahkan `ka` juga ke `URUT` (`alat/peta/jawab.mjs`) dan `KITAB_URUT` (`src/tanya-peta.js`).
- **Nama tampil**: "Pohon Akidah Ahlus Sunnah" dan "Pohon Kifayatul Awam". Angka "Pohon Utama Fikih Syafi'i" tidak boleh ikut bertambah.
- **Tali ke fikih** hanya bila teks menunjukkannya. Hasad, ghibah, dan takabur cukup sebagaimana di kitab ini; pohon tasawuf menyusul.

## 4. Kehati-hatian khusus akidah
1. Hanya dari teks kitab. Bila kitab diam, pohon diam. Yang tidak yakin: `ragu: true`.
2. **Khilaf ditulis dengan nama pemegangnya**: wujud sebagai hal atau 'ain dzat (al-Asy'ari); 20 atau 13 sifat (ma'nawiyah, as-Sanusi); makna qadha dan qadar; cara turunnya Al-Qur'an; iman orang yang bertaklid; takwin (Maturidiyah).
   Pendapat Mu'tazilah: `q: mazhab-lain`. Jangan mengunggulkan satu pendapat kecuali kitab menyatakannya.
3. **Kalimat tentang kufur, bid'ah, dan fasik** (mis. 00124–00125) ditulis sebagai keterangan kitab, lengkap dengan syaratnya. Jangan memvonis orang atau kelompok masa kini.
   Doa buruk pengarang atas lawannya tidak dibawa ke butir atau jawaban.
4. Kalimat tentang Allah harus terhindar dari kesan jisim, arah, dan berbilang. Untuk ta'alluq, sebut jenisnya (shuluhi qadim, tanjizi qadim, tanjizi hadits) persis menurut kitab.
5. Istilah dijelaskan singkat bagi orang awam: jirim, 'aradh, hal, ta'alluq, tasalsul, daur.
6. Ejaan: shalat, wudhu; transliterasi tanpa titik; "shallallahu 'alaihi wa sallam". Ayat mengikuti Mushaf Standar Indonesia.

## 5. Tahap
1. **Cerna.** Empat inti, sesuai BRIEF-PENCERNA. `periksa.py` = 0 galat; setiap paragraf berisi akidah dirujuk minimal satu butir. Isi `ar` dan 2–6 `padanan` per simpul.
2. **Tashih butir.** Bandingkan SEMUA butir (bukan sampel) dengan kolom Arab paragrafnya. Setelah lulus: `--kunci-simpan`, lalu `hal.py`.
3. **Jawaban baku.** Tulis di `tanya/peta/jawab/jawab.txt` sesuai §6 POHON, sedikitnya 45 jawaban: 50 akidah; 20 sifat wajib; 20 mustahil; jaiz bagi Allah; pembagian nafsiyah, salbiyah, ma'ani, ma'nawiyah;
   tiap sifat (arti dan dalilnya); hukum akal; wajib, mustahil, jaiz bagi rasul; 25 rasul; ulul 'azmi; mukjizat; qadha dan qadar; perbuatan hamba; melihat Allah; Al-Qur'an kalam Allah; iman; taklid; syafaat; telaga; putra-putri Nabi; nasab Nabi; sahabat paling utama.
   Baris `~` memakai cara orang awam bertanya ("sifat 20", "Allah ada di mana" hanya bila butirnya benar-benar menjawab). Hati-hati frasa ganda: "sifat wajib" harus dibedakan antara Allah dan rasul.
4. **Tashih jawaban.** Cek tiap jawaban ke butir, lalu titik yang meragukan ke Hasyiyah al-Bajuri 'ala Kifayatil 'Awam, Tuhfatul Murid, dan Syarh Ummil Barahin (konektor Shamela atau Turath).
   Rujukan luar hanya untuk memastikan, bukan menambah isi. Hasilnya ditulis di `docs/TASHIH-AKIDAH.md` (tabel: simpul, sebelum, sesudah, sandaran dengan jilid/halaman yang benar-benar dibuka).
5. **Sambungkan mesin dan tampilan.**
   - `src/tanya.js` (jalan pintas hanya untuk bidang Fikih) dan `src/tanya-peta.js` → `cariDenganPeta` (menolak bidang selain Fikih): izinkan `Tauhid` masuk, dan hanya ke inti akidah; Fikih hanya ke inti fikih. Bidang lain tetap seperti sekarang.
   - `SIS_JAWAB_PETA`: tambah versi akidah (guru akidah Ahlus Sunnah wal Jama'ah, sumber Kifayatul Awam). Aturan "hanya dari butir" tetap.
   - `p/peta-ilmu.html` (`RUBU_NAMA`, judul, statistik, bagan), `p/daftar-kitab.html`, beranda, dan tombol "Lihat Pohon Kitab" di halaman Kifayatul Awam. Naikkan nomor versi aset dan `sw.js` yang disentuh.
   - Uji: tambah ≥50 soal akidah ke `tanya/uji-umum.json`; `node alat/peta/jawab.mjs --uji`, `bangun.py --uji-sqlite`, dan `node alat/peta/uji.mjs <peta.sql>` semuanya lulus, termasuk 114 soal fikih lama.
6. **Tayang.** Gabung `akidah` ke `main`, push, tunggu build (±4–10 menit).
   - Jawaban baku dan halaman pohon langsung hidup tanpa D1.
   - D1 dan vektor untuk pertanyaan di luar jawaban baku: muat **hanya baris baru** lewat konektor Cloudflare (akun `ef9c456ad479d3936e48136390d51140`, D1 `32c3ac27-b069-431f-b706-67d5e4aa9744`).
     Ambil dari hasil `bangun.py` baris `peta_kitab` kode `ka` serta simpul, butir, rujukan, dan tali milik inti akidah dan `ulama.al-fudhali`; buang DROP, CREATE, dan INDEX.
     Jangan menjalankan `peta.sql` penuh: isinya menghapus tabel yang sedang dipakai pembaca. Cocokkan jumlah baris sesudahnya.
   - Vektor dibangun sendiri oleh `otomatis()`; statusnya di `/api/tanya/peta`. Memakai jatah gratis Workers AI (10.000 neuron per hari), jadi jangan diulang-ulang.
   - Bila konektor Cloudflare tidak tersedia: tetap tayangkan bagian tanpa D1 dan catat "D1 belum" di Progres.
7. **Uji di situs asli** (tambah `&nc=<angka>` agar tidak kena cache): 10 soal akidah, 5 soal fikih lama, `/p/peta-ilmu` di layar HP dan PC. Bila fikih rusak, `git revert` commit gabungan, lalu perbaiki di cabang.
8. **Tutup.** Perbarui `ESTAFET.md` dan `docs/POHON.md` (§2, §3, titik lanjut: tasawuf dari Bidayatul Hidayah).

## 6. Wewenang
Teungku sudah meminta pekerjaan ini sampai tayang: menggabung ke `main` dan menambah baris D1 di atas tidak perlu ditanyakan lagi, asalkan semua uji Tahap 5 lulus.
Tanyakan dulu bila: harus menghapus atau mengubah data lama, mengubah id terkunci, memakai layanan berbayar, atau menemukan perbedaan akidah yang tidak dapat diputuskan dari kitab dan syarahnya.

## Progres
| Tahap | Status | Catatan |
|---|---|---|
| 1 Cerna | selesai (24 Des) | 4 inti + ulama.al-fudhali: 95 simpul, 305 butir; 333 dari 334 paragraf dirujuk (00001 basmalah saja); periksa.py 0 galat; peta bab di `alat/peta/bab.json` |
| 2 Tashih butir | selesai (24 Des) | 305 butir dibandingkan dengan kolom Arab; 2 diperbaiki (istilah hadits an-nafs, kalimat wali), 0 ragu; `--kunci-simpan` (1.394 id) dan `hal.py` dijalankan. Catatan Tahap 5: `ringkas.json` kini menjumlah akidah ke total, perlu dipisah per akar |
| 3 Jawaban baku | selesai (24 Des) | 54 jawaban baku akidah (+1 pengarang) di `jawab.txt`; `jawab.mjs --uji` 0 galat, 114/114 fikih tetap; total 162 jawaban |
| 4 Tashih jawaban | selesai (24 Des) | `docs/TASHIH-AKIDAH.md`; al-Bajuri, Tuhfatul Murid, Syarh Umm al-Barahin tidak ada di Shamela/Turath, dicocokkan ke al-'Adawi, an-Nafrawi, az-Zarkasyi, ar-Ramli, al-Qasthalani; 0 jawaban diubah |
| 5 Mesin dan tampilan | selesai (24 Des) | Mesin: `akarSimpul` (fikih/akidah) di `src/tanya-peta.js`, pencarian pohon disaring per akar, sistem jawab akidah tersendiri; 65 uji akidah ditambah (uji-umum 179/179, jawab 179/179, SQLite lulus). Tampilan: `ringkas.json` kini punya `akar` (fikih 1.299 simpul tetap, akidah 95), Peta Ilmu punya kartu Pohon Akidah Ahlus Sunnah (`?pohon=akidah`) dan Pohon Kifayatul Awam (`?kitab=ka`), beranda dan Koleksi ditambah dua kartu, tombol Lihat Pohon Kitab di halaman Kifayatul Awam (`a.js?v=54`). `sw.js` tidak perlu diubah (versi `?v=` lama dibuang sendiri). Uji dijalankan tanpa `npm install` (SDK diganti tiruan di luar repo) |
| 6 Tayang | selesai (24 Des) | Digabung ke `main` (commit 049dbf42, build sukses 07:57 UTC). D1: hanya baris baru dimuat lewat konektor Cloudflare (1 kitab, 99 simpul, 305 butir, 419 rujukan, 38 tali); jumlah sesudahnya cocok dengan `bangun.py` (5 / 1.410 / 9.053 / 11.178 / 1.072 / 42). Tujuh baris simpul lama hanya beda kolom `urut`/`bobot` (urutan inti dan ulama); sengaja tidak diubah karena di luar Wewenang dan tidak memengaruhi jawaban. Vektor dibangun sendiri oleh `otomatis()` |
| 7 Uji situs asli | selesai (24 Des) | 10 soal akidah lewat `/api/tanya/ringkas` (sifat 20, api membakar, mukjizat, taklid, melihat Allah, ulul azmi, sifat jaiz rasul, syafaat bagi pelaku dosa besar, perbuatan hamba, qidam): 9 tepat dengan simpul akidah; soal syafaat bagi pelaku dosa besar tidak dibahas Kifayatul Awam sehingga jawaban AI-nya lemah. 5 soal fikih (batal wudhu, nisab emas, rukun nikah, jamaah, jarak qashar) tetap ke pohon fikih; jawaban jarak qashar keliru karena jalur AI memilih simpul induk, sama dengan kode lama (bukan akibat akidah). Vektor peta dibangun ulang lewat `/api/tanya/oto` (8 bagian, 1.410 simpul). Peta Ilmu dicek di layar HP (500 px) dan PC: kartu, rincian, dan tombol Lihat Pohon Kitab berfungsi. Empat frasa awam yang luput ditambah ke jawaban baku (uji 183/183) |
| 8 Tutup | selesai (24 Des) | `ESTAFET.md` dan `docs/POHON.md` (§1, §2, §3, titik lanjut tasawuf dari Bidayatul Hidayah) diperbarui. Ringkasan: 95 simpul, 305 butir, 55 jawaban baku akidah, 2 butir diperbaiki saat tashih, 0 butir ragu, uji 183/183 |

## Laporan akhir
Jumlah simpul, butir, dan jawaban baku; hal yang diubah saat tashih; butir ragu; hasil uji; tautan untuk dilihat.
