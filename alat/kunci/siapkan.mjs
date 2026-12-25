// Kunci terjemah: dijalankan Workers Builds sebelum `wrangler deploy` (docs/KUNCI-TERJEMAH.md).
// Halaman terkunci (sesudah pratinjau s.d. sebelum sampul belakang) tiap kitab di-gzip dan digabung menjadi SATU paket di R2 privat,
// lalu dikeluarkan dari aset statis. Gagal di langkah mana pun = pemasangan batal, situs lama tetap jalan.
//   KUNCI_TERJEMAH="0": hanya kitab di kitab.json. "1": SEMUA terjemah, termasuk seri Ihya (pratinjaunya disalin dari ihya-cdn/).
//   kitab.json "hangat": true  → paket semua kitab diunggah lebih dulu tanpa mengunci apa pun.
//   node alat/kunci/siapkan.mjs --lokal  → paket ditulis ke alat/kunci/.lokal/; jalankan di SALINAN repo karena berkas diubah di tempat.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { potongSemua } from './potong.mjs';

const AKUN = process.env.CLOUDFLARE_ACCOUNT_ID || 'ef9c456ad479d3936e48136390d51140';
const EMBER = 'pustakadigital-flipbook';
const LOKAL = process.argv.includes('--lokal');
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const LAPIS = "."; // akar repo = folder aset Worker utama
const VERSI = 1; // naikkan bila bentuk paket berubah
const kecilkan = promisify(gzip);
const nn = (p) => (p < 10 ? '0' : '') + p;
// HARUS sama dengan GRATIS di assets/pro.js
const pratinjau = (n) => Math.max(12, Math.min(30, Math.round(n * 0.15)));

if (!LOKAL && !TOKEN) throw new Error('CLOUDFLARE_API_TOKEN tidak ada (pakai --lokal untuk uji)');
const atur = JSON.parse(readFileSync('alat/kunci/kitab.json', 'utf8'));
const NYALA = /"KUNCI_TERJEMAH": "1"/.test(readFileSync('wrangler.jsonc', 'utf8'));
const semua = readdirSync('baca').filter((f) => f.endsWith('-terjemah.html')).map((f) => f.slice(0, -14)).sort();
const terkunci = NYALA ? semua : atur.kitab;

// --- R2 ---
const alamat = (nama) => `https://api.cloudflare.com/client/v4/accounts/${AKUN}/r2/buckets/${EMBER}/objects/${nama}`;
const berkas = (nama) => 'alat/kunci/.lokal/' + nama.replace(/\//g, '__');
async function coba(f) {
  for (let i = 0; ; i++) {
    let r, e;
    try { r = await f(); } catch (x) { e = x; }
    if (r && (r.ok || r.status === 404)) return r;
    if (i >= 4) throw e || new Error(`R2 ${r.status}: ${(await r.text()).slice(0, 300)}`);
    await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i));
  }
}
async function ambil(nama) {
  if (LOKAL) return existsSync(berkas(nama)) ? readFileSync(berkas(nama), 'utf8') : null;
  const r = await coba(() => fetch(alamat(nama), { headers: { authorization: `Bearer ${TOKEN}` } }));
  return r.ok ? r.text() : null;
}
async function simpan(nama, isi) {
  if (LOKAL) { mkdirSync('alat/kunci/.lokal', { recursive: true }); return writeFileSync(berkas(nama), isi); }
  const r = await coba(() => fetch(alamat(nama), { method: 'PUT', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/octet-stream' }, body: isi }));
  if (!r.ok) throw new Error(`unggah ${nama}: ${r.status}`);
}

// Pola .assetsignore ringkas untuk hlm a..b: 13–43 → 1[3-9], [2-3][0-9], 4[0-3]
function rentang(a, b) {
  const pola = [];
  while (a <= b) {
    let k = 1;
    while (a % (k * 10) === 0 && a + k * 10 - 1 <= b && String(a).length === String(a + k * 10 - 1).length) k *= 10;
    const nol = String(k).length - 1, kepala = Math.floor(a / k), puluh = Math.floor(kepala / 10);
    let akhir = kepala;
    while (Math.floor((akhir + 1) / 10) === puluh && (akhir + 2) * k - 1 <= b) akhir++;
    const d = kepala % 10, e = akhir % 10;
    pola.push(String(puluh || '') + (d === e ? d : `[${d}-${e}]`) + '[0-9]'.repeat(nol));
    a = (akhir + 1) * k;
  }
  return pola;
}

async function siapkan(slug) {
  const html = readFileSync(`baca/${slug}-terjemah.html`, 'utf8');
  const dir = (/data-dir="([^"]+)"/.exec(html) || [])[1], n = +(/data-n="(\d+)"/.exec(html) || [])[1];
  if (!dir || !/^\/flipbook\/.+\/id\d*\/$/.test(dir) || !(n > 1)) throw new Error(`${slug}: data-dir/data-n tidak terbaca`);
  const akar = dir.startsWith('/flipbook/ihya/') ? LAPIS + '/ihya-cdn' : LAPIS;
  const g = pratinjau(n), dari = (p) => akar + dir + nn(p) + '.svg';
  for (let p = 1; p <= n; p++) if (!existsSync(dari(p))) throw new Error(`${slug}: ${dari(p)} tidak ada`);
  const k = { slug, dir, n, g, dari, luar: akar !== LAPIS };
  if (n - 1 <= g) return k;

  // sidik isi mentah → indeks tersimpan di R2, jadi kitab yang tidak berubah tidak di-gzip ulang
  const s = createHash('sha256').update(`v${VERSI} ${n} ${g}`);
  let mentah = 0;
  for (let p = g + 1; p < n; p++) { const b = readFileSync(dari(p)); mentah += b.length; s.update(b); }
  const indeks = `kunci/${slug}/${s.digest('hex').slice(0, 24)}.json`;
  const ada = await ambil(indeks);
  let baru = false, x = ada && JSON.parse(ada);
  if (!x) {
    baru = true;
    const bag = [], batas = [0];
    for (let p = g + 1; p < n; p += 8) {
      const z = await Promise.all(Array.from({ length: Math.min(8, n - p) }, (_, i) => kecilkan(readFileSync(dari(p + i)), { level: 9 })));
      for (const y of z) { bag.push(y); batas.push(batas.at(-1) + y.length); }
    }
    const isi = Buffer.concat(bag);
    x = { f: `kunci/${slug}/${createHash('sha256').update(isi).digest('hex').slice(0, 16)}.bin`, b: batas };
    await simpan(x.f, isi);
    await simpan(indeks, JSON.stringify(x)); // indeks terakhir: ada indeks = paket sudah lengkap
  }
  if (x.b.length !== n - g) throw new Error(`${slug}: indeks tidak cocok`);
  console.log(`${slug}: hlm ${g + 1}–${n - 1}, ${(mentah / 1e6).toFixed(1)} → ${(x.b.at(-1) / 1e6).toFixed(1)} MB, ${baru ? 'diunggah' : 'sudah ada'}`);
  return Object.assign(k, x);
}

const t0 = Date.now(), daftar = {}, abaikan = [];
let halaman = 0, besar = 0;
for (const slug of atur.hangat ? [...new Set([...terkunci, ...semua])] : terkunci) {
  const k = await siapkan(slug);
  if (k.b) besar += k.b.at(-1);
  if (!terkunci.includes(slug)) continue;
  if (k.luar) { // seri Ihya: pratinjau & sampul belakang ikut aset Worker utama
    mkdirSync(LAPIS + k.dir, { recursive: true });
    for (let p = 1; p <= k.n; p++) if (p <= k.g || p === k.n) copyFileSync(k.dari(p), LAPIS + k.dir + nn(p) + '.svg');
  }
  if (!k.b) continue;
  daftar[k.dir] = { k: slug, n: k.n, g: k.g, f: k.f, b: k.b };
  if (!k.luar) abaikan.push(...rentang(k.g + 1, k.n - 1).map((r) => k.dir + r + '.svg'));
  halaman += k.n - 1 - k.g;
}

writeFileSync('src/kunci-daftar.js', '// Dibuat oleh alat/kunci/siapkan.mjs saat pemasangan; jangan di-commit.\nexport default ' + JSON.stringify(daftar) + ';\n');
const TANDA = '# --- kunci terjemah (otomatis) ---';
const lama = readFileSync('.assetsignore', 'utf8').split(TANDA)[0].trimEnd();
writeFileSync('.assetsignore', lama + '\n' + (abaikan.length ? TANDA + '\n' + abaikan.join('\n') + '\n' : ''));

// Folder terkunci dilewatkan ke Worker (paling banyak 100 pola); hlm 01–09 selalu pratinjau, jadi tetap langsung dari aset statis.
const dirs = Object.keys(daftar);
if (dirs.length) {
  const w = readFileSync('wrangler.jsonc', 'utf8');
  const pola = [...(NYALA ? ['/flipbook/*/id*'] : dirs.map((d) => d + '*')), '!/flipbook/*/0*.svg'].filter((x) => !w.includes(`"${x}"`));
  const baru = w.replace(/("run_worker_first": \[)([^\]]*)\]/, (_, x, y) => `${x}${y}${pola.map((q) => `, "${q}"`).join('')}]`);
  if (pola.length && baru === w) throw new Error('run_worker_first tidak ditemukan di wrangler.jsonc');
  if (baru.match(/"run_worker_first": \[([^\]]*)\]/)[1].match(/"/g).length / 2 > 100) throw new Error('pola run_worker_first lebih dari 100');
  writeFileSync('wrangler.jsonc', baru);
}
if (NYALA) potongSemua(terkunci, pratinjau);
console.log(`Selesai: sakelar ${NYALA ? 'NYALA' : 'mati'}, ${terkunci.length} kitab, ${halaman} halaman lewat Worker, paket ${(besar / 1e6).toFixed(0)} MB, ${Math.round((Date.now() - t0) / 1000)} detik.`);
