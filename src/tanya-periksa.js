// Tanya Kitab — pemeriksaan ibarat & kalimat draf OLEH KODE (tanpa AI). Dipakai Worker dan alat/peta/uji-draf.mjs.
// Aturannya (docs/POHON.md §11):
//   Ibarat : wajib tertulis huruf demi huruf (setelah harakat & tanda baca dinormalkan) di halaman/kutipan yang benar-benar diambil,
//            paling sedikit 6 kata, tidak menyeberang dari matan ke hasyiyah; pemilik ucapan ditentukan dari bagian halaman, bukan dari AI.
//   Kalimat: wajib menunjuk ibarat yang lolos; angka harus ada di ibarat sandarannya; klaim ijmak/sepakat harus tertulis di ibarat;
//            nama ulama yang disebut harus ada di ibarat atau pemiliknya. Kalimat yang gagal dibuang dan alasannya dicatat untuk tashih.

export const arNorm = t => String(t || '').replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
export const arKetat = t => ' ' + arNorm(String(t || '').replace(/<[^>]+>/g, ' ')).replace(/[^\u0621-\u064A\u0660-\u0669a-zA-Z0-9]+/g, ' ').trim() + ' ';
const latin = t => ' ' + String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`ʿʾʼ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

// Halaman Turath sering memuat kitab dan hasyiyahnya sekaligus: "… ــ [حاشية الشرواني] …". Pemilik ucapan ditentukan dari bagiannya.
export function bagian(teks) {
  const p = String(teks).split(/\[(حاشية [^\]]{2,40})\]/), out = [{ label: '', teks: p[0] }];
  for (let i = 1; i < p.length; i += 2) out.push({ label: p[i], teks: p[i + 1] || '' });
  return out;
}
// halaman panjang: ambil bagian di sekitar istilah yang dicari, bukan awal halaman saja
export function sekitar(teks, kueri, maks) {
  const kt = String(kueri || '').split(' ').map(w => arNorm(w).replace(/^ال/, '')).filter(w => w.length > 2);
  const B = bagian(teks);
  if (B.length > 1) {
    const kena = B.filter(b => { const t = arNorm(b.teks); return kt.some(w => t.includes(w)); }), pakai = kena.length ? kena : B.slice(0, 1);
    return pakai.map(b => `(bagian: ${b.label || 'kitab asal'})\n` + sekitar(b.teks, kueri, Math.floor(maks / pakai.length))).join('\n');
  }
  if (teks.length <= maks) return teks;
  const potong = teks.split(/(?<=[.،؛:\n])/), n = potong.map(p => { const t = arNorm(p); return kt.filter(w => t.includes(w)).length; });
  let pusat = 0; for (let i = 1; i < n.length; i++) if (n[i] > n[pusat]) pusat = i;
  let a = pusat, b = pusat, pj = potong[pusat].length;
  while (pj < maks && (a > 0 || b < potong.length - 1)) {
    if (a > 0) { a--; pj += potong[a].length; }
    if (pj < maks && b < potong.length - 1) { b++; pj += potong[b].length; }
  }
  return potong.slice(a, b + 1).join('');
}

// sumber: [{kode:'K1'|'H1', jenis:'koleksi'|'luar', teks (Arab lengkap), kitab, penulis, ...}]
// pilih : [{s:'H3', ibarat, arti, pemilik?}] dari model.  → {lolos:[...], buang:[{s, alasan}]}
export function periksaIbarat(pilih, sumber, maks = 8) {
  const peta = new Map(sumber.map(s => [String(s.kode).toUpperCase(), s]));
  const lolos = [], buang = [], lihat = new Set();
  const daftar = (Array.isArray(pilih) ? pilih : []).slice(0, 16);
  for (let j = 0; j < daftar.length; j++) {
    const x = daftar[j];
    const kode = String(x && x.s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const s = peta.get(kode), ib = String(x && x.ibarat || '').trim(), ibN = arKetat(ib);
    const tolak = alasan => buang.push({ s: kode, ibarat: ib.slice(0, 120), alasan });
    if (!s) { tolak('sumber tidak ada'); continue; }
    const nk = ibN.trim() ? ibN.trim().split(' ').length : 0;
    if (nk < 6) { tolak('ibarat kurang dari 6 kata'); continue; }
    if (nk > 160) { tolak('ibarat terlalu panjang'); continue; }
    if (!arKetat(s.teks).includes(ibN)) { tolak('tidak tertulis persis di sumber'); continue; }
    let pemilik = s.penulis || '';
    if (s.jenis === 'luar') {
      const bg = bagian(s.teks).find(b => arKetat(b.teks).includes(ibN));
      if (!bg) { tolak('menyeberang dari kitab ke hasyiyah'); continue; }
      if (bg.label) pemilik = bg.label;
    }
    if (lihat.has(ibN)) { tolak('ganda'); continue; }
    const arti = String(x.arti || '').trim();
    if (arti.length < 10) { tolak('tanpa terjemah'); continue; }
    lihat.add(ibN);
    const rasio = arti.length / ib.length;
    lolos.push({ asal: j + 1, s: kode, jenis: s.jenis, ar: ib, tr: arti, pemilik, ragu: rasio < 0.6 || rasio > 5 ? 'panjang terjemah tidak sebanding' : '' });
    if (lolos.length >= maks) break;
  }
  return { lolos, buang };
}

const ANGKA = t => (String(t || '').match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.'));
const IJMAK = /\b(ijm[ae]k|ijma|sepakat|kesepakatan|tanpa (?:ada )?(?:perselisihan|khilaf))\b/i;
const IJMAK_AR = /(اجماع|اجمعوا|بالاجماع|اتفاق|اتفقوا|بلا خلاف|لا خلاف)/;
// nama ulama yang lazim disebut dalam kalimat ("menurut an-Nawawi", "Ibnu Hajar berpendapat")
const NAMA = /\b(?:imam |syekh |syaikh |al-|an-|ar-|asy-|as-|ad-|az-|ats-|adz-|ash-|ath-)?(nawawi|rafi.?i|ramli|ibnu hajar|ibn hajar|haitami|syarwani|syirbini|khatib|qalyubi|bujairimi|bajuri|baijuri|zakariya|anshari|ghazali|juwaini|imam al-haramain|mawardi|subki|suyuthi|malibari|ibnu qasim|syafi.?i|abu hanifah|malik|ahmad|hanafiyah|malikiyah|hanabilah)\b/gi;

const NAMA_AR = { nawawi: 'نووي', rafii: 'رافعي', ramli: 'رملي', hajar: 'حجر', haitami: 'هيتمي', syarwani: 'شرواني', syirbini: 'شربيني', khatib: 'خطيب', qalyubi: 'قليوبي', bujairimi: 'بجيرمي', bajuri: 'باجوري', baijuri: 'بيجوري', zakariya: 'زكريا', anshari: 'انصاري', ghazali: 'غزالي', juwaini: 'جويني', haramain: 'الحرمين', mawardi: 'ماوردي', subki: 'سبكي', suyuthi: 'سيوطي', malibari: 'مليباري', qasim: 'قاسم', syafii: 'شافعي', hanifah: 'حنيفه', malik: 'مالك', ahmad: 'احمد', hanafiyah: 'حنفيه', malikiyah: 'مالكيه', hanabilah: 'حنابله' };
// kalimat: [{k, i:[nomor ibarat 1-based pada daftar lolos]}], lolos: hasil periksaIbarat  → {kalimat:[{k, i}], buang:[{k, alasan}], cat:[]}
export function periksaKalimat(kalimat, lolos) {
  const ok = [], buang = [], cat = [];
  for (const x of (Array.isArray(kalimat) ? kalimat : []).slice(0, 12)) {
    const k = String(x && x.k || '').replace(/\s*\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
    if (k.length < 12) continue;
    const idx = [...new Set((Array.isArray(x.i) ? x.i : [x.i]).map(Number).filter(n => n >= 1 && n <= lolos.length))];
    if (!idx.length) { buang.push({ k, alasan: 'tidak menunjuk ibarat yang lolos' }); continue; }
    const ib = idx.map(n => lolos[n - 1]);
    const trGab = ib.map(y => y.tr).join(' '), arGab = ib.map(y => y.ar).join(' ');
    const angkaLuput = ANGKA(k).filter(a => !ANGKA(trGab).includes(a) && !ANGKA(arGab).includes(a));
    if (angkaLuput.length) { buang.push({ k, alasan: 'angka ' + angkaLuput.join(', ') + ' tidak ada di ibarat' }); continue; }
    if (IJMAK.test(k) && !IJMAK.test(trGab) && !IJMAK_AR.test(arNorm(arGab))) { buang.push({ k, alasan: 'klaim ijmak/sepakat tidak tertulis di ibarat' }); continue; }
    const nama = [...k.matchAll(NAMA)].map(m => m[1].toLowerCase());
    const dasar = latin(trGab + ' ' + ib.map(y => y.pemilik).join(' ')).replace(/ /g, ''), dasarAr = arNorm(arGab + ' ' + ib.map(y => y.pemilik).join(' '));
    const namaLuput = nama.filter(n => { const key = n.split(' ').pop().replace(/[^a-z]/g, ''); return !dasar.includes(key) && !(NAMA_AR[key] && dasarAr.includes(NAMA_AR[key])); });
    if (namaLuput.length) { buang.push({ k, alasan: 'nama ' + [...new Set(namaLuput)].join(', ') + ' tidak ada di ibarat/pemiliknya' }); continue; }
    ok.push({ k, i: idx });
  }
  if (ok.length && lolos.some(y => y.jenis === 'koleksi') && !ok[0].i.some(n => lolos[n - 1].jenis === 'koleksi')) {
    const j = ok.findIndex(y => y.i.some(n => lolos[n - 1].jenis === 'koleksi'));
    if (j > 0) { ok.unshift(ok.splice(j, 1)[0]); cat.push('kalimat yang bersandar pada kitab koleksi dipindah ke depan'); }
  }
  if (ok.length && !ok[0].i.some(n => lolos[n - 1].jenis === 'koleksi')) cat.push('kalimat pertama belum bersandar pada kitab koleksi (bank mensyaratkannya)');
  for (const y of lolos) if (y.ragu) cat.push(`ibarat ${y.s}: ${y.ragu}`);
  return { kalimat: ok, buang, cat };
}
