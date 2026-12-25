/* Pembaca flipbook Pustaka Digital — StPageFlip (efek kertas), halaman SVG, RTL lewat cermin,
   balik dua arah dengan efek kertas, ketuk/geser, cubit-zoom, tampilan bersih */
(function(){
var st=document.getElementById('stage'),zm=document.getElementById('book'),bar=document.getElementById('bar');
var N=+zm.dataset.n,rtl=zm.dataset.arah==='rtl',dir=zm.dataset.dir,R=+(zm.dataset.rasio||0.7048),KEY='fb:'+dir;try{localStorage.setItem('fbb:'+location.pathname.replace(/\.html$/,'').replace(/\/$/,''),'1')}catch(e){}
/* footer: judul · Halaman [n] dari N · ♫ · ◀ ▶ */
var TRI='<svg viewBox="0 0 20 20"><path d="M15 3v14L4 10z"/></svg>',TRK='<svg viewBox="0 0 20 20"><path d="M5 3v14l11-7z"/></svg>';
var ns=document.createElement('span');ns.className='fb-no';ns.innerHTML='Halaman <input id="no" type="text" inputmode="numeric" enterkeyhint="go" aria-label="Nomor halaman" autocomplete="off"> dari '+N;bar.appendChild(ns);
var no=document.getElementById('no');
var bk=document.createElement('button'),bn=document.createElement('button');bk.type=bn.type='button';bk.innerHTML=TRI;bn.innerHTML=TRK;bk.id='kb';bn.id='kn';
bk.setAttribute('aria-label',rtl?'Halaman berikutnya':'Halaman sebelumnya');bn.setAttribute('aria-label',rtl?'Halaman sebelumnya':'Halaman berikutnya');
bar.appendChild(bk);bar.appendChild(bn);
var cm=document.createElement('div');cm.className='fb-cermin'+(rtl?' rtl':'');zm.appendChild(cm);
var tl=document.createElement('div');tl.className='fb-tulang';tl.innerHTML='<i class="tk"></i><i class="tn"></i>';cm.appendChild(tl);
function kunciHal(p){var K=window.PD_KUNCI;return !!K&&p>K.gratis&&p<N}
var SAMPUL=zm.dataset.sampul||'';function url(p){if(p===1&&SAMPUL)return SAMPUL;if(kunciHal(p))return '/assets/hal-pro.svg?v=1';return dir+(p<10?'0':'')+p+'.svg'}
/* revisi kecepatan: halaman yang tampil diunduh lebih dulu (prioritas tinggi), tetangganya menyusul */
var cache={},PRA=window.__pra||{};function gbr(i,pri){if(i<0||i>=N)return null;var g=cache[i];if(!g){g=kunciHal(i+1)?null:PRA[i];if(!g){g=new Image();try{g.fetchPriority=pri?'high':'low'}catch(e){}g.onerror=function(){if(window.PD_GAGAL)window.PD_GAGAL()};g.src=url(i+1)}g.alt='';g.draggable=false;cache[i]=g;if(g.decode)g.decode().catch(function(){})}return g}
function muat(i){var inti=[i-1,i,i+1,i+2].map(function(j){return gbr(j,1)}).filter(Boolean),sisa=function(){if(sisa.ok)return;sisa.ok=1;for(var j=i-3;j<=i+4;j++)gbr(j)},n=0;
  inti.forEach(function(g){if(g.complete){n++;return}var f=function(){if(++n>=inti.length)sisa()};g.addEventListener('load',f,{once:true});g.addEventListener('error',f,{once:true})});if(n>=inti.length)sisa();else setTimeout(sisa,1500)}
function simpan(){var h=/hal-(\d+)/.exec(location.hash);if(h&&+h[1]>=1&&+h[1]<=N)return +h[1]-1;try{var v=parseInt(localStorage.getItem(KEY),10);if(v>=1&&v<=N)return v-1}catch(e){}return 0}
var vis=[true,true],cur=[1],pf=null,blk=null,divs=[],spread=false,pw=0,ph=0,z=1,idx=simpan(),anim=null,sibuk=false;
function buat(){if(tl.parentNode!==cm)cm.appendChild(tl);if(pf){idx=pf.getCurrentPageIndex();try{pf.destroy()}catch(e){}}
  blk=document.createElement('div');blk.className='fb-blok';cm.appendChild(blk);
  var w=Math.round(pw*z),h=Math.round(ph*z);blk.style.width=(spread?2*w:w)+'px';blk.style.height=h+'px';
  zm.style.width=blk.style.width;zm.style.height=blk.style.height;
  divs=[];for(var i=0;i<N;i++){var d=document.createElement('div');d.className='fb-hal '+(i%2?'sp-ki':'sp-ka');d.setAttribute('data-density','soft');blk.appendChild(d);divs.push(d)}
  muat(idx);isiDiv(idx);
  pf=new St.PageFlip(blk,{width:w,height:h,size:'fixed',showCover:true,usePortrait:true,useMouseEvents:false,
    maxShadowOpacity:.4,flippingTime:800,drawShadow:true,startPage:idx,autoSize:false});
  pf.loadFromHTML(divs);blk.appendChild(tl);
  pf.on('flip',function(e){idx=e.data;tulis();setTimeout(function(){muat(idx);isiDiv(idx)},0)});
  pf.on('changeState',function(e){sibuk=e.data!=='read';cm.classList.toggle('gerak',sibuk);if(!sibuk)setTimeout(jalan,0)});
  tulis();st.classList.toggle('zoom',z>1.001)}
/* halaman dilukis sekali ke kanvas seukuran layar (tajam, tanpa transisi kabur→jelas saat dibalik); saat zoom tetap gambar vektor */
/* bingkai halaman bersama (data-bingkai), dilukis di bawah halaman SVG — mis. mushaf */
var BK=null,KT=zm.dataset.kertas?'rgb('+zm.dataset.kertas+')':'#F6EED9';if(zm.dataset.bingkai){BK=new Image();BK.src=zm.dataset.bingkai}
var antriL=[],jL=0;function lukisSenggang(){if(jL)return;var ric=window.requestIdleCallback||function(f){return setTimeout(function(){f({timeRemaining:function(){return 8}})},60)};
  jL=ric(function(dl){jL=0;if(sibuk||anim||lipat){jL=setTimeout(function(){jL=0;lukisSenggang()},120);return}var f=antriL.shift();if(f)f();if(antriL.length)lukisSenggang()},{timeout:400})}
function tampilKini(j){return j>=idx-2&&j<=idx+2}
function kanvas(g,j){var r=Math.min(window.devicePixelRatio||1,3),w=Math.round(pw*r),h=Math.round(ph*r),m=8e6;if(w*h>m){var k=Math.sqrt(m/(w*h));w=Math.round(w*k);h=Math.round(h*k)}
  var c=document.createElement('canvas');c._g=g;c.width=w;c.height=h;var lukis=function(){if(BK&&!(BK.complete&&BK.naturalWidth)){BK.addEventListener('load',lukis,{once:true});return}try{var x=c.getContext('2d');x.fillStyle=KT;x.fillRect(0,0,w,h);if(BK)x.drawImage(BK,0,0,w,h);x.drawImage(g,0,0,w,h);c._siap=true}catch(e){}};
  var jalankan=function(){if(c.width===0)return;c._lukis=jalankan;if(j==null||tampilKini(j)||c._paksa)lukis();else{antriL.push(function(){if(!c._siap)lukis()});lukisSenggang()}};
  if(g.complete&&g.naturalWidth)jalankan();else g.addEventListener('load',jalankan,{once:true});return c}
function isiDiv(i){for(var j=0;j<divs.length;j++){var d=divs[j];if(!d)continue;
  if(j<i-3||j>i+4){var f=d.firstChild;if(f&&f.tagName==='CANVAS'&&(j<i-8||j>i+9)){f._siap=false;f.width=0;d.removeChild(f)}continue}
  var c0=d.firstChild;if(c0&&c0.tagName==='CANVAS'&&!c0._siap&&tampilKini(j)){c0._paksa=1;if(c0._lukis&&c0._g&&c0._g.complete&&c0._g.naturalWidth)c0._lukis()}
  if(!d.firstChild){var g=gbr(j);if(g){if(BK&&z>1.001)d.style.background=KT+' url('+zm.dataset.bingkai+') 0 0/100% 100%';d.appendChild(z>1.001?g:kanvas(g,j))}}}}
function punggung(){var a=-1,b=-1;if(spread){if(idx===0)b=0;else{a=idx%2?idx:idx-1;b=a+1<N?a+1:-1}}else b=idx;
  var ki=spread&&a>=0,ka=b>=0;vis=spread?(rtl?[ka,ki]:[ki,ka]):[true,true];
  cm.classList.toggle('ada-kiri',spread&&a>=0);cm.classList.toggle('ada-kanan',b>=0);cm.classList.toggle('dua',spread)}
function tulis(){punggung();var i=idx,ix=[i];if(spread&&i>0)ix=i%2?[i,i+1]:[i-1,i];
  var p=ix.filter(function(x){return x<N}).map(function(x){return x+1});if(document.activeElement!==no)no.value=p.length>1?p[0]+'–'+p[1]:p[0];
  bk.disabled=rtl?i>=N-1:i<=0;bn.disabled=rtl?i<=0:i>=N-1;
  try{localStorage.setItem(KEY,i+1)}catch(e){}cur=p;if(window.PD_CEK_HAL)PD_CEK_HAL(p[0]);try{history.replaceState(null,'','#hal-'+p[0])}catch(e){}if(window.fbTulis)fbTulis();if(bar.classList.contains('lepas'))tata()}
/* ruang tombol di luar buku (ukuran mengalir halus menurut lebar layar) */
/* mode penuh: layar penuh (F11/fullscreen) di PC, atau layar miring pendek (HP dimiringkan) → baris halaman tak memakan ruang */
function penuh(W,H){return !!document.fullscreenElement||(innerHeight>=screen.height-2&&innerWidth>=screen.width-2&&W>H)||(W>H&&H<520)}
/* dua halaman: layar mendatar (PC, atau HP dimiringkan) */
function duaHal(W,H){return W/H>1.15&&(W>=800||(W>=560&&H<520))}
function cadang(W){var s=Math.round(Math.max(30,Math.min(42,W*.08))),g=Math.round(Math.max(4,Math.min(12,W*.012))),e=Math.round(Math.max(3,Math.min(14,W*.012)));return{s:s,g:g,h:s+g+e,v:s+g}}
function ukur(){var W=st.clientWidth,H=st.clientHeight,c=cadang(W);spread=duaHal(W,H);if(penuh(W,H))c.v=0;st.style.paddingBottom=c.v+'px';
  var cols=spread?2:1,u=satuan();ph=Math.floor(Math.min(H-c.v-2*c.g,(W-2*c.h)/(cols*R))/u)*u;pw=Math.max(u,Math.round(ph*R/u)*u);zm.style.translate='';buat();tata();jajar()}
/* tajam di layar ber-skala pecahan (125%/150%) & layar penuh: ukuran halaman kelipatan satuan piksel perangkat, buku digeser ke batas piksel perangkat */
function satuan(){var r=window.devicePixelRatio||1;for(var k=1;k<=8;k++)if(Math.abs(k*r-Math.round(k*r))<.01)return k;return 1}
function jajar(){if(z>1.001)return;var r=window.devicePixelRatio||1,b=zm.getBoundingClientRect(),dx=(Math.round(b.left*r)-b.left*r)/r,dy=(Math.round(b.top*r)-b.top*r)/r;if(Math.abs(dx)>.001||Math.abs(dy)>.001)zm.style.translate=dx.toFixed(3)+'px '+dy.toFixed(3)+'px'}
(function pantau(){if(!window.matchMedia)return;var q=matchMedia('(resolution: '+(window.devicePixelRatio||1)+'dppx)'),f=function(){q.removeEventListener?q.removeEventListener('change',f):q.removeListener(f);if(z<=1.001)ukur();pantau()};q.addEventListener?q.addEventListener('change',f):q.addListener(f)})();
/* tata letak tombol di pinggir buku: kiri = daftar isi (atas), ◀ (tengah), waktu (bawah); kanan = penanda, ▶, musik; halaman di bawah tengah */
function tata(){var W=st.clientWidth,H=st.clientHeight,c=cadang(W),pn0=penuh(W,H);if(pn0)c.v=0;var bw=pw*(spread?2:1),L=Math.round((W-bw)/2),T=Math.round((H-c.v-ph)/2),s=c.s,ah=Math.round(s*1.6);
  if(spread&&!(vis[0]&&vis[1])){if(!vis[0])L+=pw;bw=pw}
  bar.classList.add('lepas');bar.style.setProperty('--s',s+'px');
  function at(id,x,y,w,h){var el=typeof id==='string'?document.getElementById(id):id;if(!el)return;var t=el.style;t.left=x+'px';t.top=y+'px';if(w)t.width=w+'px';t.height=h+'px'}
  var ki=L-c.g-s,ka=L+bw+c.g,bw2=T+ph-s;
  var gs=Math.round(Math.min(ph*.045,s*.8));at('dt',ki,T+gs,s,s);at('pn',ka,T+gs,s,s);
  at('kb',ki,T+ph/2-ah/2,s,ah);at('kn',ka,T+ph/2-ah/2,s,ah);
  at('mu',ki,bw2-gs,s,s);at('wk',ka,bw2-gs,s,s);
  var fsE=document.getElementById('fs'),gx=fsE?Math.round((s+6)/2):0;at(ns,L+bw/2+gx,pn0?T+ph-s-c.g:T+ph+c.g,0,s);bar.classList.toggle('penuh',pn0);
  if(fsE)at(fsE,Math.round(L+bw/2+gx-ns.offsetWidth/2-6-s),pn0?T+ph-s-c.g:T+ph+c.g,s,s);ns.style.translate='-50% 0';
  var P=document.querySelector('.fb-panel');if(P){P.classList.add('lepas');var pw2=Math.min(400,W-16),px=Math.max(8,Math.min(ki+s+6,W-8-pw2));
   P.style.left=px+'px';P.style.top=T+'px';P.style.width=pw2+'px';P.style.maxHeight=Math.max(160,Math.min(620,H-T-10))+'px'}}
/* koordinat layar -> koordinat blok (memperhitungkan cermin RTL) */
function kb(cx,cy){var r=blk.getBoundingClientRect();return {x:rtl?r.right-cx:cx-r.left,y:cy-r.top}}
function rect(){return pf.getRender().getRect()}
/* titik lipat: u=0 datar, u=1 terbalik penuh; d=0 maju, d=1 mundur (sisi kiri buku) */
function titik(d,u,y){var r=rect(),h=r.pageWidth,x=h-2*h*u;return {x:d===0?x+r.left+h:r.left+h-x,y:y}}
function bawah(){var r=rect();return r.top+r.height-2}
var lipat=null; /* {d,mundurP,y} */
function mulaiLipat(arah,y){var r=rect(),mundurP=arah<0&&!spread;if(arah>0&&idx>=N-1)return null;if(arah<0&&idx<=0)return null;
  var d=arah>0?0:(spread?1:0);
  if(mundurP){var t=pf.getCurrentPageIndex()-1;pf.turnToPage(t);idx=t;isiDiv(t)}
  var y0=y==null?bawah():y,bw=y0>=r.top+r.height/2,ky=bw?r.top+r.height-1:r.top+1,dk=Math.abs(y0-ky)<r.height*.2;
  var L={d:d,mp:mundurP,y0:y0,ky:ky,dk:dk,y:dk?y0:ky};
  var a=titik(d,0,y0);a.x+=d===0?-1:1;pf.startUserTouch(a);var b=titik(d,.02,L.y);pf.userMove(b,true);
  L.set=function(u,fy){if(fy!=null){var t=L.dk?fy:L.ky+(fy-L.y0);L.y=Math.max(r.top-r.height*.15,Math.min(r.top+r.height*1.15,t))}
    u=Math.max(.02,Math.min(.985,u));L.u=u;if(L.S)gesekGerak(L.S,u);pf.userMove(titik(d,L.mp?1-u:u,L.y),true)};L.set(.02);return L}
function akhiri(L,jadi){/* jadi=true: halaman berpindah sesuai arah */var u=L.mp?(jadi?0:1):(jadi?1:0);var dari=L.u,t0=performance.now(),dur=Math.max(160,1500*Math.abs(u-(L.mp?1-dari:dari)))*kl;kl=1;
  var a0=L.mp?1-dari:dari;if(jadi&&!L.S)suara();if(anim)cancelAnimationFrame(anim);
  (function f(now){var k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,2.4),v=a0+(u-a0)*e;if(L.S)gesekGerak(L.S,L.mp?1-v:v);pf.userMove(titik(L.d,Math.max(.015,Math.min(.985,v)),L.y),true);
    if(k<1)anim=requestAnimationFrame(f);else{anim=null;if(L.S){gesekAkhir(L.S,jadi);L.S=null}pf.userStop(titik(L.d,u>.5?.99:.01,L.y));setTimeout(function(){idx=pf.getCurrentPageIndex();isiDiv(idx);tulis()},900)}})(t0)}
/* suara kertas (rekaman /assets/balik.mp3: gemeresik 0,08–0,33 dtk, tepukan 0,52 dtk)
   ketuk = rekaman utuh; geser = gemeresik mengikuti kecepatan jari, tepukan bila halaman jatuh */
var ac=null,sb=null,sp=null,sa=null;
try{sa=fetch('/assets/kertas2.mp3?v=1').then(function(r){return r.arrayBuffer()})}catch(e){}
var sa2=null,sb2=null;try{sa2=fetch('/assets/kertas-banyak.mp3?v=1').then(function(r){return r.arrayBuffer()})}catch(e){}
function siapSuara(){try{var C=window.AudioContext||window.webkitAudioContext;if(!C||!sa)return null;if(!ac)ac=new C();if(ac.state==='suspended')ac.resume();
  if(sa2&&!sb2&&!window.__sb2){window.__sb2=1;sa2.then(function(x){return new Promise(function(ok,no){ac.decodeAudioData(x.slice(0),ok,no)})}).then(function(b){sb2=b},function(){})}if(!sp)sp=sa.then(function(x){return new Promise(function(ok,no){ac.decodeAudioData(x.slice(0),ok,no)})}).then(function(b){sb=b});return sp}catch(e){return null}}
function putar(off,dur,vol,rate){var x=ac.createBufferSource(),g=ac.createGain();x.buffer=sb;x.playbackRate.value=rate||(.96+Math.random()*.08);g.gain.value=vol;x.connect(g);g.connect(ac.destination);x.start(ac.currentTime,off,dur)}
function suara(){var q=siapSuara();if(!q)return;if(sb)putar(0,undefined,.2);else q.then(function(){putar(0,undefined,.2)})}
function tahan(p,t){if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{var v=p.value;p.cancelScheduledValues(t);p.setValueAtTime(v,t)}}
function gesekMulai(){try{siapSuara();if(!sb)return null;var x=ac.createBufferSource(),g=ac.createGain();x.buffer=sb;x.loop=true;x.loopStart=.2;x.loopEnd=.45;
  g.gain.value=0;x.connect(g);g.connect(ac.destination);x.start(ac.currentTime,.2+Math.random()*.15);return{x:x,g:g,u:null,t:0}}catch(e){return null}}
function gesekGerak(S,u){var n=performance.now();if(S.u!=null){var dt=Math.max(8,n-S.t),v=Math.abs(u-S.u)/dt*1000,a=Math.min(1,Math.sqrt(v/2.4)),t=ac.currentTime;
  tahan(S.g.gain,t);S.g.gain.setTargetAtTime(a*.15,t,.03);S.g.gain.setTargetAtTime(0,t+.07,.07);
  tahan(S.x.playbackRate,t);S.x.playbackRate.setTargetAtTime(.8+.35*a,t,.05)}S.u=u;S.t=n}
function gesekAkhir(S,jadi){try{var t=ac.currentTime;tahan(S.g.gain,t);S.g.gain.setTargetAtTime(0,t,.04);S.x.stop(t+.3);if(jadi)putar(.12,.3,.15)}catch(e){}}
['pointerdown','touchstart'].forEach(function(k){document.addEventListener(k,function(){siapSuara()},{once:true,passive:true})});
/* musik latar: musik situs (/assets/latar.mp3) yang sama, berlanjut dari halaman web; tombol ♫ di bilah mengendalikannya */
var M=null;try{if(window.top!==window&&window.top.__musik)M=window.top.__musik}catch(e){}
if(!M){ /* flipbook dibuka langsung: putar musik situs di sini */
  var MusikUlang=function(url,LS,LE){var C=window.AudioContext||window.webkitAudioContext;if(!C){var h=new Audio(url);h.loop=true;return h}/* musik latar: putar dari awal, lalu ulang mulus (sampel-tepat) dari LS ke LE */var ctx=new C(),g=ctx.createGain(),buf=null,src=null,t0=0,off=0,jalan=false,cb=[];g.connect(ctx.destination);var muat=fetch(url).then(function(r){return r.arrayBuffer()}).then(function(ab){return new Promise(function(ok,no){ctx.decodeAudioData(ab,ok,no)})}).then(function(b){buf=b;cb.forEach(function(f){setTimeout(f,0)});cb=[];if(jalan)mulai()});function pos(){if(!src)return off;var p=off+(ctx.currentTime-t0);if(p>LE)p=LS+(p-LS)%(LE-LS);return p}function mulai(){if(src||!buf)return;var o=off;if(o>=LE)o=LS+(o-LS)%(LE-LS);src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=LS;src.loopEnd=LE;src.connect(g);src.start(0,o);off=o;t0=ctx.currentTime}function henti(){if(!src)return;off=pos();try{src.stop()}catch(e){}src.disconnect();src=null}var o={loop:true,preload:'auto',play:function(){try{ctx.resume()}catch(e){}jalan=true;return new Promise(function(ok,no){var s=Date.now();(function cek(){if(ctx.state==='running'){mulai();ok()}else if(Date.now()-s>500){jalan=false;no(new Error('diblokir'))}else setTimeout(cek,30)})()})},pause:function(){jalan=false;henti()},addEventListener:function(k,f){if(k!=='loadedmetadata')return;if(buf)setTimeout(f,0);else cb.push(f)}};Object.defineProperties(o,{currentTime:{get:pos,set:function(v){var j=!!src;henti();off=+v||0;if(j)mulai()}},duration:{get:function(){return buf?LE:NaN}},paused:{get:function(){return !jalan}},volume:{get:function(){return g.gain.value},set:function(v){g.gain.value=v}}});return o};var mus=MusikUlang('/assets/latar.mp3?v=4',0.5,39.174399),mOn=true,K='situs:musik',P='situs:musik:t';mus.loop=true;mus.preload='auto';mus.volume=.4;
  try{mOn=localStorage.getItem(K)!=='0'}catch(e){}
  try{var t0=parseFloat(sessionStorage.getItem(P));if(t0>0)mus.addEventListener('loadedmetadata',function(){try{mus.currentTime=t0%(mus.duration||1e9)}catch(e){}},{once:true})}catch(e){}
  var mMain=function(){if(!mOn||document.hidden)return;var p=mus.play();if(p&&p.catch)p.catch(function(){})};
  setInterval(function(){try{if(mus.currentTime>0)sessionStorage.setItem(P,mus.currentTime)}catch(e){}},3000);
  M={alih:function(){mOn=!mOn;try{localStorage.setItem(K,mOn?'1':'0')}catch(x){}if(mOn)mMain();else mus.pause();return mOn},nyala:function(){return mOn},main:mMain};
  mMain();['pointerdown','touchend','keydown'].forEach(function(k){document.addEventListener(k,function f(){mMain();document.removeEventListener(k,f,true)},true)});
  document.addEventListener('visibilitychange',function(){if(document.hidden)mus.pause();else mMain()})}
var mb=document.createElement('button');mb.type='button';mb.id='mu';mb.textContent='\u266B';
function mTampil(){var o=M.nyala();mb.classList.toggle('mati',!o);mb.setAttribute('aria-label',o?'Matikan musik':'Nyalakan musik')}mTampil();
bar.insertBefore(mb,bk);
/* waktu belajar berjalan (mm:ss), hanya saat halaman terlihat */
var wk=document.createElement('span');wk.className='fb-waktu';wk.id='wk';wk.textContent='00:00';wk.setAttribute('aria-label','Waktu belajar');bar.appendChild(wk);
var wd=0;setInterval(function(){if(document.hidden)return;wd++;var m=Math.floor(wd/60),d=wd%60;wk.textContent=(m<10?'0':'')+m+':'+(d<10?'0':'')+d},1000);
mb.addEventListener('click',function(e){e.stopPropagation();M.alih();mTampil()});
/* revisi: klik/ketuk beruntun tidak tertahan — klik saat kertas masih bergerak masuk antrean, lalu dibalik cepat berturut-turut */
var antri=0,kl=1;
function laju(q){if(pf)pf.laju=q?.17:1}
function desak(){if(pf&&pf.percepat)pf.percepat(200)}
function jalan(){if(sibuk||anim||lipat||!pf){return}if(antri>0){antri--;maju(1)}else if(antri<0){antri++;mundur(1)}else laju(0)}
function maju(q){if(!pf||lipat)return;if(sibuk||anim){antri=antri<0?1:Math.min(antri+1,30);desak();return}var i=pf.getCurrentPageIndex();if(i>=N-1){antri=0;laju(0);return}laju(q||antri);suara();cm.classList.add('gerak');pf.flipNext('bottom')}
function mundur(q){if(!pf||lipat)return;if(sibuk||anim){antri=antri>0?-1:Math.max(antri-1,-30);desak();return}var i=pf.getCurrentPageIndex();if(i<=0){antri=0;laju(0);return}laju(q||antri);if(spread){suara();cm.classList.add('gerak');pf.flipPrev('bottom');return}
  var L=mulaiLipat(-1);if(!L)return;L.set(.05);kl=(q||antri)?.3:1;akhiri(L,true)}
/* bilah judul */
var tahanBar=false;function bilah(v){if(v===undefined)v=bar.classList.contains('sembunyi');if(!v&&tahanBar)return;bar.classList.toggle('sembunyi',!v)}
/* gestur */
var pt=null,pinch=null,ketukAkhir=0,ketukT=0;
st.addEventListener('pointerdown',function(e){if(pinch||e.button>0||!pf)return;if(e.target.closest&&e.target.closest('.fb-bar'))return;
  pt={x:e.clientX,y:e.clientY,t:Date.now(),sl:st.scrollLeft,stp:st.scrollTop,id:e.pointerId,m:false,mouse:e.pointerType==='mouse'};
  try{st.setPointerCapture(e.pointerId)}catch(x){}});
st.addEventListener('pointermove',function(e){if(!pt||pt.id!==e.pointerId||pinch)return;var dx=e.clientX-pt.x,dy=e.clientY-pt.y;
  if(!pt.m&&Math.abs(dx)+Math.abs(dy)>8)pt.m=true;if(!pt.m)return;
  if(z>1.001){if(pt.mouse){st.scrollLeft=pt.sl-dx;st.scrollTop=pt.stp-dy}return}
  if(pt.x0===undefined){if(sibuk){pt.m='x';return}var maj=(dx>0)===rtl;lipat=mulaiLipat(maj?1:-1,kb(e.clientX,e.clientY).y);if(!lipat){pt.m='x';return}lipat.S=gesekMulai();pt.maj=maj;pt.x0=pt.x}
  if(!lipat)return;var w=spread?pw:pw*.85,g=(pt.maj===rtl?dx:-dx);lipat.set(g/(w*1.6),kb(e.clientX,e.clientY).y)});
function lepas(e){if(!pt||pt.id!==e.pointerId)return;var p=pt;pt=null;
  if(lipat){var L=lipat;lipat=null;var cepat=Date.now()-p.t<350,ok=L.u>.3||(cepat&&L.u>.05);bilah(false);akhiri(L,ok);return}
  if(p.m||e.type==='pointercancel')return;
  var r=zm.getBoundingClientRect(),dalam=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom,now=Date.now();
  var kiri=e.clientX<r.left+r.width/2,keMaju=(kiri===rtl);
  if(dalam&&spread&&((idx===0&&!keMaju)||(idx>=N-1&&keMaju)))dalam=false;
  if(!dalam){bilah();return}
  bilah(false);
  if(z>1.001){clearTimeout(ketukT);if(now-ketukAkhir<320){ketukAkhir=0;setZ(1);return}ketukAkhir=now;
    var W0=st.clientWidth,x0=e.clientX;if(x0>W0*.3&&x0<W0*.7)return;var mj=(x0<W0/2)===rtl;ketukT=setTimeout(function(){mj?maju():mundur()},300);return}
  if(keMaju)maju();else mundur()}
st.addEventListener('pointerup',lepas);st.addEventListener('pointercancel',lepas);
st.addEventListener('dblclick',function(){if(z>1.001)setZ(1)});
/* zoom */
function setZ(nz,cx,cy){nz=Math.max(1,Math.min(4,nz));if(Math.abs(nz-z)<.01)return;var r0=zm.getBoundingClientRect();
  if(cx==null){var s=st.getBoundingClientRect();cx=s.left+s.width/2;cy=s.top+s.height/2}
  var fx=(cx-r0.left)/r0.width,fy=(cy-r0.top)/r0.height;z=nz;buat();
  var r1=zm.getBoundingClientRect();st.scrollLeft+=r1.left+fx*r1.width-cx;st.scrollTop+=r1.top+fy*r1.height-cy}
function jarak(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
st.addEventListener('touchstart',function(e){if(e.touches.length===2){if(lipat){var L=lipat;lipat=null;akhiri(L,false)}pt=null;
  var a=e.touches[0],b=e.touches[1];pinch={d0:jarak(e.touches),cx:(a.clientX+b.clientX)/2,cy:(a.clientY+b.clientY)/2,r:zm.getBoundingClientRect(),s:1};
  zm.style.transformOrigin=(pinch.cx-pinch.r.left)+'px '+(pinch.cy-pinch.r.top)+'px';e.preventDefault()}},{passive:false});
st.addEventListener('touchmove',function(e){if(!pinch||e.touches.length<2)return;e.preventDefault();
  var nz=Math.max(1,Math.min(4,z*jarak(e.touches)/pinch.d0));pinch.s=nz/z;zm.style.transform='scale('+pinch.s+')'},{passive:false});
st.addEventListener('touchend',function(e){if(!pinch||e.touches.length>=2)return;var p=pinch;pinch=null;zm.style.transform='';zm.style.transformOrigin='';
  var fx=(p.cx-p.r.left)/p.r.width,fy=(p.cy-p.r.top)/p.r.height,nz=Math.max(1,Math.min(4,z*p.s));if(Math.abs(nz-z)<.01)return;z=nz;buat();
  var r1=zm.getBoundingClientRect();st.scrollLeft+=r1.left+fx*r1.width-p.cx;st.scrollTop+=r1.top+fy*r1.height-p.cy});
st.addEventListener('wheel',function(e){if(e.ctrlKey){e.preventDefault();setZ(z*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY)}},{passive:false});
/* tombol & nomor halaman di footer */
/* lompat jauh: efek beberapa lembar kertas dibalik sekaligus */
var kurangGerak=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function riffle(t){sibuk=true;cm.classList.add('gerak');var maju=t>idx,b=blk.getBoundingClientRect(),dist=Math.abs(t-idx);
  var n=Math.max(3,Math.min(8,Math.round(Math.log(dist)/Math.LN2*1.5))),gap=Math.max(45,Math.min(75,520/n)),dur=430;
  var kanan=(maju!==rtl),w=spread?b.width/2:b.width,lf=spread?(kanan?b.left+w:b.left):b.left,datang=!spread&&!maju;
  var ov=document.createElement('div');ov.className='fb-riffle';ov.style.cssText='left:'+lf+'px;top:'+b.top+'px;width:'+w+'px;height:'+b.height+'px';
  document.body.appendChild(ov);muat(t);isiDiv(t);
  var a0=0,a1=kanan?-180:180;if(datang){a0=a1;a1=0}
  var org=kanan?'left center':'right center',last=null;
  for(var i=0;i<n;i++){var l=document.createElement('div');l.className='fb-lembar '+(kanan?'ka':'ki');l.style.transformOrigin=org;
    l.style.transform='rotateY('+a0+'deg)';l.style.zIndex=datang?i:n-i;ov.appendChild(l);
    last=l.animate([{transform:'rotateY('+a0+'deg)',filter:'brightness(1)'},{transform:'rotateY('+(a0+a1)/2+'deg)',filter:'brightness(.82)',offset:.5},{transform:'rotateY('+a1+'deg)',filter:'brightness(.96)'}],
      {duration:dur,delay:i*gap,easing:'cubic-bezier(.35,.05,.35,1)',fill:'both'});
    }
  try{siapSuara();var lama=((n-1)*gap+dur)/1000;if(sb2){var x=ac.createBufferSource(),g=ac.createGain();x.buffer=sb2;x.playbackRate.value=Math.max(.85,Math.min(1.2,.68/lama));g.gain.value=.16;x.connect(g);g.connect(ac.destination);x.start()}else if(sb)putar(0,undefined,.2)}catch(e){}
  setTimeout(function(){pf.turnToPage(t);idx=pf.getCurrentPageIndex();isiDiv(idx);tulis()},datang?0:(n-1)*gap+dur*.35);
  last.onfinish=function(){ov.style.transition='opacity .18s';ov.style.opacity='0';setTimeout(function(){ov.remove();sibuk=false;cm.classList.remove('gerak');jalan()},190)}}
function keHal(n){if(!pf||sibuk||lipat)return;n=Math.max(1,Math.min(N,n|0));var t=n-1;if(t===idx)return tulis();if(Math.abs(t-idx)>2&&!kurangGerak&&z===1&&blk&&Element.prototype.animate)return riffle(t);suara();muat(t);isiDiv(t);pf.turnToPage(t);idx=pf.getCurrentPageIndex();isiDiv(idx);tulis()}
window.__fbKe=function(n){keHal(n)};bk.onclick=function(){rtl?maju():mundur()};bn.onclick=function(){rtl?mundur():maju()};
no.addEventListener('focus',function(){no.value='';tahanBar=true});
no.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Enter')no.blur();else if(e.key==='Escape'){no.value='';no.blur()}});
no.addEventListener('blur',function(){tahanBar=false;var v=parseInt(no.value,10);no.value='';if(v)keHal(v);else tulis()});
document.addEventListener('keydown',function(e){if(e.target===no)return;if(e.key==='ArrowLeft')rtl?maju():mundur();else if(e.key==='ArrowRight')rtl?mundur():maju();
  else if(e.key==='+'||e.key==='=')setZ(z*1.4);else if(e.key==='-')setZ(z/1.4);else if(e.key==='Escape')bilah()});
document.addEventListener('contextmenu',function(e){e.preventDefault()});
document.addEventListener('dragstart',function(e){e.preventDefault()});
var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){var W=st.clientWidth,H=st.clientHeight,sp=duaHal(W,H);if(z===1||sp!==spread){z=1;ukur()}},150)});
/* daftar isi, penanda, tautan per halaman */
(function(){var T=[];try{T=JSON.parse(document.getElementById('toc').textContent)}catch(e){}
var PK='fbp:'+dir,pen=[];try{pen=JSON.parse(localStorage.getItem(PK))||[]}catch(e){}
function sv(){try{localStorage.setItem(PK,JSON.stringify(pen))}catch(e){}}
var bt=document.createElement('button'),bp=document.createElement('button');bt.type=bp.type='button';bt.id='dt';bp.id='pn';
bt.innerHTML='<svg viewBox="0 0 20 20"><path d="M3 4h2.2v2.2H3zm4.2.1h10v2H7.2zM3 8.9h2.2v2.2H3zm4.2.1h10v2H7.2zM3 13.8h2.2V16H3zm4.2.1h10v2H7.2z"/></svg>';
bp.innerHTML='<svg viewBox="0 0 20 20"><path d="M5.5 2.5h9v15L10 13.8l-4.5 3.7z"/></svg>';
bt.setAttribute('aria-label','Daftar isi');bp.setAttribute('aria-label','Tandai halaman ini');
bar.insertBefore(bt,ns);bar.insertBefore(bp,ns.nextSibling);
var P=document.createElement('div');P.className='fb-panel'+(rtl?' rtl':'');
P.innerHTML='<div class="fp-tab"><button type="button" data-t="isi">Daftar Isi</button><button type="button" data-t="pen">Penanda</button></div>'+
 '<input class="fp-cari" type="search" placeholder="Cari judul…" aria-label="Cari judul"><div class="fp-isi"></div>'+
 '<button type="button" class="fp-salin">Salin tautan halaman ini</button>';
document.body.appendChild(P);
var tab='isi',ci=P.querySelector('.fp-cari'),box=P.querySelector('.fp-isi'),sl=P.querySelector('.fp-salin');
if(!T.length){tab='pen';P.querySelector('[data-t=isi]').style.display='none';bt.setAttribute('aria-label','Penanda')}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function norm(t){return String(t).toLowerCase().replace(/[ً-ٰٟۖ-ۭـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[‘’'`]/g,'')}
function bab(n){var b=null;for(var i=0;i<T.length;i++){if(T[i][1]<=n)b=T[i];else break}return b}
function isi(){P.querySelectorAll('.fp-tab button').forEach(function(b){b.classList.toggle('on',b.dataset.t===tab)});
 ci.style.display=tab==='isi'&&T.length>25?'':'none';var h='';
 if(tab==='isi'){var q=norm(ci.value.trim()),k=bab(cur[cur.length-1]);
  T.forEach(function(x){if(q&&norm(x[0]).indexOf(q)<0)return;h+='<a href="#hal-'+x[1]+'" data-p="'+x[1]+'" class="l'+(x[2]||0)+(x===k&&!q?' kini':'')+'"><span>'+esc(x[0])+'</span><b>'+x[1]+'</b></a>'});
  if(!h)h='<p class="fp-kosong">'+(T.length?'Judul tidak ditemukan.':'Daftar isi belum tersedia.')+'</p>'}
 else{pen.slice().sort(function(a,b){return a-b}).forEach(function(n){var b=bab(n);
  h+='<a href="#hal-'+n+'" data-p="'+n+'" class="l0"><span>Halaman '+n+(b?' <i>'+esc(b[0])+'</i>':'')+'</span><button type="button" data-h="'+n+'" aria-label="Hapus penanda">×</button></a>'});
  if(!h)h='<p class="fp-kosong">Belum ada penanda. Ketuk ikon pita di kanan atas buku untuk menandai halaman yang sedang dibaca.</p>'}
 box.innerHTML=h;var k=box.querySelector('.kini');if(k)k.scrollIntoView({block:'center'})}
function buka(t){tab=t||tab;P.classList.add('buka');tahanBar=true;bilah(true);isi()}
function tutup(){P.classList.remove('buka');tahanBar=false;ci.blur()}
bt.addEventListener('click',function(e){e.stopPropagation();P.classList.contains('buka')&&tab==='isi'?tutup():buka('isi')});
bp.addEventListener('click',function(e){e.stopPropagation();var n=cur[0],i=-1;cur.forEach(function(x){if(i<0)i=pen.indexOf(x)});
 if(i>=0)pen.splice(i,1);else pen.push(n);sv();fbTulis();if(P.classList.contains('buka'))isi()});
P.querySelectorAll('.fp-tab button').forEach(function(b){b.onclick=function(){tab=b.dataset.t;isi()}});
ci.addEventListener('input',isi);ci.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape')tutup()});
box.addEventListener('click',function(e){e.preventDefault();var d=e.target.closest('[data-h]');
 if(d){pen.splice(pen.indexOf(+d.dataset.h),1);sv();fbTulis();isi();return}
 var a=e.target.closest('a[data-p]');if(a){tutup();keHal(+a.dataset.p)}});
sl.onclick=function(){var u=location.href.split('#')[0]+'#hal-'+cur[0];
 var ok=function(){sl.textContent='Tautan tersalin ✓';setTimeout(function(){sl.textContent='Salin tautan halaman ini'},1800)};
 try{navigator.clipboard.writeText(u).then(ok,function(){prompt('Salin tautan:',u)})}catch(x){prompt('Salin tautan:',u)}};
document.addEventListener('pointerdown',function(e){if(!P.classList.contains('buka'))return;
 if(e.target.closest('.fb-panel')||e.target.closest('.fb-bar'))return;tutup();e.stopPropagation()},true);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&P.classList.contains('buka'))tutup()});
window.addEventListener('hashchange',function(){var h=/hal-(\d+)/.exec(location.hash);if(h&&+h[1]!==cur[0]&&cur.indexOf(+h[1])<0)keHal(+h[1])});
window.fbTulis=function(){var m=cur.some(function(x){return pen.indexOf(x)>=0});bp.classList.toggle('on',m);bp.setAttribute('aria-label',m?'Hapus penanda halaman ini':'Tandai halaman ini')};
})();
/* tombol layar penuh di samping keterangan halaman */
(function(){var d=document,de=d.documentElement,rq=de.requestFullscreen||de.webkitRequestFullscreen,ex=d.exitFullscreen||d.webkitExitFullscreen;
 if(!rq||!(d.fullscreenEnabled||d.webkitFullscreenEnabled))return;
 var b=d.createElement('button');b.type='button';b.id='fs';bar.appendChild(b);
 var MASUK='<svg viewBox="0 0 20 20"><path d="M3 8V3h5v2H5v3zm9-5h5v5h-2V5h-3zM3 12h2v3h3v2H3zm12 0h2v5h-5v-2h3z"/></svg>',
     KELUAR='<svg viewBox="0 0 20 20"><path d="M6 3h2v5H3V6h3zm6 0h2v3h3v2h-5zM3 12h5v5H6v-3H3zm9 0h5v2h-3v3h-2z"/></svg>';
 function el(){return d.fullscreenElement||d.webkitFullscreenElement}
 function ikon(){var f=!!el();b.innerHTML=f?KELUAR:MASUK;b.setAttribute('aria-label',f?'Keluar layar penuh':'Layar penuh');b.title=b.getAttribute('aria-label')}
 b.addEventListener('click',function(e){e.stopPropagation();try{el()?ex.call(d):rq.call(de)}catch(x){}});
 d.addEventListener('fullscreenchange',ikon);d.addEventListener('webkitfullscreenchange',ikon);ikon()})();
ukur();
})();

/* jam dinding di gambar latar: jarum mengikuti waktu sebenarnya */
(function(){var NS='http://www.w3.org/2000/svg',X=1565,Y=584;
var sv=document.createElementNS(NS,'svg');sv.setAttribute('class','fb-jam');sv.setAttribute('viewBox','0 0 1672 941');sv.setAttribute('aria-hidden','true');
function jarum(d,f){var e=document.createElementNS(NS,'path');e.setAttribute('d',d);e.setAttribute('fill',f);return e}
var H='M'+(X-2)+' '+(Y+7)+'L'+(X-1.1)+' '+(Y-36)+'L'+(X+1.1)+' '+(Y-36)+'L'+(X+2)+' '+(Y+7)+'Z',
    M='M'+(X-1.6)+' '+(Y+8)+'L'+(X-.8)+' '+(Y-52)+'L'+(X+.8)+' '+(Y-52)+'L'+(X+1.6)+' '+(Y+8)+'Z',
    S='M'+(X-.55)+' '+(Y+11)+'L'+(X-.35)+' '+(Y-46)+'L'+(X+.35)+' '+(Y-46)+'L'+(X+.55)+' '+(Y+11)+'Z';
function grup(c1,c2,c3){var g=document.createElementNS(NS,'g'),a=jarum(H,c1),b=jarum(M,c1),c=jarum(S,c2),o=document.createElementNS(NS,'circle');
 o.setAttribute('cx',X);o.setAttribute('cy',Y);o.setAttribute('r',3.6);o.setAttribute('fill',c1);g.appendChild(a);g.appendChild(b);g.appendChild(c);g.appendChild(o);
 if(c3){var t=document.createElementNS(NS,'circle');t.setAttribute('cx',X);t.setAttribute('cy',Y);t.setAttribute('r',1.4);t.setAttribute('fill',c3);g.appendChild(t)}return[g,a,b,c]}
var bay=grup('rgba(60,35,10,.22)','rgba(60,35,10,.16)'),utm=grup('#1b1b1b','#9a7a3a','#c9a75a');
bay[0].setAttribute('transform','translate(1.6 2.2)');sv.appendChild(bay[0]);sv.appendChild(utm[0]);document.body.insertBefore(sv,document.body.firstChild);
var hp=window.matchMedia('(max-width:760px)');function pas(){sv.setAttribute('preserveAspectRatio',(hp.matches?'xMin':'xMid')+'YMid slice')}pas();
if(hp.addEventListener)hp.addEventListener('change',pas);
function putar(e,d){e.setAttribute('transform','rotate('+d.toFixed(2)+' '+X+' '+Y+')')}
function detik(){var n=new Date(),s=n.getSeconds()+n.getMilliseconds()/1000,m=n.getMinutes()+s/60,h=(n.getHours()%12)+m/60;
 [bay,utm].forEach(function(g){putar(g[1],h*30);putar(g[2],m*6);putar(g[3],Math.floor(s)*6)})}
detik();setInterval(function(){if(!document.hidden)detik()},1000);
document.addEventListener('visibilitychange',detik)})();

/* revisi: tutorial menu flipbook — tema kertas kuno (perkamen, tinta, tepi kasar), per kelompok, sekali saja */
(function(){var d=document,KEY='pd-tur-fb4';try{if(localStorage.getItem(KEY))return}catch(e){return}
var G=[['MEMBALIK HALAMAN','Ketuk atau geser sisi kitab, atau tekan tombol segitiga emas.',[['#kb','BALIK','Halaman sebelah'],['#kn','BALIK','Halaman sebelah']]],
['NAVIGASI','Pindah cepat ke bagian yang dituju.',[['#dt','DAFTAR ISI','Lompat ke bab'],['#pn','PENANDA','Tandai halaman'],['#fs|.fb-no','HALAMAN','Layar penuh · ketuk nomor untuk lompat']]],
['MUSIK & WAKTU','Ketuk di luar kitab untuk memunculkan atau menyembunyikan tombol.',[['#mu','MUSIK','Nyala / mati'],['#wk','WAKTU','Lama belajar']]]],gi=0,S=G[0][2];
var NS='http://www.w3.org/2000/svg';
function ada(q){var L=d.querySelectorAll(q);for(var i=0;i<L.length;i++){var b=L[i].getBoundingClientRect(),cs=getComputedStyle(L[i]);if(b.width&&b.height&&cs.visibility!=='hidden'&&cs.display!=='none'&&b.right>0&&b.left<innerWidth)return L[i]}return null}
function lu(a,b){var ox=Math.min(a.x+a.w,b.x+b.w+6)-Math.max(a.x,b.x-6),oy=Math.min(a.y+a.h,b.y+b.h+6)-Math.max(a.y,b.y-6);return ox>0&&oy>0?ox*oy*10:0}
function tabrak(a,b,g){return a.x<b.x+b.w+g&&b.x<a.x+a.w+g&&a.y<b.y+b.h+g&&b.y<a.y+a.h+g}
function mulai(){if(!d.getElementById('t8font')){var lk=d.createElement('link');lk.id='t8font';lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap';d.head.appendChild(lk)}var bar=d.getElementById('bar');if(bar)bar.classList.remove('sembunyi');
 var o=d.createElement('div');o.className='tur8';o.setAttribute('role','dialog');o.setAttribute('aria-label','Petunjuk');
 o.innerHTML='<svg class="t8-svg" aria-hidden="true"><defs><filter id="t8tepi" x="-6%" y="-10%" width="112%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="7"/><feDisplacementMap in="SourceGraphic" scale="8" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="t8tinta" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter><mask id="t8m"><rect width="100%" height="100%" fill="#fff"/><g class="t8-lb"></g></mask></defs><rect class="t8-gelap" width="100%" height="100%" mask="url(#t8m)"/><g class="t8-gr"></g></svg><div class="t8-isi"></div>'+
  '<div class="t8-box t8-pusat"><b></b><p></p><div class="t8-bw"><span class="t8-lw">Lewati</span><span class="t8-no"></span><span class="t8-mulai"></span></div></div>';
 d.body.appendChild(o);var isi=o.querySelector('.t8-isi'),lb=o.querySelector('.t8-lb'),gr=o.querySelector('.t8-gr'),pu=o.querySelector('.t8-pusat');
 function selesai(){try{localStorage.setItem(KEY,'1')}catch(e){}o.classList.add('pergi');setTimeout(function(){o.remove()},260);removeEventListener('resize',atur)}
 function isiPusat(){var g=G[gi];pu.querySelector('b').textContent='❦ '+g[0]+' ❦';pu.querySelector('p').textContent=g[1];pu.querySelector('.t8-no').textContent=(gi+1)+'/'+G.length;pu.querySelector('.t8-mulai').textContent=gi===G.length-1?'Mulai Membaca':'Lanjut ›';pu.style.animation='none';void pu.offsetWidth;pu.style.animation=''}
 function lanjut(){do{gi++}while(gi<G.length&&!G[gi][2].some(function(x){return x[0].split('|').some(ada)}));if(gi>=G.length)return selesai();S=G[gi][2];isiPusat();atur()}
 function atur(){var W=innerWidth,H=innerHeight,kc=W<560||H<460,P=[],T=[];isi.innerHTML='';lb.innerHTML='';gr.innerHTML='';o.classList.toggle('kecil',kc);
  S.forEach(function(x){var R=null;x[0].split('|').forEach(function(q){var el=ada(q);if(!el)return;var r=el.getBoundingClientRect();R=R?{left:Math.min(R.left,r.left),top:Math.min(R.top,r.top),right:Math.max(R.right,r.right),bottom:Math.max(R.bottom,r.bottom)}:{left:r.left,top:r.top,right:r.right,bottom:r.bottom}});if(R){R.width=R.right-R.left;R.height=R.bottom-R.top;T.push([x,R])}});
  T.forEach(function(t){var r=t[1],p=6;P.push({x:r.left-p,y:r.top-p,w:r.width+2*p,h:r.height+2*p})});
  var sel=[];
  T.forEach(function(t,i){var x=t[0],r=t[1],b=d.createElement('div');b.className='t8-box t8-lbl';b.innerHTML='<b>'+x[1]+'</b>'+'<span>'+x[2]+'</span>';isi.appendChild(b);
   var w=b.offsetWidth,h=b.offsetHeight,g=kc?14:22,cx=r.left+r.width/2,cy=r.top+r.height/2,kiri=cx<W/2,C=[];
   var sisi=[kiri?r.right+g:r.left-g-w,cy-h/2],atas=[cx-w/2,r.top-g-h],bawah=[cx-w/2,r.bottom+g],luar=[kiri?r.left-g-w:r.right+g,cy-h/2];
   (r.top>H*.8?[atas,sisi,bawah,luar]:r.bottom<H*.2?[sisi,bawah,atas,luar]:[sisi,atas,bawah,luar]).forEach(function(c){[0,1,-1,2,-2,3,-3,4,-4].forEach(function(s){C.push([c[0],c[1]+s*(h*.55)])})});
   var pilih=null,bs=1e12;for(var j=0;j<C.length;j++){var q={x:Math.round(C[j][0]),y:Math.round(C[j][1]),w:w,h:h};if(q.x<4||q.y<4||q.x+w>W-4||q.y+h>H-4)continue;var sk=P.reduce(function(t,z){return t+lu(q,z)*3},0)+sel.reduce(function(t,z){return t+lu(q,z)},0)+j;if(sk<bs){bs=sk;pilih=q}if(sk===j)break}
   if(!pilih)pilih={x:Math.max(4,Math.min(W-w-4,Math.round(sisi[0]))),y:Math.max(4,Math.min(H-h-4,Math.round(sisi[1]))),w:w,h:h};
   sel.push(pilih);b.style.left=pilih.x+'px';b.style.top=pilih.y+'px';b.style.animationDelay=(i*60)+'ms';
   var lx=Math.max(pilih.x,Math.min(pilih.x+w,cx)),ly=Math.max(pilih.y,Math.min(pilih.y+h,cy)),ex=Math.max(r.left-6,Math.min(r.right+6,lx)),ey=Math.max(r.top-6,Math.min(r.bottom+6,ly));
   if(Math.hypot(ex-lx,ey-ly)>4){var l=d.createElementNS(NS,'line');l.setAttribute('x1',lx);l.setAttribute('y1',ly);l.setAttribute('x2',ex);l.setAttribute('y2',ey);l.setAttribute('class','t8-garis');gr.appendChild(l)}});
  P.forEach(function(z){var m=d.createElementNS(NS,'rect');m.setAttribute('x',z.x);m.setAttribute('y',z.y);m.setAttribute('width',z.w);m.setAttribute('height',z.h);m.setAttribute('fill','#000');lb.appendChild(m);
   var f=m.cloneNode();f.removeAttribute('fill');f.setAttribute('class','t8-bingkai');gr.appendChild(f)});
  /* kotak petunjuk: posisi kosong terdekat ke tengah layar */
  var pw=Math.min(kc?250:330,W-24);pu.style.width=pw+'px';var ph=pu.offsetHeight,bk=d.getElementById('book'),br=bk?bk.getBoundingClientRect():{left:0,top:0,width:W,height:H},
   mx=br.left+br.width/2,my=br.top+br.height/2,best=null,bs=1e9;
  for(var yy=8;yy+ph<=H-8;yy+=6)for(var xx=8;xx+pw<=W-8;xx+=12){var q={x:xx,y:yy,w:pw,h:ph},n=P.concat(sel).reduce(function(t,z){var ox=Math.min(q.x+q.w,z.x+z.w+8)-Math.max(q.x,z.x-8),oy=Math.min(q.y+q.h,z.y+z.h+8)-Math.max(q.y,z.y-8);return t+(ox>0&&oy>0?ox*oy:0)},0),s=n*100+Math.hypot(xx+pw/2-mx,yy+ph/2-my);if(s<bs){bs=s;best=q}}
  if(!best)best={x:(W-pw)/2,y:(H-ph)/2};pu.style.left=best.x+'px';pu.style.top=best.y+'px'}
 o.addEventListener('pointerdown',function(e){e.stopPropagation()});o.addEventListener('pointerup',function(e){e.stopPropagation()});
 o.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();if(e.target.closest('.t8-lw'))return selesai();lanjut()});
 d.addEventListener('keydown',function f(e){if(!o.isConnected){d.removeEventListener('keydown',f,true);return}e.stopPropagation();e.preventDefault();if(e.key==='Escape')selesai();else lanjut()},true);
 addEventListener('resize',atur);isiPusat();atur();[300,700,1300].forEach(function(t){setTimeout(function(){if(o.isConnected)atur()},t)});requestAnimationFrame(function(){o.classList.add('muncul')})}
function tunggu(){if(d.readyState!=='complete')return addEventListener('load',function(){setTimeout(mulai,900)});setTimeout(mulai,900)}tunggu()})();