// Tanya Kitab — kunci frasa & pembersih kutipan (dipakai Worker dan alat/peta/jawab.mjs, jadi harus tetap satu sumber)

const BUANG = new Set(('apa apakah apakan bagaimana bagaimanakah gimana siapa siapakah berapa berapakah sebutkan sebut jelaskan terangkan tolong mohon saja sajakah aja ' +
  'yang dan atau di ke dari dalam pada untuk dengan oleh itu ini adalah ialah yaitu yakni ada tentang menurut mazhab madzhab syafii imam kitab fikih fiqih islam ' +
  'bisa sedang bikin jadi menjadi apa2 dapat dapatkah bisakah akan maka jika kalau bila seseorang orang hal perkara sesuatu suatu sebuah jumlah jumlahnya serta beserta para bagi secara ketika saat sih kah nya ' +
  'al 8 7 5 4 10 11 13 17 18 6 3 14 perincian perinciannya rincian rinciannya semua seluruh daftar').split(' '));
const SAMA = {
  fardu: 'fardhu', fardlu: 'fardhu', fardlunya: 'fardhu', solat: 'shalat', sholat: 'shalat', salat: 'shalat', sembahyang: 'shalat', wudu: 'wudhu', wudlu: 'wudhu', wudhuk: 'wudhu',
  sunnah: 'sunah', sunat: 'sunah', sunnahnya: 'sunah', shaum: 'puasa', shiyam: 'puasa', kawin: 'nikah', qurban: 'kurban', udhhiyah: 'kurban', aqiqah: 'akikah', tayammum: 'tayamum', janabah: 'junub', mayat: 'jenazah', mayit: 'jenazah',
  haram: 'larang', haramkan: 'larang', idah: 'iddah', adzan: 'azan', wanita: 'perempuan', cerai: 'talak', perceraian: 'talak', jenis: 'macam', bagi: 'macam', pembagian: 'macam', definisi: 'arti', maksud: 'arti', erti: 'arti', penyebab: 'sebab',
  jumat: 'jumat', jumuah: 'jumat', baligh: 'balig', ghusl: 'mandi', zuhur: 'zuhur', dzuhur: 'zuhur', dhuhur: 'zuhur', asar: 'ashar', magrib: 'maghrib', ruku: 'rukuk', idulfitri: 'id', iduladha: 'id', qoshor: 'qashar', qasar: 'qashar', qashr: 'qashar', jamaah: 'jamaah', berjamaah: 'jamaah', berjemaah: 'jamaah',
  iktikaf: 'itikaf', thawaf: 'tawaf', mustahik: 'mustahiq', asnaf: 'golongan', ashnaf: 'golongan', kelompok: 'golongan', warisan: 'waris', mewarisi: 'waris', wasiyat: 'wasiat', sembelihan: 'sembelih', menyembelih: 'sembelih', penyembelihan: 'sembelih', sah: 'sah', sahnya: 'sah', saksi: 'saksi', saksinya: 'saksi',
  hawalah: 'hawalah', syirkah: 'syirkah', ramadhan: 'ramadhan', ramadan: 'ramadhan', umroh: 'umrah', khitbah: 'khitbah', fitri: 'fitrah', sembilan: 'sembilan', delapan: '8', tujuh: '7', lima: '5', empat: '4', mal: 'harta',
};
const rapikan = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`ʿʾʼ]/g, '');
// pangkal kata sederhana: cukup untuk menyamakan "membatalkan/pembatal/batalnya" → "batal"
export function pangkal(w) {
  if (SAMA[w]) return SAMA[w];
  let x = w.length > 5 ? w.replace(/(nya|kah)$/, '') : w;
  if (SAMA[x]) return SAMA[x];
  if (x.length > 6) {
    const y = x.replace(/^(memper|diper|per|meng|meny|mem|men|peng|peny|pem|pen|ber|ter|di|me|pe)/, m => (/^(meny|peny)$/.test(m) ? 's' : ''));
    if (y.length >= 4) x = y;
  }
  if (x.length > 6) { const y = x.replace(/(kan|an)$/, ''); if (y.length >= 4) x = y; }
  return SAMA[x] || x;
}
export function tokenKunci(t) {
  // urutan kata yang mengubah makna: "sunah puasa" ≠ "puasa sunah", "fardhu shalat" ≠ "shalat fardhu", "wajib haji" ≠ "siapa yang wajib haji"
  const s = rapikan(t).replace(/matan taqrib|fathul (qarib|muin)|minhaj\w*( thalibin)?/g, ' ')
    .replace(/\b(puasa|sh?[ao]lat|sholat|mandi)[ -](?:yang )?(?:di)?(sunn?ah?|sunat|wajib|far[dl]h?l?u)(?:kan)?\b/g, (_, i, h) => ` ${i === 'puasa' || i === 'mandi' ? i : 'shalat'}x${/^sun/.test(h) ? 'sunah' : 'fardhu'} `)
    .replace(/\b(siapa|orang)( saja)?( yang)?( di)? ?wajib(kan)?\b/g, ' orangwajib ');
  return [...new Set(s.split(/[^a-z0-9]+/).filter(w => w.length > 1 && !BUANG.has(w)).map(pangkal).filter(w => w && !BUANG.has(w)))].sort();
}
// Masukan yang jelas bukan pertanyaan (pemindai celah: "ORDER BY 1-- -", "EXTRACTVALUE(…)", "<script"): ditolak sebelum memakai AI,
// tidak dicatat, dan tidak dibuatkan draf. 25 Des 2026: pemindai seperti ini menghabiskan kuota Gemini sehari dalam 2 menit.
const PINDAI = /\border by \d+\s*(--|#|$)|\bunion (all )?select\b|\b(extractvalue|updatexml|concat|concat_ws|sleep|benchmark|pg_sleep|load_file|elt|char|chr)\s*\(|\binformation_schema\b|\bwaitfor delay\b|--\s*-|\/\*.*?\*\/|<\s*\/?\s*(script|img|svg|iframe)\b|\.\.\/|\$\{|\b(and|or)\b[\s'"(]*(\d+)['"\s]*=\s*['"]?\3\b/i;
export const bukanPertanyaan = t => PINDAI.test(String(t || '')) || (String(t || '').match(/\p{L}/gu) || []).length < 3;
export const kunciFrasa = t => tokenKunci(t).join(' ');
export const JML_LACI = 32;
export function laci(k) { let h = 5381; for (let i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0; return h % JML_LACI; }

// Kutipan untuk ditampilkan: isi tetap persis, hanya penanda olahan berkas yang dibuang.
// ⟪M: a ¶ b⟫ (penjelasan "Maksudnya" dalam terjemah Minhaj) → paragraf sendiri; "()" = tempat nomor catatan kaki yang kosong.
export function bersihKutip(t) {
  return String(t || '')
    .replace(/\s*⟪M:\s*([\s\S]*?)\s*⟫\s*/g, (_, x) => '\n\n**Maksudnya:** ' + x + '\n\n')
    .replace(/[⟪⟫]/g, ' ')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/[ \t]*¶[ \t]*/g, ' ')
    .replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
}
