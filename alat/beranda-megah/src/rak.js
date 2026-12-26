/* Daftar kitab dibaca dari tautan di dalam #rak (index.html), lalu dicocokkan dengan feed.js:
   kitab baru di feed otomatis masuk rak, yang dihapus dari feed ikut hilang. */
const $ = (s) => document.querySelector(s);
const urut = ['Ilmu Fikih', 'Ilmu Tasawuf', 'Ilmu Hadis', 'Ilmu Tauhid', 'Sirah Nabawiyah', 'Ilmu Nahwu', 'Adab Menuntut Ilmu', 'Al-Qur’an'];
const rak = $('#rak'), pilih = $('#m-bidang'), dlg = $('#buku');
let kini = '', lebar = 0, semua = [];
let kitab = [...rak.querySelectorAll('a')].map((a) => ({ url: a.getAttribute('href'), sampul: a.firstElementChild.getAttribute('src'), judul: a.title, oleh: a.dataset.oleh, bidang: a.dataset.bidang }));

function dariFeed(o) {
  const baru = o.feed.entry.map((e) => {
    const label = (e.category || []).map((c) => c.term), p = label.find((l) => l.startsWith('Penulis:'));
    return { url: e.link.find((l) => l.rel === 'alternate')?.href, sampul: e.media$thumbnail?.url, judul: e.title.$t, oleh: p ? p.slice(8).trim() : '', bidang: label.find((l) => !l.startsWith('Penulis:') && l !== 'Pilihan' && l !== 'Populer') || 'Lainnya' };
  }).filter((k) => k.url && k.sampul);
  if (!baru.length) return;
  const ada = new Map(baru.map((k) => [k.url, k])), hasil = kitab.filter((k) => ada.has(k.url)).map((k) => ada.get(k.url)), punya = new Set(kitab.map((k) => k.url));
  hasil.push(...baru.filter((k) => !punya.has(k.url)));
  if (JSON.stringify(hasil) !== JSON.stringify(kitab)) { kitab = hasil; mulai(); }
}

const buat = (tag, kelas, ...isi) => { const e = document.createElement(tag); if (kelas) e.className = kelas; e.append(...isi); return e; };

const G = '/assets/megah/gambar/rak/';
const gbr = (n) => `url(${G}${n}.webp?v=2)`;
/* rasio lebar : tinggi tiap jilid hiasan (kitab0-8), lihat bahan.py */
const JILID = [.99, .94, .88, 1.27, 1.51, 1, 1.6, .97, 1];
const hiasan = (no, lebarMaks) => {
  const boleh = JILID.map((r, i) => i).filter((i) => JILID[i] * .92 <= lebarMaks), i = (boleh.length ? boleh : [2])[no % (boleh.length || 1)];
  const e = buat('i', 'jilid-lama'); e.style.cssText = `--g:${gbr('kitab' + i)};aspect-ratio:${JILID[i]}`; return e;
};

/* Satu bilik lebar: kitab kita menghadap depan. Tempat kosong diisi jilid lama dari foto rak;
   bilik yang kosong sama sekali memakai fotonya utuh. */
function bilik(isi, muat, no, hias) {
  const d = buat('div', 'bilik');
  if (!isi.length) { d.classList.add('foto'); d.style.setProperty('--g', gbr('bilik' + no % 5)); return d; }
  isi.forEach((k) => {
    const t = buat('a', 'm-kitab'), g = new Image(250, 375);
    g.loading = 'lazy'; g.alt = k.judul; g.src = k.sampul;
    t.href = k.url; t.title = k.judul; t.append(g);
    t.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); buka(k, t); };
    d.append(t);
  });
  const sisa = muat - isi.length;
  if (sisa) { const h = hiasan(no * 4 + 1, sisa * 1.12); if (hias) d.prepend(h); else d.append(h); }
  return d;
}

function susun(bidang = kini) {
  kini = bidang; lebar = rak.clientWidth;
  const w = lebar - parseFloat(getComputedStyle(rak).paddingLeft) * 2, hp = w < 560;
  // layar lebar: bilik lebar, bilik sempit, bilik lebar, seperti bagian tengah foto; HP: satu bilik
  const pos = 26, sela = hp ? 0 : Math.round(Math.min(215, Math.max(120, w * .16))), b1 = hp ? w : (w - sela - pos * 2) / 2;
  const muat = hp ? 3 : Math.max(2, Math.floor(b1 / 145)), sampul = Math.floor(Math.min(150, b1 / muat * (hp ? .84 : .82)));
  rak.style.setProperty('--sampul', `${sampul}px`); rak.style.setProperty('--sela', `${sela}px`); rak.style.setProperty('--pos', `${pos}px`);
  let no = 0;
  rak.replaceChildren(...semua.filter((b) => !bidang || b === bidang).map((b) => {
    const isi = kitab.filter((k) => k.bidang === b), h = buat('h3', '', buat('span', '', b, buat('small', '', `${isi.length} kitab`)));
    const s = buat('section', 'm-bagian', h);
    for (let i = 0; i < isi.length; no++) {
      if (i) s.append(buat('div', 'papan'));
      const r = buat('div', 'ruang');
      if (hp) { r.append(bilik(isi.slice(i, i += muat), muat, no, no % 2)); s.append(r); continue; }
      // selang satu papan, satu tempat dipakai jilid lama supaya rak tidak kaku
      const kurang = no % 2, kiri = muat - (no % 4 === 1 ? kurang : 0), kanan = muat - (no % 4 === 3 ? kurang : 0);
      const a = isi.slice(i, i += kiri), c = isi.slice(i, i += kanan), n = buat('div', 'sela');
      n.style.setProperty('--g', gbr('sela' + (no * 7 + 2) % 12));
      r.append(bilik(a, muat, no, true), n, bilik(c, muat, no + 2, false)); s.append(r);
    }
    return s;
  }), buat('div', 'kaki'));
  for (const t of pilih.children) t.setAttribute('aria-pressed', String(t.dataset.b === bidang));
}

function buka(k, dari) {
  $('#bs').src = k.sampul; $('#bj').textContent = k.judul; $('#bo').textContent = k.oleh; $('#bb').textContent = k.bidang; $('#bl').href = k.url;
  const r = dari.getBoundingClientRect(), j = $('.jilid');
  dlg.showModal();
  // kitab berangkat dari tempatnya di rak
  const l = j.offsetWidth, t = j.offsetHeight;
  j.style.setProperty('--dx', `${r.left + r.width / 2 - innerWidth / 2 - l / 2}px`);
  j.style.setProperty('--dy', `${r.top + r.height / 2 - innerHeight / 2}px`);
  j.style.setProperty('--sk', r.height / t);
  dari.classList.add('diambil');
  dlg.addEventListener('close', () => dari.classList.remove('diambil'), { once: true });
}
dlg.onclick = (e) => { if (e.target === dlg || e.target.closest('.tutup,#bl')) dlg.close(); };

function mulai() {
  semua = [...new Set([...urut, ...kitab.map((k) => k.bidang)])].filter((b) => kitab.some((k) => k.bidang === b));
  if (kini && !semua.includes(kini)) kini = '';
  pilih.replaceChildren(...['', ...semua].map((b) => { const t = buat('button', '', b || 'Semua rak'); t.type = 'button'; t.dataset.b = b; t.onclick = () => susun(b); return t; }));
  $('#jumlah').textContent = kitab.length;
  susun();
}
mulai();
if (window.__feed) dariFeed(window.__feed); else addEventListener('pd-feed', () => dariFeed(window.__feed), { once: true });
new ResizeObserver(() => { if (rak.clientWidth && Math.abs(rak.clientWidth - lebar) > 2) susun(); }).observe(rak);
