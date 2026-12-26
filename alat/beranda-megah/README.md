# Beranda megah (sumber)

- Sumber: `src/utama.js` (babak, three.js), `src/rak.js` (rak koleksi), `src/gaya.css`. Hasil jadi: `/assets/megah/`.
- Bangun: `npm install && npx vite build` di folder ini, lalu naikkan `?v=` `megah.js`/`megah.css` di `index.html`.
- Gambar: `/assets/megah/gambar` (2560 px), `hp/` (1712 px), `rak/`. Bila diganti: bingkai harus sama, naikkan `V` di `utama.js` dan `?v=` di `gaya.css` serta preload di `index.html`.
- Kitab baru: cukup `feed.js`; rak mengikutinya sendiri. Tautan statis di `#rak` (index.html) untuk mesin pencari dan tanpa JavaScript.
- Periksa satu saat: `/?p=0.5` (0–1). Tampilan rak sudah disetujui Teungku (26 Des 2026), jangan diubah.
- Kembali ke beranda lama: `git revert` commit pemasangan. Salinannya juga ada di `/p/beranda-lama` (noindex).
