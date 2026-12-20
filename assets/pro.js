/* Pustaka Digital – status Pro, kunci flipbook terjemah, hitungan baca */
(function () {
  var d = document, LS;
  try { LS = window.localStorage; LS.getItem('x'); } catch (e) { LS = null; }
  function baca(k) { try { return JSON.parse(LS.getItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Di aplikasi Play Store (TWA) tidak menampilkan harga/cara bayar di luar Google Play. */
  try {
    if (/^android-app:\/\/com\.pustakadigital\.twa/.test(d.referrer)) sessionStorage.setItem('pd-twa', '1');
  } catch (e) {}
  var TWA = false;
  try { TWA = sessionStorage.getItem('pd-twa') === '1'; } catch (e) {}
  window.PD_TWA = TWA;

  function statusLokal() {
    var u = baca('pd-user'), q = baca('pd-pro');
    return { masuk: !!u, email: u && u.email, pro: !!(u && q && q.p && q.e === u.email), admin: !!(u && q && q.a && q.e === u.email), t: q && q.t };
  }
  window.PD_PRO = statusLokal;

  /* SAKLAR PRO: false = semua terjemah gratis (sebelum peluncuran gateway). Ubah ke true untuk mengaktifkan. */
  var PRO_AKTIF = false;
  window.PD_PRO_AKTIF = PRO_AKTIF;
  var buku = d.querySelector('#book[data-dir]');
  var kunciAktif = PRO_AKTIF && buku && /\/id\d*\/$/.test(buku.getAttribute('data-dir')) && !statusLokal().pro;

  /* Perbarui status dari server (sekali per 10 menit; selalu di pembaca terkunci & halaman Pro/Admin). */
  function segarkan(paksa) {
    var s = statusLokal();
    if (!s.masuk) { try { LS && LS.removeItem('pd-pro'); } catch (e) {} return Promise.resolve(s); }
    if (!paksa && s.t && Date.now() - s.t < 6e5) return Promise.resolve(s);
    return fetch('/api/saya', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.email) { try { LS.setItem('pd-pro', JSON.stringify({ e: j.email, p: j.pro ? 1 : 0, a: j.admin ? 1 : 0, t: Date.now() })); } catch (e) {} }
      return statusLokal();
    }).catch(function () { return statusLokal(); });
  }
  window.PD_SEGARKAN = segarkan;
  var paksa = kunciAktif || /^\/p\/(pro|admin)/.test(location.pathname);
  segarkan(paksa).then(function (s) {
    if (kunciAktif && s.pro) location.reload();
    d.dispatchEvent(new CustomEvent('pd-pro', { detail: s }));
  });

  /* ===== Kunci flipbook terjemah ===== */
  if (kunciAktif) {
    var N = +buku.getAttribute('data-n');
    var GRATIS = Math.max(12, Math.min(30, Math.round(N * 0.15)));
    window.PD_KUNCI = { gratis: GRATIS, n: N };
    var tampil = false, ditutup = 0;
    window.PD_CEK_HAL = function (hal) {
      if (hal <= GRATIS || hal >= N) { if (tampil) tutup(); return; }
      if (tampil || Date.now() - ditutup < 1500) return;
      buka();
    };
    var ov = null;
    function buka() {
      tampil = true;
      var s = statusLokal();
      if (!ov) {
        ov = d.createElement('div');
        ov.className = 'pro-tirai';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        d.body.appendChild(ov);
        ov.addEventListener('click', function (e) { if (e.target === ov) tutup(1); });
      }
      var harga = TWA ? '' : '<p class="pt-harga"><b>Rp99.000</b><span>sekali bayar · berlaku selamanya</span></p>';
      var aksi = TWA
        ? (s.masuk ? '' : '<a class="pt-utama" href="/p/login">Masuk dengan Google</a>')
        : '<a class="pt-utama" href="/p/pro">Aktifkan Pro</a>' + (s.masuk ? '' : '<a class="pt-dua" href="/p/login">Sudah Pro? Masuk</a>');
      ov.innerHTML = '<div class="pt-kotak">'
        + '<span class="pt-ikon"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/></svg></span>'
        + '<small>PUSTAKA PRO</small><h2>Lanjutkan Membaca Terjemahnya</h2>'
        + '<p>' + GRATIS + ' halaman pertama sudah dapat dibaca gratis. Halaman selanjutnya khusus akun Pro'
        + (TWA ? '.' : ', yang membuka seluruh flipbook terjemah di semua kitab.') + '</p>'
        + (s.masuk && !s.pro ? '<p class="pt-akun">Masuk sebagai ' + esc(s.email) + '</p>' : '')
        + harga + '<div class="pt-aksi">' + aksi + '</div>'
        + '<button type="button" class="pt-balik">Kembali ke halaman ' + GRATIS + '</button>'
        + '<p class="pt-cat">Edisi Arab setiap kitab tetap gratis sepenuhnya.</p></div>';
      ov.querySelector('.pt-balik').onclick = function () { tutup(1); if (window.__fbKe) window.__fbKe(GRATIS); };
      requestAnimationFrame(function () { ov.classList.add('buka'); });
    }
    function tutup(manual) { tampil = false; if (manual) ditutup = Date.now(); if (ov) ov.classList.remove('buka'); }
    d.addEventListener('keydown', function (e) { if (tampil && e.key === 'Escape') tutup(1); });
  }

  /* ===== Hitungan baca: dicatat sekali per sesi per kitab saat pembaca dibuka ===== */
  if (buku) {
    var k = location.pathname.replace(/\.html$/, '').replace(/\/$/, '').split('/').pop().replace(/-(arab|terjemah)$/, '');
    var sk = 'pd-dibaca:' + k, sudah = false;
    try { sudah = sessionStorage.getItem(sk); sessionStorage.setItem(sk, '1'); } catch (e) {}
    if (!sudah && /^[a-z0-9][a-z0-9\-]{1,80}$/.test(k)) {
      fetch('/api/dibaca', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: k }) }).catch(function () {});
    }
  }
})();
