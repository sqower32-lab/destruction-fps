// Kariera: poziom konta, statystyki, odznaczenia, stroje postaci, sezon i ostatnie mecze. Wszystko wyłącznie za granie i bez wpływu na walkę.
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {ID} from './skel.js';
import {M} from './render.js';
import {ic} from './icons.js';
import {clamp,esc} from './util.js';
import {VIS,seen} from './skins.js';
import {ZMAPS} from './mapz.js';
import {TAPES} from './zkasety.js';
import {table} from './zchwala.js';
const g_=c=>c.g.set;
const $=i=>document.getElementById(i),n0=v=>Number.isFinite(v)&&v>0?Math.min(v,1e9):0,I=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
// stroje: trzy kolory kamuflażu od ciemnego do jasnego i kolor plam; warunek zdobycia
const C=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
export const FITS={
  las:{t:'Leśny',c:null,sw:['#3d4630','#7a7552','#6b4f38']},
  // osobne postacie: własny model zamiast przemalowanego munduru
  szturm:{t:'Szturmowiec',post:'szturm',sw:['#24313d','#5d7486','#1c232b'],lvl:1},najem:{t:'Najemnik',post:'najem',sw:['#3a1412','#8f3a30','#241c1a'],lvl:1},pancer:{t:'Pancerny',post:'pancer',sw:['#2a2c2c','#5c6058','#171818'],lvl:1},snaj:{t:'Snajper',post:'snaj',sw:['#5b4f2c','#a8935a','#3f3a22'],lvl:1},zwiad:{t:'Zwiadowczyni',post:'zwiad',sw:['#33402e','#7d8a63','#20261d'],lvl:1},
  pustynia:{t:'Pustynny',c:['#4a3a26','#c9a873','#8c5f38'],lvl:3},
  noc:{t:'Nocny',c:['#0b0f18','#2c3a55','#141a28'],lvl:6},
  miasto:{t:'Miejski',sw:['#2a2d30','#8d9396','#55595c'],c:['#141617','#4c5051','#2c3032'],lvl:9},
  ratownik:{t:'Ratownik',c:['#3a1c08','#f07a1e','#20242a'],lvl:12,bad:'medyk'},
  lawenda:{t:'Lawendowy',c:['#2a1a44','#a586d8','#5a3a86'],lvl:16},
  morski:{t:'Morski',c:['#06302f','#3db7a4','#0f5a5c'],lvl:20},
  karmin:{t:'Karminowy',c:['#2c0508','#c22a30','#5c0f16'],bad:'setka'},
  mistrz:{t:'Mistrz wyspy',c:['#17130a','#e0b13a','#5a4212'],bad:'mistrz'},
  zima:{t:'Zimowy',sw:['#4b575f','#aab6bd','#77868f'],c:['#23292d','#646c70','#3d464b'],sea:0},
  wiosna:{t:'Wiosenny',c:['#2f4a1e','#a9cf5c','#d98fb0'],sea:1},
  lato:{t:'Letni',c:['#7a2c3a','#ffb35c','#e0564a'],sea:2},
  jesien:{t:'Jesienny',c:['#3c1f0e','#c8742a','#7c3512'],sea:3},
  // z karnetu: wzór na tkaninie, kolor oporządzenia i nakrycie głowy
  polarnik:{t:'Polarnik',sw:['#c9561a','#20314a','#f2e8da'],c:['#1b2433','#d8621c','#22304a'],hat:'polarnik',kar:1},
  sweter:{t:'Świąteczny sweter',sw:['#8f1620','#f4efe2','#e8b64a'],c:[],pt:'knit',s:1.75,c4:['#5c0a12','#b8b1a0','#b8b1a0','#b07a1e'],gear:'#1c3a2a',hat:'czapka',kar:1},
  mikolaj:{t:'Mikołaj',sw:['#c0121a','#f6f3ee','#2a1210'],c:[],pt:'camo',s:1.2,c4:['#5e080c','#6d0a0f','#50060a','#7a0d12'],gear:'#26100e',hat:'mikolaj',kar:1},
  renifer:{t:'Renifer',sw:['#6b4326','#c79a68','#e01818'],c:['#3a2212','#b98552','#6b4326'],hat:'renifer',kar:1},
  yeti:{t:'Yeti',sw:['#e8f0f6','#9fb8c8','#4a5b6c'],c:[],pt:'feather',s:3.4,c4:['#46586a','#98abba','#2c3b4a','#c3d0da'],gear:'#30414f',hat:'yeti',kar:1},
  krol:{t:'Król zamieci',sw:['#07182c','#1f6f9f','#8fe6ff'],c:[],pt:'signs',s:1.6,c4:['#07182c','#123d60','#050d18','#6fdcff'],gear:'#2b5f86',g:3.2,hat:'krol',kar:1}
};
const fitMat={};
// kamuflaż przemalowany w cieniowaniu: tam, gdzie mundury obu drużyn różnią się kolorem, jest tkanina, a skóra i okucia zostają
export function fitOf(id,team){const F=FITS[id];if(!F?.c)return null;const k=id+team;if(fitMat[k])return fitMat[k];return fitMat[k]=M.outfit(F.c.map(C),team,F)}
// nakrycia głowy wiszą na kości głowy; model dociąga się, gdy jest pierwszy raz potrzebny
let HP=null,ICE=null;const HG={},hats=()=>HP||=fetch('assets/hats.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{for(const k in d)HG[k]=geo(d[k]);return HG}).catch(()=>{HP=null;return HG});
// nakrycie głowy do portretu; pierwsze użycie dociąga modele
export const hatOf=id=>{const h=FITS[id]?.hat;if(!h)return null;if(!HG[h])hats();return HG[h]||null};
export const hatRdy=id=>FITS[id]?.hat?hats():null;
function hat(s,id){if(s.hat){s.hat.removeFromParent();s.hat=null}const h=FITS[id]?.hat;if(!h||s.sp)return;const put=()=>{if(s.fit!==id||s.hat||!HG[h])return;const m=s.hat=new THREE.Mesh(HG[h],M.world);m.layers.set(2);m.castShadow=true;if(FITS[id].g){const q=new THREE.Mesh(HG[h],ICE||=new THREE.MeshBasicMaterial({color:new THREE.Color(.10,.62,1.15),transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));q.layers.set(0);q.scale.setScalar(1.012);m.add(q)}s.bones[ID.head].add(m)};HG[h]?put():hats().then(put)}
// me: 1 = postać gracza, 2 = podgląd w menu, który widać zawsze; reszta według Ustawień
const WS=new Set(),put_=s=>{const[id,me]=s.wr,t=s.team>1?1:s.team,ok=me===2||seen(VIS.m,me),m=ok?fitOf(id,t):null;s.fit=m?id:null;s.shape(ok?FITS[id]?.post:s.look);if(m)s.hi.material=s.lo.material=m;hat(s,s.fit)},gone=s=>s.gone||!s.root.parent;
export const wear=(s,id,me)=>{if(s.sp)return;if(WS.size>80)for(const q of WS)if(gone(q))WS.delete(q);WS.add(s);s.wr=[id,me];put_(s)};
// zmiana w Ustawieniach działa od razu na wszystkich, którzy stoją na mapie
export const rewear=()=>{for(const s of WS)if(gone(s))WS.delete(s);else if(!s.dropped)put_(s)};
// strój przeciwnej drużyny zależy od jej numeru, więc ludzie z jednego składu wyglądają tak samo
const KEYS=['las','pustynia','noc','szturm','miasto','ratownik','najem','lawenda','morski','pancer','karmin','zima','snaj','jesien','zwiad'];
export const teamFit=(t,seed=0)=>KEYS[(t*7+seed)%KEYS.length];
export const need=n=>500+110*Math.min(n,40);
const SEA=[['Zima','zima'],['Wiosna','wiosna'],['Lato','lato'],['Jesień','jesien']];
export function season(d=new Date()){const m=d.getMonth(),k=m===11||m<2?0:m<5?1:m<8?2:3,y=d.getFullYear()+(m===11?1:0),end=new Date(y,[2,5,8,11][k],1);return{k,id:y+'-'+k,t:`${SEA[k][0]} ${y}`,left:Math.max(1,Math.ceil((end-d)/864e5))}}
// odznaczenia: ikona, nazwa, opis, postęp i cel
export const BADGE={
  krew:['boom','Pierwsza krew','Wyeliminuj przeciwnika w Battle Royale',s=>s.k,1],
  top:['star','Dziesiątka','Dojdź do pierwszej dziesiątki albo trójki drużyn',s=>s.top,1],
  mistrz:['bolt','Mistrz wyspy','Wygraj mecz Battle Royale',s=>s.w,1],
  piatka:['chg','Pięć jednym meczem','Pięć eliminacji w jednym meczu',s=>s.bk,5],
  setka:['head','Setka','Sto eliminacji w Battle Royale',s=>s.k,100],
  medyk:['hands','Medyk polowy','Podnieś dziesięciu rannych kolegów',s=>s.r,10],
  razem:['shell','Razem do końca','Wygraj jako drużyna',s=>s.tw,1],
  kierowca:['auto','Kierowca','Przejedź 20 kilometrów',s=>s.km,20],
  skarbnik:['key','Kasiarz','Otwórz sto skrzyń',s=>s.ch,100],
  bunkry:['lock','Zejście pod ziemię','Otwórz tajny bunkier',s=>s.bu,1],
  gwiazda:['meteor','Łowca gwiazd','Zabierz rdzeń meteorytu',s=>s.mc,1],
  konwoj:['truck','Rabuś','Rozbij konwój z zaopatrzeniem',s=>s.kv,1],
  burza:['cloud','Burzowy spacer','Spędź w burzy łącznie dwie minuty',s=>s.st/60,2],
  czlapak:['eye','Weteran','Rozegraj 25 meczów Battle Royale',s=>s.g,25],
  zfala:['boom','Dziesiąta fala','Zombie: przetrwaj 10 fal w jednej grze',s=>s.zw,10],
  zfala2:['bolt','Nieumarły','Zombie: przetrwaj 20 fal w jednej grze',s=>s.zw,20],
  ztys:['head','Czyściciel','Zabij tysiąc zombie',s=>s.zk,1000],
  zboss:['star','Pogromca','Pokonaj dziesięciu bossów w Zombie',s=>s.zb,10],
  zsek:['key','Tajna misja','Ukończ tajną misję na dowolnej mapie Zombie',s=>s.zq,1],
  zsek5:['lock','Wszystkie odpowiedzi','Ukończ tajne misje na pięciu mapach Zombie',s=>s.zqa,5],
  zewak:['supply','Ostatni lot','Ucieknij śmigłowcem w Zombie',s=>s.ze,1],
  zciesla:['chg','Cieśla','Przybij 500 desek w oknach',s=>s.zf,500]
};
export class Career{
  constructor(g){this.g=g;const o=g.set.car||{},s=o.s||{},S={};for(const k of['g','w','tw','top','k','bk','kn','r','d','t','km','ch','bu','mc','kv','st'])S[k]=n0(s[k]);this.v=g.set.car={xp:n0(o.xp),s:S,bp:n0(o.bp)||0,b:Array.isArray(o.b)?o.b.filter(k=>BADGE[k]):[],f:Array.isArray(o.f)?o.f.filter(k=>FITS[k]):[],on:FITS[o.on]?o.on:'las',h:Array.isArray(o.h)?o.h.slice(0,12):[],se:o.se&&typeof o.se==='object'?o.se:{},em:o.em};if(!this.has(this.v.on))this.v.on='las'}
  at(xp=this.v.xp){let n=1,x=xp;while(n<200&&x>=need(n)){x-=need(n);n++}return{n,x,need:need(n)}}
  has(id){const F=FITS[id];return id==='las'||!!F&&(F.lvl&&this.at().n>=F.lvl||F.bad&&this.v.b.includes(F.bad)||this.v.f.includes(id))}
  how(id){const F=FITS[id];return F.kar?'karnet':F.lvl&&F.bad?`poziom ${F.lvl} albo „${BADGE[F.bad][1]}”`:F.lvl?`poziom ${F.lvl}`:F.bad?`odznaczenie „${BADGE[F.bad][1]}”`:`sezon ${SEA[F.sea][0].toLowerCase()}`}
  // koniec meczu; zwraca zestawienie do ekranu wyników
  gain(a){const g=this.g,v=this.v,s=v.s,L=[],add=(t,n)=>{n=Math.round(n);if(n>0)L.push([t,n])},lv0=this.at().n,had=Object.keys(FITS).filter(k=>this.has(k)),B0=v.b.slice();
    if(a.br){const y=a.you,T=a.tm.T.length,p=y.place||T,c=a.cnt,win=p===1;add('Rozegrany mecz',80);add('Eliminacje',y.kills*100);add('Powaleni',(y.kn||0)*30);add('Uratowani koledzy',(y.res||0)*90);add('Czas przeżycia',a.lt*.9);add('Miejsce',Math.max(0,1-(p-1)/Math.max(1,T-1))**1.6*450);if(win)add('Zwycięstwo',500);add('Skrzynie',Math.min(20,c.ch)*8);add('Cele na wyspie',c.bu*150+c.mc*120+c.kv*120);
      s.g++;if(win){s.w++;if(a.sq>1)s.tw++}if(a.sq>1?p<=3:p<=10)s.top++;s.k+=y.kills;s.bk=Math.max(s.bk,y.kills);s.kn+=y.kn||0;s.r+=y.res||0;s.d+=y.dmg;s.t+=a.lt;s.km+=c.km/1000;s.ch+=c.ch;s.bu+=c.bu;s.mc+=c.mc;s.kv+=c.kv;s.st+=c.st;v.bp=v.bp?Math.min(v.bp,p):p;v.h.unshift({d:Date.now(),p,T,k:y.kills,m:Math.round(y.dmg),q:a.sq,t:Math.round(a.lt),n:a.ev?.arc?.n||''});v.h.length=Math.min(12,v.h.length)}
    else if(a.inf){const y=a.you;add('Rozegrana gra',60);add('Przetrwany czas',Math.round((y.inf?y.tz:210)*1.1));add('Zarażone osoby',y.zar*60);add('Zabite zombie',Math.min(500,y.kills*18));if(a.won)add('Wygrana',250)}
    else if(a.zom){const y=a.you,w=a.done_;add('Rozegrana gra',50);add('Przetrwane fale',w*45+Math.max(0,w-10)*25);add('Zabite zombie',Math.min(900,y.kills*2.2));add('Trafienia w głowę',Math.min(300,y.hs));add('Bossowie',a.stats.boss*120);add('Uratowani koledzy',y.res*60);if(a.quest?.fin)add('Tajna misja',700);if(a.won)add('Ewakuacja',400)}
    else{add('Rozegrany mecz',50);add('Punkty w meczu',Math.min(900,a.you.pts*.14));if(a.result().win)add('Zwycięstwo',120)}
    const n=L.reduce((x,q)=>x+q[1],0);v.xp+=n;this.zs();for(const k in BADGE)if(!v.b.includes(k)&&BADGE[k][3](s)>=BADGE[k][4])v.b.push(k);const lv=this.at().n,got=[];if(lv>lv0){g.vault.v.coin+=(lv-lv0)*50;got.push([ic('coin'),`Poziom ${lv}`,`${(lv-lv0)*50} monet`])}
    // karnet: punkty z meczu i zadania dnia
    if(g.ka)got.push(...g.ka.gain(n,a));
    for(const k of v.b)if(!B0.includes(k))got.push([ic(BADGE[k][0]),'Odznaczenie: '+BADGE[k][1],BADGE[k][2]]);for(const k in FITS)if(!had.includes(k)&&this.has(k)&&!FITS[k].c===false&&!got.some(q=>q[2]==='Strój: '+FITS[k].t))got.push([this.sw(k),'Nowy strój',FITS[k].t]);g.save();return{L,n,lv0,got,...this.at()}}
  // liczby z Zombie dołączone do statystyk konta
  zs(){const z=this.g.set.zs||{},s=this.v.s;s.zw=n0(z.w);s.zk=n0(z.k);s.zb=n0(z.b);s.zq=n0(z.q);s.ze=n0(z.e);s.zf=n0(z.f);s.zqa=Object.keys(this.g.set.zq||{}).length;return z}
  sw(k){const F=FITS[k],c=F.sw||F.c;return`<i class="fsw" style="--a:${c[0]};--b:${c[1]};--c:${c[2]}"></i>`}
  // kasety znalezione w falach zombie: treść widać po odsłuchaniu
  tapes(){const K=g_(this).zx?.k||{},has=(m,i)=>Array.isArray(K[m])&&K[m].includes(i),A_=Object.entries(TAPES),n=A_.reduce((a,[m,L])=>a+L.filter((_,i)=>has(m,i)).length,0),T=A_.reduce((a,[,L])=>a+L.length,0);return`<h3>Kasety z Zombie<em>${n} z ${T}</em></h3><div class="ktl">${A_.map(([m,L])=>`<details><summary>${ZMAPS[m]?.t||m}<em>${L.filter((_,i)=>has(m,i)).length} z ${L.length}</em></summary>${L.map(([t,s],i)=>has(m,i)?`<p><b>${esc(t)}</b>${esc(s)}</p>`:'<p class="no">Jeszcze nieznaleziona</p>').join('')}</details>`).join('')}</div>`}
  // zestawienie na ekranie końcowym
  html(r){return`<h3>Poziom konta ${r.n}</h3><div class="cxb"><i style="--v:${clamp(r.x/r.need)*100}%"></i><span>${I(r.x)} z ${I(r.need)} pkt</span></div><div class="xpl">${r.L.map(([t,n])=>`<span>${t}<b>+${n}</b></span>`).join('')}</div>${r.got.length?`<ul class="xpg">${r.got.map(([i,t,d])=>`<li>${i}<span><b>${esc(t)}</b>${esc(d)}</span></li>`).join('')}</ul>`:''}`}
  open(){this.draw();this.g.ui.show('career')}
  pick(k){if(!this.has(k))return;this.v.on=k;this.g.save();this.g.audio.uiTick();const L=this.g.lobby;if(L){L.key='';L.refresh()}this.draw()}
  draw(){const Z=this.zs(),v=this.v,s=v.s,a=this.at(),hm=t=>t>=3600?`${Math.floor(t/3600)} h ${Math.floor(t%3600/60)} min`:`${Math.floor(t/60)} min`;
    $('carb').innerHTML=`<div class="clv"><b>${a.n}</b><div><strong>Poziom konta</strong><div class="cxb"><i style="--v:${clamp(a.x/a.need)*100}%"></i><span>${I(a.x)} z ${I(a.need)} pkt</span></div></div></div>
<h3>Strój</h3>${this.g.set.skm===0?'<p class="mt">Skiny postaci są wyłączone w Ustawieniach, więc w grze ich nie widać.</p>':''}<div class="fits">${Object.keys(FITS).map(k=>{const h=this.has(k);return`<button data-fit="${k}" aria-pressed="${v.on===k}" class="${h?'':'no'}">${this.sw(k)}<span>${FITS[k].t}${h?'':`<small>${this.how(k)}</small>`}</span></button>`}).join('')}</div>
<h3>Battle Royale</h3><dl class="cst">${[['Mecze',s.g],['Wygrane',s.w],['Najlepsze miejsce',v.bp||'brak'],['Eliminacje',s.k],['Najwięcej w meczu',s.bk],['Powaleni',s.kn],['Uratowani',s.r],['Zadane obrażenia',I(s.d)],['Czas na wyspie',hm(s.t)],['Przejechane',s.km.toFixed(1).replace('.',',')+' km'],['Otwarte skrzynie',s.ch],['Eliminacje na mecz',s.g?(s.k/s.g).toFixed(1).replace('.',','):'0']].map(([k,x])=>`<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>
<h3>Zombie</h3><dl class="cst">${[['Gry',n0(Z.g)],['Najwięcej fal',n0(Z.w)],['Zabite zombie',I(n0(Z.k))],['Trafienia w głowę',I(n0(Z.h))],['Bossowie',n0(Z.b)],['Uratowani',n0(Z.r)],['Przybite deski',I(n0(Z.f))],['Tajne misje',n0(Z.q)],['Misje poboczne',Object.values(g_(this).zx?.m||{}).reduce((a,b)=>a+n0(b),0)],['Zlecenia',n0(g_(this).zx?.o)],['Ewakuacje',n0(Z.e)],['Czas z hordą',hm(n0(Z.t))],...Object.entries(ZMAPS).map(([k,m])=>[m.t,g_(this).zr?.[k]?.w?'fala '+n0(g_(this).zr[k].w):'brak'])].map(([k,x])=>`<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>
${[['inf','Ranking Zarażenia'],['fale','Ranking fal zombie']].map(([m,t])=>{const h=table(g_(this).zrk?g_(this):{},m);return h?`<h3>${t}</h3>${h}`:''}).join('')}${this.tapes()}<h3>Odznaczenia<em>${v.b.length} z ${Object.keys(BADGE).length}</em></h3><ul class="bad">${Object.entries(BADGE).map(([k,[i,t,d,f,n]])=>{const ok=v.b.includes(k),q=Math.min(n,f(s));return`<li class="${ok?'ok':''}">${ic(i)}<span><b>${t}</b>${d}${ok||n===1?'':`<small>${I(Math.floor(q))} z ${n}</small>`}</span></li>`}).join('')}</ul>
<h3>Ostatnie mecze</h3>${v.h.length?`<table class="his"><thead><tr><th>Miejsce</th><th>Zab.</th><th>Obrażenia</th><th>Czas</th><th>Scenariusz</th></tr></thead><tbody>${v.h.map(h=>`<tr class="${h.p===1?'win':''}"><td>${n0(h.p)} z ${n0(h.T)}</td><td>${n0(h.k)}</td><td>${n0(h.m)}</td><td>${Math.floor(n0(h.t)/60)}:${String(n0(h.t)%60).padStart(2,'0')}</td><td>${esc(String(h.n||'').slice(0,40))}</td></tr>`).join('')}</tbody></table>`:'<p>Tu pojawi się historia meczów Battle Royale.</p>'}`}
}
