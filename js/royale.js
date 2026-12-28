// Battle Royale: przebieg meczu. Samolot, skok, spadochron, lądowanie z pustymi rękami, łupy, strefa, eliminacje i miejsce na końcu.
import * as THREE from 'three';
import {lvOf} from './photo.js';
import {A,airLoad} from './assets.js';
import {M} from './render.js';
import {WEAPONS,GRP} from './config.js';
import {B as BD} from './gi.js';
import {tune} from './loadout.js';
import {ORDER} from './weapons.js';
import {Soldier} from './soldier.js';
import {Streaks} from './streaks.js';
import {Arena,NAMES} from './arena.js';
import {emb} from './ranked.js';
import {Loot,Bag,IT,AMMO,GUNA,GUNS,VEST,PACK,CHEST,RAR,kitOf,itemT,itemLoad} from './brloot.js';
import {Zone,LEN} from './brzone.js';
import {BrBots,Vest} from './brbots.js';
import {Bare} from './bare.js';
import {Cars,carsLoad} from './brcars.js';
import {Drops} from './brdrops.js';
import {BrEvents} from './brevents.js';
import {Bunkers} from './brbunk.js';
import {ic} from './icons.js';
import {BrUI,QUICK} from './brui.js';
import {Team,SQ,sqOf} from './brteam.js';
import {wear,teamFit} from './career.js';
import {BrNet} from './brnet.js';
import {Jerry} from './jerry.js';
import {Towers} from './brtower.js';
import {Emotes} from './emotes.js';
import {Wait} from './brwait.js';
import {BrTags} from './brtags.js';
import {clamp,damp,lerp,smooth,rnd,pick,rng,esc} from './util.js';
const D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),UP=V(0,1,0);
export const SIZE=50,ALT=195,PV=33;
// zasoby trybu dociągane razem z wyspą
export const brLoad=()=>Promise.all([itemLoad(),airLoad(),carsLoad()]);
class Plane{
  constructor(R,seed){this.R=R;const r=rng(seed^0x51ab),B=R.w.map.b,a=r()*6.283,o=(r()-.5)*150,cx=(B.x0+B.x1)/2,cz=(B.z0+B.z1)/2,d=this.d=V(Math.cos(a),0,Math.sin(a)),n=V(-d.z,0,d.x),h=330;this.a=V(cx+n.x*o-d.x*h,ALT,cz+n.z*o-d.z*h);this.b=V(cx+n.x*o+d.x*h,ALT,cz+n.z*o+d.z*h);this.len=h*2;this.v=PV;this.y=ALT;this.T=this.len/this.v;this.yaw=Math.atan2(-d.z,d.x);this.open=2.6;
    const s=R.w.scene;this.g=new THREE.Group();this.in=new THREE.Mesh(A.br.ladownia,M.world);this.out=new THREE.Mesh(A.air.cargo.geo.body,M.world);this.out.position.set(-1,-1.4,0);for(const m of[this.in,this.out]){m.layers.set(2);this.g.add(m)}this.pr=[1,-1].map(z=>{const m=new THREE.Mesh(A.air.cargo.geo.prop,M.world);m.layers.set(2);m.position.set(2.72,.95,4.2*z);this.g.add(m);return m});this.g.rotation.y=this.yaw;s.add(this.g);
    // lampka nad rampą: czerwona, a gdy można skakać, zielona
    this.lamp=new THREE.Mesh(new THREE.BoxGeometry(.08,.16,.34),new THREE.MeshBasicMaterial());this.lamp.layers.set(0);this.lamp.position.set(-6.30,2.30,1.20);this.g.add(this.lamp);
    // towarzysze na ławkach; wstają i wybiegają, gdy przychodzi ich kolej
    this.men=[];for(let i=0;i<10;i++){const z=i%2?1:-1,x=-2.6+(i>>1)*1.55,q=new Soldier(s,'pistol',1);q.sit([.30,-.02,.15]);this.men.push({q,x,z:z*1.30,yaw:z>0?Math.PI/2:-Math.PI/2,t:-1})}this.jm=0}
  pos(t,o=V()){return o.copy(this.a).addScaledVector(this.d,this.v*clamp(t,0,this.T+30))}
  // punkt z układu samolotu na świat
  at(x,y,z,o=V()){return o.set(x,y,z).applyAxisAngle(UP,this.yaw).add(this.g.position)}
  update(dt,t,inside){this.pos(t,this.g.position);this.g.position.y+=Math.sin(t*1.1)*.12;const gone=t>this.T+14;this.g.visible=!gone;this.in.visible=inside;this.out.visible=!inside;this.pr.forEach((p,i)=>{p.visible=!inside;p.rotation.x=t*(i?-34:34)});this.lamp.visible=inside;this.lamp.material.color.setRGB(...(t>this.open?[.4,6,1]:[7,.5,.2]));
    for(const m of[...this.men]){const q=m.q;if(m.t>=0){m.t+=dt;const T=m.t;if(m.t<.45){m.y=lerp(.60,0,smooth(m.t/.45));m.z0=lerp(m.z,m.z*.28,smooth(m.t/.45))}else m.x-=dt*4.6;const drop=m.x<-9.4?(m.dr=(m.dr||0)+dt):0;this.at(m.x,(m.y||0)-(m.x<-6.4?Math.min(1.2,(-6.4-m.x)*.36):0)-drop*drop*7,m.z0??m.z,q.root.position);q.root.rotation.set(0,this.yaw+Math.PI,drop?-Math.min(1.2,drop*2):0);q.update(dt,{speed:T>.45&&!drop?4.6:0,dir:0,aim:0,air:drop>0});q.gun.visible=false;if(drop>1.6||!inside){q.remove(this.R.w);this.men.splice(this.men.indexOf(m),1)}}
      else{this.at(m.x,.60,m.z,q.root.position);q.root.rotation.y=this.yaw+m.yaw;q.root.visible=inside}}}
  jumped(){const m=this.men.filter(m=>m.t<0).sort((a,b)=>a.x-b.x)[0];if(m){m.t=0;m.q.stand();m.q.gun.visible=false}}
  end(){this.R.w.scene.remove(this.g);for(const m of this.men)m.q.remove(this.R.w);this.men=[]}
}
export class Royale{
  constructor(g,o={}){this.g=g;const w=this.w=g.w;this.br=1;this.cnt={ch:0,bu:0,mc:0,kv:0,km:0,st:0};const N_=g.net?.on?g.net:null,nc=N_?.cfg;this.nt=N_?new BrNet(this,N_):null;const sq=this.sq=nc?nc.sq:o.sq||sqOf(g.set),NP=this.np=SQ[sq].n;this.mode='br';this.ffa=true;this.md=this;this.size=0;this.goal=0;this.team=[0,0];this.held=[];this.sk=[];this.got=new Set();this.streak=this.best=0;this.feed=[];this.t=0;this.lt=0;this.ph=0;this.phase='plane';this.high=ALT;this.seed=nc?.seed??o.seed??(Math.random()*1e9|0);
    const prof=(name,team,x={})=>({name,team,kills:0,ass:0,deaths:0,pts:0,alive:1,dmg:0,...x});this.you=prof('Ty',0,{me:1});if(N_){this.you.ab=nc.P[N_.pid][1];this.you.name='Ty'}const N=N_?N_.profs(this):this.names(NP-1);this.bots=N.map((n,i)=>prof(n.name||n,N_?n.team:(i+1)/sq|0,{ab:N_?nc.P[n.pid][1]:(i+1)/sq|0,i:N_?n.pid:i,...(N_?{pid:n.pid,hu:n.hu,w:n.w,t:n.t}:{}),p:V(),hp:100,vest:null,gun:null,am:0,med:0,pl:0,nade:0,pack:0,seen:new Set(),st:'plane',ph:'plane',kind:'pistol'}));if(N_)for(const b of this.bots)N_.pf[b.pid]=b;g.rk?.seat(this);
    g.ai.arc=true;g.pl.team=0;this.st=new Streaks(this);this.bag=new Bag();this.guns=[null,null];this.sel=-1;this.vest=null;this.use=null;this.map=0;this.marks=[];
    this.loot=new Loot(g);this.loot.fill(this.seed);this.zone=new Zone(g,this.seed^0x77,(x,z)=>{const q=w.nav.id(x,z,0);return q>=0&&w.reach.has(q)&&w.nav.h[q]>-.3});this.plane=new Plane(this,this.seed);this.story=[];this.tm=new Team(this,sq);this.bunk=new Bunkers(this);this.ai=new BrBots(this);this.ai.plan(this.plane);this.cars=new Cars(this);this.drops=new Drops(this);this.loot.trap=c=>this.drops.spring(c,0);this.loot.lk=()=>g.ui.toast('Meteoryt jest jeszcze rozżarzony');this.ev=new BrEvents(this);this.jerry=new Jerry(this);this.tg=new BrTags(this);this.tall=new Towers(this);this.marks.push({draw:(x,ln)=>this.tall.draw(x,ln)});g.pl.nohop=1;this.marks.push({draw:(x,ln,big)=>this.bunk.draw(x,ln,big)});this.loot.nt=this.nt;
    // broń i granaty gracza czerpią prosto z plecaka
    const wp=g.wp;wp.pk=g.pl.pk={};w.demo=false;this.keep={belt0:wp.belt0};for(const k of ORDER){const a=GUNA[k],b=this.bag;wp.inv[k]={mag:0,get res(){return b.has(a)},set res(v){const d=v-b.has(a);if(d<0)b.take(a,-d);else b.add(a,d)}}}
    for(const[p,id]of[['frag','frag'],['flash','flash'],['smk','smk'],['kan','kanister']])Object.defineProperty(wp,p,{configurable:true,get:()=>this.bag.has(id),set:v=>{const d=v-this.bag.has(id);if(d<0)this.bag.take(id,-d)}});wp.chg=1;wp.belt=[];wp.nk='frag';wp.hands??=new Bare(wp);wp.hands.mode='idle';wp.hands.set(true);g.ui.slots([]);
    const pl=g.pl;pl.noreg=true;pl.armor=0;pl.mob=1.03;pl.safe=1e9;pl.shield=(d,k,src,head)=>this.soak(d,k,head);pl.fatal=(k,src)=>this.tm.fallMe(k,src);pl.dn=0;pl.alive=true;this.ui=new BrUI(this);$('match').hidden=true;$('mini').hidden=false;$('mini').width=$('mini').height=260;$('streaks').hidden=true;document.body.classList.add('arena');g.ui.obj([]);this.L=V(-4.9,0,.35);pl.yaw=this.plane.yaw+Math.PI/2;pl.pitch=-.06;this.plane.update(0,0,true);this.seat(0);w.cc?.update(pl.p,true);this.br=1;this.emo=new Emotes(this);
    g.ui.banner(sq>1?'Battle Royale: '+SQ[sq].t.toLowerCase():'Battle Royale',(sq>1?SQ[sq].d+'. ':'50 graczy, jedna wyspa. ')+'Skacz, gdy zapali się zielone światło');if(!window.__TEST||window.__WAIT){this.phase='wait';this.wt=new Wait(this)}}
  // koniec zbiórki: wszyscy siedzą już w samolocie, a czas meczu rusza od zera
  depart(){const g=this.g,pl=g.pl;this.emo.stop(1);this.wt=null;this.phase='plane';this.L.set(-4.9,0,.35);pl.yaw=this.plane.yaw+Math.PI/2;pl.pitch=-.06;pl.v.set(0,0,0);pl.slide=0;this.plane.update(0,0,true);this.seat(0);this.w.cc?.update(pl.p,true);g.rend.fr=0;g.audio.chime(1);const e=document.createElement('div');e.id='brfade';$('br').append(e);setTimeout(()=>e.remove(),900);g.ui.banner('Startujemy',(this.sq>1?SQ[this.sq].d+'. ':'')+'Skacz, gdy zapali się zielone światło')}
  names(n){const a=NAMES.slice().sort(()=>Math.random()-.5),o=a.slice(0,n);for(let i=0;o.length<n;i++)o.push(a[i%a.length]+' '+(2+(i/a.length|0)));return o}
  // --- interfejs, którego oczekuje reszta gry ---
  get radar(){return 0}get rounds(){return 1}get done(){return this.fin}get frozen(){return false}get sv(){return this.tm?.spec?.sv?1:0}
  rows(){return[this.you,...this.bots].sort((a,b)=>b.alive-a.alive||(a.place||0)-(b.place||0)||b.kills-a.kills)}
  spot(team,e){const r=this.ai.graph.rep[this.ai.graph.near(e?.p||this.g.pl.p)];return r?r.clone():V(...this.g.w.reinf[0])}
  nm(x){return x==='player'?this.you:x?.prof||null}
  alive(){let n=this.you.alive?1:0;for(const b of this.bots)if(b.alive)n++;return n}
  humans(){const p=this.g.pl,o=[{p:p.p,zoom:!!this.g.wp.scoped}];if(this.nt){for(const b of this.bots)if(b.hu&&b.alive&&b.e?.alive)o.push({p:b.e.p});for(const k in this.nt.cam){const c=this.nt.cam[k];if(this.w.time-c.t<4)o.push({p:c.p})}}return o}
  // kolega leży: bot biegnie do niego, strzelając po drodze, i zatrzymuje się na walkę dopiero, gdy wróg jest tuż obok
  rescue(e){const b=e.prof,F=b.gk==='rev'?b.rvd:!b.gd&&!e.dn&&this.tm.fallen(b);if(!F||!F.dn||!F.alive)return null;const d=e.see&&e.know?e.p.distanceTo(e.know):99;return d>9||D2(this.tm.p(F),e.p)<2.6&&d>4&&e.hp>30?F:null}
  chase(e,K){const b=e.prof;if(!b.gd&&this.rescue(e))return false;if(b.gd)return D2(K,b.v.p)<34;return!e.fist&&b.hp>34&&e.p.distanceTo(K)<48&&!this.ai.urgent(b)}
  calm(e){return e.prof.gd?false:!!this.rescue(e)||this.ai.calm(e)}
  hold(){return null}stand(){return 0}want(e){const b=e.prof;if(b.gd){const p=b.K.p||b.v.p;if(D2(e.p,p)<13)return null;const q=this.w.nav.cell(V(p.x+rnd(-7,7),p.y,p.z+rnd(-7,7)));return q>=0?{p:this.w.nav.pos(q).clone(),t:2}:null}return this.ai.want(e)}task(e){return e.prof.gd?false:this.ai.task(e)}
  dealt(src,v,d){const k=this.nm(src);if(k&&v!==src)k.dmg+=d}
  drawStreaks(){}grow(){}map_(){}use_(){}
  heard(p,r){if(this.nt?.guest)return;for(const b of this.bots){const e=b.e;if(e&&e.alive&&!e.see&&e.lost>3&&!e.fist&&e.p.distanceTo(p)<r&&Math.random()<.28){e.know=V(p.x+rnd(-4,4),p.y,p.z+rnd(-4,4));e.lost=1.2}}}
  // --- broń ---
  cfg(g){return g.c??=tune(g.k,kitOf(g.k,g.r),{})}
  magOf(g){return this.g.wp.inv[g.k].mag}
  arm(i){const wp=this.g.wp,g=this.guns[i];if(!g)return this.bare();if(this.sel===i&&!wp.hands.on)return;const was=wp.hands.on;this.sel=i;wp.belt=this.guns.filter(Boolean).map(x=>x.k);this.g.ui.slots(wp.belt);if(was){wp.st='idle';wp.cur&&(wp.models[wp.cur].visible=false);wp.cur=null;wp.equip(g.k,true);wp.hands.set(false)}else{wp.st='idle';wp.equip(g.k)}}
  bare(){const wp=this.g.wp;this.sel=-1;wp.belt=this.guns.filter(Boolean).map(x=>x.k);this.g.ui.slots(wp.belt);wp.hands.mode='idle';wp.hands.set(true);this.g.pl.mob=1.03}
  giveGun(i,slot){const wp=this.g.wp,k=i.k,g={k,r:i.r};this.guns[slot]=g;wp.cfg[k]=this.cfg(g);wp.outfit(k,{...kitOf(k,i.r),paint:i.r>3?this.gold(k):'none'});wp.inv[k].mag=Math.min(i.mag??wp.cfg[k].mag,wp.cfg[k].mag);A.gun(k)}
  gold(k){return'none'}
  // dlaczego nie da się podnieść; pusty napis = można
  why(i){if(i.id==='nota')return'';if(i.id==='gun'){const g=this.guns.find(x=>x?.k===i.k);return g&&g.r>=i.r?'masz już taką albo lepszą':''}if(i.id==='vest'){const v=this.vest;return v&&(v.l>i.l||v.l===i.l&&v.d>=(i.d??VEST[i.l].p))?'masz już lepszą':''}if(i.id==='pack')return i.l<=this.bag.l?'masz już większy':'';return this.bag.free<IT[i.id].w?'brak miejsca w plecaku':''}
  take(i){if(i.gone||this.use)return false;const y=this.why(i),g=this.g,L=this.loot;if(y){g.ui.toast(itemT(i)+': '+y);g.audio.uiTick(200);return false}const at=i.p.clone();if(this.nt?.guest){if(!this.nt.take(i))return false;if(g.wp.hands.on)g.wp.hands.reach=1;else g.wp.grab=1;return true}
    if(!['gun','vest','pack','nota'].includes(i.id)){const n=this.bag.add(i.id,i.n);if(!n)return false;if(n<i.n){i.n-=n;L.dirty=1;this.nt?.send('Bc',i.nid,i.n);g.ui.toast(`Zmieściło się ${n}, reszta została`)}else L.del(i);this.got_(i);return true}if(!L.del(i))return false;this.gain(i,at);return true}
  got_(i){const g=this.g;g.audio.mech(i.id==='gun'?'bolt':'mag');if(g.wp.hands.on)g.wp.hands.reach=1;else g.wp.grab=1}
  // przedmiot jest już nasz: trafia do rąk, na siebie albo do plecaka, a zastąpiony ląduje na ziemi
  gain(i,at){const g=this.g,L=this.loot;if(i.id==='nota'){this.bunk.note(i.h);this.got_(i);return}
    if(i.id==='gun'){let s=this.guns.findIndex(x=>x?.k===i.k);if(s<0)s=this.guns.indexOf(null);if(s<0)s=this.sel>=0?this.sel:0;const o=this.guns[s];if(o)L.add({id:'gun',k:o.k,r:o.r,n:1,mag:this.magOf(o)},at);this.giveGun(i,s);this.sel=-2;this.arm(s)}
    else if(i.id==='vest'){if(this.vest)L.add({id:'vest',l:this.vest.l,d:Math.round(this.vest.d),n:1},at);this.vest=new Vest(i.l,i.d);g.ui.toast(VEST[i.l].t+' założony')}
    else if(i.id==='pack'){if(this.bag.l)L.add({id:'pack',l:this.bag.l,n:1},at);this.bag.l=i.l;g.ui.toast(`${PACK[i.l].t}: ${PACK[i.l].v} miejsca`)}
    else{const n=this.bag.add(i.id,i.n);if(n<i.n)L.add({id:i.id,n:i.n-n},at)}this.got_(i)}
  // rzuca przedmiot przed siebie
  put(i){const pl=this.g.pl,f=V(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),h=this.w.ray(V(pl.p.x,pl.p.y+.9,pl.p.z),f,1.5,GRP.qSolid),d=h?Math.max(.1,h.t-.3):1.25,p=V(pl.p.x+f.x*d+rnd(-.2,.2),pl.p.y,pl.p.z+f.z*d+rnd(-.2,.2));p.y=this.loot.floor(p.x,pl.p.y+.6,p.z);const e=this.loot.add(i,p,{from:V(pl.p.x,pl.p.y+1.1,pl.p.z)});e.mine=this.w.time+4;return e}
  menu(s,b){if(!s||this.use)return;const B=this.bag;if(s[0]==='i'){const i=B.slots()[+s.slice(1)];if(!i)return;if(b==='use')return this.start(i.id);const n=b==='half'?Math.max(1,i.n>>1):i.n;B.take(i.id,n);this.put({id:i.id,n})}
    else if(s[0]==='g'){const k=+s[1],g=this.guns[k];if(!g)return;if(b==='hold')return this.arm(k);this.put({id:'gun',k:g.k,r:g.r,n:1,mag:this.magOf(g)});this.guns[k]=null;if(this.sel===k){const o=this.guns.findIndex(Boolean);this.sel=-2;o>=0?this.arm(o):this.bare()}else{this.g.wp.belt=this.guns.filter(Boolean).map(x=>x.k);this.g.ui.slots(this.g.wp.belt)}}
    else if(s==='v'&&this.vest){this.put({id:'vest',l:this.vest.l,d:Math.round(this.vest.d),n:1});this.vest=null}
    else if(s==='p'&&B.l){this.put({id:'pack',l:B.l,n:1});B.l=0;while(B.free<0){const q=B.slots().sort((a,b)=>b.n*IT[b.id].w-a.n*IT[a.id].w)[0],n=Math.min(q.n,Math.ceil(-B.free/IT[q.id].w));B.take(q.id,n);this.put({id:q.id,n})}}
    this.g.audio.mech('sw')}
  // --- leczenie i płyty: zajmują obie ręce, spowalniają i można je przerwać ---
  start(id){const T=IT[id],pl=this.g.pl,wp=this.g.wp;if(this.use||this.phase!=='ground'||!pl.alive||pl.veh||!this.bag.has(id))return;const no=T.fx?(this.fx>0?'Rdzeń jeszcze działa':''):T.pl?!this.vest?'Najpierw znajdź kamizelkę':this.vest.d>=this.vest.max?'Kamizelka jest cała':'':pl.hp>=T.cap?id==='bandaz'?'Bandaż leczy tylko do 75 zdrowia':'Masz pełne zdrowie':'';if(no){this.g.ui.toast(no);return}if(wp.st==='throw')return;this.ui.toggle(false);this.use={k:id,t:0,v:0,T:T.use};this.back=this.sel;const H=wp.hands;H.set(true);H.use=this.use;H.mode='use';this.g.audio.mech(T.pl?'in':'sw')}
  stop(ok){const u=this.use;if(!u)return;const pl=this.g.pl,T=IT[u.k],H=this.g.wp.hands;this.use=H.use=null;H.mode='idle';pl.mob=1.03;if(u.rev){u.rev.rv=null;this.nt?.hold(u.rev,this.you,0);if(ok&&u.rev.dn)this.tm.raise(u.rev,this.you)}else if(u.car)this.cars.poured(u,ok);else if(u.fn){if(ok)u.fn()}else if(ok&&this.bag.take(u.k)){if(T.hp){pl.hp=Math.min(T.cap,pl.hp+T.hp);if(T.reg)this.reg=T.reg}if(T.fx){this.fx=T.fx;this.g.audio.zap?.(pl.p);this.g.ui.banner('Rdzeń aktywny','Lekkość i szybkość przez 40 sekund')}if(T.pl)this.vest.d=Math.min(this.vest.max,this.vest.d+T.pl);this.g.audio.mech('in')}if(this.back>=0&&this.guns[this.back]){const b=this.back;this.sel=-2;this.arm(b)}}
  soak(d,k,head){const v=this.vest;if(this.g.pl.dn)return d;if(this.use&&k!=='zone')d*=1.15;if(!v||v.d<=0||k==='fall'||k==='zone'||k==='crush')return d;const a=v.d,r=v.soak(d,head);if(a>0&&v.d<=0){this.g.audio.mech('dry');this.g.ui.toast('Płyty kamizelki zniszczone')}return r}
  // --- samolot, swobodny lot i spadochron ---
  look(dt){const i=this.g.in,pl=this.g.pl;pl.yaw-=i.lx;pl.pitch=clamp(pl.pitch-i.ly,-1.53,1.53)}
  seat(dt){const pl=this.g.pl;this.plane.at(this.L.x,this.L.y+.02,this.L.z,pl.p);pl.v.copy(this.plane.d).multiplyScalar(PV);pl.gr=true;pl.h=1.78;pl.sync();const t=this.t;this.w.shake=Math.max(this.w.shake,.05+.03*Math.sin(t*3.1));pl.setCam(dt)}
  fly(dt){const g=this.g,pl=g.pl,i=g.in,w=this.w,H=g.wp.hands;if(this.phase==='ground'||this.phase==='wait'||!pl.alive)return false;this.look(dt);const f=V(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),r=V(-f.z,0,f.x);pl.mant=null;pl.slide=0;pl.sprint=false;pl.aiming=false;pl.hurtFx=damp(pl.hurtFx,0,3,dt);
    if(this.phase==='plane'){const c=Math.cos(this.plane.yaw),s=Math.sin(this.plane.yaw),wx=f.x*i.mz+r.x*i.mx,wz=f.z*i.mz+r.z*i.mx,lx=wx*c-wz*s,lz=wx*s+wz*c;this.L.x=clamp(this.L.x+lx*dt*2.4,-6.15,3.0);this.L.z=clamp(this.L.z+lz*dt*2.4,-.72,.72);pl.bobA=damp(pl.bobA,clamp(Math.hypot(lx,lz)),6,dt);pl.bob+=dt*6*pl.bobA;H.mode='idle';this.seat(dt);
      const can=this.t>this.plane.open;if(can&&!this.told){this.told=1;g.audio.chime(1);g.ui.banner('Można skakać',g.in.touch?'Dotknij przycisku skoku':'Spacja: skok przez rampę')}if(can&&(i.hit('jump')||this.t>this.plane.T-1.2)){this.phase='exit';this.et=0;this.e0=this.L.clone();g.audio.mech('sw')}}
    else if(this.phase==='exit'){ // kilka kroków po rampie i wybicie w tył
      this.et+=dt;const k=clamp(this.et/.85),P=this.plane;this.L.set(lerp(this.e0.x,-9.6,smooth(k)),-Math.max(0,(-6.4-lerp(this.e0.x,-9.6,smooth(k)))*.36)+Math.sin(Math.PI*clamp((k-.55)/.45))*.35,lerp(this.e0.z,0,smooth(k)));const y=P.yaw+Math.PI/2;let d=(y-pl.yaw)%6.2832;if(d>Math.PI)d-=6.2832;if(d<-Math.PI)d+=6.2832;pl.yaw+=d*Math.min(1,dt*5)*(1-k);pl.bobA=1;pl.bob+=dt*13;this.seat(dt);if(k>=1){this.phase='fall';this.ft=0;pl.v.copy(P.d).multiplyScalar(PV*.55);pl.v.y=1.5;pl.gr=false;pl.bobA=0;g.audio.whistle?.(pl.p);g.ui.banner('Swobodny lot','Patrz w dół i trzymaj przód, żeby spadać szybciej')}}
    else if(this.phase==='fall'){this.ft+=dt;const dive=clamp((-pl.pitch-.35)/.9)*clamp(i.mz+.15),vy=lerp(-25,-44,dive),hs=lerp(17,8,dive),wx=(f.x*Math.max(-.4,i.mz)+r.x*i.mx)*hs,wz=(f.z*Math.max(-.4,i.mz)+r.z*i.mx)*hs;pl.v.x=damp(pl.v.x,wx,1.3,dt);pl.v.z=damp(pl.v.z,wz,1.3,dt);pl.v.y=damp(pl.v.y,vy,.9,dt);H.mode='fall';H.lean=damp(H.lean||0,i.mx,4,dt);H.fovA=damp(H.fovA||0,8+dive*8,3,dt);w.shake=Math.max(w.shake,.05+.08*dive);this.drift(dt);this.wind=lerp(.55,1,dive);if(w.q.parts>400&&Math.random()<dt*50)w.fx?.speed(pl.eye,pl.fwd,pl.v,.6+dive*.4);
      if(this.high<34||i.hit('jump')&&this.ft>.7){this.phase='chute';pl.chute=1;g.ch.add(pl);g.audio.chute(1);pl.land.v-=.9;w.shake=.5;this.ct=0}}
    else if(this.phase==='chute'){this.ct+=dt;const dn=clamp((-pl.pitch-.3)/1)*clamp(i.mz),vy=lerp(lerp(-6.2,-10.5,dn),-4.6,clamp(-i.mz)),hs=10.5,wx=(f.x*Math.max(.15,i.mz)+r.x*i.mx*.8)*hs,wz=(f.z*Math.max(.15,i.mz)+r.z*i.mx*.8)*hs;pl.v.x=damp(pl.v.x,wx,1.5,dt);pl.v.z=damp(pl.v.z,wz,1.5,dt);pl.v.y=damp(pl.v.y,vy,3.4,dt);H.mode='chute';H.lean=damp(H.lean||0,i.mx,3,dt);H.fovA=damp(H.fovA||0,2,2,dt);pl.tilt.v+=(-i.mx*.35-pl.tilt.x*.2)*dt*6;this.wind=.3;this.drift(dt);if(this.landed)this.touchdown()}
    pl.gr=false;pl.setCam(dt);return true}
  // na ziemi też: skok w powietrzu nad przepaścią otwiera spadochron, a bez niego gra o nim przypomina
  para(i){const pl=this.g.pl;if(this.phase!=='ground'||pl.gr||pl.veh||pl.dn||pl.mant||!(pl.air>.22)){if(pl.gr)this.pt_=0;return}const h=pl.p.y-this.w.floorAt(pl.p.x,pl.p.y+.3,pl.p.z,120);if(h<7)return;if(!this.pt_){this.pt_=1;this.g.ui.toast(this.g.in.touch?'Dotknij skoku, żeby otworzyć spadochron':'Spacja: otwórz spadochron')}if(!i.hit('jump'))return;i.now.delete('jump');this.stop();this.cb=this.sel;this.bare();this.high=h;this.phase='chute';pl.chute=1;this.g.ch.add(pl);this.g.audio.chute(1);pl.land.v-=.9;this.w.shake=.35;this.ct=0}
  // ruch w powietrzu; blisko ziemi ze zwykłymi kolizjami gracza
  drift(dt){const pl=this.g.pl,w=this.w;pl.setH(1.78);const fl=w.floorAt(pl.p.x,pl.p.y+.4,pl.p.z,ALT+40);this.high=pl.p.y-fl;this.landed=0;if(this.high>42){pl.p.addScaledVector(pl.v,dt)}else{const mv={x:pl.v.x*dt,y:pl.v.y*dt,z:pl.v.z*dt};pl.kc.computeColliderMovement(pl.col,mv,undefined,GRP.qMove,c=>c.handle!==pl.col.handle);const m=pl.kc.computedMovement();pl.p.x+=m.x;pl.p.y+=m.y;pl.p.z+=m.z;if(pl.kc.computedGrounded()||m.y>mv.y*.25&&this.high<1)this.landed=1}const B=BD;pl.p.x=clamp(pl.p.x,B.x0+4,B.x1-4);pl.p.z=clamp(pl.p.z,B.z0+4,B.z1-4);pl.sync()}
  touchdown(){const g=this.g,pl=g.pl,H=g.wp.hands;this.phase='ground';pl.chute=0;pl.gr=true;pl.land.v-=1.5;pl.v.multiplyScalar(.5);pl.v.y=0;pl.safeP=null;pl.safe=this.w.time+1.2;H.mode='idle';H.fovA=0;H.reach=0;this.w.fx?.land(pl.p,.8);g.audio.step(pl.p,'ground',1.6);this.w.shake=.35;if(this.cb!==undefined){const b=this.cb;this.cb=undefined;if(b>=0&&this.guns[b]){this.sel=-2;this.arm(b)}return}if(this.again){this.tg.landed();return}this.log('supply','Lądowanie, '+this.zoneName(pl.p));g.ui.banner('Jesteś na ziemi',g.in.touch?'Znajdź broń i pancerz. Masz jeden ładunek na ścianę':`Znajdź broń i pancerz. ${g.in.keys.nm('KeyX')}: jeden ładunek na ścianę`)}
  // --- eliminacje ---
  elim(v,k,w,head,net){if(!v.alive||this.nt?.guest&&!net&&!v.me)return;const nt=this.nt;if(v.gd){if(!v.e&&!net)nt?.elim(v,k,w,head);v.alive=0;if(k&&k!==v)k.pts+=50;this.drops.dead(v,k);return}if(!v.me&&!v.e&&!net&&!v.hu&&this.tm.can(v)){this.tm.fall(v,k,w,head);return}if(!v.me&&!v.e&&!net)nt?.elim(v,k,w,head);if(v.dn&&v.dnBy&&(!k||k===v||k.team===v.dnBy.team))k=v.dnBy;v.alive=0;v.kb=k;v.deaths=(v.deaths||0)+1;if(k&&k!==v){k.kills++;k.pts+=100;if(k.me)this.g.ka?.ev('kill')}const how={zone:'burza'}[w];if(!v.me&&!v.e&&!v.hu&&!nt?.guest)this.loot.corpse(v.p,this.ai.drop(v));this.addFeed(k,v,head,how,this.whow(w));if(v.team===0&&!v.me)this.log('fall','Ginie '+v.name);this.tm.wipe(v.team);this.tg.fell(v);if(k?.me){this.praise();this.log(head?'head':'boom','Wyeliminowany '+v.name)}this.check()}
  praise(){const n=this.alive();if(n===10||n===5||n===3)this.g.ui.toast(`Zostało ${n} graczy`)}
  killed(e,o){const v=e.prof,nt=this.nt;if(!v||!v.alive)return;if(nt&&!e.net){if(v.dn&&v.dnBy&&!o.prof&&(!o.by||o.by.prof===v||this.nm(o.by)?.team===v.dnBy.team))o.prof=v.dnBy;nt.N.killed(e,o)}const mine=!nt||nt.host&&!v.hu;if(v.gd){v.alive=0;v.e=null;if(mine)this.loot.corpse(e.p.clone(),this.ai.drop(v));this.drops.dead(v,this.nm(o.by));return}if(v.car){v.car.res=v.car.bot=null;v.car.path=null;v.car=null}let k=o.prof||this.nm(o.by);const head=o.part==='head';if(v.dn&&v.dnBy&&(!k||k===v||k.team===v.dnBy.team))k=v.dnBy;if(mine)this.loot.corpse(e.p.clone(),this.ai.drop(v));v.e=null;v.p.copy(e.p);const w=this.wof(e,o,k);if(k?.me){const r=this.g.tricks.score(e,{...o,by:'player'},this.bots.every(b=>b.alive||b===v)&&!this.you.kills);this.you.pts+=r?.pts||100;}this.elim(v,k===v?null:k,w,head,1)}
  wof(e,o,k){return o.st==='zone'?'zone':typeof o.vk==='string'?o.vk:o.boom?'boom':o.melee||o.by?.fist?'fist':k?.me?this.g.wp.cur||'fist':o.by?.kind||k?.gun?.k||'fall'}
  whow(w){return w==='zone'?'bolt':w}
  died(kind){const g=this.g,pl=g.pl;if(!this.you.alive)return;g.ka?.died();if(this.kby)this.kby=this.kby.me?null:this.kby;this.nt?.N.died(kind);const k=this.kby||this.nm(pl.killer);this.stop();this.ui.toggle(false);this.map=0;const L=[];for(const s of this.guns)if(s)L.push({id:'gun',k:s.k,r:s.r,n:1,mag:this.magOf(s)});for(const s of this.bag.slots())L.push({id:s.id,n:s.n});if(this.vest)L.push({id:'vest',l:this.vest.l,d:Math.round(this.vest.d),n:1});if(this.bag.l)L.push({id:'pack',l:this.bag.l,n:1});this.loot.corpse(pl.p.clone(),L);this.lastK=k;this.why_=kind;this.elim(this.you,k&&!k.me?k:null,this.kw||(kind==='zone'?'zone':kind==='boom'?'boom':pl.killer?.fist?'fist':pl.killer?.kind||'fall'));pl.kvk=null;pl.dn=0;document.body.classList.remove('brdn');g.wp.root.visible=false;if(this.fin)return;const T_=this.tm.me.some(b=>b.alive);if(T_||this.nt){this.zone.haze(0,-1);g.ui.banner(T_?'Nie żyjesz':`${this.you.place}. miejsce`,T_?'Drużyna może Cię odkupić przy maszcie radiowym':'Oglądasz dalszy ciąg meczu')}else this.finish(false)}
  // wspólny mecz kończy gospodarz: gdy zostaje jedna drużyna albo nie ma już żadnego człowieka
  close(win){if(this.fin)return;if(this.tm.spec?.sv)this.tm.spec.unspec();this.finish(win)}
  quit(v){if(!v?.alive||!this.nt?.host)return;const e=v.e;this.nt.elim(v,null,'fall');this.elim(v,null,'fall',false,1);if(e){this.nt.N.bye(e);v.e=null}}
  net(k,e,h,host){this.nt?.on_(k,e,h,host)}
  check(){if(this.fin)return;if(this.nt){if(this.nt.guest||this.nt.done)return;const T=this.tm.T,l=T.filter(l=>l?.some(b=>b.alive)),h=[this.you,...this.bots.filter(b=>b.hu)].some(b=>b.alive);if(l.length>1&&h)return;const w=l.length===1?l[0]:null;this.nt.over(w?w[0].ab:-1);this.w.later(.4,()=>this.close(!!w&&w[0].team===0));return}if(!this.tm.me.some(b=>b.alive))this.finish(false);else if(this.tm.left()===1)this.finish(true)}
  finish(win){if(this.fin)return;const sq=this.sq>1;if(win)for(const b of this.tm.me)b.place=1;this.you.place||=this.tm.left();this.log(win?'star':'fall',win?'Zwycięstwo':this.lastK&&!this.lastK.me?'Koniec: wyeliminował Cię '+this.lastK.name:'Koniec gry');this.fin=1;const g=this.g;g.res=win?'win':'lose';if(win)for(const b of this.tm.me)if(b.e?.alive&&!b.hu)b.emo={k:'taniec',t:0,T:0};g.over=win?4.5:3.6;g.slow=this.nt?1:win?.45:.5;g.ui.banner(win?'Zwycięstwo!':`${this.you.place}. miejsce`,win?`${sq?`Wasza drużyna zostaje ostatnia z ${this.tm.T.length}`:`Ostatni z ${this.np}`}. Zabójstwa: ${this.you.kills}`:this.lastK&&!this.lastK.me?`Wyeliminował Cię ${this.lastK.name}`:this.why_==='zone'?'Zabrała Cię burza':'Koniec gry');g.audio.chime(win?1:0)}
  result(){const p=this.you.place||1;return{win:p===1,title:p===1?'Zwycięstwo':`${p}. miejsce z ${this.tm.T.length}`}}
  mvp(){return this.rows().sort((a,b)=>b.kills*3+(b.place===1?6:0)-a.kills*3-(a.place===1?6:0))[0]}
  board(){if(this.sq>1)return this.tboard();const r=this.rows();for(const x of r)if(x.alive)x.place=1;return`<table><thead><tr><th>Miejsce</th><th>Gracz</th><th>Poz.</th><th>Zab.</th><th>Obr.</th></tr></thead><tbody>${this.cut(r).map(x=>`<tr class="${x.me?'me':''}"><td>${x.alive&&!x.me&&!this.fin?'gra':x.place||1}</td><td>${x.rt?emb(x.rt):''}${esc(x.name)}</td><td class="lv"><b>${lvOf(this.g,x)}</b></td><td>${x.kills}</td><td>${Math.round(x.dmg)}</td></tr>`).join('')}</tbody></table>`}
  tboard(){const T=this.tm.T.map((l,i)=>({l,i,k:l.reduce((a,b)=>a+b.kills,0),p:l.some(b=>b.alive)?this.fin?l[0].place||1:0:l[0].place||1})).sort((a,b)=>a.p-b.p||b.k-a.k),n=9,o=T.slice(0,n);if(!o.some(t=>!t.i))o[n-1]=T.find(t=>!t.i);return`<table class="tb"><thead><tr><th>Miejsce</th><th>Drużyna</th><th>Zab.</th></tr></thead><tbody>${o.map(t=>`<tr class="${t.i?'':'me'}"><td>${t.p||'gra'}</td><td>${t.l.map(b=>`<span class="${b.alive?'':'x'}">${esc(b.name)}${b.kills?` ${b.kills}`:''}</span>`).join(', ')}</td><td>${t.k}</td></tr>`).join('')}</tbody></table>`}
  cut(l,n=14){const o=l.slice(0,n);if(!o.includes(this.you))o[n-1]=this.you;return o}
  stats(){return[['Miejsce',`${this.you.place||1} z ${this.tm.T.length}`],['Zabójstwa',this.you.kills],...(this.sq>1?[['Powaleni',this.you.kn||0],['Uratowani',this.you.res||0]]:[]),['Zadane obrażenia',Math.round(this.you.dmg)],['Czas przeżycia',`${Math.floor(this.lt/60)}:${String(Math.floor(this.lt%60)).padStart(2,'0')}`]]}
  // --- łupy w zasięgu ręki ---
  around(){return this.loot.near(this.g.pl.p,2.1).slice(0,12)}
  aimed(){const pl=this.g.pl,L=this.around();if(!L.length)return[null,L];let b=null,bs=-1e9;for(const i of L){const d=V(i.p.x,i.p.y+.05,i.p.z).sub(pl.eye),l=d.length(),c=d.multiplyScalar(1/l).dot(pl.fwd),s=c*3-l*.35-(this.why(i)?1.2:0)-(i.mine>this.w.time?1.5:0);if(s>bs){bs=s;b=i}}return[b,L]}
  // --- pętla ---
  pre(dt){const g=this.g,i=g.in,pl=g.pl,H=g.wp.hands,wpc=g.wp;this.busyF=false;if(pl.alive&&!this.fin){this.para(i);this.emo.pre(i)}if(this.phase==='wait'){this.wt.pre(i);for(const a of['w1','w2','w3','w4','w5','grenade','charge','shop','streak','quick','next','reload','mark','bigmap','mid'])i.now.delete(a);i.wheel=0;i.board=false;return}if(!pl.alive||this.fin){if(!pl.alive&&i.hit('bash')){i.now.delete('bash');this.leave=1}if(this.fin)for(const a of['w1','w2','w3','fire'])i.now.delete(a);if(i.hit('mark')||i.hit('bigmap'))this.map=this.map?0:1;i.now.delete('streak');return}if(i.hit('mid')){i.now.delete('quick');i.now.add('streak')}if(i.hit('streak')&&!this.ui.on&&!this.map)this.tm.aim();if(pl.dn){for(const a of['w1','w2','w3','w4','w5','w6','w7','w8','fire','bash','grenade','reload','jump','quick','next','shop','charge','crouch','streak'])i.now.delete(a);i.wheel=0;i.fire=false;i.jumpHeld=false;i.crouch=true;i.board=false;pl.noSprint=true;if(i.hit('mark')||i.hit('bigmap'))this.map=this.map?0:1;if(this.map)this.ui.mapin(i);this.busyF=true;return}
    if(i.hit('mark')||i.hit('bigmap')){this.map=this.map?0:1;if(this.map)this.ui.toggle(false)}if(this.map)this.ui.mapin(i);if((i.hit('shop')||i.board&&!this.wb)&&this.phase==='ground'&&!pl.veh){this.ui.toggle();if(this.ui.on)this.map=0}this.wb=i.board;i.board=false;
    if(this.ui.on){this.ui.input(i);for(const a of['reload','grenade','w1','w2','quick','next','fire'])i.now.delete(a)}
    i.now.delete('streak');if(i.hit('charge')){i.now.delete('charge');if(!pl.veh&&!this.ui.on)if(this.use?.car)this.stop();else if(this.cars.can())this.cars.fill();else if(wpc.chg>0&&!this.use&&this.phase==='ground'){if(H.on){const h=wpc.wall();if(h){H.reach=1;wpc.stick(h)}}else wpc.placeCharge()}}if(i.hit('w1')){i.now.delete('w1');this.guns[0]&&!this.use&&this.arm(0)}if(i.hit('w2')){i.now.delete('w2');this.guns[1]&&!this.use&&this.arm(1)}for(const[,id,a]of QUICK)if(i.hit(a)){i.now.delete(a);if(this.use?.k===id)this.stop();else this.start(id)}
    if((i.wheel||i.hit('quick')||i.hit('next'))&&!this.use){i.wheel=0;i.now.delete('quick');i.now.delete('next');const S=[0,1].filter(k=>this.guns[k]);if(S.length)this.arm(this.sel<0?S[0]:S[(S.indexOf(this.sel)+1)%S.length])}
    if(this.use){pl.mob=.55;pl.noSprint=true;i.jumpHeld=false;i.now.delete('jump');i.now.delete('grenade');if(i.hit('fire')||i.hit('bash')){i.now.delete('bash');this.stop()}}}
  // F: najpierw skrzynia, potem przedmiot, na końcu drzwi i reszta
  grab(){const g=this.g,i=g.in;if(g.pl.veh)return false;if(this.phase!=='ground'||!g.pl.alive||g.pl.dn)return true;const F=this.tm.near();if(F&&i.hit('bash')&&!this.ui.on){this.help(F);return this.busyF=true}if(!i.hit('bash')||this.ui.on)return false;if(this.tg.act()||this.bunk.act()||this.tall.act())return this.busyF=true;const[b]=this.aimed(),c=this.loot.chestNear(g.pl.p);if(c&&(!b||this.facing(c.p))){this.loot.pby=this.nt?this.nt.N.pid:-1;this.loot.open(c);this.loot.pby=-1;if(c.open){this.cnt.ch++;if(c.k==='g')this.cnt.mc++}if(g.wp.hands.on)g.wp.hands.reach=1;this.busyF=true;return true}if(b&&this.facing(b.p,.72)){this.take(b);this.busyF=true;return true}return false}
  // ktoś mnie podnosi: ten sam pierścień postępu, który widać przy opatrywaniu
  lift(){const c=this.tg.bar();if(c)return c;const y=this.you,r=y.rv,T=this.w.time;if(!this.g.pl.dn||!r||!this.g.pl.alive)return null;let v=-1;if(r.gk==='rev'&&!r.tg&&r.bT>0)v=1-r.bt/r.bT;else if(y.hx>T)v=(T-(y.hT||T))/5;return v<0?null:{k:'lift',n:r.name+' Cię podnosi',v:clamp(v),pas:1}}
  facing(p,k=.35){const pl=this.g.pl,d=V(p.x,p.y+.2,p.z).sub(pl.eye);return d.normalize().dot(pl.fwd)>k}
  // ratowanie rannego kolegi
  help(v){const H=this.g.wp.hands;if(this.use)return;this.ui.toggle(false);this.use={k:'apt_d',n:'Ratujesz: '+v.name,rev:v,t:0,v:0,T:5};v.rv=this.you;this.nt?.hold(v,this.you,1);this.back=this.sel;H.set(true);H.use=this.use;H.mode='use';this.g.audio.mech('sw')}
  hint(){const F=this.phase==='ground'&&!this.use&&this.g.pl.alive&&!this.g.pl.dn&&this.tm.near();if(F)return{t:`${this.g.in.touch?'':`<kbd>${this.g.in.keys.nm('KeyF')}</kbd>`}Ratuj: ${esc(F.name)}`};if(this.g.pl.dn){if(this.lift())return{t:''};const r=this.you.rv;return{t:this.you.held&&r?`${esc(r.name)} Cię podnosi`:r?`${esc(r.name)} biegnie na pomoc`:'Doczołgaj się do drużyny'}}return this.use||this.phase!=='ground'?{t:''}:this.tg.hint()||this.bunk.hint()||this.tall.hint()||this.cars.hint()}
  // strój: drużyna gracza w jego kolorach, każda obca w swoich
  dress(s,b){if(b.gd)return;const h=b.fit||this.tm.T[b.team]?.find(x=>x.fit)?.fit;wear(s,h||(b.team||this.nt?teamFit(this.sq>1?b.ab:b.i||0,this.seed%10):this.g.car.v.on),b.me||b===this.you?1:0)}
  // kronika meczu, pokazywana na ekranie końcowym
  log(i,t){if(this.story.length<60&&!this.fin)this.story.push({t:this.t,i,x:t})}
  tale(){const L=this.story,n=11,K=L.length>n?L.filter((s,i)=>i<2||i>=L.length-(n-2)):L;return`<ol class="brst">${K.map(s=>`<li>${ic(s.i)}<b>${Math.floor(s.t/60)}:${String(Math.floor(s.t%60)).padStart(2,'0')}</b><span>${esc(s.x)}</span></li>`).join('')}</ol>`}
  zoneName(p){let b=null,bd=1e9;for(const q of this.w.places){const d=Math.hypot(Math.max(q.r[0]-p.x,0,p.x-q.r[2]),Math.max(q.r[1]-p.z,0,p.z-q.r[3]));if(d<bd){bd=d;b=q}}return b?(bd<4?b.n:'okolice: '+b.n):'wyspa'}hud(){}map(){}impact(){}
  // nazwa broni w liście eliminacji
  w3(by){return by==='player'?this.g.pl.veh?.k||this.g.wp.cur:by?.veh?.k||by?.kind||'boom'}
  use(){}
  update(dt){const g=this.g,pl=g.pl,w=this.w;if(this.phase==='wait'){this.nt?.update(dt);this.emo.update(dt);this.wt.update(dt);this.ui.frame(dt);return}this.emo.update(dt);this.t+=dt;const inside=this.phase==='plane'||this.phase==='exit';if(this.you.alive){this.lt+=dt;if(pl.veh)this.cnt.km+=Math.abs(pl.veh.vf||0)*dt;if(this.phase==='ground'&&this.zone.out(pl.p))this.cnt.st+=dt}
    if(this.plane){for(const b of this.bots)if(b.st==='plane'&&this.t>=b.jt&&!b.sat){b.sat=1;if(inside)this.plane.jumped()}this.plane.update(dt,this.t,inside);if(this.t>this.plane.T+16){this.plane.end();this.plane.gone=1}}
    const GS=this.nt?.guest;this.nt?.update(dt);this.ai.update(dt);this.tm.update(dt);if(!pl.alive&&!this.fin&&!this.you.alive)this.tm.watch(dt);else if(this.fin&&this.tm.spec?.sv)this.tm.spec.unspec();if(!GS)this.cars.drivers(dt);this.drops.update(dt);this.ev.update(dt);this.bunk.update(dt);this.jerry.update(dt);this.tall.update(dt);this.tg.update(dt);this.cars.update(dt);if(!this.zone.on&&this.t>this.plane.T+22)this.zone.start();const ev=this.zone.update(dt);if(ev==='stage')this.log('bolt',`Burza, etap ${this.zone.i}. Zostało ${this.alive()} graczy${this.sq>1?`, ${this.tm.left()} drużyn`:''}`);if(ev==='warn')g.ui.banner('Burza zaraz ruszy','Sprawdź mapę i wejdź do białego kręgu');else if(ev==='move'){g.ui.banner('Burza się zamyka');g.audio.siren?.()}else if(ev==='stage'&&this.zone.i<6)g.ui.banner('Nowy bezpieczny krąg','Zaznaczony na mapie białą linią');
    const e=g.rend.cam.position,dp=this.zone.depth(e);this.zone.haze(dt,this.zone.on&&this.phase==='ground'?dp:-1);
    if(pl.alive&&this.phase==='ground'&&this.zone.out(pl.p)){this.zd=(this.zd||0)+dt;if(this.zd>.5){pl.killer=null;pl.hurt(this.zone.dmg*this.zd,null,'zone');this.zd=0}if(Math.random()<dt*1.4)w.fx?.light(V(e.x+rnd(-14,14),e.y+rnd(4,10),e.z+rnd(-14,14)),rnd(30,80),.14,26,0x9c8cff);if(Math.random()<dt*12)w.fx?.add(V(e.x+rnd(-5,5),e.y+rnd(-1,2),e.z+rnd(-5,5)),V(rnd(-3,3),rnd(-1,1),rnd(-3,3)),{ty:4,life:rnd(.2,.5),s0:rnd(.02,.05),c:[3,2.6,7],drag:1,sp:0})}
    if(this.fx>0){this.fx-=dt;const on=this.fx>0;pl.gk=on?.46:1;pl.mob=this.use?.55:on?1.34:1.03;if(Math.random()<dt*16){const a=rnd(6.28),r=rnd(.8,1.5);w.fx?.add(V(pl.p.x+Math.cos(a)*r,pl.p.y+rnd(.02,.2),pl.p.z+Math.sin(a)*r),V(0,rnd(.4,1.0),0),{ty:4,life:rnd(.3,.6),s0:rnd(.02,.05),c:[.8,3.4,5],drag:0,sp:0})}if(!on)g.ui.toast('Rdzeń zgasł')}
    if(this.reg>0){this.reg-=dt;if(pl.alive)pl.hp=Math.min(100,pl.hp+1.1*dt)}
    if(this.use){const u=this.use;u.t+=dt;u.v=clamp(u.t/u.T);if(!pl.alive||pl.dn||pl.veh||u.rev&&(!u.rev.alive||!u.rev.dn||this.tm.p(u.rev).distanceTo(pl.p)>2.6)||u.car&&!this.cars.pour(u,dt)||u.fn&&u.at.distanceTo(pl.p)>1.6)this.stop();else if(u.v>=1)this.stop(true)}
    this.st.update(dt);this.loot.update(dt,e);
    // naboje do noszonej broni wpadają do plecaka same
    if(this.phase==='ground'&&pl.alive&&(this.pt=(this.pt||0)-dt)<=0){this.pt=.2;const want=new Set(this.guns.filter(Boolean).map(x=>GUNA[x.k]));for(const i of this.loot.near(pl.p,1.05))if(want.has(i.id)&&!(i.mine>w.time)&&this.bag.free>=IT[i.id].w*Math.min(i.n,5)){const n=i.n,t=itemT(i);if(this.take(i)){g.ui.toast(`+${n} ${t.toLowerCase()}`);break}}const c=this.loot.chestNear(pl.p),[b,L]=this.aimed(),L2=L.slice(0,5);if(c&&!L2.includes(c))L2.unshift(c);this.ui.list(this.phase==='ground'&&!pl.veh?L2.slice(0,5):[],c||b)}
    // szum powietrza podczas lotu i wycie burzy
    const wk=inside?.35:this.phase==='fall'||this.phase==='chute'?this.wind||.5:clamp((dp+18)/22)*.5*(this.zone.on?1:0);if(Math.abs(wk-(this.wk||0))>.02||wk&&!this.wk){this.wk=wk;g.audio.weather?.(wk,'wind')}
    this.ui.frame(dt)}
  end(){const g=this.g,wp=g.wp,pl=g.pl;this.loot.nt=null;pl.gk=1;pl.nohop=0;
    // błąd w sprzątaniu jednej części nie może zostawić reszty, a zwłaszcza paneli na ekranie
    for(const f of[()=>this.tm.end(),()=>this.ui.end(),()=>this.stop(),()=>this.st.end(),()=>this.ai.end(),()=>this.ev.end(),()=>this.bunk.end(),()=>this.jerry.end(),()=>this.tg.end(),()=>this.emo.end(),()=>this.wt?.end(),()=>this.tall.end(),()=>this.drops.end(),()=>this.cars.end(),()=>this.plane.gone||this.plane.end(),()=>this.zone.end(),()=>this.loot.clear()])try{f()}catch(e){console.error('koniec',e)}
    pl.fatal=null;pl.dn=0;for(const p of['frag','flash','smk','kan']){delete wp[p];wp[p]=0}for(const k of ORDER)wp.inv[k]={mag:0,res:0};wp.hands.use=null;wp.hands.mode='idle';wp.hands.set(false);wp.belt0=this.keep.belt0;wp.belt=wp.belt0;wp.pk=perkBack(g);pl.noreg=false;pl.shield=null;pl.chute=0;pl.mob=1;pl.safe=0;g.ai.arc=false;g.audio.weather?.(0,'wind');document.body.classList.remove('arena');for(const i of['match','mini','streaks','resp','board'])$(i).hidden=true;$('feed').innerHTML='';$('pops').innerHTML=''}
}
const perkBack=g=>g.pl.pk||{};
Royale.prototype.addFeed=Arena.prototype.addFeed;
