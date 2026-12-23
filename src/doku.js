// Integrasi DOKU Checkout API v1 (Production & Sandbox) untuk Pustaka Digital Nurul Hikmah.
// Menggunakan Web Crypto API (kompatibel penuh dengan Cloudflare Workers).

const enc = new TextEncoder();

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

async function sha256Base64(text) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return toBase64(digest);
}

async function hmacSha256Base64(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toBase64(sig);
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function dokuBaseUrl(env) {
  return env.DOKU_SANDBOX === '1' ? 'https://api-sandbox.doku.com' : 'https://api.doku.com';
}

function isoUtcNow() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function uuidV4() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function buatSignatureDoku({ clientId, secretKey, requestId, timestamp, target, bodyStr }) {
  const lines = [
    `Client-Id:${clientId}`,
    `Request-Id:${requestId}`,
    `Request-Timestamp:${timestamp}`,
    `Request-Target:${target}`,
  ];
  let digest = null;
  if (bodyStr != null) {
    digest = await sha256Base64(bodyStr);
    lines.push(`Digest:${digest}`);
  }
  const sig = await hmacSha256Base64(secretKey, lines.join('\n'));
  return { signature: `HMACSHA256=${sig}`, digest };
}

export const BIAYA_ADMIN_BANK_VA = 4500;
export const DOKU_VA_METHODS = [
  'VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI',
  'VIRTUAL_ACCOUNT_BRI',
  'VIRTUAL_ACCOUNT_BNI',
  'VIRTUAL_ACCOUNT_BANK_CIMB',
  'VIRTUAL_ACCOUNT_BANK_PERMATA',
  'VIRTUAL_ACCOUNT_BANK_DANAMON',
  'VIRTUAL_ACCOUNT_BTN',
  'VIRTUAL_ACCOUNT_BNC',
  'VIRTUAL_ACCOUNT_BSS',
  'VIRTUAL_ACCOUNT_BJB',
  'VIRTUAL_ACCOUNT_DOKU',
];

export function opsiMetodeDoku(metode) {
  const m = String(metode || 'va').toLowerCase();
  if (m === 'qris') return { metode: 'qris', biayaAdminBank: 0, paymentMethodTypes: ['QRIS'] };
  if (m === 'ewallet' || m === 'doku') return { metode: 'ewallet', biayaAdminBank: 0, paymentMethodTypes: ['EMONEY_DOKU'] };
  return { metode: 'va', biayaAdminBank: BIAYA_ADMIN_BANK_VA, paymentMethodTypes: DOKU_VA_METHODS };
}

export async function buatCheckoutDoku(env, { invoice, jumlah, biayaAdminBank = 0, paymentMethodTypes, email, nama, judul, callbackUrl, callbackUrlCancel }) {
  const clientId = String(env.DOKU_CLIENT_ID || '').trim();
  const secretKey = String(env.DOKU_SECRET_KEY || '').trim();
  if (!clientId || !secretKey) throw new Error('DOKU belum dikonfigurasi.');

  const target = '/checkout/v1/payment';
  const requestId = uuidV4();
  const timestamp = isoUtcNow();
  const namaBersih = String(nama || email || 'Pembaca Pustaka Digital').replace(/[^\w\s.\-']/g, ' ').trim().slice(0, 60) || 'Pembaca';
  const judulBersih = String(judul || 'Akses Pustaka Digital').replace(/[^\w\s.\-()–'']/g, ' ').trim().slice(0, 60) || 'Pustaka Digital';
  const hargaDasar = Math.round(Number(jumlah));
  const adminBank = Math.max(0, Math.round(Number(biayaAdminBank || 0)));
  const total = hargaDasar + adminBank;
  const lineItems = [{ id: invoice, name: judulBersih, price: hargaDasar, quantity: 1 }];
  if (adminBank > 0) lineItems.push({ id: `${invoice}-ADM`, name: 'Biaya admin bank', price: adminBank, quantity: 1 });
  const payment = { payment_due_date: 60 };
  if (Array.isArray(paymentMethodTypes) && paymentMethodTypes.length) payment.payment_method_types = paymentMethodTypes;

  const payload = {
    order: {
      amount: total,
      invoice_number: invoice,
      currency: 'IDR',
      callback_url: callbackUrl,
      callback_url_cancel: callbackUrlCancel || callbackUrl,
      language: 'ID',
      auto_redirect: true,
      line_items: lineItems,
    },
    payment,
    customer: {
      id: String(email || invoice).slice(0, 64),
      name: namaBersih,
      email: String(email || ''),
    },
  };

  const bodyStr = JSON.stringify(payload);
  const { signature, digest } = await buatSignatureDoku({
    clientId,
    secretKey,
    requestId,
    timestamp,
    target,
    bodyStr,
  });

  const res = await fetch(dokuBaseUrl(env) + target, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Client-Id': clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      'Digest': digest,
      'Signature': signature,
    },
    body: bodyStr,
  });

  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  const payUrl = data && data.response && data.response.payment && data.response.payment.url;
  if (!res.ok || !payUrl) {
    const errMsg = (data && (data.error && data.error.message || (Array.isArray(data.message) ? data.message.join(', ') : data.message))) || text.slice(0, 200);
    throw new Error(`DOKU Checkout gagal (${res.status}): ${errMsg}`);
  }
  return {
    url: payUrl,
    tokenId: data.response.payment.token_id || '',
    expiredDate: data.response.payment.expired_date || '',
  };
}

export async function cekStatusDoku(env, invoice) {
  const clientId = String(env.DOKU_CLIENT_ID || '').trim();
  const secretKey = String(env.DOKU_SECRET_KEY || '').trim();
  if (!clientId || !secretKey) throw new Error('DOKU belum dikonfigurasi.');

  const target = `/orders/v1/status/${encodeURIComponent(invoice)}`;
  const requestId = uuidV4();
  const timestamp = isoUtcNow();
  const { signature } = await buatSignatureDoku({
    clientId,
    secretKey,
    requestId,
    timestamp,
    target,
    bodyStr: null,
  });

  const res = await fetch(dokuBaseUrl(env) + target, {
    method: 'GET',
    headers: {
      'Client-Id': clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      'Signature': signature,
    },
  });

  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok || !data) return { ok: false, status: 'PENDING', kanal: '', raw: data };

  const txStatus = String((data.transaction && data.transaction.status) || (data.order && data.order.status) || '').toUpperCase();
  const kanal = String((data.channel && data.channel.id) || (data.service && data.service.id) || '');
  return {
    ok: true,
    status: txStatus === 'SUCCESS' ? 'SUCCESS' : (txStatus === 'EXPIRED' ? 'EXPIRED' : 'PENDING'),
    kanal,
    raw: data,
  };
}

export async function verifikasiWebhookDoku(req, rawBody, env, defaultTarget) {
  const clientId = String(env.DOKU_CLIENT_ID || '').trim();
  const secretKey = String(env.DOKU_SECRET_KEY || '').trim();
  if (!clientId || !secretKey) return { sah: false, alasan: 'konfig' };

  const hClient = req.headers.get('Client-Id') || req.headers.get('client-id') || '';
  const hReqId = req.headers.get('Request-Id') || req.headers.get('request-id') || '';
  const hTime = req.headers.get('Request-Timestamp') || req.headers.get('request-timestamp') || '';
  const hSig = req.headers.get('Signature') || req.headers.get('signature') || '';
  const hTarget = req.headers.get('Request-Target') || req.headers.get('request-target') || defaultTarget;

  if (!hClient || !hReqId || !hTime || !hSig) return { sah: false, alasan: 'header' };
  if (hClient !== clientId) return { sah: false, alasan: 'client' };

  // Cek dengan target header maupun defaultTarget (jika proxy/DOKU mengirim path berbeda tipis).
  const targets = hTarget === defaultTarget ? [defaultTarget] : [hTarget, defaultTarget];
  for (const t of targets) {
    const { signature } = await buatSignatureDoku({
      clientId,
      secretKey,
      requestId: hReqId,
      timestamp: hTime,
      target: t,
      bodyStr: rawBody,
    });
    if (timingSafeEqualStr(hSig, signature)) return { sah: true };
  }
  return { sah: false, alasan: 'signature' };
}
