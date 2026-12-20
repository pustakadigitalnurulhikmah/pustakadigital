# Peta Pemahaman Tanya Kitab

Peta pemahaman adalah jaringan masalah yang dicerna dari kitab, dipakai Tanya Kitab untuk menyusun **jawaban atas**.
Kutipan di bawah jawaban tetap diambil persis dari `tanya/data/<kitab>/pNNN.json`, tidak pernah dari peta.

## 1. Bentuk

Sumber kebenaran: berkas JSON di `tanya/peta/<inti>.json` (satu berkas per inti, berisi simpul dari semua kitab).
`alat/peta/periksa.py` memeriksanya, `alat/peta/bangun.py` mengubahnya menjadi SQL untuk D1.

### Simpul
```json
{
  "id": "thaharah.wudhu.batal.sentuh",
  "judul": "Bersentuhan kulit laki-laki dan perempuan",
  "ar": "لمس الرجل المرأة",
  "padanan": ["menyentuh istri batal wudhu", "salaman dengan perempuan"],
  "butir": [ ... ],
  "tali": [ {"j": "kecuali", "ke": "nikah.mahram"} ]
}
```
- **id** = kunci tetap, jalur bertitik: `inti.cabang.masalah[.cabang…]`, huruf kecil a–z, angka, tanda hubung. Induk = id tanpa ruas terakhir (pohon).
  Istilah baku fikih (transliterasi), bukan judul khas satu kitab, supaya kitab lain menempel ke kunci yang sama.
- **Inti** (tingkat 0) dan cabang pokok (tingkat 1) ada di `kerangka.json`. Inti tidak pernah berganti.
- **padanan**: cara orang awam bertanya (untuk pencarian), bukan isi hukum.

### Butir (satu gagasan, wajib beribarat)
```json
{"j": "hukum", "t": "Menyentuh kulit perempuan ajnabiyah tanpa penghalang membatalkan wudhu.",
 "r": [{"k": "mt", "p": "0031", "b": "bersentuhannya kulit laki-laki dengan kulit perempuan"},
       {"k": "fq", "p": "00104.2", "b": "…salinan persis dari terjemah…"}],
 "q": "mutamad"}
```
- **j** (jenis): `takrif hukum rukun syarat wajib sunah makruh haram batal kecuali tafsil kadar cara khilaf dalil contoh hikmah catatan sejarah`.
- **t**: penjelasan dalam bahasa Indonesia baku, setia pada kitab, tanpa tambahan dari luar kitab.
- **r** (rujukan): minimal satu. `k` = kode kitab (`mt` Matan Taqrib, `fq` Fathul Qarib, kitab lain: lihat `KITAB` di periksa.py), `p` = id paragraf,
  `b` = bukti 4–40 kata yang disalin **persis** dari terjemah paragraf itu (tanda `**` dibuang). Bukti diperiksa mesin; yang tidak cocok ditolak.
- **q** (derajat pendapat, opsional): `mutamad` (default), `ashah`, `azhar`, `shahih`, `qil` (wajh lemah dalam mazhab), `qadim` (qaul qadim asy-Syafi'i; umumnya tidak difatwakan, kecuali masalah yang dikecualikan ulama), `dhaif`, `mazhab-lain`.
- **ragu**: `true` bila pencerna tidak yakin. Butir ragu disimpan tetapi **tidak dimuat** ke D1 dan tidak dipakai menjawab.

### Tali (hubungan antarsimpul)
`j`: `syarat kecuali khilaf dalil contoh lihat sebab akibat sama` ; `ke`: id simpul tujuan ; `r` opsional (rujukan seperti butir).
Hubungan "disyarah oleh" tidak ditulis sebagai tali: satu butir yang merujuk `mt` dan `fq` sekaligus sudah mengikat matan dengan syarahnya,
dan `peta_kitab.syarah_dari` mencatat bahwa fq adalah syarah mt.

## 2. Tumbuh: menambah kitab baru

1. Daftarkan kitab di `KITAB` (periksa.py): kode, slug di `tanya/data`, peran (`matan`/`syarah`/`hasyiyah`/`mandiri`), `syarah_dari`, `derajat`.
2. Cerna per inti. Pencerna diberi daftar id yang sudah ada untuk inti itu (`python3 alat/peta/periksa.py --kunci thaharah`).
   - Masalah yang sudah ada → **tambahkan butir** ke simpul itu (rujukan kitab baru). Jangan menulis ulang butir lama.
   - Rincian baru → **cabang baru** di bawah simpul yang ada.
   - Kitab baru berbeda pendapat → butir `j: khilaf` dengan `q` yang sesuai, ditambah tali `khilaf` bila menyangkut simpul lain.
3. `python3 alat/peta/periksa.py` harus lulus: semua bukti cocok, semua induk ada, **tidak ada id lama yang hilang** (dibandingkan `kunci-terkunci.txt`).
4. `python3 alat/peta/bangun.py > /tmp/peta.sql`, muat ke D1, lalu bangun vektor simpul: `/api/tanya/peta?vektor=0..` (lihat src/tanya-peta.js).
5. Setelah lulus, jalankan `periksa.py --kunci-simpan` supaya id baru ikut dikunci.

Menggabung simpul yang ternyata sama: simpul lama tetap ada, butirnya dipindah ke simpul tujuan, dan simpul lama diberi `"alih": "<id tujuan>"`
(jalan pintas, bukan dihapus), supaya rujukan lama tidak putus.

## 3. Bobot dan penukaran posisi cabang

Cabang boleh bertukar posisi bila muncul cabang yang lebih kuat, tetapi hanya lewat aturan tertulis, bukan otomatis karena kitab baru datang.

- **Bobot butir** = derajat kitab rujukan tertinggi × faktor qaul. Derajat kitab (`KITAB.derajat`): matan pokok 1,0; syarah 1,0;
  kitab tarjih mazhab (Minhaj, Raudhah: an-Nawawi/ar-Rafi'i) 1,5; Tuhfah/Nihayah 1,4; kitab pegangan fatwa muta'akhkhirin (Fath al-Mu'in) 1,2; hasyiyah 0,9; kitab umum 0,6.
  Faktor qaul: mutamad/ashah/azhar/shahih 1,0; qil 0,4; qadim 0,4; dhaif 0,2; mazhab-lain 0,3.
- **Bobot simpul** = jumlah bobot butirnya + ½ × bobot anak-anaknya (dihitung bangun.py).
- **Posisi**: di antara saudara, simpul `utama` diurutkan menurut bobot; simpul/butir berqaul lemah menjadi **cabang samping** (`samping: true`), tetap disimpan, tidak dihapus.
- **Penukaran** (cabang samping menjadi utama, atau sebaliknya; atau urutan pendapat yang dikedepankan berubah) hanya bila:
  1. bobot cabang baru lebih tinggi **dan** ada ibarat yang menyatakan tarjih itu (misalnya "al-ashah", "al-mu'tamad", "wal-fatwa 'ala");
  2. ditulis di `tanya/peta/ganti.json`: `{"tanggal","simpul","dari","ke","alasan","rujuk":[...]}`;
  3. bisa dibatalkan dengan menghapus entri itu lalu membangun ulang. Inti tidak pernah ikut ditukar.
- Untuk uji dua kitab (mt, fq) kolom dan aturannya sudah ada; belum ada penukaran.

## 4. D1

`peta_kitab(kode, slug, peran, syarah_dari, derajat)` · `peta_simpul(id, induk, tingkat, judul, ar, padanan, bobot, samping, alih, urut)` ·
`peta_butir(id, simpul, urut, jenis, teks, qaul, bobot)` · `peta_rujuk(butir, simpul, kode, slug, pid, bukti)` ·
`peta_tali(dari, jenis, ke)` · `peta_ganti(tanggal, simpul, dari, ke, alasan)`.
Vektor simpul (bge-m3, 1 bit) di KV `peta-b` (lihat src/tanya-peta.js). Saklar: var `PETA` = "1" (produksi), atau `&peta=1` untuk uji.

## 5. Menjawab

1. Pencarian lama berjalan (pahami pertanyaan → paragraf). Paragraf mt/fq yang terpilih memberi suara ke simpul yang merujuknya,
   ditambah kemiripan vektor pertanyaan dengan simpul.
2. 1–3 simpul terbaik + anak-anaknya + tujuan talinya diambil dari D1.
3. Penulis AI menyusun jawaban **hanya dari butir** (tiap kalimat menyebut nomor butir); kalimat tanpa butir dibuang mesin, lalu diperiksa AI kedua.
   Bila AI tidak tersedia, butir simpul utama ditampilkan apa adanya.
4. Kutipan di bawah = paragraf persis dari rujukan butir yang dipakai (mt dan fq), lalu kutipan kitab lain dari alur lama.
