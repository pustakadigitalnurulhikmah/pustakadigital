# Tashih jawaban baku bab thaharah (24 Des 2026, Claude Duet)

150 jawaban baru di `tanya/peta/jawab/thaharah.txt` (29 jawaban lama tetap di `jawab.txt`). Setiap jawaban ditulis dari butir `tanya/peta/thaharah.json`, lalu dibaca ulang terhadap kolom Arab paragraf rujukannya.
Temuan utama: sebagian butir Minhaj dan Fathul Mu'in memuat keterangan penerjemah (paragraf "Maksudnya", catatan kaki, atau tambahan dalam kurung) yang tidak ada di teks Arab. Keterangan seperti itu dikeluarkan dari jawaban, kecuali konversi ukuran (lihat bawah).

## Diluruskan terhadap teks Arab
| Simpul | Sebelumnya | Sesudah tashih | Sandaran |
|---|---|---|---|
| mandi.sebab.mani | mani suami yang keluar dari istri setelah mandi tidak mewajibkan mandi kecuali syahwat istri tertunaikan | dibuang; tidak ada di paragraf Arab | Fathul Mu'in hlm 89 |
| mandi.fardhu.niat | contoh lafaz "nawaitul ghusla ..." | dibuang; Arab hanya menyebut isi niat dan "tidak cukup niat mandi saja" | Fathul Mu'in hlm 91 |
| mandi.fardhu.meratakan | air berubah karena sabun; berkumur makruh ditinggalkan karena khilaf Abu Hanifah | sabun dan nama Abu Hanifah dibuang; tetap: perubahan besar merusak walau dari benda di badan; berkumur tidak wajib, makruh ditinggalkan | Fathul Mu'in hlm 93 |
| najis.kencing-bayi | belum berumur dua tahun | dibuang; Minhaj: belum makan selain susu | Minhaj hlm 47 |
| najis.bangkai | ikan kecil seperti teri | "ikan kecil" (al-shaghir) | Fathul Mu'in hlm 108 |
| tayamum.uzur | berpegang pada keterangan dokter yang adil; contoh wajah dan tangan | dibuang; Arab: 'udhw zhahir (anggota yang tampak) | Minhaj hlm 51 |
| wudhu.makruh | contoh uzur: udara sangat dingin, takut debu | "bila ada uzur" saja | Fathul Mu'in hlm 72 |
| wudhu.sunah.kumur-istinsyaq | mubalaghah makruh bagi yang berpuasa | disunahkan bagi yang tidak berpuasa (li-mufthir); kata makruh dibuang | Fathul Mu'in hlm 64 |
| wudhu.sunah.tiga-kali | menambah untuk mendinginkan badan tidak makruh | dibuang; tetap: makruh dengan niat wudhu, haram dari air wakaf | Fathul Mu'in |
| wudhu.sunah.muwalah, wudhu.sunah.dalk | khilaf Imam Malik | "ulama yang mewajibkannya" (Arab tidak menyebut nama) | Fathul Mu'in |
| wudhu.fardhu.kepala | pendapat al-Baghawi lemah | disebut apa adanya beserta riwayat Abu Hanifah; mazhab: cukup walau sedikit | Fathul Mu'in |
| wudhu.batal.ragu-hadas | syarat "bila biasa memperbarui wudhu" | dibuang; Minhaj: kebalikan keadaan sebelumnya (al-ashah) | Minhaj |
| wudhu.batal.keluar-dua-jalan.insidad | lubang di bawah pusar | "di bawah mi'dah, yang dijelaskan sebagai pusar" | Minhaj |
| haid.istihadhah.mubtadaah-mumayyizah | urutan kekuatan warna darah | dibuang; tidak ada di Minhaj | Minhaj hlm 63 |
| najis.ruthubah-alaqah | cairan yang "terjangkau zakar" | cairan putih dari bagian dalam yang tidak wajib dibasuh | Fathul Mu'in |
| hadas-larangan.haid.istimta | haram tanpa penghalang walau tanpa syahwat; dengan kain tidak haram | Fathul Mu'in hanya menyebut mubasyarah (bersentuhan kulit) antara pusar dan lutut | Fathul Mu'in |
| hadas-larangan.mushaf.adab | haram menulis dengan huruf Latin karena mengubah lafaz | alasan dibuang; huruf 'ajam, seperti Latin | Fathul Mu'in hlm 87 |
| bejana.tambalan | bila ragu besar-kecilnya, hukum asalnya boleh | dibuang; besar-kecil menurut 'urf (Fathul Qarib) | Minhaj hlm 22 |
| air.mengalir | qaul qadim dipilih al-Ghazali dan ar-Ruyani | Arab: qaul qadim = mazhab Malik; banyak ulama mazhab memilih pendapat Malik | Fathul Mu'in |

## Dicek dan sesuai teks Arab
Hadis al-Humaidi tentang siwak (dua rakaat dengan siwak lebih utama dari tujuh puluh), doa sesudah wudhu (Muslim, at-Tirmidzi, al-Hakim) dan surah al-Qadr tiga kali, "bismillahi awwalahu wa akhirahu", bacaan an-Nisa' 64 dan 110 untuk shalat wudhu, doa masuk dan keluar kakus serta doa sesudah istinja, usia haid dan selisih enam belas hari, isi niat mandi, ketentuan sisa minum hewan (termasuk kucing), bangkai hewan tak berdarah (kalajengking, cicak; kecuali kepiting dan katak), siwak bagi orang berpuasa, larangan terhadap mushaf, muntah, nifas, khilaf Malik dan Dawud tentang anjing, Imam Ahmad tentang basmalah.

## Perlu diputuskan Teungku
1. **Konversi ukuran dari keterangan penerjemah, bukan dari teks Arab**: dua qullah sekitar 204 dan 216 liter serta catatan Syekh Wahbah az-Zuhaili 270 liter (air.qullah); penutup dua pertiga hasta sekitar 30 cm dan jarak tiga hasta sekitar 1,4 m (istinja.kiblat). Dipertahankan mengikuti kebiasaan jawab.txt (88 km qashar, 85 gram nisab). Bila Teungku ingin hanya ukuran kitab, kalimat konversi dihapus.
2. **Dibuang karena tidak ada di kitab koleksi, tetapi benar menurut syarah luar**: syarat "belum berumur dua tahun" pada kencing bayi, "keterangan dokter yang adil" pada tayamum karena sakit, syarat "biasa memperbarui wudhu" pada ragu urutan wudhu dan hadas, urutan kekuatan warna darah istihadhah. Bisa dikembalikan sebagai keterangan `luar:` (POHON §8) setelah ibaratnya dicari di Tuhfah, Nihayah, atau I'anatut Thalibin.
3. **Khilaf yang ditulis keduanya**: bejana bersepuh (Fathul Qarib haram bila sepuhannya menghasilkan emas atau perak ketika dipanaskan; Minhaj halal menurut al-ashah); air musyammas, siwak setelah zawal bagi yang berpuasa, dan menghadap matahari-bulan ketika buang hajat (matan makruh; an-Nawawi tidak); buang air di air sedikit (matan makruh; an-Nawawi haram); satu basuhan untuk najis dan mandi (Fathul Qarib membedakan najis hukmiyyah dan 'ainiyyah; Minhaj dan Fathul Mu'in cukup satu); jabirah di anggota tayamum (ar-Raudhah vs al-Majmu'); istimta' dengan istri haid (antara pusar dan lutut; an-Nawawi dalam at-Tahqiq: hanya jimak yang haram).
4. **Contoh dari penulis jawaban, bukan dari kitab**: tisu sebagai benda pengganti batu istinja, sabun sebagai contoh "bahan lain" yang tidak bisa menggantikan debu pada najis anjing. Keduanya penerapan kaidah butir.

## Simpul yang dilewati
Tidak ada. Semua 179 simpul thaharah kini berjawaban; simpul yang isinya sempit (mis. khuf.masa.ragu, tayamum.faqid-thahurain, najis.susu-hewan) diberi jawaban pendek.

## Hasil uji
- `node alat/peta/jawab.mjs --uji`: 313 jawaban baku, 0 galat; uji frasa 354/354 (186 soal lama + 168 soal baru).
- `node alat/peta/uji.mjs` (jalur Worker, tanpa AI dan jaringan): 354/354 simpul tepat, langsung baku, bersandar kutipan; kode mentah 0.
- Kunci simpanan dinaikkan: `/api/tanya/c16` dan `/api/tanya/r21` (src/tanya.js), supaya pertanyaan yang dulu dijawab dari butir langsung menerima jawaban baku setelah tayang.

# Tashih kedua (24 Des 2026, Claude chat)

150 jawaban dibaca ulang satu per satu terhadap kolom Arab paragraf rujukannya.

## Hukum atau batasannya diluruskan
| Simpul | Perbaikan | Sandaran |
|---|---|---|
| khuf.berlapis | mengusap khuf luar sah hanya bila khuf dalam tidak layak diusap; sebelumnya mutlak dan bertabrakan dengan hukum jurmuq | Fathul Qarib; Mughnil Muhtaj 1/209 |
| khuf.masa | masa dihitung sejak selesainya hadas, bukan sejak hadas mulai; bermukim "sebelum lewat sehari semalam" | Fathul Qarib |
| istinja.kiblat | bangunan yang tidak disediakan untuk buang hajat sama dengan tempat terbuka | Fathul Qarib, Fathul Mu'in |
| air.mustamal | syarat tidak berubah dan tidak bertambah berat ialah syarat tetap suci, bukan syarat menjadi musta'mal | Fathul Qarib |
| air.berubah | daun yang dilempar: bila lalu hancur (thumma tafattata) | Fathul Mu'in |
| najis.dimaafkan.hewan-tak-berdarah | yang menajiskan ialah melempar bangkainya; melempar yang hidup tidak berpengaruh | Fathul Mu'in |
| mandi.sebab.wiladah | "tanpa darah" menjadi "tanpa cairan sama sekali" (bila balal); khilafnya hanya di situ. Juga di haid.nifas | Fathul Qarib, Minhaj, Fathul Mu'in |
| wudhu.batal.keluar-dua-jalan.insidad | lubang di atas pusar tidak membatalkan "walaupun jalan aslinya tersumbat" | Minhaj |
| siwak | ditambah pilihan an-Nawawi: jari sendiri yang kasar mencukupi | Fathul Mu'in |
| wudhu.sunah.kepala | penutup kepala lain (wa nahwiha), seperti kerudung | Fathul Qarib |
| najis.dimaafkan.lumpur-jalan | ditambah fatwa Ibnu Hajar tentang jalan tak berlumpur yang terkena hujan | Fathul Mu'in |

## Keterangan penerjemah yang masih tersisa
- Dibuang: alasan "dinding sumur tetap najis" dan "sampai diduga kuat bulunya keluar" (air.menyucikan-air-najis), contoh musim hujan dan lengan baju (lumpur-jalan), alasan niat "mandi" saja (mandi.fardhu.niat), "bisa melukai gusi" (siwak.cara).
- Benar tetapi tidak ada di kitab koleksi, kini bersandar syarah (`luar:`): jiryah, jari orang lain, siwak memanjang (I'anatut Thalibin 1/44, 1/58, 1/56), mencuci mani sunah (Nihayatul Muhtaj 1/244), arti "mukim" pada qadha tayamum (as-Siraj al-Wahhaj 30).

## Frasa dicabut (tidak dijawab oleh jawabannya)
"operasi caesar wajib mandi", "ulat buah termakan", "wudhu pakai sepatu" (di simpul kaki).

Keputusan Teungku (24 Des 2026) atas empat titik di atas: ikut saran. Nomor 1, 3, 4 dipertahankan; nomor 2 dikembalikan sebagai `luar:` dari as-Siraj al-Wahhaj (hlm 24 kencing bayi, 26 dokter adil, 13 kebiasaan memperbarui wudhu, 32 urutan kekuatan darah). Kunci simpanan c17/r22.
