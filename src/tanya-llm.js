// Tanya Kitab — rantai model bahasa, dari yang paling cermat ke cadangan:
//   1. Claude (Anthropic API)  — hanya bila Secret ANTHROPIC_API_KEY dipasang (berbayar, opsional). Tanpa kunci, dilewati.
//   2. Gemini (AI Studio)      — Secret GEMINI_API_KEY.
//   3. Groq                    — Secret GROQ_API_KEY (opsional).
//   4. Workers AI              — cadangan terakhir, selalu ada.
// Nama model bisa diganti lewat variabel ANTHROPIC_MODEL / GEMINI_MODEL / GEMINI_MODEL_CEPAT / GROQ_MODEL (dipisah koma).
// Setiap percobaan (berhasil atau gagal) dicatat ke D1 "tanya_ai" agar terlihat model mana yang menjawab dan mengapa gagal.
import Anthropic from '@anthropic-ai/sdk';

const CLAUDE = 'claude-opus-5-5';
const GEM_MUTU = 'gemini-flash-latest,gemini-2.5-flash,gemini-flash-lite-latest';
const GEM_CEPAT = 'gemini-flash-lite-latest,gemini-flash-latest';
const GROQ = 'openai/gpt-oss-120b,openai/gpt-oss-20b';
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
async function gemini1(env, model, o) {
  if ((BLOK.get(model) || 0) > Date.now()) throw new Error('gemini dilewati (kuota)');
  const cfg = { temperature: o.suhu ?? 0.3, maxOutputTokens: o.maks || 2048 };
  if (o.json) cfg.responseMimeType = 'application/json';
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
    // kuota habis: model ini dilewati sementara agar tidak membuang waktu di setiap pertanyaan
    if (r.status === 429) BLOK.set(model, Date.now() + Math.max(jeda, /PerDay/i.test(x) ? 3600 : 60) * 1000);
    throw new Error('gemini ' + r.status + ' ' + x);
  }
  const d = await r.json();
  const c = (d.candidates || [])[0];
  const t = (c?.content?.parts || []).filter(x => !x.thought).map(x => x.text || '').join('');
  if (!t.trim()) throw new Error('gemini kosong ' + (c?.finishReason || d.promptFeedback?.blockReason || ''));
  return t;
}
async function groq1(env, model, o) {
  const body = { model, messages: [{ role: 'system', content: o.sistem }, { role: 'user', content: o.pesan }], temperature: o.suhu ?? 0.3, max_completion_tokens: o.maks || 2048 };
  if (o.json) body.response_format = { type: 'json_object' };
  if (/gpt-oss/.test(model)) body.reasoning_effort = 'low';
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.GROQ_API_KEY },
    signal: AbortSignal.timeout(o.waktu || 60000), body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('groq ' + r.status);
  const d = await r.json();
  const t = d.choices?.[0]?.message?.content || '';
  if (!t.trim()) throw new Error('groq kosong');
  return t;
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
  if (env.ANTHROPIC_API_KEY) for (const m of daftarM(env.ANTHROPIC_MODEL, CLAUDE)) u.push(['claude', m]);
  if (env.GEMINI_API_KEY) for (const m of daftarM(tingkat === 'cepat' ? env.GEMINI_MODEL_CEPAT : env.GEMINI_MODEL, tingkat === 'cepat' ? GEM_CEPAT : GEM_MUTU)) u.push(['gemini', m]);
  if (env.GROQ_API_KEY) for (const m of daftarM(env.GROQ_MODEL, GROQ)) u.push(['groq', m]);
  u.push(['workers', 'workers']);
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
export async function llm(env, o, ctx) {
  const urut = urutan(env, o.tingkat || (o.cepat ? 'cepat' : 'mutu'));
  const log = [];
  let galat;
  for (let ke = o.mulai || 0; ke < urut.length; ke++) {
    const [p, m] = urut[ke];
    if (o.lewati && o.lewati.includes(m)) continue;
    const t0 = Date.now();
    try {
      const t = p === 'claude' ? await claude1(env, m, o) : p === 'gemini' ? await gemini1(env, m, o) : p === 'groq' ? await groq1(env, m, o) : await workers1(env, o);
      const t2 = String(t).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      if (o.cek && !o.cek(t2)) throw new Error('jawaban tidak sah');
      log.push([Date.now(), o.tahap || '', p, m, Date.now() - t0, 1, null]);
      catatAI(env, ctx, log);
      return { teks: t2, model: p === 'workers' ? 'workers' : m, penyedia: p, ke };
    } catch (e) {
      galat = e;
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
