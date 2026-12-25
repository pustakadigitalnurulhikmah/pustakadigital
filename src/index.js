import { tanya, otomatis, buatDraf } from './tanya.js';
import { adminDraf } from './tanya-draf.js';
import { buatCheckoutDoku, cekStatusDoku, verifikasiWebhookDoku, opsiMetodeDoku } from './doku.js';
import { halamanTerkunci, sajikanTerkunci } from './kunci.js';
import { midtransAktif, buatCheckoutMidtrans, cekStatusMidtrans, verifikasiWebhookMidtrans, opsiMetodeMidtrans, petakanStatusMidtrans } from './midtrans.js';
// Pustaka Digital Nurul Hikmah — Worker: aset statis + API akun (login Google), riwayat baca, akses kitab & DOKU Checkout (D1).
const HARI = 86400;
const UMUR_SESI = 180 * HARI;
const COOKIE = 'pd_s';
const ADMIN = ['pustakadigitalnurulhikmah@gmail.com', 'iqbalmuhammad9498@gmail.com'];
const KITAB_OK = /^[a-z0-9][a-z0-9\-]{1,80}$/;
const HARGA_PRO_DEFAULT = 100000;
const HARGA_KITAB_DEFAULT = 10000;

let skemaSiap = false;
async function siapkanSkema(env) {
  if (skemaSiap) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pro (email TEXT PRIMARY KEY, aktif INTEGER NOT NULL DEFAULT 1, sejak INTEGER, catatan TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS dibaca (kunci TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS beli_kitab (email TEXT NOT NULL, kitab TEXT NOT NULL, sejak INTEGER NOT NULL, invoice TEXT, harga INTEGER, PRIMARY KEY (email, kitab))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS harga_kitab (kitab TEXT PRIMARY KEY, harga INTEGER NOT NULL, diperbarui INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS pesanan (invoice TEXT PRIMARY KEY, email TEXT NOT NULL, jenis TEXT NOT NULL, kitab TEXT NOT NULL DEFAULT \'\', judul TEXT NOT NULL DEFAULT \'\', jumlah INTEGER NOT NULL, status TEXT NOT NULL DEFAULT \'PENDING\', kanal TEXT, doku_url TEXT, dibuat INTEGER NOT NULL, dibayar INTEGER)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_pesanan_email ON pesanan(email, dibuat DESC)'),
  ]);
  skemaSiap = true;
}

const isAdmin = (u) => !!u && ADMIN.includes(String(u.email || '').toLowerCase());

async function cekPro(env, email) {
  if (!email) return false;
  const r = await env.DB.prepare('SELECT aktif FROM pro WHERE email = ?').bind(String(email).toLowerCase()).first();
  return !!(r && r.aktif);
}

async function daftarKitabDimiliki(env, email) {
  if (!email) return [];
  const { results } = await env.DB.prepare('SELECT kitab FROM beli_kitab WHERE email = ? ORDER BY sejak DESC').bind(String(email).toLowerCase()).all();
  return results.map((r) => r.kitab);
}

async function hargaKitab(env, kitab) {
  if (kitab === '__pro__') {
    const r = await env.DB.prepare('SELECT harga FROM harga_kitab WHERE kitab = ?').bind('__pro__').first();
    return r && r.harga >= 1000 ? r.harga : HARGA_PRO_DEFAULT;
  }
  if (!kitab || !KITAB_OK.test(kitab)) return HARGA_KITAB_DEFAULT;
  const r = await env.DB.prepare('SELECT harga FROM harga_kitab WHERE kitab = ?').bind(kitab).first();
  return r && r.harga >= 1000 ? r.harga : HARGA_KITAB_DEFAULT;
}

function buatNomorInvoice() {
  const d = new Date();
  const ymd = d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
  const b = crypto.getRandomValues(new Uint8Array(4));
  const rnd = [...b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `PD-${ymd}-${rnd}`;
}

async function aktifkanPesanan(env, order, kanal) {
  const kini = Math.floor(Date.now() / 1000);
  const email = String(order.email || '').toLowerCase();
  const q = [
    env.DB.prepare("UPDATE pesanan SET status = 'SUCCESS', kanal = COALESCE(?, kanal), dibayar = COALESCE(dibayar, ?) WHERE invoice = ?")
      .bind(kanal || null, kini, order.invoice),
  ];
  if (order.jenis === 'pro') {
    q.push(
      env.DB.prepare(
        'INSERT INTO pro (email, aktif, sejak, catatan) VALUES (?1, 1, ?2, ?3) ON CONFLICT(email) DO UPDATE SET aktif = 1, sejak = COALESCE(pro.sejak, ?2), catatan = ?3'
      ).bind(email, kini, 'DOKU ' + order.invoice)
    );
  } else if (order.jenis === 'kitab' && KITAB_OK.test(order.kitab || '')) {
    q.push(
      env.DB.prepare(
        'INSERT INTO beli_kitab (email, kitab, sejak, invoice, harga) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(email, kitab) DO NOTHING'
      ).bind(email, order.kitab, kini, order.invoice, order.jumlah)
    );
  }
  await env.DB.batch(q);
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

async function api(req, env, url, ctx) {
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/konfig') return json({ clientId: env.GOOGLE_CLIENT_ID || '', provider: midtransAktif(env) ? 'midtrans' : 'doku' }, 200, { 'cache-control': 'public, max-age=60' });

  // Webhook HTTP Notification dari Midtrans (server-to-server, diverifikasi dengan SHA-512).
  if (p === '/api/midtrans/webhook' && m === 'POST') {
    await siapkanSkema(env);
    const rawBody = await req.text();
    let data;
    try { data = JSON.parse(rawBody); } catch { return json({ ok: false, galat: 'json' }, 400); }
    const cek = await verifikasiWebhookMidtrans(data, env);
    if (!cek.sah) return json({ ok: false, galat: cek.alasan }, 401);
    const inv = String(data.order_id || '').trim();
    const fwdTarget = inv.startsWith('KU-')
      ? 'https://kasumum.my.id/api/midtrans/webhook'
      : inv.startsWith('BA')
        ? 'https://beritaaceh.my.id/api/midtrans/webhook'
        : inv.startsWith('IW-')
          ? 'https://iqbalweb.my.id/api/midtrans/webhook'
          : '';
    if (fwdTarget) {
      try {
        const r = await fetch(fwdTarget, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: rawBody });
        return json({ ok: r.ok, forwarded: fwdTarget }, r.ok ? 200 : 502);
      } catch {
        return json({ ok: false, galat: 'forward' }, 502);
      }
    }
    const { status, kanal } = petakanStatusMidtrans(data);
    if (inv) {
      const order = await env.DB.prepare('SELECT * FROM pesanan WHERE invoice = ?').bind(inv).first();
      if (order && order.status !== 'SUCCESS') {
        if (status === 'SUCCESS') {
          const amt = Number(data.gross_amount);
          if (!amt || Math.round(amt) === Math.round(order.jumlah)) {
            await aktifkanPesanan(env, order, kanal);
          }
        } else if (status === 'EXPIRED' && order.status === 'PENDING') {
          await env.DB.prepare("UPDATE pesanan SET status = 'EXPIRED' WHERE invoice = ? AND status = 'PENDING'").bind(inv).run();
        }
      }
    }
    return json({ ok: true });
  }

  // Webhook HTTP Notification dari DOKU (server-to-server, diverifikasi dengan HMAC-SHA256).
  if (p === '/api/doku/webhook' && m === 'POST') {
    await siapkanSkema(env);
    const rawBody = await req.text();
    const cek = await verifikasiWebhookDoku(req, rawBody, env, '/api/doku/webhook');
    if (!cek.sah) return json({ ok: false, galat: cek.alasan }, 401);
    let data;
    try { data = JSON.parse(rawBody); } catch { return json({ ok: false, galat: 'json' }, 400); }
    const inv = String((data.order && data.order.invoice_number) || '').trim();
    const st = String((data.transaction && data.transaction.status) || '').toUpperCase();
    const kanal = String((data.channel && data.channel.id) || (data.service && data.service.id) || '');
    // Teruskan webhook produk lain yang berbagi akun DOKU Pustaka Digital (KU- Kas Umum, BA Berita Aceh, IW- Iqbal Web).
    const fwdTarget = inv.startsWith('KU-')
      ? 'https://kasumum.my.id/api/doku/webhook'
      : inv.startsWith('BA')
        ? 'https://beritaaceh.my.id/api/doku/webhook'
        : inv.startsWith('IW-')
          ? 'https://iqbalweb.my.id/api/doku/webhook'
          : '';
    if (fwdTarget) {
      const fwdHeaders = new Headers({ 'Content-Type': 'application/json' });
      for (const h of ['Client-Id', 'Request-Id', 'Request-Timestamp', 'Signature', 'Request-Target']) {
        const v = req.headers.get(h);
        if (v) fwdHeaders.set(h, v);
      }
      try {
        const r = await fetch(fwdTarget, { method: 'POST', headers: fwdHeaders, body: rawBody });
        return json({ ok: r.ok, forwarded: fwdTarget }, r.ok ? 200 : 502);
      } catch {
        return json({ ok: false, galat: 'forward' }, 502);
      }
    }
    // Sesuai panduan DOKU Checkout: abaikan status FAILED karena pengguna bisa ganti metode; proses hanya saat SUCCESS.
    if (st === 'SUCCESS' && inv) {
      const order = await env.DB.prepare('SELECT * FROM pesanan WHERE invoice = ?').bind(inv).first();
      if (order && order.status !== 'SUCCESS') {
        const amt = Number(data.order && data.order.amount);
        if (!amt || Math.round(amt) === Math.round(order.jumlah)) {
          await aktifkanPesanan(env, order, kanal);
        }
      }
    }
    return json({ ok: true });
  }

  if (m !== 'GET' && !asalSah(req, url)) return json({ galat: 'asal' }, 403);

  await siapkanSkema(env);

  // Daftar harga publik (Pro & kitab).
  if (p === '/api/harga' && m === 'GET') {
    const k = String(url.searchParams.get('k') || '').trim();
    const pro = await hargaKitab(env, '__pro__');
    const kitab = k && KITAB_OK.test(k) ? await hargaKitab(env, k) : HARGA_KITAB_DEFAULT;
    return json({ pro, kitabDefault: HARGA_KITAB_DEFAULT, kitab }, 200, { 'cache-control': 'public, max-age=120' });
  }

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

  if (p === '/api/saya' && m === 'GET') {
    const pro = isAdmin(u) || (await cekPro(env, u.email));
    const kitab = await daftarKitabDimiliki(env, u.email);
    return json({ sub: u.sub, email: u.email, nama: u.nama, foto: u.foto, pro, admin: isAdmin(u), kitab });
  }

  // ===== Pembayaran DOKU Checkout (Per Kitab & Paket Sekaligus / Pustaka Pro) =====
  if (p === '/api/bayar/buat' && m === 'POST') {
    let d;
    try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
    const jenis = d.jenis === 'kitab' ? 'kitab' : 'pro';
    const kitab = jenis === 'kitab' ? String(d.kitab || '').trim().toLowerCase() : '';
    if (jenis === 'kitab' && !KITAB_OK.test(kitab)) return json({ galat: 'Slug kitab tidak sah.' }, 400);

    const email = String(u.email || '').toLowerCase();
    const sudahPro = isAdmin(u) || (await cekPro(env, email));
    if (sudahPro) return json({ sudahAktif: true, jenis: 'pro', pesan: 'Akses semua kitab (Pustaka Pro) sudah aktif di akun Anda.' });

    if (jenis === 'kitab') {
      const milik = await env.DB.prepare('SELECT 1 FROM beli_kitab WHERE email = ? AND kitab = ?').bind(email, kitab).first();
      if (milik) return json({ sudahAktif: true, jenis: 'kitab', kitab, pesan: 'Kitab terjemah ini sudah terbuka di akun Anda.' });
    }

    const hargaDasar = jenis === 'pro' ? await hargaKitab(env, '__pro__') : await hargaKitab(env, kitab);
    const pakaiMidtrans = midtransAktif(env);
    const opsi = pakaiMidtrans ? opsiMetodeMidtrans(d.metode) : opsiMetodeDoku(d.metode);
    const jumlah = hargaDasar + opsi.biayaAdminBank;
    const judulInput = String(d.judul || '').trim().slice(0, 80);
    const judul = jenis === 'pro'
      ? 'Pustaka Pro - Semua Kitab Terjemah'
      : ('Terjemah ' + (judulInput || kitab.replace(/-/g, ' ')));
    const kembaliAman = typeof d.kembali === 'string' && d.kembali.startsWith('/') && !d.kembali.startsWith('//')
      ? d.kembali.slice(0, 180)
      : (jenis === 'kitab' ? `/baca/${kitab}-terjemah` : '/p/daftar-kitab');

    const invoice = buatNomorInvoice();
    const origin = url.origin;
    const callbackUrl = `${origin}/p/pro?inv=${encodeURIComponent(invoice)}&kembali=${encodeURIComponent(kembaliAman)}`;
    const callbackUrlCancel = `${origin}/p/pro?batal=1&kembali=${encodeURIComponent(kembaliAman)}`;

    let doku;
    try {
      doku = pakaiMidtrans
        ? await buatCheckoutMidtrans(env, {
            invoice,
            jumlah: hargaDasar,
            biayaAdminBank: opsi.biayaAdminBank,
            enabledPayments: opsi.enabledPayments,
            email,
            nama: u.nama || email,
            judul,
            callbackUrl,
            callbackUrlCancel,
            overrideNotificationUrl: `${origin}/api/midtrans/webhook`,
          })
        : await buatCheckoutDoku(env, {
            invoice,
            jumlah: hargaDasar,
            biayaAdminBank: opsi.biayaAdminBank,
            paymentMethodTypes: opsi.paymentMethodTypes,
            email,
            nama: u.nama || email,
            judul,
            callbackUrl,
            callbackUrlCancel,
          });
    } catch (e) {
      return json({ galat: String(e && e.message || 'Gagal menghubungi halaman pembayaran.') }, 502);
    }

    const kini = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      'INSERT INTO pesanan (invoice, email, jenis, kitab, judul, jumlah, status, doku_url, dibuat) VALUES (?1, ?2, ?3, ?4, ?5, ?6, \'PENDING\', ?7, ?8)'
    ).bind(invoice, email, jenis, kitab, judul, jumlah, doku.url, kini).run();

    return json({ ok: true, invoice, url: doku.url, jumlah, biaya_admin_bank: opsi.biayaAdminBank, jenis, kitab });
  }

  if (p === '/api/bayar/status' && m === 'GET') {
    const inv = String(url.searchParams.get('inv') || '').trim();
    if (!/^PD-\d{8}-[0-9A-F]{6,12}$/.test(inv)) return json({ galat: 'Nomor tagihan tidak sah.' }, 400);
    const email = String(u.email || '').toLowerCase();
    const order = await env.DB.prepare('SELECT * FROM pesanan WHERE invoice = ?').bind(inv).first();
    if (!order || (order.email !== email && !isAdmin(u))) return json({ galat: 'Pesanan tidak ditemukan.' }, 404);

    let status = order.status;
    let kanal = order.kanal || '';
    if (status !== 'SUCCESS') {
      try {
        const isMidtrans = String(order.doku_url || '').includes('midtrans.com');
        const cek = isMidtrans ? await cekStatusMidtrans(env, inv) : await cekStatusDoku(env, inv);
        if (cek.status === 'SUCCESS') {
          await aktifkanPesanan(env, order, cek.kanal);
          status = 'SUCCESS';
          kanal = cek.kanal;
        } else if (cek.status === 'EXPIRED') {
          await env.DB.prepare("UPDATE pesanan SET status = 'EXPIRED' WHERE invoice = ? AND status = 'PENDING'").bind(inv).run();
          status = 'EXPIRED';
        }
      } catch {}
    }
    return json({
      invoice: order.invoice,
      jenis: order.jenis,
      kitab: order.kitab,
      judul: order.judul,
      jumlah: order.jumlah,
      status,
      kanal,
      doku_url: order.doku_url,
    });
  }

  if (p === '/api/bayar/riwayat' && m === 'GET') {
    const email = String(u.email || '').toLowerCase();
    const { results } = await env.DB.prepare(
      'SELECT invoice, jenis, kitab, judul, jumlah, status, kanal, doku_url, dibuat, dibayar FROM pesanan WHERE email = ? ORDER BY dibuat DESC LIMIT 30'
    ).bind(email).all();
    return json({ pesanan: results });
  }

  // Panel admin: daftar pengguna, aktivasi Pro/per-kitab, transaksi DOKU, & harga khusus per kitab.
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(u)) return json({ galat: 'khusus admin' }, 403);
    // Tanya Kitab: draf jawaban dari jalur pertanyaan baru, untuk ditashih (docs/POHON.md §11)
    if (p.startsWith('/api/admin/tanya-draf')) return adminDraf(req, env, url, q => buatDraf(env, ctx, q));
    if (p === '/api/admin/pengguna' && m === 'GET') {
      const q = '%' + String(url.searchParams.get('q') || '').toLowerCase().slice(0, 80) + '%';
      const { results } = await env.DB.prepare(
        `SELECT p.email, p.nama, p.foto, p.dibuat, p.terakhir, COALESCE(r.aktif, 0) AS pro, r.sejak, r.catatan,
                (SELECT COUNT(*) FROM beli_kitab b WHERE b.email = lower(p.email)) AS jml_kitab
         FROM pengguna p LEFT JOIN pro r ON r.email = lower(p.email)
         WHERE lower(p.email) LIKE ?1 OR lower(p.nama) LIKE ?1
         ORDER BY COALESCE(r.aktif, 0) DESC, p.terakhir DESC LIMIT 300`
      ).bind(q).all();
      const tanpaAkun = (await env.DB.prepare(
        'SELECT r.email, r.aktif AS pro, r.sejak, r.catatan FROM pro r LEFT JOIN pengguna p ON lower(p.email) = r.email WHERE p.email IS NULL AND r.email LIKE ?1'
      ).bind(q).all()).results;
      const jml = await env.DB.prepare(
        `SELECT
          (SELECT COUNT(*) FROM pengguna) AS pengguna,
          (SELECT COUNT(*) FROM pro WHERE aktif = 1) AS pro,
          (SELECT COUNT(*) FROM beli_kitab) AS beli_kitab,
          (SELECT COALESCE(SUM(jumlah), 0) FROM pesanan WHERE status = 'SUCCESS') AS omzet`
      ).first();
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
    if (p === '/api/admin/kitab' && m === 'POST') {
      let d;
      try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
      const email = String(d.email || '').trim().toLowerCase();
      const kitab = String(d.kitab || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ galat: 'email tidak sah' }, 400);
      if (!KITAB_OK.test(kitab)) return json({ galat: 'slug kitab tidak sah' }, 400);
      if (d.aktif === false) {
        await env.DB.prepare('DELETE FROM beli_kitab WHERE email = ? AND kitab = ?').bind(email, kitab).run();
      } else {
        await env.DB.prepare('INSERT INTO beli_kitab (email, kitab, sejak, invoice, harga) VALUES (?1, ?2, ?3, \'MANUAL\', 0) ON CONFLICT(email, kitab) DO NOTHING')
          .bind(email, kitab, Math.floor(Date.now() / 1000)).run();
      }
      return json({ ok: true, email, kitab });
    }
    if (p === '/api/admin/transaksi' && m === 'GET') {
      const { results: pesanan } = await env.DB.prepare(
        'SELECT invoice, email, jenis, kitab, judul, jumlah, status, kanal, dibuat, dibayar FROM pesanan ORDER BY dibuat DESC LIMIT 100'
      ).all();
      const { results: harga } = await env.DB.prepare('SELECT kitab, harga, diperbarui FROM harga_kitab ORDER BY kitab').all();
      return json({ pesanan, harga, defaultPro: HARGA_PRO_DEFAULT, defaultKitab: HARGA_KITAB_DEFAULT });
    }
    if (p === '/api/admin/harga' && m === 'POST') {
      let d;
      try { d = await req.json(); } catch { return json({ galat: 'data' }, 400); }
      const kitab = String(d.kitab || '').trim().toLowerCase();
      if (kitab !== '__pro__' && !KITAB_OK.test(kitab)) return json({ galat: 'slug kitab tidak sah' }, 400);
      const harga = Math.round(Number(d.harga || 0));
      if (harga <= 0) {
        await env.DB.prepare('DELETE FROM harga_kitab WHERE kitab = ?').bind(kitab).run();
        return json({ ok: true, kitab, dihapus: true });
      }
      if (harga < 1000) return json({ galat: 'Harga minimal Rp1.000' }, 400);
      await env.DB.prepare('INSERT INTO harga_kitab (kitab, harga, diperbarui) VALUES (?1, ?2, ?3) ON CONFLICT(kitab) DO UPDATE SET harga = ?2, diperbarui = ?3')
        .bind(kitab, harga, Math.floor(Date.now() / 1000)).run();
      return json({ ok: true, kitab, harga });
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
      try { return await api(req, env, url, ctx); }
      catch (e) { return json({ galat: 'server', pesan: String(e && e.message || e) }, 500); }
    }
    const hal = halamanTerkunci(url.pathname);
    if (hal) {
      try {
        return await sajikanTerkunci(req, env, hal, ambilCookie(req, COOKIE), async (slug) => {
          const u = await penggunaDariSesi(req, env);
          if (!u) return false;
          if (isAdmin(u)) return true;
          await siapkanSkema(env);
          return (await cekPro(env, u.email)) || (await daftarKitabDimiliki(env, u.email)).includes(slug);
        });
      } catch (e) { return json({ galat: 'server' }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
  // Bila kelak ada jadwal Cron (akun berbayar), kitab baru di tanya/data diindeks lewat sini juga
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(otomatis(env).catch(() => {}));
  },
};
