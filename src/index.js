import { tanya, otomatis } from './tanya.js';
// Pustaka Digital Nurul Hikmah — Worker: aset statis + API akun (login Google) & sinkron riwayat baca (D1).
const HARI = 86400;
const UMUR_SESI = 180 * HARI;
const COOKIE = 'pd_s';
const ADMIN = ['pustakadigitalnurulhikmah@gmail.com', 'iqbalmuhammad9498@gmail.com'];
const KITAB_OK = /^[a-z0-9][a-z0-9\-]{1,80}$/;
let skemaSiap = false;
async function siapkanSkema(env) {
  if (skemaSiap) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pro (email TEXT PRIMARY KEY, aktif INTEGER NOT NULL DEFAULT 1, sejak INTEGER, catatan TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS dibaca (kunci TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
  ]);
  skemaSiap = true;
}
const isAdmin = (u) => !!u && ADMIN.includes(String(u.email || '').toLowerCase());
async function cekPro(env, email) {
  if (!email) return false;
  const r = await env.DB.prepare('SELECT aktif FROM pro WHERE email = ?').bind(String(email).toLowerCase()).first();
  return !!(r && r.aktif);
}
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

  await siapkanSkema(env);

  // Hitungan baca per kitab (publik, tanpa login).
  if (p === '/api/dibaca' && m === 'GET') {
    const ks = String(url.searchParams.get('k') || '').split(',').filter((k) => KITAB_OK.test(k)).slice(0, 100);
    if (!ks.length) return json({ n: {} });
    const { results } = await env.DB.prepare(`SELECT kunci, n FROM dibaca WHERE kunci IN (${ks.map(() => '?').join(',')})`).bind(...ks).all();
    const n = {};
    for (const x of results) n[x.kunci] = x.n;
    return json({ n }, 200, { 'cache-control': 'public, max-age=300' });
  }
  if (p === '/api/dibaca' && m === 'POST') {
    let d;
    try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
    const k = String(d.k || '');
    if (!KITAB_OK.test(k)) return json({ galat: 'kunci' }, 400);
    await env.DB.prepare('INSERT INTO dibaca (kunci, n) VALUES (?, 1) ON CONFLICT(kunci) DO UPDATE SET n = n + 1').bind(k).run();
    return json({ ok: true });
  }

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

  if (p === '/api/saya' && m === 'GET') return json({ sub: u.sub, email: u.email, nama: u.nama, foto: u.foto, pro: isAdmin(u) || (await cekPro(env, u.email)), admin: isAdmin(u) });

  // Panel admin: daftar pengguna & aktivasi Pro.
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(u)) return json({ galat: 'khusus admin' }, 403);
    if (p === '/api/admin/pengguna' && m === 'GET') {
      const q = '%' + String(url.searchParams.get('q') || '').toLowerCase().slice(0, 80) + '%';
      const { results } = await env.DB.prepare(
        `SELECT p.email, p.nama, p.foto, p.dibuat, p.terakhir, COALESCE(r.aktif, 0) AS pro, r.sejak, r.catatan
         FROM pengguna p LEFT JOIN pro r ON r.email = lower(p.email)
         WHERE lower(p.email) LIKE ?1 OR lower(p.nama) LIKE ?1
         ORDER BY COALESCE(r.aktif, 0) DESC, p.terakhir DESC LIMIT 300`
      ).bind(q).all();
      const tanpaAkun = (await env.DB.prepare(
        'SELECT r.email, r.aktif AS pro, r.sejak, r.catatan FROM pro r LEFT JOIN pengguna p ON lower(p.email) = r.email WHERE p.email IS NULL AND r.email LIKE ?1'
      ).bind(q).all()).results;
      const jml = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM pengguna) AS pengguna, (SELECT COUNT(*) FROM pro WHERE aktif = 1) AS pro').first();
      return json({ pengguna: results, tanpaAkun, jml });
    }
    if (p === '/api/admin/pro' && m === 'POST') {
      let d;
      try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
      const email = String(d.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ galat: 'email tidak sah' }, 400);
      const aktif = d.aktif ? 1 : 0;
      await env.DB.prepare(
        'INSERT INTO pro (email, aktif, sejak, catatan) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(email) DO UPDATE SET aktif = ?2, catatan = COALESCE(?4, pro.catatan), sejak = CASE WHEN ?2 = 1 AND pro.aktif = 0 THEN ?3 ELSE pro.sejak END'
      ).bind(email, aktif, Math.floor(Date.now() / 1000), d.catatan == null ? null : String(d.catatan).slice(0, 200)).run();
      return json({ ok: true, email, aktif });
    }
    return json({ galat: 'tidak ditemukan' }, 404);
  }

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
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // data Tanya Kitab hanya dibaca Worker (env.ASSETS), tidak dibuka untuk umum
    if (url.pathname.startsWith('/tanya/data/')) return new Response('Tidak ditemukan', { status: 404 });
    if (url.pathname === '/api/tanya' || url.pathname.startsWith('/api/tanya/')) {
      try { return await tanya(req, env, url, ctx); }
      catch (e) { return json({ galat: 'server', pesan: String(e && e.message || e) }, 500); }
    }
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url); }
      catch (e) { return json({ galat: 'server' }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
  // Cron: kitab baru di tanya/data otomatis diindeks untuk Tanya Kitab (sedikit demi sedikit tiap jadwal)
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(otomatis(env).catch(() => {}));
  },
};
