// Zarażenie: drugi tryb Zombie. Dwunastu ocalałych, po chwili dwoje z nich zmienia się w zombie. Kto zginie, wstaje po stronie zarażonych.
// Ocaleni wygrywają, jeśli ktokolwiek dotrwa do końca czasu, a zarażeni, gdy nie zostanie nikt. Broń, zastrzyki i skrzynki działają jak w falach.
import * as THREE from 'three';
import {Apo} from './apo.js';
import {ZK} from './zombie.js';
import {WEAPONS,GRP} from './config.js';
import {clearLine} from './gi.js';
import {PAY} from './vault.js';
import {clamp,rnd,pick,esc} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_d=V(),$=i=>document.getElementById(i),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),mm=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
export const INFN=12,TWAIT=12,TROUND=210,MONEY=2000;
// regały z zaopatrzeniem: miejsce przy ścianie i strona, w którą patrzą (0 = +z, 1 = +x, 2 = -z, 3 = -x)
export const SHOPS={zmiasto:[[41.5,0,37.88,2],[50.12,0,18,1],[59,0,35.97,2],[32.5,0,16.06,0]],zbaza:[[49.5,0,28.12,0],[27.5,0,41.88,2],[61.5,0,41.96,2],[33.96,0,17,3]],zszpital:[[25.88,3.5,26.5,3],[53.88,0,17.5,3],[37.5,0,8.12,0],[35.5,0,51.88,2]],zoboz:[[44,0,27.88,2],[28,0,26.12,0],[55.88,0,48,3],[45.5,0,8.04,0]],zreaktor:[[57.88,0,30.5,3],[43.5,0,19.88,2],[37.5,0,48.52,0],[26.12,0,33,1]]};
const GUN=['rifle','smg','shotgun','rifle','dmr','smg','lmg','rifle','shotgun','smg','rifle'];
export class Infect extends Apo{
  constructor(g,o={}){super(g,{...o,sq:INFN,inf:1});const w=this.w,S=this.S,y=this.you,wp=g.wp;this.inf=1;this.nme=new Map();this.tl_=TROUND;this.t0=TWAIT;this.on=0;this.side='';this.lcd=0;this.wave=2;this.st_='run';this.lt0=0;for(const b of this.all)Object.assign(b,{inf:0,zar:0,zt:0,z:null,tz:0,pts:MONEY,tot:0,ti:b.ti});this.bots.forEach((b,i)=>{if(!b.hu)b.kind=GUN[i%GUN.length]});
    this.quest?.end();this.quest=null;this.exit.ok=false;for(const q of S.L)if(q.k==='radio'||q.k==='quest')q.off=1;
    for(const[x,y,z,s]of SHOPS[w.map.id]||[]){const r=s*Math.PI/2;S.supply({x:x+Math.sin(r)*.28,y,z:z+Math.cos(r)*.28,r})}
    // cała mapa jest otwarta, prąd działa, a okna nie są zabite deskami
    const au=w.audio,nt=this.nt,ui=this.g.ui;w.audio=null;ui.toast=()=>{};if(nt)nt.mute=1;for(const d of S.doors)S.openDoor(d,1);for(const q of S.L.filter(q=>q.k==='gen'))S.genOn(q);if(nt)nt.mute=0;w.audio=au;delete ui.toast;for(const b of S.bars.L)S.bars.set(b,0);
    const k=wp.cls_.p;this.give(WEAPONS[k]&&!['launcher','bazooka','coil'].includes(k)?k:'rifle',1);y.pts=MONEY;y.tot=0;this.ui.tm.hidden=true;$('zwv').children[0].textContent='Ocaleni';document.body.classList.add('zinf_');this.camps();if(this.nt)g.pl.safe=0;g.ui.banner('Zarażenie','Zaraz dwie osoby zmienią się w zombie. Kup zapasy i się schowaj')}
  // --- kto jest po której stronie ---
  p(b){return b.me?this.g.pl.p:b.e?.p||b.z?.p||b.lp||this.g.pl.p}
  surv(){return this.all.filter(b=>!b.inf&&b.alive)}
  men(){const o=[],pl=this.g.pl;if(pl.alive&&!this.you.inf)o.push(pl);for(const b of this.bots)if(b.e?.alive&&!b.inf)o.push(b.e.T);return o}
  up(){return this.surv().length}
  get wvn(){return this.surv().length}
  wvs(){const z=this.all.filter(b=>b.inf).length;return this.on?`Zarażeni ${z}. Koniec za ${mm(this.tl_)}`:`Zarażenie za ${Math.max(0,Math.ceil(this.t0))} s`}
  // --- kryjówki botów: miejsca z rzeczami do kupienia, daleko od siebie ---
  camps(){const n=this.w.nav,L=[...this.S.L.map(o=>o.p),...this.sps.map(p=>n.pos(p.q))].map(p=>n.cell(V(p.x,p.y-1,p.z))>=0?n.pos(n.cell(V(p.x,p.y-1,p.z))).clone():null).filter(Boolean).sort(()=>Math.random()-.5),o=[];for(const p of L){if(o.length>5)break;if(o.every(q=>D2(p,q)>13))o.push(p)}this.cmp=o;this.bots.forEach((b,i)=>{b.fol=i<2;b.camp=o[(i>>1)%Math.max(1,o.length)]||n.pos(this.sps[0].q).clone();b.ct=rnd(35,70)})}
  lead(e){const b=e?.prof,pl=this.g.pl;if(b?.fol&&pl.alive&&!this.you.inf)return pl.p;if(b?.camp)return b.camp;return pl.p}
  hold(e){const L=this.lead(e);return L?{p:L,r:e.prof?.fol?6:5}:null}
  // ugryzienie zabiera człowiekowi mniej niż botowi, żeby był czas uciec
  soak(d,k){if(this.you.inf)return d*(k==='fall'?0:.6);if(k==='zom')d*=.42;if(!this.tip&&!this.perks.includes('reg')){this.tip=1;this.g.ui.toast('Zdrowie samo nie wraca. Pomoże napój z automatu albo apteczka')}return super.soak(d,k)}
  task(){return false}
  mates(dt){const w=this.w;for(const b of this.bots){if(b.hu)continue;if(b.inf){if(!b.z&&b.zt>0&&(b.zt-=dt)<=0)this.rise(b);continue}
      if(!b.e&&b.alive&&(b.t-=dt)<=0){const s=this.first(b.ti||1),q=w.nav.cell(V(s.x+rnd(-1,1),s.y,s.z+rnd(-1,1)));if(q>=0)this.mate(b,w.nav.pos(q).clone())}const e=b.e;if(!e?.alive)continue;b.lp=(b.lp||V()).copy(e.p);if(e.hp<e.max*.6&&w.time-(e.hT||0)>5&&w.time>(b.med||0)){b.med=w.time+28;e.hp=Math.min(e.max,e.hp+e.max*.5)}if((b.ct-=dt)<=0){b.ct=rnd(40,75);if(this.cmp.length)b.camp=pick(this.cmp);if(Math.random()<.25)b.fol=!b.fol}}}
  // --- przebieg ---
  waves(dt){if(!this.on){this.t0-=dt;if(this.t0<=0)this.begin_();return}this.tl_-=dt;const n=this.surv().length;if(!n)return this.over_('z');if(this.tl_<=0)return this.over_('s');this.H.rage=1+.22*clamp(1-this.tl_/TROUND)+(n<4?.08:0)}
  begin_(){const L=this.all.filter(b=>b.alive&&!b.inf).sort(()=>Math.random()-.5),k=this.all.length>7?2:1,o=[];for(const b of L){if(o.length>=k)break;if(b.me&&this.g.linf&&L.length>k+1&&Math.random()<.75)continue;o.push(b)}this.start_(TROUND);this.g.linf=o.includes(this.you)?1:0;this.nt?.info?.(this.tl_);for(const b of o)this.infect(b,1)}
  start_(t){this.on=1;this.tl_=t;this.g.audio.zom?.(null,'wave');if(!this.you.inf)this.ui.big('Zarażenie się zaczęło','czacha')}
  // każdy napój od razu stawia na nogi, a Regeneracja działa aż do zarażenia
  addPerk(k){super.addPerk(k);const pl=this.g.pl;if(!this.you.inf&&pl.alive)pl.hp=this.maxHp}
  power(){const n=this.surv().length/Math.max(1,this.all.length);return .75+.6*n}
  // wyrównanie: liczba ocalałych ma spadać powoli przez całą rundę, więc za silna strona słabnie, a za słaba się wzmacnia
  adj(){const u=clamp(1-this.tl_/TROUND),want=(this.you.inf?1.2:1.9)+(this.all.length-(this.you.inf?2.2:2.9))*Math.pow(1-u,.9);return clamp(1+(this.surv().length-want)*.17,.45,2)}
  // gospodarz ogłasza zarażenie, każdy komputer zmienia u siebie stronę tej osoby
  infect(b,first,net){if(b.inf||this.fin)return;if(this.nt?.guest&&!net)return;b.inf=1;b.dn=0;b.team=1;b.first=first===1?1:0;b.tz=TROUND-this.tl_;this.nt?.sick?.(b,first);const g=this.g,p=this.p(b).clone(),c=V(p.x,p.y+1,p.z);if(first!==2){this.H.burst(c,1.6,[.32,.55,.10]);g.audio.zom?.(c,'scream')}
    if(b.me){if(first)this.me_(p);else g.pl.team=1}else{if(first!==2)g.ui.toast(first?`${b.name} zmienia się w zombie`:`${b.name} dołącza do zarażonych`);const e=b.e;if(e?.net){if(first&&b.hu)e.team=1;else if(first){this.nt.N.bye(e);b.e=null}else this.drop(b)}else if(e){this.strip(e);b.e=null}if(!b.hu&&!this.nt?.guest){b.zp=p;b.zt=first?.05:1.5;b.alive=1}}
    const L=this.surv();if(!this.nt?.guest&&this.on&&L.length===1){this.nt?.last?.(L[0]);this.last(L[0])}}
  last(b){const g=this.g;if(b.me){for(const q of this.guns)this.ammo(q.k);g.wp.frag=Math.max(g.wp.frag,3);g.pl.hp=this.maxHp;g.ui.banner('Ostatni ocalały','Pełna amunicja. Dotrwaj do końca');g.audio.chime?.(1)}else if(this.you.inf)g.ui.banner('Został jeden',`${b.name} jest ostatni`);else g.ui.toast(`Ostatni ocalały: ${b.name}`)}
  // cudza postać pada na ziemię
  drop(b){const e=b.e;if(!e?.alive)return;b.dead=e.life;b.dT=performance.now();e.hp=0;e.die({by:null,part:'torso',dir:V(rnd(-1,1),.1,rnd(-1,1)).normalize()});b.e=null}
  // wiadomość z sieci: k dopadł albo zabił v
  fell(k,v){if(v.inf){if(k&&!k.inf){k.kills++;if(k.me){this.g.stat.kills++;this.g.ka?.ev('zk');this.earn(150,'kill');this.g.ui.hit?.(true,false)}}if(v.hu)this.drop(v)}else this.credit(k,v)}
  strip(e){const w=this.w;e.alive=false;w.rw.removeRigidBody(e.body);for(const c of[e.cH,e.cT,e.cL])w.cols.delete(c.handle);e.s.remove(w);const L=this.g.ai.list,i=L.indexOf(e);if(i>=0)L.splice(i,1)}
  // miejsce, z którego wychodzą zarażeni: poza wzrokiem ocalałych i nie za blisko
  lair(){const L=this.surv().map(b=>this.p(b)),o=this.sps.map(p=>{let d=99,s=0;for(const m of L){const e=D2(m,p);d=Math.min(d,e);if(!s&&e<42&&clearLine(V(p.x,p.y+1.4,p.z),V(m.x,m.y+1.5,m.z)))s=1}return[(d<9?160:0)+s*70+d+rnd(16)+(p.u||0)*12,p]}).sort((a,b)=>a[0]-b[0]),p=o[0][1];for(const q of this.sps)q.u=Math.max(0,(q.u||0)-.3);p.u=(p.u||0)+1;return V(p.x+rnd(-.5,.5),p.y,p.z+rnd(-.5,.5))}
  // zarażony bot wstaje jako zombie
  rise(b){let p=b.zp;b.zp=null;if(p){const q=this.w.nav.cell(p);p=q>=0?this.w.nav.pos(q).clone():null}p||=this.lair();const k=b.first?'bie':pick(['zw','zw','zw','bie','bie','wsp','pan']),K=ZK[k],base=b.first?760:k==='pan'?520:430,sp=k==='zw'?rnd(4.0,4.7):k==='pan'?rnd(3.2,3.6):undefined;const A_=this.adj(),z=this.H.spawn(k,p,{hp:base*this.power()*A_*(this.H.dk*.3+.7)/K.hp,dmg:(b.first?100:78)*clamp(A_,.7,1.3)/K.dmg,sp,rise:1});z.who=b;z.name=b.name;b.z=z;b.lp=(b.lp||V()).copy(p);this.nt?.tag?.(z,b)}
  back(z){const b=z.who;z.who=null;if(b){b.z=null;b.zt=.4}}
  // --- śmierci ---
  credit(k,v){if(!k?.inf)return;k.zar++;k.tot+=200;if(k.me){this.g.ka?.ev('zar');this.g.ui.toast('Zarażony: '+v.name);this.g.earn?.(PAY.kill*3,'kill');this.g.audio.chime?.(1);this.g.pl.hp=Math.min(this.maxHp,this.g.pl.hp+70)}}
  who(x){return x==='player'?this.you:x?.who||x?.prof||null}
  killed(z,o){if(!z.zom)return this.killed_(z,o);super.killed(z,o);const b=z.who;z.who=null;if(b){b.z=null;b.deaths++;if(!this.nt?.guest)b.zt=clamp(rnd(2.6,4.4)/this.adj(),1.6,9)}}
  killed_(e,o){const v=e.prof;if(!v)return;const k=this.who(o.by)||o.prof||null;v.lp=(v.lp||V()).copy(e.p);v.e=null;v.alive=0;v.deaths++;if(v.inf){if(k&&!k.inf){k.kills++;if(k.me){this.g.stat.kills++;this.g.ka?.ev('zk');this.earn(150,'kill')}else{k.pts+=150;k.tot+=150}}return}this.credit(k,v);if(!this.nt?.guest){this.nt?.got(k,v);this.infect(v)}}
  fallE(){return false}
  fallMe(){return false}
  // człowiek po drugiej stronie łącza zginął: gospodarz zmienia mu stronę
  check(){if(this.nt?.host)for(const b of this.bots)if(b.hu&&!b.alive&&!b.inf)this.infect(b)}
  full(){super.full();const N=this.nt;if(!N?.host)return;N.info(this.on?this.tl_:this.t0);for(const b of this.all)if(b.inf)N.sick(b,2)}
  joined(){}
  join(b){super.join(b);Object.assign(b,{inf:0,zar:0,zt:0,z:null,tz:0,first:0});this.ui.tm.hidden=true;if(this.on&&this.nt?.host)this.infect(b,1)}
  quit(b){super.quit(b);if(b.inf){b.z=null;b.zt=1.5;b.alive=1}}
  // zarażony człowiek z sieci: jego postać żołnierza zastępuje model zombie, a trafienia dalej idą do niej
  masks(dt){for(const b of this.bots){const e=b.e,ok=b.hu&&b.inf&&e?.alive&&e.net;let z=b.mz;if(!ok){if(z){z.gone=1;z.alive=false;b.mz=null}continue}if(!z){z=b.mz=this.H.spawn('bie',e.p,{id:65100+(b.pid|0),rem:1,yaw:e.yaw});z.mir=1;z.on_(false);z.name=b.name;const L=this.g.ai.list,i=L.indexOf(z);if(i>=0)L.splice(i,1)}e.s.root.visible=false;e.s.gun.visible=false;let d=99;for(const q of this.surv())d=Math.min(d,this.p(q).distanceTo(e.p));z.mirror(dt,e.p,e.yaw,Math.hypot(e.v.x,e.v.z),d<2.1)}}
  died(k){const y=this.you,g=this.g;if(!y.alive)return;const b=this.who(g.pl.killer);y.alive=0;y.deaths++;y.rs=2.4;this.stop();g.wp.root.visible=false;this.why_=k;if(y.inf){if(b&&!b.inf){b.kills++;if(!b.me){b.pts+=150;b.tot+=150}}this.nt?.got(b,y);this.nt?.me();return}this.credit(b,y);this.nt?.got(b,y);y.pz=g.pl.p.clone();this.nt?.me();g.ui.banner('Jesteś zarażony',b?.inf&&!b.me?`Dopada Cię ${b.name}. Zaraz wstaniesz jako zombie`:'Zaraz wstaniesz jako zombie');if(!this.nt?.guest)this.infect(y)}
  // --- gracz po stronie zarażonych ---
  me_(p){const g=this.g,pl=g.pl,wp=g.wp,y=this.you;this.stop();this.perks=[];this.ui.perks();y.alive=1;pl.team=1;pl.dn=0;pl.armor=0;if(p){pl.safe=this.w.time+1.4}else{const s=this.lair();pl.spawn({x:s.x,y:s.y,z:s.z,yaw:pl.yaw});pl.safe=this.w.time+1.2}this.applyPk();pl.hp=pl.max;this.guns=[];wp.st='idle';wp.hands.use=null;wp.hands.mode='idle';wp.hands.set(true);wp.root.visible=true;wp.frag=wp.flash=wp.smk=wp.chg=0;this.mines=0;pl.claw={d:75,r:2.6,cd:.40,on:0,fly:0,near:()=>this.near_(),pass:h=>this.bh().get(h)?.n===0,rip:()=>this.rip_(),win:f=>this.win_(f),shut:f=>this.win_(f,1)};wp.gloves('g_zara');document.body.classList.add('zinf');g.ui.slots?.([]);g.rend.flash=Math.max(g.rend.flash,.2);g.audio.zom?.(null,'scream2');g.ui.banner('Jesteś zombie',g.in.touch?'Kwadrat z kropką: doskok. Skocz na ścianę, żeby się wspiąć':'Lewy przycisk: cios. Prawy: doskok. Spacja przy ścianie: wspinaczka');this.nt?.me()}
  applyPk(){if(!this.you?.inf)return super.applyPk();const pl=this.g.pl;this.maxHp=pl.max=Math.round((this.you.first?580:390)*(.6+.4*this.power()));pl.boost=1.3;pl.hp=Math.min(pl.hp,pl.max)}
  // doskok: na ocalałego blisko celownika leci się po łuku prosto do niego, inaczej daleko przed siebie; działa też w powietrzu i ze ściany
  prey(R=16,k=.90){const pl=this.g.pl,f=pl.fwd;let o=null,bs=1e9;for(const b of this.bots){const e=b.e;if(b.inf||!e?.alive)continue;_d.set(e.p.x-pl.eye.x,e.p.y+1-pl.eye.y,e.p.z-pl.eye.z);const l=_d.length();if(l>R)continue;const c=_d.dot(f)/Math.max(l,.1);if(c<k)continue;const s=l+(1-c)*40;if(s<bs&&(l<2.5||this.w.sees(pl.eye,e.eye()))){bs=s;o=b}}return o}
  lunge(){const pl=this.g.pl,f=pl.fwd,h=Math.hypot(f.x,f.z)||1,b=this.prey(),C=pl.claw,g=15.6*this.w.grav*(pl.gk||1);this.lcd=2.2;this.lj=1.1;this.lh=0;C.on=0;C.off=.45;if(b){const e=b.e,v=e.v||V(),dx0=e.p.x-pl.p.x,dz0=e.p.z-pl.p.z,l0=Math.hypot(dx0,dz0),T=clamp(l0/15.5,.24,.95),dx=dx0+v.x*T*.8,dz=dz0+v.z*T*.8,l=Math.hypot(dx,dz)||1,q=Math.max(.2,l-.7)/l;pl.v.set(dx*q/T,clamp((e.p.y-pl.p.y+.15)/T+g*T/2,1.2,11),dz*q/T);C.fly=T+.12}else{pl.v.set(f.x/h*14.5,4.6+clamp(f.y,-.2,.9)*6,f.z/h*14.5);C.fly=.45}
    pl.gr=false;pl.slide=0;pl.mant=null;this.g.audio.zom?.(pl.p,'leap');this.w.shake=Math.max(this.w.shake,.15);this.g.in.uncrouch?.()}
  // okna z barykadami: zombie wchodzi przez nie jak bot, a przybite deski najpierw zrywa pazurami
  bh(){return this.bh_||=new Map(this.S.bars.L.map(b=>[b.col.handle,b]))}
  win_(f,k=0){const p=this.g.pl.p,b=this.S.bars.near(p,1.25);return!!b&&!b.n!==!!k&&Math.abs((p.x-b.p.x)*(b.ax==='x'?1:0)+(p.z-b.p.z)*(b.ax==='x'?0:1))<b.w/2+.1&&(b.p.x-p.x)*f.x*(b.ax==='x'?0:1)+(b.p.z-p.z)*f.z*(b.ax==='x'?1:0)>0}
  rip_(){const pl=this.g.pl,b=this.S.bars.near(pl.p,1.9);if(!b||!b.n||(b.p.x-pl.p.x)*pl.fwd.x+(b.p.z-pl.p.z)*pl.fwd.z<=.2||this.near_())return false;this.w.audio?.bash?.();if(this.nt?.guest)this.nt.rip(b);else this.S.bars.rip(b,3);return true}
  // kogo dosięgną pazury: najbliższy ocalały przed zombie, bez celowania co do centymetra
  near_(){const pl=this.g.pl,f=pl.fwd;let o=null,bs=2.75;for(const b of this.bots){const e=b.e;if(b.inf||!e?.alive||Math.abs(e.p.y-pl.p.y)>2.1)continue;const dx=e.p.x-pl.p.x,dz=e.p.z-pl.p.z,l=Math.hypot(dx,dz);if(l>=bs)continue;const c=(dx*f.x+dz*f.z)/(Math.max(l,.05)*(Math.hypot(f.x,f.z)||1));if(l>.9&&c<.5)continue;_d.set(e.p.x,e.p.y+1.2,e.p.z).sub(pl.eye);const m=_d.length();if(this.w.ray(pl.eye,_d.normalize(),m-.35,GRP.qSolid))continue;bs=l;o=e}return o}
  pre(dt){const y=this.you,pl=this.g.pl,i=this.g.in,C=pl.claw;if(!y.inf||!pl.alive||this.fin||!C)return super.pre(dt);this.busyF=false;for(const a of['w1','w2','w3','w4','quick','next','reload','grenade','charge','nsel','streak','inspect','shop'])i.now.delete(a);i.wheel=0;pl.mob=1;this.lcd-=dt;this.lb=(this.lb||0)-dt;if(i.ads){i.ads=false;document.querySelector('#touch [data-a=ads]')?.classList.remove('sel');this.lb=.4}if(this.lb>0&&this.lcd<=0){this.lb=0;this.lunge()}
    if(this.w.time-pl.lastHurt>2.8&&pl.hp<this.maxHp)pl.hp=Math.min(this.maxHp,pl.hp+50*dt);
    if(this.lj>0){this.lj-=dt;C.fly-=dt;if(pl.gr&&this.lj<.8)C.fly=this.lj=0;if(!this.lh)for(const b of this.bots)if(!b.inf&&b.e?.alive&&b.e.p.distanceTo(pl.p)<2.0){this.lh=1;this.lcd=Math.min(this.lcd,.9);C.fly=0;pl.v.x*=.25;pl.v.z*=.25;const e=b.e,d=e.p.clone().sub(pl.p).setY(.1).normalize();this.g.onHit(e.hurt(85,{part:'torso',dir:d,point:e.eye().clone().setY(e.p.y+1.2),from:pl.p,melee:1,by:'player'}),false);this.w.fx?.blood(V(e.p.x,e.p.y+1.2,e.p.z),d);this.w.audio?.bash?.();break}}else C.fly=0}
  grab(){return this.you.inf?false:super.grab()}
  hint(){const y=this.you;if(!y.inf)return super.hint();const b=this.lcd<=0&&this.g.pl.alive&&!this.fin&&this.prey();return b&&D2(b.e.p,this.g.pl.p)>2.8?{t:(this.g.in.touch?'':'<kbd>PPM</kbd>')+'Doskok: '+esc(b.name)}:null}
  // --- punkty na mapie: zarażeni czują ocalałych ---
  mapx(x,dot,k){if(!this.you.inf)return super.mapx(x,dot,k);for(const b of this.bots)if(!b.inf&&b.e?.alive)dot(b.e.p,'#ff7a5c',Math.abs(b.e.p.y-this.g.pl.p.y)>2,5)}
  // --- koniec ---
  finish(w){this.over_(w?'s':'z')}
  over_(s){if(this.fin)return;this.fin=1;this.side=s;const g=this.g,y=this.you,win=s==='s'?!y.inf&&!!y.alive:!!y.inf;this.won=win;g.res=win?'win':'lose';g.over=win?5:4.4;g.slow=this.nt?1:.5;this.nt?.over(s==='s');const n=this.surv().length;for(const b of this.surv())b.tot+=500;g.ui.banner(s==='s'?'Ocaleni wygrywają':'Miasto zarażone',s==='s'?`Dotrwało: ${n} z ${this.all.length}`:'Nie został nikt zdrowy');g.audio.chime?.(win?1:0);if(win)g.earn?.(s==='s'?PAY.win:PAY.win/2,'win');this.save()}
  get done_(){return 0}
  save(){const s=this.g.set,Z=s.zi=s.zi||{};Z.g=(Z.g||0)+1;Z.w=(Z.w||0)+(this.won?1:0);Z.k=(Z.k||0)+this.you.zar;Z.t=Math.max(Z.t||0,Math.round(this.you.inf?this.you.tz:TROUND-this.tl_));this.g.save()}
  result(){return{win:!!this.won,title:this.side==='s'?'Ocaleni wygrywają':'Miasto zarażone'}}
  why(){const y=this.you,n=this.surv().length;return this.side==='s'?y.inf?`Dotrwało ${n} z ${this.all.length}. Tym razem ocaleni byli lepsi.`:`Dotrwało ${n} z ${this.all.length}, a Ty razem z nimi.`:y.inf?'Zarażeni dopadli wszystkich, a Ty razem z nimi.':'Zarażeni dopadli wszystkich.'}
  tstats(){const y=this.you;return[['Strona na koniec',y.inf?'zarażeni':'ocaleni'],['Przetrwany czas',mm(y.inf?y.tz:TROUND-this.tl_)],['Zarażone osoby',y.zar],['Zabite zombie',y.kills],['Zarażenia innych',this.all.reduce((a,b)=>a+b.zar,0)-y.zar],['Czas gry',mm(this.lt)]]}
  rows(){return this.all.slice().sort((a,b)=>b.tot-a.tot||a.inf-b.inf)}
  board(){return`<table><thead><tr><th>Gracz</th><th>Strona</th><th>Zab.</th><th>Zaraził</th></tr></thead><tbody>${this.rows().map(x=>`<tr class="${x.me?'me':''}"><td>${esc(x.name)}</td><td>${x.inf?'zarażony':'ocalały'}</td><td>${x.kills}</td><td>${x.zar}</td></tr>`).join('')}</tbody></table>`}
  update(dt){const y=this.you,pl=this.g.pl;if(this.nt?.guest&&!this.fin){if(this.on)this.tl_=Math.max(0,this.tl_-dt);else this.t0=Math.max(0,this.t0-dt)}super.update(dt);if(y.inf&&!pl.alive&&!this.fin&&(y.rs-=dt)<=0)this.me_(null);if(this.nt){this.masks(dt);if(this.nt.host&&!this.fin&&(this.jt=(this.jt||0)-dt)<=0){this.jt=2;this.nt.info(this.on?this.tl_:this.t0)}}const n=Math.ceil(this.on?this.tl_:this.t0);if(n!==this.cn){this.cn=n;if(n>0&&(n<=5||this.on&&n===30)){this.g.audio.uiTick?.(n<=3?1100:800);if(n===30)this.g.ui.toast('Jeszcze 30 sekund')}}
    if((this.mv=(this.mv||0)-dt)<=0){this.mv=.4;if(this.exit)this.left=0}}
  end(){if(this.ended)return;const pl=this.g.pl;this.fin=1;super.end();pl.team=0;pl.claw=null;document.body.classList.remove('zinf','zinf_');this.g.wp.gloves(this.g.set.gl0||this.g.lo?.cur?.gl)}
}
