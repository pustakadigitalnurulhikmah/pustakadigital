# Tugas Antigravity: menumbuhkan dan menyempurnakan Pohon Pengetahuan Tanya Kitab

Baca dulu: `docs/POHON.md`, `tanya/peta/SKEMA.md`, `docs/BRIEF-PENCERNA.md` (cara mencerna; jalur `/home/claude/...` dan `/mnt/...`
di sana milik sesi Claude, di laptop pakai folder kerja sendiri, mis. `_kerja/peta/`, dan jangan di-commit).

## Gambaran
Pohon = inti (tetap) → cabang pokok (tetap, `kerangka.json`) → cabang → cabang lagi, terus tumbuh setiap ada kitab baru.
Tumbuhnya tidak kaku, tetapi juga tidak bebas: setiap perubahan punya ibarat, punya alasan tertulis, dan bisa dibatalkan.
Jawaban situs disusun dari butir pohon; kutipan di bawah jawaban diambil persis dari paragraf rujukan butir. Jadi **makna butir harus tepat**.

## A. Menambah kitab baru (urutan disarankan)
1. **Minhaj ath-Thalibin** (`mn`, an-Nawawi, slug `minhajut-thalibin-jilid-1..4`, derajat 1,5): kitab tarjih; banyak butir `ashah/azhar/shahih/mazhab`.
2. **Fath al-Mu'in** (`fm`, slug `fathul-muin-jilid-1..2`, derajat 1,2): pegangan fatwa muta'akhkhirin.
3. Kitab non-fikih (akidah, tasawuf, nahwu) = pohon tersendiri dengan inti baru di `kerangka.json`, disambung ke fikih lewat tali.

Daftarkan kitab di `KITAB` (`alat/peta/periksa.py`). Untuk kitab berjilid, buat pemeriksa bisa membaca beberapa slug (mis. `'slug': [..]`),
dengan id paragraf diberi awalan jilid bila bentrok.

## B. Aturan tumbuh
- Masalah yang **sudah ada** simpulnya → tambah butir ke simpul itu (rujukan kitab baru). Jangan menulis ulang butir lama, jangan mengganti id terkunci.
- Rincian baru → simpul anak baru. Masalah baru → simpul baru di cabang yang tepat.
- Beda pendapat → butir `khilaf` dengan `q` yang tepat; pendapat lemah tetap disimpan sebagai cabang samping.
- `q`: `ashah/azhar/shahih/mutamad` (kuat), `qil` (wajh lemah), `qadim` (qaul qadim; bila kitab menyatakan fatwa atas qadim, pakai `mutamad`), `dhaif`, `mazhab-lain`.
- Bila kitab baru **menguatkan** pendapat yang di pohon tercatat lemah (atau sebaliknya): jangan ubah butir lama; tulis entri di `tanya/peta/ganti.json`
  (`tanggal, simpul, dari, ke, alasan, rujuk`) dengan ibarat tarjihnya. Tanpa ibarat tarjih = tidak ada penukaran.
- Satu simpul = satu masalah yang wajar ditanyakan orang. Tidak ada tambahan dari luar kitab: bila kitab diam, pohon diam.

## C. Menyempurnakan pohon (boleh, dengan batas)
- Tambah `padanan` (cara orang awam bertanya) dan `tali` yang hilang, terutama lintas inti (mis. `haid` ↔ `shalat`, `nikah.mahram` ↔ `wudhu.batal.sentuh`).
- Butir yang maknanya bisa disalahpahami boleh dirapikan kata-katanya **tanpa mengubah hukum**, catat di laporan.
- Simpul terlalu gemuk boleh dipecah menjadi anak; simpul kembar digabung. Id lama yang terkunci tetap ada (jadikan induk atau tali `sama`).
- Tandai `ragu: true` daripada menebak.

## D. Pemeriksaan wajib sebelum commit
1. `python3 alat/peta/periksa.py` = **0 galat**; lalu `--kunci-simpan`; lalu `python3 alat/peta/hal.py` (peta halaman untuk /p/peta-ilmu).
2. Cakupan: setiap paragraf berisi hukum di kitab baru dirujuk minimal satu butir.
3. Sampel tashih: ambil 20 butir acak dari kitab baru, cocokkan maknanya dengan teks Arab paragraf rujukan; tulis hasilnya di laporan.

## E. Batas
- Commit hanya `tanya/peta/`, `alat/peta/`, `docs/`. Jangan menyentuh `src/`, `wrangler.jsonc`, atau saklar `PETA`.
- Hemat: kerjakan per inti, periksa per bagian.
- Laporan singkat di `docs/LAPORAN-POHON.md` (tambahkan di atas): tanggal, kitab, simpul/butir baru, entri ganti.json, butir ragu, hasil sampel tashih.
