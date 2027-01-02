(function(){
var LISTE = [
['ac40','AC40 Saf Ses Odyometresi'],['konusma','Konuşma Odyometresi'],['ling6','Ling-6 Doğrulama'],
['vokoder','CI Vokoder Simülatörü'],['rt60','RT60 Oda Akustiği'],['hood','Hood Maskeleme'],
['rgdt','RGDT Boşluk Testi'],['snr','Gürültüde Konuşma (SNR-50)'],['tinnitus','Tinnitus & Notch'],
['timpanometri','Timpanometri (AT235)'],['oae','OAE Otoakustik Emisyon'],['abr','ABR / BERA'],
['vestibuler','Vestibüler Lab (vHIT·VNG)'],['sisi','SISI · Tone Decay'],['hit','HIT Test Kutusu'],
['assr','ASSR Çoklu-Frekans'],['rem-fit','REM-FIT & NAL-NL2'],['vemp','cVEMP · oVEMP'],
['capd','CAPD şitsel İşlemleme'],['ten','TEN Ölü Bölge'],['vng','VNG & Kalorik'],
['otoskop','Dijital Video Otoskopi'],['coupler-box','2cc Coupler Kutusu'],['yenidogan-tarama','Yenidoğan Taraması'],
['koklear-implant','Koklear mplant MAP'],['vhit','vHIT Video Head Impulse'],['wbt','Geniş Bant Timpanometri']
];
var _ctx=null;
function ac(){if(!_ctx){var A=window.AudioContext||window.webkitAudioContext;if(A)_ctx=new A();}if(_ctx&&_ctx.state==='suspended')_ctx.resume();return _ctx;}
function ton(hz,db,sn){var c=ac();if(!c)return;var o=c.createOscillator(),g=c.createGain();o.frequency.value=hz;var a=Math.min(.32,Math.max(.008,Math.pow(10,(db-85)/35)));g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(a,c.currentTime+.015);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+(sn||.35));o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+(sn||.35)+.02);}
function gap(ms){var c=ac();if(!c)return;[0,(Number(ms)||10)/1000].forEach(function(off){var o=c.createOscillator(),g=c.createGain();o.frequency.value=2000;g.gain.setValueAtTime(.25,c.currentTime+off);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+off+.018);o.connect(g);g.connect(c.destination);o.start(c.currentTime+off);o.stop(c.currentTime+off+.02);});}
function slugBul(){var m=location.pathname.toLowerCase().match(/\/cihaz\/([a-z0-9_-]+)/);return(m&&m[1]&&m[1]!=='gruplar')?(m[1]==='rem'?'rem-fit':m[1]):'ac40';}
function cihazUrl(s){return(/\.html$/i.test(location.pathname)||location.hostname.indexOf('nextr.tr')!==-1)?('/cihaz/'+s+'/index.html'):('/cihaz/'+s);}
function kur(){
if(document.getElementById('sudNavPill'))return;
var s=slugBul(),idx=0; for(var i=0;i<LISTE.length;i++)if(LISTE[i][0]===s){idx=i;break;}
var on=LISTE[(idx-1+LISTE.length)%LISTE.length], sn=LISTE[(idx+1)%LISTE.length], ak=LISTE[idx];
var pill=document.createElement('nav'); pill.id='sudNavPill'; pill.className='sud-nav-pill';
pill.innerHTML='<a class="sud-nav-btn" href="'+cihazUrl(on[0])+'">◀ Önceki</a><span class="sud-nav-mid">'+String(idx+1).padStart(2,'0')+'/27 · '+ak[1]+'</span><a class="sud-nav-btn" href="'+cihazUrl(sn[0])+'">Sonraki ▶</a>'+(s!=='ac40'?'<button type="button" class="sud-nav-btn" id="sudTogBtn" style="border-color:#f59e0b;color:#fcd34d">Şasi</button>':'');
document.body.appendChild(pill);
if(s==='ac40')return;
var stg=document.createElement('section'); stg.id='sudInstStage'; stg.className='sud-inst-stage';
var sol='', sag='<canvas id="sudInstCanvas" class="sud-inst-canvas" width="560" height="220"></canvas>';
if(s==='ling6') sol='<div class="sud-inst-lbl">LING-6 FONEM ORG TUŞLARI</div><div class="sud-inst-keys">'+[['/m/ 250Hz',250],['/u/ 320Hz',320],['/a/ 750Hz',750],['/i/ 2200Hz',2200],['/ş/ 3800Hz',3800],['/s/ 6000Hz',6000]].map(function(x){return '<button type="button" class="sud-inst-key" data-hz="'+x[1]+'">'+x[0]+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">Fonem Hazır</div>';
else if(s==='konusma'||s==='capd') sol='<div class="sud-inst-lbl">SRT / WRS KELME PAD</div><div class="sud-inst-keys">'+['ARABA','TELEFON','PENCERE','KELEBEK','BLGSAYAR','MERDVEN'].map(function(k){return '<button type="button" class="sud-inst-key" data-hz="1000">'+k+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">Ayırt Etme: %96</div>';
else if(s==='rgdt') sol='<div class="sud-inst-lbl">RGDT ÇFT KLK BOŞLUK TUŞLARI</div><div class="sud-inst-keys">'+[0,2,5,10,20,40].map(function(ms){return '<button type="button" class="sud-inst-key" data-gap="'+ms+'">'+ms+' ms</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">Boşluk Eşiği: 5 ms</div>';
else if(s==='sisi'||s==='ten'||s==='snr'||s==='rt60'||s==='hood'||s==='tinnitus') sol='<div class="sud-inst-lbl">DÖNER FREKANS &amp; REKRÜTMAN KADRANI</div><div class="sud-inst-knob-row"><div class="sud-inst-dial" id="sudDialVal">1000 Hz</div><input type="range" id="sudKnobRange" min="125" max="12000" step="25" value="1000" style="flex:1;accent-color:#f59e0b"></div><div class="sud-inst-keys">'+['+1 dB Darbe','+2 dB Darbe','Notch Maske','RT60 Impulse'].map(function(b){return '<button type="button" class="sud-inst-key" data-hz="1000">'+b+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">1000 Hz · 60 dB HL</div>';
else if(s==='vokoder'||s==='koklear-implant'||s==='rem-fit'||s==='hit'||s==='coupler-box') sol='<div class="sud-inst-lbl">6-KANAL KAZANÇ / ELEKTROT MAP FADER</div><div class="sud-inst-faders">'+['250/Ch1','500/Ch3','1k/Ch5','2k/Ch7','4k/Ch9','6k/Ch12'].map(function(b,i){return '<div class="sud-inst-fader-col"><input type="range" min="0" max="45" value="'+(16+i*3)+'"><div style="font-size:10px;color:#cbd5e1">'+b+'</div></div>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">NAL-NL2 / MAP Aktif</div>';
else if(s==='otoskop'){ sol='<div class="sud-inst-lbl">TMPANK MEMBRAN GÖRÜNÜM SEÇC</div><div class="sud-inst-keys">'+[['Normal','#38bdf8','Sağlam Sedefli Zar'],['Akut Otitis','#ef4444','Hiperemik Bombeli Zar'],['Efüzyon','#f59e0b','Sıvı Seviyesi & Hava'],['Perforasyon','#a855f7','Santral Perforasyon']].map(function(o){return '<button type="button" class="sud-inst-key" data-oto="'+o[1]+'|'+o[2]+'">'+o[0]+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">LED Işık: %85</div>'; sag='<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px"><div id="sudOtoLens" class="sud-oto-lens" style="background:radial-gradient(circle at 40% 35%,#475569,#0f172a)">Sağlam Sedefli Zar</div><span class="sud-inst-lbl">DJTAL VDEO OTOSKOP LENS</span></div>'; }
else if(s==='timpanometri'||s==='wbt') sol='<div class="sud-inst-lbl">HAVA POMPASI DÖNER BASINÇ KADRANI</div><div class="sud-inst-knob-row"><div class="sud-inst-dial" id="sudDialVal">0 daPa</div><input type="range" id="sudPressRange" min="-400" max="200" step="10" value="0" style="flex:1;accent-color:#38bdf8"></div><div class="sud-inst-keys">'+['Tip A','Tip B','Tip C','226/1000 Hz'].map(function(t){return '<button type="button" class="sud-inst-key" data-hz="226">'+t+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">Tepe: 0.85 ml</div>';
else if(s==='abr'||s==='assr'||s==='vemp'||s==='oae'||s==='yenidogan-tarama') sol='<div class="sud-inst-lbl">ELEKTROT EMPEDANS &amp; UYARAN TETK</div><div class="sud-inst-keys">'+['Klik 80 dBnHL','Tone-Burst 1k','Rarefaction','DP-Gram 1-8k'].map(function(u){return '<button type="button" class="sud-inst-key" data-gap="4">'+u+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">Dalga V: 5.62 ms · SNR: +14.8 dB</div>';
else sol='<div class="sud-inst-lbl">vHIT BAŞ TME &amp; KALORK KONSOL</div><div class="sud-inst-keys">'+['Sol Lateral','Sağ Lateral','LARP','RALP','Sıcak 44°C','Soğuk 30°C'].map(function(v){return '<button type="button" class="sud-inst-key" data-hz="500">'+v+'</button>';}).join('')+'</div><div class="sud-inst-val" id="sudInstInfo">VOR Kazanç: 0.96 · Parezi: %4</div>';
stg.innerHTML='<div class="sud-inst-top"><span class="sud-inst-badge"><span class="sud-inst-led"></span>'+ak[1]+'</span><span class="sud-inst-lbl">Mod: '+s.toUpperCase()+'</span></div><div class="sud-inst-grid"><div class="sud-inst-box">'+sol+'</div><div class="sud-inst-box">'+sag+'</div></div>';
document.body.appendChild(stg);
var tog=document.getElementById('sudTogBtn'); if(tog)tog.onclick=function(){stg.classList.toggle('is-hidden');};
var faz=0,aktHz=1000;
stg.querySelectorAll('[data-hz]').forEach(function(b){b.onclick=function(){aktHz=Number(b.dataset.hz);ton(aktHz,60,.38);var i=document.getElementById('sudInstInfo');if(i)i.textContent='Frekans: '+aktHz+' Hz (60 dB)';};});
stg.querySelectorAll('[data-gap]').forEach(function(b){b.onclick=function(){var g=Number(b.dataset.gap);gap(g);var i=document.getElementById('sudInstInfo');if(i)i.textContent='Tetik: '+g+' ms';};});
stg.querySelectorAll('[data-oto]').forEach(function(b){b.onclick=function(){var p=b.dataset.oto.split('|');var l=document.getElementById('sudOtoLens');if(l){l.style.borderColor=p[0];l.style.boxShadow='0 0 32px '+p[0];l.textContent=p[1];}};});
var kr=document.getElementById('sudKnobRange'); if(kr)kr.oninput=function(){aktHz=Number(kr.value);document.getElementById('sudDialVal').textContent=aktHz+' Hz';ton(aktHz,55,.12);};
var pr=document.getElementById('sudPressRange'); if(pr)pr.oninput=function(){document.getElementById('sudDialVal').textContent=pr.value+' daPa';};
var cnv=document.getElementById('sudInstCanvas');
if(cnv&&cnv.getContext){var ctx=cnv.getContext('2d');setInterval(function(){faz+=.14;ctx.fillStyle='#050914';ctx.fillRect(0,0,cnv.width,cnv.height);ctx.strokeStyle='#38bdf8';ctx.lineWidth=2.3;ctx.beginPath();for(var x=0;x<cnv.width;x++){var y=cnv.height/2+Math.sin((x*.04*(aktHz/1000))+faz)*44*Math.sin(x/cnv.width*Math.PI);if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();},45);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kur);else kur();
})();
