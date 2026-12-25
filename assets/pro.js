/* Pustaka Digital – status akses (Pro & per kitab), pratinjau flipbook terjemah, checkout DOKU, hitungan baca */
(function () {
  var d = document, LS;
  try { LS = window.localStorage; LS.getItem('x'); } catch (e) { LS = null; }
  function baca(k) { try { return JSON.parse(LS.getItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }

  /* Di aplikasi Play Store (TWA) tidak menampilkan harga/cara bayar di luar Google Play. */
  try {
    if (/^android-app:\/\/com\.pustakadigital\.twa/.test(d.referrer)) sessionStorage.setItem('pd-twa', '1');
  } catch (e) {}
  var TWA = false;
  try { TWA = sessionStorage.getItem('pd-twa') === '1'; } catch (e) {}
  window.PD_TWA = TWA;

  function statusLokal() {
    var u = baca('pd-user'), q = baca('pd-pro');
    var cocok = !!(u && q && q.e === u.email);
    return {
      masuk: !!u,
      email: u && u.email,
      pro: !!(cocok && q.p),
      admin: !!(cocok && q.a),
      kitab: cocok && Array.isArray(q.k) ? q.k : [],
      t: q && q.t
    };
  }
  window.PD_PRO = statusLokal;

  function punyaAkses(s, slug) {
    if (!s) s = statusLokal();
    if (s.pro) return true;
    return !!(slug && Array.isArray(s.kitab) && s.kitab.indexOf(slug) >= 0);
  }
  window.PD_PUNYA = punyaAkses;

  /* SAKLAR PRO: false = sementara gratis semua sampai QRIS aktif (ubah ke true untuk mengaktifkan kembali). */
  var PRO_AKTIF = false;
  window.PD_PRO_AKTIF = PRO_AKTIF;

  var buku = d.querySelector('#book[data-dir]');
  var jalurBaca = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
  var slugKitab = buku ? jalurBaca.split('/').pop().replace(/-(arab|terjemah)$/, '') : '';
  var judulKitab = (d.title || '').replace(/\s*[–—-]\s*(Flipbook|Terjemah|Pustaka Digital).*$/i, '').replace(/\s*\|.*$/, '').trim();
  var isTerjemah = !!(buku && /\/id\d*\/$/.test(buku.getAttribute('data-dir')));
  var kunciAktif = PRO_AKTIF && isTerjemah && !punyaAkses(statusLokal(), slugKitab);

  /* Helper navigasi aman (keluar dari cangkang iframe musik jika ada). */
  function bukaHalaman(u) {
    try { (window.top || window).location.href = u; } catch (e) { location.href = u; }
  }

  /* Helper mulai pembayaran DOKU Checkout (bisa dipanggil dari modal flipbook maupun /p/pro). */
  function mulaiBayar(opsi) {
    var s = statusLokal();
    var jenis = opsi.jenis === 'kitab' ? 'kitab' : 'pro';
    var kitab = jenis === 'kitab' ? (opsi.kitab || slugKitab || '') : '';
    var judul = opsi.judul || judulKitab || '';
    var kembali = opsi.kembali || jalurBaca || '/p/daftar-kitab';
    var metode = opsi.metode || '';
    if (!s.masuk) {
      var tujuan = '/p/pro?beli=' + encodeURIComponent(jenis)
        + '&metode=' + encodeURIComponent(metode)
        + (kitab ? '&kitab=' + encodeURIComponent(kitab) : '')
        + (judul ? '&judul=' + encodeURIComponent(judul) : '')
        + '&kembali=' + encodeURIComponent(kembali);
      bukaHalaman('/p/login?kembali=' + encodeURIComponent(tujuan));
      return Promise.resolve({ redirect: true });
    }
    return fetch('/api/bayar/buat', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jenis: jenis, kitab: kitab, judul: judul, kembali: kembali, metode: metode })
    }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw j; return j; });
    }).then(function (j) {
      if (j.sudahAktif) {
        return segarkan(true).then(function () {
          if (buku) location.reload();
          return j;
        });
      }
      if (j.url) bukaHalaman(j.url);
      return j;
    });
  }
  window.PD_BAYAR = mulaiBayar;

  /* Perbarui status dari server (sekali per 10 menit; selalu di pembaca terkunci & halaman Pro/Admin). */
  function segarkan(paksa) {
    var s = statusLokal();
    if (!s.masuk) { try { LS && LS.removeItem('pd-pro'); } catch (e) {} return Promise.resolve(s); }
    if (!paksa && s.t && Date.now() - s.t < 6e5) return Promise.resolve(s);
    return fetch('/api/saya', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.email) {
        try {
          LS.setItem('pd-pro', JSON.stringify({
            e: j.email,
            p: j.pro ? 1 : 0,
            a: j.admin ? 1 : 0,
            k: Array.isArray(j.kitab) ? j.kitab : [],
            t: Date.now()
          }));
        } catch (e) {}
      }
      return statusLokal();
    }).catch(function () { return statusLokal(); });
  }
  window.PD_SEGARKAN = segarkan;
  var paksa = kunciAktif || /^\/p\/(pro|admin)/.test(location.pathname);
  segarkan(paksa).then(function (s) {
    if (kunciAktif && punyaAkses(s, slugKitab)) location.reload();
    d.dispatchEvent(new CustomEvent('pd-pro', { detail: s }));
  });

  /* Server menolak halaman (sesi berakhir / akses dicabut) padahal status di perangkat masih "punya akses": samakan dengan server. */
  var sudahGagal = false;
  window.PD_GAGAL = function () {
    if (sudahGagal || !PRO_AKTIF || !isTerjemah || kunciAktif || !navigator.onLine) return;
    sudahGagal = true;
    fetch('/api/saya', { credentials: 'same-origin' }).then(function (r) {
      if (r.status === 401) { LS && LS.removeItem('pd-pro'); location.reload(); return; }
      if (r.ok) return segarkan(true).then(function (s) { if (!punyaAkses(s, slugKitab)) location.reload(); });
    }).catch(function () {});
  };

  /* ===== Pratinjau & ajakan sopan flipbook terjemah ===== */
  if (kunciAktif) {
    var N = +buku.getAttribute('data-n');
    var GRATIS = Math.max(12, Math.min(30, Math.round(N * 0.15)));
    window.PD_KUNCI = { gratis: GRATIS, n: N };
    var hargaInfo = { pro: 100000, kitab: 10000 };
    fetch('/api/harga?k=' + encodeURIComponent(slugKitab)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j) { if (j.pro) hargaInfo.pro = j.pro; if (j.kitab) hargaInfo.kitab = j.kitab; }
    }).catch(function () {});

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
      var pilihanHTML = TWA
        ? '<div class="pt-aksi">' + (s.masuk ? '' : '<a class="pt-utama" href="/p/login">Masuk dengan Google</a>') + '</div>'
        : '<div class="pt-pilihan">'
          + '<button type="button" class="pt-opsi" data-beli="kitab"><span><b>Buka Kitab Ini Saja</b><small>Sekali bayar · selamanya untuk kitab ini</small></span><strong>' + rp(hargaInfo.kitab) + '</strong></button>'
          + '<button type="button" class="pt-opsi pt-opsi-pro" data-beli="pro"><span><b>Buka Semua Kitab (Pro)</b><small>58+ kitab terjemah + terbitan mendatang</small></span><strong>' + rp(hargaInfo.pro) + '</strong></button>'
          + '</div>'
          + '<p class="pt-err" id="ptErr" hidden></p>'
          + (s.masuk ? '<p class="pt-akun">Masuk sebagai ' + esc(s.email) + '</p>' : '<p class="pt-akun">Sudah pernah membeli? <a href="/p/login?kembali=' + encodeURIComponent(jalurBaca) + '">Masuk dengan Google</a></p>');

      ov.innerHTML = '<div class="pt-kotak">'
        + '<span class="pt-ikon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22V5.5Z"/></svg></span>'
        + '<small>PRATINJAU TERJEMAH</small><h2>Lanjutkan Membaca Terjemahnya</h2>'
        + '<p>Anda telah membaca ' + GRATIS + ' halaman awal sebagai pratinjau gratis. Untuk melanjutkan hingga selesai, silakan pilih akses yang paling nyaman:</p>'
        + pilihanHTML
        + '<button type="button" class="pt-balik">Kembali ke halaman ' + GRATIS + '</button>'
        + '<p class="pt-cat">Edisi Arab berharakat kitab ini tetap gratis sepenuhnya. Akses terbuka otomatis setelah pembayaran.</p></div>';

      ov.querySelector('.pt-balik').onclick = function () { tutup(1); if (window.__fbKe) window.__fbKe(GRATIS); };
      var btns = ov.querySelectorAll('button[data-beli]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].onclick = function () {
          var btn = this, jenis = btn.getAttribute('data-beli'), err = ov.querySelector('#ptErr');
          if (err) err.hidden = true;
          btn.disabled = true;
          var teksAsli = btn.innerHTML;
          btn.querySelector('strong').textContent = 'Memproses…';
          mulaiBayar({ jenis: jenis, kitab: slugKitab, judul: judulKitab, kembali: jalurBaca }).catch(function (e) {
            btn.disabled = false;
            btn.innerHTML = teksAsli;
            if (err) { err.hidden = false; err.textContent = (e && e.galat) || 'Maaf, pembayaran belum bisa dibuka. Silakan coba lagi sebentar.'; }
          });
        };
      }
      requestAnimationFrame(function () { ov.classList.add('buka'); });
    }
    function tutup(manual) { tampil = false; if (manual) ditutup = Date.now(); if (ov) ov.classList.remove('buka'); }
    d.addEventListener('keydown', function (e) { if (tampil && e.key === 'Escape') tutup(1); });
  }

  /* ===== Hitungan baca: dicatat sekali per sesi per kitab saat pembaca dibuka ===== */
  if (buku) {
    var k = slugKitab;
    var sk = 'pd-dibaca:' + k, sudah = false;
    try { sudah = sessionStorage.getItem(sk); sessionStorage.setItem(sk, '1'); } catch (e) {}
    if (!sudah && /^[a-z0-9][a-z0-9\-]{1,80}$/.test(k)) {
      fetch('/api/dibaca', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: k }) }).catch(function () {});
    }
  }
})();
