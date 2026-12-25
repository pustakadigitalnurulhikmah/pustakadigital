// Halaman terjemah terkunci: disajikan dari paket R2 privat setelah akses diperiksa (docs/KUNCI-TERJEMAH.md).
// Sampai di sini hanya halaman yang tidak ada di aset statis, jadi edisi Arab & pratinjau tidak memakai jatah permintaan Worker.
import DAFTAR from './kunci-daftar.js';

const POLA = /^(\/flipbook\/.+\/)(\d{2,4})\.svg$/;
const INGAT = 5 * 60e3; // akses yang sah diingat 5 menit agar tidak membaca D1 di tiap halaman
const ingat = new Map();

export function halamanTerkunci(jalur) {
  const m = POLA.exec(jalur);
  const e = m && Object.hasOwn(DAFTAR, m[1]) ? DAFTAR[m[1]] : null;
  const p = m ? +m[2] : 0;
  if (!e || p <= e.g || p >= e.n || m[2] !== String(p).padStart(2, '0')) return null;
  return { e, p };
}

const tolak = (s, galat) => new Response(JSON.stringify({ galat }), {
  status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
});

// bolehAkses(slug) → { kunci: token sesi, boleh } ; hanya dipanggil bila KUNCI_TERJEMAH = "1"
export async function sajikanTerkunci(req, env, { e, p }, sesi, bolehAkses) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return tolak(405, 'metode');
  if (env.KUNCI_TERJEMAH === '1') {
    if (!sesi) return tolak(401, 'masuk');
    const kunci = sesi + ' ' + e.k, kini = Date.now();
    if (!(ingat.get(kunci) > kini)) {
      ingat.delete(kunci);
      if (!(await bolehAkses(e.k))) return tolak(403, 'kunci');
      if (ingat.size > 2000) ingat.clear();
      ingat.set(kunci, kini + INGAT);
    }
  }
  const tag = `"${e.f.slice(-20, -4)}-${p}"`;
  const h = {
    'content-type': 'image/svg+xml', 'cache-control': 'private, max-age=86400', etag: tag,
    'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin',
  };
  if ((req.headers.get('if-none-match') || '').replace(/W\//g, '').includes(tag)) return new Response(null, { status: 304, headers: h });
  const i = p - e.g - 1, offset = e.b[i], length = e.b[i + 1] - offset;
  const o = await env.FLIPBOOK.get(e.f, { range: { offset, length } });
  if (!o) return tolak(503, 'paket');
  return new Response(req.method === 'HEAD' ? null : o.body, { headers: { ...h, 'content-encoding': 'gzip' }, encodeBody: 'manual' });
}
