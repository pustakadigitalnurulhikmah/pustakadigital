// Saat KUNCI_TERJEMAH="1": teks terjemah di halaman kitab (2026/…/<slug>.html) dipotong sebatas pratinjau flipbook. Arab & judul bab tetap utuh.
// Dipanggil siapkan.mjs di mesin build; berkas di repo tetap lengkap. Batas = halaman pratinjau terakhir, dihitung dari daftar isi flipbook.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const rapi = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function potong(html, toc, n, g, slug) {
  html = html.replace(/("isAccessibleForFree"\s*:\s*)true/g, '$1false');
  const awal = html.indexOf('id="isi"'), akhir = html.indexOf('</article>', awal);
  if (awal < 0 || akhir < 0) throw new Error(`${slug}: #isi tidak ditemukan`);
  const isi = html.slice(awal, akhir);
  if (!/<p class="tr/.test(isi)) return { html, buang: 0, sisa: 0 }; // hanya cuplikan
  const judul = [...isi.matchAll(/<(h2|h3|p class="judul-id")([^>]*)>(.*?)<\/(?:h2|h3|p)>/gs)]
    .map((m) => ({ i: m.index, t: (/data-toc="([^"]*)"/.exec(m[2]) || [, rapi(m[3])])[1].replace(/&amp;/g, '&') }));
  const titik = []; // [letak di teks, halaman flipbook], berurutan
  let dari = 0;
  for (const [t, hal] of toc) {
    const j = judul.findIndex((x, k) => k >= dari && x.t === t);
    if (j >= 0) { titik.push([judul[j].i, hal]); dari = j + 1; }
  }
  titik.push([isi.length, n]);
  const k = titik.findIndex((x) => x[1] > g);
  if (titik.length < 4 || k < 1) throw new Error(`${slug}: daftar isi tidak cocok dengan judul di halaman kitab`);
  const [a, pa] = titik[k - 1], [b, pb] = titik[k];
  const batas = a + ((g + 1 - pa) / (pb - pa)) * (b - a);
  let buang = 0, sisa = 0;
  const baru = isi.replace(/<p class="tr[^"]*"[^>]*>.*?<\/p>\s*/gs, (m, i) => {
    if (i < batas) { sisa++; return m; }
    return buang++ ? '' : `<p class="tr">Lanjutan terjemahnya dapat dibaca di <a href="/baca/${slug}-terjemah">flipbook</a> dengan <a href="/p/pro">Akses Penuh</a>. Teks Arab di bawah ini tetap lengkap.</p>\n`;
  });
  return { html: html.slice(0, awal) + baru + html.slice(akhir), buang, sisa };
}

export function potongSemua(kitab, pratinjau) {
  for (const f of ['assets/pro.js', 'assets/a.js']) // sakelar harus serempak
    if (!/PRO_AKTIF\s*=\s*true/.test(readFileSync(f, 'utf8'))) throw new Error(`KUNCI_TERJEMAH="1" tetapi PRO_AKTIF di ${f} belum true`);
  const folder = readdirSync('.').filter((d) => /^20\d\d$/.test(d)).flatMap((d) => readdirSync(d).map((b) => `${d}/${b}`));
  for (const slug of kitab) {
    const f = folder.map((d) => `${d}/${slug}.html`).find((x) => existsSync(x));
    if (!f) throw new Error(`${slug}: halaman kitab tidak ditemukan`);
    const b = readFileSync(`baca/${slug}-terjemah.html`, 'utf8');
    const n = +/data-n="(\d+)"/.exec(b)[1], toc = JSON.parse((/id="toc">(.*?)<\/script>/s.exec(b) || [, '[]'])[1]);
    const r = potong(readFileSync(f, 'utf8'), toc, n, pratinjau(n), slug);
    writeFileSync(f, r.html);
    if (r.buang) console.log(`${f}: ${r.sisa} paragraf terjemah tetap, ${r.buang} dipotong`);
  }
}
