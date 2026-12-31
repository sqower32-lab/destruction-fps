// Apokalipsa: przebieg gry. Fale, punkty, broń i jej ulepszenia, zastrzyki, wzmocnienia, powalenie i ratowanie, wydarzenia, koniec gry.
import * as THREE from 'three';
import {lvOf} from './photo.js';
import {A,airLoad} from './assets.js';
import {M,U,SKYU} from './render.js';
import {WEAPONS,DIFF} from './config.js';
import {tune} from './loadout.js';
import {Streaks} from './streaks.js';
import {NAMES,MiniMap} from './arena.js';
import {Bare} from './bare.js';
import {PAY} from './vault.js';
import {wear,teamFit} from './career.js';
import {Horde,ZK,KIDS} from './zombie.js';
import {Z as ZG} from './zrend.js';
import {Bars,Stuff,PERK,POW,EL} from './zstuff.js';
import {Boss,Quest,Exit} from './zboss.js';
import {Extra} from './zzad.js';
import {glory,note} from './zchwala.js';
import {ZUI} from './zui.js';
import {ZNet} from './znet.js';
import {clearLine} from './gi.js';
import {clamp,damp,lerp,rnd,pick,esc,smooth,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),_t=V(),_u=V(),UP=V(0,1,0);
export const ZSQ={1:'Solo',2:'Duo',3:'Trio',4:'Czwórka'},zsq=s=>ZSQ[s?.zsq]?+s.zsq:1;
export const ROM=['','I','II','III'];
// mnożniki broni po ulepszeniu i skórki, które to pokazują
const FDMG=[1,2.1,3.8,6.6],FPAINT={0:'obwod',prad:'burza',lod:'s_lodowiec',ogien:'smok',huk:'lawa'};
// bohaterowie fal: od której fali rodzaj się pojawia i jak często
const MIX=[['bie',4,.18],['pel',5,.12],['wyb',7,.09],['wsp',8,.10],['pan',9,.10],['krz',10,.05],['czo',8,.035]];
export const BOSSW=w=>w>=10&&(w-10)%3===0;
export const EVN={dark:{t:'Zaciemnienie',s:'Światła gasną. Zombie widzą lepiej niż Ty'},quake:{t:'Trzęsienie ziemi',s:'Ściany pękają i otwierają nowe drogi'},meteor:{t:'Deszcz meteorytów',s:'Uciekaj z czerwonych kręgów. W kraterach bywa wzmocnienie'},moon:{t:'Krwawy księżyc',s:'Przez minutę są szybsze, ale dają więcej punktów'},acid:{t:'Kwaśny deszcz',s:'Schowaj się pod dachem'},horde:{t:'Wielka horda',s:'Idą ze wszystkich stron naraz'},fail:{t:'Awaria generatora',s:'Uruchom go jeszcze raz, żeby wrócił prąd'}};
const TAC={front:'Idą jedną stroną',okr:'Okrążają Was',blisko:'Wychodzą blisko',bieg:'Fala biegaczy'};
export class Apo{
  constructor(g,o={}){this.g=g;const w=this.w=g.w;this.zom=1;this.inf0=o.inf;w.solidW=!o.inf;const N_=g.net?.on?g.net:null,nc=N_?.cfg;this.nt=N_?new ZNet(this,N_):null;this.seed=(nc?.seed??Math.random()*1e9)>>>0;const sq=this.sq=nc?nc.P.length:o.sq||zsq(g.set);this.mode='zom';this.ffa=false;this.md=this;this.size=0;this.goal=0;this.team=[0,0];this.held=[];this.sk=[];this.got=new Set();this.streak=this.best=0;this.feed=[];this.t=0;this.lt=0;this.D=w.zom;
    const prof=(name,x={})=>({name,team:0,kills:0,ass:0,deaths:0,pts:500,tot:500,alive:1,dn:0,hs:0,res:0,dmg:0,...x});this.you=prof('Ty',{me:1});const names=NAMES.slice().sort(()=>Math.random()-.5);this.prof=prof;this.bots=N_?N_.profs(this).map(p=>Object.assign(p,prof(p.name,{pid:p.pid,hu:p.hu}))):Array.from({length:sq-1},(_,i)=>prof(names[i],{i,kind:['smg','rifle','shotgun'][i]}));this.all=[this.you,...this.bots];this.all.forEach((p,i)=>p.ti=i);if(N_)for(const b of this.bots)N_.pf[b.pid]=b;
    this.solo=sq===1;g.ai.arc=true;g.pl.team=0;this.st=new Streaks(this);airLoad();this.dfk=DIFF[g.set.diff]||DIFF.normal;const dk={easy:.7,normal:1,hard:1.3}[g.set.diff]||1;
    this.H=new Horde(g,{md:this,models:this.D.models});this.H.dk=dk;this.H.nt=this.nt;this.H.guest=!!this.nt?.guest;this.S=new Stuff(this);this.H.bars=this.S.bars=new Bars(this,this.D.bars);this.links();this.H.boss=this.boss=new Boss(this);this.sps=this.D.spawn.map(p=>{const c=w.nav.cell(V(p.x,p.y,p.z));return{...p,q:c}}).filter(p=>p.q>=0);
    this.wave=0;this.st_='break';this.bt=12;this.queue=[];this.kl=0;this.cnt={};this.stats={dev:0,sec:0,fix:0,boss:0,ev:0,ups:0,pk:0};this.perks=[];this.maxP=4;this.sale=0;this.x2=0;this.czT=0;this.free=0;this.mines=2;this.fixN=0;this.kitF=0;this.dropN=0;this.use=null;this.fix=null;this.ev=null;this.evT=0;this.lastEv='';this.order=['bur','low','kol','mat'].sort(()=>Math.random()-.5);
    // --- broń gracza ---
    const wp=g.wp;this.base={...wp.cls_.att};wp.pk=g.pl.pk={};this.keep={belt0:wp.belt0};this.guns=[];this.sel=0;for(const k in wp.inv)wp.inv[k]={mag:0,res:0};wp.hands??=new Bare(wp);wp.hands.mode='idle';wp.hands.use=null;wp.hands.set(false);wp.belt=[];wp.belt0=[];
    this.maxHp=100;const pl=g.pl;pl.noreg=true;pl.max=100;pl.armor=0;pl.dn=0;pl.alive=true;pl.shield=(d,k)=>this.soak(d,k);pl.fatal=(k,src)=>this.fallMe(k,src);pl.boost=1;pl.mob=1;pl.nohop=1;w.demo=false;const s=this.first(N_?.pid||0);pl.spawn({x:s.x,y:s.y,z:s.z,yaw:w.map.spawn.yaw});this.give('pistol',1);wp.frag=2;wp.flash=0;wp.smk=0;wp.chg=0;
    this.sky0={};for(const k of['kH','kZ','kC','kD','kS','kF','kG'])this.sky0[k]=SKYU[k].value.clone();this.sun0=U.uSunC.value.clone();this.sk_=0;
    this.map=new MiniMap(g);this.ui=new ZUI(this);this.quest=this.D.q?new Quest(this,this.D.q):null;this.exit=new Exit(this);this.x=o.inf?null:new Extra(this);$('match').hidden=true;$('mini').hidden=false;$('streaks').hidden=true;document.body.classList.add('arena','zom');g.ui.obj([]);
    if(this.S.gn)g.pw?.cut(1e9,'','',1);g.tor?.on===false&&g.pw&&g.tor.toggle();this.mt=0;for(const b of this.bots)b.t=.1;this.H.models=this.D.models||this.H.models;
    this.fires=(this.D.fires||[]).map(q=>V(q[0],q[1],q[2]));for(const q of this.fires)w.addProp?.('barrel',q.x,q.y,q.z,rnd(6),{fixed:1});if(this.fires.length)w.lateProps('barrel');
    g.ui.banner(w.map.t,this.solo?'Przetrwaj jak najdłużej. Pierwsza fala za chwilę':`${ZSQ[sq]}. Trzymajcie się razem`)}
  // miejsca startowe obok siebie
  first(i){const w=this.w,n=w.nav,s=w.map.spawn,c=n.cell(V(s.x,s.y,s.z));if(!i||c<0)return s;const L=n.near(c,5,120).map(q=>n.pos(q)).filter(q=>Math.abs(q.y-s.y)<.5&&!w.ray(V(s.x,s.y+1,s.z),q.clone().setY(q.y+1).sub(V(s.x,s.y+1,s.z)).normalize(),Math.hypot(q.x-s.x,q.z-s.z))),o=[V(s.x,s.y,s.z)];for(const q of L){if(o.length>i)break;if(o.every(p=>p.distanceTo(q)>1.3))o.push(q)}return o[i]||s}
  // --- przejścia dla wspinaczy i pełzaczy ---
  links(){const H=this.H,n=w_(this).nav,w=this.w,DN=V(0,-1,0);for(const v of this.D.vents||[]){const x=v.ax==='x',a=n.cell(V(v.x-(x?0:v.side*.95),0,v.z-(x?v.side*.95:0))),b=n.cell(V(v.x+(x?0:v.side*.95),0,v.z+(x?v.side*.95:0)));if(a<0||b<0)continue;H.addLink({a,b,k:'crawl',T:1.5,yaw:Math.atan2(-(x?v.side:0),x?0:v.side),mask:8,cost:()=>12})}
    // ściany, po których da się wejść na dach albo przez okno na piętrze
    const N=n.N,NX=n.NX,used=[];for(let q=N;q<N*2;q++){if(!n.ok(q)||n.h[q]<2.4||n.h[q]>4.6)continue;const x=n.X(q),z=n.Z(q);for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){let e=-1,g=-1;for(let k=1;k<=4;k++){const i=n.id(x+dx*k*.5,z+dz*k*.5,1);if(i<0)break;const h=n.h[i];if(h===h&&n.ok(i)&&k<3){e=-2;break}const j=i-N;if(h!==h&&n.ok(j)&&n.h[j]<.7){g=j;e=k;break}}if(e<0||g<0)continue;if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<3.2))continue;const p=V(x+dx*(e*.5+.05),n.h[q]+1.25,z+dz*(e*.5+.05)),h=w.ray(p,V(-dx,0,-dz),e*.5,undefined);if(h&&h.data.t!=='glass')continue;const h2=w.ray(V(x+dx*e*.5,1.2,z+dz*e*.5),V(-dx,0,-dz),e*.5+.3);const off=h2?Math.max(.05,h2.t-.32):.2,X=x+dx*(e*.5-off),Z=z+dz*(e*.5-off),yaw=Math.atan2(dz,-dx),T=(n.h[q]-n.h[g])/2.2+.5;used.push([x,z]);H.addLink({a:g,b:q,k:'climb',x:X,z:Z,yaw,T,mask:4,cost:()=>45});H.addLink({a:q,b:g,k:'climb',x:X,z:Z,yaw,T:T*.7,mask:4,cost:()=>30});break}if(used.length>60)break}}
  // --- interfejs, którego oczekuje reszta gry ---
  get radar(){return 0}get rounds(){return 1}get done(){return this.fin}get frozen(){return false}get sv(){return 0}get spd(){return this.dfk}
  rows(){return this.all.slice().sort((a,b)=>b.tot-a.tot)}
  nm(x){return x==='player'?this.you:x?.prof||null}
  heard(){}drawStreaks(){}grow(){}use_(){}dealt(src,v,d){}spot_(){}
  chase(){return false}calm(e){return!e.see}hold(e){const L=this.lead(e);return L?{p:L,r:this.st_==='break'?6:9}:null}stand(){return 0}
  lead(e){const pl=this.g.pl;if(pl.alive&&!pl.dn)return pl.p;for(const b of this.bots)if(b.hu&&b.e?.alive)return b.e.p;return null}
  // żywi i stojący: do nich liczy się droga hordy, oni zbierają wzmocnienia
  men(){const o=[],pl=this.g.pl;if(pl.alive&&!pl.dn)o.push(pl);for(const b of this.bots)if(b.e?.alive&&!b.e.dn)o.push(b.e.T);return o}
  up(){return this.all.filter(b=>b.alive&&!b.dn).length}
  dress(s,b){wear(s,b.fit||teamFit(b.ti,3),b.me||b===this.you?1:0)}
  // ================================================================ punkty
  earn(n,k){const y=this.you;if(k!=='back'&&k!=='gift')n=n*(this.x2>0?2:1)*(this.sk_>.3?1.5:1);n=Math.round(n/10)*10;if(!(n>0))return;y.pts+=n;y.tot+=k==='back'?0:n;this.ui.pts(n);}
  pay(c,k){if(!c)return true;if(this.free&&k==='box'){this.free--;this.g.audio.zom?.(null,'buy');return true}if(this.you.pts<c){this.say(`Brakuje ${c-this.you.pts} pkt`);this.g.audio.zom?.(null,'deny');return false}this.you.pts-=c;this.ui.pts(-c);this.g.audio.zom?.(null,'buy');this.spent=(this.spent||0)+c;return true}
  say(t){this.g.ui.toast(t)}
  // ================================================================ wspólna gra: kto doszedł, kto wyszedł
  net(k,e,h,host){this.nt?.on_(k,e,h,host)}
  full(){this.nt?.full();this.x?.full()}
  join(b){Object.assign(b,this.prof(b.name,{pid:b.pid,hu:b.hu,t:1}));if(!this.all.includes(b))this.all.push(b);this.all.forEach((p,i)=>p.ti=i);this.sq=Math.max(this.sq,this.all.length);this.solo=false;this.ui.tm.hidden=false}
  quit(b){b.dn=0;b.rise=0;b.t=1}
  // dołączenie w trakcie: punkty na start i miejsce przy drużynie
  joined(w){const y=this.you,pl=this.g.pl;y.pts=Math.max(y.pts,500+w*150);const m=this.men().find(t=>t!==pl);if(m){const q=this.w.nav.cell(m.p);if(q>=0){this.w.nav.pos(q,pl.p);pl.v.set(0,0,0);pl.safe=this.w.time+3;pl.sync?.()}}}
  // żywioł: u gościa skutek liczy gospodarz
  sta(z,k,v){z[k]=v;if(k==='brn')z.brnBy='player';if(z.rem)this.nt?.stat(z,k,v)}
  // w Zombie nikt nie wzywa śmigłowca za serię zabójstw
  get noks(){return true}
  // ================================================================ broń
  cfgOf(q){const c=tune(q.k,this.base[q.k],{}),P=this.perks,l=q.lv||0;c.dmg*=FDMG[l]*(P.includes('sila')?1.33:1);c.struct*=1+l*.5;c.mag=Math.max(c.mag,Math.round(c.mag*[1,1.35,1.6,2][l]));c.reserve=Math.round(Math.max(c.reserve,WEAPONS[q.k].reserve||c.mag*3)*[1.2,1.8,2.3,3][l]);if(q.k==='launcher')c.reserve=[12,24,30,42][l];if(q.k==='bazooka')c.reserve=[7,14,18,24][l];if(q.k==='coil')c.reserve=Math.max(c.reserve,[24,48,60,80][l]);if(P.includes('sila'))c.rpm*=1.15;const r=(P.includes('rece')?.55:1)*[1,.95,.85,.75][l];for(const k of['reload','reloadEmpty'])if(c[k])c[k]*=r;if(P.includes('rece'))c.switchT*=.6;if(P.includes('oko')){c.spread*=.55;c.adsSpread*=.5;c.kick*=.55;c.side*=.55;c.head=(c.head||1)*1.5}if(q.sp){c.name=q.sp;c.mag=Math.max(c.mag,24);c.reserve=160;c.auto=1;c.rpm=Math.max(c.rpm,260)}c.lv=l;c.el=q.el;return c}
  retune(){const wp=this.g.wp;for(const q of this.guns){const c=this.cfgOf(q),a=wp.inv[q.k];wp.cfg[q.k]=c;a.mag=Math.min(a.mag,c.mag+1);a.res=Math.min(a.res,c.reserve)}}
  belt(){const wp=this.g.wp;wp.belt=wp.belt0=this.guns.map(q=>q.k);this.g.ui.slots(wp.belt,wp.cfg)}
  look(q){const wp=this.g.wp,id=q.sp?'zorza':q.lv?FPAINT[q.el||0]:null,a=this.base[q.k]||{};wp.outfit(q.k,id?{...a,paint:id,raw:1}:a)}
  cur(){return this.guns.find(q=>q.k===this.g.wp.cur)||null}
  has(k){return this.guns.find(q=>q.k===k)||null}
  gname(q){return(q.sp||WEAPONS[q.k].name)+(q.lv?' '+ROM[q.lv]:'')+(q.el?`, ${EL[q.el].t.toLowerCase()}`:'')}
  fcost(q){return[4000,9000,16000,3500][Math.min(3,q.lv||0)]}
  fullA(k){const a=this.g.wp.inv[k],c=this.g.wp.cfg[k];return a.res>=c.reserve&&a.mag>=c.mag}
  ammo(k){const a=this.g.wp.inv[k],c=this.g.wp.cfg[k];a.res=c.reserve;a.mag=Math.max(a.mag,c.mag)}
  get slots(){return this.perks.includes('trz')?3:2}
  give(k,quiet,q=null){const wp=this.g.wp;if(this.has(k)&&!q){this.ammo(k);this.go(k);return}q=q||{k,lv:0,el:null};A.gun(k);if(this.guns.length<this.slots)this.guns.push(q);else{const i=Math.max(0,this.guns.findIndex(x=>x.k===wp.cur));this.guns[i]=q}this.look(q);wp.cfg[k]=this.cfgOf(q);wp.inv[k]={mag:wp.cfg[k].mag,res:wp.cfg[k].reserve};this.belt();this.go(k,quiet);if(!quiet)this.g.ui.toast(this.gname(q))}
  go(k,now){const wp=this.g.wp;if(wp.hands.on&&!this.use&&!this.g.pl.dn)wp.hands.set(false);if(wp.st!=='idle'&&!now){wp.st='idle';wp.ev=0}/* kupno z nożem w ręku: najpierw nóż wraca do pochwy, bo zaraz znika broń, do której miał wrócić */if(wp.kn?.on&&!wp.kn.lk)wp.kn.set(false);wp.knW=0;if(wp.cur&&!this.guns.some(q=>q.k===wp.cur)){wp.models[wp.cur].visible=false;wp.cur=null}if(wp.cur===null||now){wp.equip(k,true);wp.st='up';wp.stT=0}else wp.equip(k)}
  // broń w kuźni: na ten czas gracz zostaje z drugą
  lend(q){const wp=this.g.wp;q.am={...wp.inv[q.k]};this.guns.splice(this.guns.indexOf(q),1);if(!this.guns.length)this.guns.push({k:'pistol',lv:0,el:null,tmp:1}),wp.cfg.pistol=this.cfgOf(this.guns[0]),wp.inv.pistol={mag:wp.cfg.pistol.mag,res:wp.cfg.pistol.reserve},this.look(this.guns[0]);this.belt();this.go(this.guns[0].k)}
  take(q){const t=this.guns.findIndex(x=>x.tmp);if(t>=0)this.guns.splice(t,1);this.give(q.k,0,q);this.g.ui.banner(this.gname(q),q.lv===1?'Mocniejsza, z większym magazynkiem':q.el?{prad:'Trafienia rażą prądem kolejne zombie',lod:'Trafienia zamrażają',ogien:'Trafienia podpalają',huk:'Trafienia wybuchają'}[q.el]:'')}
  upgrade(q){this.stats.ups++;if((q.lv||0)<3)q.lv=(q.lv||0)+1;if(q.lv>1){const L=Object.keys(EL).filter(k=>k!==q.el);if(!q.el||q.rr)q.el=pick(L);q.rr=q.lv>=3}}
  refit(){const wp=this.g.wp;wp.frag=Math.max(wp.frag,3);this.mines=Math.max(this.mines,3)}
  // miny i granaty pełne albo już kupione w tej fali
  full_(){return!!this.kitF||this.g.wp.frag>=3&&this.mines>=3}
  // ściany są niezniszczalne, więc zamiast ładunków C4 bossowie zostawiają miny i granaty
  gotKit(t){this.refit();this.g.ui.toast(t)}
  // ================================================================ zastrzyki
  inject(k){this.busy=1;const T=1.9;this.work({k:'zast',n:PERK[k].t,g:A.big.fiolka,T,lock:1,ok:()=>{this.busy=0;this.addPerk(k)},no:()=>{this.busy=0;this.earn(this.S.price(k),'back')}});this.g.audio.zom?.(null,'gulp')}
  addPerk(k){if(this.perks.includes(k))return;this.perks.push(k);this.stats.pk++;this.applyPk();const c=new THREE.Color(PERK[k].c),pl=this.g.pl;if(k==='zdr')pl.hp=this.maxHp;for(let i=0;i<22;i++){const a=i/22*6.283;this.w.fx?.add(V(pl.p.x+Math.cos(a)*.7,pl.p.y+.1+i*.05,pl.p.z+Math.sin(a)*.7),V(-Math.sin(a)*2,2.2,Math.cos(a)*2),{ty:2,life:.7,s0:.02,c:[c.r*6,c.g*6,c.b*6],g:0,drag:1})}this.g.rend.flash=Math.max(this.g.rend.flash,.12);this.ui.perks(k);this.g.ui.banner(PERK[k].t,PERK[k].d)}
  applyPk(){const P=this.perks,pl=this.g.pl;this.maxHp=pl.max=P.includes('zdr')?180:100;pl.boost=P.includes('nogi')?1.13:1;pl.hp=Math.min(pl.hp,this.maxHp);this.retune();if(this.guns.length>this.slots){const q=this.guns.pop();if(this.g.wp.cur===q.k)this.go(this.guns[0].k);this.belt()}}
  soak(d,k){const P=this.perks;if(P.includes('tarcza')&&(k==='acid'||k==='fire'||k==='boom'))return 0;if(this.g.pl.dn)return 0;if(k==='zom'&&this.use&&!this.use.lock)this.stop();this.hurtT=this.t;return d}
  // ================================================================ ręce zajęte: naprawa, generator, ratowanie, zastrzyk
  work(u){if(this.use)return false;const H=this.g.wp.hands,wp=this.g.wp;u.t=u.v=0;this.use=u;u.p=this.g.pl.p.clone();wp.st='idle';H.set(true);H.use=u;H.mode='use';return true}
  stop(ok){const u=this.use;if(!u)return;const H=this.g.wp.hands;this.use=H.use=null;H.mode='idle';this.g.pl.noSprint=false;if(!this.g.pl.dn)H.set(false);if(ok)u.ok?.();else u.no?.()}
  // ================================================================ trafienia
  // zwraca przeliczone obrażenia: skala fali dla kolegów i wybuchów, śmiertelny cios
  dmg(z,d,o){const by=this.nm(o.by);if(by&&!by.me&&!by.hu&&!o.trap)d*=1.5*(1+.16*this.wave);if(o.boom&&o.by==='player')d*=1+.22*(this.wave-1)+(this.has(this.g.wp.cur)?.lv||0)*.6;if(o.melee&&o.by==='player')d*=1+.1*this.wave;if(this.czT>0&&!z.boss&&by)d=z.k.big?Math.max(d,z.max*.5):z.hp+1;return d}
  hitPts(z,d,o){if(o.by!=='player')return;const sh=o.shot;this.you.dmg+=d;if(sh){if(sh.pz===z)return;sh.pz=z;this.earn(10,'hit');const q=this.guns.find(x=>x.k===sh.k);if(q?.el)this.elem(z,q,d,o)}else if(o.melee)this.earn(20,'hit')}
  // żywioł broni: łańcuch prądu, mróz, ogień, wybuch
  elem(z,q,d,o){const w=this.w,H=this.H,c=.16+q.lv*.07+(q.sp?.6:0),n=o.shot.k==='shotgun'?.5:1;if(o.shot.el||Math.random()>c*n*(WEAPONS[q.k].auto?1:2.4))return;o.shot.el=1;const p=o.point||z.eye(),E=EL[q.el].c;
    if(q.el==='prad'){let a=z,at=p.clone();const S=new Set([z]);for(let i=0;i<(q.sp?9:2+q.lv);i++){this.sta(a,'shk',a.boss?.25:1);let b=null,bd=6.5;for(const x of H.L)if(x.alive&&!x.under&&!S.has(x)){const e=x.p.distanceTo(a.p);if(e<bd){bd=e;b=x}}if(!b)break;S.add(b);const e=b.eye(V()).setY(b.p.y+1.1*b.sc);w.fx?.line?.(at,e,.03,E,.16,{a:1.5});const x=b;at=e;H.later(.05*(i+1),()=>x.alive&&x.hurt(d*1.1,{dir:UP,part:'torso',dot:1,by:'player',st:'prad',point:e}));a=b}w.fx?.light(p,30,.14,9,0x8fd0ff);w.audio?.zom?.(p,'elec')}
    else if(q.el==='lod'){if(!z.boss)this.sta(z,'frz',2.4);this.sta(z,'slow',3);for(const x of H.L)if(x.alive&&!x.boss&&x!==z&&x.p.distanceTo(z.p)<1.4+q.lv*.6)this.sta(x,'frz',1.6);w.fx?.ring?.(p,2,[1.6,3,4]);w.audio?.zom?.(p,'ice')}
    else if(q.el==='ogien'){for(const x of H.L)if(x.alive&&x.p.distanceTo(z.p)<1.2+q.lv*.5)this.sta(x,'brn',3.2);w.fx?.light(p,24,.2,8,0xff8a3c)}
    else{w.fx?.ring?.(p,2.6,[4,2.6,.8]);w.fx?.light(p,60,.16,12,0xffc070);H.burst(p,1.1,[3,1.5,.4]);w.audio?.explosion?.(p,'s');for(const x of H.L)if(x.alive&&x!==z){const e=x.p.distanceTo(z.p);if(e<2.8)x.hurt(d*(1.6-e*.35),{dir:x.p.clone().sub(z.p).setY(.2).normalize(),part:'torso',dot:1,by:'player',boom:.4})}}}
  // ślad pocisku ulepszonej broni
  impact(end,by,dir){if(by!=='player')return;if(dir){this.quest?.shot(this.g.pl.eye,dir,end);this.x?.shot(this.g.pl.eye,dir,end)}const q=this.cur();if(!q?.lv)return;const c=q.el?EL[q.el].c:[3,2.4,6];this.w.fx?.line?.(this.g.wp.muzzle(),end,.012+.004*q.lv,c,.10,{a:.9});this.g.audio.zom?.(null,'up'+q.lv)}
  bitten(z,d){}
  armor(z,o){if(o?.by==='player')this.earn(20,'hit')}
  spawned(z){}
  killed(z,o){if(!z.zom)return this.killed_(z,o);const k=o.self?null:this.nm(o.by),y=this.you,hd=o.part==='head',w=this.w;this.nt?.died(z,o);this.kl++;this.cnt[z.kind]=(this.cnt[z.kind]||0)+1;if(k){k.kills++;if(hd)k.hs++;const p=z.boss?0:z.k.pts+(hd&&!o.trap?40:0)+(o.melee?70:0);if(k.me){this.g.ul?.kill(o.kn||this.g.wp.cur,{x:z.p.x,y:z.p.y+1,z:z.p.z});this.g.stat.kills++;this.g.ka?.ev('zk');this.earn(o.trap?p*.5:p,'kill');if(hd)this.g.stat.heads+=0}else{k.pts+=p;k.tot+=p}}
    const guest=!!this.nt?.guest;
    if(z.boss){this.stats.boss++;this.g.ka?.ev('boss');for(const b of this.all){if(b.me)this.earn(z.k.pts,'boss');else{b.pts+=z.k.pts;b.tot+=z.k.pts}}if(!guest){this.S.drop('mag',z.p);this.S.drop(pick(['x2','czacha','mlot']),V(z.p.x+1.4,z.p.y,z.p.z))}if(this.maxP<7)this.maxP++;this.free++;this.gotKit('Boss zostawił miny i granaty');this.g.ui.banner(`${z.name||z.k.t} pokonany`,'Darmowe losowanie w skrzyni i miejsce na dodatkowy zastrzyk')}
    else if(!guest&&this.dropN<4&&!z.nod&&Math.random()<.030+(this.x2>0?-.01:0)){const L=Object.keys(POW).filter(k=>this.inf?k!=='czacha'&&k!=='bomba'&&k!=='mlot':k!=='mlot'||this.S.bars.L.some(b=>b.n<4));this.dropN++;this.S.drop(pick(L),z.p)}
    if(z.kind==='czo'&&k?.me&&Math.random()<.12)this.gotKit('Olbrzym miał przy sobie miny i granaty');if(!guest){this.quest?.kill(z,o);this.x?.kill(z,o,k)}}
  // zombie, który utknął: wraca do kolejki i wychodzi gdzie indziej
  back(z){this.queue.push(z.kind)}
  spot(z){const p=this.place('czo');return p?[p.x,p.y,p.z]:null}
  // Krzykaczka i Matka ściągają kolejne
  call(z,n){for(let i=0;i<n&&this.H.count<this.cap+6;i++){const a=rnd(6.283),r=rnd(2,5),q=this.w.nav.cell(V(z.p.x+Math.cos(a)*r,z.p.y,z.p.z+Math.sin(a)*r));if(q<0)continue;const c=this.w.nav.pos(q);this.H.later(i*.25,()=>this.spawn(this.wave>7&&Math.random()<.3?'bie':'zw',c.clone(),{rise:1,extra:1}))}}
  // ================================================================ wzmocnienia
  apply(k){const g=this.g,H=this.H;g.audio.zom?.(null,'box2');this.ui.big(POW[k].t,k);if(k==='mag'){for(const q of this.guns)this.ammo(q.k);const wp=g.wp;wp.frag=Math.max(wp.frag,4)}else if(k==='czacha')this.czT=30;else if(k==='x2')this.x2=30;else if(k==='mlot'){if(!this.nt?.guest){for(const b of this.S.bars.L)this.S.bars.set(b,63);this.nt?.bars()}this.earn(200,'gift')}else if(k==='bomba'){g.rend.flash=Math.max(g.rend.flash,.55);this.w.shake=1;g.audio.explosion?.(g.pl.p,'x');if(!this.nt?.guest)for(const z of H.L.slice())if(z.alive&&!z.boss)H.later(rnd(.1,.9),()=>{if(z.alive){z.pop=1;z.nod=1;z.die({dir:z.p.clone().sub(g.pl.p).setY(.3).normalize(),part:'head',boom:.8,gib:1,self:1})}});this.earn(400,'gift')}}
  // ================================================================ fale
  get cap(){const q=this.g.rend.q.shadow>1024?30:this.g.rend.q.shadow>512?24:20;return Math.min(q+4*(this.sq-1),6+this.wave*3+4*(this.sq-1))}
  hpK(w=this.wave){return(w<10?1+.15*(w-1):2.35*Math.pow(1.07,w-9))*(this.dfk===DIFF.easy?.85:this.dfk===DIFF.hard?1.15:1)}
  count(w){return Math.round((5+w*2.3+Math.pow(w,1.45)*.42)*(1+.55*(this.sq-1))*{easy:.8,normal:1,hard:1.2}[this.g.set.diff||'normal'])}
  next(){const w=++this.wave,g=this.g;this.st_='run';this.fixN=0;this.kitF=0;this.dropN=0;this.spT=1.5;let n=this.count(w);const Q=this.queue=[],bw=this.D.noboss?0:BOSSW(w);this.tac=w<4?'':bw?'okr':pick(['front','okr','blisko','',...(w>=6?['bieg']:[]),]);if(this.tac==='bieg')n=Math.round(n*.75);
    for(let i=0;i<n;i++){let k='zw';if(this.tac==='bieg'&&Math.random()<.8)k='bie';else for(const[t,a,c]of MIX)if(w>=a&&Math.random()<c*(1+Math.min(1.3,(w-a)*.06))){k=t;break}Q.push(k)}
    if(w===7)Q.splice(3,0,'wyb','wyb');if(w===8)Q.splice(5,0,'czo');if(bw)this.bossT=4;this.total=Q.length;this.nt?.wave(bw);this.begW(w,bw,this.tac);
    // wydarzenie w co drugiej fali, nigdy dwa razy to samo pod rząd
    this.evT=0;if(w>=3&&!bw&&!this.exit.on&&!this.fz?.on&&Math.random()<(w===5?1:.52))this.evT=rnd(7,14)}
  // początek i koniec fali u każdego gracza
  begW(w,bw,tac){const g=this.g;this.wave=w;this.st_='run';this.fixN=0;this.kitF=0;for(const b of this.all)if(!b.alive)this.revive(b);this.ui.wave(w,bw?'Coś dużego się zbliża':TAC[tac]||'');g.audio.zom?.(null,'wave');this.x?.wave(w,bw)}
  endWave(){this.st_='break';this.nt?.wave();this.endW(this.wave)}
  endW(w){const g=this.g;this.wave=w;this.st_='break';this.bt=BOSSW(w+1)?20:14;const b=100+w*25;this.earn(b,'gift');for(const x of this.bots){x.pts+=b;x.tot+=b}g.earn(PAY.wave+w*3,'wave');g.ka?.ev('wave');g.ka?.ev('wmax',w);const wp=g.wp;wp.frag=Math.min(4,wp.frag+1);g.audio.chime?.(1);let s=`+${b} pkt. ${this.exit.on?'':'Napraw okna i uzupełnij zapasy'}`;if(w%5===0){this.free++;s=`+${b} pkt i darmowe losowanie w skrzyni`}g.ui.banner(`Fala ${w} odparta`,s);if(w===this.exit.from&&this.exit.ok)g.w.later(3.6,()=>g.ui.banner('Radiostacja działa','Można wezwać śmigłowiec albo grać dalej o rekord'));this.quest?.ev('wave',w)}
  // miejsce wyjścia: osiągalne, nie za blisko i raczej poza wzrokiem
  place(kind){const H=this.H,k=ZK[kind],f=H.flow[0],f2=H.flow[k.fl]?.ready?H.flow[k.fl]:f;if(!f.ready)return null;const M_=this.men();if(!M_.length)return null;const pl=M_[Math.random()*M_.length|0],L=[];for(const p of this.sps){const d=Math.min(f.d[p.q],f2.d[p.q]);if(d>=60000)continue;const e=Math.min(...M_.map(m=>D2(m.p,p)));if(e<(p.k==='g'?7:4)||e>58)continue;if(k.big===2&&p.k==='g')continue;const see=clearLine(V(p.x,p.y+1.4,p.z),pl.eye);if(see&&p.k!=='g'&&e<26)continue;let s=rnd(60)+Math.min(d,1400)*.09;if(this.tac==='front'){const a=Math.atan2(p.z-pl.p.z,p.x-pl.p.x);s+=Math.abs(angDiff(this.dir??=rnd(6.283),a))*70}else if(this.tac==='blisko')s+=d*.12;else if(this.tac==='okr')s+=rnd(130);if(p.k==='g')s+=this.wave<3?90:25;s+=(p.u||0)*30;L.push([s,p])}if(!L.length)return null;L.sort((a,b)=>a[0]-b[0]);const p=L[0][1];for(const q of this.sps)q.u=Math.max(0,(q.u||0)-.34);p.u=(p.u||0)+1;const o=V(p.x+rnd(-.5,.5),p.y,p.z+rnd(-.5,.5));o.k=p.k;return o}
  hpOf(kind){const w=this.wave,k=ZK[kind];return k.boss?(1+.32*Math.max(0,w-10)/3)*(1+.6*(this.sq-1)):this.hpK()*(k.big?.6+.4*Math.min(1,w/12):1)}
  spawn(kind,p,o={}){const w=this.wave,k=ZK[kind];let sp;if(kind==='zw')sp=w<4?undefined:Math.random()<Math.min(.85,.18+(w-4)*.07)?rnd(2.0,Math.min(4.4,2.5+w*.12)):undefined;const z=this.H.spawn(kind,p,{hp:this.hpOf(kind),dmg:1+Math.min(1,w*.025),sp,...o});z.xtra=o.extra;return z}
  waves(dt){const H=this.H,g=this.g;if(this.st_==='break'){if(this.exit.hold)return;this.bt-=dt;const s=Math.ceil(this.bt);if(s!==this.bs&&s<4&&s>0){this.bs=s;g.audio.uiTick?.(620)}if(this.bt<=0){this.bs=0;this.dir=undefined;this.next()}return}
    if(this.bossT>0&&(this.bossT-=dt)<=0){const n=this.wave>=22?2:1;for(let i=0;i<n;i++)this.boss.enter(this.order[((this.wave-10)/3+i)%4|0])}
    if(this.exit.on)this.exit.feed();if(this.fz?.on)this.fz.feed();if((this.spT-=dt)<=0&&this.queue.length&&H.count<this.cap){this.spT=Math.max(.22,1.7*Math.pow(.91,this.wave)*(this.exit.on||this.fz?.on||this.ev?.k==='horde'?.45:1)*rnd(.7,1.3)/(1+.35*(this.sq-1)));const k=this.queue[this.queue.length-1],p=this.place(k);if(p){this.queue.pop();this.spawn(k,p,{rise:p.k==='g'})}else this.spT=.4}
    this.left=this.queue.length+H.count;if(!this.left&&!(this.bossT>0)&&!this.exit.on&&!this.fz?.on)this.endWave()}
  // ================================================================ wydarzenia
  event(k){const g=this.g;if(this.ev||k&&!EVN[k])return;if(!k){const L=[...(this.w.solidW?[]:['quake']),'meteor','moon','acid','horde'];if(this.S.pw&&this.S.gn)L.push('dark','fail');k=pick(L.filter(x=>x!==this.lastEv))}this.lastEv=k;this.stats.ev++;const E=EVN[k],e=this.ev={k,t:0,T:{dark:38,quake:13,meteor:16,moon:60,acid:42,horde:25,fail:6}[k],f:0,n:0};g.ui.banner(E.t,E.s);if(k!=='horde')g.audio.siren?.(g.pl.p.clone().add(V(rnd(-25,25),8,rnd(-25,25))));this.nt?.event(k);const host=!this.nt?.guest;
    if(k==='dark'){g.pw?.cut(38,E.t,E.s);this.S.dim(1);this.H.rage=1.18}else if(k==='quake'){if(host)g.ev.start('quake');else g.audio.collapse?.(g.pl.p.clone().add(V(20,0,0)))}else if(k==='horde'&&host){const n=Math.round(this.count(this.wave)*.6);for(let i=0;i<n;i++)this.queue.unshift(Math.random()<.35?'bie':'zw');for(let i=0;i<n;i++)this.queue.push(this.queue.shift());this.tac='okr'}else if(k==='moon'){this.H.rage=1.34;g.audio.zom?.(null,'scream2')}else if(k==='fail'&&host)this.S.genOff()}
  evUp(dt){const g=this.g,w=this.w,pl=g.pl;if(this.evT>0&&(this.evT-=dt)<=0&&!this.nt?.guest)this.event();const e=this.ev;const mk=e?.k==='moon'&&e.t<e.T-1?1:0,ak=e?.k==='acid'&&e.t<e.T-1?1:0;if(mk||ak||this.sk_>.001||this.ac_>.001){this.sk_=damp(this.sk_,mk,1.1,dt);this.ac_=damp(this.ac_||0,ak,1.1,dt);this.tint()}if(!e)return;e.t+=dt;const k=e.k;if(k==='quake'&&this.nt?.guest)w.shake=Math.max(w.shake,.62*Math.sin(Math.min(1,e.t/1.2)*1.57)*clamp((e.T-e.t)/4));
    if(k==='meteor'&&e.t>1.5&&e.t<e.T-3&&(e.f-=dt)<=0&&!this.nt?.guest){e.f=1.7;const c=g.ev.open(pl.p,20);if(c)this.meteor(c)}
    if(k==='acid'){const c=g.rend.cam.position;for(let i=0;i<(w.q.parts>400?5:2);i++){const x=c.x+rnd(-9,9),z=c.z+rnd(-9,9);if(w.map.inside(x,z)||Math.random()>dt*40)continue;w.fx?.add(V(x,c.y+rnd(2,6),z),V(.6,-13,0),{ty:3,life:.5,s0:.012,c:[.9,1.9,.35],a:.5,drag:0,g:0,sp:0})}if((e.f-=dt)<=0){e.f=.5;const wet=p=>!w.map.inside(p.x,p.z)&&!w.ray(V(p.x,p.y+1.7,p.z),UP,9);if(pl.alive&&!pl.dn&&wet(pl.p)){pl.hurt(3.2*this.H.dk,null,'acid');this.ui.warn('Kwas parzy. Wejdź pod dach')}}}
    if(e.t>=e.T){this.ev=null;if(k==='dark')this.S.dim(0);this.H.rage=1}}
  meteor(c){const w=this.w,g=this.g,r=g.ev.ring(c,3.2);const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color:new THREE.Color(9,3.4,.8)}));m.layers.set(0);w.scene.add(m);this.fall_=this.fall_||[];this.fall_.push({m,r,c,t:0});g.audio.whistle?.(c);this.nt?.meteor(c)}
  falls(dt){if(!this.fall_)return;for(let i=this.fall_.length-1;i>=0;i--){const f=this.fall_[i],w=this.w;f.t+=dt;const k=f.t/1.9;f.r.material.opacity=.25+.5*Math.abs(Math.sin(f.t*9));f.m.position.set(f.c.x-(1-k)*22,f.c.y+(1-k)*64,f.c.z-(1-k)*9);if(k<1){w.fx?.fire(f.m.position);continue}f.m.removeFromParent();f.m.geometry.dispose();f.m.material.dispose();f.r.removeFromParent();this.fall_.splice(i,1);if(!this.nt?.guest)w.explode(f.c.clone().setY(f.c.y+.4),'grenade',{team:-1});if(!this.nt?.guest&&Math.random()<.4)this.S.drop(pick(['mag','x2','czacha']),f.c)}}
  // czerwony księżyc albo zielony deszcz: barwa nieba, mgły i światła
  tint(){const r=this.sk_,a=this.ac_||0,m=(v,o,R,G,B)=>v.set(o.x??o.r,o.y??o.g,o.z??o.b);const S=this.sky0,mix=(k,rc,ac)=>{const v=SKYU[k].value,o=S[k];const c=['x','y','z'];c.forEach((q,i)=>{v[q]=o[q]*lerp(1,rc[i],r)*lerp(1,ac[i],a)})};for(const k of['kH','kZ','kC','kD','kS'])mix(k,[3.4,.45,.40],[.9,1.5,.55]);mix('kF',[3.0,.40,.36],[1.0,1.8,.6]);SKYU.kF.value.w=S.kF.w*(1+.5*r+1.2*a);U.uDayC.value.set(lerp(1,1.9,r)*lerp(1,.9,a),lerp(1,.5,r)*lerp(1,1.15,a),lerp(1,.45,r)*lerp(1,.6,a));const s=U.uSunC.value;s.x=this.sun0.x*lerp(1,2.4,r);s.y=this.sun0.y*lerp(1,.35,r);s.z=this.sun0.z*lerp(1,.25,r)}
  // ================================================================ powalenie i ratowanie
  get tm(){return this}
  // drużyny i miejsca w układzie, którego szuka powalony bot
  get T(){return[this.all]}
  p(b){return b.me?this.g.pl.p:b.e?.p||this.g.pl.p}
  // bot z drużyny
  fallE(e,o){const v=e.prof;if(!v||e.dn||this.up()<2&&!this.you.alive)return false;if(this.up()<=1)return false;e.dn=1;e.hp=e.max=100;e.path=null;e.leap=null;e.busy=0;e.throwT=0;e.see=false;e.s.gun.visible=false;e.s.act=null;e.safe=this.w.time+.3;v.dn=1;v.bl=45;this.g.ui.toast(`${v.name} powalony`);this.g.audio.chime?.(0);this.w.audio?.voice(e.eye(),'pain');this.nt?.me(v);return true}
  fallMe(k,src){const y=this.you,pl=this.g.pl,H=this.g.wp.hands;const self=this.solo&&this.perks.includes('san')&&(this.sv_||0)<3,mates=this.all.some(b=>!b.me&&b.alive&&!b.dn);if(y.dn)return false;if(this.perks.includes('uni')&&this.t>(this.uniT||0)){this.uniT=this.t+120;pl.hp=this.maxHp*.6;pl.safe=this.w.time+1.6;this.g.audio.trick?.(2,false);this.g.rend.flash=.3;this.w.fx?.ring?.(V(pl.p.x,pl.p.y+1,pl.p.z),8,[2,1.2,5]);for(const z of this.H.L)if(z.alive&&z.p.distanceTo(pl.p)<7)z.boss?z.hurt(300,{dir:UP,part:'torso',by:'player',dot:1}):z.hurt(z.max*.7,{dir:z.p.clone().sub(pl.p).setY(.2).normalize(),part:'torso',by:'player',boom:.8,dot:1});this.g.ui.toast('Drugie Serce: walczysz dalej');return true}if(!self&&!mates)return false;this.stop();if(this.fix)this.fix=null;y.dn=1;y.bl=45;y.rise=self?6:0;pl.dn=1;pl.hp=100;pl.aiming=false;pl.slide=0;pl.mant=null;pl.safe=this.w.time+.6;if(this.perks.length){const p=self?'san':this.perks[this.perks.length-1];this.perks.splice(this.perks.indexOf(p),1);this.applyPk();pl.hp=100;this.ui.perks()}if(self)this.sv_=(this.sv_||0)+1;this.g.wp.st='idle';H.set(true);H.mode='down';document.body.classList.add('brdn');this.g.audio.chime?.(0);this.g.ui.banner(self?'Sanitariusz działa':'Jesteś ranny',self?'Za chwilę wstaniesz sam':'Doczołgaj się do kogoś z drużyny');this.nt?.me();return true}
  raise(v,by,net){if(!v.dn||!v.alive)return;if(this.nt&&!net&&!this.nt.own(v))this.nt.help(v,by);v.dn=0;v.rise=0;if(v.me){const pl=this.g.pl,H=this.g.wp.hands;pl.dn=0;pl.hp=Math.round(this.maxHp*.5);pl.mob=1;pl.safe=this.w.time+2;H.mode='idle';H.set(false);this.g.in.uncrouch();document.body.classList.remove('brdn');this.g.ui.banner('Znowu na nogach',by&&!by.me?`${by.name} Cię podnosi`:'')}else if(v.e){const e=v.e;e.dn=0;e.hp=e.max=100;e.s.gun.visible=true;e.s.ph=0;e.safe=this.w.time+1.5;e.think=.2}this.g.audio.chime?.(1);if(by){by.res++;if(by.me)this.earn(150,'gift');else if(!by.hu){by.pts+=100;by.tot+=100}}this.nt?.me(v)}
  // powrót poległego na początku fali
  revive(b){b.alive=1;b.dn=0;const m=this.men()[0],p=(m?.p||V(...['x','y','z'].map(k=>this.w.map.spawn[k]))).clone();const q=this.w.nav.cell(V(p.x+rnd(-2,2),p.y,p.z+rnd(-2,2)));if(q>=0)this.w.nav.pos(q,p);if(b.me){const g=this.g;g.pl.spawn({x:p.x,y:p.y,z:p.z,yaw:g.pl.yaw});g.pl.max=this.maxHp=100;g.pl.safe=this.w.time+3;this.guns=[];this.perks=[];this.applyPk();this.ui.perks();this.give('pistol',1);g.wp.hands.mode='idle';g.wp.hands.set(false);g.wp.root.visible=true;b.pts=Math.max(b.pts,500+this.wave*100);g.ui.banner('Wracasz do gry','Masz pistolet i punkty na nową broń');this.nt?.me()}else if(!b.hu&&!this.nt?.guest)this.mate(b,p)}
  mate(b,p){const e=this.g.ai.spawn(b.kind,[p.x,p.y,p.z],{team:0,name:b.name,prof:b});e.aw=1.2;e.lost=20;e.set('engage');e.safe=this.w.time+1.5;e.max=e.hp=130;b.e=e;b.alive=1;b.dn=0}
  killed_(e,o){const v=e.prof;if(!v)return;v.alive=0;v.dn=0;v.deaths++;v.e=null;this.g.ui.toast(`${v.name} nie żyje. Wróci w następnej fali`);this.check()}
  died(k){const y=this.you;if(!y.alive)return;y.alive=0;y.dn=0;y.deaths++;this.stop();this.g.pl.dn=0;document.body.classList.remove('brdn');this.g.wp.root.visible=false;this.why_=k;if(this.all.some(b=>b.alive&&!b.dn))this.g.ui.banner('Nie żyjesz','Wrócisz w następnej fali, jeśli drużyna przetrwa');this.nt?.me();this.check()}
  check(){if(this.fin||this.nt?.guest)return;if(!this.all.some(b=>b.alive&&!b.dn)){for(const b of this.all)if(b.alive&&b.dn&&!(b.rise>0))b.alive=0;if(!this.all.some(b=>b.alive))this.finish(false)}}
  downs(dt){const pl=this.g.pl;for(const b of this.all){if(!b.dn||!b.alive)continue;if(b.rise>0){if((b.rise-=dt)<=0)this.raise(b,b)}else if(!b.held&&!(b.hx>this.t)){b.bl-=dt;if(b.bl<=0&&!b.hu){if(b.me){pl.hp=0;pl.alive=false;pl.deadT=0;pl.dn=0;pl.onDie('bleed')}else if(b.e&&!this.nt?.guest){b.e.dn=2;b.e.die({by:null,part:'torso',dir:V(0,-1,0)})}}}b.held=0}if(pl.dn&&pl.alive){pl.mob=.27;pl.hurtFx=Math.max(pl.hurtFx,.30+.10*Math.sin(this.t*3.2))}if(!this.nt?.guest&&(this.ck=(this.ck||0)-dt)<=0){this.ck=.6;this.check()}}
  near(){const pl=this.g.pl;let o=null,bd=2.1;for(const b of this.bots)if(b.dn&&b.alive&&b.e){const d=b.e.p.distanceTo(pl.p);if(d<bd){bd=d;o=b}}return o}
  // postęp, gdy ktoś podnosi mnie
  lift(){const y=this.you,pl=this.g.pl;if(!pl.dn||!pl.alive||y.rise>0)return null;let v=-1,r=null;for(const b of this.bots)if(b.rvd===y&&b.e?.busy){r=b;v=(y.rt||0)/3.2}if(!r&&y.hx>this.t){v=(this.t-(y.hT||this.t))/3.4;r=y.rv&&y.rv.name?y.rv:null}return v<0?null:{pas:1,v:clamp(v),n:r?r.name+' Cię podnosi':'Ktoś Cię podnosi'}}
  help(b){const T=this.perks.includes('san')?1.6:3.4;this.work({k:'apt_d',n:'Ratujesz: '+b.name,T,rev:b,g:A.big.w_mag,ok:()=>{if(b.dn&&b.alive)this.raise(b,this.you)}})}
  // --- koledzy sterowani przez komputer ---
  task(e){const b=e.prof;if(e.dn)return true;let v=null,bd=22;for(const x of this.all)if(x!==b&&x.dn&&x.alive&&!(x.rise>0)){const p=x.me?this.g.pl.p:x.e?.p;if(!p||x.rv&&x.rv!==b&&x.rv.alive&&!x.rv.dn&&x.rvT>this.t)continue;const d=p.distanceTo(e.p);if(d<bd){bd=d;v=[x,p]}}if(v){v[0].rv=b;v[0].rvT=this.t+1.5;if(bd<1.9){e.busy=1;e.busyAt=v[1].clone();b.rvd=v[0];return true}if(e.go(v[1],'run')){e.think=.4;return false}}e.busy=0;b.rvd=null;return false}
  want(e){const L=this.lead(e);if(!L)return null;const n=this.w.nav;let c=null,cd=3.6;for(const z of this.H.L)if(z.alive){const d=z.p.distanceTo(e.p)-(z.k.big?1.5:0);if(d<cd){cd=d;c=z}}
    if(c){let bq=-1,bs=-1e9;const s=n.cell(e.p);for(const q of s<0?[]:n.near(s,9,130)){if(Math.random()<.6)continue;const p=n.pos(q,_t);let m=9;for(const z of this.H.L)if(z.alive)m=Math.min(m,z.p.distanceTo(p));const v=m*1.4-p.distanceTo(L)*.35-p.distanceTo(e.p)*.2;if(v>bs){bs=v;bq=q}}if(bq>=0)return{p:n.pos(bq).clone(),t:.7}}
    if(this.st_==='break'&&!e.fixB){let b=null,bd=13;for(const x of this.S.bars.L)if(x.n<5&&!x.res){const d=D2(x.p,e.p);if(d<bd&&D2(x.p,L)<16){bd=d;b=x}}if(b){const q=n.cell(V(b.p.x-b.nx*.95,b.y-.9,b.p.z-b.nz*.95));if(q>=0){e.fixB=b;b.res=1;return{p:n.pos(q).clone(),t:2.5}}}}
    if(D2(L,e.p)>7||Math.abs(L.y-e.p.y)>2){const q=n.cell(V(L.x+rnd(-4,4),L.y,L.z+rnd(-4,4)));if(q>=0)return{p:n.pos(q).clone(),t:1.4}}return null}
  mates(dt){for(const b of this.bots){if(b.hu)continue;if(!b.e&&b.alive&&(b.t-=dt)<=0){const p=this.g.pl.p,q=this.w.nav.cell(V(p.x+rnd(-2.5,2.5),p.y,p.z+rnd(-2.5,2.5)));if(q>=0)this.mate(b,this.w.nav.pos(q).clone())}const e=b.e;if(!e?.alive)continue;if(b.rvd){const x=b.rvd;if(x.dn&&x.alive&&e.busy){x.held=1;if(x.hu)this.nt?.hold(x);x.rt=(x.rt||0)+dt;if(x.rt>3.2){x.rt=0;e.busy=0;b.rvd=null;this.raise(x,b)}}else{b.rvd=null;e.busy=0}}else if(!e.dn&&e.hp<e.max&&this.w.time-(e.hT||0)>4)e.hp=Math.min(e.max,e.hp+25*dt);
      if(e.fixB){const f=e.fixB;if(this.st_!=='break'||f.n>=6||(f.rt=(f.rt||0)+dt)>14){f.res=0;f.rt=0;e.fixB=null;e.busy=0}else if(D2(f.p,e.p)<1.5){e.busy=1;e.busyAt=f.p.clone();if((e.fx=(e.fx||0)-dt)<=0){e.fx=.8;this.S.bars.fix(f)}}}
      if(D2(e.p,this.g.pl.p)>45&&!e.see){const q=this.w.nav.cell(this.g.pl.p);if(q>=0){e.p.copy(this.w.nav.pos(q));e.path=null}}}}
  // ================================================================ sterowanie
  pre(dt){const g=this.g,i=g.in,pl=g.pl,wp=g.wp;this.busyF=false;if(!pl.alive||this.fin){for(const a of['w1','w2','w3','fire','streak'])i.now.delete(a);return}if(pl.dn){for(const a of['w1','w2','w3','fire','bash','grenade','reload','jump','quick','next','charge','crouch','streak','nsel'])i.now.delete(a);i.wheel=0;i.fire=false;i.jumpHeld=false;i.crouch=true;pl.noSprint=true;return}
    i.now.delete('nsel');wp.flash=wp.smk=0;const u=this.use;if(u){pl.noSprint=true;i.jumpHeld=false;for(const a of['jump','grenade','charge','reload','quick','next','w1','w2','w3','streak'])i.now.delete(a);i.wheel=0;if(!u.lock&&(i.hit('bash')||i.hit('fire'))){i.now.delete('bash');i.now.delete('fire');this.stop()}if(this.use){pl.mob=u.lock?.8:.35;u.t+=dt;u.v=clamp(u.t/u.T);if(u.rev){u.rev.held=1;this.nt?.hold(u.rev);if(!u.rev.dn||!u.rev.alive)this.stop()}if(this.use&&!u.lock&&D2(pl.p,u.p)>1.3)this.stop();if(this.use&&u.t>=u.T)this.stop(true)}i.fire=false}else if(!pl.dn)pl.mob=(wp.d?.sprint||1);
    if(i.hit('streak')){i.now.delete('streak');if(this.mines>0){this.mines--;const f=V(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),x=pl.p.x+f.x*.9,z=pl.p.z+f.z*.9;this.S.mine(V(x,this.w.floorAt(x,pl.p.y+.5,z)+.02,z));this.nt?.mine(V(x,this.w.floorAt(x,pl.p.y+.5,z)+.02,z));g.ui.toast(`Mina ustawiona, zostało ${this.mines}`)}else g.ui.toast('Nie masz min. Kupisz je przy tabliczce „Granaty”')}
    // naprawa okna trwa, dopóki gracz stoi przy nim i nic innego nie robi
    if(this.fix){const b=this.fix;if(i.hit('fire')||i.hit('bash')||wp.st==='reload'||D2(b.p,pl.p)>2.1||b.n>=b.max){this.fix=null;i.now.delete('bash')}else if((this.fxT-=dt)<=0){this.fxT=.55;if(this.nt?.guest)this.nt.fix(b);else this.S.bars.fix(b);wp.kz.v-=.8;wp.kr.v+=.5;this.stats.fix++;if(this.fixN<36){this.fixN++;this.earn(10,'fix')}}}}
  grab(){const g=this.g,i=g.in,pl=g.pl;if(!pl.alive||pl.dn||this.use)return pl.dn||!!this.use;if(!i.hit('bash')||this.fix)return false;const F=this.near();if(F){this.help(F);return true}const o=this.S.near(),b=this.S.bars.near(pl.p),q=o&&o.hint();if(q&&!(b&&b.n<b.max&&D2(b.p,pl.p)<D2(o.p,pl.p)-.6)){if(o.hold&&!o.on)this.work({k:'praca',n:o.n||'Uruchamiasz',T:o.hold,g:A.big.bezpiecznik,ok:()=>o.act()});else o.act();return true}if(b&&b.n<b.max){this.fix=b;this.fxT=.1;return true}return false}
  hint(){const g=this.g,pl=g.pl;if(!pl.alive||this.fin)return null;if(this.use||this.fix)return{t:''};const K=g.in.touch?'':`<kbd>${g.in.keys.nm('KeyF')}</kbd>`;if(pl.dn&&this.lift())return{t:''};if(pl.dn)return{t:this.you.rise>0?`Wstajesz za ${Math.ceil(this.you.rise)} s`:this.you.held||this.you.hx>this.t?'Ktoś Cię podnosi':`Wykrwawiasz się: ${Math.ceil(this.you.bl)} s`};const F=this.near();if(F)return{t:`${K}Ratuj: ${esc(F.name)}`};const o=this.S.near(),b=this.S.bars.near(pl.p),q=o&&o.hint(),B=b&&b.n<b.max;if(q&&!(B&&D2(b.p,pl.p)<D2(o.p,pl.p)-.6)){const c=q.c!==undefined?(this.free&&o.k==='box'?0:q.c):undefined;return{t:`${c!==undefined||o.act&&!/prąd|stygnie|działa/i.test(q.t)?K:''}${esc(q.t)}${c!==undefined?` <b class="${this.you.pts<c?'no':''}">${c||'za darmo'}</b>`:''}`}}return B?{t:`${K}Zabij okno deskami <b>${b.n}/${b.max}</b>`}:null}
  hud(){this.ui.frame()}
  // na minimapie: rzeczy do kupienia, koledzy i ostatnie zombie fali
  mapx(x,dot,k){const S=this.S;for(const o of S.L){if(o.off||o.hid)continue;const c={perk:'#6fe3ff',forge:'#ff9a4a',box:'#ffd21f',gen:'#ffffff',shop:'#8dff9a'}[o.k];if(c&&!(o.k==='perk'&&this.perks.includes(o.id)))dot(o.p,c,Math.abs(o.p.y-this.g.pl.p.y-1.1)>2.2,o.k==='box'?4.2:3.6)}for(const d of S.drops)dot(d.g.position,'#7dff8a',0,5);if(this.left>0&&this.left<=3&&this.st_==='run')for(const z of this.H.L)if(z.alive)dot(z.p,'#ff7a5c',0,5);this.quest?.map(dot);this.x?.map(dot);this.exit.map(dot);this.ui.kn?.map(dot)}
  // ================================================================ koniec
  finish(win){if(this.fin)return;this.fin=1;this.won=win;const g=this.g;g.res=win?'win':'lose';g.over=win?5:3.8;g.slow=this.nt?1:.5;this.nt?.over(win);if(!win)g.ui.banner('Koniec',`Przetrwane fale: ${Math.max(0,this.wave-(this.st_==='run'?1:0))}`);g.audio.chime?.(win?1:0);this.save()}
  get done_(){return Math.max(0,this.wave-(this.st_==='run'&&!this.won?1:0))}
  save(){const s=this.g.set,Z=s.zr=s.zr||{},id=this.w.map.id,r=Z[id]=Z[id]||{w:0,k:0,t:0,e:0,q:0};this.rec=this.done_>r.w;r.w=Math.max(r.w,this.done_);r.k=Math.max(r.k,this.you.kills);const T=this.all.reduce((a,b)=>a+b.tot,0);r.p=Math.max(r.p||0,T);if(this.won)r.e++;if(this.quest?.fin)r.q++;const S=s.zs=s.zs||{};S.g=(S.g||0)+1;S.k=(S.k||0)+this.you.kills;S.h=(S.h||0)+this.you.hs;S.w=Math.max(S.w||0,this.done_);S.b=(S.b||0)+this.stats.boss;S.r=(S.r||0)+this.you.res;S.f=(S.f||0)+this.stats.fix;S.e=(S.e||0)+(this.won?1:0);S.q=(S.q||0)+(this.quest?.fin?1:0);S.u=Math.max(S.u||0,this.stats.ups);S.t=(S.t||0)+this.lt;if(this.fin)note(this);this.g.save()}
  result(){return{win:!!this.won,title:this.won?'Ewakuacja udana':`Przetrwane fale: ${this.done_}`}}
  mvp(){return this.rows()[0]}
  why(){return(this.won?this.fz?.ph===4?this.fz.D.end+'. ':'Śmigłowiec zabrał Was z miasta umarłych. ':this.why_==='boom'?'Zabił Cię wybuch. ':'Horda okazała się liczniejsza. ')+(this.rec?'To nowy rekord tej mapy.':`Rekord tej mapy: ${this.g.set.zr?.[this.w.map.id]?.w||0}.`)+(this.quest?.fin?' Tajna misja ukończona.':'')}
  tstats(){const y=this.you,T=this.all.reduce((a,b)=>a+b.tot,0);return[['Fale',this.done_],['Zabite zombie',y.kills],['Trafienia w głowę',y.hs],['Punkty',y.tot],...(this.sq>1?[['Punkty drużyny',T],['Uratowani',y.res]]:[]),['Bossowie',this.stats.boss],['Naprawione deski',this.stats.fix],...(this.x?[['Wykonane zlecenia',this.x.ok]]:[]),['Czas',`${Math.floor(this.lt/60)}:${String(Math.floor(this.lt%60)).padStart(2,'0')}`]]}
  glory(){return glory(this)}
  board(){return`<table><thead><tr><th>Gracz</th><th>Poz.</th><th>Zab.</th><th>Głowy</th><th>Rat.</th><th>Pkt</th></tr></thead><tbody>${this.rows().map(x=>`<tr class="${x.me?'me':''}"><td>${esc(x.name)}${x.alive?'':' (nie żyje)'}</td><td class="lv"><b>${lvOf(this.g,x)}</b></td><td>${x.kills}</td><td>${x.hs}</td><td>${x.res}</td><td>${x.tot}</td></tr>`).join('')}</tbody></table>`}
  // ================================================================ pętla
  update(dt){const g=this.g,pl=g.pl,host=!this.nt?.guest;this.t+=dt;if(!this.fin)this.lt+=dt;if(this.x2>0)this.x2-=dt;if(this.czT>0)this.czT-=dt;if(this.sale>0)this.sale-=dt;
    if((!this.inf||this.perks.includes('reg'))&&pl.alive&&!pl.dn&&pl.hp<this.maxHp&&this.t-(this.hurtT??-9)>4)pl.hp=Math.min(this.maxHp,pl.hp+(this.inf?28:45)*dt);
    if(host&&!this.fin){this.waves(dt);this.mates(dt)}if(!this.fin)this.downs(dt);this.H.update(dt);this.S.bars.update(dt);this.S.update(dt);this.quest?.update(dt);this.x?.update(dt);this.exit.update(dt);if(!this.fin)this.evUp(dt);this.falls(dt);this.st.update(dt);this.nt?.update(dt);
    // muzyka: gęstość hordy blisko gracza, a przy bossie zawsze pełna
    let c=0;for(const z of this.H.L)if(z.alive){const d=z.p.distanceTo(pl.p);if(d<24)c+=d<9?1.6:1}const B=this.boss.list.length>0;this.tens=damp(this.tens||0,this.st_==='break'?0:B?1:clamp(c/14),.8,dt);const mu=this.st_==='break'&&!B&&!this.exit.on&&!this.fz?.on?0:1;if(mu!==this.mu){this.mu=mu;g.audio.beat(mu,1)}
    if(this.fires.length&&this.w.fx)for(const q of this.fires){if(q.distanceToSquared(pl.p)<1600&&Math.random()<dt*16){_t.set(q.x+rnd(-.12,.12),q.y+.95,q.z+rnd(-.12,.12));this.w.fx.fire(_t)}}
    if((this.far_=(this.far_||rnd(6,14))-dt)<=0){this.far_=rnd(9,22);if(this.st_==='run'||Math.random()<.4)g.audio.zom?.(pl.p.clone().add(V(rnd(-34,34),4,rnd(-34,34))),pick(['groan','scream','growl']))}
    if((this.mt-=dt)<=0){this.mt=.066;this.map.draw(this)}const bd=$('board'),sh=g.in.board;if(bd.hidden===!!sh)bd.hidden=!sh;if(sh)bd.innerHTML=this.board()}
  // przed rysowaniem klatki: zombie do buforów, a martwy gracz patrzy na kolegę
  frame(cam){const pl=this.g.pl;if(!pl.alive&&!this.fin){const b=this.bots.find(b=>b.e?.alive&&!b.dn)||this.bots.find(b=>b.e?.alive);if(b){const e=b.e,y=e.yaw,p=_t.set(e.p.x,e.p.y+1.75,e.p.z),d=_u.set(-Math.cos(y),.28,Math.sin(y)).normalize(),h=this.w.ray(p,d,3.1),l=h?Math.max(.4,h.t-.2):3;this.cx=(this.cx||V()).lerp(V(p.x+d.x*l,p.y+d.y*l,p.z+d.z*l),.12);cam.position.copy(this.cx);cam.lookAt(p.x+Math.cos(y)*4,p.y-.1,p.z-Math.sin(y)*4);cam.updateMatrixWorld()}}this.H.frame(cam)}
  // wyjście w połowie gry albo zerwane łącze: rekord i tak się liczy
  end(){const g=this.g,pl=g.pl;if(this.ended)return;this.ended=1;this.w.solidW=false;pl.nohop=0;if(!this.fin&&this.wave>1)this.save();this.sk_=this.ac_=0;this.tint();U.uDayC.value.set(1,1,1);U.uSunC.value.copy(this.sun0);for(const k in this.sky0)SKYU[k].value.copy(this.sky0[k]);this.use=null;for(const f of this.fall_||[]){f.m.removeFromParent();f.r.removeFromParent()}this.exit.end();this.quest?.end();this.x?.end();this.boss.end();this.H.end();this.S.end();this.st.end();this.ui.end();this.nt?.end();pl.noreg=false;pl.max=100;pl.shield=pl.fatal=null;pl.dn=0;pl.boost=1;pl.mob=1;g.ai.arc=false;const wp=g.wp;wp.pow=1;wp.belt0=this.keep.belt0;wp.hands.use=null;wp.hands.mode='idle';wp.hands.set(false);for(const i of['mini','board'])$(i).hidden=true;document.querySelectorAll('[data-a=streak]').forEach(b=>b.hidden=true);document.body.classList.remove('arena','zom','brdn');$('feed').innerHTML='';g.dirty=true}
}
const w_=a=>a.w;
