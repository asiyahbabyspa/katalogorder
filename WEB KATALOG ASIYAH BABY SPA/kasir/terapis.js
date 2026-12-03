/* terapis.js - Tab Terapis Satu Pintu (khusus admin):
   1. Gaji & Fee (accordion per terapis, rincian tips & pemberi tips, isi fee, kirim slip WA)
   2. Kinerja (analisis layanan & evaluasi otomatis, pakai filter periode yang sama)
   3. Tim Terapis (tambah / aktif-nonaktif terapis & nomor WA)
   Tidak memakai overlay menutupi navbar; seluruh tampilan dirender di dalam #mn. */
(function(){
if(window.renderTerapis)return;
var K=function(){return window.KAPI};
var $ = function(i){return document.getElementById(i)};
var S={sub:'gaji',lok:'',tr:'',ter:'',only:false,tipsOnly:false,open:{},edit:{},busy:false,msg:'',kat:'',klok:'',kq:'',showAll:{}};

function css(){
  if($('tcss'))return;
  var s=document.createElement('style');s.id='tcss';
  s.textContent=
  '.tcard{background:var(--cd);border:1px solid var(--ln);border-radius:16px;margin-bottom:10px;overflow:hidden;box-shadow:0 1px 2px rgba(20,60,80,.06)}'+
  '.tcard-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:12px;cursor:pointer}'+
  '.tcard-bd{border-top:1px solid var(--ln);padding:10px 12px;background:var(--bg)}'+
  '.fer{display:flex;gap:10px;align-items:center;justify-content:space-between;border-bottom:1px dashed var(--ln);padding:9px 4px}'+
  '.fer.ed{background:rgba(245,166,35,.13);border-radius:8px;padding:9px 6px}'+
  '.fer.kos .fl b::after{content:" • belum diisi";color:var(--am);font-weight:600;font-size:11.5px}'+
  '.fl{min-width:0;flex:1}.fi{width:112px;text-align:right;background:var(--cd)!important}'+
  '.fi.bad{border-color:var(--bad)!important;color:var(--bad)!important}'+
  '.tipsbox{background:rgba(34,164,93,.1);border:1px solid rgba(34,164,93,.3);border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:12.5px}'+
  '#tfoot{position:fixed;left:0;right:0;bottom:calc(62px + env(safe-area-inset-bottom));z-index:25;background:var(--cd);border-top:2px solid var(--pr);padding:8px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 -4px 16px rgba(0,0,0,.15)}'+
  '#tfoot .fm{flex:1;font-size:12.5px;color:var(--mut)}'+
  '#tsave{border:0;border-radius:12px;padding:10px 16px;font-weight:800;background:var(--ac);color:#fff;cursor:pointer}#tsave:disabled{opacity:.45}'+
  '.at-bar{height:8px;border-radius:4px;background:var(--pr)}';
  document.head.appendChild(s);
}

function dirty(){return Object.keys(S.edit)}
function origStr(r,k){var f=k.num(r.fee_terapis);return f===null?'':String(f)}
function cari(rows,no){for(var i=0;i<rows.length;i++)if(rows[i].no==no)return rows[i];return null}

function rekap(rows,k){
  var o={n:0,om:0,fee:0,feeN:0,omF:0,kos:0,gt:0,tr:0,tp:0,tpN:0,ter:{},nama:{}};
  rows.forEach(function(r){
    if(r.status!=='Lunas')return;
    var T=+r.total||0,tr=k.trp(r),tp=k.tipsVal(r),f=k.num(r.fee_terapis),key=k.normTer(r.terapis)||'-';
    if(!o.nama[key])o.nama[key]=String(r.terapis||'').trim()||'(Tanpa terapis)';
    var t=o.ter[key]=o.ter[key]||{n:0,om:0,fee:0,feeN:0,omF:0,kos:0,tr:0,tp:0,tpN:0,rows:[],tipRows:[]};
    o.n++;o.om+=T;o.tr+=tr;o.tp+=tp;if(tp>0){o.tpN++;t.tpN++;t.tipRows.push(r)}
    t.n++;t.om+=T;t.tr+=tr;t.tp+=tp;t.rows.push(r);
    if(f===null){o.kos++;t.kos++}else{o.fee+=f;o.feeN++;o.omF+=T;t.fee+=f;t.feeN++;t.omF+=T;if(f>T)o.gt++}
  });
  return o;
}

function lolos(r,k){
  return(!S.lok||(S.lok==='hc')===k.isHc(r))&&
        (!S.tr||(S.tr==='dengan')===(k.trp(r)>0))&&
        (!S.tipsOnly||k.tipsVal(r)>0);
}

function periodBar(k,st){
  return'<div class="cd"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><b style="font-size:13.5px">👩‍⚕️ Ruang Terapis</b><button type="button" class="bt o" id="tTourBtn" style="padding:4px 10px;font-size:12px">❓ Panduan Terapis</button></div><div class="ch">'+k.PRS.map(function(p){
    return'<button class="'+(st.FP===p[0]?'on':'')+'" data-tp="'+p[0]+'">'+p[1]+'</button>';
  }).join('')+'</div>'+
  (st.FP==='kustom'
    ?'<div class="r"><input type="date" id="tf1" value="'+k.esc(st.FF)+'"><input type="date" id="tf2" value="'+k.esc(st.FT)+'"></div><button class="bt" id="tgo">Terapkan</button>'
    :'<div class="m">Periode: <b>'+k.esc(st.FF)+'</b> s/d <b>'+k.esc(st.FT)+'</b></div>')+
  '<div class="stabs" style="margin:10px 0 0">'+
    '<button class="stab '+(S.sub==='gaji'?'on':'')+'" data-sub="gaji">💰 Gaji &amp; Fee</button>'+
    '<button class="stab '+(S.sub==='kinerja'?'on':'')+'" data-sub="kinerja">📈 Kinerja</button>'+
    '<button class="stab '+(S.sub==='tim'?'on':'')+'" data-sub="tim">⚙️ Tim Terapis</button>'+
  '</div></div>';
}

function renderGaji(k,st){
  var all=(st.H||[]).filter(function(r){return r.status==='Lunas'});
  var names={};all.forEach(function(r){var key=k.normTer(r.terapis)||'-';if(!names[key])names[key]=key==='-'?'(Tanpa terapis)':key});
  var keys=Object.keys(names).sort();
  var base=all.filter(function(r){return!S.ter||(k.normTer(r.terapis)||'-')===S.ter});
  var nL=function(v){return base.filter(function(r){return(!v||(v==='hc')===k.isHc(r))&&(!S.tr||(S.tr==='dengan')===(k.trp(r)>0))&&(!S.tipsOnly||k.tipsVal(r)>0)}).length};
  var nT=function(v){return base.filter(function(r){return(!v||(v==='dengan')===(k.trp(r)>0))&&(!S.lok||(S.lok==='hc')===k.isHc(r))&&(!S.tipsOnly||k.tipsVal(r)>0)}).length};

  var view=base.filter(function(r){return lolos(r,k)});
  var a=rekap(view,k);
  var totHak=a.fee+a.tr+a.tp;

  var h='<div class="cd">'+
    '<div class="m" style="font-weight:700;margin-bottom:4px">Lokasi layanan</div>'+
    '<div class="ch">'+[['','Semua'],['ou','🏪 Outlet'],['hc','🏠 Homecare']].map(function(x){
      return'<button data-lok="'+x[0]+'" class="'+(S.lok===x[0]?'on':'')+'">'+x[1]+' ('+nL(x[0])+')</button>';
    }).join('')+'</div>'+
    '<div class="m" style="font-weight:700;margin-bottom:4px">Transport</div>'+
    '<div class="ch">'+[['','Semua'],['tanpa','Treatment saja'],['dengan','Dengan transport']].map(function(x){
      return'<button data-tr="'+x[0]+'" class="'+(S.tr===x[0]?'on':'')+'">'+x[1]+' ('+nT(x[0])+')</button>';
    }).join('')+'</div>'+
    '<select id="tfter"><option value="">Semua terapis ('+keys.length+')</option>'+keys.map(function(key){
      return'<option value="'+k.esc(key)+'"'+(S.ter===key?' selected':'')+'>'+k.esc(names[key])+'</option>';
    }).join('')+'</select>'+
    '<div class="ckr">'+
      '<label><input type="checkbox" id="tfonly"'+(S.only?' checked':'')+'> ⚠️ Hanya belum diisi fee</label>'+
      '<label><input type="checkbox" id="tftips"'+(S.tipsOnly?' checked':'')+'> 🎁 Hanya yang ada tips ('+a.tpN+')</label>'+
    '</div>'+
  '</div>';

  // 3 Kartu Ringkasan Tim
  h+='<div class="k" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">'+
    '<div class="kp" style="--c:var(--vi)"><em>💰</em><b>'+k.rp(totHak)+'</b><div class="m">Total Hak Terapis</div><span class="m">Fee + Transp + Tips</span></div>'+
    '<div class="kp" style="--c:var(--ac)"><em>🧾</em><b>'+k.rp(a.fee)+'</b><div class="m">Fee Layanan ('+a.feeN+'/'+a.n+')</div><span class="m">Transp '+k.rp(a.tr)+' · Tips '+k.rp(a.tp)+'</span></div>'+
    '<div class="kp" style="--c:'+(a.kos?'var(--am)':'var(--ok)')+'"><em>'+(a.kos?'⚠️':'✅')+'</em><b>'+(a.kos?a.kos+' Nota':'Lengkap')+'</b><div class="m">Status Pengisian Fee</div><span class="m">Dari '+a.n+' layanan Lunas</span></div>'+
  '</div>';

  if(a.gt)h+='<div class="cd" style="border:1.5px solid var(--bad);color:var(--bad)">🛑 '+a.gt+' transaksi punya fee lebih besar dari total tagihan. Periksa kemungkinan salah ketik.</div>';

  // Kartu Accordion per Terapis
  var tKeys=Object.keys(a.ter).sort(function(x,y){
    if(a.ter[y].kos!==a.ter[x].kos)return a.ter[y].kos-a.ter[x].kos;
    return a.ter[y].om-a.ter[x].om;
  });

  if(!tKeys.length){
    h+='<div class="cd m">Tidak ada transaksi lunas pada filter ini.</div>';
  }else{
    h+=tKeys.map(function(key,idx){
      var t=a.ter[key],hak=t.fee+t.tr+t.tp;
      var rows=t.rows.filter(function(r){return!S.only||k.num(r.fee_terapis)===null})
        .slice().sort(function(x,y){return new Date(y.waktu)-new Date(x.waktu)});
      if(S.only&&!rows.length)return'';
      var hasOwn=Object.prototype.hasOwnProperty.call(S.open,key);
      var isOpen=hasOwn?!!S.open[key]:(S.ter===key||(idx===0&&t.kos>0));
      var showN=S.showAll[key]?rows:rows.slice(0,150);

      // Rincian pemberi tips untuk terapis ini
      var tipSummary='';
      if(t.tipRows.length){
        var tipItems=t.tipRows.slice().sort(function(x,y){return new Date(y.waktu)-new Date(x.waktu)}).map(function(r){
          var tg=new Date(r.waktu).toLocaleDateString('id-ID',{day:'numeric',month:'short'});
          return'<b>'+k.esc(r.pelanggan||r.no)+'</b> ('+tg+': '+k.rp(k.tipsVal(r))+')';
        });
        tipSummary='<div class="tipsbox">🎁 <b>Pemberi Tips ('+t.tipRows.length+' klien · Total '+k.rp(t.tp)+'):</b><br>'+tipItems.join(', ')+'</div>';
      }

      // Cek apakah ada fee_default yang bisa diisikan 1-ketuk
      var autoSuggest=0,autoNos=[];
      rows.forEach(function(r){
        if(k.num(r.fee_terapis)!==null||Object.prototype.hasOwnProperty.call(S.edit,r.no))return;
        var it=[];try{it=JSON.parse(r.item||'[]')}catch(e){}
        var af=k.calcAutoFee(it);
        if(af!==null){autoSuggest++;autoNos.push([r.no,af])}
      });

      var body='';
      if(isOpen){
        body='<div class="tcard-bd">'+tipSummary+
          (autoSuggest?'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;background:var(--cd);padding:8px 10px;border-radius:10px;border:1px solid var(--ln)"><span class="m">✨ Ada <b>'+autoSuggest+'</b> nota cocok dengan Fee Bawaan produk</span><button type="button" class="bt o" data-autofill="'+k.esc(key)+'">Isi Otomatis</button></div>':'')+
          (showN.length?showN.map(function(r){
            var T=+r.total||0,tr=k.trp(r),tp=k.tipsVal(r),f=k.num(r.fee_terapis);
            var ed=Object.prototype.hasOwnProperty.call(S.edit,r.no);
            var v=ed?S.edit[r.no]:origStr(r,k);
            var bad=v!==''&&+v>T;
            var it=[];try{it=JSON.parse(r.item||'[]')}catch(e){}
            var itTxt=it.map(function(i){return i.nama+(i.qty>1?' ×'+i.qty:'')}).join(', ');
            var sug=f===null&&!ed?k.calcAutoFee(it):null;
            var tgl=new Date(r.waktu).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
            return'<div class="fer'+(ed?' ed':'')+(f===null&&!ed?' kos':'')+'" data-no="'+k.esc(r.no)+'">'+
              '<div class="fl">'+
                '<div><b>'+k.esc(r.pelanggan||'-')+'</b> <span class="m">· '+k.esc(r.no)+' · '+tgl+'</span></div>'+
                '<div><span class="tg '+(k.isHc(r)?'hc':'ou')+'">'+(k.isHc(r)?'🏠 Homecare':'🏪 Outlet')+'</span>'+
                  (tr>0?'<span class="tg tr">🚗 +'+k.rp(tr)+'</span>':'<span class="tg nt">tanpa transport</span>')+
                  (tp>0?'<span class="tg tp">🎁 Tips '+k.rp(tp)+'</span>':'')+
                '</div>'+
                '<div class="m">'+k.esc(itTxt)+'</div>'+
                '<div class="m">Tagihan <b>'+k.rp(T)+'</b>'+(sug!==null?' · <a href="#" data-fillone="'+k.esc(r.no)+'" data-val="'+sug+'">✨ Standar '+k.rp(sug)+'</a>':'')+'</div>'+
              '</div>'+
              '<div style="display:flex;gap:6px;align-items:center"><input class="fi'+(bad?' bad':'')+'" type="number" inputmode="numeric" min="0" step="1000" placeholder="Fee" value="'+k.esc(v)+'"><button type="button" class="bt o" data-edittx="'+k.esc(r.no)+'" title="Edit Tips / Terapis / Transport / Nota" style="padding:7px 9px;font-size:13px">✏️</button></div>'+
            '</div>';
          }).join(''):'<div class="m">Semua fee terapis ini sudah terisi.</div>')+
          (rows.length>showN.length?'<button type="button" class="bt o" style="width:100%;margin-top:8px" data-showall="'+k.esc(key)+'">Tampilkan semua ('+rows.length+')</button>':'')+
        '</div>';
      }

      return'<div class="tcard">'+
        '<div class="tcard-hd" data-toggle="'+k.esc(key)+'" data-open="'+(isOpen?'1':'0')+'">'+
          '<div style="min-width:0;flex:1">'+
            '<div style="font-size:15px"><b>'+(isOpen?'▼ ':'▶ ')+k.esc(key)+'</b> <span class="m">('+t.n+' layanan)</span></div>'+
            '<div class="m" style="margin-top:2px">Fee '+k.rp(t.fee)+' · Transp '+k.rp(t.tr)+' · Tips <b>'+k.rp(t.tp)+'</b></div>'+
            '<div style="margin-top:4px">'+(t.kos?'<span class="tg fe0">⚠️ '+t.kos+' nota belum diisi</span>':'<span class="tg tp">✅ Semua fee lengkap</span>')+'</div>'+
          '</div>'+
          '<div style="text-align:right;white-space:nowrap">'+
            '<div style="font-weight:800;font-size:15px;color:var(--pr)">'+k.rp(hak)+'</div>'+
            '<div class="m">Total Hak</div>'+
            '<button type="button" class="bt o" style="margin-top:4px;padding:4px 10px;font-size:12px" data-slip="'+k.esc(key)+'">📲 Slip WA</button>'+
          '</div>'+
        '</div>'+
        body+
      '</div>';
    }).join('');
  }
  return h;
}

// ---- SUB-MENU 2: KINERJA (menggantikan analisis.js, memakai filter periode yang sama) ----
function ed(a,b){var m=[],i,j;for(i=0;i<=a.length;i++)m[i]=[i];for(j=1;j<=b.length;j++)m[0][j]=j;for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]==b[j-1]?0:1));return m[a.length][b.length]}
function normFuzzy(n,L,k){n=k.normTer(n);if(!n)return'(TANPA TERAPIS)';if(L.indexOf(n)>=0)return n;for(var i=0;i<L.length;i++)if(ed(n,L[i])<=1)return L[i];return n}

function calcKinerja(rows,k){
  var L=k.getTerDetail().map(function(x){return k.normTer(x.nama)});
  var T={},SV={},tot={rev:0,qty:0,tx:0,tr:0,tips:0,hc:0},kats={};
  rows.forEach(function(r){
    if(r.status!=='Lunas')return;
    var it=[];try{it=JSON.parse(r.item||'[]')}catch(e){}
    var q=(S.kq||'').toLowerCase(),mt=it.filter(function(i){return!q||String(i.nama).toLowerCase().indexOf(q)>=0});
    if(!mt.length)return;
    var kat=r.kategori||'-',hc=k.isHc(r),ter=normFuzzy(r.terapis,L,k);
    kats[kat]=1;
    if(S.kat&&kat!==S.kat)return;
    if(S.klok&&((S.klok==='hc')!==hc))return;
    var sub=+r.subtotal||it.reduce(function(a,i){return a+i.qty*i.harga},0),ratio=sub?(sub-(+r.diskon||0))/sub:1,tg=k.txDateStr(r.waktu);
    var t=T[ter]||(T[ter]={ter:ter,qty:0,rev:0,tx:0,tr:0,tips:0,hc:0,noTr:0,days:{},sv:{},kat:{},hasFee:false,feeK:0});
    t.tx++;t.tr+=k.trp(r);t.tips+=k.tipsVal(r);t.days[tg]=1;tot.tx++;tot.tr+=k.trp(r);tot.tips+=k.tipsVal(r);
    if(hc){t.hc++;tot.hc++;if(!k.trp(r))t.noTr++}
    if('fee_terapis' in r){t.hasFee=true;if(k.num(r.fee_terapis)===null)t.feeK++}
    mt.forEach(function(i){
      var n=+i.qty||0,rev=n*(+i.harga||0)*ratio;t.qty+=n;t.rev+=rev;tot.qty+=n;tot.rev+=rev;
      var s=t.sv[i.nama]||(t.sv[i.nama]={q:0,rev:0});s.q+=n;s.rev+=rev;
      t.kat[kat]=(t.kat[kat]||0)+rev;
      var g=SV[i.nama]||(SV[i.nama]={q:0,rev:0,by:{}});g.q+=n;g.rev+=rev;g.by[ter]=(g.by[ter]||0)+n;
    });
  });
  return{T:T,SV:SV,tot:tot,kats:Object.keys(kats).sort()};
}

function renderKinerja(k,st){
  var m=calcKinerja(st.H||[],k),tt=m.tot,tavg=tt.qty?tt.rev/tt.qty:0;
  var Pc=function(a,b){return b?Math.round(a/b*100):0};
  var ts=Object.keys(m.T).sort(function(a,b){return m.T[b].rev-m.T[a].rev});

  var h='<div class="cd"><div class="r">'+
    '<select id="tkat"><option value="">Semua kategori</option>'+m.kats.map(function(x){return'<option value="'+k.esc(x)+'"'+(S.kat===x?' selected':'')+'>'+k.esc(x)+'</option>'}).join('')+'</select>'+
    '<select id="tklok"><option value="">Outlet dan homecare</option><option value="out"'+(S.klok==='out'?' selected':'')+'>🏪 Outlet saja</option><option value="hc"'+(S.klok==='hc'?' selected':'')+'>🏠 Homecare saja</option></select>'+
  '</div><input id="tkq" placeholder="🔍 Cari nama layanan" value="'+k.esc(S.kq)+'" style="margin-top:6px"></div>';

  h+='<div class="k">'+
    [['🧴','Layanan',tt.qty,'','#2f9fd8'],['💰','Omzet',k.rp(tt.rev),'','#3aae93'],['🏠','Homecare',Pc(tt.hc,tt.tx)+'%','','var(--pk)'],['🎁','Tips',k.rp(tt.tips),'','var(--ok)']].map(function(x){
      return'<div class="kp" style="--c:'+x[4]+'"><em>'+x[0]+'</em><b>'+x[1]+'</b><div class="m">'+x[2]+'</div></div>';
    }).join('')+
  '</div>';

  if(!ts.length)return h+'<div class="cd m">Tidak ada data kinerja pada filter ini.</div>';

  h+=ts.map(function(n,ix){
    var t=m.T[n],sv=Object.keys(t.sv).sort(function(a,b){return t.sv[b].rev-t.sv[a].rev}),
        ks=Object.keys(t.kat).sort(function(a,b){return t.kat[b]-t.kat[a]}),
        avg=t.qty?t.rev/t.qty:0,df=tavg?Math.round((avg/tavg-1)*100):0,d=Object.keys(t.days).length;
    var notes=['Peringkat omzet '+(ix+1)+' dari '+ts.length+', kontribusi '+Pc(t.rev,tt.rev)+'%.'];
    if(t.hc)notes.push(t.hc+' kunjungan homecare ('+Pc(t.hc,t.tx)+'% transaksi)'+(t.noTr?', ⚠️ '+t.noTr+' di antaranya tanpa transport.':'.'));
    if(t.tips)notes.push('🎁 Tips diterima '+k.rp(t.tips)+' (rata-rata '+k.rp(t.tips/t.tx)+' per transaksi).');
    if(d)notes.push('Aktif '+d+' hari, rata-rata '+(t.qty/d).toFixed(1)+' layanan/hari.');
    if(t.hasFee&&t.feeK)notes.push('⚠️ Fee belum diisi pada '+t.feeK+' dari '+t.tx+' transaksi.');

    return'<details class="cd"'+(ix===0?' open':'')+'><summary style="cursor:pointer"><b>'+(ix+1)+'. '+k.esc(n)+'</b> <span class="m">'+t.qty+' layanan · '+k.rp(t.rev)+' · rata² '+k.rp(avg)+' <b style="color:'+(df>=0?'var(--ok)':'var(--bad)')+'">'+(df>=0?'▲':'▼')+Math.abs(df)+'%</b></span></summary>'+
      '<div class="w" style="margin-top:8px"><table><tr><th>Layanan</th><th>Jml</th><th>Omzet</th><th>%</th></tr>'+
      sv.map(function(s){var x=t.sv[s];return'<tr><td>'+k.esc(s)+'</td><td>'+x.q+'</td><td>'+k.rp(x.rev)+'</td><td>'+Pc(x.rev,t.rev)+'%</td></tr>'}).join('')+'</table></div>'+
      '<div style="margin:8px 0">'+ks.map(function(cat){var p=Pc(t.kat[cat],t.rev);return'<div style="display:flex;gap:8px;align-items:center;font-size:12px;margin:3px 0"><span style="width:100px">'+k.esc(cat)+'</span><div style="flex:1"><div class="at-bar" style="width:'+p+'%"></div></div><span>'+p+'%</span></div>'}).join('')+'</div>'+
      '<ul style="font-size:12.5px;margin:6px 0 0;padding-left:18px">'+notes.map(function(x){return'<li>'+k.esc(x)+'</li>'}).join('')+'</ul>'+
    '</details>';
  }).join('');

  h+='<button type="button" class="bt o" id="tkcsv" style="width:100%">⬇️ Unduh CSV Kinerja Terapis</button>';
  return h;
}

// ---- SUB-MENU 3: TIM TERAPIS ----
function renderTim(k){
  var list=k.getTerDetail();
  return'<div class="cd"><h3>⚙️ Daftar Tim Terapis</h3><div class="m" style="margin-bottom:10px">Terapis berstatus <b>Aktif</b> muncul sebagai tombol 1-ketuk di tab Kasir. Menonaktifkan terapis tidak menghapus riwayat transaksi lama.</div>'+
    '<div class="r"><input id="taddNm" placeholder="Nama terapis baru (mis. RINA)"><input id="taddHp" placeholder="No. WA (opsional, 08...)" inputmode="tel"></div>'+
    '<button type="button" class="bt" id="taddBtn" style="margin-top:6px">➕ Tambah Terapis</button></div>'+
    '<div class="cd">'+(list.length?list.map(function(t,i){
      return'<div class="rw" style="align-items:center">'+
        '<div style="flex:1;min-width:0"><b>'+k.esc(t.nama)+'</b> '+(t.aktif?'<span class="tg tp">Aktif</span>':'<span class="tg nt">Nonaktif</span>')+
        '<div style="margin-top:4px"><input class="thp" data-idx="'+i+'" placeholder="No. WhatsApp (untuk slip gaji)" inputmode="tel" value="'+k.esc(t.hp||'')+'" style="padding:6px 8px;font-size:13px"></div></div>'+
        '<button type="button" class="bt o" data-tact="'+i+'">'+(t.aktif?'Nonaktifkan':'Aktifkan')+'</button>'+
      '</div>';
    }).join(''):'<div class="m">Belum ada data terapis.</div>')+
    '<button type="button" class="bt" id="tsaveTim" style="margin-top:10px">💾 Simpan Pengaturan Tim</button><div id="timMsg" class="m" style="margin-top:6px"></div></div>';
}

// ---- SLIP GAJI WHATSAPP ----
function openSlip(terKey){
  var k=K(),st=k.getState(),all=(st.H||[]).filter(function(r){return r.status==='Lunas'&&(k.normTer(r.terapis)||'-')===terKey&&lolos(r,k)});
  var det=k.getTerDetail().find(function(x){return k.normTer(x.nama)===terKey});
  var hp=det?det.hp:'';
  var fee=0,tr=0,tp=0,kos=0;
  var lines=all.slice().sort(function(a,b){return new Date(a.waktu)-new Date(b.waktu)}).map(function(r){
    var f=k.num(r.fee_terapis),rtr=k.trp(r),rtp=k.tipsVal(r);
    if(f===null)kos++;else fee+=f;
    tr+=rtr;tp+=rtp;
    var tg=new Date(r.waktu).toLocaleDateString('id-ID',{day:'numeric',month:'short'});
    return'• '+tg+' ('+(r.pelanggan||r.no)+'): Fee '+k.rp(f||0)+(rtr?' + Transp '+k.rp(rtr):'')+(rtp?' + Tips '+k.rp(rtp):'');
  });
  var total=fee+tr+tp;
  var teks='*Slip Rekap Terapis — Asiyah Mom & Baby Care*\n'+
    'Nama: *'+terKey+'*\n'+
    'Periode: '+st.FF+' s/d '+st.FT+'\n'+
    'Jumlah layanan: '+all.length+'\n\n'+
    (lines.length?lines.join('\n')+'\n\n':'')+
    'Fee Layanan: '+k.rp(fee)+(kos?' ('+kos+' nota belum diisi)':'')+'\n'+
    'Transport: '+k.rp(tr)+'\n'+
    'Tips Klien: '+k.rp(tp)+'\n'+
    '*Total Diterima: '+k.rp(total)+'*';

  var o=document.body.appendChild(Object.assign(document.createElement('div'),{id:'ov',className:'ov'}));
  o.onclick=function(e){if(e.target===o)k.closeS()};
  o.innerHTML='<div class="sh"><h3>📲 Kirim Slip WA — '+k.esc(terKey)+'</h3>'+
    '<span class="lbl">No. WhatsApp Terapis</span><input id="slHp" placeholder="0812..." inputmode="tel" value="'+k.esc(hp)+'">'+
    '<span class="lbl">Pratinjau Pesan</span><textarea id="slTxt" rows="9" style="font-size:13px">'+k.esc(teks)+'</textarea>'+
    '<div class="r" style="margin-top:10px"><button type="button" class="bt" style="background:var(--ok)" id="slSend">💬 Kirim WA</button><button type="button" class="bt o" style="width:100%" id="slCopy">📋 Salin Teks</button></div>'+
    '<button type="button" class="bt o" style="width:100%;margin-top:8px" onclick="KAPI.closeS()">Tutup</button></div>';

  $('slSend').onclick=function(){
    var n=String($('slHp').value||'').replace(/\D/g,'').replace(/^0/,'62');
    var msg=encodeURIComponent($('slTxt').value);
    window.open(n?'https://wa.me/'+n+'?text='+msg:'https://wa.me/?text='+msg,'_blank');
  };
  $('slCopy').onclick=function(){
    if(navigator.clipboard)navigator.clipboard.writeText($('slTxt').value);
    $('slCopy').textContent='✅ Tersalin';
  };
}

// ---- SIMPAN FEE ----
async function simpanFee(){
  var k=K(),st=k.getState(),nos=dirty();if(!nos.length||S.busy)return;
  var rows=st.H||[];
  var big=nos.filter(function(no){var r=cari(rows,no);return r&&+S.edit[no]>(+r.total||0)});
  if(big.length&&!confirm(big.length+' transaksi punya fee lebih besar dari total tagihan:\n'+big.slice(0,5).join(', ')+'\nTetap simpan?'))return;
  S.busy=true;S.msg='';drawFoot();
  var ok=0,gagal='';
  for(var i=0;i<nos.length;i++){
    var no=nos[i];
    try{
      var fee=Math.max(+S.edit[no]||0,0);
      await k.api('feeSimpan',{no:no,fee:fee});
      var r=cari(rows,no);if(r)r.fee_terapis=fee;
      delete S.edit[no];ok++;
      S.msg='Menyimpan '+ok+'/'+nos.length+'...';drawFoot();
    }catch(e){gagal=no+': '+(e.message||e);break}
  }
  S.busy=false;
  S.msg=gagal?ok+' tersimpan. Berhenti di '+gagal+(/kunci/i.test(gagal)?' (bukan kunci admin)':''):'✅ '+ok+' fee tersimpan';
  renderTerapis();
}

function drawFoot(){
  var f=$('tfoot'),n=dirty().length;if(!f)return;
  if(!n&&!S.msg&&!S.busy){f.style.display='none';return}
  f.style.display='flex';
  f.innerHTML='<div class="fm" id="tfm">'+K().esc(S.msg||(n?n+' perubahan fee belum disimpan':''))+'</div>'+
    '<button type="button" id="tsave"'+(n&&!S.busy?'':' disabled')+'>'+(S.busy?'Menyimpan...':'💾 Simpan'+(n?' ('+n+')':''))+'</button>';
  $('tsave').onclick=simpanFee;
}

function renderTerapis(){
  var k=K();if(!k||!k.getD().admin)return;
  css();
  var mn=$('mn');if(!mn)return;
  var st=k.getState();
  if(!st.FF){k.syncPeriod();st=k.getState()}
  if(!st.LOADED){
    mn.innerHTML=periodBar(k,st)+'<div class="cd"><div class="spin"></div><div class="m" style="text-align:center">Memuat data periode '+k.esc(st.FF)+' s/d '+k.esc(st.FT)+'...</div></div>';
    k.muat().then(function(){if($('mn'))renderTerapis()});
    bindEvents();
    return;
  }

  var body='';
  if(S.sub==='gaji')body=renderGaji(k,st);
  else if(S.sub==='kinerja')body=renderKinerja(k,st);
  else body=renderTim(k);

  mn.innerHTML=periodBar(k,st)+body+'<div style="height:64px"></div>';

  if(!$('tfoot')){
    var ft=document.createElement('div');ft.id='tfoot';ft.style.display='none';document.body.appendChild(ft);
  }
  if(S.sub==='gaji')drawFoot();else if($('tfoot'))$('tfoot').style.display='none';
  bindEvents();
}

function bindEvents(){
  var mn=$('mn'),k=K();if(!mn||mn.__terBound)return;mn.__terBound=true;
  mn.addEventListener('click',function(e){
    var t=e.target;
    if(t.id==='tTourBtn'&&(t.closest&&t.closest('#tTourBtn'))){if(k.tourTerapis)k.tourTerapis();return}
    var edTx=t.closest&&t.closest('[data-edittx]');
    if(edTx){if(k.editTx)k.editTx(edTx.dataset.edittx);return}
    var pBtn=t.closest&&t.closest('[data-tp]');
    if(pBtn){
      var p=pBtn.dataset.tp;
      if(dirty().length&&!confirm('Perubahan fee belum disimpan akan hilang. Lanjut?'))return;
      S.edit={};S.msg='';
      if(p!=='kustom'){k.setPeriod(p);k.syncPeriod();k.muat().then(renderTerapis)}
      else{k.setPeriod('kustom');renderTerapis()}
      return;
    }
    if(t.id==='tgo'){
      k.setPeriod('kustom',$('tf1').value,$('tf2').value);
      k.muat().then(renderTerapis);return;
    }
    var subBtn=t.closest&&t.closest('[data-sub]');
    if(subBtn){S.sub=subBtn.dataset.sub;renderTerapis();return}
    var lokBtn=t.closest&&t.closest('[data-lok]');
    if(lokBtn){S.lok=lokBtn.dataset.lok;renderTerapis();return}
    var trBtn=t.closest&&t.closest('[data-tr]');
    if(trBtn){S.tr=trBtn.dataset.tr;renderTerapis();return}
    var slipBtn=t.closest&&t.closest('[data-slip]');
    if(slipBtn){e.stopPropagation();openSlip(slipBtn.dataset.slip);return}
    var togBtn=t.closest&&t.closest('[data-toggle]');
    if(togBtn){var key=togBtn.dataset.toggle;S.open[key]=togBtn.dataset.open!=='1';renderTerapis();return}
    var showBtn=t.closest&&t.closest('[data-showall]');
    if(showBtn){S.showAll[showBtn.dataset.showall]=true;renderTerapis();return}
    var fillOne=t.closest&&t.closest('[data-fillone]');
    if(fillOne){e.preventDefault();S.edit[fillOne.dataset.fillone]=fillOne.dataset.val;S.msg='';renderTerapis();return}
    var autoBtn=t.closest&&t.closest('[data-autofill]');
    if(autoBtn){
      var ak=autoBtn.dataset.autofill,rows=(k.getState().H||[]).filter(function(r){return r.status==='Lunas'&&(k.normTer(r.terapis)||'-')===ak});
      rows.forEach(function(r){
        if(k.num(r.fee_terapis)!==null||Object.prototype.hasOwnProperty.call(S.edit,r.no))return;
        var it=[];try{it=JSON.parse(r.item||'[]')}catch(err){}
        var af=k.calcAutoFee(it);if(af!==null)S.edit[r.no]=String(af);
      });
      S.msg='';renderTerapis();return;
    }
    if(t.id==='tkcsv'){
      var m=calcKinerja(k.getState().H||[],k),rws=[['terapis','layanan','jumlah','omzet']];
      Object.keys(m.T).forEach(function(n){Object.keys(m.T[n].sv).forEach(function(s){rws.push([n,s,m.T[n].sv[s].q,Math.round(m.T[n].sv[s].rev)])})});
      var st=k.getState(),b=new Blob(['\ufeff'+rws.map(function(x){return x.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\n')],{type:'text/csv'}),a=document.createElement('a');
      a.href=URL.createObjectURL(b);a.download='kinerja-terapis_'+st.FF+'_'+st.FT+'.csv';a.click();return;
    }
    if(t.id==='taddBtn'){
      var nm=($('taddNm').value||'').trim().toUpperCase(),hp=($('taddHp').value||'').replace(/\D/g,'');
      if(!nm)return alert('Isi nama terapis');
      var lst=k.getTerDetail();
      if(lst.some(function(x){return k.normTer(x.nama)===nm}))return alert('Nama terapis sudah ada');
      lst.push({nama:nm,hp:hp,aktif:true});k.setTerDetail(lst);renderTerapis();return;
    }
    var tact=t.closest&&t.closest('[data-tact]');
    if(tact){
      var idx=+tact.dataset.tact,lst2=k.getTerDetail();
      if(lst2[idx]){lst2[idx].aktif=!lst2[idx].aktif;k.setTerDetail(lst2);renderTerapis()}
      return;
    }
    if(t.id==='tsaveTim'){
      var lst3=k.getTerDetail();
      mn.querySelectorAll('.thp').forEach(function(inp){var ix=+inp.dataset.idx;if(lst3[ix])lst3[ix].hp=String(inp.value||'').replace(/\D/g,'')});
      k.setTerDetail(lst3);
      var msg=$('timMsg');if(msg)msg.textContent='Menyimpan...';
      k.api('terapisSimpan',{list:lst3}).then(function(){
        if(msg)msg.textContent='✅ Tersimpan ke server & disinkronkan.';
      }).catch(function(){
        if(msg)msg.textContent='✅ Tersimpan di perangkat ini (perbarui Apps Script Produk.gs bila ingin sinkron lintas HP).';
      });
    }
  });
  mn.addEventListener('change',function(e){
    var t=e.target;
    if(t.id==='tfter'){S.ter=t.value;if(S.ter)S.open[S.ter]=true;renderTerapis()}
    else if(t.id==='tfonly'){S.only=t.checked;renderTerapis()}
    else if(t.id==='tftips'){S.tipsOnly=t.checked;renderTerapis()}
    else if(t.id==='tkat'){S.kat=t.value;renderTerapis()}
    else if(t.id==='tklok'){S.klok=t.value;renderTerapis()}
  });
  mn.addEventListener('input',function(e){
    var t=e.target;
    if(t.id==='tkq'){S.kq=t.value;clearTimeout(S.tm);S.tm=setTimeout(renderTerapis,180);return}
    if(!t.classList||!t.classList.contains('fi'))return;
    var row=t.closest('[data-no]'),no=row.dataset.no,r=cari(k.getState().H||[],no);if(!r)return;
    var v=t.value,o2=origStr(r,k);
    if(v===''||(+v===k.num(r.fee_terapis)&&o2!==''))delete S.edit[no];else S.edit[no]=v;
    var ed=Object.prototype.hasOwnProperty.call(S.edit,no);
    row.classList.toggle('ed',ed);t.classList.toggle('bad',v!==''&&+v>(+r.total||0));S.msg='';drawFoot();
  });
  mn.addEventListener('keydown',function(e){
    if(e.key!=='Enter'||!e.target.classList||!e.target.classList.contains('fi'))return;
    e.preventDefault();
    var ins=[].slice.call(mn.querySelectorAll('.fi')),i=ins.indexOf(e.target);
    if(ins[i+1])ins[i+1].focus();
  });
}

window.renderTerapis=renderTerapis;
window.__terapisTest={rekap:rekap,calcKinerja:calcKinerja,S:S};
})();
