# Tashih pohon tasawuf (Bidayatul Hidayah)

## Tahap 2: tashih butir (25 Des 2026, Claude Duet)

Semua 715 butir hasil cerna dibandingkan dengan teks Arab paragraf rujukannya (bukan sampel), oleh pemeriksa yang berbeda dari pencerna.
Hasil: 124 butir diubah, 5 butir ditambah (pecahan atau syarat yang terlewat), jadi 720 butir; 0 ragu; `periksa.py` 0 galat; `--kunci-simpan` 1.552 id; `hal.py` dijalankan (fikih tetap 1.299 simpul, akidah 95, tasawuf 158).

Pola perubahan utama:
- Label diturunkan bila Arabnya tidak tegas: «عليك»/«فعليك» bukan wajib (00038, 00127, 00291, 00365); label `wajib`/`haram` yang tersisa semuanya berlafaz tegas (واجب، يجب، فريضة، حرام، من أمهات الكبائر، معصية كبيرة).
- Tambahan penerjemah yang tidak ada di Arab dibuang dari butir: "(pahala)" pada «خمس يفطرن الصائم» (00228) dan «فلا جمعة له» (00216), "(tanpa sebab)" (00107), "(untuk maksiat)" (00229), "seperti hendak menyerang" (00448).
- Penyandaran: hadis Mu'adz (00338–00352) dituturkan sebagai "Nabi menuturkan …"; khabar ghibah dan tiga puluh zina (00258) dan khabar memerdekakan delapan budak (00105) ditulis sebagai riwayat yang dibawakan kitab; 00406, 00414 bukan hadis.
- Kalimat keras dibatasi pada pemiliknya: gambaran 00427–00428 kembali kepada «متفقهة الزمان» pada zaman pengarang, bukan kenalan secara umum; 00272 dibetulkan subjeknya (ulama su').
- Syarat yang terlewat dipulihkan: 00112, 00116, 00117, 00211 (puasa Jumat disertai Kamis atau Sabtu), 00214 (tahiyat masjid saat khutbah).

Titik adab kitab yang berbeda dari fikih mazhab (pohon mengikuti kitab, dicatat untuk Teungku):
- Doa anggota wudhu dan mengusap tengkuk dianjurkan (00049–00055, 00052); an-Nawawi tidak menganggapnya sunah.
- Tujuh makruh wudhu (00056): berbicara dan bejana kuningan, dalam mazhab umumnya tidak sampai makruh.
- Larangan menghadap kiblat saat buang hajat disebut dalam rangkaian adab di padang terbuka, tanpa rincian bangunan (00037).
- Empat rakaat sebelum Zuhur dan sebelum Ashar disebut sunah muakkad (00131, 00133).
- Makmum tidak mengangkat tangan saat qunut (00206); pohon fikih (ash-shahih) menganjurkannya: tali `khilaf` ke `shalat.sunah.qunut`.
- Harta orang yang mayoritas hartanya haram dan harta penguasa disebut haram (00291–00292); Fath al-Mu'in menukil an-Nawawi: makruh. Tali `khilaf` ke `shayd.makanan.mata-pencaharian`.
- Larangan bercanda mutlak (00285); batas aurat pusar sampai lutut tanpa rincian wanita di 00167 (ketentuan wanita di 00186).

Kesalahan terjemah kitab (data tidak diubah, butir mengikuti Arab): 00011 (ويل sekali dan seribu kali), 00109 (راتبة bukan sunah rawatib istilah fikih), 00228/00216/00229 (tambahan kurung), 00285 (التصارم), 00288 (يبطل الحفظ), 00349 (نشطا), 00365 (فعليك), 00405 (يتسلى/يبتلى), 00448. Rinciannya di lampiran.

## Lampiran: catatan tashih per bagian

### Bagian 1: mukadimah, bangun tidur, buang hajat, bersuci (00003–00071) dan ulama.al-ghazali

Diperiksa seluruhnya terhadap teks Arab (bagian1.ar.txt, simpul penutup terhadap bagian6.ar.txt):
ketaatan-01.json 27 simpul / 130 butir; ulama-bh.json 2 simpul / 9 butir. Jumlah: 139 butir, 10 diubah, 0 ragu.
periksa.py: 0 galat (peringatan hanya tali ke simpul di luar berkas; semua tujuan tali ada di repo, periksa.py penuh = 0 peringatan).
Cakupan: semua paragraf bagian 1 tetap dirujuk.

#### Perubahan

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| ketaatan.buang-hajat.istinja | 4 | j `wajib`: "wajib memakai tiga batu…" | j `cara`: "hendaklah memakai tiga batu…" | 00038 «فَعَلَيْكَ أَنْ تَسْتَعْمِلَ ثَلَاثَةَ أَحْجَارٍ»: عليك bukan lafaz wajib yang tegas (terjemah "wajib atasmu" lebih keras). Butir 5 (الإنقاء واجب، الإيتار مستحب) tetap, lafaznya tegas. |
| ketaatan.buang-hajat.tempat | 4 | "Jangan menghadap kiblat dan jangan membelakanginya ketika buang hajat" (mutlak) | ditambah: larangan disebut dalam rangkaian adab yang dibuka dengan keadaan di padang terbuka; kitab tidak merinci keadaan di dalam bangunan | 00037 «وَلَا تَسْتَقْبِلِ الْقِبْلَةَ وَلَا تَسْتَدْبِرْهَا» bersambung (و) dengan 00036 «وَإِنْ كُنْتَ فِي الصَّحْرَاۤءِ…»; j `cara` tetap (bentuk لا adab, bukan حرام) |
| ketaatan.niat-ilmu.ilmu-tanpa-amal | 5 | "celakalah orang bodoh karena tidak mau belajar walau sekali… tidak mengamalkan… seribu kali" | "celaka sekali bagi orang bodoh karena tidak belajar, dan celaka seribu kali bagi orang alim karena tidak mengamalkan ilmunya" | 00011 «فَوَيْلٌ لِلْجَاهِلِ… مَرَّةً وَاحِدَةً، وَوَيْلٌ لِلْعَالِمِ… أَلْفَ مَرَّةٍ»: bilangan menerangkan ويل (bandingan), bukan belajar/beramal; "tidak mau" tidak ada (لم يتعلم) |
| ketaatan.niat-ilmu.ilmu-tanpa-amal | 3 | "Nabi senantiasa berdoa…" (tanpa penyandaran) | "Kitab ini membawakan hadis bahwa Nabi … biasa berdoa…"; dilengkapi "doa yang tidak didengar" | 00009 «وَكَانَ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ يَقُوْلُ…» (aturan hadis) |
| ketaatan.niat-ilmu.tiga-golongan | 2 | tanpa "urusannya tergantung kehendak Allah" | ditambah | 00013 «وَبَقِيَ أَمْرُهُ فِيْ خَطَرِ الْمَشِيْۤئَةِ» (bagian dari hukum golongan kedua yang terlewat) |
| ketaatan.bersuci.wudhu.fardu | 3 | "Niat tidak boleh terlepas…" | "Niat tidak sepatutnya terlepas sebelum membasuh wajah, karena bila terlepas sebelum itu wudhu tidak sah" | 00044 «وَلَا يَنْبَغِيْ أَنْ تَعْزُبَ نِيَّتُكَ قَبْلَ غَسْلِ الْوَجْهِ فَلَا يَصِحُّ وُضُوْۤؤُكَ»: lafaz larangannya لا ينبغي; j `syarat` tetap karena akibatnya tegas «فَلَا يَصِحُّ» |
| ketaatan.bersuci.wudhu.doa | 1 | "Sebelum berwudhu dibaca…" | "Ketika duduk hendak berwudhu dibaca…" | 00042 «ثُمَّ اجْلِسْ لِلْوُضُوْۤءِ… وَقُلْ» |
| ketaatan.bersuci.wudhu.doa | 10 | doa kaki kiri tanpa keterangan waktu | ditambah "pada hari ketika kaki orang-orang munafik dan musyrik tergelincir" | 00053 «يَوْمَ تَزِلُّ أَقْدَامُ الْمُنَافِقِيْنَ وَالْمُشْرِكِيْنَ» |
| ulama.al-ghazali.penutup | 4 | daftar pertanyaan nafsu tidak lengkap, sapaan langsung | dibingkai "Imam al-Ghazali mengingatkan"; dilengkapi majelis ulama, menteri, pemberian | 00451 «فِيْ مَحَافِلِ الْعُلَمَاۤءِ… الْأُمَرَاۤءِ وَالْوُزَرَاۤءِ… الصِّلَةِ وَالْأَرْزَاقِ» |

#### Butir yang dicek khusus dan dibiarkan

- Doa anggota wudhu (00042–00054, doa butir 1–11): isi tiap doa sesuai Arab dan anggotanya benar (tangan kanan/kiri, kepala, telinga, tengkuk, kaki kanan/kiri, setelah wudhu). Kitab tidak menyandarkan doa ini kepada Nabi; butir juga tidak.
- 00055 (doa butir 12): keutamaan membaca doa wudhu ditulis "Menurut kitab ini", tidak sebagai sabda, sesuai Arab (tanpa قال). Subjek "senantiasa bertasbih" = wudhunya (فَلَمْ يَزَلْ يُسَبِّحُ…), benar.
- Mengusap tengkuk (00052, tata-cara butir 10, doa butir 9): «ثُمَّ امْسَحْ رَقَبَتَكَ» memang perintah kitab; j `sunah` dipertahankan sebagai adab kitab. Titik fikih: dalam mazhab Syafi'i an-Nawawi tidak menganggapnya sunah (ar-Rafi'i menganggapnya sunah). Perlu dicatat di laporan, tidak ditulis di pohon.
- Tujuh makruh wudhu (00056): j `makruh` sah karena lafaz tegas «فَهٰذِهِ السَّبْعَةُ مَكْرُوْهَةٌ فِي الْوُضُوْۤءِ»; ketujuh butir (2–8) lengkap dan berurutan. Titik fikih: berbicara di tengah wudhu dan bejana kuningan dalam fikih mazhab umumnya tidak sampai makruh; air musyammas makruh dengan syarat tertentu. Pohon mengikuti kitab.
- Tiga label wajib: 00038 butir 4 diturunkan (lihat tabel); 00038 butir 5 «وَالْإِنْقَاۤءُ وَاجِبٌ» dan 00047 butir 6 «وَيَجِبُ إِيْصَالُ الْمَاۤءِ…» tetap wajib (lafaz tegas).
- Larangan menghadap kiblat (00037): lihat tabel. Titik fikih: dalam mazhab Syafi'i larangan ini haram di tempat terbuka tanpa penghalang dan tidak haram di dalam bangunan yang disiapkan; kitab tidak merinci. Tali `lihat` ke `thaharah.istinja.kiblat` sudah ada.
- Menyentuh kemaluan setelah wudhu dalam mandi (00060, mandi butir 5, j `batal`): «فَإِنْ أَصَابَتْهُ يَدُكَ فَأَعِدِ الْوُضُوْۤءَ», akibat batal tegas; dibiarkan.
- Hadis: semua butir `dalil` memakai "Kitab ini membawakan hadis…", tidak ada kata sahih/hasan/dhaif. Ucapan yang tidak disandarkan kepada Nabi (00011 ويل…، 00041 «صلاة بسواك أفضل من سبعين صلاة»، 00049 «فإن الحلية في الجنة…»، 00055، 00056 al-Walahan) tidak ditulis sebagai hadis.
- Kalimat keras: golongan ketiga dan ulama su' (00014–00017) ditulis sebagai gambaran/nasihat kitab dan hadis yang dibawakan kitab, tidak diarahkan kepada orang masa kini.

#### Kesalahan terjemah kitab (data tidak diubah)

| id | Arab | terjemah | seharusnya |
|---|---|---|---|
| 00011 | فَوَيْلٌ لِلْجَاهِلِ حَيْثُ لَمْ يَتَعَلَّمْ مَرَّةً وَاحِدَةً، وَوَيْلٌ لِلْعَالِمِ حَيْثُ لَمْ يَعْمَلْ بِمَا عَلِمَ أَلْفَ مَرَّةٍ | Celakalah orang bodoh karena tidak mau belajar walau sekali, dan celakalah orang alim karena tidak mengamalkan apa yang ia ketahui seribu kali | Celaka sekali bagi orang bodoh karena ia tidak belajar, dan celaka seribu kali bagi orang alim karena ia tidak mengamalkan apa yang ia ketahui |
| 00038 (catatan, bukan salah berat) | فَعَلَيْكَ أَنْ تَسْتَعْمِلَ ثَلَاثَةَ أَحْجَارٍ | wajib atasmu menggunakan tiga batu | hendaklah engkau / engkau harus menggunakan tiga batu (kata "wajib" tidak ada dalam lafaz) |

#### Butir ragu

Tidak ada. (Satu-satunya yang sempat dipertimbangkan: 00011, makna bilangan; dipastikan dengan susunan kalimat yang sejajar «مَرَّةً وَاحِدَةً … أَلْفَ مَرَّةٍ» yang menerangkan ويل.)

### Bagian 2: masjid, waktu, tidur (00073–00165)

Diperiksa: 27 simpul, 131 butir semula (sekarang 132 karena satu butir dipecah), semua terhadap teks Arab paragraf rujukannya.
Diubah: 18 butir (17 diubah, 1 dipecah menjadi 2) + 1 tali ditambah. Ragu: 0.
`periksa.py`: 0 galat, 14 peringatan (semua tali `lihat` ke simpul fikih/itikaf yang ada di `ids.txt` tetapi belum ada di cabang ini).

#### Perubahan

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| ketaatan.masjid.tahiyat | 1 | al-baqiyat ash-shalihat (subhanallah, walhamdulillah, …) tiga kali | al-baqiyat ash-shalihat tiga kali; rincian lafaz dinyatakan berasal dari terjemah | Arab hanya «كفتك الباقيات الصالحات ثلاثا», tanpa rincian lafaz; rincian dalam kurung adalah tambahan penerjemah |
| ketaatan.masjid.doa-iktikaf | 1 | doa yang dibaca Rasulullah | doa yang, menurut kitab ini, dibaca Rasulullah | penyandaran kepada Nabi adalah pernyataan kitab «بما دعا به رسول الله» |
| ketaatan.masjid.menjawab-azan | 3 | saat datang waktu shalat dan terdengar suara penyeru | + berlalunya malam dan datangnya siang | «وإدبار ليلك وإقبال نهارك» (versi Subuh; versi Maghrib di butir 4) |
| ketaatan.masjid.zikir-setelah-shalat | 2 | tidak diserahkan kepada diri sendiri | + dan tidak kepada seorang pun dari makhluk-Nya | «ولا إلى أحد من خلقك» |
| ketaatan.waktu.wirid | 0 | susunlah wirid sepanjang hari | + letaknya: langsung setelah tugas tafakur setelah Subuh | 00094 «وترتب…» bersambung dengan 00093 «فتفكر في ذنوبك…» |
| ketaatan.waktu.pagi | 2 | jangan berbicara; "maksudnya…" ditempel ke larangan | hanya: tekuni wirid, jangan berbicara sebelum terbit | «أعني الاشتغال بالذكر…» menjelaskan «ذلك» dalam khabar, bukan larangan bicara |
| ketaatan.waktu.pagi | 3 | disebutkan hadis bahwa "hal itu" lebih utama | disebutkan riwayat (khabar) bahwa menyibukkan diri dengan zikir hingga terbit tanpa diselingi bicara lebih utama… (bukti "Maksudku…" dipindah ke sini) | «ففي الخبر أن ذلك أفضل… أعني الاشتغال بالذكر إلى طلوع الشمس من غير أن يتخلله كلام» |
| ketaatan.waktu.dhuha | 1 | shalat (tanpa sebab) makruh sejak selesai Subuh | shalat makruh sejak selesai shalat fardhu Subuh | Arab: «فإنها مكروهة من بعد فريضة الصبح إلى ارتفاع الشمس»; "(tanpa sebab)" tambahan penerjemah |
| ketaatan.waktu.dhuha | 4 → 4, 5 | satu butir tafsil: seluruhnya baik + "tidak ada shalat sunah rawatib selain ini" | dipecah: (4) seluruhnya baik, boleh banyak/sedikit; (5) tidak ada shalat ratibah (rutin pada waktunya) selain ini | «فليس بين طلوع الشمس والزوال راتبة من الصلاة إلا هذه»: راتبة = shalat yang rutin, bukan istilah fikih "sunah rawatib" (pengiring fardhu) |
| ketaatan.waktu.siang | 2 | kebaikan bagi muslimin, kegembiraan bagi mukmin | + atau memudahkan amal saleh bagi orang saleh | «أو تتيسر به الأعمال الصالحة للصالحين» |
| ketaatan.waktu.siang | 4 | memperoleh derajat ashabul yamin | + bila bukan termasuk yang mampu naik ke maqam as-sabiqin | syarat «إن لم تكن من أهل الترقي إلى مقامات السابقين» terlewat |
| ketaatan.waktu.siang.ilmu-bermanfaat | 1 | setan mengelabui ulama su' | ilmu bermanfaat memperlihatkan tipu daya itu, hingga menjerumuskan mereka kepada murka Allah; "memakan" harta wakaf dst. | «وكيفية تلبيسه على علماء السوء حتى عرضهم لمقت الله تعالى وسخطه… وأكل أموال الأوقاف» |
| ketaatan.waktu.siang.ilmu-bermanfaat | 4 | fikih mazhab… fardhu kifayah | + syarat "selesai dari semua itu", "ketika manusia tenggelam dalam syahwat", "menurut kitab ini" | «فإذا فرغت من ذلك كله… عند انكبابهم على الشهوات… من جملة فروض الكفايات» |
| ketaatan.waktu.zawal | 3 | empat rakaat sebelum Zuhur sunah muakkad | menurut Bidayatul Hidayah, … sunah muakkad | «وهذه الأربع قبل الظهر سنة مؤكدة»; ditandai sebagai pernyataan kitab karena berbeda dari rincian mazhab (lihat di bawah) |
| ketaatan.waktu.ashar | 1 | empat rakaat sebelum Ashar sunah muakkad | menurut Bidayatul Hidayah, itu sunah muakkad | «فهي سنة مؤكدة»; alasan sama |
| ketaatan.waktu.maghrib | 0 | bukti hanya kalimat perintah | + bukti untuk "keutamaan waktu ini seperti sebelum terbit" | «فإن فضل هذا الوقت كفضل ما قبل الطلوع» tidak berbukti |
| ketaatan.waktu.maghrib | tali | – | + `lihat` → `shalat.sunah-rawatib.awwabin` | 00141 «وهي صلاة الأوابين»; id ada di ids.txt |
| ketaatan.tidur.lama | 3 | 60 tahun sudah menghabiskan 20 tahun untuk tidur | … sudah menyia-nyiakan 20 tahun (sepertiga umur); itu sudah cukup baginya | «فيكفيك… أن تضيع منها عشرين سنة» |
| ketaatan.tidur.doa | 2 | keselamatan dalam agama, dunia, akhirat | pemaafan dan keselamatan … | «العفو والعافية» |

Titik yang dicek khusus dan dibiarkan:
- 00127 «فعليك» (simpul `ketaatan.waktu` butir 2 dan `…uzlah` butir 0): sudah ditulis sebagai anjuran ("hendaknya", "lebih utama"), `j: cara/tafsil`, tanpa kata wajib.
- 00075 khilaf bilangan: «وقيل: أربعا، وقيل: ثلاثا للمحدث وواحدة للمتوضئ» sudah benar sebagai `khilaf` dengan `q: qil`; pendapat pokok (tiga kali) ada di butir 1. Pengganti tahiyat = membaca al-baqiyat ash-shalihat «كفتك» (mencukupi), dan dua rakaat Fajar di masjid «فيجزئك أداؤهما عن التحية» sudah benar.
- 00112: «فروض الكفايات» lafaz tegas, `j: hukum` dipertahankan.
- 00153: delapan jam «فلا يكن نومك… أكثر من ثماني ساعات», `j: kadar` benar.
- 00105: kadar 100/70/10 kali «وهو أقله ليكون المجموع مائة» benar.
- 00160: keutamaan tidur dalam zikir dan suci tidak disandarkan kepada Nabi, sudah ditulis "Kitab ini menyebutkan", bukan sabda.
- 00111: «بشهادة عيسى» ditulis sebagai kesaksian Nabi 'Isa, bukan hadis Nabi Muhammad.

#### Kesalahan/tambahan terjemah kitab (data tidak diubah)

| id | Arab | terjemah | seharusnya |
|---|---|---|---|
| 00107 | فَإِنَّهَا مَكْرُوْهَةٌ مِنْ بَعْدِ فَرِيْضَةِ الصُّبْحِ | karena salat (tanpa sebab) makruh dikerjakan sejak selesai salat Subuh | "(tanpa sebab)" tidak ada dalam Arab (penjelas fikih dari penerjemah); "selesai salat fardu Subuh" |
| 00109 | فَلَيْسَ بَيْنَ طُلُوْعِ الشَّمْسِ وَالزَّوَالِ رَاتِبَةٌ مِنَ الصَّلَاةِ إِلَّا هٰذِهِ | Tidak ada salat sunah rawatib … kecuali salat ini | "tidak ada shalat ratibah (yang rutin pada waktunya) …"; "sunah rawatib" dalam istilah fikih berarti sunah pengiring fardhu |
| 00075 | كَفَتْكَ الْبَاقِيَاتُ الصَّالِحَاتُ ثَلَاثًا | … al-baqiyat ash-shalihat (subhanallah, walhamdulillah, wa la ilaha illallah, wallahu akbar) tiga kali | bukan salah, tetapi rincian dalam kurung tambahan penerjemah; sebaiknya ditandai sebagai catatan |
| 00105 | فَفِي الْخَبَرِ | dalam sebuah hadis disebutkan | "dalam sebuah khabar"; tidak salah, hanya lebih tegas dari Arab |
| 00151 | فَكُنْ مُسْتَعِدًّا لِلِقَاۤئِهِ | bersiaplah untuk berjumpa dengan Allah | dhamir «ـه» tanpa anteseden di paragraf ini (bisa Allah atau kematian yang baru disebut); terjemah memilih Allah. Butir mengikuti terjemah karena maknanya tidak bertentangan; perlu dicek di naskah |

#### Adab kitab yang berbeda dari rincian fikih mazhab (untuk laporan)
- 00131: empat rakaat sebelum Zuhur disebut «سنة مؤكدة». Dalam mazhab Syafi'i yang muakkad dari qabliyah Zuhur dua rakaat; dua sisanya sunah ghairu muakkad.
- 00133: empat rakaat sebelum Ashar disebut «سنة مؤكدة». Dalam mazhab Syafi'i qabliyah Ashar termasuk ghairu muakkad.
Butir ditulis sesuai kitab dengan awalan "Menurut Bidayatul Hidayah".

#### Butir ragu
Tidak ada.

### Bagian 3: shalat, imam dan makmum, Jumat, puasa (00167–00231)

Diperiksa: 144 butir (semua), terhadap teks Arab bagian3.ar.txt. Diubah: 16 butir, ditambah 1 butir, 1 tali diganti jenis. Ragu: 0.
`periksa.py`: 38 simpul, 145 butir, 0 galat (peringatan hanya tali ke simpul tasawuf berkas lain: ketaatan.masjid.keluar/masuk, maksiat-anggota.lisan.ghibah; semua tali ke pohon fikih ada di ids.txt).

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| ketaatan.shalat.persiapan | 1 | ...menutup aurat dari pusar sampai lutut (tanpa keterangan) | batas pusar–lutut disebut kitab dalam uraian bersapaan laki-laki; ketentuan wanita disebut tersendiri (rujukan 00186 ditambah) | 00167 «وَمِنْ سَتْرِ الْعَوْرَةِ مِنَ السُّرَّةِ إِلَى الرُّكْبَةِ» dengan khithab mudzakkar (فَرَغْتَ); 00186/00188 «وَالْمَرْأَةُ لَا تَفْعَلُ ذٰلِكَ». Agar tidak terbaca sebagai batas aurat wanita |
| ketaatan.shalat.khusyuk | 3 | Allah hanya menerima shalat sesuai kadar khusyuk | dari shalat seseorang, Allah hanya menerima sebatas kadar khusyuk... | 00171 «يَتَقَبَّلُ اللّٰهُ مِنْ صَلَاتِكَ بِقَدْرِ» (مِنْ tab'idh) |
| ketaatan.shalat.tasyahud | 2 | Angkat telunjuk | Luruskan (acungkan) telunjuk | 00191 «وَانْشُرْ مُسَبِّحَةَ يُمْنَاكَ» |
| ketaatan.imam-makmum | 1 | melengkapi tata cara munfarid; bukti 00217 | tata cara sebelumnya = munfarid, sesudahnya adab imam-makmum; bukti 00217 dibuang | 00217 «ثُمَّ اقْتَدِ بِالْإِمَامِ» ada di bab Jumat, tidak memuat isi butir; 00194 «وَهٰذِهِ هَيْئَةُ صَلَاةِ الْمُنْفَرِدِ» |
| ketaatan.imam-makmum.qunut | 2 | j cara; "mereka tidak mengangkat tangan" | j catatan; "para makmum yang mengamini qunut tidak mengangkat tangan, karena tidak tetap dalam al-akhbar"; tali ke shalat.sunah.qunut: lihat → khilaf | 00206 «وَيُؤَمِّنُ الْقَوْمُ، وَلَا يَرْفَعُوْنَ أَيْدِيَهُمْ؛ إِذْ لَمْ يَثْبُتْ ذٰلِكَ فِي الْأَخْبَارِ» (pelaku = الْقَوْمُ). Simpul fikih shalat.sunah.qunut memuat "ash-shahih: disunahkan mengangkat tangan" |
| ketaatan.jumat.puasa | 2 | j makruh; "tidak dianjurkan" | j catatan; "telah datang larangan puasa Jumat saja tanpa Kamis/Sabtu" | 00211 «إِذْ جَاۤءَ فِيْ إِفْرَادِهِ نَهْيٌ» — kitab tidak menyebut derajat makruh |
| ketaatan.jumat.mandi-berhias | 1 | hukumnya sunah muakkad | kitab menegaskan tetap dan sangat ditekankan (tsabit mu'akkad) | 00212 «أَيْ: ثَابِتٌ مُؤَكَّدٌ» |
| ketaatan.jumat.mandi-berhias | 2 | kata wajib maksudnya sangat dianjurkan | kata wajib dijelaskan kitab: tsabit mu'akkad | 00212 «غُسْلُ الْجُمُعَةِ وَاجِبٌ ... أَيْ: ثَابِتٌ مُؤَكَّدٌ» |
| ketaatan.jumat.di-masjid | 6 | Kitab membawakan hadis... | disebutkan sebuah riwayat (khabar)... | 00214 «فَفِي الْخَبَرِ» — tidak disandarkan tegas kepada Nabi |
| ketaatan.jumat | 2 | ribath (berjaga diri di jalan Allah) | ribath (glos dibuang) | 00221 «وَالرِّبَاطِ» dalam konteks tinggal di masjid; glos terjemah mempersempit makna |
| ketaatan.jumat.persiapan | 2 | saat sore Kamis menyamai saat Jumat | "Menurut kitab ini, ..." | 00210 pernyataan kitab, bukan hadis |
| ketaatan.jumat.khutbah | 2 (baru) | — | j tafsil: yang masuk ketika imam berkhutbah tetap shalat tahiyat (00214) | 00214 «وَلَا تَتْرُكِ التَّحِيَّةَ وَإِنْ كَانَ الْإِمَامُ يَخْطُبُ», agar «فَاقْطَعِ الصَّلَاةَ» (00216) tidak terbaca bertentangan |
| ketaatan.jumat.khutbah | 4 (dulu 3) | tidak ada (pahala) Jumat baginya | tidak ada Jumat baginya; kitab membawakannya untuk menguatkan pesan diam, tidak menyatakan Jumatnya batal | 00216 «فَلَا جُمُعَةَ لَهُ» tanpa kata pahala; «فَفِي الْخَبَرِ» |
| ketaatan.puasa.hari-utama | 4 | sepekan: Senin, Kamis, Jumat | + puasa Jumat disertai Kamis/Sabtu karena ada larangan mengkhususkannya (rujukan 00211 ditambah) | 00226 «فَيَوْمُ الِاثْنَيْنِ وَالْخَمِيْسِ وَالْجُمُعَةِ» vs 00211 «لٰكِنْ مَعَ الْخَمِيْسِ أَوِ السَّبْتِ؛ إِذْ جَاۤءَ فِيْ إِفْرَادِهِ نَهْيٌ» |
| ketaatan.puasa.hari-utama | 5 | Dosa sepekan dihapuskan... (fakta lepas) | "Kitab ini menyebutkan bahwa..." | 00226 klaim keutamaan dari kitab, tidak disandarkan kepada Nabi |
| ketaatan.puasa.menjaga-anggota | 6 | hadis: lima perkara membatalkan (pahala) puasa | riwayat (khabar): lima perkara "membuat orang berpuasa berbuka" (yufattirna ash-sha'im); dibawakan dalam uraian kesempurnaan puasa; kitab tidak menyebutnya pembatal sah (rujukan 00228 takrif ditambah) | 00228 «فَفِي الْخَبَرِ: خَمْسٌ يُفَطِّرْنَ الصَّاۤئِمَ» di bawah «بَلْ تَمَامُ الصَّوْمِ بِكَفِّ الْجَوَارِحِ» |
| ketaatan.puasa.berbuka | 3 | melemahkan kekuatan (untuk maksiat) | melemahkan kekuatan agar kuat bertakwa; bukti dipotong sebelum kurung | 00229 «وَتَضْعِيْفُ قُوَّتِكَ لِتَقْوَى بِهَا عَلَى التَّقْوَى» |

Butir yang dicek khusus dan dibiarkan:
- 00207 «وَلَا يَنْبَغِيْ لِلْمَأْمُوْمِ أَنْ يَتَقَدَّمَ عَلَى الْإِمَامِ ... أَوْ يُسَاوِيَهُ» — butir sudah "Tidak sepatutnya", j cara (adab, bukan haram). Tetap.
- 00214 butir 1–5 sesuai Arab («فَاطْلُبِ الصَّفَّ الْأَوَّلَ»، «وَالْأَحْسَنُ أَنْ تُصَلِّيَ أَرْبَعَ رَكَعَاتٍ»).
- 00216 butir 1 («فَاقْطَعِ الصَّلَاةَ وَالْكَلَامَ») dibiarkan harfiah; diimbangi butir tafsil baru dari 00214.
- Semua hadis yang diawali «قَالَ رَسُوْلُ اللّٰهِ» (00197, 00213, 00227, 00228 hadis perisai, 00230) memakai "disebutkan hadis"; 00230 hadis pertama benar hadis qudsi («قَالَ اللّٰهُ تَعَالَى»). Ucapan Anas (00199) dan al-Hasan al-Bashri (00196) tidak disebut hadis.

#### Kesalahan/tambahan terjemah kitab (data tidak diubah)

| id | Arab | terjemah | seharusnya |
|---|---|---|---|
| 00228 | «خَمْسٌ يُفَطِّرْنَ الصَّاۤئِمَ» | "Lima perkara yang membatalkan (pahala) puasa" | "Lima perkara membuat orang yang berpuasa berbuka" (kata "pahala" tafsiran penerjemah; bila dipertahankan, tandai sebagai penjelas) |
| 00216 | «فَلَا جُمُعَةَ لَهُ» | "tidak ada (pahala) Jumat baginya" | "tidak ada Jumat baginya" (pahala = tafsiran) |
| 00229 | «وَتَضْعِيْفُ قُوَّتِكَ لِتَقْوَى بِهَا عَلَى التَّقْوَى» | "melemahkan kekuatanmu (untuk berbuat maksiat)" | "melemahkan kekuatanmu agar dengannya engkau kuat untuk bertakwa" (kurung tidak ada dasarnya) |
| 00191 | «وَانْشُرْ مُسَبِّحَةَ يُمْنَاكَ» | "Angkatlah jari telunjuk" | "Luruskan/bentangkan jari telunjuk" (nuansa) |
| 00171 | «يَتَقَبَّلُ اللّٰهُ مِنْ صَلَاتِكَ بِقَدْرِ» | "menerima salatmu sesuai kadar" | "menerima dari salatmu sebatas kadar" (nuansa) |
| 00221 | «وَالرِّبَاطِ» | "ribath (berjaga diri di jalan Allah)" | glos mempersempit; dalam konteks menetap di masjid, cukup "ribath" (nuansa) |

#### Butir ragu
Tidak ada.

#### Titik adab yang berbeda/lebih keras dari fikih mazhab (untuk laporan)
- 00206: makmum tidak mengangkat tangan dalam qunut; pohon fikih (shalat.sunah.qunut) mencatat ash-shahih disunahkan mengangkat tangan → tali khilaf.
- 00207: mendahului imam hanya «لَا يَنْبَغِيْ» dalam kitab; fikih lebih rinci/keras.
- 00167: batas aurat pusar–lutut (laki-laki).

### Bagian 4: maksiat anggota (00235–00315)

Diperiksa: 104 butir semula (20 simpul), semuanya dicocokkan dengan teks Arab. Diubah 16 butir lama, ditambah 2 butir baru (1 hasil pecahan), hasil akhir 106 butir. Ragu: 0. periksa.py: 0 galat, 3 peringatan tali ke inti lain (id ada di ids.txt).

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| maksiat-anggota | 9 | pintu Jahanam "diperuntukkan bagi" pemaksiat tujuh anggota | "yang ditentukan untuk pintu itu hanyalah" pemaksiat; + bukti kedua | ولا يتعين لتلك الأبواب إلا من عصى الله (pembatasan إلا) |
| maksiat-anggota | 12 | jangan berkata "Allah Pemurah..." "untuk membenarkan maksiat" | tambahan "untuk membenarkan maksiat" dibuang; + julukan dungu dari Rasulullah | إياك أن تقول ... وصاحبها ملقب بالحماقة بتلقيب رسول الله |
| maksiat-anggota | 14 | "tentang kemurahan Allah itu benar" | "kemurahan dan kekuasaan Allah" | من كرم الله تعالى وقدرته صدقا وحقا |
| maksiat-anggota | 15 (baru) | — (kalimat belum tertampung) | ahli bashirah menertawakan orang yang mengharap ampunan tanpa usaha | يضحك عليك أرباب البصائر في الدين إذا طلبت المغفرة بغير سعي لها |
| maksiat-anggota | 18 | teladani nabi & orang saleh yang bertekad kuat | + "berakal sehat"; + kalimat penutup "alangkah baiknya bila yang berpuasa ... pun diampuni" | أولي العزم والنهى؛ وليت من صام وصلى وجاهد واتقى غفر له |
| lisan | 2 | bukti hanya bagian pertama | + bukti kalimat "tidak ada yang menjerumuskan ... hasil ucapan lisan" | ولا يكب الناس في النار على مناخرهم إلا حصائد ألسنتهم |
| lisan.ghibah | 2 | "Kitab ini membawakan riwayat bahwa ghibah lebih berat dari 30 kali zina" | "Kitab ini menyebutkan, dengan menyandarkannya kepada sebuah khabar (riwayat), ..." (bukan sabda yang dipastikan) | كذلك ورد في الخبر |
| lisan.ghibah | 11 | "merasa tidak punya aib ... kedunguan terburuk" | syaratnya ditulis utuh: bila memeriksa lahir-batin lalu tak menemukan aib, maka ketidaktahuan akan aib diri adalah kedunguan terburuk; + "tidak ada aib lebih besar dari kedunguan" | وإن نظرت إلى ظاهرك وباطنك فلم تطلع ... فاعلم أن جهلك بعيوب نفسك أقبح أنواع الحماقة، ولا عيب أعظم من الحمق |
| lisan.debat | 7 | "karena mereka (orang yang berlagak faqih) menganggap kemampuan berhujah sebagai keutamaan" | subjek dibetulkan: ulama su' menanamkan kepadanya; dibingkai "pada masa beliau"; + "lari seperti dari singa" | إذ ألقى إليه علماء السوء أن ذلك هو الفضل؛ متفقهة العصر؛ ففر منهم فرارك من الأسد |
| lisan.senda-gurau | 2 | "awal pertengkaran, kemarahan, dan permusuhan" | "... dan saling memutus hubungan" | التصارم |
| perut.halal | 2 | wajib + anjuran baca Ihya' dalam satu butir | dipecah: butir wajib (kewajiban seperti shalat lima waktu) | فإن معرفة الحلال وطلبه فريضة على كل مسلم كالصلوات الخمس |
| perut.halal | 3 (baru) | — | catatan: rujukan ke kitab halal-haram dalam Ihya' dan suruhan mempelajarinya | وقد ذكرنا مداخل الشبهات ... فعليك بطلبه |
| perut.harta-haram | 1 | "Tidak wajib ... yang wajib dijauhi" | "tidak dibebani ... yang dibebankan" (kata "wajib" dibuang dari t) | ليس عليك ... بل عليك أن تحترز (عليك, bukan يجب) |
| perut.harta-haram | 2 | contoh harta penguasa dsb. (tanpa bingkai) | "Imam al-Ghazali mencontohkan ..."; "meratapi mayat" → "meratap" | أما المظنون بعلامة فهو مال السلطان وعماله ... من النياحة |
| perut.harta-haram | 3 | "Menurut kitab ini ..." (haram) | "Menurut Imam al-Ghazali dalam kitab ini ..."; j haram tetap (lafaz tegas); + tali khilaf ke shayd.makanan.mata-pencaharian | فهو حرام؛ لأنه الغالب على الظن |
| tangan | 1 | bukti tanpa unsur "menulis" | + bukti "menulis ... yang tidak boleh diucapkan" | أو تكتب بهما ما لا يجوز النطق به |
| kaki.penguasa-zalim | 3 | ayat Hud 113 saja | + "Allah memerintahkan berpaling dari mereka" | وقد أمر الله تعالى بالإعراض عنهم في قوله |
| kaki.penguasa-zalim | 5 | komentar "apalagi orang kaya zalim" menempel pada hadis | dipisah: "Imam al-Ghazali menambahkan: ..."; + bukti | وهذا في غني صالح، فما ظنك بالغني الظالم؟! |

Label yang diminta dicek khusus, tetap benar:
- haram 00252 (من أمهات الكبائر), 00292 (فهو حرام), 00293 (من الحرام المحض), 00302 (معصية كبيرة); wajib 00289 dan 00294 (فريضة على كل مسلم).
- 00256 menyalahi janji: semua butir adab (إياك، ينبغي), tidak ada label wajib/haram; pengecualian لعجز أو ضرورة sudah ada.
- 00285–00286 senda gurau: j cara (فلا تمازح أحدا), tanpa label makruh/haram.
- Penutup 00306–00315: sesuai Arab setelah perbaikan di atas; potongan القلب هو المضغة tidak disebut sabda (kitab tidak menyandarkannya).

#### Kesalahan/kekurangan terjemah kitab (data tidak diubah)
| paragraf | Arab | terjemah | seharusnya |
|---|---|---|---|
| 00285 | التصارم | permusuhan | saling memutus hubungan (saling mendiamkan) |
| 00288 | يبطل الحفظ | melemahkan hafalan | menghilangkan/merusak hafalan |
| 00291 | ليس عليك ... بل عليك أن تحترز | Tidaklah wajib atasmu ... wajib atasmu | tidak dibebankan atasmu ... yang dibebankan atasmu (lebih dekat lafaz) |
| 00241 | فإن جهنم لها سبعة أبواب لكل باب منهم جزء مقسوم | tidak ditandai sebagai ayat | kutipan QS. al-Hijr [15]: 44 |
| 00307 | وإنما كل نفس بما كسبت رهينة | tidak ditandai sebagai ayat | kutipan QS. al-Muddatstsir [74]: 38 |
| 00285 | وكن من الذين إذا مروا باللغو مروا كراما | tidak ditandai sebagai ayat | kutipan QS. al-Furqan [25]: 72 |

#### Titik kitab yang lebih keras/berbeda dari fikih mazhab
- 00292: mengambil dari orang yang mayoritas hartanya haram = haram. Fath al-Mu'in (data repo, fathul-muin-jilid-1 00775 dan 00905) menukil an-Nawawi (al-Majmu'): makruh, tidak haram kecuali diyakini barangnya haram; pendapat al-Ghazali disebut syadz. Ditandai tali khilaf ke shayd.makanan.mata-pencaharian.
- 00291: harta penguasa dan pegawainya dimasukkan "diduga haram" yang harus dijauhi; Fath al-Mu'in 00775: menerima dari penguasa zalim makruh.
- 00285: larangan bersenda gurau dengan siapa pun (adab kitab, mutlak).

#### Hadis/khabar yang memikul inti (untuk takhrij)
00235 «المهاجر من هجر السوء»; 00246 «أن المستمع شريك القائل»; 00249 «إن الرجل ليتكلم بالكلمة ليضحك بها أصحابه» dan «وما يدريك لعله كان يتكلم فيما لا يعنيه»; 00256 «ثلاث من كن فيه فهو منافق»; 00258 «والغيبة أشد من ثلاثين زنية» (kitab: ورد في الخبر); 00269 «من ترك المراء وهو مبطل»; 00281 Nabi tidak mencela makanan; 00283 «إن المظلوم ليدعو على ظالمه»; 00305 «من تواضع لغني صالح لغناه»; 00307 «الكيس من دان نفسه».

#### Butir ragu
Tidak ada.

### Bagian 5: maksiat hati (00317–00358)

Diperiksa: 78 butir (13 simpul), semuanya dicocokkan dengan teks Arab. Diubah: 32 butir + judul/ar/padanan 2 simpul + padanan 1 simpul. Ragu: 0.
periksa.py: 0 galat, 5 peringatan (tali ke berkas lain).

#### Perubahan simpul

| simpul | yang diubah | sebelum | sesudah | alasan |
|---|---|---|---|---|
| hasad.pengobatan | judul, ar, padanan | "Lawan hasad: mencintai …"; padanan "cara menghilangkan hasad", "cara mengobati dengki" | "Mencintai untuk sesama apa yang dicintai untuk diri sendiri"; dua padanan "cara mengobati" dibuang, ditambah "tidak sempurna iman sebelum mencintai saudara" | 00324 hanya «بَلْ لَا يَصِلُ الْعَبْدُ إِلَى حَقِيْقَةِ الْإِيْمَانِ مَا لَمْ يُحِبَّ…»; tidak disebut sebagai obat/lawan hasad (id tetap) |
| ujub-takabur.pengobatan | judul, ar | "Cara mengobati kesombongan dan 'ujub" | "Cara mengeluarkan kesombongan dari hati"; ar «لا يخرج الكبر من قلبك إلا بأن تعرف» | lafaz 00336 «فَلَا يَخْرُجُ الْكِبْرُ مِنْ قَلْبِكَ إِلَّا بِأَنْ تَعْرِفَ» menyebut الكبر, bukan "pengobatan 'ujub" |
| hadis-himpunan.wasiat | padanan | "tafsir wan naziati gharqa anjing neraka" | "tafsir wan nasyithati nasytha anjing neraka" | ayat yang dibaca 00349 «وَالنّٰشِطٰتِ نَشْطًا» (an-Nazi'at: 2), bukan ayat 1 |

#### Perubahan butir

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| maksiat-hati | 2 | "ilmu tentang penyakit hati … lenyap" | "ilmu (penyucian dan pengobatan hati) beserta pengamalannya lenyap sama sekali" | «وَقَدِ انْدَرَسَ بِالْكُلِّيَّةِ عِلْمُهُ وَعَمَلُهُ»: ganti kembali ke طريق التطهير/سبيل العلاج |
| hasad.bahaya | 4 | amal pendengki "ditolak oleh malaikat penjaga hasad" (tanpa penutur) | "Nabi menuturkan bahwa malaikat penjaga hasad … menolak" | penyandaran: ucapan malaikat di dalam sabda Nabi (00343) |
| hasad.pengobatan | 5 | "Nabi bersabda … cukuplah untuk selamat" | ditambah konteks pertanyaan Mu'adz «مَنْ يُطِيْقُ هٰذِهِ الْخِصَالَ» dan «فَإِذَنْ أَنْتَ يَا مُعَاذُ قَدْ سَلِمْتَ» + bukti tambahan | jawaban Nabi khusus atas pertanyaan Mu'adz |
| riya | 1 | "Riya' adalah syirik tersembunyi …" | "Imam al-Ghazali menyebut riya' sebagai syirik yang tersembunyi, salah satu dari dua macam syirik" | «فَهُوَ الشِّرْكُ الْخَفِيُّ، وَهُوَ أَحَدُ الشِّرْكَيْنِ»: disandarkan ke kitab; tidak ditambah perincian dua syirik dari luar |
| riya.bahaya | 3 | "… qari' yang beramal karena riya'" | "(yang beramal agar dipuji)" dalam kurung | «وَكَذٰلِكَ يُقَالُ لِلْعَالِمِ وَالْحَاجِّ وَالْقَارِئِ»: tambahan dari konteks, ditandai |
| riya.bahaya | 4 | "Dalam hadis Mu'adz disebutkan: setiap amal …" | ditambah "pada penuturan tentang langit ketujuh" | kalimat «وَكُلُّ عَمَلٍ لَمْ يَكُنْ لِلّٰهِ تَعَالَى خَالِصًا…» bersambung dengan ucapan malaikat langit ketujuh di dalam sabda Nabi (00345); penutur pastinya (malaikat atau Nabi) tidak tegas, maka ditulis "disebutkan" |
| ujub-takabur | 3 | "Setiap orang yang memandang dirinya lebih baik … sombong" | "Menurut kitab ini, setiap orang …" | «فَكُلُّ مَنْ رَأَى نَفْسَهُ خَيْرًا مِنْ أَحَدٍ مِنْ خَلْقِ اللّٰهِ تَعَالَى فَهُوَ مُتَكَبِّرٌ»: makna sudah tepat; disandarkan ke kitab |
| ujub-takabur.pengobatan | 1 | "Orang yang baik adalah …" | "Sepatutnya disadari bahwa orang yang baik …" | «بَلْ يَنْبَغِيْ لَكَ أَنْ تَعْلَمَ» (adab, bukan pernyataan lepas) |
| ujub-takabur.pengobatan | 7 | ucapan terhadap orang kafir saja | ditambah penegasan kitab: menyangkut akhir hidup; keimanan saat ini tidak bertentangan dengan kemungkinan di masa datang (+ bukti 00336) | «عَسَى أَنْ يُسْلِمَ…»/«فَعَسَى أَنْ يُضِلَّنِيَ اللّٰهُ» + «فَيَقِيْنُكَ وَإِيْمَانُكَ فِي الْحَالِ لَا يُنَاقِضُ تَجْوِيْزَكَ فِي الِاسْتِقْبَالِ»; supaya tidak terbaca penilaian akidah atas keadaan sekarang |
| hadis-himpunan | 2 | "Mu'adz menangis lama, lalu berkata …" | "Laki-laki itu menuturkan bahwa Mu'adz menangis lama, lalu diam dan berkata …" | «فَبَكَى مُعَاذٌ حَتَّى ظَنَنْتُ أَنَّهُ لَا يَسْكُتُ، ثُمَّ سَكَتَ»: penuturnya si laki-laki (perawi) |
| hadis-himpunan | 3 | "Nabi bersabda kepada Mu'adz …" | "Mu'adz menuturkan bahwa Rasulullah bersabda kepadanya …" | «ثُمَّ قَالَ: سَمِعْتُ رَسُوْلَ اللّٰهِ… يَقُوْلُ لِيْ» |
| hadis-himpunan | 4 | "Allah menciptakan tujuh malaikat …" (tanpa sandaran) | "Dalam hadis Mu'adz itu, Nabi menuturkan bahwa Allah …" | perkara gaib di dalam sabda Nabi (00338), wajib disandarkan |
| hadis-himpunan | 5 | "Khalid bin Ma'dan berkata …" | ditandai "(bukan sabda Nabi)" | «قَالَ خَالِدُ بْنُ مَعْدَانَ» (ucapan tabi'in) |
| hadis-himpunan.tujuh-langit | 1–9 | "Langit dunia: …", "Langit kedua: …" dst. tanpa sandaran | tiap butir diawali "Dalam hadis Mu'adz yang dibawakan kitab ini, Nabi menuturkan: …" | semua isi 00339–00346 di dalam kutipan sabda Nabi «يَا مُعَاذُ…» s.d. «وَمَنْ فِيْهِنَّ»; ucapan malaikat dan firman Allah dituturkan Nabi |
| hadis-himpunan.tujuh-langit | 5 | tanpa "dipikulkan ke pundak" | ditambah «وَاحْمِلُوْهُ عَلَى عَاتِقِهِ» + bukti | kelengkapan 00343 |
| hadis-himpunan.tujuh-langit | 8 | "Dalam hadis ini disebutkan: setiap amal …" | sama dengan riya.bahaya 4 | lihat atas |
| hadis-himpunan.tujuh-langit | 9 | "para malaikat bersaksi untuknya"; "seluruh malaikat serta tujuh langit melaknatnya" | "bersaksi bahwa amal itu saleh dan ikhlas"; "seluruh malaikat turut melaknatnya, dan tujuh langit serta seluruh isinya melaknatnya" | «وَيَشْهَدُوْنَ لَهُ بِالْعَمَلِ الصَّالِحِ الْمُخْلَصِ»; «فَتَقُوْلُ الْمَلَاۤئِكَةُ كُلُّهَا… فَتَلْعَنُهُ السَّمَوَاتُ السَّبْعُ وَمَنْ فِيْهِنَّ» (urutan) |
| hadis-himpunan.wasiat | 1 | "Setelah mendengar hadis itu, Mu'adz menangis … dan bertanya" | "Perawi menuturkan bahwa Mu'adz kemudian menangis tersedu-sedu, lalu Mu'adz menceritakan bahwa ia bertanya: engkau Rasulullah dan aku hanyalah Mu'adz …" (+ bukti) | «ثُمَّ بَكَى مُعَاذٌ… وَقَالَ مُعَاذٌ: قُلْتُ»: tangisan dilihat perawi saat Mu'adz bercerita; pertanyaan adalah kisah Mu'adz kepada Nabi. Tidak tegas bahwa ia menangis saat mendengar dari Nabi |
| hadis-himpunan.wasiat | 2–10 | j `cara`, isi wasiat tanpa sandaran | j `dalil`, diawali "Dalam wasiat Nabi kepada Mu'adz (hadis yang dibawakan kitab ini)" | isi 00348–00352 sabda Nabi; larangan «لَا تُرَاۤءِ، لَا تُنَاجِ…» tidak diberi derajat haram |
| hadis-himpunan.wasiat | 9 | "Nabi lalu membaca QS 79:2 ('Demi yang mencabut dengan sekuat-kuatnya')" | "Nabi lalu menyebut firman Allah QS. an-Nazi'at [79]: 2 (wan-nasyithati nasytha) … ketika Mu'adz balik bertanya, beliau menjelaskan …" | «قَالَ اللّٰهُ تَعَالَى: وَالنّٰشِطٰتِ نَشْطًا»; terjemah "sekuat-kuatnya" tidak ada lafaznya (lihat bawah); pertanyaan Mu'adz «قُلْتُ: مَا هُنَّ» |

Butir lain (46) sesuai Arab, tidak diubah. Yang sudah dicek khusus dan dibiarkan: takrif hasad (00321–00322), takrif takabur 00329 dan 00332, hadis 00319/00322/00355 (disandarkan kitab kepada Nabi: «قَالَ صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ»), hadis 00327 «كَمَا وَرَدَ الْخَبَرُ» (ditulis "Kitab ini membawakan hadis", tanpa menyebut sabda), 00324 j `sunah` karena «يَنْبَغِيْ».

#### Kesalahan/kelonggaran terjemah kitab

| paragraf | Arab | terjemah kitab | seharusnya |
|---|---|---|---|
| 00349 | ﴿وَالنّٰشِطٰتِ نَشْطًا﴾ | "Demi (yang) mencabut dengan sekuat-kuatnya." | "Demi (yang) mencabut dengan sebenar-benar cabutan." نَشْطًا = mashdar penguat, tidak bermakna "sekuat-kuatnya" (makna "keras" milik ayat 1 وَالنّٰزِعٰتِ غَرْقًا). Makna "mencabut" sudah sesuai konteks hadis (anjing yang تَنْشُطُ اللَّحْمَ مِنَ الْعَظْمِ). |
| 00348 | لِكَيْ يَحْذَرَ النَّاسُ مِنْ سُوْۤءِ خُلُقِكَ | "sehingga manusia menghindar karena buruknya akhlakmu" | longgar tetapi maknanya sampai (لِكَيْ = agar/sehingga); tidak perlu diubah |

#### Butir ragu
Tidak ada.

#### Catatan lain
- Paragraf tidak dirujuk: 00359 (peralihan ke bab pergaulan).
- Hadis inti untuk takhrij: 00319 «ثَلَاثٌ مُهْلِكَاتٌ…», 00322 «الْحَسَدُ يَأْكُلُ الْحَسَنَاتِ…», 00327 «أَنَّ الشَّهِيْدَ يُؤْمَرُ بِهِ…», 00338–00352 hadis Mu'adz riwayat Ibnul Mubarak «يَا مُعَاذُ، إِنِّيْ مُحَدِّثُكَ بِحَدِيْثٍ…», 00355 «حُبُّ الدُّنْيَا رَأْسُ كُلِّ خَطِيْۤئَةٍ». 00324 «كَالْبُنْيَانِ… وَكَالْجَسَدِ…» tidak disandarkan kitab kepada Nabi, dan butirnya tidak menyebutnya hadis.
- Peringatan periksa.py: tali ke `samiyyat.penyakit-hati.takabur` tetap dibiarkan karena id itu ada di kunci (`--kunci samiyyat`); tali ke `maksiat-anggota.lisan.*` ada di berkas lain.

### Bagian 6: pergaulan (00363–00452)

Diperiksa: 119 butir (semua), dibandingkan dengan teks Arab bagian6.ar.txt. Diubah: 32 butir (1 di antaranya dipecah dua) → kini 120 butir. Ragu: 0. `periksa.py`: 0 galat, 10 peringatan (tali ke berkas lain; id tujuannya ada di ids.txt).

#### Perubahan

| simpul | butir ke- | sebelum (ringkas) | sesudah (ringkas) | alasan (lafaz Arab) |
|---|---|---|---|---|
| pergaulan | 0 | "Selain Allah, guru, murid, dan kedua orang tua…"; "masing-masing punya adabnya" | "Selain orang alim, murid, dan kedua orang tua…"; tambahan dibuang | «النَّاسَ بَعْدَ هٰؤُلَاۤءِ»: yang dirujuk alim, murid, orang tua; Allah bukan bagian dari «الناس» |
| pergaulan.dengan-allah | 1 | "firman Allah (di luar Al-Qur'an)" | tanpa keterangan tambahan | kitab hanya «قَالَ اللّٰهُ تَعَالَى»; keterangan itu dari luar kitab |
| pergaulan.dengan-allah.khalwat | 2 | catatan, menyebut ungkapan 'alaika | `sunah`: "hendaklah engkau mempelajari adab…" | «فَعَلَيْكَ أَنْ تَتَعَلَّمَ» = adab, bukan wajib (terjemah: "wajib atasmu") |
| pergaulan.dengan-allah.adab | 0 | "Adab lahir: menundukkan kepala…" | "Termasuk adab bersahabat dengan Allah: …" | kitab tidak membagi lahir/batin; «جَمْعُ الْهَمِّ» bukan amal lahir |
| pergaulan.dengan-allah.adab | 1–4 | `sunah`/`cara` | semua `cara`, diberi pembuka "Termasuk adab…" | daftar «وَآدَابُهَا» memuat hal yang pada dasarnya wajib (اجتناب النهي، إيثار الحق، التوكل); label sunah menyesatkan |
| pergaulan.orang-alim.akhlak | 1 | `sunah`: tidak sombong kecuali kepada orang zalim | dipecah: `cara` meninggalkan sombong + `kecuali` kepada orang zalim untuk mencegah kezaliman | «تَرْكُ التَّكَبُّرِ … إِلَّا عَلَى الظَّلَمَةِ زَجْرًا لَهُمْ»; meninggalkan takabur tidak boleh berlabel sunah |
| pergaulan.orang-alim.kebenaran | 1 | `sunah` menerima hujah, kembali kepada kebenaran | `cara` | «قَبُوْلُ الْحُجَّةِ، وَالِانْقِيَادُ لِلْحَقِّ» bukan sekadar sunah; kitab menyebutnya adab tanpa derajat |
| pergaulan.orang-tua.adab | 0–5 | `sunah` | `cara`; butir 5 diberi keterangan "disebut di antara adab tanpa merinci hukumnya" | «فَآدَابُ الْوَلَدِ»: tidak ada lafaz derajat; patuh perintah, tidak meninggikan suara, izin bepergian dalam fikih bisa wajib/haram, jadi label sunah menyesatkan (tali ke jihad.hukum-syarat.izin-orang-tua tetap) |
| pergaulan.sahabat.syarat.berakal | 2 | `dalil`, bait 00392–00393 tidak tercakup | `contoh`; isi bait 00392–00393 ditambahkan | syair 'Ali bukan dalil nas; bukti 00392–00393 harus tercakup di `t` |
| pergaulan.sahabat.syarat.akhlak | 1 | "membalas uluran kebaikanmu" | "ikut mengulurkan tangan bila engkau mengulurkan tangan dengan kebaikan" | «إِذَا مَدَدْتَ يَدَكَ بِخَيْرٍ مَدَّهَا» |
| pergaulan.sahabat.tiga-saudara | 3 | wajib bersikap baik (mudarah) | wajib bersikap lunak dan baik (mudarah); label `wajib` tetap | «فَتَجِبُ مُدَارَاتُهُ إِلَى الْخَلَاصِ مِنْهُ» tegas |
| pergaulan.sahabat.tiga-saudara | 4 | tanpa "mukmin cermin mukmin" | ditambah sebagai pernyataan kitab (bukan hadis) + bukti | «وَالْمُؤْمِنُ مِرْآةُ الْمُؤْمِنِ» tidak disandarkan kepada Nabi di kitab |
| pergaulan.sahabat.hak | 0 | `wajib`: "hak-hak yang wajib atasmu" | `catatan`: "ikatan itu menetapkan hak-hak atasmu, dan dalam menunaikannya ada adab-adab" | «فَعَلَيْكَ حُقُوْقٌ يُوْجِبُهَا عَقْدُ الصُّحْبَةِ، وَفِي الْقِيَامِ بِهَا آدَابٌ»; rincian sesudahnya dinamai «آدَابُ الصُّحْبَةِ», label wajib mengesankan semuanya wajib |
| pergaulan.kenalan.waspada | 2–5 | gambaran keras 00427–00428 ditulis sebagai "tabiat kebanyakan kenalan" | diurut ulang: peringatan terhadap mutafaqqihah (00426) dahulu, lalu gambaran 00427 dan 00428 disandarkan kepada golongan itu pada zaman pengarang, dengan catatan "nasihat kitab, bukan tuduhan"; 00429 dimasukkan ke `t` | «وَاحْذَرْ مُخَالَطَةَ مُتَفَقِّهَةِ الزَّمَانِ … وَاحْذَرْ مِنْهُمْ؛ فَإِنَّهُمْ يَتَرَبَّصُوْنَ»: dhamir «منهم» kembali kepada mutafaqqihah (dikuatkan al-Munawi, Faidh al-Qadir 1/206, dan Mausu'ah al-Akhlaq 2/231 yang menukil bagian ini sebagai sifat mereka); bukti 00429 sebelumnya tidak tercakup |
| pergaulan.kenalan.menasihati | 0–2 | "seorang pun dari mereka", padanan umum "kapan boleh menasihati orang" | dibatasi "para kenalan itu"; padanan "kapan menasihati kenalan" | «وَلَا تَعِظَنَّ أَحَدًا مِنْهُمْ» khusus kenalan; jangan sampai terbaca sebagai hukum amar makruf secara umum |
| pergaulan.kenalan.memaafkan | 2 | bait 00439 tidak tercakup | ditambahkan | «وَلَسْتُ أَسْلَمُ مِمَّنْ لَسْتُ أَعْرِفُهُ …» (bukti sudah ada) |
| pergaulan.kenalan.sikap-diri | 0 | "duduk gelisah" tanpa bukti | bukti ditambah | «وَإِذَا جَلَسْتَ فَلَا تَسْتَوْفِزْ» |
| pergaulan.kenalan.sikap-diri | 6 | "tegas kepada mereka" (rujukan kabur) | "Kepada keluarga dan anakmu bersikaplah tegas…" | «وَاجْفُهُمْ مِنْ غَيْرِ عُنْفٍ» kembali ke «أَهْلِكَ وَوَلَدِكَ» |
| pergaulan.kenalan.sikap-diri | 8 | "duduk berlutut seperti hendak menyerang"; menoleh ke belakang tidak ada | "jangan duduk berlutut"; ditambah "jangan banyak menoleh kepada orang di belakangmu" + bukti | «وَلَا تَجْثُ عَلَى رُكْبَتَيْكَ» tanpa "menyerang"; «وَلَا تُكْثِرِ الِالْتِفَاتَ إِلَى مَنْ وَرَاۤءَكَ» |

Yang diperiksa dan dibiarkan: label `wajib` di 00418 («فَيَجِبُ أَلَّا تَسْتَصْغِرَ») tepat. 00414 («فَمَنْ لَا يُحِبُّ لِأَخِيْهِ … فَأُخُوَّتُهُ نِفَاقٌ») dan 00406 («فَالسَّعِيْدُ مَنْ وُعِظَ بِغَيْرِهِ») tidak disandarkan kepada Nabi dalam kitab; butir menulisnya sebagai pernyataan kitab, bukan hadis. Hadis di 00386, 00409, 00410 ditulis "Kitab ini membawakan hadis…" tanpa derajat. Ayat: QS. al-Kahf [18]: 71 dan 28 benar.

#### Kesalahan terjemah kitab (data tidak diubah)

| id | Arab | terjemah | seharusnya |
|---|---|---|---|
| 00365 | فَعَلَيْكَ أَنْ تَتَعَلَّمَ آدَابَ الصُّحْبَةِ | "wajib atasmu mempelajari" | "hendaklah engkau mempelajari" (عليك = anjuran adab) |
| 00448 | وَلَا تَجْثُ عَلَى رُكْبَتَيْكَ | "duduk berlutut (seperti hendak menyerang)" | "duduk berlutut"; tambahan dalam kurung tidak ada di Arab |
| 00405 | وَلٰكِنَّ الْعَبْدَ قَدْ يَتَسَلَّى بِهِ | "terkadang seorang hamba diuji dengannya" | menurut data Arab "kadang seorang hamba menghibur diri dengannya"; terjemah mengikuti nuskhah «يُبْتَلَى». Perlu disamakan dengan edisi pegangan (tidak dipakai di butir) |
| 00409 | فَعَلَيْكَ حُقُوْقٌ يُوْجِبُهَا عَقْدُ الصُّحْبَةِ | "hak-hak yang wajib atasmu" | tidak salah, tapi lebih tepat "hak-hak atasmu yang diharuskan oleh ikatan persahabatan" |

#### Butir ragu
Tidak ada.


## Tahap 4: tashih jawaban (26 Des 2026, Claude chat, pemeriksaan kedua)

Diperiksa: 720 butir terhadap teks Arab dan 69 jawaban baku terhadap butirnya. Butir: isi sesuai Arab; 3 disentuh (1 label, 2 keterangan). Jawaban: 17 dari 69 diubah.

| simpul | perubahan | alasan |
|---|---|---|
| ketaatan.niat-ilmu | "didoakan malaikat" → malaikat membentangkan sayapnya | 00005 «تَبْسُطُ لَكَ أَجْنِحَتَهَا» |
| ketaatan.buang-hajat | rincian kiblat menurut fikih ditulis jelas | kalimat lama tidak menjawab |
| ketaatan.bersuci.wudhu | ditambah: mengusap leher tidak disunahkan | Fath al-Mu'in 00105, menukil an-Nawawi |
| ketaatan.bersuci.mandi | ditambah: tarjih an-Nawawi, satu basuhan cukup (najis hukmiyyah) | 00061 berbeda dari yang ditarjih |
| ketaatan.puasa.menjaga-anggota | riwayat "lima perkara membatalkan puasa" dibuang; diganti hukum fikihnya | Ibnul Jauzi, al-Maudhu'at 2/195 |
| maksiat-anggota.lisan.ghibah | riwayat "tiga puluh zina" dibuang; ditambah uzur yang membolehkan | Ibnu Hajar al-Haitami, al-Fatawa al-Kubra 4/242: tampaknya tidak ada asalnya |
| maksiat-anggota.lisan.dusta, .senda-gurau | ditambah pengecualian dari Ihya' | larangan mutlak kitab dirinci pengarangnya sendiri |
| maksiat-anggota.kaki.penguasa-zalim | hadis merendahkan diri kepada orang kaya dibuang | Najmuddin al-Ghazzi, Itqan 2/574: lafaz ini tidak ditemukan |
| maksiat-hati | "cinta dunia pangkal kesalahan" diberi keterangan mursal | az-Zabidi, Takhrij 5/1988 |
| maksiat-hati.hasad | "orang yang hasad kikir" → "orang yang amat kikir (syahih)" | 00321 «وَالشَّحِيْحُ» |
| hasad.bahaya, hasad.pengobatan, riya.bahaya | sandaran hadis Mu'adz dibuang | al-'Iraqi, al-Mughni 1205: sanadnya memuat perawi tak bernama; dimuat Ibnul Jauzi dalam al-Maudhu'at |
| hadis-himpunan, hadis-himpunan.wasiat | hadis Mu'adz tetap, diberi keterangan al-'Iraqi | pertanyaannya memang tentang hadis itu |
| pergaulan.dengan-allah | dua "firman Allah" diterangkan bukan ayat Al-Qur'an, dengan takhrijnya | Kasyful Khafa' 1/229–230 |

Butir: `ketaatan.tidur.lama:1` label `makruh` → `cara` (00152 tidak berlafaz makruh); `pergaulan.dengan-allah:2–3` ditambah "di luar Al-Qur'an".
Belum ditakhrij satu per satu: hadis lain yang dibawakan kitab, antara lain 00009, 00016, 00057, 00131, 00214, 00283. Jawaban menyebutnya sebagai hadis yang dibawakan kitab, tanpa derajat.
Untuk Tahap 5: rujukan `luar:` ke Ihya' dan Fath al-Mu'in tampil berlabel "Luar koleksi", padahal keduanya ada di situs; labelnya perlu disesuaikan. `bh` belum ada di `URUT` (`jawab.mjs`) dan `KITAB_URUT` (`tanya-peta.js`).
