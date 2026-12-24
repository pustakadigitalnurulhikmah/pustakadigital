// Tanya Kitab — rantai model bahasa, dari yang paling cermat ke cadangan:
//   1. Claude (Anthropic API)  — hanya bila Secret ANTHROPIC_API_KEY dipasang (berbayar, opsional). Tanpa kunci, dilewati.
//   2. Gemini (AI Studio)      — Secret GEMINI_API_KEY.
//   3. Mistral / Cerebras / Groq / OpenRouter — opsional, masing-masing hanya bila Secret-nya dipasang:
//      MISTRAL_API_KEY, CEREBRAS_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY.
//   4. Gemini Flash-Lite, lalu Workers AI — cadangan terakhir.
// Nama model bisa diganti lewat variabel ANTHROPIC_MODEL / GEMINI_MODEL / GEMINI_MODEL_CEPAT / MISTRAL_MODEL / CEREBRAS_MODEL /
// GROQ_MODEL / OPENROUTER_MODEL (dipisah koma). Urutan penyedia bisa diganti lewat variabel URUTAN, mis. "claude,mistral,gemini,workers"
// (gemini = Flash, gemini-lite = Flash-Lite), setelah diuji dengan /tanya/uji.
// Setiap percobaan (berhasil atau gagal) dicatat ke D1 "tanya_ai" agar terlihat model mana yang menjawab dan mengapa gagal.
import Anthropic from '@anthropic-ai/sdk';

const CLAUDE = 'claude-opus-5-5';
const GEM_MUTU = 'gemini-flash-latest,gemini-3.5-flash';
const GEM_LITE = 'gemini-flash-lite-latest';
const MISTRAL = 'mistral-large-latest,mistral-medium-latest,mistral-small-latest';
const CEREBRAS = 'gpt-oss-120b,qwen-3.8-27b';
const GROQ = 'openai/gpt-oss-120b,openai/gpt-oss-20b';
const OPENROUTER = 'deepseek/deepseek-v4-flash:free';
const OAI = {
  mistral: ['https://api.mistral.ai/v1/chat/completions', 'MISTRAL_API_KEY', 'MISTRAL_MODEL', MISTRAL],
  cerebras: ['https://api.cerebras.ai/v1/chat/completions', 'CEREBRAS_API_KEY', 'CEREBRAS_MODEL', CEREBRAS],
  groq: ['https://api.groq.com/openai/v1/chat/completions', 'GROQ_API_KEY', 'GROQ_MODEL', GROQ],
  openrouter: ['https://openrouter.ai/api/v1/chat/completions', 'OPENROUTER_API_KEY', 'OPENROUTER_MODEL', OPENROUTER],
};
// Urutan dari uji 20 Des 2026: Gemini Flash paling bagus tapi jatah harian gratisnya kecil (cepat habis, lalu otomatis dilewati);
// GPT-OSS 120B di Groq paling andal sesudahnya; Mistral menunggu paketnya aktif; lalu Flash-Lite dan GPT-OSS 20B.
// Workers AI TIDAK dipakai untuk menulis jawaban: jatah gratisnya (10.000 neuron/hari) harus dihemat untuk pencarian
// (bge-m3 + reranker). Ia hanya dipakai bila tidak ada satu pun kunci penyedia lain (atau ditulis di URUTAN).
// Bentuk 'penyedia:model' memilih satu model saja dari penyedia itu.
// Mistral dikeluarkan dari urutan baku (24 Des 2026): kuncinya terpasang tetapi paketnya tidak aktif (402/403), hanya membuang waktu.
const URUT_BAKU = 'claude,gemini,groq:openai/gpt-oss-120b,cerebras,openrouter,gemini-lite,groq:openai/gpt-oss-20b';
const WAI = '@cf/aisingapore/gemma-sea-lion-v4-27b-it';
const daftarM = (v, d) => String(v || d).split(',').map(x => x.trim()).filter(Boolean);

async function claude1(env, model, o) {
  const c = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: o.waktu || 90000 });
  const r = await c.beta.messages.create({
    model, max_tokens: Math.max(o.maks || 2048, 2048),
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: { effort: o.tingkat === 'cepat' ? 'low' : 'medium' },
    system: o.sistem + (o.json ? '\nBalas HANYA dengan JSON yang sah, tanpa teks lain.' : ''),
    messages: [{ role: 'user', content: o.pesan }],
  });
  if (r.stop_reason === 'refusal') throw new Error('claude menolak');
  const t = r.content.filter(b => b.type === 'text').map(b => b.text).join('');
  if (!t.trim()) throw new Error('claude kosong');
  return t;
}
const BLOK = new Map(); // model → waktu boleh dicoba lagi
async function gemini1(env, model, o, ulang) {
  if ((BLOK.get(model) || 0) > Date.now()) throw new Error('gemini dilewati (kuota)');
  const cfg = { temperature: o.suhu ?? 0.3, maxOutputTokens: o.maks || 2048 };
  if (o.json) cfg.responseMimeType = 'application/json';
  // tingkat berpikir (Gemini 3.x): "low" mempercepat jalur ibarat; bila model menolak parameternya, dicoba sekali tanpa itu
  if (o.pikir && !o.tanpaPikir) cfg.thinkingConfig = { thinkingLevel: o.pikir };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(o.waktu || 60000),
    body: JSON.stringify({ systemInstruction: { parts: [{ text: o.sistem }] }, contents: [{ role: 'user', parts: [{ text: o.pesan }] }], generationConfig: cfg }),
  });
  if (!r.ok) {
    let x = '', jeda = 0;
    try {
      const e = (await r.json()).error || {};
      const det = e.details || [];
      const v = det.flatMap(d => d.violations || []).map(v => v.quotaId || v.quotaMetric).filter(Boolean);
      const rd = det.map(d => d.retryDelay).find(Boolean);
      if (rd) jeda = parseFloat(rd) || 0;
      x = (v.length ? v.join(',') : String(e.message || '').slice(0, 120)) + (rd ? ' retry ' + rd : '');
    } catch (e) {}
    if (r.status === 429) {
      const harian = /PerDay/i.test(x);
      // batas per menit: jawaban boleh lama, jadi tunggu sebentar lalu coba sekali lagi daripada turun ke model yang lebih lemah
      if (!harian && !ulang && jeda > 0 && jeda <= 30) { await new Promise(z => setTimeout(z, (jeda + 1) * 1000)); return gemini1(env, model, o, true); }
      BLOK.set(model, Date.now() + (harian ? Math.max(jeda, 3600) : Math.max(jeda, 20)) * 1000);
    }
    if (r.status === 400 && cfg.thinkingConfig && /think/i.test(x)) return gemini1(env, model, { ...o, tanpaPikir: true }, ulang);
    if (r.status === 404) BLOK.set(model, Date.now() + 86400000); // model tidak tersedia untuk kunci ini
    // "high demand" (503) biasanya sebentar: jalur satu model menunggu 4 dtk lalu mencoba sekali lagi
    if (r.status === 503 && o.hanya && !ulang) { await new Promise(z => setTimeout(z, 4000)); return gemini1(env, model, o, true); }
    throw new Error('gemini ' + r.status + ' ' + x);
  }
  const d = await r.json();
  const c = (d.candidates || [])[0];
  const t = (c?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
  if (!t.trim()) throw new Error('gemini kosong ' + (c?.finishReason || d.promptFeedback?.blockReason || ''));
  return t;
}
// Pangkas pesan per blok (dipisah baris kosong): blok pertama (pertanyaan) dan blok penutup yang bukan kutipan
// (mis. kalimat jawaban untuk diperiksa) selalu dipertahankan; kutipan paling bawah dibuang lebih dulu.
function muatkan(t, maxKar) {
  if (t.length <= maxKar) return t;
  const b = t.split('\n\n');
  const kepala = b[0], ekor = b.length > 1 && !/^(Kutipan|Halaman) \d/.test(b[b.length - 1]) ? b[b.length - 1] : '';
  const tengah = b.slice(1, ekor ? -1 : undefined);
  let sisa = maxKar - kepala.length - ekor.length - 4;
  const ambil = [];
  for (const x of tengah) {
    if (sisa <= 300) break;
    const y = x.length > sisa ? x.slice(0, sisa) : x;
    ambil.push(y); sisa -= y.length + 2;
  }
  return [kepala, ...ambil, ...(ekor ? [ekor] : [])].join('\n\n');
}
// penyedia berformat OpenAI (Mistral, Cerebras, Groq, OpenRouter)
async function oai1(env, p, model, o) {
  const [url, kunci] = OAI[p];
  let pesan = o.pesan, maks = o.maks || 2048;
  if (p === 'groq') {
    // paket gratis Groq membatasi ±8.000 token per menit, termasuk jawaban: pangkas kutipan paling bawah agar muat
    maks = Math.min(maks, 2200);
    pesan = muatkan(pesan, Math.max(4000, Math.floor((7400 - maks) * 2.6) - o.sistem.length));
  }
  const body = { model, messages: [{ role: 'system', content: o.sistem }, { role: 'user', content: pesan }], temperature: o.suhu ?? 0.3, max_tokens: maks };
  // Groq menolak keras JSON yang cacat (galat 400); di sana JSON dibaca dari teks biasa lalu diperiksa
  if (o.json && p !== 'groq') body.response_format = { type: 'json_object' };
  if (/gpt-oss/.test(model)) body.reasoning_effort = o.tingkat === 'cepat' ? 'low' : 'medium';
  const h = { 'content-type': 'application/json', authorization: 'Bearer ' + env[kunci] };
  if (p === 'openrouter') { h['http-referer'] = 'https://pustakadigital.com'; h['x-title'] = 'Pustaka Digital - Tanya Kitab'; }
  const kunciBlok = p + ':' + model;
  if ((BLOK.get(kunciBlok) || 0) > Date.now()) throw new Error(p + ' dilewati (batas)');
  let r;
  for (let coba = 0; coba < 2; coba++) {
    r = await fetch(url, { method: 'POST', headers: h, signal: AbortSignal.timeout(o.waktu || 60000), body: JSON.stringify(body) });
    if (r.status !== 429) break;
    // batas per menit: jawaban boleh lama, tunggu sesuai saran penyedia (maks 30 dtk) lalu coba sekali lagi
    const ra = parseFloat(r.headers.get('retry-after') || '0') || 0;
    if (coba || !(ra > 0 && ra <= 30)) { BLOK.set(kunciBlok, Date.now() + Math.max(ra, 20) * 1000); break; }
    await new Promise(z => setTimeout(z, (ra + 1) * 1000));
  }
  if (!r.ok) {
    let x = '';
    try {
      const raw = await r.text();
      let m = raw; try { const j = JSON.parse(raw); m = (j.error && (j.error.message || j.error)) || j.message || raw; } catch (e) {}
      // buang nama organisasi; simpan jenis batas (per menit/per hari) dan lama tunggunya
      x = String(m).replace(/ in organization `[^`]*`/, '').replace(/ service tier `[^`]*`/, '').slice(0, 200);
      const tg = /try again in (?:(\d+)h)?(?:(\d+)m)?([\d.]+)?s?/i.exec(String(m));
      if (r.status === 429 && tg) { const dt = (+(tg[1] || 0)) * 3600 + (+(tg[2] || 0)) * 60 + (+(tg[3] || 0)); if (dt > 0) BLOK.set(kunciBlok, Date.now() + Math.max(dt, 20) * 1000); }
    } catch (e) {}
    if (r.status === 401 || r.status === 402 || r.status === 403 || r.status === 404) BLOK.set(kunciBlok, Date.now() + 3600000); // kunci/paket tidak mengizinkan model ini
    throw new Error(p + ' ' + r.status + ' ' + x);
  }
  const d = await r.json();
  const t = d.choices?.[0]?.message?.content || '';
  if (!String(t).trim()) throw new Error(p + ' kosong');
  return typeof t === 'string' ? t : JSON.stringify(t);
}
async function workers1(env, o) {
  const x = await env.AI.run(WAI, { messages: [{ role: 'system', content: o.sistem + (o.json ? '\nBalas HANYA dengan JSON yang sah.' : '') }, { role: 'user', content: o.pesan }], max_tokens: Math.min(o.maks || 1024, 2500), temperature: o.suhu ?? 0.3 });
  const t = (x && (x.response || x.choices?.[0]?.message?.content)) || '';
  if (!String(t).trim()) throw new Error('workers kosong');
  return typeof t === 'string' ? t : JSON.stringify(t);
}

// urutan penyedia untuk satu tingkat: 'cepat' (memahami pertanyaan, indeks) atau 'mutu' (ringkasan, pemeriksa)
export function urutan(env, tingkat) {
  const u = [];
  for (const p of daftarM(env.URUTAN, URUT_BAKU)) {
    if (p === 'claude' && env.ANTHROPIC_API_KEY) for (const m of daftarM(env.ANTHROPIC_MODEL, CLAUDE)) u.push(['claude', m]);
    else if (p === 'gemini' && env.GEMINI_API_KEY) {
      // tahap cepat (memahami pertanyaan) cukup Flash-Lite lebih dulu; tahap mutu memakai Flash
      for (const m of tingkat === 'cepat' ? daftarM(env.GEMINI_MODEL_CEPAT, GEM_LITE) : daftarM(env.GEMINI_MODEL, GEM_MUTU)) u.push(['gemini', m]);
    } else if (p === 'gemini-lite' && env.GEMINI_API_KEY) for (const m of daftarM(env.GEMINI_MODEL_LITE, GEM_LITE)) { if (!u.some(x => x[1] === m)) u.push(['gemini', m]); }
    else if (p.includes(':')) { const i = p.indexOf(':'), pp = p.slice(0, i), m = p.slice(i + 1); if (OAI[pp] && env[OAI[pp][1]] && !u.some(x => x[0] === pp && x[1] === m)) u.push([pp, m]); }
    else if (OAI[p] && env[OAI[p][1]]) for (const m of daftarM(env[OAI[p][2]], OAI[p][3])) { if (!u.some(x => x[0] === p && x[1] === m)) u.push([p, m]); }
    else if (p === 'workers') u.push(['workers', 'workers']);
  }
  if (!u.length) u.push(['workers', 'workers']);
  return u;
}

let LOG_SIAP = false;
function catatAI(env, ctx, baris) {
  if (!env.DB || !baris.length) return;
  const kerja = (async () => {
    try {
      if (!LOG_SIAP) {
        await env.DB.prepare('CREATE TABLE IF NOT EXISTS tanya_ai (id INTEGER PRIMARY KEY AUTOINCREMENT, w INTEGER, tahap TEXT, penyedia TEXT, model TEXT, ms INTEGER, ok INTEGER, galat TEXT)').run();
        LOG_SIAP = true;
      }
      await env.DB.batch(baris.map(b => env.DB.prepare('INSERT INTO tanya_ai (w,tahap,penyedia,model,ms,ok,galat) VALUES (?,?,?,?,?,?,?)').bind(...b)));
    } catch (e) {}
  })();
  if (ctx) ctx.waitUntil(kerja);
}

// o: {sistem, pesan, json, tingkat:'cepat'|'mutu', tahap (nama untuk log), maks, suhu, waktu, cek(teks)->bool, lewati:[model], mulai:index}
// Hasil: {teks, model, penyedia, ke (urutan penyedia yang dipakai)}
// o.hanya = "penyedia:model" (mis. "gemini:gemini-3.5-flash"): pakai SATU model itu saja, tanpa rantai cadangan.
// Dipakai jalur pertanyaan baru (pencari ibarat): lebih baik menunggu kuota pulih daripada turun ke model yang lemah.
// Boleh beberapa model setara dipisah koma (mis. dua Gemini Flash): dicoba berurutan bila yang pertama sibuk (503) atau tidak tersedia.
export function satuModel(env, spek) {
  const u = [];
  for (const x of String(spek || '').split(',').map(y => y.trim()).filter(Boolean)) {
    const i = x.indexOf(':'), p = i > 0 ? x.slice(0, i) : '', m = i > 0 ? x.slice(i + 1) : '';
    const ada = p === 'claude' ? !!env.ANTHROPIC_API_KEY : p === 'gemini' ? !!env.GEMINI_API_KEY : p === 'workers' ? !!env.AI : OAI[p] ? !!env[OAI[p][1]] : false;
    if (ada && m) u.push([p, m]);
  }
  return u;
}
export async function llm(env, o, ctx) {
  const urut = o.hanya ? satuModel(env, o.hanya) : urutan(env, o.tingkat || (o.cepat ? 'cepat' : 'mutu'));
  if (!urut.length) throw new Error('model tidak tersedia: ' + o.hanya);
  const log = [];
  let galat;
  for (let ke = o.mulai || 0; ke < urut.length; ke++) {
    const [p, m] = urut[ke];
    if (o.lewati && o.lewati.includes(m)) continue;
    const t0 = Date.now();
    try {
      const t = p === 'claude' ? await claude1(env, m, o) : p === 'gemini' ? await gemini1(env, m, o) : p === 'workers' ? await workers1(env, o) : await oai1(env, p, m, o);
      const t2 = String(t).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (o.cek && !o.cek(t2)) throw new Error('jawaban tidak sah');
      log.push([Date.now(), o.tahap || '', p, m, Date.now() - t0, 1, null]);
      catatAI(env, ctx, log);
      return { teks: t2, model: p === 'workers' ? 'workers' : m, penyedia: p, ke };
    } catch (e) {
      galat = e;
      // server penuh (503) atau tidak menjawab: lewati model ini 10 menit, jangan membuat setiap pembaca menunggu ulang
      // jalur satu model (o.hanya): lewati hanya 1 menit, karena tidak ada model lemah yang menggantikannya
      if (p === 'gemini' && /aborted|timeout|gemini 50\d/i.test(String(e && e.message || e))) BLOK.set(m, Date.now() + (o.hanya ? 60000 : 600000));
      log.push([Date.now(), o.tahap || '', p, m, Date.now() - t0, 0, String(e && e.message || e).slice(0, 240)]);
    }
  }
  catatAI(env, ctx, log);
  throw galat || new Error('llm gagal');
}

export function ambilJSON(t) {
  try { return JSON.parse(t); } catch (e) {}
  const s = String(t).replace(/^```(?:json)?\s*|\s*```$/g, '');
  try { return JSON.parse(s); } catch (e) {}
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) try { return JSON.parse(s.slice(a, b + 1)); } catch (e) {}
  const c = s.indexOf('['), d = s.lastIndexOf(']');
  if (c >= 0 && d > c) try { return JSON.parse(s.slice(c, d + 1)); } catch (e) {}
  return null;
}
