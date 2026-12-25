// Kunci terjemah: dijalankan Workers Builds sebelum `wrangler deploy` (docs/KUNCI-TERJEMAH.md).
// Untuk tiap kitab di kitab.json: halaman terkunci (sesudah pratinjau s.d. sebelum sampul belakang) di-gzip, digabung menjadi SATU
// paket di R2 privat, lalu halaman itu dikeluarkan dari aset statis. Gagal di langkah mana pun = pemasangan batal, situs lama tetap jalan.
//   node alat/kunci/siapkan.mjs            unggah ke R2 (perlu CLOUDFLARE_API_TOKEN)
//   node alat/kunci/siapkan.mjs --lokal    tulis paket ke alat/kunci/.lokal/ untuk uji `wrangler dev`
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { potongSemua } from './potong.mjs';

const AKUN = process.env.CLOUDFLARE_ACCOUNT_ID || 'ef9c456ad479d3936e48136390d51140';
const EMBER = 'pustakadigital-flipbook';
const LOKAL = process.argv.includes('--lokal');
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const nn = (p) => (p < 10 ? '0' : '') + p;
// HARUS sama dengan GRATIS di assets/pro.js
const pratinjau = (n) => Math.max(12, Math.min(30, Math.round(n * 0.15)));

const { kitab } = JSON.parse(readFileSync('alat/kunci/kitab.json', 'utf8'));
const daftar = {}, abaikan = [];

async function unggah(nama, isi) {
  if (LOKAL) {
    mkdirSync('alat/kunci/.lokal', { recursive: true });
    writeFileSync('alat/kunci/.lokal/' + nama.replace(/\//g, '__'), isi);
    return 'lokal';
  }
  if (TOKEN) {
    const dasar = `https://api.cloudflare.com/client/v4/accounts/${AKUN}/r2/buckets/${EMBER}/objects`;
    const h = { authorization: `Bearer ${TOKEN}` };
    const c = await fetch(`${dasar}?prefix=${encodeURIComponent(nama)}`, { headers: h });
    if (c.ok) {
      const j = await c.json();
      if ((j.result || []).some((o) => o.key === nama && Number(o.size) === isi.length)) return 'sudah ada';
    }
    const r = await fetch(`${dasar}/${nama}`, { method: 'PUT', headers: { ...h, 'content-type': 'application/octet-stream' }, body: isi });
    if (!r.ok) throw new Error(`unggah ${nama}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    return 'diunggah';
  }
  const f = '/tmp/paket-kunci.bin';
  writeFileSync(f, isi);
  execFileSync('npx', ['wrangler', 'r2', 'object', 'put', `${EMBER}/${nama}`, '--file', f, '--remote'], { stdio: 'inherit' });
  return 'diunggah (wrangler)';
}

for (const slug of kitab) {
  const html = readFileSync(`baca/${slug}-terjemah.html`, 'utf8');
  const dir = (/data-dir="([^"]+)"/.exec(html) || [])[1], n = +(/data-n="(\d+)"/.exec(html) || [])[1];
  if (!dir || !/^\/flipbook\/.+\/id\d*\/$/.test(dir) || !n) throw new Error(`${slug}: data-dir/data-n tidak terbaca`);
  const g = pratinjau(n);
  if (n - 1 <= g) { console.log(`${slug}: seluruhnya pratinjau, dilewati`); continue; }
  const bag = [], batas = [0];
  let mentah = 0, letak = 0;
  for (let p = g + 1; p < n; p++) {
    const f = '.' + dir + nn(p) + '.svg';
    if (!existsSync(f)) throw new Error(`${f} tidak ada`);
    const b = readFileSync(f), z = gzipSync(b, { level: 9 });
    mentah += b.length; letak += z.length; bag.push(z); batas.push(letak);
    abaikan.push(dir + nn(p) + '.svg');
  }
  const isi = Buffer.concat(bag);
  const sidik = createHash('sha256').update(isi).digest('hex').slice(0, 16);
  const nama = `kunci/${slug}/${sidik}.bin`;
  const hasil = await unggah(nama, isi);
  daftar[dir] = { k: slug, n, g, f: nama, b: batas };
  console.log(`${slug}: hlm ${g + 1}–${n - 1} terkunci, ${(mentah / 1e6).toFixed(1)} → ${(isi.length / 1e6).toFixed(1)} MB, ${hasil}`);
}

writeFileSync('src/kunci-daftar.js', '// Dibuat oleh alat/kunci/siapkan.mjs saat pemasangan; jangan di-commit.\nexport default ' + JSON.stringify(daftar) + ';\n');
const TANDA = '# --- kunci terjemah (otomatis) ---';
const lama = readFileSync('.assetsignore', 'utf8').split(TANDA)[0].trimEnd();
writeFileSync('.assetsignore', lama + '\n' + (abaikan.length ? TANDA + '\n' + abaikan.join('\n') + '\n' : ''));
// Folder terkunci dilewatkan ke Worker (paling banyak 100 pola); hlm 01–09 selalu pratinjau, jadi tetap langsung dari aset statis.
if (abaikan.length) {
  const w = readFileSync('wrangler.jsonc', 'utf8');
  const pola = [...Object.keys(daftar).map((d) => d + '*'), '!/flipbook/*/0*.svg'].filter((x) => !w.includes(`"${x}"`));
  const baru = w.replace(/("run_worker_first": \[)([^\]]*)\]/, (_, x, y) => `${x}${y}${pola.map((q) => `, "${q}"`).join('')}]`);
  if (pola.length && baru === w) throw new Error('run_worker_first tidak ditemukan di wrangler.jsonc');
  if ((baru.match(/"run_worker_first": \[([^\]]*)\]/)[1].match(/"/g).length / 2) > 100) throw new Error('pola run_worker_first lebih dari 100');
  writeFileSync('wrangler.jsonc', baru);
}
if (/"KUNCI_TERJEMAH": "1"/.test(readFileSync('wrangler.jsonc', 'utf8'))) potongSemua(kitab, pratinjau);
console.log(`Selesai: ${kitab.length} kitab, ${abaikan.length} halaman dikeluarkan dari aset statis.`);
