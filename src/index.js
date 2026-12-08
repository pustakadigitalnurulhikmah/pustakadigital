// Pustaka Digital Nurul Hikmah — Worker: aset statis + API akun (login Google) & sinkron riwayat baca (D1).
const HARI = 86400;
const UMUR_SESI = 180 * HARI;
const COOKIE = 'pd_s';
const KUNCI_OK = /^(fb|fbb|fbp|fbr|fav):[\w\/\-.]{1,160}$/;

const json = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });

function ambilCookie(req, nama) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + nama + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
const setCookie = (v, umur) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${umur}`;

function b64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

let jwksCache = null, jwksWaktu = 0;
async function kunciGoogle() {
  if (jwksCache && Date.now() - jwksWaktu < 3600e3) return jwksCache;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('jwks');
  jwksCache = (await r.json()).keys;
  jwksWaktu = Date.now();
  return jwksCache;
}

async function periksaTokenGoogle(token, clientId) {
  const bag = token.split('.');
  if (bag.length !== 3) throw new Error('format');
  const kepala = JSON.parse(new TextDecoder().decode(b64url(bag[0])));
  const isi = JSON.parse(new TextDecoder().decode(b64url(bag[1])));
  if (kepala.alg !== 'RS256') throw new Error('alg');
  let jwk = (await kunciGoogle()).find((k) => k.kid === kepala.kid);
  if (!jwk) { jwksCache = null; jwk = (await kunciGoogle()).find((k) => k.kid === kepala.kid); }
  if (!jwk) throw new Error('kid');
  const kunci = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const sah = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kunci, b64url(bag[2]), new TextEncoder().encode(bag[0] + '.' + bag[1]));
  if (!sah) throw new Error('tanda tangan');
  const kini = Math.floor(Date.now() / 1000);
  if (isi.aud !== clientId) throw new Error('aud');
  if (isi.iss !== 'accounts.google.com' && isi.iss !== 'https://accounts.google.com') throw new Error('iss');
  if (!(isi.exp > kini - 60)) throw new Error('exp');
  if (!isi.sub) throw new Error('sub');
  return isi;
}

function tokenAcak() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function penggunaDariSesi(req, env) {
  const t = ambilCookie(req, COOKIE);
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const r = await env.DB.prepare(
    'SELECT p.sub, p.email, p.nama, p.foto FROM sesi s JOIN pengguna p ON p.sub = s.sub WHERE s.token = ? AND s.kedaluwarsa > ?'
  ).bind(t, Math.floor(Date.now() / 1000)).first();
  return r ? { ...r, token: t } : null;
}

const asalSah = (req, url) => {
  const o = req.headers.get('origin');
  return !o || o === url.origin;
};

async function api(req, env, url) {
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/konfig') return json({ clientId: env.GOOGLE_CLIENT_ID || '' }, 200, { 'cache-control': 'public, max-age=300' });

  if (m !== 'GET' && !asalSah(req, url)) return json({ galat: 'asal' }, 403);

  if (p === '/api/masuk' && m === 'POST') {
    if (!env.GOOGLE_CLIENT_ID) return json({ galat: 'Login Google belum diaktifkan.' }, 503);
    let d;
    try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
    let isi;
    try { isi = await periksaTokenGoogle(String(d.credential || ''), env.GOOGLE_CLIENT_ID); }
    catch (e) { return json({ galat: 'Token Google tidak sah.' }, 401); }
    const kini = Math.floor(Date.now() / 1000);
    const token = tokenAcak();
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO pengguna (sub, email, nama, foto, dibuat, terakhir) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT(sub) DO UPDATE SET email = ?2, nama = ?3, foto = ?4, terakhir = ?5'
      ).bind(isi.sub, isi.email || '', isi.name || '', isi.picture || '', kini),
      env.DB.prepare('INSERT INTO sesi (token, sub, kedaluwarsa) VALUES (?, ?, ?)').bind(token, isi.sub, kini + UMUR_SESI),
      env.DB.prepare('DELETE FROM sesi WHERE kedaluwarsa < ?').bind(kini),
    ]);
    return json({ sub: isi.sub, email: isi.email || '', nama: isi.name || '', foto: isi.picture || '' }, 200, { 'set-cookie': setCookie(token, UMUR_SESI) });
  }

  const u = await penggunaDariSesi(req, env);

  if (p === '/api/keluar' && m === 'POST') {
    if (u) await env.DB.prepare('DELETE FROM sesi WHERE token = ?').bind(u.token).run();
    return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) });
  }

  if (!u) return json({ galat: 'belum masuk' }, 401);

  if (p === '/api/saya' && m === 'GET') return json({ sub: u.sub, email: u.email, nama: u.nama, foto: u.foto });

  if (p === '/api/riwayat' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT kunci, nilai, waktu FROM riwayat WHERE sub = ?').bind(u.sub).all();
    const items = {};
    for (const r of results) items[r.kunci] = { v: r.nilai, t: r.waktu };
    return json({ items });
  }

  if (p === '/api/riwayat' && m === 'POST') {
    let d;
    try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
    const items = d && typeof d.items === 'object' ? d.items : {};
    const stmt = env.DB.prepare(
      'INSERT INTO riwayat (sub, kunci, nilai, waktu) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(sub, kunci) DO UPDATE SET nilai = ?3, waktu = ?4 WHERE ?4 > riwayat.waktu'
    );
    const q = [];
    for (const [k, x] of Object.entries(items).slice(0, 400)) {
      if (!KUNCI_OK.test(k) || !x || typeof x.t !== 'number') continue;
      const v = x.v == null ? null : String(x.v).slice(0, 8000);
      q.push(stmt.bind(u.sub, k, v, Math.floor(x.t)));
    }
    if (q.length) await env.DB.batch(q);
    return json({ ok: true, n: q.length });
  }

  if (p === '/api/hapus-akun' && m === 'POST') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM riwayat WHERE sub = ?').bind(u.sub),
      env.DB.prepare('DELETE FROM sesi WHERE sub = ?').bind(u.sub),
      env.DB.prepare('DELETE FROM pengguna WHERE sub = ?').bind(u.sub),
    ]);
    return json({ ok: true }, 200, { 'set-cookie': setCookie('', 0) });
  }

  return json({ galat: 'tidak ditemukan' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url); }
      catch (e) { return json({ galat: 'server' }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
};
