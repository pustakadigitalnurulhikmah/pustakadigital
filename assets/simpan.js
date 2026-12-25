/* Pustaka Digital – baca offline
   - tombol "Simpan untuk Offline" di halaman kitab (progres, lanjut, hapus)
   - pembaruan otomatis: bila isi kitab diperbarui di situs, salinan offline ikut diperbarui saat online
   - tanda "Offline" di kartu koleksi, kabar sambungan */
(function () {
  var d = document, LS;
  try { LS = localStorage; } catch (e) { return; }
  if (!('caches' in window) || !('serviceWorker' in navigator)) return;
  var KUNCI = 'pd-off', CEK = 'pd-off-cek', SELESAI = 'selesai', JEDA_CEK = 3 * 3600e3;
  var re = /["'(](\/assets\/[\w.\/-]+(?:\?v=[\w.]+)?)/g, sedang = {};
  function daftar() { try { return JSON.parse(LS.getItem(KUNCI)) || {}; } catch (e) { return {}; } }
  function catat(o) { try { LS.setItem(KUNCI, JSON.stringify(o)); } catch (e) {} d.dispatchEvent(new Event('pd-off')); }
  function ubah(h, f) { var o = daftar(); if (o[h]) { f(o[h]); catat(o); } }
  function rapi(p) { return (p || '').replace(/\.html$/, '').replace(/(.)\/$/, '$1'); }
  function mb(b) { return b >= 1048576 ? (b / 1048576).toFixed(b >= 1048576 * 100 ? 0 : 1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function hlm(dir, p) { return dir + (p < 10 ? '0' : '') + p + '.svg'; }
  function hemat() { var c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))); }
  var ikonUnduh = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>';
  var ikonOk = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ikonBaru = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>';

  /* kabar */
  var toast;
  function kabar(t) {
    if (!toast) { toast = d.createElement('div'); toast.className = 'pd-toast'; d.body.appendChild(toast); }
    toast.textContent = t; toast.classList.add('on'); clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('on'); }, 4200);
  }
  addEventListener('offline', function () { kabar('Anda sedang offline — kitab yang sudah disimpan tetap bisa dibaca.'); });
  addEventListener('online', function () { kabar('Tersambung kembali ke internet.'); setTimeout(function () { periksa(true); }, 3000); });

  /* versi kitab di situs (dari halaman pembaca) */
  function versi(h) {
    return fetch(h, { cache: 'no-cache' }).then(function (x) { if (!x.ok) throw 'hilang'; return x.text(); }).then(function (t) {
      var a = /data-dir="([^"]+)"/.exec(t), b = /data-n="(\d+)"/.exec(t);
      if (!a || !b) throw 'hilang'; return { d: a[1], n: +b[1], html: t };
    });
  }

  /* inti: unduh semua halaman satu kitab ke cache pd-fb-<folder> */
  function unduh(h, k, m, maju, henti) {
    var cache, nama = 'pd-fb-' + m.d;
    return caches.open(nama).then(function (c) {
      cache = c;
      // aset pembaca (css/js/latar/suara) — disimpan oleh service worker
      var aset = {}, x;
      re.lastIndex = 0; while ((x = re.exec(m.html))) aset[x[1]] = 1;
      var dalam = Object.keys(aset).filter(function (u) { return /^\/assets\/flip\.(css|js)\?/.test(u); });
      return Promise.all(dalam.map(function (u) {
        return fetch(u).then(function (r) { return r.text(); }).then(function (t) { var y; re.lastIndex = 0; while ((y = re.exec(t))) aset[y[1]] = 1; }).catch(function () {});
      })).then(function () { return Promise.all(Object.keys(aset).map(function (u) { return fetch(u).catch(function () {}); })); });
    }).then(function () { return cache.keys(); }).then(function (ada) {
      var sudah = {}; ada.forEach(function (r) { sudah[new URL(r.url).pathname] = 1; });
      var antre = [], n = m.n, jadi = 0;
      for (var p = 1; p <= n; p++) { var u = hlm(m.d, p); if (sudah[u]) jadi++; else antre.push(u); }
      maju(jadi / n, jadi, n);
      return new Promise(function (ok, gagal) {
        var aktif = 0, salah = null, i = 0;
        function lanjut() {
          if (salah || henti()) { if (!aktif) gagal(salah || 'batal'); return; }
          if (i >= antre.length) { if (!aktif) ok(); return; }
          var u = antre[i++]; aktif++;
          fetch(u).then(function (r) { if (r.status === 401 || r.status === 403) throw 'kunci'; if (!r.ok) throw 'jaringan'; return cache.put(u, r); })
            .then(function () { jadi++; maju(jadi / n, jadi, n); }, function (e) { salah = salah || (e === 'kunci' ? 'kunci' : e && e.name === 'QuotaExceededError' ? 'penuh' : 'jaringan'); })
            .then(function () { aktif--; lanjut(); });
        }
        for (var j = 0; j < 6; j++) lanjut();
      });
    }).then(function () { // simpan halaman pembaca & halaman kitab terakhir, setelah isinya lengkap
      return caches.open('pd-hal-2').then(function (hal) {
        return Promise.all([hal.put(h, new Response(m.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
          fetch(k).then(function (r) { if (r.ok && !r.redirected) return hal.put(k, r); }).catch(function () {})]);
      });
    }).then(function () { return cache.put(m.d + SELESAI, new Response('1')); })
      .then(function () { return cache.keys(); }).then(function (ks) {
        return Promise.all(ks.map(function (r) { return cache.match(r).then(function (x) { return x ? x.blob() : null; }).then(function (b) { return b ? b.size : 0; }); }));
      }).then(function (uk) { return uk.reduce(function (a, b) { return a + b; }, 0); });
  }

  /* pembaruan otomatis kitab yang tersimpan */
  function periksa(paksa) {
    if (!navigator.onLine) return;
    var t = +(LS.getItem(CEK) || 0);
    if (!paksa && Date.now() - t < JEDA_CEK) return;
    try { LS.setItem(CEK, Date.now()); } catch (e) {}
    var o = daftar();
    Object.keys(o).forEach(function (h) {
      var e = o[h]; if (!e.ok || sedang[h]) return;
      versi(h).then(function (m) {
        if (m.d === e.d && m.n === e.n) {
          // halaman pembaca pernah ikut terhapus saat service worker diperbarui: pulihkan
          caches.match(h, { ignoreSearch: true }).then(function (x) { if (!x) return caches.open('pd-hal-2').then(function (hal) { return hal.put(h, new Response(m.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); }); }).catch(function () {});
          // kitab lama tanpa tanda selesai: tandai bila lengkap
          return caches.open('pd-fb-' + e.d).then(function (c) {
            return c.match(e.d + SELESAI).then(function (x) { if (x) return; return c.keys().then(function (ks) { if (ks.length >= e.n) return c.put(e.d + SELESAI, new Response('1')); }); });
          });
        }
        if (hemat()) { ubah(h, function (x) { x.baru = 1; }); return; }
        perbarui(h, m, true);
      }).catch(function () {});
    });
  }
  function perbarui(h, m, diam) {
    var e = daftar()[h]; if (!e || sedang[h]) return Promise.resolve();
    sedang[h] = { f: 0 }; catat(daftar());
    var lama = e.d;
    return unduh(h, e.k, m, function (f) { sedang[h].f = f; d.dispatchEvent(new Event('pd-off')); }, function () { return !navigator.onLine; })
      .then(function (s) {
        ubah(h, function (x) { x.d = m.d; x.n = m.n; x.s = s; x.t = Date.now(); delete x.baru; });
        delete sedang[h];
        if (lama !== m.d) caches.delete('pd-fb-' + lama);
        catat(daftar());
        kabar('Kitab offline diperbarui: ' + (e.j || 'kitab'));
      }, function () { delete sedang[h]; ubah(h, function (x) { x.baru = 1; }); if (!diam) kabar('Pembaruan terhenti. Coba lagi saat sambungan stabil.'); });
  }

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
  function amati() { tandaiKartu(); d.addEventListener('pd-off', tandaiKartu); if (window.MutationObserver) new MutationObserver(function () { clearTimeout(tunda); tunda = setTimeout(tandaiKartu, 150); }).observe(d.body, { childList: true, subtree: true }); }

  /* tombol di halaman kitab */
  function pasang() {
    var baca = d.querySelector('.kh-bacaan a.kh-baca'); if (!baca) return;
    var h = rapi(baca.getAttribute('href')), k = rapi(location.pathname);
    var box = d.createElement('div'); box.className = 'pd-off';
    box.innerHTML = '<button type="button" class="pd-off-b"></button><div class="pd-off-ket"></div>';
    baca.parentNode.appendChild(box);
    var btn = box.firstChild, ket = box.lastChild, jalan = false, batal = false;

    function bilah(f, teks) {
      box.className = 'pd-off jalan';
      var b = btn.querySelector('.pd-off-bar i');
      if (!b) { btn.innerHTML = '<span class="pd-off-bar"><i></i></span><span class="pd-off-t"></span>'; b = btn.querySelector('.pd-off-bar i'); }
      b.style.width = (f * 100).toFixed(1) + '%'; btn.querySelector('.pd-off-t').textContent = teks;
    }
    function tampil() {
      if (jalan) return;
      var o = daftar()[h];
      if (sedang[h]) { bilah(sedang[h].f, 'Memperbarui… ' + Math.floor(sedang[h].f * 100) + '%'); ket.textContent = 'Isi kitab ini baru diperbarui di situs.'; return; }
      box.className = 'pd-off';
      if (o && o.ok && o.baru) {
        btn.innerHTML = ikonBaru + '<span>Perbarui Kitab Offline</span>';
        ket.innerHTML = 'Ada versi baru kitab ini · <button type="button" class="pd-off-hapus">Hapus</button>';
      } else if (o && o.ok) {
        box.classList.add('ok');
        btn.innerHTML = ikonOk + '<span>Tersimpan Offline</span>';
        ket.innerHTML = mb(o.s || 0) + ' · <button type="button" class="pd-off-hapus">Hapus</button>';
      } else if (o && o.p) {
        btn.innerHTML = ikonUnduh + '<span>Lanjutkan Simpan · ' + Math.floor(o.p * 100) + '%</span>';
        ket.textContent = 'Penyimpanan sempat terhenti.';
      } else {
        btn.innerHTML = ikonUnduh + '<span>Simpan untuk Offline</span>';
        ket.textContent = 'Baca kitab ini tanpa internet.';
      }
    }
    d.addEventListener('pd-off', tampil);

    function simpan() {
      if (jalan) { batal = true; return; }
      if (!navigator.onLine) { kabar('Sambungkan internet dulu untuk menyimpan kitab.'); return; }
      jalan = true; batal = false;
      bilah(0, 'Menyiapkan…'); ket.textContent = 'Ketuk lagi untuk berhenti.';
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      versi(h).then(function (m) {
        var o = daftar(), lama = o[h], img = d.querySelector('img.k-cov');
        if (lama && lama.d && lama.d !== m.d) caches.delete('pd-fb-' + lama.d);
        o[h] = { d: m.d, n: m.n, k: k, j: ((d.querySelector('h1') || {}).textContent || d.title).trim(), c: (img && img.getAttribute('src')) || '', p: (lama && lama.d === m.d && lama.p) || 0, t: Date.now() };
        catat(o);
        return unduh(h, k, m, function (f, a, n) {
          bilah(f, 'Menyimpan… ' + Math.floor(f * 100) + '% (' + a + '/' + n + ')');
          var x = daftar(); if (x[h]) { x[h].p = f; try { LS.setItem(KUNCI, JSON.stringify(x)); } catch (e) {} }
        }, function () { return batal; });
      }).then(function (s) {
        jalan = false;
        ubah(h, function (x) { x.ok = 1; x.s = s; x.p = 1; x.t = Date.now(); delete x.baru; });
        kabar('Kitab tersimpan. Sekarang bisa dibaca tanpa internet.');
      }).catch(function (e) {
        jalan = false; tampil();
        if (e === 'batal') return;
        kabar(e === 'kunci' ? 'Simpan offline terjemah ini tersedia untuk pemilik akses. Buka menu Akses Penuh untuk membukanya.' : e === 'penuh' ? 'Memori perangkat penuh. Hapus kitab offline lain atau kosongkan memori.' : 'Penyimpanan terhenti karena sambungan. Ketuk "Lanjutkan Simpan" untuk meneruskan.');
      });
    }

    var tanya = 0;
    function hapus(b) { // ketuk dua kali untuk menghapus
      var o = daftar()[h]; if (!o) return;
      if (!(tanya && Date.now() - tanya < 4000)) { tanya = Date.now(); b.textContent = 'Ketuk lagi untuk hapus'; setTimeout(function () { if (b.isConnected) b.textContent = 'Hapus'; }, 4000); return; }
      tanya = 0;
      caches.delete('pd-fb-' + o.d).then(function () { var x = daftar(); delete x[h]; catat(x); kabar('Kitab offline dihapus dari perangkat.'); });
    }

    btn.addEventListener('click', function () {
      var o = daftar()[h];
      if (sedang[h]) return;
      if (o && o.ok && o.baru && !jalan) { if (!navigator.onLine) { kabar('Sambungkan internet dulu untuk memperbarui.'); return; } versi(h).then(function (m) { return perbarui(h, m, false); }).catch(function () {}); return; }
      if (o && o.ok && !jalan) { location.href = h; return; }
      simpan();
    });
    ket.addEventListener('click', function (e) { if (e.target.classList.contains('pd-off-hapus')) hapus(e.target); });

    // data tercatat tetapi cache sudah dibersihkan browser
    var o = daftar()[h];
    if (o && o.ok) caches.has('pd-fb-' + o.d).then(function (ada) { if (!ada) { var x = daftar(); delete x[h]; catat(x); } });
    tampil();
  }

  function mulai() { pasang(); amati(); setTimeout(function () { periksa(false); }, 2500); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
