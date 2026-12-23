/* Pustaka Digital Nurul Hikmah – service worker (mode offline)
   - pd-hal : halaman HTML (jaringan dulu, cadangan cache)
   - pd-aset: /assets/* (cache dulu; versi ?v= lama dibuang)
   - pd-fb-<folder>: halaman flipbook yang disimpan pembaca lewat tombol "Simpan Offline" (assets/simpan.js)
   - pd-font: Google Fonts */
const V = 'pd-5', HAL = 'pd-hal-2', ASET = 'pd-aset-2', FONT = 'pd-font-1';
const TETAP = [V, HAL, ASET, FONT];
const LEWAT = /^\/assets\/(hero-|foto-|og-)/; // gambar besar: disimpan hanya bila pernah dilihat

function bersihkan(res) { // buang tanda "redirected" agar aman dipakai untuk navigasi
  return res.redirected ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : Promise.resolve(res);
}
async function simpanAset(cache, req, res) {
  const u = new URL(req.url || req);
  const lama = await cache.keys();
  await Promise.all(lama.filter(k => { const x = new URL(k.url); return x.pathname === u.pathname && x.search !== u.search; }).map(k => cache.delete(k)));
  await cache.put(req, res);
}
async function hangatkan() { // simpan kerangka situs: semua halaman di sitemap + aset kecil yang dipakainya
  const hal = await caches.open(HAL), aset = await caches.open(ASET);
  const halaman = ['/', '/offline', '/search', '/p/daftar-kitab', '/p/ihya-ulumiddin', '/p/peta-ilmu', '/p/tanya', '/p/penulis', '/p/tentang', '/p/pro', '/p/kontak'];
  try {
    const sm = await (await fetch('/sitemap.xml', { cache: 'no-cache' })).text();
    for (const m of sm.matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g)) if (!halaman.includes(m[1])) halaman.push(m[1]);
  } catch (e) {}
  const butuh = new Set(['/feed.js', '/manifest.webmanifest', '/assets/latar.mp3?v=4']);
  await Promise.allSettled(halaman.map(async p => {
    const r = await fetch(p, { cache: 'no-cache' });
    if (!r.ok) return;
    const t = await r.clone().text();
    for (const m of t.matchAll(/["'(](\/assets\/[\w.\/-]+(?:\?v=[\w.]+)?)/g)) if (!LEWAT.test(m[1])) butuh.add(m[1]);
    await hal.put(p, await bersihkan(r));
  }));
  await Promise.allSettled([...butuh].map(async a => {
    if (a.startsWith('/assets/') && await aset.match(a)) return;
    const r = await fetch(a);
    if (r.ok) await (a.startsWith('/assets/') ? simpanAset(aset, a, r) : hal.put(a, r));
  }));
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(['/offline', '/assets/ikon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => !TETAP.includes(n) && !n.startsWith('pd-fb-')).map(n => caches.delete(n))))
    .then(() => self.clients.claim())
    .then(() => hangatkan().catch(() => {})));
});
self.addEventListener('message', e => {
  if (e.data === 'hangatkan') e.waitUntil(hangatkan().catch(() => {}));
});

/* potong berkas audio dari cache untuk permintaan Range (pemutar <audio>) */
async function rentang(req, res) {
  const b = await res.blob(), m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let a = m && m[1] ? +m[1] : 0, z = m && m[2] ? +m[2] : b.size - 1;
  if (!m || !m[1] && m[2]) { a = Math.max(0, b.size - (+m[2] || b.size)); z = b.size - 1; }
  z = Math.min(z, b.size - 1);
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;

  // Google Fonts: pakai cache, perbarui di belakang
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT).then(c => c.match(r).then(m => {
      const n = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m || Response.error());
      return m || n;
    })));
    return;
  }
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;

  // halaman flipbook: dari kitab yang disimpan offline, selain itu langsung jaringan
  if (u.pathname.startsWith('/flipbook/')) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r)));
    return;
  }

  // audio
  if (u.pathname.endsWith('.mp3')) {
    if (r.headers.has('range')) {
      e.respondWith(caches.match(r.url, { ignoreVary: true }).then(m => m ? rentang(r, m) : fetch(r)));
    } else {
      e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.status === 200) { const c = res.clone(); caches.open(ASET).then(x => simpanAset(x, r, c)); } return res; })));
    }
    return;
  }

  // halaman: jaringan dulu, bila gagal pakai cache, terakhir halaman offline
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok && !res.redirected && !u.pathname.startsWith('/baca/')) { const c = res.clone(); caches.open(HAL).then(x => x.put(u.pathname, c)); } // pembaca disimpan oleh simpan.js
      return res;
    }).catch(() => caches.match(u.pathname, { ignoreSearch: true })
      .then(m => m || caches.match(u.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1'), { ignoreSearch: true }))
      .then(m => !m || !u.pathname.startsWith('/baca/') ? m : m.clone().text().then(t => { // pembaca hanya dibuka bila isi kitabnya tersimpan
        const x = /data-dir="([^"]+)"/.exec(t); return x ? caches.has('pd-fb-' + x[1]).then(ada => ada && caches.open('pd-fb-' + x[1]).then(c => c.match(x[1] + 'selesai'))).then(ok => ok ? m : null) : m; }))
      .then(m => m || caches.match('/offline'))));
    return;
  }

  // aset: cache dulu
  if (u.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(ASET).then(x => simpanAset(x, r, c)); } return res; })));
    return;
  }

  // feed.js, manifest, sitemap, dll.: jaringan dulu, cadangan cache
  e.respondWith(fetch(r).then(res => { if (res.ok && !u.pathname.startsWith('/baca/')) { const c = res.clone(); caches.open(HAL).then(x => x.put(u.pathname, c)); } return res; })
    .catch(() => caches.match(u.pathname, { ignoreSearch: true }).then(m => m || Response.error())));
});
