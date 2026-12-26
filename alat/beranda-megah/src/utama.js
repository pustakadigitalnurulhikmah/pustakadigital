import * as T from 'three';
import './gaya.css';
import './rak.js';

const $ = (s) => document.querySelector(s), akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mulus = (a, b, x) => { x = jepit((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

/* Semua ukuran gambar dalam piksel papan cerita 767 x 430. Ganti berkas di /assets/megah/gambar
   (naikkan versinya di V dan ?v= di gaya.css)
   dengan versi besar yang bingkainya sama; angka di sini tidak perlu diubah. */
const W = 767, H = 430, F = 500;
const LUKISAN = { x: 384, y: 231, w: 153, h: 96 };      // bidang lukisan di dalam bingkai aula

const V = { pintu: 2, pustaka: 2 };   // yang tidak tercantum = 1
let gl;
try { if (navigator.connection?.saveData) throw 0; gl = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); }
catch { akar.classList.add('m-tanpa3d', 'm-siap'); }
if (gl) mulai().catch((e) => { console.error(e); akar.classList.add('m-tanpa3d', 'm-siap'); });

/* Gambar satu titik hilang diproyeksikan ke lorong berbentuk kotak, sehingga kamera
   sungguh bisa maju: dinding dekat lewat lebih cepat daripada dinding jauh. */
function ruang(tex, { cx, cy, kiri, kanan, atas, bawah }) {
  const g = new T.PlaneGeometry(1, 1, 220, 124), p = g.attributes.position, uv = g.attributes.uv, Z = 1000;
  for (let i = 0; i < p.count; i++) {
    const dx = uv.getX(i) * W - cx, dy = cy - (1 - uv.getY(i)) * H;
    const s = Math.max(1, dx < 0 ? -dx / (cx - kiri) : dx / (kanan - cx), dy > 0 ? dy / (cy - atas) : -dy / (bawah - cy));
    const z = Z / s;
    p.setXYZ(i, dx * z / F, dy * z / F, -z);
  }
  g.computeBoundingSphere();
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
  m.frustumCulled = false;
  return Object.assign(new T.Scene().add(m), { cx, cy, Z });
}

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS = `
precision highp float; varying vec2 vUv;
uniform sampler2D A,B; uniform vec4 cA,cB; uniform float campur,waktu,alfa,buka,gaya,rasio; uniform vec4 efA,efB;
float h(vec2 p){p=floor(p+.5);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
// ef: x air, y langit, z api, w lampu
vec3 ambil(sampler2D t,vec4 c,vec4 ef){
  vec2 u=c.xy+(vUv-.5)*c.zw; vec3 a=texture2D(t,u).rgb;
  float air=ef.x*smoothstep(.0,.09,(a.g+a.b)*.5-a.r)*smoothstep(.66,.56,u.y);
  float langit=ef.y*smoothstep(.70,.86,u.y);
  vec2 d=air*vec2(n(vec2(u.x*70.,u.y*240.-waktu*2.2))-.5,n(vec2(u.x*50.+waktu,u.y*200.))-.5)*vec2(.006,.004);
  d+=langit*(vec2(fb(u*4.+waktu*.05),fb(u*4.+9.-waktu*.04))-.5)*.022;
  a=texture2D(t,u+d).rgb;
  a+=air*pow(n(vec2(u.x*150.+waktu*.7,u.y*420.-waktu*1.5)),7.)*.55;
  a+=ef.z*a*smoothstep(.28,.55,a.r-a.b)*smoothstep(.5,.8,a.r)*(n(u*30.+vec2(0,-waktu*3.))-.3)*1.3;
  float l=length((u-vec2(.523,.212))*vec2(1.78,1.));
  a*=1.+ef.w*exp(-l*l*22.)*(.25+.3*n(vec2(waktu*5.,1.)));
  return a;}
void main(){
  vec3 a=ambil(A,cA,efA),b=ambil(B,cB,efB);
  vec2 q=(vUv-.5)*vec2(rasio,1.);
  float r=fb(q*3.2+2.)*.75+length(q)*.32, m=campur*1.35-.14;
  float k=mix(campur,smoothstep(r-.05,r+.05,m),gaya);
  vec3 w=mix(a,b,k);
  w+=gaya*vec3(1.,.42,.1)*exp(-pow((r-m)*48.,2.))*.6*step(.002,campur)*step(campur,.998);
  float s=abs(q.x)/max(buka*1.3,.0001);
  float celah=buka>=1.?1.:smoothstep(1.,.55,s);
  w*=celah; w+=(1.-smoothstep(0.,.1,abs(abs(q.x)-buka*1.1)))*vec3(1.,.72,.35)*.5*smoothstep(.35,.0,buka)*smoothstep(0.,.02,buka)*smoothstep(.5,.1,abs(q.y));
  gl_FragColor=vec4(w,alfa);
  #include <colorspace_fragment>
}`;

async function mulai() {
  gl.autoClear = false;
  gl.setClearColor(0x0f0b08);
  let masuk = 0, diam = false;
  const kecil = Math.min(innerWidth, innerHeight) < 700 && matchMedia('(pointer:coarse)').matches ? 'hp/' : '';
  const nama = ['aula', 'baghdad', 'baghdad-1258', 'penyalin', 'pintu', 'pustaka'];
  const alamat = (k) => `/assets/megah/gambar/${kecil}${k}.webp?v=${V[k] || 1}`, pemuat = new T.TextureLoader();
  // tirai dibuka begitu dua gambar pertama siap; empat sisanya menyusul selagi pengunjung menggulir
  const [aula, jaya] = await Promise.all(nama.slice(0, 2).map(async (k) => {
    const t = await pemuat.loadAsync(alamat(k));
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    $('#tirai i').style.setProperty('--m', `${++masuk / 2 * 100}%`);
    return t;
  }));
  const [runtuh, salin, pintu, pustaka] = nama.slice(2).map((k) => {
    const t = pemuat.load(alamat(k), (x) => { gl.initTexture(x); diam = false; });
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return t;
  });

  const sAula = ruang(aula, { cx: 384, cy: 262, kiri: 276, kanan: 492, atas: 60, bawah: 322 });
  const sPustaka = ruang(pustaka, { cx: 383, cy: 290, kiri: 232, kanan: 534, atas: 128, bawah: 340 });

  // lukisan asli dipasang tepat di bingkai emas
  const skala = sAula.Z / F, lw = LUKISAN.w * skala, lh = LUKISAN.h * skala;
  const lx = (LUKISAN.x - sAula.cx) * skala, ly = (sAula.cy - LUKISAN.y) * skala, lz = -sAula.Z + 4;
  const potong = (LUKISAN.w / LUKISAN.h) / (W / H);
  const gLuk = new T.PlaneGeometry(lw, lh);
  for (let i = 0; i < 4; i++) gLuk.attributes.uv.setX(i, .5 + (gLuk.attributes.uv.getX(i) - .5) * potong);
  const luk = new T.Mesh(gLuk, new T.MeshBasicMaterial({ map: jaya }));
  luk.position.set(lx, ly, lz); sAula.add(luk);

  // debu cahaya
  const debu = (n, warna) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * 420; a[i * 3 + 1] = Math.random() * 420 - 90; a[i * 3 + 2] = -80 - Math.random() * 850; }
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(a, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, '#fff'); r.addColorStop(1, '#fff0'); x.fillStyle = r; x.fillRect(0, 0, 32, 32);
    const p = new T.Points(g, new T.PointsMaterial({ size: 3.2, map: new T.CanvasTexture(c), color: warna, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }));
    p.frustumCulled = false; return p;
  };
  const d1 = debu(260, 0xffd9a0), d2 = debu(420, 0xffe2b0); sAula.add(d1); sPustaka.add(d2);

  // layar adegan
  const u = { A: { value: jaya }, B: { value: runtuh }, cA: { value: new T.Vector4() }, cB: { value: new T.Vector4() }, efA: { value: new T.Vector4() }, efB: { value: new T.Vector4() },
    campur: { value: 0 }, waktu: { value: 0 }, alfa: { value: 1 }, buka: { value: 1 }, gaya: { value: 1 }, rasio: { value: 1 } };
  const sLayar = new T.Scene().add(Object.assign(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false })), { frustumCulled: false }));

  // lembaran kitab yang beterbangan
  const NL = innerWidth < 700 ? 60 : 120, sLembar = new T.Scene(), kLembar = new T.PerspectiveCamera(50, 1, .1, 100);
  const gl1 = new T.PlaneGeometry(.34, .46, 6, 1);
  for (let i = 0; i < gl1.attributes.position.count; i++) gl1.attributes.position.setZ(i, Math.sin(gl1.attributes.position.getX(i) * 8) * .05);
  gl1.computeVertexNormals();
  const ck = document.createElement('canvas'); ck.width = 96; ck.height = 128; { const x = ck.getContext('2d'); x.fillStyle = '#f3e6c4'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#8f7550'; for (let y = 18; y < 112; y += 7) x.fillRect(16, y, 64 - (y * 5 % 13), 1.3); }
  const tk = new T.CanvasTexture(ck); tk.colorSpace = T.SRGBColorSpace;
  const mLembar = new T.MeshLambertMaterial({ map: tk, side: T.DoubleSide, transparent: true });
  const lembar = new T.InstancedMesh(gl1, mLembar, NL); lembar.frustumCulled = false;
  const li = new T.DirectionalLight(0xffcf9c, 3); li.position.set(2, 3, 2); sLembar.add(lembar, li, new T.AmbientLight(0xc9c4ba, 1.7));
  const biji = Array.from({ length: NL }, () => [Math.random(), Math.random(), Math.random(), Math.random()]), o = new T.Object3D();

  const kam = new T.PerspectiveCamera(); kam.matrixAutoUpdate = true;
  let lebar = 1, tinggi = 1, A = 1;
  /* jendela kamera: pusat (x,y) dan setengah ukuran dalam piksel gambar, relatif ke titik hilang */
  const bidik = (x, y, hw, hh) => { const k = 1 / F; kam.projectionMatrix.makePerspective((x - hw) * k, (x + hw) * k, (y + hh) * k, (y - hh) * k, 1, 4000); kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); };
  const cukup = (w, h) => (A > w / h ? [w / 2, w / A / 2] : [h * A / 2, h / 2]);
  const potongan = (v, x, y, z) => { const [a, b] = cukup(W, H), sx = a * 2 / W / z, sy = b * 2 / H / z; v.set(jepit(x, sx / 2, 1 - sx / 2), jepit(y, sy / 2, 1 - sy / 2), sx, sy); return v; };

  const ukur = () => { lebar = innerWidth; tinggi = innerHeight; A = lebar / tinggi; gl.setPixelRatio(Math.min(devicePixelRatio, lebar < 700 ? 1.6 : 1.75)); gl.setSize(lebar, tinggi, false); kLembar.aspect = A; kLembar.updateProjectionMatrix(); u.rasio.value = A; };
  addEventListener('resize', () => { ukur(); diam = false; }); ukur();

  const jalan = $('#jalan'), babak = [...document.querySelectorAll('.babak')].map((e) => [e, ...e.dataset.r.split(',').map(Number)]);
  const tombol = [...document.querySelectorAll('#rel button')];
  const panjang = () => jalan.offsetHeight - innerHeight;
  tombol.forEach((b) => b.onclick = () => scrollTo({ top: +b.dataset.ke * panjang(), behavior: tenang ? 'auto' : 'smooth' }));

  let t = -1, tx = 0, ty = 0, mx = 0, my = 0, lama = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !tenang) { tx = e.clientX / lebar - .5; ty = e.clientY / tinggi - .5; } });

  function gambar(p, s) {
    const V = u; V.waktu.value = tenang ? 0 : s; V.buka.value = 1; V.gaya.value = 1;
    gl.clear();
    // 1. aula: terbang ke lukisan
    if (p < .2) {
      const k = mulus(.02, .185, p), [hw, hh] = cukup(W, H);
      const dekat = Math.min(lw / 2 * F / hw, lh / 2 * F / hh);
      const e = 1 - Math.pow(1 - k, 1.25), g = 1 - k;
      kam.position.set(lerp(0, lx, e) + mx * 26 * g, lerp(0, ly, e) - my * 12 * g, lerp(0, lz + dekat, e)); kam.updateMatrixWorld();
      bidik(lerp(W / 2 - sAula.cx, 0, e), lerp(sAula.cy - H / 2, 0, e), hw, hh);
      d1.position.y = Math.sin(s * .2) * 8; d1.position.x = Math.sin(s * .13) * 10;
      gl.render(sAula, kam);
    }
    // 2. adegan di dalam lukisan
    if (p >= .185 && p < .93) {
      const [hw, hh] = cukup(W, H), dekat = Math.min(lw / 2 * F / hw, lh / 2 * F / hh);
      const zAwal = W / (potong * W) ; // bingkai lukisan sedikit lebih sempit dari gambarnya
      const cocok = (hw * 2 / W) / ((hw / F * dekat) / (lw / 2) * potong) || zAwal;
      const gerak = (v, a, b, x0, y0, z0, x1, y1, z1) => { const k = jepit((p - a) / (b - a)); return potongan(v, lerp(x0, x1, k) + mx * .012, lerp(y0, y1, k) - my * .012, lerp(z0, z1, k)); };
      const zj = lerp(cocok, 1.5, jepit((p - .185) / .235));
      V.alfa.value = mulus(.185, .195, p);
      if (p < .6) {
        V.A.value = jaya; V.B.value = runtuh; V.campur.value = mulus(.39, .46, p);
        const k = mulus(.185, .43, p), z = p < .42 ? zj : lerp(1.5, 1.18, mulus(.42, .6, p));
        potongan(V.cA.value, lerp(.5, .56, k) + mx * .012 * k, lerp(.5, .53, k) - my * .012 * k, z); V.cB.value.copy(V.cA.value);
        V.efA.value.set(1, 1, 0, 0); V.efB.value.set(1, 1, 1, 0);
        if (p > .56) { V.A.value = runtuh; V.B.value = salin; V.efA.value.set(1, 1, 1, 0); V.efB.value.set(0, .5, 0, 1); V.campur.value = mulus(.56, .63, p); gerak(V.cB.value, .56, .78, A < 1 ? .47 : .5, .5, 1.02, A < 1 ? .47 : .53, .3, 1.7); }
      } else if (p < .745) {
        V.A.value = runtuh; V.B.value = salin; V.campur.value = mulus(.56, .63, p); V.efA.value.set(1, 1, 1, 0); V.efB.value.set(0, .5, 0, 1);
        potongan(V.cA.value, .56, .53, 1.18); gerak(V.cB.value, .56, .78, A < 1 ? .47 : .5, .5, 1.02, A < 1 ? .47 : .53, .3, 1.7);
      } else {
        // 3. gelap, lalu pintu terbuka
        V.A.value = salin; V.B.value = pintu; V.gaya.value = 0; V.efA.value.set(0, .5, 0, 1); V.efB.value.set(0, 0, 0, 0);
        gerak(V.cA.value, .56, .78, A < 1 ? .47 : .5, .5, 1.02, A < 1 ? .47 : .53, .3, 1.7);
        const gelap = mulus(.745, .765, p); V.campur.value = p < .77 ? 0 : 1; V.buka.value = p < .77 ? 1 : jepit(mulus(.77, .86, p), .0001, 1);
        potongan(V.cB.value, .5, lerp(.5, .42, mulus(.83, .91, p)), lerp(1, 2, mulus(.8, .92, p)));
        V.alfa.value = p < .77 ? 1 - gelap : 1 - mulus(.895, .925, p);
      }
    }
    // 4. di dalam pustaka
    if (p >= .89) {
      // isi pintu pada gambar pintu = gambar pustaka diperkecil 1,09 kali; samakan dulu, baru melebar
      const s5 = potongan(new T.Vector4(), .5, lerp(.5, .42, mulus(.83, .91, p)), lerp(1, 2, mulus(.8, .92, p)));
      const lepas = mulus(.925, 1, p), z = lerp(H / (s5.w * H * 1.09) * (cukup(W, H)[1] * 2 / H), 1, lepas);
      const y6 = 1 - (1.09 * (1 - s5.y) * H - 8) / H;
      const c = potongan(new T.Vector4(), .5, lerp(y6, .5, lepas), z), maju = lepas * 36;
      kam.position.set(mx * 22, -my * 12, -maju); kam.updateMatrixWorld();
      bidik(c.x * W - sPustaka.cx, sPustaka.cy - (1 - c.y) * H, c.z * W / 2, c.w * H / 2);
      d2.position.set(Math.sin(s * .11) * 12, Math.sin(s * .17) * 10, 0);
      gl.render(sPustaka, kam);
    }
    if (p >= .185 && p < .93) gl.render(sLayar, kam);
    const ada = mulus(.42, .47, p) * (1 - mulus(.6, .68, p));
    if (ada > 0) {
      mLembar.opacity = ada; const w = tenang ? 0 : s;
      const ly2 = Math.tan(25 * Math.PI / 180);
      biji.forEach(([a, b, c, d], i) => {
        const z = -4.6 - c * 12, ty2 = -z * ly2, tx2 = ty2 * A;
        const fx = (a + w * (.02 + d * .035) + p * 1.6) % 1, fy = (b + w * (.012 + a * .02) + p * .7) % 1;
        o.position.set((fx * 2.4 - 1.2) * tx2, (fy * 2.4 - 1.2) * ty2 + Math.sin(w * .8 + i) * .2, z);
        o.rotation.set(w * (.4 + a) + b * 9, w * (.3 + b) + c * 9, d * 6 + w * .3); o.updateMatrix(); lembar.setMatrixAt(i, o.matrix);
      });
      lembar.instanceMatrix.needsUpdate = true; gl.render(sLembar, kLembar);
    }
  }

  function teks(p) {
    const rak = scrollY > panjang() + innerHeight * .35;
    for (const [e, a, b] of babak) {
      const x = rak ? 0 : Math.min(mulus(a, a + .02, p), 1 - mulus(b - .02, b, p));
      e.style.opacity = x; e.style.visibility = x > .01 ? 'visible' : 'hidden';
    }
    let kini = 0; tombol.forEach((b, i) => { if (p >= [0, .19, .42, .6, .79][i]) kini = i; });
    tombol.forEach((b, i) => b.classList.toggle('kini', i === kini));
  }

  const tahan = new URLSearchParams(location.search).get('p');   // ?p=0.5 menahan satu saat untuk pemeriksaan
  gl.setAnimationLoop((ms) => {
    if (akar.classList.contains('berbingkai')) return;   // halaman lain sedang dibuka di atas beranda (bingkai musik a.js)
    const s = ms / 1000, dt = Math.min(.1, s - lama); lama = s;
    const tuju = tahan != null ? +tahan : jepit(scrollY / panjang());
    if (t < 0 || tenang || Math.abs(tuju - t) > .5) t = tuju; else t += (tuju - t) * (1 - Math.exp(-dt * 5));
    mx += (tx - mx) * Math.min(1, dt * 3); my += (ty - my) * Math.min(1, dt * 3);
    teks(t);
    // di rak koleksi gambar latar cukup diam, supaya laptop dan HP tidak bekerja sia-sia
    if (akar.classList.contains('m-dirak') && t > .999) { if (diam) return; diam = true; } else diam = false;
    gambar(t, s);
  });
  akar.classList.remove('m-tanpa3d'); akar.classList.add('m-siap');
}

/* Kepala situs: tembus pandang di babak, gelap di rak, lalu putih seperti biasa di bagian bawah.
   a.js juga mengatur kelas "gulir" saat digulir; pendengar ini dipasang sesudahnya sehingga yang berlaku yang ini. */
const kepala = $('.top'), koleksi = $('#koleksi'), lanjut = $('.m-lanjut');
const aturKepala = () => {
  akar.classList.toggle('m-dirak', koleksi.getBoundingClientRect().top < innerHeight * .65);
  kepala?.classList.toggle('gulir', lanjut.getBoundingClientRect().top < 60);
};
addEventListener('scroll', aturKepala, { passive: true }); aturKepala();
