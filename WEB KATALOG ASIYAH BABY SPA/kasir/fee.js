/* fee.js - Pengelolaan fee terapi (khusus admin). Mandiri: memakai api(), KEY, D dari index.html.
   Pengaman berlapis: tombol hanya muncul bila D.admin; server (feeSimpan) menolak kunci non-admin
   dan tidak pernah mengirim kolom fee_terapis ke kunci kasir. */
(function(){
if(window.feeOpen)return;
var $=function(i){return document.getElementById(i)};
var rp=function(n){return'Rp'+Math.round(n||0).toLocaleString('id-ID')};
var X=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var iso=function(d){return d.toLocaleDateString('sv-SE')};
var addD=function(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x};
// Fee kosong (belum diisi) = null; angka valid = number
function num(v){if(v===''||v==null)return null;var n=+v;return isNaN(n)?null:n}
function tk(r){return String(r.terapis||'').trim().toUpperCase()||'-'}
function rng(p){var t=new Date(),m=t.getMonth(),y=t.getFullYear();return{hari:[t,t],7:[addD(t,-6),t],bulan:[new Date(y,m,1),t],lalu:[new Date(y,m-1,1),new Date(y,m,0)]}[p]}
var PL=[['hari','Hari ini'],['7','7 hari'],['bulan','Bulan ini'],['lalu','Bulan lalu'],['kustom','Kustom']];
var LIM=150;
var S={p:'bulan',f:'',t:'',ter:'',lok:'',tr:'',only:false,all:false,rows:[],edit:{},busy:false,msg:'',loading:false};
// Lokasi: homecare bila kolom lokasi diawali "homecare" (selain itu = outlet). Transport: kolom transport > 0.
function isHc(r){return/^homecare/i.test(String(r.lokasi||'').trim())}
function trp(r){return Math.max(+r.transport||0,0)}
function lolos(r){return(!S.lok||(S.lok==='hc')===isHc(r))&&(!S.tr||(S.tr==='dengan')===(trp(r)>0))}

// ---- Perhitungan murni (diuji terpisah) ----
function rekap(rows){var o={n:0,om:0,fee:0,feeN:0,omF:0,kos:0,gt:0,ter:{},nama:{}};
 rows.forEach(function(r){var T=+r.total||0,f=num(r.fee_terapis),k=tk(r);if(!o.nama[k])o.nama[k]=String(r.terapis||'').trim()||'(Tanpa terapis)';
  var t=o.ter[k]=o.ter[k]||{n:0,om:0,fee:0,feeN:0,omF:0,kos:0};
  o.n++;o.om+=T;t.n++;t.om+=T;
  if(f===null){o.kos++;t.kos++}else{o.fee+=f;o.feeN++;o.omF+=T;t.fee+=f;t.feeN++;t.omF+=T;if(f>T)o.gt++}});
 return o}
function dirty(){return Object.keys(S.edit)}
function origStr(r){var f=num(r.fee_terapis);return f===null?'':String(f)}
function cari(no){for(var i=0;i<S.rows.length;i++)if(S.rows[i].no==no)return S.rows[i];return null}

// ---- Tampilan ----
function css(){if($('fecss'))return;var s=document.createElement('style');s.id='fecss';
 s.textContent='#fee{position:fixed;inset:0;z-index:61;overflow:auto;background:var(--bg,#f1f9fd);color:var(--ink,#1d3340);font:14px/1.4 system-ui,sans-serif;padding-bottom:96px}'+
 '#fee .fh{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:linear-gradient(120deg,#8b6fe8,#2f9fd8 60%,#3aae93);color:#fff}'+
 '#fee .fh button{border:0;border-radius:99px;padding:6px 12px;font-weight:700;background:rgba(255,255,255,.25);color:#fff}#fee .fh small{display:block;opacity:.85;font-weight:400}'+
 '#feb{padding:10px;max-width:900px;margin:0 auto}.fec{background:var(--cd,#fff);border:1px solid var(--ln,#dcecf3);border-radius:16px;padding:12px;margin-bottom:10px}.fec h3{margin:0 0 8px;font-size:14px}'+
 '#fee .fm{color:var(--mut,#5f7886);font-size:12px}#fee input,#fee select{border:1px solid var(--ln,#dcecf3);background:var(--bg,#f1f9fd);color:var(--ink,#1d3340);border-radius:10px;padding:8px 10px;font:14px system-ui}'+
 '#fee .fch{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px}#fee .fch button{border:0;border-radius:99px;padding:6px 13px;font:600 12.5px system-ui;background:var(--ln,#dcecf3);color:var(--ink,#1d3340);white-space:nowrap}#fee .fch button.on{background:var(--pr,#2f9fd8);color:#fff}'+
 '#fee .fr2{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px}#fee .fr2 select,#fee .fr2 input[type=date]{flex:1;min-width:120px}'+
 '.fek{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));margin-bottom:10px}.fek div{background:var(--cd,#fff);border:1px solid var(--ln,#dcecf3);border-top:4px solid var(--c);border-radius:14px;padding:10px}.fek b{display:block;font-size:18px;color:var(--c)}.fek span{font-size:11.5px;color:var(--mut,#5f7886)}'+
 '#fee table{border-collapse:collapse;width:100%}#fee td,#fee th{border-bottom:1px solid var(--ln,#dcecf3);padding:6px;font-size:12.5px;text-align:right}#fee td:first-child,#fee th:first-child{text-align:left}#fee th{color:var(--mut,#5f7886);font-size:11px}.few{overflow-x:auto}'+
 '.fer{display:flex;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px dashed var(--ln,#dcecf3);padding:8px 0}.fer.ed{background:rgba(245,166,35,.12)}.fer.kos .fl b::after{content:" • belum diisi";color:var(--am,#f5a623);font-weight:600;font-size:11.5px}'+
 '.fl{min-width:0;flex:1}.fl div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fi{width:118px;text-align:right}.fi.bad{border-color:var(--bad,#d23b3b)!important;color:var(--bad,#d23b3b)!important}'+
 '#fef{position:fixed;left:0;right:0;bottom:0;z-index:62;background:var(--cd,#fff);border-top:1px solid var(--ln,#dcecf3);padding:10px 12px calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:center}#fef .fm{flex:1}'+
 '#fesv{border:0;border-radius:12px;padding:12px 16px;font-weight:800;background:var(--ac,#3aae93);color:#fff}#fesv:disabled{opacity:.45}'+
 '#fee .fgl{font-size:11.5px;font-weight:700;color:var(--mut,#5f7886);margin:2px 0 4px}#fee .fch.fk button{background:transparent;border:1.5px solid var(--ln,#dcecf3)}#fee .fch.fk button.on{background:var(--pr,#2f9fd8);border-color:var(--pr,#2f9fd8);color:#fff}'+
 '.ftg{display:inline-block;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700;color:#fff;margin-right:4px}.ftg.hc{background:var(--pk,#ec6fa0)}.ftg.ou{background:var(--pr,#2f9fd8)}.ftg.tr{background:var(--am,#f5a623)}.ftg.nt{background:var(--mut,#5f7886)}';
 document.head.appendChild(s)}

function chips(){return'<div class="fch">'+PL.map(function(p){return'<button data-p="'+p[0]+'" class="'+(S.p==p[0]?'on':'')+'">'+p[1]+'</button>'}).join('')+'</div>'+
 (S.p=='kustom'?'<div class="fr2"><input type="date" id="fef1" value="'+X(S.f)+'"><input type="date" id="fet1" value="'+X(S.t)+'"><button class="bt o" id="fego">Tampilkan</button></div>':'')}

// Chip filter Lokasi & Transport, lengkap dengan jumlah transaksi (menghormati filter terapis dan filter satunya)
function filt(all){var base=all.filter(function(r){return!S.ter||tk(r)===S.ter});
 var nL=function(v){return base.filter(function(r){return(!v||(v==='hc')===isHc(r))&&(!S.tr||(S.tr==='dengan')===(trp(r)>0))}).length};
 var nT=function(v){return base.filter(function(r){return(!v||(v==='dengan')===(trp(r)>0))&&(!S.lok||(S.lok==='hc')===isHc(r))}).length};
 var ch=function(attr,cur,list,fn){return'<div class="fch fk">'+list.map(function(x){return'<button data-'+attr+'="'+x[0]+'" class="'+(cur===x[0]?'on':'')+'">'+x[1]+' ('+fn(x[0])+')</button>'}).join('')+'</div>'};
 return'<div class="fgl">Lokasi layanan</div>'+ch('lok',S.lok,[['','Semua'],['ou','🏪 Outlet'],['hc','🏠 Homecare']],nL)+
  '<div class="fgl">Transport</div>'+ch('tr',S.tr,[['','Semua'],['tanpa','Treatment saja (tanpa transport)'],['dengan','Dengan transport']],nT)}

function draw(){var b=$('feb');if(!b)return;var sc=$('fee').scrollTop;
 var all=S.rows,names={};all.forEach(function(r){names[tk(r)]=String(r.terapis||'').trim()||'(Tanpa terapis)'});
 var keys=Object.keys(names).sort();
 var view=all.filter(function(r){return(!S.ter||tk(r)===S.ter)&&lolos(r)}),a=rekap(view),pct=a.omF?a.fee/a.omF*100:0;
 var K=[['#8b6fe8','Total fee terisi',rp(a.fee),a.feeN+' transaksi'],['#2f9fd8','Fee % rata-rata',pct.toFixed(1)+'%','dari omzet yang fee-nya terisi'],['#f5a623','Belum diisi',a.kos,'dari '+a.n+' transaksi'],['#3aae93','Omzet',rp(a.om),'transaksi Lunas']];
 var list=view.filter(function(r){return!S.only||num(r.fee_terapis)===null}),show=S.all?list:list.slice(0,LIM);
 var h=chips()+'<div class="fec">'+filt(all)+'<div class="fr2"><select id="feter"><option value="">Semua terapis</option>'+keys.map(function(k){return'<option value="'+X(k)+'"'+(S.ter===k?' selected':'')+'>'+X(names[k])+'</option>'}).join('')+'</select>'+
  '<label class="fm" style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" id="feonly"'+(S.only?' checked':'')+' style="width:auto"> Hanya yang belum diisi</label></div></div>';
 if(S.loading)h+='<div class="fec fm">Memuat...</div>';
 else{
  h+='<div class="fek">'+K.map(function(k){return'<div style="--c:'+k[0]+'"><b>'+k[2]+'</b>'+k[1]+'<br><span>'+k[3]+'</span></div>'}).join('')+'</div>';
  if(a.gt)h+='<div class="fec" style="border-color:var(--bad,#d23b3b)">🛑 '+a.gt+' transaksi punya fee lebih besar dari total tagihan. Periksa kemungkinan salah ketik.</div>';
  var tk2=Object.keys(a.ter).sort(function(x,y){return a.ter[y].om-a.ter[x].om});
  h+='<div class="fec"><h3>👩‍⚕️ Rekap per terapis</h3><div class="few"><table><tr><th>Terapis</th><th>Lyn</th><th>Omzet</th><th>Fee</th><th>Fee %</th><th>Kosong</th></tr>'+
   (tk2.length?tk2.map(function(k){var t=a.ter[k];return'<tr><td>'+X(a.nama[k])+'</td><td>'+t.n+'</td><td>'+rp(t.om)+'</td><td>'+rp(t.fee)+'</td><td>'+(t.omF?(t.fee/t.omF*100).toFixed(1)+'%':'-')+'</td><td>'+(t.kos?'<b style="color:var(--am,#f5a623)">'+t.kos+'</b>':'0')+'</td></tr>'}).join(''):'<tr><td colspan="6">Belum ada transaksi</td></tr>')+'</table></div>'+
   '<div class="fm" style="margin-top:6px">Fee % dihitung hanya dari transaksi yang fee-nya sudah diisi.</div></div>';
  h+='<div class="fec"><h3>🧾 Isi fee per transaksi ('+list.length+')</h3><div class="fm" style="margin-bottom:6px">Ketik fee lalu tekan Enter untuk pindah ke baris berikutnya. Isi 0 bila memang tidak ada fee.</div>'+
   (show.length?show.map(function(r){var T=+r.total||0,f=num(r.fee_terapis),ed=Object.prototype.hasOwnProperty.call(S.edit,r.no),v=ed?S.edit[r.no]:origStr(r),bad=v!==''&&+v>T,
     it='';try{it=JSON.parse(r.item||'[]').map(function(i){return i.nama+(i.qty>1?' x'+i.qty:'')}).join(', ')}catch(e){}
     return'<div class="fer'+(ed?' ed':'')+(f===null&&!ed?' kos':'')+'" data-no="'+X(r.no)+'"><div class="fl"><div><b>'+X(r.no)+'</b> <span class="fm">'+new Date(r.waktu).toLocaleString('id-ID',{dateStyle:'short',timeStyle:'short'})+'</span></div><div>'+X(r.pelanggan||'-')+' · '+X(r.terapis||'(tanpa terapis)')+'</div><div style="overflow:visible;white-space:normal"><span class="ftg '+(isHc(r)?'hc':'ou')+'">'+(isHc(r)?'🏠 Homecare':'🏪 Outlet')+'</span>'+(trp(r)>0?'<span class="ftg tr">+ transport '+rp(trp(r))+'</span>':'<span class="ftg nt">tanpa transport</span>')+'</div><div class="fm">'+X(it)+'</div><div class="fm">Treatment '+rp(T-trp(r))+(trp(r)>0?' + transport '+rp(trp(r)):'')+' = <b>'+rp(T)+'</b></div></div>'+
     '<input class="fi'+(bad?' bad':'')+'" type="number" inputmode="numeric" min="0" step="1000" placeholder="Fee" value="'+X(v)+'"></div>'}).join(''):'<div class="fm">Tidak ada transaksi untuk ditampilkan.</div>')+
   (list.length>show.length?'<button class="bt o" id="feall" style="margin-top:8px">Tampilkan semua ('+list.length+')</button>':'')+'</div>'}
 b.innerHTML=h;foot();$('fee').scrollTop=sc}

function foot(){var n=dirty().length,f=$('fef');if(!f)return;
 f.innerHTML='<div class="fm" id="fem">'+X(S.msg||(n?n+' perubahan belum disimpan':'Belum ada perubahan'))+'</div><button id="fesv"'+(n&&!S.busy?'':' disabled')+'>'+(S.busy?'Menyimpan...':'💾 Simpan'+(n?' ('+n+')':''))+'</button>'}

// ---- Data ----
async function load(){S.loading=true;S.edit={};S.msg='';draw();
 try{var rs=await api('riwayat',{dari:S.f,sampai:S.t});S.rows=(rs||[]).filter(function(r){return r.status==='Lunas'})}
 catch(e){S.rows=[];S.msg='Gagal memuat: '+(e.message||e)}
 S.loading=false;draw()}
function setP(p){S.p=p;S.all=false;if(p!=='kustom'){var r=rng(p);S.f=iso(r[0]);S.t=iso(r[1]);load()}else{if(!S.f){S.f=iso(addD(new Date(),-6));S.t=iso(new Date())}draw()}}

async function simpan(){var nos=dirty();if(!nos.length||S.busy)return;
 var big=nos.filter(function(no){var r=cari(no);return r&&+S.edit[no]>(+r.total||0)});
 if(big.length&&!confirm(big.length+' transaksi punya fee lebih besar dari total tagihan:\n'+big.slice(0,5).join(', ')+'\nTetap simpan?'))return;
 S.busy=true;S.msg='';foot();var ok=0,gagal='';
 for(var i=0;i<nos.length;i++){var no=nos[i];
  try{var fee=Math.max(+S.edit[no]||0,0);await api('feeSimpan',{no:no,fee:fee});var r=cari(no);if(r)r.fee_terapis=fee;delete S.edit[no];ok++;S.msg='Menyimpan '+ok+'/'+nos.length+'...';foot()}
  catch(e){gagal=no+': '+(e.message||e);break}}
 S.busy=false;S.msg=gagal?ok+' tersimpan. Berhenti di '+gagal+(/kunci/i.test(gagal)?' (bukan kunci admin)':''):'✅ '+ok+' fee tersimpan';
 if(!gagal&&window.rpReload)try{window.rpReload()}catch(e){}
 draw()}

// ---- Buka / tutup ----
function build(){var o=$('fee');if(o){o.style.display='block';return o}
 o=document.createElement('div');o.id='fee';
 o.innerHTML='<div class="fh"><b>💼 Fee Terapi<small>Khusus admin</small></b><button id="fex">✕</button></div><div id="feb"></div><div id="fef"></div>';
 document.body.appendChild(o);
 o.addEventListener('click',function(e){var t=e.target;
  if(t.id==='fex'){if(dirty().length&&!confirm('Ada perubahan yang belum disimpan. Tutup tanpa menyimpan?'))return;o.style.display='none'}
  else if(t.dataset&&t.dataset.p){if(dirty().length&&!confirm('Perubahan yang belum disimpan akan hilang. Lanjut?'))return;setP(t.dataset.p)}
  else if(t.dataset&&(t.dataset.lok!==undefined||t.dataset.tr!==undefined)){if(t.dataset.lok!==undefined)S.lok=t.dataset.lok;else S.tr=t.dataset.tr;S.all=false;draw()}
  else if(t.id==='fego'){S.f=$('fef1').value;S.t=$('fet1').value;if(S.f&&S.t)load()}
  else if(t.id==='feall'){S.all=true;draw()}
  else if(t.id==='fesv')simpan()});
 o.addEventListener('change',function(e){var t=e.target;if(t.id==='feter'){S.ter=t.value;S.all=false;draw()}else if(t.id==='feonly'){S.only=t.checked;S.all=false;draw()}});
 o.addEventListener('input',function(e){var t=e.target;if(!t.classList||!t.classList.contains('fi'))return;
  var row=t.closest('[data-no]'),no=row.dataset.no,r=cari(no);if(!r)return;
  var v=t.value,o2=origStr(r);
  if(v===''||(+v===num(r.fee_terapis)&&o2!==''))delete S.edit[no];else S.edit[no]=v;
  var ed=Object.prototype.hasOwnProperty.call(S.edit,no);row.classList.toggle('ed',ed);t.classList.toggle('bad',v!==''&&+v>(+r.total||0));S.msg='';foot()});
 o.addEventListener('keydown',function(e){if(e.key!=='Enter'||!e.target.classList||!e.target.classList.contains('fi'))return;e.preventDefault();
  var ins=[].slice.call(o.querySelectorAll('.fi')),i=ins.indexOf(e.target);if(ins[i+1])ins[i+1].focus()});
 return o}

window.feeOpen=function(){
 if(typeof D==='undefined'||!D.admin){return}   // tombol memang tidak dirender untuk non-admin; ini lapisan kedua
 css();build();if(S.p==='kustom'&&S.f)load();else setP(S.p)};
window.__fee={num:num,rekap:rekap,tk:tk,isHc:isHc,trp:trp,lolos:lolos,S:S};
})();
