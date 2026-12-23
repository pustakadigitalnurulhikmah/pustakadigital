// Integrasi Midtrans Snap API (Production & Sandbox) untuk Pustaka Digital Nurul Hikmah.
// Menggunakan Web Crypto API (kompatibel penuh dengan Cloudflare Workers).

const enc = new TextEncoder();

async function sha512Hex(text) {
  const digest = await crypto.subtle.digest('SHA-512', enc.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function midtransAktif(env) {
  return !!String((env && env.MIDTRANS_SERVER_KEY) || '').trim();
}

export function midtransSnapBaseUrl(env) {
  return env && env.MIDTRANS_SANDBOX === '1'
    ? 'https://app.sandbox.midtrans.com'
    : 'https://app.midtrans.com';
}

export function midtransApiBaseUrl(env) {
  return env && env.MIDTRANS_SANDBOX === '1'
    ? 'https://api.sandbox.midtrans.com'
    : 'https://api.midtrans.com';
}

function authHeader(serverKey) {
  return 'Basic ' + btoa(`${serverKey}:`);
}

export const BIAYA_ADMIN_BANK_VA = 4500;
export const MIDTRANS_QRIS_METHODS = ['other_qris'];
export const MIDTRANS_VA_METHODS = [
  'bca_va',
  'bsi_va',
  'bri_va',
  'bni_va',
  'echannel',
  'permata_va',
  'cimb_va',
  'danamon_va',
];

export function opsiMetodeMidtrans(metode) {
  const m = String(metode || 'qris').toLowerCase();
  if (m === 'va') {
    return { metode: 'va', biayaAdminBank: BIAYA_ADMIN_BANK_VA, enabledPayments: MIDTRANS_VA_METHODS };
  }
  return { metode: 'qris', biayaAdminBank: 0, enabledPayments: MIDTRANS_QRIS_METHODS };
}

export async function buatCheckoutMidtrans(env, {
  invoice,
  jumlah,
  biayaAdminBank = 0,
  enabledPayments,
  email,
  nama,
  judul,
  callbackUrl,
  callbackUrlCancel,
  overrideNotificationUrl,
}) {
  const serverKey = String((env && env.MIDTRANS_SERVER_KEY) || '').trim();
  if (!serverKey) throw new Error('Midtrans belum dikonfigurasi.');

  const namaBersih = String(nama || email || 'Pembaca Pustaka Digital').replace(/[^\w\s.\-']/g, ' ').trim().slice(0, 60) || 'Pembaca';
  const judulBersih = String(judul || 'Akses Pustaka Digital').replace(/[^\w\s.\-()–'']/g, ' ').trim().slice(0, 50) || 'Pustaka Digital';
  const hargaDasar = Math.round(Number(jumlah));
  const adminBank = Math.max(0, Math.round(Number(biayaAdminBank || 0)));
  const total = hargaDasar + adminBank;

  const itemDetails = [{ id: invoice.slice(0, 50), name: judulBersih, price: hargaDasar, quantity: 1 }];
  if (adminBank > 0) {
    itemDetails.push({ id: `${invoice}-ADM`.slice(0, 50), name: 'Biaya admin bank', price: adminBank, quantity: 1 });
  }

  const payload = {
    transaction_details: {
      order_id: invoice,
      gross_amount: total,
    },
    item_details: itemDetails,
    customer_details: {
      first_name: namaBersih,
      email: String(email || ''),
    },
    callbacks: {
      finish: callbackUrl,
      error: callbackUrlCancel || callbackUrl,
      pending: callbackUrl,
    },
    expiry: {
      unit: 'minutes',
      duration: 60,
    },
  };
  if (Array.isArray(enabledPayments) && enabledPayments.length) {
    payload.enabled_payments = enabledPayments;
  }

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Authorization': authHeader(serverKey),
  };
  if (overrideNotificationUrl) {
    headers['X-Override-Notification'] = overrideNotificationUrl;
  }

  const res = await fetch(`${midtransSnapBaseUrl(env)}/snap/v1/transactions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  const payUrl = data && data.redirect_url;
  if (!res.ok || !payUrl) {
    const errMsg = (data && (Array.isArray(data.error_messages) ? data.error_messages.join(', ') : data.status_message)) || text.slice(0, 200);
    throw new Error(`Midtrans Snap gagal (${res.status}): ${errMsg}`);
  }
  return {
    url: payUrl,
    tokenId: data.token || '',
    expiredDate: '',
  };
}

export function petakanStatusMidtrans(data) {
  const tx = String((data && data.transaction_status) || '').toLowerCase();
  const fraud = String((data && data.fraud_status) || '').toLowerCase();
  let status = 'PENDING';
  if (tx === 'settlement' || (tx === 'capture' && fraud !== 'deny' && fraud !== 'challenge')) {
    status = 'SUCCESS';
  } else if (tx === 'expire' || tx === 'cancel' || tx === 'deny') {
    status = 'EXPIRED';
  }
  const ptype = String((data && data.payment_type) || '');
  const vaBank = data && Array.isArray(data.va_numbers) && data.va_numbers[0] && data.va_numbers[0].bank;
  const acq = data && data.acquirer;
  const kanal = vaBank
    ? `${ptype}:${vaBank}`.toUpperCase()
    : acq
      ? `${ptype}:${acq}`.toUpperCase()
      : ptype.toUpperCase();
  return { status, kanal };
}

export async function cekStatusMidtrans(env, invoice) {
  const serverKey = String((env && env.MIDTRANS_SERVER_KEY) || '').trim();
  if (!serverKey) throw new Error('Midtrans belum dikonfigurasi.');

  const res = await fetch(`${midtransApiBaseUrl(env)}/v2/${encodeURIComponent(invoice)}/status`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': authHeader(serverKey),
    },
  });

  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok || !data || String(data.status_code) === '404') {
    return { ok: false, status: 'PENDING', kanal: '', raw: data };
  }
  const { status, kanal } = petakanStatusMidtrans(data);
  return { ok: true, status, kanal, raw: data };
}

export async function verifikasiWebhookMidtrans(data, env) {
  const serverKey = String((env && env.MIDTRANS_SERVER_KEY) || '').trim();
  if (!serverKey) return { sah: false, alasan: 'konfig' };
  if (!data || typeof data !== 'object') return { sah: false, alasan: 'json' };

  const orderId = String(data.order_id || '');
  const statusCode = String(data.status_code || '');
  const grossAmount = String(data.gross_amount || '');
  const incomingSig = String(data.signature_key || '').toLowerCase();
  if (!orderId || !statusCode || !grossAmount || !incomingSig) {
    return { sah: false, alasan: 'field' };
  }
  const expected = await sha512Hex(orderId + statusCode + grossAmount + serverKey);
  if (timingSafeEqualStr(incomingSig, expected)) return { sah: true };
  return { sah: false, alasan: 'signature' };
}
