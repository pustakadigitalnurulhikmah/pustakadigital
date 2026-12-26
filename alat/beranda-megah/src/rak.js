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
const acak = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 9301.7; return x - Math.floor(x); };   // tetap sama setiap kali dibuka

/* Tiap papan: deretan kitab lama dari gambar pustaka di belakang, kitab kita berdiri menghadap depan.
   Sisa ruang dikumpulkan di dua celah supaya punggung kitab lama terlihat bergerombol. */
function baris(isi, muat, w, sampul, no) {
  const min = w < 500 ? 8 : 16, sisa = w - muat * sampul - (muat + 1) * min;
  const a = Math.floor(acak(no) * (muat + 1)), b = (a + 1 + Math.floor(acak(no + 50) * muat)) % (muat + 1), bagi = .35 + acak(no + 9) * .3;
  const d = buat('div', 'ruang');
  d.style.setProperty('--deret', `url(/assets/megah/gambar/rak/deret${no % 4}.webp?v=1)`);
  d.style.setProperty('--geser', `${-Math.floor(acak(no + 3) * 900)}px`);
  isi.forEach((k, i) => {
    const t = buat('a', 'm-kitab'), g = new Image(250, 375);
    g.loading = 'lazy'; g.alt = k.judul; g.src = k.sampul;
    t.href = k.url; t.title = k.judul; t.append(g);
    t.onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); buka(k, t); };
    t.style.marginLeft = `${min + (i === a ? sisa * bagi : 0) + (i === b ? sisa * (1 - bagi) : 0)}px`;
    d.append(t);
  });
  return d;
}

function susun(bidang = kini) {
  kini = bidang; lebar = rak.clientWidth;
  const tiang = parseFloat(getComputedStyle(rak).paddingLeft) * 2, w = lebar - tiang, hp = w < 500;
  const muat = hp ? 3 : Math.max(3, Math.floor(w / 178)), sampul = hp ? Math.floor(w * .27) : Math.min(146, Math.floor(w / muat * .76));
  rak.style.setProperty('--sampul', `${sampul}px`);
  let no = 0;
  rak.replaceChildren(...semua.filter((b) => !bidang || b === bidang).map((b) => {
    const isi = kitab.filter((k) => k.bidang === b), h = buat('h3', '', buat('span', '', b, buat('small', '', `${isi.length} kitab`)));
    const s = buat('section', 'm-bagian', h);
    for (let i = 0; i < isi.length; i += muat) { if (i) s.append(buat('div', 'papan')); s.append(baris(isi.slice(i, i + muat), muat, w, sampul, no++)); }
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
