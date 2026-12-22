/* Pustaka Digital – akun Google & sinkron riwayat baca */
(function () {
  var d = document, LS;
  try { LS = window.localStorage; LS.getItem('x'); } catch (e) { return; }
  var POLA = /^(fb|fbb|fbp|fbr|fav):/, SNAP = 'pd-sinkron', USER = 'pd-user';
  function baca(k, def) { try { var v = JSON.parse(LS.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function tulis(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var user = baca(USER, null);

  /* 1. catat kitab yang sedang dibaca (halaman flipbook) */
  var bk = d.querySelector('[data-dir][data-n]');
  if (bk) {
    var jalur = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    var judul = (d.title || '').replace(/\s*–\s*Flipbook.*$/, '').replace(/\s*\|.*$/, '');
    var lama = baca('fbr:' + jalur, {}) || {}, asal = '';
    try { var rf = new URL(d.referrer); if (rf.origin === location.origin && /^\/\d{4}\//.test(rf.pathname)) asal = rf.pathname.replace(/\.html$/, ''); } catch (e) {}
    /* k = halaman kitab asal, c = berapa kali dibuka (untuk urutan "terakhir/paling sering dibaca" di Koleksi) */
    try { LS.setItem('fbr:' + jalur, JSON.stringify({ j: judul, d: bk.getAttribute('data-dir'), n: +bk.getAttribute('data-n'), w: Date.now(), k: asal || lama.k || '', c: (lama.c || 0) + 1 })); } catch (e) {}
  }

  /* 2. sinkron */
  function pindai() {
    var s = baca(SNAP, {}), ubah = false, kini = Date.now();
    for (var i = 0; i < LS.length; i++) {
      var k = LS.key(i);
      if (!POLA.test(k)) continue;
      var v = LS.getItem(k);
      if (!s[k] || s[k][0] !== v) { s[k] = [v, kini, 1]; ubah = true; }
    }
    if (ubah) tulis(SNAP, s);
    return s;
  }
  function kotor(s) { var o = {}, n = 0; for (var k in s) if (s[k][2]) { o[k] = { v: s[k][0], t: s[k][1] }; n++; } return n ? o : null; }
  function bersih(o) { var s = baca(SNAP, {}); for (var k in o) if (s[k] && s[k][1] === o[k].t) s[k][2] = 0; tulis(SNAP, s); }
  function api(jalur, data) {
    return fetch(jalur, data === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (r.status === 401 && user) { keluarLokal(); } return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  function kirim() {
    if (!user) return Promise.resolve();
    var o = kotor(pindai());
    if (!o) return Promise.resolve();
    return api('/api/riwayat', { items: o }).then(function () { bersih(o); }).catch(function () {});
  }
  function tarik() {
    if (!user) return Promise.resolve();
    var s = pindai();
    return api('/api/riwayat').then(function (j) {
      var it = j.items || {}, ubah = false;
      for (var k in it) {
        if (!POLA.test(k)) continue;
        var x = it[k], l = s[k];
        if (!l || x.t > l[1]) { try { if (x.v == null) LS.removeItem(k); else LS.setItem(k, x.v); } catch (e) {} s[k] = [x.v, x.t, 0]; ubah = true; }
        else if (l && x.t === l[1]) l[2] = 0;
      }
      tulis(SNAP, s);
      return kirim().then(function () { return ubah; });
    }).catch(function () {});
  }
  function keluarLokal() { user = null; try { LS.removeItem(USER); } catch (e) {} kepala(); }
  if (user) {
    tarik().then(function (ubah) { if (ubah && window.pdLanjut) window.pdLanjut(); if (ubah && window.pdKoleksi) window.pdKoleksi(); tampil(); });
    setInterval(kirim, 30000);
    addEventListener('online', function () { tarik().then(function (u) { if (u && window.pdLanjut) window.pdLanjut(); }); });
    var beacon = function () {
      var o = kotor(pindai());
      if (o && navigator.sendBeacon) { if (navigator.sendBeacon('/api/riwayat', new Blob([JSON.stringify({ items: o })], { type: 'application/json' }))) bersih(o); }
    };
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') beacon(); });
    addEventListener('pagehide', beacon);
  } else pindai();

  /* 3. tombol header */
  function kepala() {
    d.documentElement.classList.toggle('pd-masuk', !!user);
    var L = d.querySelectorAll('.hd-baca');
    for (var i = 0; i < L.length; i++) {
      var a = L[i];
      if (user) {
        var nm = user.nama || user.email || 'Akun';
        /* di menu ☰ (HP): cukup nama, tanpa foto */
        if (a.closest && a.closest('.nav-drop')) { a.innerHTML = '<span class="nm">' + esc(nm) + '</span>'; a.classList.add('masuk'); a.title = nm; a.setAttribute('aria-label', 'Akun: ' + nm); continue; }
        a.innerHTML = user.foto ? '<img src="' + esc(user.foto) + '" alt="' + esc(nm) + '" width="36" height="36" referrerpolicy="no-referrer">' : '<span class="ini">' + esc(nm.charAt(0).toUpperCase()) + '</span>';
        a.classList.add('masuk'); a.title = nm; a.setAttribute('aria-label', 'Akun: ' + nm);
      } else { a.textContent = 'Login'; a.classList.remove('masuk'); a.title = ''; a.removeAttribute('aria-label'); }
    }
  }
  kepala();

  /* 4. halaman akun */
  var box = d.getElementById('akun');
  function favorit() {
    var o = [];
    for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k.indexOf('fav:') !== 0) continue; var x; try { x = JSON.parse(LS.getItem(k)); } catch (e) { continue; } if (x && x.on) o.push({ p: k.slice(4), t: x.t, w: x.w || 0 }); }
    return o.sort(function (a, b) { return b.w - a.w; });
  }
  function riwayatHTML() {
    var r = [];
    for (var i = 0; i < LS.length; i++) {
      var k = LS.key(i);
      if (k.indexOf('fbr:') !== 0) continue;
      var x; try { x = JSON.parse(LS.getItem(k)); } catch (e) { continue; }
      if (!x) continue;
      var hal = parseInt(LS.getItem('fb:' + x.d), 10) || 1, pen = 0;
      try { pen = (JSON.parse(LS.getItem('fbp:' + x.d)) || []).length; } catch (e) {}
      r.push({ p: k.slice(4), j: x.j, n: x.n, w: x.w, h: hal, pen: pen });
    }
    r.sort(function (a, b) { return b.w - a.w; });
    var fv = favorit();
    var favH = fv.length ? '<h2>Kitab Favorit</h2><ul class="ak-riw ak-fav">' + fv.map(function (x) { return '<li><a href="' + esc(x.p) + '"><b>' + esc(x.t || x.p.split('/').pop()) + '</b><span>Ditambahkan ' + new Date(x.w).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + '</span></a></li>'; }).join('') + '</ul>' : '';
    if (!r.length) return favH + '<h2>Riwayat Baca</h2><p class="ak-kosong">Belum ada kitab yang dibaca. <a href="/p/daftar-kitab">Mulai membaca</a>.</p>';
    return favH + '<h2>Riwayat Baca</h2><ul class="ak-riw">' + r.map(function (x) {
      var pr = x.n ? Math.min(100, Math.round(x.h / x.n * 100)) : 0;
      return '<li><a href="' + esc(x.p) + '#hal-' + x.h + '"><b>' + esc(x.j) + '</b><span>Halaman ' + x.h + (x.n ? ' dari ' + x.n : '') + (x.pen ? ' · ' + x.pen + ' penanda' : '') + ' · ' + new Date(x.w).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + '</span><i style="--p:' + pr + '%"></i></a></li>';
    }).join('') + '</ul>';
  }
  function tampil() {
    if (!box) return;
    var h1 = d.querySelector('.pg-head h1'); if (h1) h1.textContent = user ? 'Akun Saya' : 'Login';
    if (user) {
      box.innerHTML = '<div class="ak-pro">' + (user.foto ? '<img src="' + esc(user.foto) + '" alt="" width="64" height="64" referrerpolicy="no-referrer">' : '') +
        '<div><b>' + esc(user.nama) + '</b><span>' + esc(user.email) + '</span></div></div>' +
        '<p class="ak-info">Riwayat baca dan penanda halaman tersimpan di akun ini dan ikut tersinkron di HP, laptop, maupun aplikasi.</p>' +
        riwayatHTML() +
        '<div class="ak-aksi"><a class="hb hb-1" href="/p/daftar-kitab">Mulai Baca</a><button type="button" class="hb ak-keluar">Keluar</button></div>' +
        '<p class="ak-hapus"><button type="button">Hapus akun &amp; data riwayat</button></p>';
      box.querySelector('.ak-keluar').onclick = function () {
        kirim().then(function () { return api('/api/keluar', {}); }).catch(function () {}).then(function () { keluarLokal(); tampil(); });
      };
      box.querySelector('.ak-hapus button').onclick = function () {
        if (!confirm('Hapus akun dan semua riwayat baca yang tersimpan di server? Riwayat di perangkat ini tetap ada.')) return;
        api('/api/hapus-akun', {}).catch(function () {}).then(function () { keluarLokal(); tampil(); });
      };
      return;
    }
    box.innerHTML = '<p class="ak-info">Masuk dengan akun Google agar riwayat baca dan penanda halaman Anda tersimpan dan dapat dilanjutkan di perangkat mana pun.</p>' +
      '<div class="ak-g" id="akG"><span class="ak-muat">Memuat tombol Google…</span></div><p class="ak-err" hidden></p>' +
      '<p class="ak-kecil">Kami hanya menyimpan nama, email, foto profil, dan riwayat baca Anda. Semua kitab tetap dapat dibaca tanpa login.</p>' +
      '<p class="ak-kecil" style="margin-top:18px">Tanpa login, riwayat baca, penanda, dan favorit tetap tersimpan di perangkat ini saja.</p>' + riwayatHTML();
    fetch('/api/konfig').then(function (r) { return r.json(); }).then(function (k) {
      if (!k.clientId) { box.querySelector('#akG').innerHTML = '<span class="ak-muat">Login Google sedang disiapkan.</span>'; return; }
      var s = d.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        google.accounts.id.initialize({ client_id: k.clientId, callback: masuk, ux_mode: 'popup', use_fedcm_for_button: true });
        var g = box.querySelector('#akG'); g.innerHTML = '';
        google.accounts.id.renderButton(g, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.min(320, g.offsetWidth || 320) });
      };
      d.head.appendChild(s);
    }).catch(function () { box.querySelector('#akG').innerHTML = '<span class="ak-muat">Gagal memuat. Periksa koneksi internet.</span>'; });
  }
  function balik() {
    try {
      var q = new URLSearchParams(location.search).get('kembali');
      if (q && q.charAt(0) === '/' && q.charAt(1) !== '/') return q;
    } catch (e) {}
    try { var r = new URL(d.referrer); if (r.origin === location.origin && !/^\/p\/login/.test(r.pathname)) return r.pathname + r.search + r.hash; } catch (e) {}
    return '/';
  }
  function masuk(res) {
    var e = box.querySelector('.ak-err');
    api('/api/masuk', { credential: res.credential }).then(function (u) {
      user = u; tulis(USER, u); kepala();
      return tarik();
    }).then(function () { location.replace(balik()); }).catch(function (j) { if (e) { e.hidden = false; e.textContent = (j && j.galat) || 'Gagal masuk. Coba lagi.'; } });
  }
  tampil();
})();
