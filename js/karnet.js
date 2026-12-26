// Karnet bojowy: 30 poziomów za granie, ścieżka darmowa i premium za monety z gry, codzienne zadania i podgląd nagród na żywo.
import * as THREE from 'three';
import {M} from './render.js';
import {A} from './assets.js';
import {Soldier} from './soldier.js';
import {skin,isGlove,SKINS} from './skins.js';
import {isCharm,CHARMS,chImg,loadCharms} from './charms.js';
import {EMO,EMI_} from './emotes.js';
import {FITS,season,wear} from './career.js';
import {ORDER} from './weapons.js';
import {load as crates} from './crates.js';
import {fill} from './loadout.js';
import {ic,coin} from './icons.js';
import {clamp,damp,esc} from './util.js';
const $=i=>document.getElementById(i),n0=v=>Number.isFinite(v)&&v>0?Math.min(Math.floor(v),1e9):0,SIL=new URL('assets/ui/',document.baseURI).href,I=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
export const LV=800,MAX=30,COST=10000,STEP=600,OVER=150;
const BX=[['wood','Skrzynka drewniana'],['steel','Skrzynka stalowa'],['charm','Skrzynka z breloczkiem'],['stat','Skrzynka StatTrak'],['gold','Złota skrzynka']];
// c = monety, b = skrzynka (n sztuk), s = skin, rękawice albo breloczek, f = strój, e = emotka
const WINTER={
  f:[{c:150},{b:0},0,{c:200},{s:'k_plat'},0,{b:2},0,{c:250},{f:'polarnik'},{b:0,n:2},{s:'c_pie'},0,{b:1},{s:'k_pier'},0,{c:300},{b:3},0,{f:'zima'},{b:1},{c:400},0,{b:2},{e:'brawo'},{b:1,n:2},{c:500},{b:4},0,{s:'k_szron'}],
  p:[{s:'k_swet'},{b:1,n:2},{s:'c_bal'},{b:2,n:2},{s:'g_swet'},{c:500},{f:'sweter'},{b:3,n:2},{s:'k_lask'},{e:'kozak'},{b:4},{s:'c_dzw'},{b:1,n:3},{f:'mikolaj'},{s:'k_krys'},{b:4},{f:'renifer'},{c:700},{s:'g_lod'},{e:'salto'},{b:4,n:2},{s:'k_wilk'},{b:3,n:3},{s:'c_pla'},{f:'yeti'},{b:4,n:2},{e:'aniolek'},{s:'k_znak'},{b:4,n:3},{f:'krol',s:'k_zam'}]};
// pozostałe pory roku: strój sezonu, skrzynki i monety
const OTHER=f=>({f:Array.from({length:MAX},(_,i)=>i===9?{f}:i%3===2?0:i%3?{b:[0,2,1,3][i%4]}:{c:150+i*12}),p:Array.from({length:MAX},(_,i)=>i%5===4?{b:4,n:1+(i>14)}:i%2?{b:[1,2,3][i%3],n:2+(i>18)}:{c:350+i*15})});
export const rewards=k=>k===0?WINTER:OTHER(['zima','wiosna','lato','jesien'][k]);
// zadania dnia: z każdej grupy jedno, wylosowane z daty; trzy ilości to trzy progi poziomu karnetu, 0 = zadanie pojawia się dopiero od wyższego progu
// klucz, treść, ilości, zdarzenie zgłaszane przez grę (patrz ev)
const DAY=[
  [['zab','Zabij %n żołnierzy',[12,22,35],'kill'],['glowa','Zabij %n żołnierzy strzałem w głowę',[5,9,14],'head'],['traf','Traf %n razy w przeciwnika',[50,90,140],'hits'],['zycie','Zabij %n żołnierzy w jednym życiu',[0,5,8],'row'],['ruch','Zabij %n żołnierzy w locie albo ze ślizgu',[3,6,10],'move'],['mur','Zabij %n żołnierzy przez ścianę',[0,2,4],'wb'],['dwa','Zrób podwójne zabójstwo %n razy',[0,3,6],'c2'],['wyb','Zabij %n żołnierzy wybuchem',[2,5,8],'boom'],['wlos','Zabij %n żołnierzy, mając najwyżej 20 zdrowia',[0,0,2],'edge']],
  [['gry','Rozegraj %n mecze',[2,3,4],'play'],['czas','Graj przez %n minut',[12,20,30],'min'],['wyg','Wygraj mecz',[1,0,0],'win'],['wyg2','Wygraj %n mecze',[0,2,3],'win']],
  [['br','Zagraj w Battle Royale',[1,0,0],'br'],['top','Dojdź do najlepszej dziesiątki w Battle Royale, a w drużynie do trójki',[0,1,0],'top'],['brk','Zabij %n przeciwników w jednej grze Battle Royale',[0,3,6],'brk'],['zom','Odeprzyj %n fal w Zombie',[5,8,12],'wave'],['zk','Zabij %n zombie',[40,100,180],'zk'],['boss','Pokonaj bossa w Zombie',[0,0,1],'boss'],['inf','Zagraj w Zarażenie',[1,0,0],'inf'],['zar','Zaraź %n ocalałych w Zarażeniu',[0,3,6],'zar'],['cel','Zagraj w Dominację, Podbój albo Bombę',[1,0,0],'obj'],['celw','Wygraj w Dominacji, Podboju albo Bombie',[0,1,1],'objwin']]],
  TP=[400,500,600],TL=[1,9,19],tier=l=>l>=TL[2]?2:l>=TL[1]?1:0;
// etapy na cały sezon: nazwa, nagroda za komplet i trzy zadania [zdarzenie, ile, treść]; następny etap otwierają dwa z trzech
export const STG=[
  ['Rozgrzewka',{c:100},[['kill',10,'Zabij %n żołnierzy'],['head',4,'Zabij %n żołnierzy strzałem w głowę'],['play',2,'Rozegraj %n mecze']]],
  ['Zwiad',{b:0},[['move',4,'Zabij %n żołnierzy w locie albo ze ślizgu'],['near',5,'Zabij %n żołnierzy z odległości do 5 metrów'],['wmax',5,'Odeprzyj %n. falę w Zombie']]],
  ['Szturm',{c:200},[['c2',3,'Zrób podwójne zabójstwo %n razy'],['wb',3,'Zabij %n żołnierzy przez ścianę'],['top',1,'Dojdź do najlepszej dziesiątki w Battle Royale, a w drużynie do trójki']]],
  ['Łowca',{b:1},[['zk',120,'Zabij %n zombie'],['row',5,'Zabij %n żołnierzy w jednym życiu'],['foe',3,'Zemścij się %n razy na tym, kto Cię zabił']]],
  ['Burzyciel',{b:2},[['crush',2,'Przygnieć gruzem %n żołnierzy'],['raze',2,'Zawal %n całe budynki, na przykład na mapie Osiedle'],['boom',8,'Zabij %n żołnierzy wybuchem']]],
  ['Strzelec',{b:3},[['noscope',3,'Zabij %n żołnierzy ze snajperki bez celowania'],['long',10,'Zabij %n żołnierzy z ponad 24 metrów'],['last',3,'Zabij %n żołnierzy ostatnim nabojem w magazynku']]],
  ['Zaraza',{c:400},[['zar',8,'Zaraź %n ocalałych w Zarażeniu'],['surv',1,'Przetrwaj Zarażenie do końca jako ocalały'],['boss',1,'Pokonaj bossa w Zombie']]],
  ['Akrobata',{b:4},[['spin',2,'Zabij %n żołnierzy po pełnym obrocie 360'],['wall',3,'Zabij %n żołnierzy w locie po odbiciu od ściany'],['edge',3,'Zabij %n żołnierzy, mając najwyżej 20 zdrowia']]],
  ['Weteran',{b:4,n:2},[['c3',3,'Zrób potrójne zabójstwo %n razy'],['row',10,'Zabij %n żołnierzy w jednym życiu'],['wmax',15,'Odeprzyj %n. falę w Zombie']]],
  ['Legenda',{s:'k_smok'},[['brwin',1,'Wygraj Battle Royale'],['row',15,'Zabij %n żołnierzy w jednym życiu'],['dbl',1,'Zabij dwóch żołnierzy jednym strzałem']]]];
const NS=STG.length,ZP=a=>200+50*a,BEST=new Set(['row','wmax','brk']),txt=(t,n)=>t.replace('%n',n),bonus=(a,k)=>STG[a][1].s&&k?{b:4,n:3}:STG[a][1];
const day=(d=new Date())=>d.getFullYear()*372+d.getMonth()*31+d.getDate();
export const daily=(t,d=day())=>{let s=d*7919%2147483646+1;const r=n=>{s=s*48271%2147483647;return s%n};r(9);r(9);return DAY.map(G=>{const L=G.filter(q=>q[2][t]),q=L[r(L.length)],n=q[2][t];return{k:q[0],t:txt(q[1],n),n,e:q[3]}})};
// kolejność miniatur strojów w assets/ui/fits.webp
const FTH=['polarnik','sweter','mikolaj','renifer','yeti','krol','zima'];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_t=V(),_r=V();
// jak ustawić kamerę do danej rzeczy: ile metrów widać w pionie, wysokość oka, wysokość celu; odległość jest stała, bo dalej stoi już mur
const VIEW={so:[2.45,1.35,.82],bx:[1.9,1.45,.58],aniolek:[2.5,2.7,.02],salto:[4.2,2.0,.36],kozak:[2.5,2.0,.22],pompki:[2.4,1.9,.10]},DST=3.6;
export class Pass{
  constructor(g){this.g=g;this.on=false;this.sel=['f',0];this.t=0;this.dn=[];this.row=0;const v=g.car.v;v.em=Array.isArray(v.em)?v.em.filter(k=>EMO.some(e=>e.k===k&&e.kar)):[];this.fresh();
    const e=$('karnet');e.addEventListener('click',q=>{const b=q.target.closest('button[data-k]');if(b)this.act(b.dataset.k,b)});e.addEventListener('wheel',q=>{const T=$('kat');if(Math.abs(q.deltaY)>Math.abs(q.deltaX)&&T.contains(q.target)){T.scrollLeft+=q.deltaY;q.preventDefault()}},{passive:false});
    e.addEventListener('keydown',q=>{if(q.key!=='ArrowLeft'&&q.key!=='ArrowRight')return;const b=q.target.closest('.kt');if(!b)return;const L=[...e.querySelectorAll('.kt[data-k^="'+b.dataset.k[0]+'"]')],n=L[L.indexOf(b)+(q.key==='ArrowRight'?1:-1)];if(n){q.preventDefault();n.focus();this.act(n.dataset.k)}})}
  // zapis sezonu; nowy sezon zaczyna się od zera
  fresh(){const v=this.g.car.v,se=season(),o=v.se?.id===se.id?v.se:{},L=a=>Array.isArray(a)?[...new Set(a.filter(i=>Number.isInteger(i)&&i>=0&&i<MAX))]:[],W=(a,n,f)=>Array.from({length:n},(_,i)=>f(a?.[i])),nu=x=>Math.max(0,+x||0),fl=x=>x?1:0,od=o.d?.d===day()?o.d:{},t=[0,1,2].includes(od.t)?od.t:tier(Math.min(MAX,1+Math.floor(n0(o.xp)/LV))),i=(this.day=daily(t)).map(q=>q.k).join();v.se={id:se.id,xp:n0(o.xp),pr:o.pr?1:0,f:L(o.f),p:L(o.p),x:n0(o.x),d:{d:day(),t,i,v:W(od.i===i?od.v:0,3,nu).map((x,j)=>Math.min(x,this.day[j].n)),k:W(od.k,3,fl)},z:{v:W(o.z?.v,NS*3,nu).map((x,j)=>Math.min(x,STG[j/3|0][2][j%3][1])),k:W(o.z?.k,NS*3,fl)}};this.R=rewards(se.k);return v.se}
  get s(){const s=this.g.car.v.se;return s?.id===season().id&&s.d?.d===day()?s:this.fresh()}
  get lvl(){return Math.min(MAX,1+Math.floor(this.s.xp/LV))}
  // poziomy ponad trzydziesty: monety za każdy
  get extra(){return Math.max(0,Math.floor(this.s.xp/LV)-MAX+1)-this.s.x}
  got(w,i){return this.s[w].includes(i)}
  can(w,i){return!!this.R[w][i]&&i<this.lvl&&!this.got(w,i)&&(w==='f'||!!this.s.pr)}
  list(){const l=[];for(let i=0;i<MAX;i++)for(const w of['f','p'])if(this.can(w,i))l.push([w,i]);return l}
  get ready(){return this.list().length+(this.extra>0?1:0)}
  // --- zadania ---
  // ile zadań etapu a jest zrobionych i ile etapów jest otwartych
  cnt(a){const k=this.s.z.k;return k[a*3]+k[a*3+1]+k[a*3+2]}
  get opn(){let n=1;while(n<NS&&this.cnt(n-1)>=2)n++;return n}
  start(){this.dn=[];this.l0=null;this.row=0}
  died(){this.row=0}
  // zdarzenie z gry: k = rodzaj, n = ile (dla rodzajów z BEST liczy się najlepszy wynik); f = wołane po meczu
  ev(k,n=1,f=0){if(!(n>0)||!f&&!this.g.vault.mis.on)return;const s=this.s,B=BEST.has(k),up=(o,T)=>Math.min(T,B?Math.max(o,n):o+n);
    this.day.forEach((T,i)=>{if(T.e!==k||s.d.k[i])return;if((s.d.v[i]=up(s.d.v[i],T.n))>=T.n-.001){s.d.k[i]=1;this.won('star','Zadanie dnia wykonane',T.t,TP[s.d.t],f)}});
    for(let a=0,N=this.opn;a<N;a++)STG[a][2].forEach(([e,m,t],j)=>{const q=a*3+j;if(e!==k||s.z.k[q])return;if((s.z.v[q]=up(s.z.v[q],m))<m-.001)return;s.z.k[q]=1;const c=this.cnt(a);this.won('star',`Etap ${a+1}: zadanie wykonane`,txt(t,m),ZP(a),f);if(c===3){const r=bonus(a,season().k);this.give(r);this.won(r.c?'coin':r.s?'gold':BX[r.b][0],`Etap ${a+1} ukończony`,this.name(r),0,f)}else if(c===2&&a+1<NS)this.won('lock',`Otwarty etap ${a+2}`,STG[a+1][0],0,f)});
    if(k==='kill')this.ev('row',++this.row,f)}
  // punkty od razu na konto, wiersz na ekran wyników i kartka w trakcie gry
  won(i,t,d,p,f){this.l0??=this.lvl;this.s.xp+=p;const l=p?`${d}. ${p} pkt do karnetu`:d;this.dn.push([ic(i),t,l]);if(!f){this.g.ui.unlock?.(null,i,t,l);this.g.save()}}
  // punkty po meczu i zadania rozliczane na końcu; zwraca wiersze do ekranu wyników
  gain(n,a){const st=this.g.stat||{},you=a.you||{},R=a.br||a.zom||a.inf?null:a.result?.(),win=!!(a.br?you.place===1:a.zom||a.inf?a.won:R?.win),obj=['dom','bomb','conq','des'].includes(this.g.pm)||a.md?.obj,e=(k,n=1)=>this.ev(k,+n||0,1);this.l0??=this.lvl;const L0=this.l0;
    e('play');e('win',win);e('min',(a.br?a.lt:st.t)/60);e('hits',st.hits);if(a.br){const p=you.place||99;e('br');e('brk',you.kills);e('top',a.sq>1?p<=3:p<=10);e('brwin',win)}if(a.inf){e('inf');e('surv',win&&!you.inf)}if(obj){e('obj');e('objwin',win)}
    this.s.xp+=Math.round(n);const out=this.dn,L=this.lvl;this.start();if(L>L0)out.push([ic('bilet'),`Karnet, poziom ${L}`,this.ready?`Nagrody do odebrania: ${this.ready}`:'Zajrzyj do karnetu']);return out}
  // listy zadań: na ekran karnetu i do pauzy
  row_(t,v,n,k){return`<li class="${k?'ok':''}"><span>${t}</span><b>${k?ic('ok'):n>1?`${Math.floor(v)} z ${n}`:''}</b>${n>1&&!k?`<i class="mb" style="--v:${v/n*100}%"></i>`:''}</li>`}
  ldy(){const d=this.s.d;return`<ul>${this.day.map((T,i)=>this.row_(T.t,d.v[i],T.n,d.k[i])).join('')}</ul>`}
  lst(a){const z=this.s.z;return`<ul>${STG[a][2].map(([,n,t],j)=>this.row_(txt(t,n),z.v[a*3+j],n,z.k[a*3+j])).join('')}</ul>`}
  // najdalszy otwarty etap, w którym jest jeszcze coś do zrobienia
  get cur(){let a=this.opn-1;while(a>0&&this.cnt(a)===3)a--;return this.cnt(a)===3?this.opn-1:a}
  tasks(){const a=this.cur;return`<h3>Etap ${a+1}: ${STG[a][0]}</h3>${this.lst(a)}<h3>Zadania na dziś</h3>${this.ldy()}`}
  // --- nagrody ---
  give(r){const g=this.g,v=g.vault.v,c=g.car.v,dup=()=>v.coin+=400;if(r.c)v.coin+=r.c;if(r.b!==undefined)v.box[r.b]+=r.n||1;if(r.s)v.own.includes(r.s)?dup():v.own.push(r.s);if(r.f)c.f.includes(r.f)?dup():c.f.push(r.f);if(r.e)c.em.includes(r.e)?dup():c.em.push(r.e)}
  take(w,i){if(!this.can(w,i))return false;this.s[w].push(i);this.give(this.R[w][i]);this.g.save();return true}
  over(){const n=this.extra;if(n<=0)return 0;this.s.x+=n;this.g.vault.v.coin+=n*OVER;this.g.save();return n}
  buy(){const v=this.g.vault.v;if(this.s.pr||v.coin<COST)return false;v.coin-=COST;this.s.pr=1;this.g.save();return true}
  step(){const v=this.g.vault.v;if(this.lvl>=MAX||v.coin<STEP)return false;v.coin-=STEP;this.s.xp=this.lvl*LV+this.s.xp%LV;this.g.save();return true}
  name(r){return r.c?`${r.c} monet`:r.b!==undefined?BX[r.b][1]+(r.n>1?` ×${r.n}`:''):r.f?FITS[r.f].t:r.e?EMO.find(e=>e.k===r.e).t:skin(r.s).t}
  kind(r){return r.c?'Monety':r.b!==undefined?'Skrzynka':r.f?(r.s?'Strój i skin do broni':'Strój postaci'):r.e?'Emotka':isGlove(r.s)?'Rękawice':isCharm(r.s)?'Breloczek':'Skin do broni'}
  desc(r){return r.c?'Wydasz je na skrzynki, skiny i ulepszenia.':r.b!==undefined?['Skiny i rękawice, głównie zwykłe.','Co najmniej rzadki skin.','Breloczek do dowolnej broni.','Licznik zabójstw do losowej broni.','Epicki albo legendarny skin do jednej broni.'][r.b]:r.f?(r.s?`Strój z lodową koroną i skin „${skin(r.s).t}” z padającym śniegiem.`:'Widzą go koledzy w grze i Ty w menu.'):r.e?(this.g.in.touch?'W grze dotknij przycisku z machającą postacią.':`W grze naciśnij ${this.g.in.keys.nm('KeyJ')} i wybierz ją z paska.`):isGlove(r.s)?'Widoczne przy każdej broni.':isCharm(r.s)?'Pasuje do każdej broni.':'Pasuje do każdej broni.'}
  pic(r,i=0){return r.c?ic('coin')+`<b>${r.c}</b>`:r.b!==undefined?ic(BX[r.b][0])+`<b>${r.n>1?'×'+r.n:''}</b>`:r.f?`<i class="fth" style="--n:${FTH.indexOf(r.f)}"></i>`:r.e?EMI_(EMO.find(e=>e.k===r.e)):isCharm(r.s)?`<img src="${chImg(r.s)}" alt="" loading="lazy">`:`<i class="sil" data-s="${r.s}" style="--w:url(${SIL}${isGlove(r.s)?'glove':['rifle','smg','sniper','shotgun','revolver'][i%5]}.png)"></i>`}
  // --- ekran ---
  open(){const g=this.g;this.on=true;this.ask=0;this.za=null;this.g.ui.show('karnet');const l=this.list();this.sel=l[0]||['p',Math.min(MAX-1,this.lvl-1)];loadCharms();this.draw();this.mid(this.sel[1],0);crates().then(d=>{this.def=d}).catch(()=>{});this.set();if(g.lobby?.s)g.lobby.s.root.visible=false;g.rend.fr=0;$('karnet').querySelector('.kt[aria-pressed=true]')?.focus({preventScroll:true})}
  close(){const g=this.g;this.on=false;if(this.s_){this.s_.remove(g.w);this.s_=null}this.box?.removeFromParent();this.box=null;g.wp.unshow();g.lo.dress();g.wp.root.visible=false;if(g.lobby){g.lobby.key='';g.lobby.refresh()}g.rend.fr=0;this.badge()}
  mid(i,sm=1){const T=$('kat'),e=T.querySelector(`.kc[data-i="${i}"]`);if(e)T.scrollTo({left:e.offsetLeft-T.clientWidth*.42,behavior:sm?'smooth':'auto'})}
  badge(){const e=$('bkar');if(!e)return;const n=this.ready,s=this.s;e.querySelector('strong').textContent=`Karnet: ${season().t}`;e.querySelector('small').textContent=`Poziom ${this.lvl}${s.pr?', premium':''}`;e.querySelector('i.kpb').style.setProperty('--v',(this.lvl>=MAX?100:s.xp%LV/LV*100)+'%');const b=e.querySelector('em');b.hidden=!n;b.textContent=n}
  act(k,b){const g=this.g,[c,x]=k.split(':');g.audio.start();if(c==='f'||c==='p'){g.audio.uiTick();this.sel=[c,+x];this.ask=0;this.draw();this.set();return}
    if(c==='take'){if(this.take(...this.sel)){this.cheer(1);this.draw()}}else if(c==='all'){const l=this.list();for(const q of l)this.take(...q);const o=this.over();if(l.length)this.sel=l[l.length-1];if(l.length||o){this.cheer(2);this.draw();this.set();this.mid(this.sel[1])}}
    else if(c==='buy'){if(!this.ask){this.ask=1;g.audio.uiTick();this.draw()}else{this.ask=0;if(this.buy()){this.cheer(3);const l=this.list();if(l.length)this.sel=l.find(q=>q[0]==='p')||l[0];this.set()}this.draw();this.mid(this.sel[1])}}
    else if(c==='nobuy'){this.ask=0;this.draw()}else if(c==='step'){if(this.step()){this.cheer(0);this.draw();this.mid(this.lvl-1)}}else if(c==='wear')this.put();else if(c==='crates'){const t=this.R[this.sel[0]][this.sel[1]].b;this.close();g.cr.open().then(()=>{if(g.vault.v.box[t]){g.cr.kind=t;g.cr.menu()}})}else if(c==='zp'||c==='zn'){this.za=clamp(this.za+(c==='zp'?-1:1),0,NS-1);g.audio.uiTick();this.draw()}else if(c==='tasks'){this.tk=!this.tk;g.audio.uiTick();this.draw()}else if(c==='back'){g.audio.uiTick();this.close();g.ui.show('menu')}
    if(b&&!b.isConnected)$('karnet').querySelector(`[data-k="${k}"]`)?.focus({preventScroll:true})}
  cheer(n){const g=this.g;n?g.audio.trick(n,g.set.horn):g.audio.uiTick(620);const p=this.s_?.root.position;if(n>1&&p&&this.s_.root.visible)for(let i=0;i<n;i++)g.w.fx.kill('confetti',{x:p.x+(Math.random()-.5)*1.4,y:p.y+1.8,z:p.z+(Math.random()-.5)*1.4})}
  // założenie odebranej nagrody
  has(r){const g=this.g,C=g.set.cls;return r.f?g.car.v.on===r.f&&(!r.s||ORDER.every(w=>C.every(c=>c.att[w].paint===r.s))):isGlove(r.s)?g.set.glove===r.s:isCharm(r.s)?ORDER.every(w=>C.every(c=>c.att[w].charm===r.s)):ORDER.every(w=>C.every(c=>c.att[w].paint===r.s))}
  put(){const g=this.g,r=this.R[this.sel[0]][this.sel[1]];if(!r||!this.got(...this.sel))return;if(r.f){g.car.v.on=r.f}if(r.s){if(isGlove(r.s))g.set.glove=r.s;else g.lo.wear(r.s,'')}g.save();g.audio.mech('bolt');this.draw()}
  draw(){const g=this.g,s=this.s,se=season(),L=this.lvl,c=g.vault.v.coin,R=this.R,[sw,si]=this.sel,r=R[sw][si],nl=this.list().length,ex=Math.max(0,this.extra),full=L>=MAX,x=full?s.xp-(MAX-1)*LV-(s.x+ex)*LV:s.xp%LV,old=$('kat')?.scrollLeft,op=this.opn,za=this.za??=this.cur,zc=this.cnt(za);
    const st=(w,i)=>!R[w][i]?'nil':this.got(w,i)?'done':this.can(w,i)?'rdy':i<L?'pay':'far',tile=(w,i)=>{const q=R[w][i],z=st(w,i);return q?`<button class="kt ${z}" data-k="${w}:${i}" aria-pressed="${sw===w&&si===i}" aria-label="${w==='p'?'Premium':'Darmowe'}, poziom ${i+1}: ${esc(this.name(q))}${z==='done'?', odebrane':z==='rdy'?', do odebrania':''}">${this.pic(q,i)}${z==='done'?ic('ok'):w==='p'&&!s.pr?ic('lock'):''}</button>`:'<span class="kt nil"></span>'};
    const ty=r&&this.kind(r),z=r&&st(sw,si),btn=!r?'':z==='rdy'?'<button class="b go" data-k="take">Odbierz</button>':z==='done'?(r.b!==undefined&&g.vault.v.box[r.b]?'<button class="b" data-k="crates">Otwórz skrzynki</button>':r.c||r.b!==undefined||r.e?'<span class="b on">Odebrane</span>':this.has(r)?`<span class="b on">${r.f?'Założony':'Założone'}</span>`:`<button class="b" data-k="wear">${r.f?'Załóż strój':isGlove(r.s)?'Załóż rękawice':'Załóż na wszystkie bronie'}</button>`):`<p class="kw">${z==='pay'?'Czeka na Ciebie w wersji premium.':`Od poziomu ${si+1}${sw==='p'&&!s.pr?', w wersji premium':''}.`}</p>`;
    const prem=s.pr?'<span class="kpr on">Masz premium</span>':this.ask?`<div class="kpr ask"><p>Premium działa do końca sezonu. Od razu odbierzesz nagrody z poziomów 1–${L}.</p><button class="b go" data-k="buy">Tak, za ${coin(COST)}</button><button class="b" data-k="nobuy">Nie</button></div>`:`<button class="b kpr" data-k="buy"${c<COST?' disabled':''}><span>Kup premium</span>${coin(COST)}${c<COST?`<small>brakuje ${I(COST-c)}</small>`:''}</button>`;
    $('karnet').innerHTML=`<header><div class="kl"><b>${L}</b><div><h2>Karnet: ${se.t}</h2><div class="cxb"><i style="--v:${clamp(x/LV)*100}%"></i><span>${I(x)} z ${LV} pkt</span></div><p>${full?`Wszystkie poziomy zdobyte. Każdy następny to ${OVER} monet.`:'Punkty dostajesz za każdą grę i zadania.'} Zostało ${se.left} dni.</p></div></div>
<button class="b ktb" data-k="tasks" aria-expanded="${!!this.tk}">Zadania <b>etap ${this.cur+1}</b></button><div class="kz${this.tk?' op':''}"><section class="${za<op?'':'zam'}"><h3><span>Etap ${za+1}: ${STG[za][0]}</span><em>po ${ZP(za)} pkt</em></h3>${this.lst(za)}<p>${zc===3?'Cały etap zrobiony.':`Za cały etap: <b>${this.name(bonus(za,se.k))}</b>.${za>=op?` Otworzą go dwa zadania z etapu ${za}.`:zc<2&&za+1<NS?' Dwa zadania otwierają następny.':''}`}</p><nav><button data-k="zp" aria-label="Poprzedni etap"${za?'':' disabled'}>‹</button><ol>${STG.map((_,i)=>`<li class="${this.cnt(i)===3?'ok':i<op?'op':''}${i===za?' on':''}"></li>`).join('')}</ol><button data-k="zn" aria-label="Następny etap"${za<NS-1?'':' disabled'}>›</button></nav></section><section><h3><span>Zadania na dziś</span><em>po ${TP[s.d.t]} pkt</em></h3>${this.ldy()}${s.d.t<2?`<p>Od ${TL[s.d.t+1]}. poziomu będą trudniejsze, po ${TP[s.d.t+1]} pkt.</p>`:''}</section></div></header>
<div class="ki ${sw}">${r?`<span>${sw==='p'?'Premium':'Darmowa'}, poziom ${si+1}</span><strong>${esc(this.name(r))}</strong><p>${ty}. ${this.desc(r)}</p>${btn}`:''}</div>
<div><div class="ktk"><div class="krh"><div class="kn2"><span>Darmowa</span><span class="kp${s.pr?' on':''}">Premium</span></div></div><div id="kat" tabindex="-1">${Array.from({length:MAX},(_,i)=>`<div class="kc${i<L?' ok':''}${i===L-1?' cur':''}" data-i="${i}">${tile('f',i)}<b style="--v:${i<L-1?100:i===L-1?(full?100:x/LV*100):0}%"><span>${i+1}</span></b>${tile('p',i)}</div>`).join('')}</div></div>
<div class="kf"><button class="b" data-k="back">Wróć</button><button class="b go" data-k="all"${nl||ex?'':' disabled'}>${nl||ex?`Odbierz wszystko (${nl+(ex?1:0)})`:'Wszystko odebrane'}</button>${full?'':`<button class="b kst" data-k="step"${c<STEP?' disabled':''}>Kup poziom ${coin(STEP)}</button>`}${prem}<span class="wal">${coin(c)}</span></div></div>`;
    if(old!==undefined)$('kat').scrollLeft=old;for(const e of $('karnet').querySelectorAll('.sil[data-s]'))fill(e,e.dataset.s);this.badge()}
  // --- podgląd na żywo ---
  set(){const g=this.g,r=this.R[this.sel[0]][this.sel[1]];this.k_=0;this.et=0;this.cy=0;this.box?.removeFromParent();this.box=null;this.mode=!r?'so':r.b!==undefined?'bx':r.s&&!r.f?(isGlove(r.s)?'gl':isCharm(r.s)?'ch':'sk'):'so';this.r=r;this.wk=g.set.cls[g.set.ci].p;this.rdy=0;const id=this.id_=(this.id_||0)+1;
    if(r?.s&&!isCharm(r.s)){if(!isGlove(r.s))A.gun(this.wk);(isGlove(r.s)?g.wp.gloves(r.s):g.wp.skinOn(this.wk,r.s)).then(()=>{if(id===this.id_)this.rdy=1})}else this.rdy=1;
    if(!this.s_){const SPOT=g.w.map.lob,q=this.s_=new Soldier(g.rend.scene,'rifle',0,'face');q.lod(0,9);q.root.position.set(SPOT.x,g.w.nav.hAt(SPOT.x,SPOT.z,0)||0,SPOT.z);q.root.rotation.y=SPOT.yaw;for(let i=0;i<20;i++)q.update(1/30,{speed:0,aim:0,pitch:0})}
    wear(this.s_,r?.f||g.car.v.on,2);this.s_.emk=0;g.rend.fr=0}
  gun(k){this.wk=k;A.gun(k);this.g.wp.skinOn(k,this.r.s)}
  update(dt){const g=this.g,c=g.rend.cam,as=c.aspect,tall=as<1,low=!tall&&innerHeight<=520,pan=!tall&&innerWidth>1180&&innerHeight>660,s=this.s_,r=this.r;if(!s)return;this.t+=dt;this.k_=Math.min(1,(this.k_||0)+dt*3.4);const kk=1-Math.pow(1-this.k_,3);let m=this.mode;
    // strój z bronią: na zmianę żołnierz i broń w skinie
    if(r?.f&&r.s&&(this.t%8)>4.6)m='sk';if(m!==this.m_){this.m_=m;g.rend.fr=0;if(m!=='sk'&&m!=='gl'&&m!=='ch')g.wp.root.visible=false}
    const e=r?.e&&EMO.find(q=>q.k===r.e),K=VIEW[r?.e]||VIEW[m]||VIEW.so,SPOT=g.w.map.lob,p=s.root.position,a=SPOT.cam+Math.sin(this.t*.31)*.10;this.d=damp(this.d??K[0],K[0]*(tall?1.9:low?1.06:pan&&m==='bx'?1.22:1),6,dt);const f=2*Math.atan(this.d/2/DST)*180/Math.PI;if(Math.abs(c.fov-f)>.01){c.fov=f;c.updateProjectionMatrix()}this.hy=damp(this.hy??K[1],K[1],6,dt);this.ty=damp(this.ty??K[2],K[2]+(tall?-.13*K[0]:low?-.10:0),6,dt);
    c.position.set(p.x+Math.cos(a)*DST,p.y+this.hy,p.z-Math.sin(a)*DST);_t.set(p.x,p.y+this.ty,p.z);c.lookAt(_t);if(!tall){c.updateMatrixWorld();_r.set(1,0,0).applyQuaternion(c.quaternion);c.position.addScaledVector(_r,-(pan?m==='bx'?.10*as:Math.min(.61,.25*as):Math.min(.61,.31*as)))}c.updateMatrixWorld();g.rend.focus=0;
    // po nocnym meczu na podwórzu jest ciemno, więc nagrody oświetla lampa
    const o_=[0,0,0];g.w.gi.at(p.x,p.y+1.2,p.z,o_);const li=(o_[0]+o_[1]+o_[2])/3;this.li=li;if(li<.5)g.w.fx.light(_t.set(p.x+Math.cos(a+.55)*2.1,p.y+2.1,p.z-Math.sin(a+.55)*2.1),13*(1-li/.5),.25,7,0xfff0dc);
    const so=m==='so';s.root.visible=so;if(so){if(e){this.et+=dt;const T=e.T?e.T+.9:0,q=T?this.et%T:this.et;if(e.T&&q>e.T){s.emk=0;s.update(dt,{speed:0,aim:0,pitch:0})}else s.update(dt,{emo:{k:e.k,T:e.T,t:q}});s.gun.visible=false}else{s.update(dt,{speed:0,aim:0,pitch:0});s.gun.visible=true}}
    if(m==='bx'){if(!this.box&&this.def){const q=this.def[BX[r.b][0]];this.box=new THREE.Mesh(q.geo,M.chunk);this.box.castShadow=true;this.box.position.copy(p);this.box.rotation.y=SPOT.yaw+1.9;g.rend.scene.add(this.box);g.rend.shDirty=true}if(this.box){this.box.scale.setScalar(.6+.4*kk);this.box.position.y=p.y+.34+.03*Math.sin(this.t*1.6);this.box.rotation.y+=dt*.55;g.rend.shDirty=true}}
    if(m==='sk'||m==='gl'||m==='ch'){const o={sh:low,cx:tall?0:low?.52:pan?.02:.44,cy:tall?.40:low?.26:.30,k:kk,spin:(1-kk)*2.6,d:tall?1.05:pan?1.3:1.18};if(!this.rdy){g.wp.root.visible=false;return}if(m==='sk'&&(this.cy+=dt)>2.4){this.cy=0;this.gun(ORDER[(ORDER.indexOf(this.wk)+1)%ORDER.length])}m==='gl'?g.wp.showHands(dt,o):m==='ch'?g.wp.showCharm(r.s,dt,{...o,cx:tall?0:low?.34:pan?.08:.16,k:kk*(tall?.85:low?.5:.66),y:low?.17:.20}):g.wp.showcase(this.wk,dt,o)}}
}
