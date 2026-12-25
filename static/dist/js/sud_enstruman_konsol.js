(function(){
var _ctx = null;
function ac(){ if(!_ctx){ var A=window.AudioContext||window.webkitAudioContext; if(A)_ctx=new A(); } if(_ctx&&_ctx.state==='suspended')_ctx.resume(); return _ctx; }
function ton(hz,db,sn){ var c=ac(); if(!c)return; var o=c.createOscillator(),g=c.createGain(); o.frequency.value=hz; var a=Math.min(.32,Math.max(.008,Math.pow(10,(db-85)/35))); g.gain.setValueAtTime(.0001,c.currentTime); g.gain.exponentialRampToValueAtTime(a,c.currentTime+.015); g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+(sn||.35)); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+(sn||.35)+.02); }
function gap(ms){ var c=ac(); if(!c)return; [0,(Number(ms)||10)/1000].forEach(function(off){ var o=c.createOscillator(),g=c.createGain(); o.frequency.value=2000; g.gain.setValueAtTime(.25,c.currentTime+off); g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+off+.018); o.connect(g); g.connect(c.destination); o.start(c.currentTime+off); o.stop(c.currentTime+off+.02); }); }
function slugBul(){
var m=location.pathname.toLowerCase().match(/\/cihaz\/([a-z0-9_-]+)/);
if(m&&m[1]&&m[1]!=='gruplar')return m[1];
var q=new URLSearchParams(location.search).get('cihaz'); if(q)return q.toLowerCase();
var t=(document.title||'').toLowerCase();
var map=[['ling','ling6'],['konuşma','konusma'],['srt','konusma'],['rgdt','rgdt'],['sisi','sisi'],['ten','ten'],['snr','snr'],['tinnitus','tinnitus'],['vokoder','vokoder'],['koklear','koklear-implant'],['rt60','rt60'],['capd','capd'],['hood','hood'],['otoskop','otoskop'],['geniş bant','wbt'],['timpanometri','timpanometri'],['yenidoğan','yenidogan-tarama'],['oae','oae'],['assr','assr'],['vemp','vemp'],['abr','abr'],['rem','rem-fit'],['coupler','coupler-box'],['hit','hit'],['vhit','vhit'],['vng','vng'],['vestibüler','vestibuler']];
for(var i=0;i<map.length;i++)if(t.indexOf(map[i][0])!==-1)return map[i][1];
return 'ac40';
}
function kur(){
if(document.getElementById('sudInstDock'))return;
var bar=document.querySelector('.nx-a5-bar'); if(!bar||!bar.parentNode)return;
var s=slugBul(), ad=(document.querySelector('.nx-a5-brand')||{}).textContent||s.toUpperCase();
var dock=document.createElement('section'); dock.id='sudInstDock'; dock.className='sud-inst-dock';
var sol='';
if(s==='ling6') sol='<div class="sud-inst-lbl">LING-6 FONEM ORG TUŞLARI</div><div class="sud-inst-keys">'+[['/m/ 250Hz',250],['/u/ 320Hz',320],['/a/ 750Hz',750],['/i/ 2200Hz',2200],['/ş/ 3800Hz',3800],['/s/ 6000Hz',6000]].map(function(x){return '<button type="button" class="sud-inst-key" data-hz="'+x[1]+'">'+x[0]+'</button>';}).join('')+'</div>';
else if(s==='konusma') sol='<div class="sud-inst-lbl">SRT / WRS KELME PAD &amp; SKOR</div><div class="sud-inst-keys">'+['ARABA','TELEFON','PENCERE','KELEBEK','BLGSAYAR','MERDVEN'].map(function(k){return '<button type="button" class="sud-inst-key" data-hz="1000">'+k+'</button>';}).join('')+'</div>';
else if(s==='rgdt') sol='<div class="sud-inst-lbl">RGDT ÇFT KLK BOŞLUK TUŞLARI</div><div class="sud-inst-keys">'+[0,2,5,10,20,40].map(function(ms){return '<button type="button" class="sud-inst-key" data-gap="'+ms+'">'+ms+' ms</button>';}).join('')+'</div>';
else if(s==='vokoder'||s==='koklear-implant'||s==='rem-fit'||s==='hit'||s==='coupler-box') sol='<div class="sud-inst-lbl">6-KANAL KAZANÇ / ELEKTROT MAP FADER</div><div class="sud-inst-faders">'+['Ch1','Ch3','Ch5','Ch7','Ch9','Ch12'].map(function(b,i){return '<div class="sud-inst-fader-col"><input type="range" min="0" max="45" value="'+(15+i*3)+'"><div style="font-size:10px;color:#cbd5e1">'+b+'</div></div>';}).join('')+'</div>';
else if(s==='timpanometri'||s==='wbt'||s==='otoskop') sol='<div class="sud-inst-lbl">MMTANS BASINÇ &amp; TMPANOGRAM MODU</div><div class="sud-inst-keys">'+['Tip A (Normal)','Tip B (Sıvılı)','Tip C (Negatif)','226 / 1000 Hz'].map(function(t){return '<button type="button" class="sud-inst-key" data-hz="226">'+t+'</button>';}).join('')+'</div>';
else if(s==='abr'||s==='assr'||s==='vemp'||s==='oae'||s==='yenidogan-tarama') sol='<div class="sud-inst-lbl">ELEKTROFZYOLOJ &amp; OAE UYARAN TETK</div><div class="sud-inst-keys">'+['Klik 80 dBnHL','Tone-Burst 1k','Rarefaction','Condensation'].map(function(u){return '<button type="button" class="sud-inst-key" data-gap="4">'+u+'</button>';}).join('')+'</div>';
else if(s==='vestibuler'||s==='vhit'||s==='vng') sol='<div class="sud-inst-lbl">vHIT BAŞ TME &amp; KALORK KONSOL</div><div class="sud-inst-keys">'+['Sol Lateral','Sağ Lateral','LARP','RALP','Sıcak 44°C','Soğuk 30°C'].map(function(v){return '<button type="button" class="sud-inst-key" data-hz="500">'+v+'</button>';}).join('')+'</div>';
else sol='<div class="sud-inst-lbl">SAF SES &amp; MASKE ENSTRÜMAN PANEL</div><div class="sud-inst-keys">'+[250,500,1000,2000,4000,8000].map(function(h){return '<button type="button" class="sud-inst-key" data-hz="'+h+'">'+h+' Hz</button>';}).join('')+'</div>';
dock.innerHTML='<div class="sud-inst-head"><span class="sud-inst-badge"><span class="sud-inst-led"></span>'+ad+' · ENSTRÜMAN KONSOLU</span><span class="sud-inst-lbl" id="sudInstInfo">Mod: '+s.toUpperCase()+' · Web Audio Aktif</span></div><div class="sud-inst-grid"><div class="sud-inst-box">'+sol+'</div><div class="sud-inst-box"><canvas id="sudInstCanvas" class="sud-inst-canvas" width="520" height="150"></canvas></div></div>';
bar.parentNode.insertBefore(dock,bar.nextSibling);
var faz=0, aktHz=1000;
dock.querySelectorAll('[data-hz]').forEach(function(b){ b.onclick=function(){ aktHz=Number(b.dataset.hz); ton(aktHz,60,.38); var i=document.getElementById('sudInstInfo'); if(i)i.textContent='Aktif Frekans: '+aktHz+' Hz (60 dB HL)'; }; });
dock.querySelectorAll('[data-gap]').forEach(function(b){ b.onclick=function(){ var g=Number(b.dataset.gap); gap(g); var i=document.getElementById('sudInstInfo'); if(i)i.textContent='Boşluk/Uyaran Tetik: '+g+' ms'; }; });
var cnv=document.getElementById('sudInstCanvas');
if(cnv&&cnv.getContext){
var ctx=cnv.getContext('2d');
setInterval(function(){
faz+=0.14; ctx.fillStyle='#050914'; ctx.fillRect(0,0,cnv.width,cnv.height);
ctx.strokeStyle='#38bdf8'; ctx.lineWidth=2.2; ctx.beginPath();
for(var x=0;x<cnv.width;x++){ var y=cnv.height/2+Math.sin((x*0.04*(aktHz/1000))+faz)*34*Math.sin(x/cnv.width*Math.PI); if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y); }
ctx.stroke();
},45);
}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kur);else kur();
})();
