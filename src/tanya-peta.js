// Pohon Pengetahuan Tanya Kitab (src/tanya-peta.js)
// Menyambungkan jaringan masalah di D1 (peta_simpul, peta_butir, peta_rujuk, peta_tali, peta_ganti)
// dan vektor simpul 1-bit di KV (peta-b, peta-m) ke mesin Tanya Kitab.
// Saklar: aktif bila parameter URL &peta=1, atau env.PETA === '1' (kecuali &peta=0).

import { llm, ambilJSON } from './tanya-llm.js';
import { kunciFrasa, tokenKunci, laci, bersihKutip } from './tanya-kunci.js';

const EMB = '@cf/baai/bge-m3';
const DIM = 1024, NB = 128, POTONG_VEK = 200;
const QAUL_LABEL = {
  mutamad: 'muktamad',
  ashah: 'al-ashah (kuat)',
  azhar: 'al-azhar (kuat)',
  shahih: 'ash-shahih (kuat)',
  qil: 'pendapat lemah (qil)',
  qadim: 'qaul qadim',
  dhaif: 'pendapat lemah (dhaif)',
  'mazhab-lain': 'mazhab lain',
};
const KITAB_URUT = { mn: 1, fm: 2, mt: 3, fq: 4, ka: 5 };
// Akar pohon: fikih (empat rubu') dan akidah (Kifayatul Awam). Bidang Tauhid hanya ke inti akidah, Fikih hanya ke inti fikih.
const INTI_AKIDAH = new Set(['tauhid', 'ilahiyat', 'nubuwwat', 'samiyyat']);
export const akarSimpul = sid => (INTI_AKIDAH.has(String(sid).split('.')[0]) || String(sid).startsWith('ulama.al-fudhali')) ? 'akidah' : 'fikih';
const BIDANG_AKAR = { Fikih: 'fikih', Tauhid: 'akidah' };

const json = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });

const lat = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’'`ʿʾ]/g, '');

export function petaAktif(env, url) {
  const p = url.searchParams.get('peta');
  if (p === '1') return true;
  if (p === '0') return false;
  return env.PETA === '1';
}

// ---------- Cek kesiapan tabel D1 (di-cache 5 menit di memori Worker) ----------
let D1_STATUS = null, D1_WAKTU = 0;
async function cekD1Peta(env, paksa = false) {
  if (!env.DB) return null;
  if (!paksa && D1_STATUS && Date.now() - D1_WAKTU < 300000) return D1_STATUS;
  try {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM peta_simpul').first();
    D1_STATUS = r && r.n > 0 ? { siap: true, n: r.n } : { siap: false, n: 0 };
  } catch (e) {
    D1_STATUS = { siap: false, n: 0 };
  }
  D1_WAKTU = Date.now();
  return D1_STATUS;
}

function bit(vs) {
  const out = new Uint8Array(vs.length * NB);
  vs.forEach((x, i) => {
    const o = i * NB;
    for (let t = 0; t < DIM; t++) if (x[t] > 0) out[o + (t >> 3)] |= 1 << (t & 7);
  });
  return out;
}

// ---------- Endpoint /api/tanya/peta (status & pembangunan vektor simpul 1-bit) ----------
export async function apiPeta(env, url) {
  const st = await cekD1Peta(env, true);
  if (!st || !st.siap) {
    return json({ siap: false, pesan: 'Tabel peta_simpul di D1 belum dimuat. Jalankan alat/peta/bangun.py terlebih dahulu.' });
  }
  const total = st.n;
  const jmlBag = Math.ceil(total / POTONG_VEK);

  if (url.searchParams.has('vektor')) {
    const no = +url.searchParams.get('vektor');
    if (isNaN(no) || no < 0 || no >= jmlBag) return json({ galat: 'bagian di luar batas', jmlBag }, 404);
    const offset = no * POTONG_VEK;
    const { results: simpuls } = await env.DB.prepare(
      'SELECT id, judul, ar, padanan, bobot, samping FROM peta_simpul WHERE alih IS NULL ORDER BY id LIMIT ? OFFSET ?'
    ).bind(POTONG_VEK, offset).all();
    if (!simpuls.length) return json({ no, status: 'kosong' });

    // Ambil hingga 2 butir pertama per simpul untuk memperkaya makna vektor
    // (subquery, bukan IN (?,?,…): D1 membatasi 100 variabel per pernyataan)
    const { results: butirs } = await env.DB.prepare(
      `SELECT simpul, teks FROM peta_butir
       WHERE urut <= 2 AND simpul IN (SELECT id FROM peta_simpul WHERE alih IS NULL ORDER BY id LIMIT ? OFFSET ?)
       ORDER BY simpul, urut`
    ).bind(POTONG_VEK, offset).all();
    const perS = {};
    for (const b of butirs) (perS[b.simpul] = perS[b.simpul] || []).push(b.teks);

    const teksMasuk = simpuls.map(s => {
      const bt = (perS[s.id] || []).join(' ');
      return [s.judul, s.ar || '', (s.padanan || '').replace(/\s*\|\s*/g, ', '), bt].filter(Boolean).join('. ').slice(0, 1400);
    });
    const vek = [];
    for (let i = 0; i < teksMasuk.length; i += 50) {
      const r = await env.AI.run(EMB, { text: teksMasuk.slice(i, i + 50) });
      vek.push(...r.data);
    }
    const buf = bit(vek);
    const meta = simpuls.map(s => [s.id, s.judul, s.ar || '', s.bobot, s.samping]);
    await env.TANYA.put(`peta-b:${no}`, buf, { metadata: { total, n: simpuls.length } });
    await env.TANYA.put(`peta-m:${no}`, JSON.stringify(meta));
    return json({ no, jmlBag, diindeks: simpuls.length, total });
  }

  if (url.searchParams.has('gabung')) {
    const blok = [], metaAll = [];
    let nTot = 0;
    for (let i = 0; i < jmlBag; i++) {
      const [b, m] = await Promise.all([
        env.TANYA.get(`peta-b:${i}`, { type: 'arrayBuffer' }),
        env.TANYA.get(`peta-m:${i}`, { type: 'json' }),
      ]);
      if (!b || !m) return json({ galat: 'bagian belum siap', bagian: i, jmlBag }, 409);
      const u = new Uint8Array(b);
      blok.push(u);
      metaAll.push(...m);
      nTot += m.length;
    }
    const out = new Uint8Array(nTot * NB);
    let pos = 0;
    for (const u of blok) { out.set(u, pos); pos += u.length; }
    await env.TANYA.put('peta-b', out, { metadata: { total, n: nTot } });
    await env.TANYA.put('peta-m', JSON.stringify({ total, n: nTot, s: metaAll }));
    VEK_PETA = null;
    return json({ selesai: true, digabung: nTot, total });
  }

  const [jmlB, jmlR, jmlG, pm] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM peta_butir').first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM peta_rujuk').first(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM peta_ganti').first(),
    env.TANYA.get('peta-m', { type: 'json' }),
  ]);
  return json({
    siap: true,
    saklar_produksi: env.PETA === '1',
    d1: { simpul: total, butir: jmlB && jmlB.n, rujuk: jmlR && jmlR.n, ganti: jmlG && jmlG.n },
    vektor: { siap: !!(pm && pm.total === total), n: pm ? pm.n : 0, jmlBag },
  });
}

// Dipanggil otomatis() bila paragraf & topik sudah mutakhir
export async function otoPeta(env) {
  const st = await cekD1Peta(env);
  if (!st || !st.siap) return null;
  const pm = await env.TANYA.get('peta-m', { type: 'json' });
  if (pm && pm.total === st.n) return null;
  const jmlBag = Math.ceil(st.n / POTONG_VEK);
  for (let i = 0; i < jmlBag; i++) {
    const g = await env.TANYA.getWithMetadata(`peta-b:${i}`, { type: 'stream' });
    if (g.value) await g.value.cancel();
    if (!g.metadata || g.metadata.total !== st.n) {
      await apiPeta(env, new URL(`https://pustakadigital.com/api/tanya/peta?vektor=${i}`));
      return `peta vektor ${i + 1}/${jmlBag}`;
    }
  }
  await apiPeta(env, new URL('https://pustakadigital.com/api/tanya/peta?gabung=1'));
  return 'peta vektor digabung';
}

let VEK_PETA = null;
async function muatVektorPeta(env) {
  if (VEK_PETA && Date.now() - VEK_PETA.w < 600000) return VEK_PETA;
  const [buf, meta] = await Promise.all([
    env.TANYA.get('peta-b', { type: 'arrayBuffer', cacheTtl: 3600 }),
    env.TANYA.get('peta-m', { type: 'json', cacheTtl: 3600 }),
  ]);
  if (!buf || !meta || !meta.s || buf.byteLength !== meta.s.length * NB) return null;
  VEK_PETA = { bit: new Uint8Array(buf), s: meta.s, w: Date.now() };
  return VEK_PETA;
}

// ---------- Jawaban baku (tanya/jawab/*.json, dibangun alat/peta/jawab.mjs) ----------
// Pertanyaan umum ("apa saja rukun shalat") jawabannya sudah disusun dan diperiksa dari butir pohon, jadi langsung ditampilkan
// tanpa AI: cepat, lengkap, dan tidak memakan kuota. Frasa yang menunjuk simpul tanpa jawaban baku tetap memastikan simpulnya.
const BERKAS = new Map();
function berkasJawab(env, url, nama, asetFn) {
  if (!BERKAS.has(nama)) BERKAS.set(nama, asetFn(env, url, `/tanya/jawab/${nama}.json`).catch(e => { BERKAS.delete(nama); throw e; }));
  return BERKAS.get(nama);
}
// → {id, baku: bool} atau null
export async function simpulFrasa(env, url, teks, asetFn) {
  const k = kunciFrasa(teks);
  if (!k) return null;
  const L = await berkasJawab(env, url, 'frasa-' + laci(k), asetFn);
  const x = Object.prototype.hasOwnProperty.call(L, k) ? L[k] : null;
  return x ? { id: x[0], baku: !!x[1] } : null;
}
export async function hasilBaku(env, url, id, { info, asetFn }) {
  const J = (await berkasJawab(env, url, id.split('.')[0], asetFn))[id];
  if (!J) return null;
  // paragraf yang paling banyak menyandari jawaban didahulukan; urutan kalimat menentukan bila seri
  const par = new Map();
  J.k.forEach(([, n], i) => n.forEach(x => {
    const [slug, pid, unit] = J.r[x], kk = slug + ':' + pid;
    const p = par.get(kk) || { slug, pid, unit, skor: 0, i };
    p.skor += i === 0 ? 1.5 : 1; par.set(kk, p);
  }));
  // tiap kalimat harus punya sedikitnya satu kutipan di bawahnya
  const pilih = [], ambil = p => { if (p && !pilih.includes(p) && info[p.slug] && pilih.length < 7) pilih.push(p); };
  for (const [, n] of J.k) {
    const c = n.map(x => par.get(J.r[x][0] + ':' + J.r[x][1]));
    if (!c.some(p => pilih.includes(p))) ambil(c.slice().sort((a, b) => b.skor - a.skor)[0]);
  }
  const sisa = [...par.values()].sort((a, b) => b.skor - a.skor || a.i - b.i);
  for (const p of sisa) if (pilih.length < 4 || (p.i === 0 && pilih.length < 6)) ambil(p);
  await Promise.all(pilih.map(async p => { p.d = (await asetFn(env, url, `/tanya/data/${p.slug}/p${String(Math.floor(p.unit / 20)).padStart(3, '0')}.json`))[p.unit % 20]; }));
  const ada = pilih.filter(p => p.d && String(p.d[0]) === p.pid), lepas = /^(modern|soal)\./.test(id);
  if (!ada.length) return null;
  const no = new Map(ada.map((p, i) => [p.slug + ':' + p.pid, i + 1]));
  const sorot = {}, sumber = new Set();
  for (const [, n] of J.k) for (const x of n) {
    const [slug, pid, , b] = J.r[x], m = no.get(slug + ':' + pid);
    if (m) { sumber.add(m); (sorot[m] = sorot[m] || []).includes(b) || sorot[m].push(b); }
  }
  return {
    hasil: ada.map(p => bentukKutipan(info[p.slug], p.d, p.slug, 0.99)),
    pohon: { akar: akarSimpul(id), ...(lepas ? { lepas: id.split('.')[0] } : {}), simpul: [{ id, judul: J.j, ar: J.a, tarjih: false }], ganti: [], butir: [], baku: { teks: J.k.length > 2 ? J.k[0][0] + '\n\n' + J.k.slice(1).map(x => x[0]).join(' ') : J.k.map(x => x[0]).join(' '), kalimat: J.k.length, sumber: [...sumber].sort((a, b) => a - b), sorot, luar: J.l || [] } },
  };
}
export function bentukKutipan(k, d, slug, skor) {
  const [pid, bab, sub, hal, ar, tr] = d;
  return {
    kitab: slug, judul: k.judul, grup: k.grup, bidang: k.bidang, penulis: k.penulis,
    pid: String(pid), bab, sub, hal, ar: bersihKutip(ar), tr: bersihKutip(tr),
    url: k.baca + (hal ? '#hal-' + hal : ''), halaman: k.halaman, skor,
  };
}
// pertanyaan yang meminta seluruh butir, bukan satu masalah
const UMUM = /\b(apa ?(saja|2)|apa apa saja|siapa saja|ada berapa|berapa (macam|jumlah|syarat|rukun)|sebutkan|macam|jenis|rukun|syarat|fard?[dl]?h?u|sunn?ah?|larangan|golongan|pembatal|(yang|hal|perkara) (yang )?(membatalkan|mewajibkan|diharamkan|haram|dimakruhkan|disunn?ahkan))/i;

// ---------- Penelusuran simpul pohon & penyusunan kutipan ----------
export async function cariDenganPeta(env, url, { q, P, TA, calon, hasilLama, info, pilih, kataFn, asetFn, pasti }) {
  // Akar yang boleh dimasuki: bidang Tauhid → pohon akidah, Fikih (atau kosong) → pohon fikih; bidang lain → alur lama
  const bidSaring = (url.searchParams.get('bidang') || '').trim();
  if (bidSaring && !BIDANG_AKAR[bidSaring]) return null;
  let akar = pasti ? akarSimpul(pasti) : BIDANG_AKAR[bidSaring] || (P && BIDANG_AKAR[P.bidang]) || '';
  if (!pasti && !bidSaring && P && P.bidang && !BIDANG_AKAR[P.bidang]) {
    // Cek apakah hasil teratas alur lama didominasi bidang yang tidak punya pohon
    const luar = (hasilLama || []).filter(h => !BIDANG_AKAR[h.bidang]).length;
    if (hasilLama && hasilLama.length && (!BIDANG_AKAR[hasilLama[0].bidang] || luar >= hasilLama.length / 2)) return null;
  }
  // tanpa bidang: dua kutipan teratas menentukan akar (mis. taubat → Kitab at-Taubah: di luar pohon; sifat 20 → akidah)
  if (!akar && hasilLama && hasilLama.length > 1) {
    const b0 = BIDANG_AKAR[hasilLama[0].bidang], b1 = BIDANG_AKAR[hasilLama[1].bidang];
    akar = b0 || b1 || hasilLama.map(h => BIDANG_AKAR[h.bidang]).find(Boolean);
    if (!akar) return null;
  }
  akar = akar || 'fikih';
  const bidAkar = akar === 'akidah' ? 'Tauhid' : 'Fikih';
  // dua kutipan teratas dari bidang lain (mis. adab makmum di Bidayah): pohon masih dicoba bila ada kutipan sebidang, tetapi hanya dipakai bila masalahnya ditunjuk pasti
  const ragu = !pasti && !!hasilLama && hasilLama.length > 1 && hasilLama[0].bidang !== bidAkar && hasilLama[1].bidang !== bidAkar;
  if (ragu && !hasilLama.some(h => h.bidang === bidAkar)) return null;

  const st = await cekD1Peta(env);
  if (!st || !st.siap) return null;

  const pilihSet = new Set(pilih.map(k => k.slug));
  const skorSimpul = new Map();
  if (pasti) skorSimpul.set(pasti, 9);
  const frasaUtuh = new Set(), judulCocok = [];
  const umum = UMUM.test(q) || !!(P && UMUM.test(P.ulang));
  const tambahSkor = (sid, v) => { if (sid && akarSimpul(sid) === akar) skorSimpul.set(sid, (skorSimpul.get(sid) || 0) + v); };

  // 1. Suara dari paragraf kitab fikih terpilih (mt, fq, mn, fm)
  const parKandidat = (calon || []).filter(c => c.d && c.d[0] && (c.kait || c.nilai >= 0.56)).slice(0, 14);
  if (parKandidat.length) {
    const klausul = parKandidat.map(() => '(r.slug = ? AND r.pid = ?)').join(' OR ');
    const ikat = [];
    const bobotPar = {};
    parKandidat.forEach((c, idx) => {
      const pid = String(c.d[0]);
      ikat.push(c.slug, pid);
      bobotPar[`${c.slug}:${pid}`] = Math.max(0.25, (c.nilai || 0.6)) * (1 - idx * 0.035);
    });
    const { results: suara } = await env.DB.prepare(
      `SELECT r.simpul, r.slug, r.pid, MAX(b.bobot) AS mb
       FROM peta_rujuk r JOIN peta_butir b ON b.id = r.butir
       WHERE ${klausul}
       GROUP BY r.simpul, r.slug, r.pid`
    ).bind(...ikat).all();
    for (const row of suara) {
      const bp = bobotPar[`${row.slug}:${row.pid}`] || 0.4;
      tambahSkor(row.simpul, bp * (0.75 + 0.2 * Math.min(row.mb || 1, 1.5)));
    }
  }

  // 2. Kemiripan vektor simpul 1-bit (bila tersedia di KV peta-b)
  const VP = TA ? await muatVektorPeta(env).catch(() => null) : null;
  if (VP && TA) {
    let maxV = -1e9;
    const sv = new Float32Array(VP.s.length);
    for (let i = 0; i < VP.s.length; i++) {
      const o = i * NB; let a = 0;
      for (let z = 0; z < NB; z++) a += TA[(z << 8) | VP.bit[o + z]];
      const s = a / 25.5;
      sv[i] = s;
      if (s > maxV) maxV = s;
    }
    const batasV = Math.max(0.58, maxV - 0.09);
    for (let i = 0; i < VP.s.length; i++) {
      if (sv[i] >= batasV) {
        const [sid, , , , samping] = VP.s[i];
        if (sid.includes('.')) tambahSkor(sid, sv[i] * (samping ? 0.85 : 1.05));
      }
    }
  }

  // 3. Pencocokan kata & padanan pada peta_simpul (urutkan menurut jumlah kecocokan kata di SQL agar inti di akhir abjad seperti thaharah/shalat/zakat tidak terpotong LIMIT)
  const kataCari = kataFn(q + (P ? ' ' + P.ulang + ' ' + (P.istilah || []).join(' ') : '')).slice(0, 8);
  if (kataCari.length && !pasti) {
    const qkAsli = new Set(kataFn(q));
    const tokQ = [q, P && P.ulang].filter(Boolean).map(t => new Set(tokenKunci(t))).filter(x => x.size);
    const skorSQL = kataCari.map(w => `(CASE WHEN lower(judul) LIKE ? THEN ${qkAsli.has(w) ? 3 : 2} WHEN lower(COALESCE(padanan, '')) LIKE ? THEN ${qkAsli.has(w) ? 2 : 1} ELSE 0 END)`).join(' + ');
    const likeK = kataCari.map(() => '(lower(judul) LIKE ? OR lower(COALESCE(padanan, \'\')) LIKE ?)').join(' OR ');
    const bindSkor = [], bindWhere = [];
    for (const w of kataCari) {
      const pat = `%${w}%`;
      bindSkor.push(pat, pat);
      bindWhere.push(pat, pat);
    }
    const { results: cocokS } = await env.DB.prepare(
      `SELECT id, judul, padanan, tingkat, samping, EXISTS (SELECT 1 FROM peta_simpul a WHERE a.induk = peta_simpul.id) AS berinduk, (${skorSQL}) AS hit
       FROM peta_simpul
       WHERE tingkat >= 1 AND alih IS NULL AND (${likeK})
       ORDER BY hit DESC, bobot DESC
       LIMIT 35`
    ).bind(...bindSkor, ...bindWhere).all();
    for (const s of cocokS) {
      judulCocok.push([s.id, new Set(tokenKunci(s.judul))]);
      const teksJ = ' ' + lat(s.judul) + ' ';
      const teksS = teksJ + lat(s.padanan || '') + ' ';
      let hit = 0, hitAsli = 0, hitJudul = 0;
      for (const w of kataCari) if (teksS.includes(w)) hit++;
      for (const w of qkAsli) {
        if (teksS.includes(w)) hitAsli++;
        if (teksJ.includes(w)) hitJudul++;
      }
      const rasio = hit / kataCari.length
        + (qkAsli.size ? 0.65 * (hitAsli / qkAsli.size) + 0.35 * (hitJudul / qkAsli.size) : 0);
      if (rasio >= 0.5) tambahSkor(s.id, rasio * (VP ? 0.45 : 0.95) * (s.samping ? 0.85 : 1));
      // kemiripan frasa utuh: "syarat sah shalat Jumat" harus menang atas "syarat sah shalat", dan induk atas anaknya bila yang ditanya umum
      let f = 0;
      for (const t of [s.judul, ...String(s.padanan || '').split('|')]) {
        const tk = tokenKunci(t);
        if (!tk.length) continue;
        for (const x of tokQ) { let n = 0; for (const w of tk) if (x.has(w)) n++; if (n === tk.length && n >= 2) frasaUtuh.add(s.id); f = Math.max(f, 2 * n / (tk.length + x.size)); }
      }
      if (f >= 0.6) tambahSkor(s.id, f * f * (umum && s.berinduk ? 1.5 : 1));
    }
  }

  if (!skorSimpul.size) return null;

  // Urutkan kandidat simpul (utamakan simpul spesifik tingkat >= 2 dibanding cabang umum tingkat 1)
  const urutKandidat = [...skorSimpul.entries()]
    .filter(([sid]) => sid.includes('.'))
    .map(([sid, sk]) => [sid, sk * (sid.split('.').length >= 3 ? 1.06 : 0.94)])
    .sort((a, b) => b[1] - a[1]);

  if (!urutKandidat.length || urutKandidat[0][1] < 0.48) return null;
  const puncakSkor = urutKandidat[0][1];
  const kandidat = pasti ? [] : urutKandidat.slice(0, 10).map(([sid]) => sid);
  const utamaIds = urutKandidat
    .filter(([, sk], idx) => idx === 0 || (idx < 3 && sk >= puncakSkor * (umum ? 0.9 : 0.78)))
    .map(([sid]) => sid);

  // Ambil metadata simpul utama, anak langsung, tali penting, dan catatan ganti/tarjih
  const tandaU = utamaIds.map(() => '?').join(',');
  const [resSimpul, resAnak, resTali] = await env.DB.batch([
    env.DB.prepare(`SELECT id, judul, ar, bobot, samping, alih FROM peta_simpul WHERE id IN (${tandaU})`).bind(...utamaIds),
    env.DB.prepare(`SELECT id, induk, judul, ar, bobot FROM peta_simpul WHERE induk IN (${tandaU}) AND samping = 0 AND alih IS NULL ORDER BY urut ASC LIMIT ${umum ? 24 : 5}`).bind(...utamaIds),
    env.DB.prepare(`SELECT dari, jenis, ke FROM peta_tali WHERE dari IN (${tandaU}) AND jenis IN ('syarat','kecuali','khilaf','sama') LIMIT 4`).bind(...utamaIds),
  ]);

  // jawaban baku hanya bila kata sisanya bukan nama masalah lain di inti yang sama ("syarat sah shalat GERHANA" bukan "syarat sah shalat")
  const bakuBoleh = id => {
    if (!umum || !frasaUtuh.has(id)) return false;
    const inti = id.split('.')[0] + '.', milik = new Set((judulCocok.find(x => x[0] === id) || [0, []])[1]);
    return !tokenKunci(q).some(w => !milik.has(w) && judulCocok.some(([x, t]) => x !== id && x.startsWith(inti) && !x.startsWith(id + '.') && t.has(w)));
  };

  // Pertahankan urutan peringkat skor utamaIds (jangan terurut abjad PRIMARY KEY SQLite!)
  const mapUtama = Object.fromEntries((resSimpul.results || []).map(s => [s.id, s]));
  const alihIds = [...new Set(utamaIds.map(id => mapUtama[id] && (mapUtama[id].alih || mapUtama[id].id)).filter(Boolean))];
  const kumpulIds = [...new Set([...alihIds, ...(resAnak.results || []).map(a => a.id), ...(resTali.results || []).map(t => t.ke)])].slice(0, umum ? 28 : 8);
  const tandaK = kumpulIds.map(() => '?').join(',');

  const [resMetaAll, resButir, resRujuk, resGanti] = await env.DB.batch([
    env.DB.prepare(`SELECT id, judul, ar, bobot, samping FROM peta_simpul WHERE id IN (${tandaK})`).bind(...kumpulIds),
    env.DB.prepare(`SELECT id, simpul, urut, jenis, teks, qaul, bobot FROM peta_butir WHERE simpul IN (${tandaK}) ORDER BY urut ASC`).bind(...kumpulIds),
    env.DB.prepare(`SELECT butir, simpul, kode, slug, pid, unit, bukti FROM peta_rujuk WHERE simpul IN (${tandaK})`).bind(...kumpulIds),
    env.DB.prepare(`SELECT simpul, dari, ke, alasan FROM peta_ganti WHERE simpul IN (${tandaK})`).bind(...kumpulIds),
  ]);

  const metaSimpul = Object.fromEntries((resMetaAll.results || []).map(s => [s.id, s]));
  const rujukPerButir = {};
  for (const r of (resRujuk.results || [])) {
    if (!pilihSet.has(r.slug)) continue;
    (rujukPerButir[r.butir] = rujukPerButir[r.butir] || []).push(r);
  }

  // Susun butir terpilih: simpul utama didahulukan, dibatasi <= 18 butir paling berbobot & relevan
  const pangkatSimpul = id => {
    const idx = alihIds.indexOf(id);
    return idx >= 0 ? idx : 10 + kumpulIds.indexOf(id);
  };
  const tanyaKhilaf = /khilaf|beda pendapat|perbedaan|qaul|mazhab|lemah/i.test(q);
  const semuaButir = (resButir.results || [])
    .filter(b => rujukPerButir[b.id] && rujukPerButir[b.id].length)
    .sort((a, b) => (pangkatSimpul(a.simpul) - pangkatSimpul(b.simpul)) || (a.urut - b.urut));

  // pertanyaan umum: semua cabang harus terwakili, jadi tiap anak menyumbang 1–2 butir terkuat, bukan satu anak menghabiskan jatah
  const butirDipakai = [], perAnak = {};
  const jatahAnak = (resAnak.results || []).length > 12 ? 1 : 2, maksButir = umum ? 40 : 18;
  for (const b of semuaButir) {
    if (umum) {
      const batas = alihIds.includes(b.simpul) ? 20 : jatahAnak;
      if ((perAnak[b.simpul] || 0) >= batas) continue;
    }
    const lemah = ['qil', 'qadim', 'dhaif', 'mazhab-lain'].includes(b.qaul);
    if (lemah && !tanyaKhilaf && (umum || butirDipakai.length >= 10)) continue;
    butirDipakai.push(b);
    perAnak[b.simpul] = (perAnak[b.simpul] || 0) + 1;
    if (butirDipakai.length >= maksButir) break;
  }
  if (!butirDipakai.length) return null;

  // Pilih <= 4 paragraf kutipan terbaik dari rujukan butir (O(1) lookup lewat kolom unit!)
  const skorPar = new Map();
  butirDipakai.forEach((b, idxB) => {
    const rs = (rujukPerButir[b.id] || []).slice().sort((x, y) => (KITAB_URUT[x.kode] || 9) - (KITAB_URUT[y.kode] || 9));
    rs.forEach(r => {
      const k = `${r.slug}:${r.pid}`;
      const prev = skorPar.get(k) || { slug: r.slug, pid: r.pid, unit: r.unit, kode: r.kode, skor: 0 };
      prev.skor += (b.bobot || 1) * (idxB < 6 ? 1.3 : 0.8);
      skorPar.set(k, prev);
    });
  });
  const urutPar = [...skorPar.values()].sort((a, b) => b.skor - a.skor);
  const perSlug = {}, parTerpilih = [];
  for (const p of urutPar) {
    if (!info[p.slug] || (perSlug[p.slug] || 0) >= 2) continue;
    perSlug[p.slug] = (perSlug[p.slug] || 0) + 1;
    parTerpilih.push(p);
    if (parTerpilih.length >= 4) break;
  }

  const berkasCache = {};
  await Promise.all(parTerpilih.map(async p => {
    const f = `/tanya/data/${p.slug}/p${String(Math.floor(p.unit / 20)).padStart(3, '0')}.json`;
    berkasCache[f] = berkasCache[f] || asetFn(env, url, f);
    const blok = await berkasCache[f];
    p.d = blok[p.unit % 20];
  }));

  const kutipanPohon = parTerpilih.filter(p => p.d).map(p => {
    return bentukKutipan(info[p.slug], p.d, p.slug, Math.round(Math.min(0.999, 0.8 + p.skor * 0.03) * 1000) / 1000);
  });
  if (!kutipanPohon.length) return null;

  // Kutipan di bawah jawaban murni dari rujukan butir pohon (tanpa pelengkap alur lama; keputusan pengguna 22 Des 2026)
  const hasilGabung = kutipanPohon;

  const gantiSet = new Set((resGanti.results || []).map(g => g.simpul));
  const simpulInfo = alihIds.map(id => metaSimpul[id]).filter(Boolean).map(s => ({
    id: s.id,
    judul: s.judul,
    ar: s.ar || '',
    tarjih: gantiSet.has(s.id),
  }));

  return {
    hasil: hasilGabung,
    pohon: {
      umum,
      akar,
      ...(pasti ? { tepat: true } : { kandidat, ragu }),
      ...(bakuBoleh(alihIds[0]) ? { bakuId: alihIds[0] } : {}),
      simpul: simpulInfo,
      ganti: (resGanti.results || []).map(g => ({ simpul: g.simpul, ke: g.ke, dari: g.dari, alasan: g.alasan })),
      butir: butirDipakai.map((b, i) => ({
        no: i + 1,
        simpul: b.simpul,
        j: b.jenis,
        q: b.qaul,
        t: b.teks,
        r: (rujukPerButir[b.id] || []).map(r => [r.slug, String(r.pid), r.bukti]),
      })),
    },
  };
}

// ---------- Memilih masalah yang tepat (satu-satunya tugas AI saat pembaca bertanya, selain memahami kalimatnya) ----------
const SIS_PILIH = `Anda mencocokkan pertanyaan pembaca dengan daftar masalah di kitab. Anda TIDAK menjawab pertanyaannya.
Pilih SATU nomor masalah yang isinya menjawab langsung pertanyaan itu. Pilih yang paling khusus bila yang ditanya khusus, dan yang umum bila yang ditanya umum (rukun, syarat, macam).
Masalahnya harus sama: bendanya, perbuatannya, dan keadaannya. Contoh: zakat uang tabungan tidak sama dengan zakat barang dagangan; shalat jamaah biasa tidak sama dengan shalat Jumat.
Bila tidak ada yang menjawab langsung, atau hanya berdekatan, jawab 0. Lebih baik 0 daripada salah tunjuk.
"dekat": hanya bila "no" = 0, nomor masalah yang hukum atau kaidahnya benar-benar menjadi dasar pembahasan pertanyaan itu (mis. mengqiyaskan barang baru pada barang sejenis). Ukurannya: guru fikih memang akan membuka masalah itu ketika ditanya. Bila hanya sama kata, sama bab, atau hubungannya dicari-cari, isi 0. Contoh yang harus 0: game online dengan sifat adil saksi; transplantasi organ dengan mengurus jenazah orang kafir.
Balas HANYA dengan JSON: {"no": 3, "dekat": 0}`;
// → id simpul, '' bila tidak ada yang cocok, null bila AI tidak tersedia
// lepas: masalah baru & pertanyaan lepas dari bank jawaban ([[id, judul, contoh], …]); ikut dipertimbangkan bersama simpul pohon
export async function daftarLepas(env, url, asetFn) { return berkasJawab(env, url, 'lepas', asetFn).catch(() => []); }
// kabar.dekat diisi id simpul pohon yang patut ditampilkan sebagai "masalah terdekat" (hanya bila tidak ada yang tepat)
export async function pilihMasalah(env, ctx, { q, P, ids, lepas, kabar }) {
  const nPohon = (ids || []).length;
  ids = [...(ids || []), ...(lepas || []).map(x => x[0])];
  if (!ids.length) return null;
  const isiLepas = Object.fromEntries((lepas || []).map(x => [x[0], x]));
  const idPohon = ids.slice(0, nPohon), semua = [...new Set(idPohon.flatMap(id => { const r = id.split('.'); return r.map((_, i) => r.slice(0, i + 1).join('.')); }))];
  const tanda = a => a.map(() => '?').join(',');
  const [rs, rb] = !nPohon ? [{}, {}] : await env.DB.batch([
    env.DB.prepare(`SELECT id, judul FROM peta_simpul WHERE id IN (${tanda(semua)})`).bind(...semua),
    env.DB.prepare(`SELECT simpul, teks FROM peta_butir WHERE simpul IN (${tanda(idPohon)}) ORDER BY urut ASC`).bind(...idPohon),
  ]);
  const jd = Object.fromEntries((rs.results || []).map(x => [x.id, x.judul])), isi = {};
  for (const b of rb.results || []) (isi[b.simpul] ||= []).push(b.teks);
  const daftar = ids.map((id, i) => {
    if (isiLepas[id]) return `${i + 1}. ${isiLepas[id][1]} — contoh pertanyaan: ${isiLepas[id][2]}`;
    const r = id.split('.'), jalur = r.map((_, k) => jd[r.slice(0, k + 1).join('.')]).filter(Boolean).join(' › ');
    return `${i + 1}. ${jalur || id} — ${(isi[id] || []).slice(0, 3).join(' ').slice(0, 260)}`;
  }).join('\n');
  try {
    const o = await llm(env, {
      sistem: SIS_PILIH, tingkat: 'cepat', tahap: 'pilih', json: true, maks: 400, suhu: 0, waktu: 6000,
      pesan: `Pertanyaan: ${q}${P && P.ulang ? `\nMaksudnya: ${P.ulang}` : ''}\n\nDaftar masalah:\n${daftar}`,
      cek: t => { const j = ambilJSON(t), n = j && Number(j.no); return Number.isInteger(n) && n >= 0 && n <= ids.length; },
    }, ctx);
    const j = ambilJSON(o.teks), n = Number(j.no), dk = Number(j.dekat);
    if (kabar && !n && dk >= 1 && dk <= nPohon) kabar.dekat = ids[dk - 1];
    return n ? ids[n - 1] : '';
  } catch (e) { return null; }
}

// ---------- Jawaban dari butir pohon apa adanya (tanpa AI) ----------
const LEMAH = ['qil', 'qadim', 'dhaif', 'mazhab-lain'];
export function jawabanButir(d) {
  const ph = d.pohon;
  if (!ph || !Array.isArray(ph.butir) || !ph.butir.length) return null;
  const noKut = new Map(d.hasil.map((h, i) => [`${h.kitab}:${h.pid}`, i + 1]));
  const id = ph.simpul && ph.simpul[0] && ph.simpul[0].id;
  const kuat = ph.butir.filter(b => !LEMAH.includes(b.q));
  // butir yang paling cocok dengan pertanyaan didahulukan (kata yang jarang di simpul itu lebih menentukan); selebihnya tetap menurut urutan kitab
  // basis data mengurutkan menurut bobot kitab; untuk dibaca, pernyataan pokok matan didahulukan, lalu syarah dan perinciannya
  const DASAR = { 'matan-taqrib': 0, 'kifayatul-awam': 0, 'fathul-qarib': 1 };
  const dasar = b => Math.min(2, ...(b.r || []).map(([s]) => DASAR[s] ?? 2));
  const milik0 = kuat.filter(b => b.simpul === id).sort((a, b) => dasar(a) - dasar(b)), tk = milik0.map(b => new Set(tokenKunci(b.t)));
  const tanya = [...new Set(tokenKunci(d.q + ' ' + (d.paham && d.paham.ulang || '')))];
  const nilai = tk.map(s => tanya.reduce((a, w) => a + (s.has(w) ? 1 / tk.filter(x => x.has(w)).length : 0), 0));
  const urutN = milik0.map((_, i) => i).sort((a, b) => nilai[b] - nilai[a] || a - b), depan = urutN[0];
  // pernyataan pokok tetap pertama; butir yang paling mengena menyusul di urutan kedua (sering berupa pengecualian, jadi tidak dijadikan pembuka)
  const milik = milik0.length < 3 || depan === 0 || nilai[depan] <= nilai[0] ? milik0 : [milik0[0], milik0[depan], ...milik0.filter((_, i) => i && i !== depan)];
  const anak = kuat.filter(b => b.simpul !== id && b.simpul.startsWith(id + '.'));
  // yang ditanya jenis tertentu (syarat, rukun, sunah, …): butir jenis itu didahulukan, juga dari cabangnya
  const jn = ['syarat', 'rukun', 'sunah', 'makruh', 'haram', 'batal', 'wajib', 'takrif'].find(x => new RegExp('\\b' + (x === 'takrif' ? 'pengertian|arti|definisi|apa itu' : x === 'sunah' ? 'sunn?ah' : x) + '\\b', 'i').test(d.q));
  const sejenis = jn ? [...milik, ...anak].filter(b => b.j === jn) : [];
  let pakai = [...new Set([...sejenis.slice(0, ph.umum ? 8 : 2), ...milik.slice(0, ph.umum ? 8 : 5)])].slice(0, ph.umum ? 8 : 5);
  if ((ph.umum && !sejenis.length) || pakai.length < 2) pakai = pakai.concat(anak.filter(b => !pakai.includes(b)).slice(0, (ph.umum ? 10 : 4) - pakai.length));
  if (!pakai.length) pakai = kuat.slice(0, 3);
  if (!pakai.length) return null;
  const sumber = new Set(), sorot = {};
  for (const b of pakai) for (const [slug, pid, bk] of b.r || []) {
    const n = noKut.get(`${slug}:${pid}`);
    if (n) { sumber.add(n); if (bk) (sorot[n] ||= []).push(bk); }
  }
  const tepat = !!ph.tepat && !ph.terdekat;
  const kal = pakai.map(b => b.t.replace(/\s+/g, ' ').trim().replace(/([^.!?])$/, '$1.'));
  return {
    ringkas: kal[0] + (kal.length > 1 ? '\n\n' + kal.slice(1).join(' ') : ''), n: d.hasil.length, model: 'pohon-langsung', pemeriksa: null, tegas: tepat,
    ...(tepat ? {} : { catatan: ph.terdekat
      ? 'Jawaban pasti untuk pertanyaan ini belum tersedia. Di bawah ini masalah terdekat dalam Pohon Pengetahuan, bukan jawaban pastinya. Pertanyaan ini sudah dicatat untuk disiapkan jawabannya dan ditashih.'
      : 'Jawaban khusus untuk pertanyaan ini belum disiapkan. Masalah yang paling dekat dalam kitab:' }),
    sumber: [...sumber].sort((a, b) => a - b), sorot, luar: [], pohon: ph.simpul,
    cek: { kalimat: kal.length, lolos: kal.length, ai: false, buang: [] },
  };
}

// ---------- Penyusunan jawaban AI berbasis Butir Pohon (hanya bila var SUSUN_AI=1 atau uji ?penyedia=) ----------
const SIS_JAWAB_PETA = `Anda adalah guru fikih mazhab Syafi'i yang menyusun jawaban di Pustaka Digital Nurul Hikmah.
Anda diberikan daftar BUTIR POHON PENGETAHUAN yang telah ditashih dari kitab-kitab pokok (Matan Taqrib, Fathul Qarib, Minhaj ath-Thalibin, Fathul Mu'in), beserta CATATAN TARJIH bila ada.

Aturan mutlak:
- Susun jawaban HANYA dari informasi yang tertulis di dalam Butir Pohon bernomor (dan Catatan Tarjih). Jangan menambah hukum, syarat, angka, atau dalil dari luar butir.
- Kalimat pertama langsung menjawab inti pertanyaan (sebut ya/tidak, batal/tidak, boleh/tidak bila itu yang ditanya) secara jernih menurut pendapat muktamad/kuat (atau sesuai Catatan Tarjih bila ada).
- Kalimat berikutnya menjelaskan syarat, rukun, rincian, kadar, atau pengecualian yang ada pada butir. Pendapat lemah (qil/qaul qadim/dhaif) hanya disebut bila relevan sebagai perbandingan, dengan tetap menyebut status lemahnya.
- Istilah: istri BUKAN mahram suaminya (mahram = haram dinikahi karena nasab, persusuan, atau mushaharah); dalam bab wudhu, istri termasuk perempuan ajnabiyah.
- SETIAP kalimat WAJIB mencantumkan "n": daftar nomor Butir Pohon yang menjadi sandarannya (mis. [1] atau [1, 3]). Kalimat tanpa nomor butir yang sah akan dibuang mesin.
- Bila pertanyaan meminta beberapa hal (syarat, rukun, sebab, macam, golongan), kalimat pertama WAJIB menyebut SEMUANYA secara lengkap dalam satu kalimat yang mengalir; jangan hanya menyebut yang pertama. Bila kitab berbeda bilangan, jelaskan singkat bahwa bedanya pada cara menghitung.
- 2–6 kalimat bahasa Indonesia baku yang mengalir seperti penjelasan guru, hangat dan mudah dipahami. Jangan menulis nomor [1] atau tanda bintang di dalam teks kalimat. Jangan berfatwa untuk kasus pribadi.
- "tegas" = true bila butir-butir tersebut menjawab pertanyaan secara langsung; false bila hanya membahas masalah yang berdekatan.

Balas HANYA dengan JSON:
{"tegas": true, "kalimat": [{"k": "kalimat jawaban yang jernih", "n": [1, 2]}]}`;

const SIS_JAWAB_AKIDAH = `Anda adalah guru akidah Ahlus Sunnah wal Jama'ah (Asy'ariyah) yang menyusun jawaban di Pustaka Digital Nurul Hikmah.
Anda diberikan daftar BUTIR POHON PENGETAHUAN yang telah ditashih dari kitab Kifayatul Awam karya Syaikh Muhammad al-Fudhali.

Aturan mutlak:
- Susun jawaban HANYA dari informasi yang tertulis di dalam Butir Pohon bernomor. Jangan menambah sifat, dalil, ayat, angka, atau pendapat dari luar butir.
- Kalimat pertama langsung menjawab inti pertanyaan secara jernih.
- Kalimat tentang Allah harus terhindar dari kesan jisim, arah, tempat, dan berbilang. Ta'alluq disebut jenisnya persis seperti di butir.
- Perbedaan pendapat disebut bersama nama pemegangnya sebagaimana di butir; pendapat Mu'tazilah atau mazhab lain hanya disebut bila relevan dan tetap disebut sebagai pendapat mereka. Jangan mengunggulkan pendapat kecuali butir menyatakannya.
- Hukum kufur, bid'ah, atau fasik ditulis sebagai keterangan kitab lengkap dengan syaratnya; jangan memvonis orang atau kelompok tertentu.
- Jelaskan istilah singkat bila perlu (jirim, 'aradh, hal, ta'alluq, tasalsul, daur), hanya sejauh yang ada di butir.
- SETIAP kalimat WAJIB mencantumkan "n": daftar nomor Butir Pohon yang menjadi sandarannya (mis. [1] atau [1, 3]). Kalimat tanpa nomor butir yang sah akan dibuang mesin.
- Bila pertanyaan meminta beberapa hal (sifat, dalil, macam), kalimat pertama WAJIB menyebut SEMUANYA secara lengkap.
- 2–6 kalimat bahasa Indonesia baku yang mengalir seperti penjelasan guru. Jangan menulis nomor [1] atau tanda bintang di dalam teks kalimat.
- "tegas" = true bila butir-butir tersebut menjawab pertanyaan secara langsung; false bila hanya membahas masalah yang berdekatan.

Balas HANYA dengan JSON:
{"tegas": true, "kalimat": [{"k": "kalimat jawaban yang jernih", "n": [1, 2]}]}`;

export async function ringkasDenganPeta(env, ctx, { d, kut, periksaJawabanFn }) {
  const ph = d.pohon;
  if (ph && ph.baku) {
    return {
      ringkas: ph.baku.teks, n: kut.length, model: 'pohon-baku', pemeriksa: null, tegas: true, sumber: ph.baku.sumber, sorot: ph.baku.sorot, luar: ph.baku.luar || [], pohon: ph.simpul,
      cek: { kalimat: ph.baku.kalimat, lolos: ph.baku.kalimat, ai: false, buang: [] },
    };
  }
  if (!ph || !Array.isArray(ph.butir) || !ph.butir.length) return null;

  const petaKut = new Map(); // "slug:pid" -> nomor kutipan 1-based
  kut.forEach((h, idx) => petaKut.set(`${h.kitab}:${h.pid}`, idx + 1));

  const teksTarjih = (ph.ganti && ph.ganti.length)
    ? 'Catatan Tarjih Mazhab:\n' + ph.ganti.map(g => `- [${g.simpul}] Pegangan tarjih: ${g.ke} (Alasan: ${g.alasan})`).join('\n') + '\n\n'
    : '';
  const teksButir = 'Butir Pohon Pengetahuan:\n' + ph.butir.map(b => {
    const ql = QAUL_LABEL[b.q] || b.q;
    return `${b.no}. [${b.j.toUpperCase()} · ${ql}] ${b.t}`;
  }).join('\n');

  const pesan = `Pertanyaan: ${d.q}` +
    (d.paham ? `\nMaksud pertanyaan: ${d.paham.ulang}` : '') +
    (d.paham && d.paham.langsung === false ? '\nCatatan: persoalan spesifik ini belum ada di zaman pengarang kitab klasik; nyatakan hal itu di kalimat pertama lalu terangkan kaidah/masalah terdekat dari butir yang tersedia tanpa menetapkan hukum baru.' : '') +
    (ph.umum ? '\nPertanyaan ini bersifat umum: sebutkan seluruh butir yang diminta secara lengkap di kalimat pertama.' : '') +
    `\n\n${teksTarjih}${teksButir}`;

  const petakanKeKutipan = (kalimatMentah) => {
    const lulus = [];
    for (const x of kalimatMentah) {
      const k = String(x.k || '').replace(/\s*\[\d+(?:[,\s]+\d+)*\]/g, '').replace(/[*_#`]+/g, '').trim();
      if (k.length <= 8) continue;
      const ns = (Array.isArray(x.n) ? x.n : [x.n]).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= ph.butir.length);
      if (!ns.length) continue; // Pagar mesin: kalimat tanpa butir pohon dibuang!
      const sSet = new Set(), buktiList = [];
      for (const n of ns) {
        const bt = ph.butir[n - 1];
        for (const [slug, pid, bk] of (bt.r || [])) {
          const noK = petaKut.get(`${slug}:${pid}`);
          if (noK) {
            sSet.add(noK);
            if (bk) buktiList.push([noK, bk]);
          }
        }
      }
      const s = sSet.size ? [...sSet].sort((a, b) => a - b) : [1];
      lulus.push({ k, n: ns, s, b: buktiList[0] ? buktiList[0][1] : '', buktiList, persis: buktiList.length > 0 });
    }
    return lulus.slice(0, 7);
  };

  let terbaik = null;
  const coba = async (mulai, lewati) => {
    const o = await llm(env, {
      sistem: ph.akar === 'akidah' ? SIS_JAWAB_AKIDAH : SIS_JAWAB_PETA, pesan, tingkat: 'mutu', tahap: 'ringkas-peta', json: true, maks: 3500, suhu: 0.15, waktu: 30000, mulai, lewati,
      cek: t => { const j = ambilJSON(t); return !!(j && Array.isArray(j.kalimat) && j.kalimat.length); },
    }, ctx);
    const j = ambilJSON(o.teks);
    const lulusMesin = petakanKeKutipan(j.kalimat);
    // kalimat disusun dari butir, jadi ditimbang terhadap butirnya; dulu ditimbang terhadap 4 kutipan saja sehingga kalimat yang benar ikut terbuang
    const bahanPeriksa = `(Bahan sandaran di sini berupa butir pohon pengetahuan bernomor, setara dengan kutipan kitab.)\n${teksTarjih}${teksButir}`;
    const p = await periksaJawabanFn(env, ctx, d.paham ? d.paham.ulang : d.q, bahanPeriksa, lulusMesin, x => 'butir ' + x.n.join(', '));
    const hasil = { model: o.model, ke: o.ke, tegas: j.tegas !== false, kal: j.kalimat, akhir: p.lulus, buang: p.buang, tegasP: p.tegas, pemeriksa: p.model, periksaGagal: !!p.gagal };
    if (!terbaik || hasil.akhir.length > terbaik.akhir.length) terbaik = hasil;
    return hasil;
  };

  try {
    const h1 = await coba(0);
    if (!h1.akhir.length || h1.akhir.length < h1.kal.length / 2) await coba(h1.ke + 1, [h1.model]).catch(() => {});
  } catch (e) {}

  // Cadangan sesuai POHON.md §3.2: bila AI tidak tersedia, tampilkan butir utama simpul puncak apa adanya
  if (!terbaik || !terbaik.akhir.length) {
    const simpulUtama = ph.simpul && ph.simpul[0] && ph.simpul[0].id;
    const butirPokok = ph.butir.filter(b => (!simpulUtama || b.simpul === simpulUtama) && !['qil', 'qadim', 'dhaif', 'mazhab-lain'].includes(b.q)).slice(0, 4);
    if (!butirPokok.length) return null;
    const sorotCad = {}, sumberCad = new Set();
    for (const b of butirPokok) {
      for (const [slug, pid, bk] of (b.r || [])) {
        const noK = petaKut.get(`${slug}:${pid}`);
        if (noK) { sumberCad.add(noK); if (bk) (sorotCad[noK] = sorotCad[noK] || []).push(bk); }
      }
    }
    return {
      ringkas: butirPokok.map(b => b.t.replace(/\(\d+\)\s*/g, '').replace(/\s+/g, ' ').replace(/([^.!?])$/, '$1.')).join(' '),
      n: kut.length, model: 'pohon-langsung', pemeriksa: null, tegas: true,
      sumber: [...sumberCad].sort((a, b) => a - b), sorot: sorotCad,
      pohon: ph.simpul,
      cek: { kalimat: butirPokok.length, lolos: butirPokok.length, ai: false, buang: [] },
    };
  }

  const t = terbaik;
  const teks = t.akhir.map(x => x.k.replace(/\s+/g, ' ').replace(/([^.!?])$/, '$1.')).join(' ');
  const sorot = {};
  for (const x of t.akhir) {
    for (const [noK, bk] of (x.buktiList || [])) {
      (sorot[noK] = sorot[noK] || []).push(bk);
    }
  }
  const tegas = t.tegas && t.tegasP !== false && !(d.paham && d.paham.langsung === false);
  return {
    ringkas: teks,
    n: kut.length,
    model: t.model,
    pemeriksa: t.pemeriksa,
    tegas,
    sumber: [...new Set(t.akhir.flatMap(x => x.s))].sort((a, b) => a - b),
    sorot,
    pohon: ph.simpul,
    cek: { kalimat: t.kal.length, lolos: t.akhir.length, ai: !t.periksaGagal, buang: t.buang.filter(Boolean).slice(0, 6) },
  };
}
