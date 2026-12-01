/* Pustaka Digital – baca offline: tombol "Simpan Offline" di halaman kitab, tanda di kartu koleksi, kabar sambungan */
(function () {
  var d = document, LS;
  try { LS = localStorage; } catch (e) { return; }
  if (!('caches' in window) || !('serviceWorker' in navigator)) return;
  var KUNCI = 'pd-off';
  function daftar() { try { return JSON.parse(LS.getItem(KUNCI)) || {}; } catch (e) { return {}; } }
  function catat(o) { try { LS.setItem(KUNCI, JSON.stringify(o)); } catch (e) {} }
  function rapi(p) { return (p || '').replace(/\.html$/, '').replace(/(.)\/$/, '$1'); }
  function mb(b) { return b >= 1048576 ? (b / 1048576).toFixed(b >= 1048576 * 100 ? 0 : 1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function hlm(dir, n, p) { return dir + (p < 10 ? '0' : '') + p + '.svg'; }
  var ikonUnduh = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>';
  var ikonOk = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* kabar sambungan */
  var toast;
  function kabar(t) {
    if (!toast) { toast = d.createElement('div'); toast.className = 'pd-toast'; d.body.appendChild(toast); }
    toast.textContent = t; toast.classList.add('on'); clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('on'); }, 4200);
  }
  addEventListener('offline', function () { kabar('Anda sedang offline — kitab yang sudah disimpan tetap bisa dibaca.'); });
  addEventListener('online', function () { kabar('Tersambung kembali ke internet.'); });

  /* tanda "Offline" di kartu kitab */
  function tandaiKartu() {
    var o = daftar(), siap = {};
    for (var h in o) if (o[h].ok && o[h].k) siap[o[h].k] = 1;
    var a = d.querySelectorAll('a.card[href]');
    for (var i = 0; i < a.length; i++) {
      var c = a[i].querySelector('.cover'); if (!c) continue;
      var ada = c.querySelector('.pd-ofb'), mau = !!siap[rapi(a[i].getAttribute('href'))];
      if (mau && !ada) { c.classList.add('pd-ok'); c.insertAdjacentHTML('beforeend', '<i class="pd-ofb" title="Tersimpan untuk dibaca offline">' + ikonOk + 'Offline</i>'); }
      else if (!mau && ada) { ada.remove(); c.classList.remove('pd-ok'); }
    }
  }
  var tunda;
  function amati() { tandaiKartu(); if (window.MutationObserver) new MutationObserver(function () { clearTimeout(tunda); tunda = setTimeout(tandaiKartu, 150); }).observe(d.body, { childList: true, subtree: true }); }

  /* tombol di halaman kitab */
  function pasang() {
    var baca = d.querySelector('.kh-bacaan a.kh-baca'); if (!baca) return;
    var h = rapi(baca.getAttribute('href')), k = rapi(location.pathname);
    var box = d.createElement('div'); box.className = 'pd-off';
    box.innerHTML = '<button type="button" class="pd-off-b"></button><div class="pd-off-ket"></div>';
    baca.parentNode.appendChild(box);
    var btn = box.firstChild, ket = box.lastChild, jalan = false, batal = false;

    function info() {
      var o = daftar()[h];
      if (o && o.d && o.n) return Promise.resolve(o);
      var r = null; try { r = JSON.parse(LS.getItem('fbr:' + h) || 'null'); } catch (e) {}
      if (r && r.d && r.n) return Promise.resolve({ d: r.d, n: r.n });
      return fetch(h).then(function (x) { return x.text(); }).then(function (t) {
        var a = /data-dir="([^"]+)"/.exec(t), b = /data-n="(\d+)"/.exec(t);
        if (!a || !b) throw 0; return { d: a[1], n: +b[1], html: t };
      });
    }
    function tampil(st) {
      var o = daftar()[h];
      box.className = 'pd-off' + (st ? ' ' + st : '');
      if (st === 'jalan') return;
      if (o && o.ok) {
        btn.innerHTML = ikonOk + '<span>Tersimpan Offline</span>';
        ket.innerHTML = mb(o.s || 0) + ' · <button type="button" class="pd-off-hapus">Hapus</button>';
        box.classList.add('ok');
      } else if (o && o.p) {
        btn.innerHTML = ikonUnduh + '<span>Lanjutkan Simpan · ' + Math.floor(o.p * 100) + '%</span>';
        ket.textContent = 'Penyimpanan sempat terhenti.';
      } else {
        btn.innerHTML = ikonUnduh + '<span>Simpan untuk Offline</span>';
        ket.textContent = 'Baca kitab ini tanpa internet.';
      }
    }

    function simpan() {
      if (jalan) { batal = true; return; }
      if (!navigator.onLine) { kabar('Sambungkan internet dulu untuk menyimpan kitab.'); return; }
      jalan = true; batal = false; box.className = 'pd-off jalan';
      btn.innerHTML = '<span class="pd-off-bar"><i></i></span><span class="pd-off-t">Menyiapkan…</span>';
      ket.textContent = 'Ketuk lagi untuk berhenti.';
      var bar = btn.querySelector('.pd-off-bar i'), tx = btn.querySelector('.pd-off-t');
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      var meta, cache, total = 0;
      info().then(function (m) {
        meta = m;
        var o = daftar(); o[h] = { d: m.d, n: m.n, k: k, j: ((d.querySelector('h1') || {}).textContent || d.title).trim(), c: (d.querySelector('img.k-cov') && d.querySelector('img.k-cov').getAttribute('src')) || '', p: (o[h] && o[h].p) || 0, t: Date.now() };
        catat(o);
        return caches.open('pd-fb-' + m.d);
      }).then(function (c) {
        cache = c;
        // halaman kitab, halaman pembaca, dan aset pembaca
        return Promise.all([
          meta.html ? Promise.resolve(meta.html) : fetch(h).then(function (x) { return x.text(); }),
          caches.open('pd-hal-1')
        ]).then(function (a) {
          var html = a[0], hal = a[1], aset = {}, m, re = /["'(](\/assets\/[\w.\/-]+(?:\?v=[\w.]+)?)/g;
          while ((m = re.exec(html))) aset[m[1]] = 1;
          ['/assets/flip.css', '/assets/flip.js'].forEach(function (p) { for (var u in aset) if (u.indexOf(p + '?') === 0) aset[u] = 2; });
          return Promise.all([fetch(h).then(function (r) { if (r.ok && !r.redirected) return hal.put(h, r); }), fetch(k).then(function (r) { if (r.ok && !r.redirected) return hal.put(k, r); })]).catch(function () {})
            .then(function () { // ambil aset di dalam flip.css / flip.js (latar, suara, font)
              return Promise.all(Object.keys(aset).filter(function (u) { return aset[u] === 2; }).map(function (u) {
                return fetch(u).then(function (r) { return r.text(); }).then(function (t) { var x; while ((x = re.exec(t))) aset[x[1]] = 1; }).catch(function () {});
              }));
            }).then(function () {
              return Promise.all(Object.keys(aset).map(function (u) { return fetch(u).catch(function () {}); })); // disimpan oleh service worker
            });
        });
      }).then(function () {
        return cache.keys();
      }).then(function (ada) {
        var sudah = {}; ada.forEach(function (r) { sudah[new URL(r.url).pathname] = 1; });
        var antre = [], n = meta.n, selesai = 0;
        for (var p = 1; p <= n; p++) { var u = hlm(meta.d, n, p); if (sudah[u]) selesai++; else antre.push(u); }
        function maju() {
          var f = selesai / n; bar.style.width = (f * 100).toFixed(1) + '%';
          tx.textContent = 'Menyimpan… ' + Math.floor(f * 100) + '% (' + selesai + '/' + n + ')';
          var o = daftar(); if (o[h]) { o[h].p = f; catat(o); }
        }
        maju();
        return new Promise(function (ok, gagal) {
          var aktif = 0, salah = null, i = 0;
          function lanjut() {
            if (salah || batal) { if (!aktif) gagal(salah || 'batal'); return; }
            if (i >= antre.length) { if (!aktif) ok(); return; }
            var u = antre[i++]; aktif++;
            fetch(u).then(function (r) {
              if (!r.ok) throw 'jaringan';
              return cache.put(u, r);
            }).then(function () { selesai++; maju(); }, function (e) { salah = salah || (e && e.name === 'QuotaExceededError' ? 'penuh' : 'jaringan'); })
              .then(function () { aktif--; lanjut(); });
          }
          for (var j = 0; j < 6; j++) lanjut();
        });
      }).then(function () {
        return cache.keys().then(function (ks) {
          return Promise.all(ks.map(function (r) { return cache.match(r).then(function (x) { return x ? x.blob() : null; }).then(function (b) { return b ? b.size : 0; }); }));
        });
      }).then(function (uk) {
        var s = uk.reduce(function (a, b) { return a + b; }, 0), o = daftar();
        o[h].ok = 1; o[h].s = s; o[h].p = 1; o[h].t = Date.now(); catat(o);
        jalan = false; tampil(); kabar('Kitab tersimpan. Sekarang bisa dibaca tanpa internet.');
      }).catch(function (e) {
        jalan = false; tampil();
        if (e === 'batal') return;
        kabar(e === 'penuh' ? 'Memori perangkat penuh. Hapus kitab offline lain atau kosongkan memori.' : 'Penyimpanan terhenti karena sambungan. Ketuk "Lanjutkan Simpan" untuk meneruskan.');
      });
    }

    function hapus() {
      var o = daftar()[h]; if (!o) return;
      if (!confirmHapus()) return;
      caches.delete('pd-fb-' + o.d).then(function () { var x = daftar(); delete x[h]; catat(x); tampil(); kabar('Kitab offline dihapus dari perangkat.'); });
    }
    var tanya = 0;
    function confirmHapus() { // ketuk dua kali untuk hapus (tanpa dialog bawaan)
      var b = ket.querySelector('.pd-off-hapus');
      if (tanya && Date.now() - tanya < 4000) { tanya = 0; return true; }
      tanya = Date.now(); if (b) { b.textContent = 'Ketuk lagi untuk hapus'; setTimeout(function () { if (b.isConnected) b.textContent = 'Hapus'; }, 4000); }
      return false;
    }

    btn.addEventListener('click', function () { var o = daftar()[h]; if (o && o.ok && !jalan) { if (location.pathname !== h) location.href = h; return; } simpan(); });
    ket.addEventListener('click', function (e) { if (e.target.classList.contains('pd-off-hapus')) hapus(); });

    // periksa ulang: data tercatat tetapi cache hilang (dibersihkan browser)
    var o = daftar()[h];
    if (o && o.ok) caches.has('pd-fb-' + o.d).then(function (ada) { if (!ada) { var x = daftar(); delete x[h]; catat(x); tampil(); } });
    tampil();
  }

  function mulai() { pasang(); amati(); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
