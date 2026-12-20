# Tugas: mencerna kitab menjadi peta pemahaman (Tanya Kitab, Pustaka Digital)

Anda mencerna bagian kitab fikih Syafi'i **Matan Taqrib** (Abu Syuja', kode `mt`) dan syarahnya **Fathul Qarib** (Ibnu Qasim al-Ghazzi, kode `fq`)
menjadi jaringan masalah ("peta pemahaman"). Peta ini dipakai situs untuk menyusun jawaban yang utuh seperti penjelasan guru,
sedangkan kutipan kitab ditampilkan terpisah apa adanya. Kesalahan di peta akan sampai ke pembaca sebagai jawaban, jadi **ketepatan di atas segalanya**.

Jangan memakai tool apa pun yang namanya diawali `mcp__hearthbot__`. Jangan commit/push git. Jangan mengubah berkas lain selain yang disebut di sini.

## Baca dulu
- `tanya/peta/SKEMA.md` — bentuk simpul, butir, tali, qaul (WAJIB diikuti).
- `tanya/peta/kerangka.json` — inti (tingkat 0) dan cabang pokok (tingkat 1) yang tetap. Pakai kunci itu persis.
- Teks masukan Anda (terjemah Indonesia, tiap paragraf diawali `[mt id]` atau `[fq id]`): lihat bagian "Bagian Anda" di bawah.
  Teks Arab paragraf yang sama ada di berkas `.ar.txt` pasangannya; buka hanya bila perlu memastikan istilah/makna (hemat).
  Pada fq, teks tebal `**(…)**` adalah lafaz matan Abu Syuja' yang sedang disyarah.

## Cara kerja
1. Baca bagian Anda dari awal sampai akhir, satu bab/cabang pokok setiap kali.
2. Untuk tiap masalah buat **simpul**. Id = `inti.cabang.masalah[.rincian]` (huruf kecil, a–z 0–9, tanda hubung; transliterasi istilah fikih baku, contoh
   `thaharah.wudhu.fardhu.niat`, `shalat.jamaah.syarat-makmum`, `muamalah.riba.barang-ribawi`). Induk harus ada (kerangka atau simpul Anda).
   Kedalaman sesuai kebutuhan: masalah pokok di tingkat 2, rinciannya di tingkat 3–4. Jangan memecah terlalu halus (satu simpul = satu masalah yang
   wajar ditanyakan orang), jangan pula menumpuk banyak masalah dalam satu simpul.
   Boleh menulis simpul dengan id cabang pokok kerangka (mis. `thaharah.wudhu`) untuk memberi takrif/gambaran umum.
3. Isi simpul:
   - `judul` (Indonesia), `ar` (istilah Arab tanpa harakat, dari teks), `padanan` 2–6 cara orang awam menanyakannya (bahasa sehari-hari, termasuk kasus
     yang lazim ditanyakan: "kentut saat shalat", "menyentuh istri batal wudhu?").
   - `butir`: satu gagasan per butir, ditulis dalam bahasa Indonesia baku yang jernih, seperti guru menjelaskan: hukum pokok, takrif, syarat, rukun,
     pengecualian, rincian, kadar/angka, khilaf, dalil, contoh. Jelaskan istilah singkat bila perlu. Sertakan semua kaitan yang ada di teks
     (syarat, pengecualian, kecuali bila …), jangan memotong hukum dari syaratnya.
   - Setiap butir WAJIB punya `r` (rujukan). Bila matan menyebut hukum dan fq menjelaskannya, satu butir merujuk **keduanya** (`mt` dan `fq`).
     `b` = potongan 4–40 kata yang disalin **persis** dari terjemah paragraf itu (salin, jangan ketik ulang; tanda `**` boleh dibuang; harus
     potongan yang bersambung). Pilih potongan yang benar-benar memuat isi butir.
   - `q`: isi bila teks menyebut derajat pendapat: `ashah`, `azhar`, `shahih`, `mutamad`; pendapat lemah dalam mazhab = `qil`/`dhaif`;
     pendapat mazhab lain = `mazhab-lain`. Kosongkan bila hukum biasa. Pendapat lemah tetap dicatat sebagai butir `khilaf` (jangan dihapus).
   - `ragu: true` pada butir yang Anda tidak yakin maknanya (lebih baik ditandai daripada salah).
   - `tali`: hubungan ke simpul lain bila teks menunjukkannya: `syarat`, `kecuali`, `khilaf`, `dalil`, `contoh`, `lihat`, `sebab`, `akibat`, `sama`
     (mis. hukum A "seperti" hukum B). Boleh menunjuk simpul di inti lain bila Anda yakin idnya (pakai kerangka); bila belum ada, cukup tali `lihat`
     ke cabang pokok kerangka.
4. Jangan menambah apa pun dari luar kedua kitab ini (dalil, pendapat, angka, contoh). Bila teks diam, peta juga diam.
   Ejaan: shalat, wudhu, qadha, transliterasi tanpa tanda diakritik; ﷺ ditulis "shallallahu 'alaihi wa sallam".
5. Cakupan: setiap paragraf mt dan fq yang berisi hukum harus dirujuk minimal oleh satu butir (paragraf peralihan murni boleh dilewati).

## Menulis dan memeriksa
- Tulis per cabang pokok ke `/home/claude/kerja/bagian/<inti>-NN.json` berbentuk `{"simpul":[...]}` (NN = 01, 02, … urut kitab).
- Periksa tiap bagian: `python3 alat/peta/periksa.py /home/claude/kerja/bagian/<inti>-NN.json`
  sampai **0 galat** (bukti yang tidak cocok: salin ulang potongan dari teks). Peringatan tali ke berkas lain boleh.
- Setelah satu inti selesai: `python3 alat/peta/gabung.py <inti> /home/claude/kerja/bagian/<inti>-*.json`
  lalu `python3 alat/peta/periksa.py tanya/peta/<inti>.json` (0 galat),
  lalu salin hasilnya: `cp tanya/peta/<inti>.json /mnt/project-files/.task-notes/cmsg_014pdtiAYEpBrLHMr919afjJRWNCk8frikSgEVk5fGVLLF/peta/`
- Cek cakupan: daftar id paragraf masukan yang belum dirujuk satu butir pun, lalu lengkapi yang berisi hukum.

## Laporan akhir (jawaban terakhir Anda, singkat)
Per inti: jumlah simpul, butir, paragraf mt/fq yang tidak dirujuk (dan alasannya), butir yang ditandai ragu, tali ke simpul di luar bagian Anda (id-nya).

## Contoh simpul
```json
{"id": "thaharah.wudhu.batal.sentuh", "judul": "Bersentuhan kulit laki-laki dan perempuan", "ar": "لمس الرجل المرأة",
 "padanan": ["menyentuh istri membatalkan wudhu", "bersalaman dengan perempuan batal wudhu", "tersentuh tangan istri"],
 "butir": [
  {"j": "batal", "t": "Bersentuhannya kulit laki-laki dengan kulit perempuan ajnabiyah (bukan mahram) membatalkan wudhu keduanya bila tanpa penghalang.",
   "r": [{"k": "mt", "p": "XXXX", "b": "…salinan persis…"}, {"k": "fq", "p": "XXXXX.X", "b": "…salinan persis…"}]},
  {"j": "kecuali", "t": "Menyentuh mahram tidak membatalkan wudhu.", "r": [{"k": "fq", "p": "XXXXX.X", "b": "…"}]}
 ],
 "tali": [{"j": "kecuali", "ke": "nikah.mahram"}]}
```
(id paragraf dan isi contoh hanya ilustrasi bentuk; isi yang sebenarnya harus dari teks.)
