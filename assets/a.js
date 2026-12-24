/* Pustaka Digital Nurul Hikmah — skrip tema (rombak 2026-11) */
/* revisi 78: di dalam bingkai musik, riwayat (pushState/replaceState/back) diteruskan ke jendela utama agar tombol Kembali browser berurutan */
(function(){var t=null;try{if(window.top!==window&&window.top.__pdNav)t=window.top}catch(e){}if(!t)return;
var H=history,P=History.prototype;
H.pushState=function(s,x,u){P.replaceState.call(H,s,x,u);t.__pdNav(0,location.href)};
H.replaceState=function(s,x,u){P.replaceState.call(H,s,x,u);t.__pdNav(1,location.href)};
H.back=function(){t.history.back()};H.forward=function(){t.history.forward()};H.go=function(n){t.history.go(n)};})();
(function(){
var CFG={
  mutiara:{'Ilmu Nahwu':'Ilmu nahwu adalah ilmu alat; dengannya segala ilmu pengetahuan yang berbahasa Arab dapat dipahami.'},
  prefixPenulis:'Penulis:',
  khusus:['Pilihan','Populer']
};
function $(s,c){return (c||document).querySelector(s)}
function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function parseLabels(arr){var p='',k='';arr.forEach(function(l){l=String(l).trim();if(l.indexOf(CFG.prefixPenulis)===0){if(!p)p=l.slice(CFG.prefixPenulis.length).trim()}else if(CFG.khusus.indexOf(l)<0&&!k)k=l});return{penulis:p,kategori:k}}
function labelUrl(l){return '/search/label/'+encodeURIComponent(l)}
var STORE={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function slugDasar(u){return(u||'').replace(/\.html$/,'').replace(/\/$/,'').split('/').pop().replace(/-(arab|terjemah|tahqiq|jilid-\d+)$/,'')}
function infoEdisi(p){
  var u=p.url||'',t=p.t||'';
  if(/\/al-quran$/i.test(u)||/Al-Qur[’']an/i.test(t))return{k:'arab',l:'Mushaf'};
  if(/\bTahqiq\b/i.test(t))return{k:'arab',l:'Tahqiq'};
  if(/\bJawi\b/i.test(t))return{k:'arab',l:'Jawi'};
  if(/\bArab\b/i.test(t)||/-arab(\.html)?$/i.test(u))return{k:'arab',l:'Arab'};
  return{k:'terjemah',l:'Terjemah'};
}
function cardHTML(p){
  var ed=infoEdisi(p),cov=p.img?'<img src="'+esc(p.img)+'" alt="'+esc(p.t)+'" loading="lazy">':'<span class="fake">'+esc(p.t)+'</span>';
  return '<a class="card'+(p.rw?' card-rw':'')+'" href="'+esc(p.url)+'"><span class="cover">'+cov+(p.rw?'<i class="rw">'+esc(p.rw)+'</i>':'')+'<em class="ed-b ed-'+ed.k+'">'+esc(ed.l)+'</em></span><h3>'+esc(p.t)+'</h3>'+(p.penulis?'<p class="by">'+esc(p.penulis)+'</p>':'')+(p.kategori?'<span class="tag">'+esc(p.kategori)+'</span>':'')+'</a>';
}
function kosong(t){return '<div class="kosong">'+t+'</div>'}
function skel(n){return new Array(n+1).join('<i class="skel"></i>')}

/* ===== Data kitab (feed.js) ===== */
var cache=null,antre=[];
function semua(cb){
  if(cache)return cb(cache);antre.push(cb);if(antre.length>1)return;
  var fn='kbFeed',s=document.createElement('script');
  window[fn]=function(d){
    cache=((d.feed&&d.feed.entry)||[]).map(function(e){
      var url='';(e.link||[]).forEach(function(l){if(l.rel==='alternate')url=l.href});
      var labels=(e.category||[]).map(function(c){return c.term}),L=parseLabels(labels);
      var img=e.media$thumbnail?e.media$thumbnail.url:'';
      img=img.replace(/\/s72(-c)?\//,'/w300-h400-c/').replace(/=s72(-c)?$/,'=w300-h400-c');
      return{t:e.title.$t,url:url,labels:labels,img:img,penulis:L.penulis,kategori:L.kategori};
    });selesai();
  };
  s.onerror=function(){cache=[];selesai()};
  s.src='/feed.js?v='+Math.floor(Date.now()/6e5)+'&alt=json-in-script&max-results=500&callback='+fn;document.body.appendChild(s);
  function selesai(){antre.forEach(function(f){f(cache)});antre=[]}
}

/* ===== Kepala ===== */
var top=$('.top');
if(top&&document.body.classList.contains('over')){var g=function(){top.classList.toggle('gulir',window.pageYOffset>Math.min(260,window.innerHeight*.35))};g();window.addEventListener('scroll',g,{passive:true})}
var y=$('#thn');if(y)y.textContent=new Date().getFullYear();
var nav=$('#nav'),bm=$('#btnMenu');
var nd=null;if(bm&&nav){nd=document.createElement('div');nd.className='nav-drop';nd.id='navDrop';nd.innerHTML=nav.innerHTML;var hb=$('.top .hd-baca');if(hb){var c=hb.cloneNode(true);nd.appendChild(c)}bm.parentNode.appendChild(nd);nd.addEventListener('click',function(e){if(e.target.closest('a'))nd.classList.remove('open')});bm.onclick=function(e){e.stopPropagation();nd.classList.toggle('open')};document.addEventListener('click',function(e){if(!nd.contains(e.target))nd.classList.remove('open')})}
var P=location.pathname.replace(/\.html$/,''),act='';
if(P==='/'||P==='/index')act='home';else if(P.indexOf('/search/label/Penulis')===0)act='penulis';else if(P.indexOf('/p/daftar-kitab')===0||P.indexOf('/p/peta-ilmu')===0||P.indexOf('/search')===0||/^\/\d{4}\//.test(P))act='daftar';else if(P.indexOf('/p/penulis')===0)act='penulis';else if(P.indexOf('/p/tentang')===0)act='tentang';else if(P.indexOf('/p/donasi')===0)act='donasi';else if(P.indexOf('/p/kontak')===0)act='kontak';
$$('#nav a,#navDrop a').forEach(function(a){if(a.getAttribute('data-nav')===act)a.classList.add('on')});

/* ===== Katalog di beranda ===== */
var bk=$('#beranda-kitab');
if(bk){bk.innerHTML='<div class="grid">'+skel(6)+'</div>';
  semua(function(all){$('.grid',bk).innerHTML=all.length?all.slice(0,12).map(cardHTML).join(''):kosong('Koleksi sedang disiapkan.')})}

/* revisi: kitab yang terakhir dibaca tampil paling depan di Koleksi, lalu Favorit, lalu yang paling sering dibaca (login atau belum; data di perangkat, tersinkron bila login) */
function urutBaca(all){var LS;try{LS=localStorage}catch(e){return all}
  var jl=function(h){try{h=new URL(h,location.origin).pathname}catch(e){}return h.replace(/\.html$/,'').replace(/\/$/,'')};
  var idx={},nama={};all.forEach(function(p,i){var j=jl(p.url);idx[j]=i;nama[j.split('/').pop()]=j;delete p.rw});
  var skor={},fav={};for(var i=0;i<LS.length;i++){var k=LS.key(i),x;
    if(k.indexOf('fav:')===0){try{x=JSON.parse(LS.getItem(k))}catch(e){continue}if(x&&x.on&&idx[k.slice(4)]!=null)fav[k.slice(4)]=x.w||1;continue}
    if(k.indexOf('fbr:')!==0)continue;try{x=JSON.parse(LS.getItem(k))}catch(e){continue}if(!x)continue;
    var j=x.k&&idx[x.k]!=null?x.k:null;if(!j){var s=k.slice(4).split('/').pop(),c=[s,s.replace(/-terjemah$/,''),s.replace(/-arab$/,'')];for(var m=0;m<c.length&&!j;m++)if(nama[c[m]])j=nama[c[m]]}
    if(!j)continue;var o=skor[j]||(skor[j]={w:0,c:0});o.w=Math.max(o.w,x.w||0);o.c+=x.c||1}
  var ks=Object.keys(skor),fs=Object.keys(fav);if(!ks.length&&!fs.length)return all;
  var akhir=ks.length?ks.reduce(function(a,b){return skor[b].w>skor[a].w?b:a}):null,sudah={},depan=[];
  function taruh(j,l){if(sudah[j])return;sudah[j]=1;var p=all[idx[j]];p.rw=l;depan.push(p)}
  var Q='/2026/12/al-quran';if(idx[Q]!=null)taruh(Q,Q===akhir?'Terakhir dibaca':fav[Q]?'♥ Favorit':skor[Q]?(skor[Q].c>1?'Sering dibaca':'Pernah dibaca'):''); /* Al-Qur'an selalu pertama */
  if(akhir)taruh(akhir,'Terakhir dibaca');
  fs.sort(function(a,b){return fav[b]-fav[a]}).forEach(function(j){taruh(j,'♥ Favorit')});
  ks.sort(function(a,b){return(skor[b].c-skor[a].c)||(skor[b].w-skor[a].w)}).forEach(function(j){taruh(j,skor[j].c>1?'Sering dibaca':'Pernah dibaca')});
  return depan.concat(all.filter(function(p){return !sudah[jl(p.url)]}))}

/* revisi: tombol Favorit di halaman kitab */
(function(){var b=document.querySelector('.kh-bacaan');if(!b)return;var LS;try{LS=localStorage}catch(e){return}
  var jalur=location.pathname.replace(/\.html$/,'').replace(/\/$/,''),K='fav:'+jalur,h1=document.querySelector('h1');
  var t=document.createElement('button');t.type='button';t.className='kh-fav';b.insertBefore(t,b.querySelector('.kh-bagi'));
  function on(){try{var x=JSON.parse(LS.getItem(K));return !!(x&&x.on)}catch(e){return false}}
  function tulis(){var a=on();t.classList.toggle('on',a);t.setAttribute('aria-pressed',a);t.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20.3s-7.6-4.6-9.2-9.3C1.7 7.6 3.9 4.3 7.3 4.3c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.4 0 5.6 3.3 4.5 6.7-1.6 4.7-9.2 9.3-9.2 9.3z"/></svg><span>'+(a?'Tersimpan di Favorit':'Tambah ke Favorit')+'</span>'}
  t.onclick=function(){var a=!on();try{LS.setItem(K,JSON.stringify({on:a?1:0,w:Date.now(),t:h1?h1.textContent.trim():document.title}))}catch(e){}tulis();
    if(a&&window.pdAjak)pdAjak('Kitab ini tersimpan di Favorit pada perangkat ini.',true)};
  tulis()})();

/* revisi 100: tombol Lihat Pohon Kitab di halaman kitab yang sudah dipetakan */
(function(){var b=document.querySelector('.kh-bacaan');if(!b)return;
  var p=location.pathname.replace(/\.html$/,''),P=[[/\/matan-taqrib(?:-arab)?$/,'mt'],[/\/fathul-qarib(?:-tahqiq)?$/,'fq'],[/\/minhajut-thalibin(?:-jilid-\d+|-arab)?$/,'mn'],[/\/fathul-muin(?:-jilid-\d+|-arab)?$/,'fm'],[/\/kifayatul-awam(?:-arab)?$/,'ka']],kd='';
  for(var i=0;i<P.length;i++)if(P[i][0].test(p)){kd=P[i][1];break}
  if(!kd)return;
  var a=document.createElement('a');a.className='kh-pohon';a.href='/p/peta-ilmu?kitab='+kd;
  a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="19" r="2.1"/><circle cx="6" cy="7" r="2.1"/><circle cx="12" cy="5" r="2.1"/><circle cx="18" cy="7" r="2.1"/><path d="M12 16.9V7.1M12 13 6 9.1M12 13l6-3.9"/></svg><span>Lihat Pohon Kitab</span>';
  b.insertBefore(a,b.querySelector('.kh-fav')||b.querySelector('.kh-bagi'))})();

/* revisi: ajakan login yang lembut (tidak di awal) — hanya bila sudah ada riwayat/favorit di perangkat, paling sering sekali seminggu */
(function(){var LS,d=document;try{LS=localStorage}catch(e){return}
  function masuk(){try{var u=LS.getItem('pd-user');return !!u&&u!=='null'}catch(e){return false}}
  function adaData(){for(var i=0;i<LS.length;i++){var k=LS.key(i);if(/^(fbr|fav):/.test(k))return true}return false}
  window.pdAjak=function(judul,paksa){if(masuk()||/^\/p\/login/.test(location.pathname)||d.querySelector('.pd-ajak'))return;
    var tg=+LS.getItem('pd-ajak')||0;if(!paksa&&Date.now()-tg<7*864e5)return;if(paksa&&Date.now()-tg<864e5)return;
    var c=d.createElement('div');c.className='pd-ajak';c.setAttribute('role','dialog');
    c.innerHTML='<b>'+judul+'</b><p>Masuk dengan akun Google agar riwayat baca, penanda, dan favorit aman dan bisa dilanjutkan di HP, laptop, maupun aplikasi.</p><div><a class="hb hb-1" href="/p/login">Masuk dengan Google</a><button type="button">Nanti saja</button></div>';
    d.body.appendChild(c);requestAnimationFrame(function(){c.classList.add('on')});
    function tutup(){try{LS.setItem('pd-ajak',Date.now())}catch(e){}c.classList.remove('on');setTimeout(function(){c.remove()},350)}
    c.querySelector('button').onclick=tutup;c.querySelector('a').addEventListener('click',function(){try{LS.setItem('pd-ajak',Date.now())}catch(e){}})};
  if(!masuk()&&adaData())setTimeout(function(){pdAjak('Riwayat baca Anda tersimpan di perangkat ini.')},5000)})();

/* ===== Koleksi kitab ===== */
var dk=$('#daftar-kitab');
if(dk){
  var isHome=document.body.classList.contains('home');
  function isIhya(p){return /\/ihya-/.test(p.url||'')}
  dk.innerHTML='<div class="kb-sering" style="display:none"><div class="kb-kep"><h3>Sering Dibaca</h3></div><p class="kb-sub">Terakhir dibuka, favorit, dan paling sering dibaca.</p><div class="grid kb-strip"></div></div><div class="kb-kep kb-semua" style="display:none"><h3>Semua Kitab</h3></div><div class="tools"><label class="cari"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" aria-label="Saring koleksi" placeholder="Saring judul atau pengarang"></label><div class="ed-tabs" role="tablist" aria-label="Saring edisi"><button class="ed-tab on" data-ed="" type="button">Semua Edisi</button><button class="ed-tab" data-ed="terjemah" type="button">Terjemah</button><button class="ed-tab" data-ed="arab" type="button">Arab / Tahqiq</button></div><div class="chips"></div></div><div class="grid kb-utama">'+(dk.querySelector('.grid')?dk.querySelector('.grid').innerHTML:skel(4))+'</div><div class="ihya-rak" style="display:none"></div>';
  semua(function(all){
    var kat=[];all.forEach(function(p){if(p.kategori&&kat.indexOf(p.kategori)<0)kat.push(p.kategori)});
    var pilih='',edPilih='',ihyaBuka=false,inp=$('input',dk),g=$('.kb-utama',dk),rak=$('.ihya-rak',dk),ch=$('.chips',dk),edT=$('.ed-tabs',dk);
    if(isHome&&all.length){var hm=$('#koleksi .h-more a');if(hm)hm.textContent='Jelajahi Semua '+all.length+' Kitab →'}
    if(kat.length>1){var nk={};all.forEach(function(p){nk[p.kategori]=(nk[p.kategori]||0)+1});ch.innerHTML=['Semua'].concat(kat).map(function(k,i){return '<button class="chip'+(i?'':' on')+'" data-k="'+(i?esc(k):'')+'" type="button">'+esc(i?k.replace(/^Ilmu /,''):k)+'<i>'+(i?nk[k]:all.length)+'</i></button>'}).join('')}else ch.remove();
    var q0=new URLSearchParams(location.search).get('q');if(q0)inp.value=q0;
    function tampil(){var q=inp.value.toLowerCase().trim();
      var sr=urutBaca(all.slice()).filter(function(p){return p.rw}).slice(0,6),ks=$('.kb-sering',dk),ka=$('.kb-semua',dk);
      $('.kb-strip',dk).innerHTML=sr.map(cardHTML).join('');ks.style.display=ka.style.display=sr.length?'':'none';
      if(ch&&ch.parentNode){
        var basisEd=all.filter(function(p){return !edPilih||infoEdisi(p).k===edPilih});
        var nkEd={};basisEd.forEach(function(p){if(p.kategori)nkEd[p.kategori]=(nkEd[p.kategori]||0)+1});
        if(pilih&&!nkEd[pilih]){pilih='';$$('.chip',ch).forEach(function(x,i){x.classList.toggle('on',i===0)})}
        $$('.chip',ch).forEach(function(c){
          var dkCat=c.getAttribute('data-k'),jml=dkCat?(nkEd[dkCat]||0):basisEd.length;
          var ic=$('i',c);if(ic)ic.textContent=jml;
          c.style.display=dkCat&&!jml?'none':'';
        });
      }
      function cocok(p){return(!pilih||p.kategori===pilih)&&(!edPilih||infoEdisi(p).k===edPilih)&&(!q||(p.t+' '+p.penulis+' '+p.kategori).toLowerCase().indexOf(q)>=0)}
      var r=all.filter(cocok);
      if(isHome){
        var ihyaR=r.filter(isIhya),nonIhya=r.filter(function(p){return !isIhya(p)});
        var tampilUtama;
        if(!edPilih){
          var grup={},urutan=[];
          nonIhya.forEach(function(p){
            var k=slugDasar(p.url),sc=(infoEdisi(p).k==='terjemah'?0:1)+(/-jilid-[2-9]/.test(p.url||'')?2:0);
            if(!grup[k]){grup[k]={p:p,s:sc};urutan.push(k)}
            else if(sc<grup[k].s)grup[k]={p:p,s:sc};
          });
          tampilUtama=urutan.map(function(k){return grup[k].p}).slice(0,15);
        }else{
          var src=nonIhya;
          if(src.length>15){
            var gj={},uj=[];
            src.forEach(function(p){
              var k=(p.url||'').replace(/\.html$/,'').replace(/\/$/,'').split('/').pop().replace(/-jilid-\d+/,''),sc=/-jilid-[2-9]/.test(p.url||'')?1:0;
              if(!gj[k]){gj[k]={p:p,s:sc};uj.push(k)}
              else if(sc<gj[k].s)gj[k]={p:p,s:sc};
            });
            src=uj.map(function(k){return gj[k].p});
          }
          tampilUtama=src.slice(0,15);
        }
        if(!tampilUtama.length&&ihyaR.length)tampilUtama=ihyaR.slice(0,10);
        g.innerHTML=r.length?tampilUtama.map(function(p){return cardHTML(Object.assign({},p,{rw:''}))}).join(''):kosong(all.length?'Tidak ada kitab yang sesuai dengan pencarian Anda.':'Koleksi sedang disiapkan.');
        if(ihyaR.length>0&&nonIhya.length>0){
          rak.style.display='';
          rak.classList.toggle('buka',ihyaBuka);
          rak.innerHTML='<div class="ihya-head"><div class="ihya-covs" aria-hidden="true"><img src="/assets/sampul-ihya-kitab-al-ilm-v3.webp" alt="" width="56" height="84" loading="lazy"><img src="/assets/sampul-ihya-qawaid-al-aqaid.webp" alt="" width="56" height="84" loading="lazy"><img src="/assets/sampul-ihya-ajaib-al-qalb.webp" alt="" width="56" height="84" loading="lazy"></div><div class="ihya-txt"><span class="ihya-pil">Seri Lengkap · Imam al-Ghazali</span><h3>Seri Ihya’ ‘Ulumiddin</h3><p>40 kitab modular (Ibadah, Adat, Muhlikat, Munjiyat) — tersedia dalam edisi Terjemah dan Arab berharakat.</p></div><button type="button" class="ihya-btn" aria-expanded="'+(ihyaBuka?'true':'false')+'"><span>'+(ihyaBuka?'Tutup Rak Ihya’':'Lihat '+ihyaR.length+' Kitab Ihya’')+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div><div class="ihya-isi"><div class="grid">'+ihyaR.map(function(p){return cardHTML(Object.assign({},p,{rw:''}))}).join('')+'</div></div>';
          var ib=$('.ihya-btn',rak);
          if(ib)ib.onclick=function(){ihyaBuka=!ihyaBuka;rak.classList.toggle('buka',ihyaBuka);ib.setAttribute('aria-expanded',ihyaBuka?'true':'false');$('span',ib).textContent=ihyaBuka?'Tutup Rak Ihya’':'Lihat '+ihyaR.length+' Kitab Ihya’'};
        }else{
          rak.style.display='none';
        }
      }else{
        rak.style.display='none';
        g.innerHTML=r.length?r.map(function(p){return cardHTML(Object.assign({},p,{rw:''}))}).join(''):kosong(all.length?'Tidak ada kitab yang sesuai dengan pencarian Anda.':'Koleksi sedang disiapkan.');
      }
    }
    if(edT)edT.onclick=function(e){var b=e.target.closest('.ed-tab');if(!b)return;$$('.ed-tab',edT).forEach(function(x){x.classList.remove('on')});b.classList.add('on');edPilih=b.getAttribute('data-ed')||'';tampil()};
    ch.onclick=function(e){var b=e.target.closest('.chip');if(!b)return;$$('.chip',ch).forEach(function(x){x.classList.remove('on')});b.classList.add('on');pilih=b.getAttribute('data-k');tampil()};
    inp.oninput=tampil;tampil();window.pdKoleksi=tampil;
  });
}

/* ===== Hasil pencarian & label ===== */
var hc=$('#hasil-cari');
if(hc){
  var m=location.pathname.match(/\/search\/label\/([^?#]+)/),lab=m?decodeURIComponent(m[1]).replace(/\.html$/,''):'',q=(new URLSearchParams(location.search).get('q')||'').trim();
  var h1=$('.pg-head h1'),sm=$('.pg-head small'),ps=$('.pg-head p');
  if(lab){var pen=lab.indexOf(CFG.prefixPenulis)===0;sm.textContent=pen?'Karya Pengarang':'Kategori';h1.textContent=pen?lab.slice(CFG.prefixPenulis.length).trim():lab;ps.textContent=pen?'Kitab-kitab karya pengarang ini yang tersedia di Pustaka Digital.':'Kitab dalam kategori ini.';document.title=h1.textContent+' – Pustaka Digital Nurul Hikmah'}
  else if(q){sm.textContent='Hasil Pencarian';h1.textContent='“'+q+'”';ps.textContent='';document.title='Cari: '+q+' – Pustaka Digital Nurul Hikmah'}
  hc.innerHTML='<div class="grid">'+skel(4)+'</div>';
  semua(function(all){
    var ql=q.toLowerCase();
    var r=all.filter(function(p){return lab?p.labels.indexOf(lab)>=0:!ql||(p.t+' '+p.penulis+' '+p.kategori+' '+p.labels.join(' ')).toLowerCase().indexOf(ql)>=0});
    if(q&&!lab)ps.textContent=r.length?r.length+' kitab ditemukan.':'';
    $('.grid',hc).innerHTML=r.length?r.map(cardHTML).join(''):kosong('Kitab yang Anda cari belum tersedia. <a href="/p/daftar-kitab" style="color:var(--g6);font-weight:600">Lihat seluruh koleksi</a>.');
    var nm=lab&&lab.indexOf(CFG.prefixPenulis)===0?lab.slice(CFG.prefixPenulis.length).trim():'',bi=nm&&window.ULAMA&&window.ULAMA[nm];
    if(bi){var d=document.createElement('section');d.className='bio-ulama pg-prose';d.innerHTML='<h2>'+esc(nm)+'</h2><p class="bio-nama">Nama lengkapnya <b>'+bi.nama+'</b><br><span>'+bi.hidup+'</span></p>'+bi.isi.map(function(t){return '<p>'+t+'</p>'}).join('');hc.appendChild(d)}
  });
}

/* ===== Penulis ===== */
var dp=$('#daftar-penulis');
if(dp){
  dp.innerHTML='<div class="plist"><i class="skel" style="aspect-ratio:auto;height:64px"></i></div>';
  semua(function(all){
    var c={};all.forEach(function(p){if(p.penulis)c[p.penulis]=(c[p.penulis]||0)+1});
    var n=Object.keys(c).sort(function(a,b){return c[b]-c[a]||a.localeCompare(b,'id')});
    $('.plist',dp).innerHTML=n.length?n.map(function(x){return '<a class="pitem" href="'+labelUrl(CFG.prefixPenulis+' '+x)+'"><b>'+esc(x)+'</b><span>'+c[x]+' kitab</span></a>'}).join(''):kosong('Data pengarang sedang disiapkan.');
  });
}

/* ===== Halaman kitab ===== */
/* revisi 90: kolom cari cepat di header (tombol kaca pembesar, / atau Ctrl+K) */
(function(){
  var btn=$$('[data-cari]');if(!btn.length)return;
  var ov=null,inp,list,sel=-1,hasil=[];
  function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[‘’'`ʿʾ\-]/g,'').replace(/\s+/g,' ').trim()}
  function bangun(){
    ov=document.createElement('div');ov.className='cr-tirai';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Cari kitab');
    ov.innerHTML='<div class="cr-kotak"><form class="cr-form" action="/search" method="get" role="search"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input name="q" type="search" autocomplete="off" placeholder="Cari judul kitab, pengarang, atau bidang ilmu" aria-label="Cari kitab"><button type="button" class="cr-tutup" aria-label="Tutup">Esc</button></form><div class="cr-isi"></div><div class="cr-kaki"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><a class="cr-semua" href="/p/daftar-kitab">Lihat seluruh koleksi</a></div></div>';
    document.body.appendChild(ov);
    inp=$('input',ov);list=$('.cr-isi',ov);if(matchMedia('(hover:none)').matches)$('.cr-tutup',ov).textContent='Tutup';
    ov.addEventListener('mousedown',function(e){if(e.target===ov)tutup()});
    $('.cr-tutup',ov).onclick=tutup;
    inp.addEventListener('input',cari);
    inp.addEventListener('keydown',function(e){
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();var a=$$('.cr-h',list);if(!a.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;a.forEach(function(x,i){x.classList.toggle('on',i===sel)});a[sel].scrollIntoView({block:'nearest'})}
      else if(e.key==='Enter'){var a2=$$('.cr-h',list);if(sel>=0&&a2[sel]){e.preventDefault();a2[sel].click()}}
    });
    $('.cr-form',ov).addEventListener('submit',function(e){var a=$$('.cr-h',list);if(a.length===1){e.preventDefault();a[0].click()}});
  }
  function baris(p){var cov=p.img?'<img src="'+esc(p.img)+'" alt="" loading="lazy">':'<i></i>';return '<a class="cr-h" href="'+esc(p.url)+'">'+cov+'<span><b>'+esc(p.t)+'</b><small>'+esc([p.penulis,p.kategori].filter(Boolean).join(' · '))+'</small></span><em>›</em></a>'}
  function cari(){
    var q=norm(inp.value);sel=-1;
    semua(function(d){
      if(!q){
        var kat={};d.forEach(function(p){if(p.kategori)kat[p.kategori]=(kat[p.kategori]||0)+1});
        var ks=Object.keys(kat).sort(function(a,b){return kat[b]-kat[a]}).slice(0,10);
        list.innerHTML='<a class="cr-h cr-tanya" href="/p/peta-ilmu"><i>❖</i><span><b>Koleksi Pohon Pengetahuan</b><small>Pohon Utama Fikih Syafi‘i &amp; Pohon per Kitab (Rincian &amp; Bagan)</small></span><em>›</em></a><p class="cr-jdl">Bidang ilmu</p><div class="cr-chip">'+ks.map(function(k){return '<a href="'+labelUrl(k)+'">'+esc(k)+'</a>'}).join('')+'</div><p class="cr-jdl">Kitab pilihan</p>'+d.slice(0,6).map(baris).join('');
        return;
      }
      var tq='<a class="cr-h cr-tanya" href="/p/tanya?q='+encodeURIComponent(inp.value.trim())+'"><i>?</i><span><b>Tanya Kitab: “'+esc(inp.value.trim())+'”</b><small>Cari jawabannya di dalam isi kitab</small></span><em>›</em></a>';
      var tk=q.split(' ');
      hasil=d.map(function(p){var j=norm(p.t),h=j+' '+norm(p.penulis)+' '+norm(p.labels.join(' '));if(!tk.every(function(t){return h.indexOf(t)>-1}))return null;var sk=(j.indexOf(q)===0?3:0)+(j.indexOf(q)>-1?2:0)+(norm(p.penulis).indexOf(q)>-1?1:0);return{p:p,s:sk}}).filter(Boolean).sort(function(a,b){return b.s-a.s});
      list.innerHTML=(hasil.length?'<p class="cr-jdl">'+hasil.length+' kitab ditemukan</p>'+hasil.slice(0,30).map(function(x){return baris(x.p)}).join(''):'')+(q.length>2?'<p class="cr-jdl">Isi kitab</p>'+tq:'')+(hasil.length?'':'<p class="cr-nihil">Tidak ada kitab yang cocok dengan “'+esc(inp.value)+'”.<br>Coba kata lain, misalnya nama pengarang atau bidang ilmu.</p>');
      if(hasil.length){sel=0;var f=$('.cr-h',list);if(f)f.classList.add('on')}
    });
  }
  function buka(){if(!ov)bangun();ov.classList.add('buka');document.documentElement.classList.add('cr-kunci');inp.value='';cari();setTimeout(function(){inp.focus()},30)}
  function tutup(){if(!ov)return;ov.classList.remove('buka');document.documentElement.classList.remove('cr-kunci')}
  btn.forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();buka()})});
  document.addEventListener('keydown',function(e){
    var t=e.target,ketik=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable);
    if((e.key==='k'||e.key==='K')&&(e.ctrlKey||e.metaKey)){e.preventDefault();buka()}
    else if(e.key==='/'&&!ketik){e.preventDefault();buka()}
    else if(e.key==='Escape'&&ov&&ov.classList.contains('buka'))tutup();
  });
  document.addEventListener('click',function(e){if(ov&&e.target.closest&&e.target.closest('.cr-h, .cr-chip a, .cr-semua'))setTimeout(tutup,10)});
})();
var art=$('#kitab');
if(!art)return;
var body=$('.post-body',art),HASH0=location.hash||'';
var KD=$('.k-data',art),kd=function(n){return KD?(KD.getAttribute('data-'+n)||'').trim():''};if(KD)KD.style.display='none';
var labs=$$('.k-tags a',art).map(function(a){return a.textContent.trim()}),L=parseLabels(labs);
$$('.k-tags a',art).forEach(function(a){var t=a.textContent.trim();if(CFG.khusus.indexOf(t)>=0)a.remove();else if(t.indexOf(CFG.prefixPenulis)===0)a.textContent=t.slice(CFG.prefixPenulis.length).trim()});
/* sampul pertama di isi tidak diulang */
var f=body.firstElementChild;while(f&&!f.textContent.trim()&&!f.querySelector('img')&&f.tagName!=='IMG')f=f.nextElementSibling;
if(f&&(f.tagName==='IMG'||(!f.textContent.trim()&&f.querySelector('img'))))f.style.display='none';
/* kenali paragraf Arab */
var AR=/[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
$$('p,h2,h3,h4,li,blockquote,div,td',body).forEach(function(el){
  if(el.closest('.bab'))return;
  if(el.classList.contains('ar')){el.setAttribute('dir','rtl');el.setAttribute('lang','ar');return}
  if(el.classList.contains('tr')||el.classList.contains('judul-id'))return;
  if(el.querySelector('p,div,h2,h3,h4,li,blockquote,table,ul,ol'))return;
  var t=el.textContent.replace(/[\s\d٠-٩.,:;()«»"'\-–—!?،؛؟*]/g,'');if(!t)return;
  if((t.match(AR)||[]).length/t.length>0.5){el.classList.add('ar');el.setAttribute('dir','rtl');el.setAttribute('lang','ar')}
  else el.classList.add('tr-auto');
});
var judul=$('h1',art).textContent.trim();
/* kepala baca */
var kh=document.createElement('div');kh.className='k-bacahead';
kh.innerHTML='<div class="wrap"><button type="button" class="kb-kembali">&#8249; Kembali</button><b>'+esc(judul)+'</b></div>';
var hero=$('.k-hero',art);art.insertBefore(kh,hero.nextSibling);
var rtl=$('.rtools',art);
/* satu bab per tampilan */
var h2s=Array.prototype.filter.call(body.children,function(e){return (e.tagName==='H2'||(e.tagName==='H3'&&e.classList.contains('bab')))&&e.textContent.trim()});
var bag=[],idx=-1,KEY='kb-pos:'+location.pathname,go=null;
if(h2s.length>=2){
  var cur=null;
  var baru=function(j){var s=document.createElement('section');s.className='bagian';s.setAttribute('data-judul',j);bag.push(s);return s};
  Array.prototype.slice.call(body.childNodes).forEach(function(n){
    if(n.nodeType===1&&h2s.indexOf(n)>=0){cur=baru(n.getAttribute('data-toc')||n.textContent.trim().replace(/\s+/g,' '));if(n.getAttribute('data-jenis')==='id')cur.classList.add('bag-id');if(n.tagName==='H3')cur.setAttribute('data-sub','1')}
    else if(!cur){if((n.nodeType===1&&n.style.display!=='none')||(n.nodeType===3&&n.textContent.trim())){cur=baru('Pendahuluan');cur.classList.add('bag-id')}else return}
    cur.appendChild(n);
  });
  body.innerHTML='';bag.forEach(function(s,i){s.id='bagian-'+(i+1);body.appendChild(s)});
  var lay=document.createElement('div');lay.className='k-layout';
  var side=document.createElement('aside');side.className='bab-toc';side.setAttribute('aria-label','Daftar isi');
  side.innerHTML='<div class="bt-h"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.3 5.2 7.9 4.6 4 4.6v13.2c3.9 0 6.3.6 8 1.9 1.7-1.3 4.1-1.9 8-1.9V4.6c-3.9 0-6.3.6-8 1.9z"/><path d="M12 6.5v13.2"/></svg>Daftar Isi<button type="button" class="bt-x" aria-label="Tutup daftar isi">&#215;</button></div><ol>'+bag.map(function(s,i){
    var o='<li><a href="#bagian-'+(i+1)+'" data-i="'+i+'" data-main="1"><i class="ti"></i><span>'+esc(s.getAttribute('data-judul'))+'</span></a></li>';
    $$('h3',s).forEach(function(h,k){if(h.classList.contains('fasal'))return;var j=(h.getAttribute('data-toc')||h.textContent).trim().replace(/\s+/g,' ');if(!j)return;if(!h.id)h.id='sub-'+(i+1)+'-'+(k+1);
      o+='<li><a href="#'+h.id+'" data-i="'+i+'" data-h="'+h.id+'"><i class="ti"></i><span>'+esc(j)+'</span></a></li>'});
    return o}).join('')+'</ol>';
  var kol=document.createElement('div');kol.className='k-kol';
  var bawah=document.createElement('nav');bawah.className='bab-nav';
  bawah.innerHTML='<a class="pv" role="button" tabindex="0">Sebelumnya</a><span class="posisi"></span><a class="nx" role="button" tabindex="0">Berikutnya</a>';
  art.insertBefore(lay,body);lay.appendChild(side);lay.appendChild(kol);kol.appendChild(rtl);kol.appendChild(body);kol.appendChild(bawah);art.classList.add('ada-toc');
  var tocA=$$('a[data-main]',side),ol=$('ol',side);
  var tocBuka=function(b){document.documentElement.classList.toggle('toc-buka',b)};
  var tirai=document.createElement('div');tirai.className='toc-tirai';document.body.appendChild(tirai);
  $('.bt-x',side).onclick=tirai.onclick=function(){tocBuka(false)};
  document.addEventListener('keydown',function(e){if(e.key==='Escape')tocBuka(false)});
  var tb=document.createElement('button');tb.type='button';tb.className='btn-toc';
  tb.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Daftar Isi';rtl.insertBefore(tb,rtl.firstChild);
  tb.onclick=function(){tocBuka(true);var on=$('a.on',side);if(on)ol.scrollTop=on.offsetTop-ol.clientHeight/3};
  $$('a',side).forEach(function(a){a.onclick=function(e){e.preventDefault();tocBuka(false);var h=a.getAttribute('data-h');go(parseInt(a.getAttribute('data-i'),10),!h);
    if(h){var el=document.getElementById(h);if(el)requestAnimationFrame(function(){window.scrollTo({top:el.getBoundingClientRect().top+window.pageYOffset-140,behavior:'smooth'})})}}});
  go=function(i,push){
    i=Math.max(0,Math.min(bag.length-1,i));var ganti=i!==idx;idx=i;
    bag.forEach(function(s,k){s.classList.toggle('aktif',k===i)});
    $('.posisi',bawah).textContent=(i+1)+' / '+bag.length;
    $('.pv',bawah).classList.toggle('hide',i===0);$('.nx',bawah).classList.toggle('hide',i===bag.length-1);
    tocA.forEach(function(a,k){a.classList.toggle('on',k===i)});
    if(ol.clientHeight&&tocA[i]){var ot=tocA[i].offsetTop;if(ot<ol.scrollTop||ot>ol.scrollTop+ol.clientHeight-40)ol.scrollTop=ot-ol.clientHeight/3}
    if(push||art.classList.contains('buka')){var h='#bagian-'+(i+1);try{if(push===2){history.pushState(null,'',h);dariInfo=true}else history.replaceState(null,'',h)}catch(e){}STORE.set(KEY,i)}
    if(push&&ganti)window.scrollTo({top:0,behavior:'smooth'});
  };
  var dariInfo=false;
  var dariHash=function(){var m=location.hash.match(/^#bagian-(\d+)$/);if(m)return parseInt(m[1],10)-1;
    if(location.hash.length>1){var t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t){var s=t.closest('.bagian');if(s)return bag.indexOf(s)}}return -1};
  $('.pv',bawah).onclick=function(){go(idx-1,true)};$('.nx',bawah).onclick=function(){go(idx+1,true)};
  $$('a',bawah).forEach(function(a){a.onkeydown=function(e){if(e.key==='Enter')a.click()}});
  window.addEventListener('popstate',function(){var i=dariHash();dariInfo=i>=0;art.classList.toggle('buka',i>=0);if(i<0)lb();go(i<0?0:i,false)});
  $$('.k-ringkas a[href^="#"]').forEach(function(a){a.onclick=function(e){e.preventDefault();try{history.pushState(null,'',a.getAttribute('href'));dariInfo=true}catch(x){}var i=dariHash();if(i<0)return;art.classList.add('buka');go(i,false);window.scrollTo({top:0,behavior:'instant'})}});
  document.addEventListener('keydown',function(e){if(!art.classList.contains('buka')||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName||''))return;
    if(e.key==='ArrowRight')go(idx+1,true);else if(e.key==='ArrowLeft')go(idx-1,true)});
  window.__kbInfo=function(){return dariInfo};
  var mulai=dariHash();if(mulai>=0)art.classList.add('buka');go(mulai>=0?mulai:0,false);
}else{
  art.insertBefore(rtl,body);
  if(HASH0.length>1)art.classList.add('buka');
}
/* informasi kitab */
var IC={user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',bab:'<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".6"/><circle cx="4" cy="12" r=".6"/><circle cx="4" cy="18" r=".6"/></svg>',globe:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z"/></svg>',tag:'<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg>'};
var nb=bag.length?bag.filter(function(s){return !s.classList.contains('bag-id')&&!s.hasAttribute('data-sub')}).length:0;
var ar=kd('ar'),pen=L.penulis,trj=kd('penerjemah'),desk=kd('desk'),bhs=kd('bahasa')||'Arab – Indonesia',fmt=kd('format')||'Teks berharakat & terjemah',jb=kd('isi')||(nb?nb+' bab':'');
var ka=$('.k-ar',hero);if(ar)ka.textContent=ar;else ka.remove();
$('.k-pen',hero).innerHTML=pen?IC.user+'<span>'+esc(pen)+'</span>':'';
$('.kh-meta',hero).innerHTML=[[IC.bab,'Isi',jb],[IC.globe,'Bahasa',bhs],[IC.tag,'Kategori',L.kategori]].filter(function(m){return m[2]}).map(function(m){return '<div>'+m[0]+'<span><small>'+m[1]+'</small><b>'+esc(m[2])+'</b></span></div>'}).join('');
var dsk=$('.kh-desk',hero);if(desk)dsk.textContent=desk;else dsk.remove();
$('.kh-info dl',hero).innerHTML=[['Judul',judul],['Judul Arab',ar,1],['Pengarang',pen],['Penerjemah',trj],['Kategori',L.kategori],['Isi',jb],['Bahasa',bhs],['Format',fmt]].filter(function(r){return r[1]}).map(function(r){return '<dt>'+r[0]+'</dt><dd'+(r[2]?' class="ar" dir="rtl" lang="ar"':'')+'>'+esc(r[1])+'</dd>'}).join('');
var mi=kd('mutiara')||CFG.mutiara[L.kategori]||'',ms=kd('mutiara-sumber');
$('.kh-info blockquote',hero).innerHTML=mi?'&#8220;'+esc(mi)+'&#8221;'+(ms?'<cite>'+esc(ms)+'</cite>':''):'';
var baca=$('.kh-aksi .kh-baca',hero),sv=0;
function lb(){var s=parseInt(STORE.get(KEY),10)||0;sv=(bag.length&&s>0&&s<bag.length)?s:0;
  if(sv){$('b',baca).textContent='Lanjutkan Membaca';$('small',baca).textContent=bag[sv].getAttribute('data-judul')}
  else{$('b',baca).textContent='Mulai Membaca';$('small',baca).textContent=bag.length?'Dari halaman pertama':'Buka isi kitab'}}
lb();
var keAtas=function(){window.scrollTo({top:0,behavior:'instant'})};
baca.onclick=function(){art.classList.add('buka');if(go)go(sv,2);else{try{history.pushState(null,'','#isi')}catch(e){}}keAtas()};
$('.kb-kembali',kh).onclick=function(){if(window.__kbInfo&&window.__kbInfo()){history.back();return}art.classList.remove('buka');try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}lb();keAtas()};
$('.kh-bagi',hero).onclick=function(){var u=location.href.split('#')[0],s=$('span',this);
  if(navigator.share)navigator.share({title:judul,url:u}).catch(function(){});
  else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){s.textContent='Tautan disalin';setTimeout(function(){s.textContent='Bagikan'},1800)});
  else prompt('Salin tautan:',u)};
/* mode baca */ if(body&&rtl&&body.querySelector('p.cat')){var cb=document.createElement('button');cb.type='button';cb.className='btn-cat';cb.setAttribute('data-mode','mode-cat');cb.textContent='Catatan';rtl.appendChild(cb);$$('section.bagian',body).forEach(function(s){if(!s.querySelector('p.cat')){var k=document.createElement('p');k.className='kosong-cat';k.textContent='Tidak ada catatan pada bagian ini.';s.appendChild(k)}})}
var kbh=$('.k-bacahead .wrap',art);if(kbh){var grp=document.createElement('div');grp.className='kb-mode';$$('[data-mode]',rtl).forEach(function(b){var c=b.cloneNode(true);c.removeAttribute('id');grp.appendChild(c)});kbh.appendChild(grp)}
var kbk=$('.kb-kembali',art),tbb=$('.btn-toc',rtl);if(kbk){kbk.innerHTML='<span class="kb-s">&#8249;</span><span class="kb-t">Kembali</span>';kbk.setAttribute('aria-label','Kembali');kbk.title='Kembali';if(tbb)kbk.parentNode.insertBefore(tbb,kbk.nextSibling)}
var modes=$$('[data-mode]',art); function setMode(m){art.classList.toggle('mode-ar',m==='mode-ar');art.classList.toggle('mode-cat',m==='mode-cat');modes.forEach(function(b){b.classList.toggle('on',b.getAttribute('data-mode')===m)});STORE.set('kb-mode',m)}
modes.forEach(function(b){b.onclick=function(){setMode(b.getAttribute('data-mode'))}});
var m0=STORE.get('kb-mode');setMode(m0==='mode-ar'||(m0==='mode-cat'&&$('.btn-cat',rtl))?m0:'');
/* revisi 90: jumlah pembaca, catatan Pro (edisi terjemah), kitab terkait */
(function(){
  var jalur=location.pathname.replace(/\.html$/,'').replace(/\/$/,''),slug=jalur.split('/').pop(),dasar=slug.replace(/-(arab|terjemah)$/,'');
  var meta=$('.kh-meta',art);
  if(meta&&/^[a-z0-9][a-z0-9\-]{1,80}$/.test(dasar))fetch('/api/dibaca?k='+dasar,{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){var n=j&&j.n&&j.n[dasar];if(!(n>=20))return;var dv=document.createElement('div');dv.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span><small>Dibaca</small><b>'+n.toLocaleString('id-ID')+' kali</b></span>';meta.appendChild(dv)}).catch(function(){});
  var tb=$('.kh-bacaan a.kh-baca',art);
  var PRO_AKTIF=false;if(PRO_AKTIF&&tb&&/-terjemah$/.test(tb.getAttribute('href')||'')){
    var cp=document.createElement('a');cp.className='kh-pro';cp.href='/p/pro?kitab='+encodeURIComponent(dasar);
    var isi=function(s){s=s||(window.PD_PRO?PD_PRO():{});var punya=!!(s.pro||(Array.isArray(s.kitab)&&s.kitab.indexOf(dasar)>=0));cp.classList.toggle('aktif',punya);cp.innerHTML=punya?'<b>Akses penuh aktif</b> · selamat membaca':'Pratinjau gratis tersedia · <b>Buka lengkap Rp10.000</b> atau semua kitab Rp100.000'};
    isi();document.addEventListener('pd-pro',function(e){isi(e.detail)});
    tb.parentNode.appendChild(cp);
  }
  semua(function(d){
    if(!d.length)return;
    var ini=null;d.forEach(function(p){if(p.url&&p.url.replace(/^https?:\/\/[^\/]+/,'').replace(/\.html$/,'').replace(/\/$/,'')===jalur)ini=p});
    var kat=ini?ini.kategori:'',pen=ini?ini.penulis:'',ed=/-arab$/.test(slug)?'arab':'terjemah',pakai={};
    var calon=d.filter(function(p){return p!==ini&&p.url&&p.kategori!=='Al-Qur’an'}).map(function(p,i){var u=p.url.replace(/\.html$/,'').replace(/\/$/,'').split('/').pop(),b=u.replace(/-(arab|terjemah)$/,''),e=/-arab$/.test(u)?'arab':'terjemah',s=0;
      if(b===dasar)s+=20;else{if(e!==ed)s-=1;if(pen&&p.penulis===pen)s+=4;if(kat&&p.kategori===kat)s+=3;if(/^ihya-/.test(b)&&!/^ihya-/.test(dasar))s-=5;if(/^ihya-/.test(b)&&/^ihya-/.test(dasar))s-=2}
      return{p:p,s:s,b:b,i:i}}).sort(function(a,b){return b.s-a.s||a.i-b.i});
    var skor=[];calon.forEach(function(x){if(skor.length>=6)return;if(x.b!==dasar){if(pakai[x.b])return;pakai[x.b]=1}skor.push(x)});
    if(skor.length<4)return;
    var sec=document.createElement('section');sec.className='k-terkait';
    sec.innerHTML='<div class="wrap"><div class="kt-kep"><small>JELAJAHI</small><h2>Kitab Terkait</h2></div><div class="grid">'+skor.map(function(x){return cardHTML(x.p)}).join('')+'</div></div>';
    var m=art.parentNode;m.parentNode.insertBefore(sec,m.nextSibling);
  });
})();

})();

/* mode baca: sembunyikan header & footer situs */
(function(){var a=document.getElementById('kitab');if(!a)return;var f=function(){document.documentElement.classList.toggle('baca',a.classList.contains('buka'))};f();new MutationObserver(f).observe(a,{attributes:true,attributeFilter:['class']})})();

/* musik latar situs (/assets/latar.mp3, Al-I'tiraf), tanpa jeda antar-halaman:
   halaman pertama menjadi "cangkang" yang memegang musik; perpindahan halaman berikutnya dimuat di bingkai (iframe) penuh layar,
   sehingga musik tidak terputus. Alamat & judul tab disinkronkan. Musik yang sama berlanjut di flipbook (/baca/); tombol ♫ flipbook memakai window.__musik. */
(function(){
var top0=null;try{if(window.top!==window&&window.top.__musSitus)top0=window.top}catch(e){}
function layak(u){if(u.origin!==location.origin)return false;if(u.pathname===location.pathname&&u.search===location.search&&u.hash)return false;
  return !/\.[a-z0-9]{2,5}$/i.test(u.pathname)||/\.html$/i.test(u.pathname)}
function tangkap(buka){
document.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var l=e.target.closest&&e.target.closest('a[href]');if(!l||(l.target&&l.target!=='_self')||l.hasAttribute('download'))return;
  var u;try{u=new URL(l.href,location.href)}catch(x){return}
  if(u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search&&u.hash.length>1){ /* tautan di halaman yang sama: gulir halus, tanpa menambah riwayat */
    var el=document.getElementById(decodeURIComponent(u.hash.slice(1)));if(!el)return;e.preventDefault();
    var off=(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--head'),10)||70)+10;
    if(window.__lenis)window.__lenis.scrollTo(el,{offset:-off,duration:1.2});else window.scrollTo({top:el.getBoundingClientRect().top+pageYOffset-off,behavior:'smooth'});
    try{history.replaceState(history.state,'',u.hash)}catch(x){}return}
  if(!layak(u))return;e.preventDefault();buka(u.href)});
document.addEventListener('submit',function(e){var f=e.target;if(e.defaultPrevented||(f.method||'get').toLowerCase()!=='get'||(f.target&&f.target!=='_self'))return;
  var u;try{u=new URL(f.action||location.href,location.href)}catch(x){return}if(!layak(u))return;
  e.preventDefault();u.search=new URLSearchParams(new FormData(f)).toString();buka(u.href)});}
if(top0){ /* di dalam bingkai: tautan ke situs lain dibuka di jendela utama; tautan internal lewat jendela utama */
  document.addEventListener('click',function(e){var l=e.target.closest&&e.target.closest('a[href]');if(!l||l.target)return;try{if(new URL(l.href,location.href).origin!==location.origin)l.target='_top'}catch(x){}},true);
  tangkap(function(h){top0.__pdBuka(h)});
  return}
if(window.__musSitus)return;window.__musSitus=1;
var K='situs:musik',P='situs:musik:t',on=true,baca=false;try{on=localStorage.getItem(K)!=='0'}catch(e){}
var MusikUlang=function(url,LS,LE){var C=window.AudioContext||window.webkitAudioContext;if(!C){var h=new Audio(url);h.loop=true;return h}/* musik latar: putar dari awal, lalu ulang mulus (sampel-tepat) dari LS ke LE */var ctx=new C(),g=ctx.createGain(),buf=null,src=null,t0=0,off=0,jalan=false,cb=[];g.connect(ctx.destination);var muat=fetch(url).then(function(r){return r.arrayBuffer()}).then(function(ab){return new Promise(function(ok,no){ctx.decodeAudioData(ab,ok,no)})}).then(function(b){buf=b;cb.forEach(function(f){setTimeout(f,0)});cb=[];if(jalan)mulai()});function pos(){if(!src)return off;var p=off+(ctx.currentTime-t0);if(p>LE)p=LS+(p-LS)%(LE-LS);return p}function mulai(){if(src||!buf)return;var o=off;if(o>=LE)o=LS+(o-LS)%(LE-LS);src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=LS;src.loopEnd=LE;src.connect(g);src.start(0,o);off=o;t0=ctx.currentTime}function henti(){if(!src)return;off=pos();try{src.stop()}catch(e){}src.disconnect();src=null}var o={loop:true,preload:'auto',play:function(){try{ctx.resume()}catch(e){}jalan=true;return new Promise(function(ok,no){var s=Date.now();(function cek(){if(ctx.state==='running'){mulai();ok()}else if(Date.now()-s>500){jalan=false;no(new Error('diblokir'))}else setTimeout(cek,30)})()})},pause:function(){jalan=false;henti()},addEventListener:function(k,f){if(k!=='loadedmetadata')return;if(buf)setTimeout(f,0);else cb.push(f)}};Object.defineProperties(o,{currentTime:{get:pos,set:function(v){var j=!!src;henti();off=+v||0;if(j)mulai()}},duration:{get:function(){return buf?LE:NaN}},paused:{get:function(){return !jalan}},volume:{get:function(){return g.gain.value},set:function(v){g.gain.value=v}}});return o};var a=MusikUlang('/assets/latar.mp3?v=4',0.5,39.174399);a.loop=true;a.preload='auto';a.volume=0;var VOL=.4,fd=null;
try{var t0=parseFloat(sessionStorage.getItem(P));if(t0>0)a.addEventListener('loadedmetadata',function(){try{a.currentTime=t0%(a.duration||1e9)}catch(e){}},{once:true})}catch(e){}
function fade(to,ms,done){clearInterval(fd);var s=a.volume,n=Math.max(1,Math.round(ms/40)),i=0;fd=setInterval(function(){i++;a.volume=Math.min(1,Math.max(0,s+(to-s)*i/n));if(i>=n){clearInterval(fd);done&&done()}},40)}
var b=document.createElement('button');b.type='button';b.className='mus-situs';b.textContent='♫';
function tampil(){b.classList.toggle('mati',!on);b.setAttribute('aria-label',on?'Matikan musik':'Nyalakan musik');b.title=b.getAttribute('aria-label')}tampil();
document.body.appendChild(b);
var musGulir=function(){b.classList.toggle('mus-gulir',window.pageYOffset>140)};musGulir();window.addEventListener('scroll',musGulir,{passive:true});
function main(){if(!on||document.hidden)return Promise.resolve(false);var p=a.play();return(p&&p.then?p:Promise.resolve()).then(function(){fade(VOL,1200);return true},function(){return false})}
function henti(ms){fade(0,ms||400,function(){a.pause()})}
function simpan(){try{if(a.currentTime>0)sessionStorage.setItem(P,a.currentTime)}catch(e){}}
function alih(){on=!on;try{localStorage.setItem(K,on?'1':'0')}catch(x){}tampil();if(on)main();else henti();return on}
b.addEventListener('click',function(e){e.stopPropagation();alih()});
window.__musik={alih:alih,nyala:function(){return on},main:main};
var ev=['pointerdown','touchend','keydown','click'],siap=false;
function g(){if(siap)return;main().then(function(ok){if(ok){siap=true;ev.forEach(function(k){document.removeEventListener(k,g,true);try{fr&&fr.contentDocument.removeEventListener(k,g,true)}catch(x){}})}})}
main().then(function(ok){if(ok)siap=true;else ev.forEach(function(k){document.addEventListener(k,g,true)})});
document.addEventListener('visibilitychange',function(){if(document.hidden){simpan();henti()}else main()});
window.addEventListener('pagehide',simpan);setInterval(simpan,3000);
/* bingkai (revisi 78): riwayat dipegang jendela utama — tiap perpindahan = satu pushState; bingkai dimuat dengan location.replace */
var fr=null,akhir=location.href,muat=false,tampak=false,judul0=document.title,HT=document.documentElement;
function kunci(u){try{var x=new URL(u,location.href);return (x.pathname.replace(/\.html$/,'').replace(/\/+$/,'')||'/')+x.search}catch(e){return u}}
var asal=kunci(location.href);
function setBaca(v){if(v===baca)return;baca=v;b.style.display=v?'none':''}
function tunjuk(v){tampak=v;HT.classList.toggle('berbingkai',v);if(v){try{fr.contentWindow.focus()}catch(e){}}else{document.title=judul0;setBaca(false)}}
function sinkron(){if(!fr||muat||!tampak)return;try{var w=fr.contentWindow,h=w.location.href;if(!h||h==='about:blank')return;
  if(h!==akhir&&kunci(h)!==asal){akhir=h;history.replaceState(history.state,'',h)}if(document.title!==fr.contentDocument.title)document.title=fr.contentDocument.title;
  setBaca(w.location.pathname.indexOf('/baca/')===0)}catch(e){}}
function kait(){try{var d=fr.contentDocument;if(!siap)ev.forEach(function(k){d.addEventListener(k,g,true)})}catch(e){}}
function muatFr(url){muat=true;
  if(!fr){fr=document.createElement('iframe');fr.className='bingkai-situs';fr.title='Pustaka Digital';fr.setAttribute('allow','autoplay; fullscreen');
    document.body.appendChild(fr);
    fr.addEventListener('load',function(){var h='';try{h=fr.contentWindow.location.href}catch(e){}if(!h||h==='about:blank')return;
      muat=false;if(kunci(location.href)!==asal)tunjuk(true);kait();sinkron()});
    setInterval(sinkron,700)}
  try{fr.contentWindow.location.replace(url)}catch(e){fr.src=url}}
function keAsal(u){tunjuk(false);var x=new URL(u,location.href);if(x.hash.length>1){var el=document.getElementById(decodeURIComponent(x.hash.slice(1)));if(el){el.scrollIntoView();return}}}
function buka(url){if(kunci(url)===kunci(location.href)&&url.split('#')[0]===location.href.split('#')[0]&&fr&&tampak&&!/#/.test(url)){try{fr.contentWindow.scrollTo(0,0)}catch(e){}return}
  history.pushState({pd:1},'',url);akhir=url;
  if(kunci(url)===asal){keAsal(url);return}
  muatFr(url)}
window.__pdBuka=buka;
window.__pdNav=function(k,h){if(!tampak)return;akhir=h;try{if(k===0)history.pushState({pd:1},'',h);else history.replaceState(history.state,'',h)}catch(e){}};
addEventListener('popstate',function(){if(!fr)return;var u=location.href,k=kunci(u);akhir=u;
  if(k===asal){tunjuk(false);return}
  var w=fr.contentWindow,cur='';try{cur=w.location.href}catch(e){}
  if(!muat&&cur&&kunci(cur)===k){tunjuk(true);if(cur!==u){try{w.History.prototype.replaceState.call(w.history,history.state,'',u);w.dispatchEvent(new w.PopStateEvent('popstate',{state:history.state}));w.dispatchEvent(new w.HashChangeEvent('hashchange'))}catch(e){}}return}
  muatFr(u)});
tangkap(buka);
})();

/* revisi 58: tombol Pasang Aplikasi (PWA) */
(function(){
var d=document,st=window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(st){d.documentElement.classList.add('app');try{localStorage.setItem('pa-ok','1')}catch(_){}return}
var ev=null,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function tutup(){var m=d.querySelector('.pa-modal');if(m)m.remove()}
function petunjuk(){tutup();var m=d.createElement('div');m.className='pa-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
m.innerHTML='<div class="pa-box"><img src="/assets/ikon-192.png" alt="" width="64" height="64"><h3>Pasang Aplikasi</h3>'+
(ios?'<p>Di Safari, ketuk tombol <b>Bagikan</b> <span class="pa-i">⬆︎</span> di bawah layar, lalu pilih <b>Tambahkan ke Layar Utama</b>.</p>'
:'<p>Buka menu browser <b>⋮</b>, lalu pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>')+
'<button type="button" class="pa-ok">Mengerti</button></div>';
m.addEventListener('click',function(e){if(e.target===m||e.target.className==='pa-ok')tutup()});d.body.appendChild(m)}
function sudah(){try{return localStorage.getItem('pa-ok')==='1'}catch(_){return false}}
function label(){var b=d.querySelectorAll('.hb-unduh span');for(var i=0;i<b.length;i++)b[i].textContent=sudah()?'Buka Aplikasi':'Unduh Aplikasi'}
function buka(){tutup();var m=d.createElement('div');m.className='pa-modal';m.setAttribute('role','dialog');m.innerHTML='<div class="pa-box"><img src="/assets/ikon-192.png" alt="" width="64" height="64"><h3>Buka Aplikasi</h3><p>Aplikasi Pustaka Digital sudah terpasang. Bukalah lewat ikon <b>Pustaka Digital</b> di layar utama HP atau di desktop.</p><button type="button" class="pa-ok">Mengerti</button></div>';m.addEventListener('click',function(e){if(e.target===m||e.target.className==='pa-ok')tutup()});d.body.appendChild(m)}
function pasang(){if(ev){ev.prompt();ev.userChoice.then(function(r){if(r.outcome==='accepted')tandai();ev=null})}else if(sudah())buka();else petunjuk()}
function tandai(){try{localStorage.setItem('pa-ok','1')}catch(_){}label();var p=d.querySelector('.pa-pill');if(p)p.remove()}
function sembunyi(){d.documentElement.classList.add('app');var p=d.querySelector('.pa-pill');if(p)p.remove()}
d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-pasang]');if(b){e.preventDefault();pasang()}});
var KEY='pa-tutup';function boleh(){try{return Date.now()-(+localStorage.getItem(KEY)||0)>12096e5}catch(_){return true}}
function pil(){if(d.querySelector('.pa-pill')||d.documentElement.classList.contains('baca')||!boleh())return;
var p=d.createElement('div');p.className='pa-pill';p.innerHTML='<button type="button" data-pasang><img src="/assets/ikon-192.png" alt="" width="28" height="28"><span>Pasang Aplikasi</span></button><button type="button" class="pa-x" aria-label="Tutup">×</button>';
p.querySelector('.pa-x').onclick=function(){try{localStorage.setItem(KEY,Date.now())}catch(_){}p.remove()};d.body.appendChild(p)}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;pil()});
addEventListener('appinstalled',tandai);
addEventListener('beforeinstallprompt',function(){try{localStorage.removeItem('pa-ok')}catch(_){}label()});
if(navigator.getInstalledRelatedApps)navigator.getInstalledRelatedApps().then(function(l){if(l&&l.length){try{localStorage.setItem('pa-ok','1')}catch(_){}label()}}).catch(function(){});
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',label);else label();
if(ios)addEventListener('load',function(){setTimeout(pil,1500)});
})();

/* revisi: tombol Mulai Baca → Lanjut Baca bila flipbook pernah dibuka */
(window.pdLanjut=function(){var a=document.querySelectorAll('.kh-bacaan a.kh-baca');for(var i=0;i<a.length;i++)(function(el){var h=(el.getAttribute('href')||'').replace(/\.html$/,''),b=el.querySelector('b');if(!b)return;
 function tulis(d){var p=0;try{p=parseInt(localStorage.getItem('fb:'+d),10)||0}catch(e){}b.innerHTML='Lanjut Baca'+(p>1?'<span class="hlm"> · Hlm '+p+'</span>':'')}
 try{if(!localStorage.getItem('fbb:'+h))return;var r=JSON.parse(localStorage.getItem('fbr:'+h)||'null');}catch(e){return}
 if(r&&r.d)tulis(r.d);else{b.textContent='Lanjut Baca';fetch(h).then(function(x){return x.text()}).then(function(t){var m=/data-dir="([^"]+)"/.exec(t);if(m)tulis(m[1])}).catch(function(){})}
})(a[i])})();

/* revisi 78: sampul kitab bisa diklik = Mulai Baca */
(function(){var c=document.querySelector('.kh-cov .k-cov');if(!c)return;
function tujuan(){var a=document.querySelector('.kh-bacaan a.kh-baca');if(a&&a.offsetParent!==null)return a;var b=document.querySelector('.kh-aksi .kh-baca');return b&&b.offsetParent!==null?b:a}
var t=tujuan();if(!t)return;c.classList.add('cov-klik');c.setAttribute('role','link');c.tabIndex=0;c.title='Mulai Baca';
c.addEventListener('click',function(){var x=tujuan();if(x)x.click()});
c.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();var x=tujuan();if(x)x.click()}})})();

/* revisi 36: muncul saat digulir, garis kemajuan, hitung angka */
(function(){if(!("IntersectionObserver"in window))return;var R=matchMedia("(prefers-reduced-motion:reduce)").matches;
var pb=document.createElement("div");pb.id="gProg";document.body.appendChild(pb);var tk=0;
function up(){tk=0;var m=document.documentElement.scrollHeight-innerHeight;pb.style.transform="scaleX("+(m>0?scrollY/m:0)+")"}
addEventListener("scroll",function(){if(!tk){tk=1;requestAnimationFrame(up)}},{passive:true});up();
if(R)return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var t=e.target;t.classList.add("in");io.unobserve(t);setTimeout(function(){t.classList.add("rv-done")},1000+(parseFloat(t.style.getPropertyValue("--rd"))||0)*1000)}})},{rootMargin:"0px 0px -8% 0px"});
var Q=".h-sec .h-head,.h-sec .h-teks,.h-kolase,.h-foto,.h-fitur>li,.grid>.card,.h-ulama>*,.b-bidang>*,.h-ayat-in,.h-kontak>a,.h-more,.foot .wrap>*";
function pasang(){var L=document.querySelectorAll(Q);for(var k=0;k<L.length;k++){var el=L[k];if(el.classList.contains("rv"))continue;var r=el.getBoundingClientRect();if(r.top<innerHeight*.92&&r.bottom>0)continue;var p=el.parentNode,ix=Array.prototype.indexOf.call(p.children,el)%6;el.style.setProperty("--rd",(ix*.08)+"s");el.classList.add("rv");io.observe(el)}}
pasang();setTimeout(pasang,900);setTimeout(pasang,2500);
var hb=document.querySelector(".h-bar");if(hb){var io2=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;io2.disconnect();hb.querySelectorAll("b").forEach(function(b){var v=parseInt(b.textContent,10);if(!(v>0)||String(v)!=b.textContent.trim())return;var s0=Math.round(v*0.55),t0=performance.now();(function f(t){var q=Math.min(1,(t-t0)/750);b.textContent=Math.round(s0+(v-s0)*(1-Math.pow(1-q,3)));if(q<1)requestAnimationFrame(f)})(t0)})},{threshold:.4});setTimeout(function(){io2.observe(hb)},80)}
})();
