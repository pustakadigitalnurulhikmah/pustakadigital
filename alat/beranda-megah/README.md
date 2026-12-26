# Beranda megah (sumber)

- Sumber: `src/utama.js` (babak, three.js), `src/rak.js` (rak koleksi), `src/gaya.css`. Hasil jadi: `/assets/megah/`.
- Bahan gambar: `bahan.py` membuat `pustaka`, pintu (isi pintu = gambar pustaka), dan semua potongan `rak/` dari dua gambar kiriman Teungku.
- Bangun: `npm install && npx vite build` di folder ini, lalu naikkan `?v=` `megah.js`/`megah.css` di `index.html`.
- Gambar: `/assets/megah/gambar` (2560 px), `hp/` (1712 px), `rak/`. Bila diganti: bingkai harus sama, naikkan versinya di `V` (`utama.js`) dan `?v=` di `gaya.css` serta preload di `index.html`.
- Kitab baru: cukup `feed.js`; rak mengikutinya sendiri. Tautan statis di `#rak` (index.html) untuk mesin pencari dan tanpa JavaScript.
- Periksa satu saat: `/?p=0.5` (0–1). Rak kini mengikuti foto rak kenari berbingkai kuningan kiriman Teungku (26 Des 2026).
- Kembali ke beranda lama: `git revert` commit pemasangan. Salinannya juga ada di `/p/beranda-lama` (noindex).
