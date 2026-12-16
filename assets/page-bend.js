/* Pustaka Digital — efek balik "lengkung tengah" (WebGL).
   Pengganti St.PageFlip untuk bagian API yang dipakai flip.js:
   loadFromHTML, on, getCurrentPageIndex, turnToPage, flipNext, flipPrev,
   startUserTouch, userMove, userStop, getRender().getRect(), destroy.
   Halaman diam = DOM (.fb-hal); lembar yang dibalik = kanvas WebGL.
   Bila WebGL tidak tersedia, St.PageFlip asli tetap dipakai. */
(function(){
'use strict';function ambil(p){var g=p&&p.querySelector('img,canvas');if(g&&g.tagName==='CANVAS'&&g._siap&&g.width)return g;return g&&g._g||g}
/* gambar siap: kanvas yang sudah dilukis (cepat, tanpa melukis ulang SVG) atau gambar SVG yang sudah termuat */
function siapG(g){return !!g&&(g.tagName==='CANVAS'?!!(g._siap&&g.width):!!(g.complete&&g.naturalWidth))}
var uji=document.createElement('canvas'),ok=null;
try{ok=uji.getContext('webgl')||uji.getContext('experimental-webgl')}catch(e){}
if(!ok||!window.St)return;
try{var lx=ok.getExtension('WEBGL_lose_context');if(lx)lx.loseContext()}catch(e){}

/* bayang punggung ikut tergambar di lembar yang diangkat (sama dengan .fb-hal::after di flip.css) */
function bayang(x,tw,th,land,i){var kanan=land&&i%2===1,lw=tw*(land?.03:.035),pk=land?.05:.1,g=kanan?x.createLinearGradient(tw-lw,0,tw,0):x.createLinearGradient(lw,0,0,0);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.6,'rgba(0,0,0,'+(pk*.15)+')');g.addColorStop(.85,'rgba(0,0,0,'+(pk*.45)+')');g.addColorStop(1,'rgba(0,0,0,'+pk+')');
  x.fillStyle=g;x.fillRect(kanan?tw-lw:0,0,lw,th)}
/* bingkai halaman bersama (data-bingkai, mis. mushaf) ikut dilukis di lembar yang dibalik */
var BKE=document.querySelector('[data-bingkai]'),BKI=null;if(BKE){BKI=new Image();BKI.src=BKE.getAttribute('data-bingkai')}
var AMP=1.75,COLS=72,ROWS=10,DUR=1700,PAPER=[246,238,217];if(BKE&&BKE.getAttribute('data-kertas'))PAPER=BKE.getAttribute('data-kertas').split(',').map(Number);
var ease=function(v){return 1-Math.pow(1-v,2.4)};
var sstep=function(a,b,v){v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};

var VS='attribute vec3 p;attribute vec3 n;attribute vec2 q;uniform vec2 c;uniform float D;uniform vec4 bx;uniform float sh;uniform vec2 so;'+
 'varying vec2 vq;varying vec3 vn;varying float vz;varying float vs;'+
 'void main(){vec3 P=p;vz=p.z;vs=sh;if(sh>.5){P=vec3(p.xy+so*p.z,0.);}float w=(D-P.z)/D;vec2 s=c+(P.xy-c)/w;s.y-=P.z*.3;'+
 'vec2 nd=vec2((s.x-bx.x)/bx.z*2.-1.,1.-(s.y-bx.y)/bx.w*2.);gl_Position=vec4(nd*w,(-P.z/D)*w,w);vq=q;vn=n;}';
var FS='precision mediump float;uniform sampler2D tf;uniform sampler2D tb;uniform float pw;uniform vec3 L;'+
 'varying vec2 vq;varying vec3 vn;varying float vz;varying float vs;'+
 'void main(){if(vs>.5){float a=.3*clamp(vz/(pw*.06),0.,1.)*exp(-vz/(pw*.9));gl_FragColor=vec4(0.,0.,0.,a);return;}'+
 'vec3 nn=normalize(vn);vec4 col;if(gl_FrontFacing){col=texture2D(tf,vq);}else{nn=-nn;col=texture2D(tb,vec2(1.-vq.x,vq.y));}'+
 'float d=max(dot(nn,L),0.);float k=(.6+.45*d)/(.6+.45*L.z);'+
 'float g=pow(max(dot(reflect(-L,nn),vec3(0.,0.,1.)),0.),18.)*.06;'+
 'gl_FragColor=vec4(min(col.rgb*k+g,1.),1.);}';

function BendFlip(el,o){
  this.el=el;this.w=o.width;this.h=o.height;this.cur=o.startPage||0;this.ev={};this.pages=[];
  this.fold=null;this.raf=0;this.cache={};this.urut=[];
  var lebar=parseFloat(el.style.width)||el.offsetWidth;this.land=lebar>=2*this.w-1;
  this.rtl=!!(el.closest&&el.closest('.rtl'));
  this.spX=this.land?this.w:0;this.bookW=this.land?2*this.w:this.w;
  this.initGL();
}
var B=BendFlip.prototype;

B.initGL=function(){
  var w=this.w,h=this.h,cv=document.createElement('canvas');
  /* kanvas lebih luas dari buku: lembar yang terangkat tampak membesar ke luar */
  this.box=[this.spX-1.5*w,-.4*h,3*w,1.8*h];
  var dpr=Math.min(window.devicePixelRatio||1,2),cw=this.box[2]*dpr,ch=this.box[3]*dpr,m=Math.max(cw,ch);
  if(m>4096){dpr*=4096/m;cw=this.box[2]*dpr;ch=this.box[3]*dpr}
  this.dpr=dpr;cv.width=Math.round(cw);cv.height=Math.round(ch);cv.className='fb-bend';
  cv.style.cssText='position:absolute;pointer-events:none;z-index:4;display:none;left:'+this.box[0]+'px;top:'+this.box[1]+'px;width:'+this.box[2]+'px;height:'+this.box[3]+'px';
  this.el.appendChild(cv);this.cv=cv;
  var gl=cv.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true})||cv.getContext('experimental-webgl');
  this.gl=gl;
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x}
  var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);this.pr=pr;
  var U=this.U={};['c','D','bx','sh','so','tf','tb','pw','L'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
  var nv=(COLS+1)*(ROWS+1);this.P=new Float32Array(nv*3);this.Nn=new Float32Array(nv*3);
  var Q=new Float32Array(nv*2),I=[];
  for(var r=0;r<=ROWS;r++)for(var k=0;k<=COLS;k++){var i=r*(COLS+1)+k;Q[2*i]=k/COLS;Q[2*i+1]=r/ROWS}
  for(r=0;r<ROWS;r++)for(k=0;k<COLS;k++){var a=r*(COLS+1)+k,b=a+1,c=a+COLS+1,d=c+1;I.push(a,c,b,b,c,d)}
  this.ni=I.length;
  function buf(tp,data,dyn){var b=gl.createBuffer();gl.bindBuffer(tp,b);gl.bufferData(tp,data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b}
  this.bP=buf(gl.ARRAY_BUFFER,this.P,1);this.bN=buf(gl.ARRAY_BUFFER,this.Nn,1);var bQ=buf(gl.ARRAY_BUFFER,Q);
  buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I));
  var lp=gl.getAttribLocation(pr,'p'),ln=gl.getAttribLocation(pr,'n'),lq=gl.getAttribLocation(pr,'q');
  gl.bindBuffer(gl.ARRAY_BUFFER,this.bP);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.bN);gl.enableVertexAttribArray(ln);gl.vertexAttribPointer(ln,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,bQ);gl.enableVertexAttribArray(lq);gl.vertexAttribPointer(lq,2,gl.FLOAT,false,0,0);
  /* arah putar segitiga: (a,c,b) pada lembar datar dilihat dari atas */
  gl.frontFace(gl.CCW);
  var D=3*Math.max(this.bookW,h);this.D=D;
  gl.uniform2f(U.c,this.bookW/2,h/2);gl.uniform1f(U.D,D);gl.uniform4f(U.bx,this.box[0],this.box[1],this.box[2],this.box[3]);
  gl.uniform2f(U.so,.32,.22);gl.uniform1f(U.pw,w);
  var Lx=-.35,Ly=-.45,Lz=1,Ll=Math.sqrt(Lx*Lx+Ly*Ly+Lz*Lz);gl.uniform3f(U.L,Lx/Ll,Ly/Ll,Lz/Ll);
  gl.uniform1i(U.tf,0);gl.uniform1i(U.tb,1);
  gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  this.kertas=this.mkTex(null);
};

/* tekstur halaman dari <img> (SVG) di .fb-hal */
B.mkTex=function(i){
  var gl=this.gl,s=this,tw=Math.min(2048,Math.round(this.w*Math.min(window.devicePixelRatio||1,2))),th=Math.round(tw*this.h/this.w);
  var c=document.createElement('canvas');c.width=tw;c.height=th;var x=c.getContext('2d');
  x.fillStyle='rgb('+PAPER+')';x.fillRect(0,0,tw,th);var siap=i==null;
  if(i!=null){var g=ambil(this.pages[i]);
    if(BKI&&!(BKI.complete&&BKI.naturalWidth)){BKI.addEventListener('load',function(){s.segarkan(i)},{once:true})}
    else if(siapG(g)){x.save();if(this.rtl){x.translate(tw,0);x.scale(-1,1)}try{if(BKI&&g.tagName!=='CANVAS')x.drawImage(BKI,0,0,tw,th);x.drawImage(g,0,0,tw,th)}catch(e){}x.restore();siap=true;bayang(x,tw,th,this.land,i)}
    else if(g&&!g._bend){g._bend=1;g.addEventListener('load',function(){s.segarkan(i)})}}
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  return {t:t,siap:siap};
};
B.tex=function(i){
  if(i==null||i<0||i>=this.pages.length)return this.kertas;
  var e=this.cache[i];if(e&&!e.siap){var g=ambil(this.pages[i]);if(siapG(g)){this.gl.deleteTexture(e.t);e=null;delete this.cache[i]}}
  if(!e){e=this.cache[i]=this.mkTex(i);this.urut.push(i);
    while(this.urut.length>10){var o=this.urut.shift();if(this.cache[o]&&!this.dipakai(o)){this.gl.deleteTexture(this.cache[o].t);delete this.cache[o]}}}
  return e;
};
B.dipakai=function(i){var f=this.fold;return f&&(f.depan===i||f.belakang===i)};
B.segarkan=function(i){var e=this.cache[i];if(e&&!e.siap){this.gl.deleteTexture(e.t);delete this.cache[i];if(this.fold)this.gambar()}};
B.siapkan=function(){/* siapkan tekstur lembar berikut/sebelumnya saat senggang */
  var s=this,sp=this.spr(this.cur),daftar=this.land?[sp[1],sp[1]+1,sp[0]-1,sp[0]]:[this.cur,this.cur-1];
  clearTimeout(this.tS);var j=0;(function f(){if(!s.gl)return;while(j<daftar.length){var i=daftar[j++];if(i>=0&&i<s.pages.length&&!s.cache[i]){s.tex(i);break}}if(j<daftar.length)s.tS=setTimeout(f,40)})();
};

B.spr=function(i){if(!this.land)return[-1,i];if(i<=0)return[-1,0];var a=i%2?i:i-1;return[a,a+1<this.pages.length?a+1:-1]};
B.tampil=function(L,R){var w=this.w,pg=this.pages,land=this.land;
  for(var i=0;i<pg.length;i++){var v=i===L||i===R;pg[i].style.display=v?'block':'none';if(v)pg[i].style.left=(land&&i===R?w:0)+'px'}};

B.loadFromHTML=function(divs){this.pages=divs;var w=this.w,h=this.h;
  divs.forEach(function(d){d.style.position='absolute';d.style.top='0';d.style.width=w+'px';d.style.height=h+'px';d.style.display='none'});
  this.cur=Math.max(0,Math.min(divs.length-1,this.cur));var sp=this.spr(this.cur);this.tampil(sp[0],sp[1]);this.siapkan()};
B.on=function(n,f){(this.ev[n]=this.ev[n]||[]).push(f);return this};
B.emit=function(n,d){(this.ev[n]||[]).forEach(function(f){try{f({data:d})}catch(e){setTimeout(function(){throw e})}})};
B.getCurrentPageIndex=function(){return this.cur};
B.getRender=function(){var s=this;return{getRect:function(){return{left:s.land?0:-s.w,top:0,width:2*s.w,height:s.h,pageWidth:s.w}}}};
B.turnToPage=function(n){if(this.anim){cancelAnimationFrame(this.raf);this.anim=null}this.fold=null;this.cv.style.display='none';
  this.cur=Math.max(0,Math.min(this.pages.length-1,n|0));var sp=this.spr(this.cur);this.tampil(sp[0],sp[1]);this.siapkan()};

/* mulai lipat: tipe 'f' = lembar kanan dibalik ke kiri, 'b' = lembar kiri dibalik ke kanan */
B.mulai=function(tipe){
  var N=this.pages.length,sp=this.spr(this.cur),a=sp[0],b=sp[1],f;
  if(tipe==='f'){if(this.land){if(b<0||b>=N-1)return false;f={depan:b,belakang:b+1,L:a,R:b+2<N?b+2:-1,baru:b+1}}
    else{if(this.cur>=N-1)return false;f={depan:this.cur,belakang:null,L:-1,R:this.cur+1,baru:this.cur+1}}}
  else{if(!this.land||a<1)return false;var sb=this.spr(a-1);f={depan:a-1,belakang:a,L:sb[0],R:b,baru:a-1===0?0:a-2}}
  f.tipe=tipe;f.asal=this.cur;f.t=tipe==='f'?0:1;f.sg=tipe==='f'?1:-1;f.pertama=true;
  f.kulit=f.depan===0||f.belakang===N-1;this.fold=f;
  this.tex(f.depan);this.tex(f.belakang);this.tampil(f.L,f.R);
  this.cv.style.display='block';this.emit('changeState',this.anim?'flipping':'user_fold');this.gambar();return true;
};
B.tDari=function(pos){return Math.max(0,Math.min(1,(this.spX+this.w-pos.x)/(2*this.w)))};
B.startUserTouch=function(pos){if(this.anim||this.fold)return;this.mulai(this.land&&pos.x<this.w?'b':'f')};
B.userMove=function(pos){var f=this.fold;if(!f||this.anim)return;var t=this.tDari(pos);
  if(f.pertama){f.pertama=false;if(f.tipe==='f'&&t>.5)f.sg=-1}f.t=t;this.jadwal()};
B.userStop=function(pos){var f=this.fold;if(!f||this.anim)return;if(pos)f.t=this.tDari(pos);this.ke(f.t>.5?1:0,Math.max(120,DUR*Math.abs((f.t>.5?1:0)-f.t)))};
B.flipNext=function(){if(this.anim||this.fold)return;if(this.mulai('f'))this.ke(1,DUR)};
B.flipPrev=function(){if(this.anim||this.fold)return;
  if(this.land){if(this.mulai('b'))this.ke(0,DUR);return}
  if(this.cur<=0)return;var asal=this.cur;this.cur--;if(this.mulai('f')){var f=this.fold;f.asal=asal;f.t=1;f.sg=-1;f.pertama=false;this.ke(0,DUR)}else this.cur=asal};
B.ke=function(target,dur){var s=this,f=this.fold,t0=performance.now(),dari=f.t,v=0;this.anim=true;this._dur=dur*(this.laju||1);this.emit('changeState','flipping');
  cancelAnimationFrame(this.raf);
  /* kemajuan dihitung bertahap agar durasi bisa dipercepat di tengah jalan (klik beruntun) */
  (function langkah(now){if(s.fold!==f)return;v=Math.min(1,v+Math.max(0,now-t0)/s._dur);t0=now;f.t=dari+(target-dari)*ease(v);s.gambar();
    if(v<1)s.raf=requestAnimationFrame(langkah);else s.selesai(target)})(t0)};
B.percepat=function(ms){if(this.anim&&this._dur>ms)this._dur=ms};
B.jadwal=function(){var s=this;if(this.rq)return;this.rq=requestAnimationFrame(function(){s.rq=0;if(s.fold)s.gambar()})};
B.selesai=function(target){var f=this.fold;this.anim=null;this.fold=null;this.cv.style.display='none';
  if((f.tipe==='f'&&target===1)||(f.tipe==='b'&&target===0))this.cur=f.baru;
  var sp=this.spr(this.cur);this.tampil(sp[0],sp[1]);this.emit('changeState','read');
  if(this.cur!==f.asal)this.emit('flip',this.cur);this.siapkan()};

/* bentuk lembar: tengah kertas naik dulu, lalu lengkungan menyeberang (dicerminkan saat mundur) */
B.gambar=function(){
  var gl=this.gl,f=this.fold;if(!gl||!f)return;
  var w=this.w,h=this.h,t=f.t,e=sstep(.08,.92,t),sn=Math.sin(Math.PI*t),amp=AMP*(f.kulit?.18:1);
  var a=f.sg*amp*sn*(.55+.45*sn),ds=w/COLS,z0=.5,x=0,z=z0,X=[0],Z=[z0],NX=[],NZ=[];
  for(var k=1;k<=COLS;k++){var u=(k-.5)/COLS,th=Math.PI*e+a*Math.cos(Math.PI*u)*(1-.12*Math.sin(Math.PI*u));
    var dx=ds*Math.cos(th),dz=ds*Math.sin(th);
    if(z+dz<z0){var d=Math.max(0,z-z0);dz=-d;var r=Math.sqrt(Math.max(ds*ds-d*d,0));dx=Math.cos(th)>=0?r:-r}
    x+=dx;z+=dz;X.push(x);Z.push(z);NX.push(-dz/ds);NZ.push(dx/ds)}
  var P=this.P,Nn=this.Nn,sx=this.spX;
  for(var rr=0;rr<=ROWS;rr++){var y=h*rr/ROWS;for(k=0;k<=COLS;k++){var i=(rr*(COLS+1)+k)*3,ka=Math.max(0,k-1),kb=Math.min(COLS-1,k);
    P[i]=sx+X[k];P[i+1]=y;P[i+2]=Z[k];var nx=NX[ka]+NX[kb],nz=NZ[ka]+NZ[kb],l=Math.sqrt(nx*nx+nz*nz)||1;Nn[i]=nx/l;Nn[i+1]=0;Nn[i+2]=nz/l}}
  gl.viewport(0,0,this.cv.width,this.cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.bP);gl.bufferSubData(gl.ARRAY_BUFFER,0,P);
  gl.bindBuffer(gl.ARRAY_BUFFER,this.bN);gl.bufferSubData(gl.ARRAY_BUFFER,0,Nn);
  /* bayangan di atas halaman bawah (dibatasi area buku) */
  var dp=this.dpr,bx=this.box;gl.enable(gl.SCISSOR_TEST);
  gl.scissor(Math.round((0-bx[0])*dp),Math.round((bx[1]+bx[3]-h)*dp),Math.round(this.bookW*dp),Math.round(h*dp));
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.uniform1f(this.U.sh,1);gl.drawElements(gl.TRIANGLES,this.ni,gl.UNSIGNED_SHORT,0);
  gl.disable(gl.SCISSOR_TEST);
  /* lembar */
  gl.enable(gl.DEPTH_TEST);gl.uniform1f(this.U.sh,0);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tex(f.depan).t);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.tex(f.belakang).t);
  gl.drawElements(gl.TRIANGLES,this.ni,gl.UNSIGNED_SHORT,0);
};
B.destroy=function(){cancelAnimationFrame(this.raf);cancelAnimationFrame(this.rq);clearTimeout(this.tS);
  try{var x=this.gl&&this.gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){}
  this.gl=null;this.fold=null;this.el.remove()};

window.St.PageFlip=BendFlip;
})();
