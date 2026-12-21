# Laporan Penumbuhan Pohon Pengetahuan Tanya Kitab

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
