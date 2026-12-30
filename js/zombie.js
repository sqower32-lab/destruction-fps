// Zombie: rodzaje, zachowanie i pole marszu. Jedno pole odległości liczone od graczy prowadzi całą hordę,
// więc droga jednego zombie to odczyt z tablicy, a nie osobne szukanie trasy. Obiekty i kolizje są w stałej puli.
import * as THREE from 'three';
import {GRP} from './config.js';
import {Z,ZRend,bone} from './zrend.js';
import {clearLine} from './gi.js';
import {Plamy} from './plama.js';
import {clamp,damp,lerp,rnd,pick,angDiff,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_t=V(),_u=V(),_o={x:0,y:0,z:0},INF=65535;
// rodzaje: m = modele, hp, dmg, sp = [prędkość od, do], fl = pole marszu (0 zwykłe, 1 burzy ściany, 2 wspina się, 3 pełza), r = promień
export const ZK={
  zw: {t:'Zombie',m:['cywil','pacjent','robol','zolnierz','lekarz'],hp:100,dmg:24,sp:[.9,1.3],fl:0,r:.34,pts:60},
  bie:{t:'Biegacz',m:['biegacz'],hp:85,dmg:20,sp:[5.0,5.9],fl:0,r:.32,pts:80},
  czo:{t:'Olbrzym',m:['czolg'],hp:950,dmg:46,sp:[1.7,2.1],fl:1,r:.62,pts:300,big:1},
  wyb:{t:'Pękacz',m:['wybuch'],hp:140,dmg:0,sp:[2.6,3.2],fl:0,r:.42,pts:90},
  krz:{t:'Krzykaczka',m:['krzyk'],hp:170,dmg:18,sp:[2.4,3.0],fl:0,r:.30,pts:150},
  pel:{t:'Pełzacz',m:['pelzacz'],hp:75,dmg:18,sp:[1.7,2.5],fl:3,r:.36,pts:70,low:1},
  wsp:{t:'Wspinacz',m:['wspinacz'],hp:115,dmg:24,sp:[4.2,4.9],fl:2,r:.32,pts:100},
  pan:{t:'Pancerny',m:['pancerz'],hp:240,dmg:30,sp:[1.6,2.4],fl:0,r:.38,pts:160},
  plu:{t:'Pluwacz',m:['pluwacz'],hp:150,dmg:22,sp:[3.2,3.8],fl:0,r:.30,pts:120},
  brz:{t:'Burzer',m:['pancerz'],hp:260,dmg:30,sp:[2.6,3.2],fl:1,r:.40,pts:170,ram:1},
  cie:{t:'Cień',m:['lowca'],hp:10,dmg:14,sp:[5.4,6.0],fl:0,r:.40,pts:20},
  // bossowie
  bur:{t:'Burzyciel',m:['brutal'],hp:11000,dmg:52,sp:[2.3,2.3],fl:1,r:1.0,pts:2000,big:2,boss:1},
  low:{t:'Łowca',m:['lowca'],hp:7600,dmg:34,sp:[6.0,6.0],fl:2,r:.42,pts:2000,boss:1},
  kol:{t:'Kolos',m:['ohyda'],hp:14000,dmg:48,sp:[1.6,1.6],fl:1,r:1.2,pts:2500,big:2,boss:1},
  mat:{t:'Matka',m:['krolowa'],hp:10000,dmg:40,sp:[1.5,1.5],fl:0,r:.6,pts:2500,boss:1}};
export const KIDS=['zw','bie','czo','wyb','krz','pel','wsp','pan','bur','low','kol','mat','cie','plu','brz'];
// słabe punkty bossów w układzie postaci (przód, góra, prawo), kość chest
const WEAK={bur:[[-.20,1.40,-.02,.12],[-.15,1.50,-.24,.09],[-.17,1.28,.17,.08]],kol:[[.305,1.12,-.02,.10],[-.13,1.44,-.27,.10],[-.27,1.36,.10,.10]],mat:[[.105,1.30,0,.085]]};
const BUST=['zw','bie','wyb','krz','plu','wsp','pan','czo','low','brz'];
// ---------------------------------------------------------------- pole marszu
const S=2048,D8=[[1,0,5],[-1,0,5],[0,1,5],[0,-1,5],[1,1,7],[1,-1,7],[-1,1,7],[-1,-1,7]];
export class Flow{
  constructor(H,mode){const n=this.n=H.nav;this.H=H;this.mode=mode;const K=n.N*2;this.D=[new Uint16Array(K).fill(INF),new Uint16Array(K)];this.X=[new Int32Array(K),new Int32Array(K)];this.k=0;this.head=new Int32Array(S).fill(-1);this.nx=new Int32Array(1<<17);this.qq=new Int32Array(1<<17);this.on=0;this.t=0;this.ver=-1;this.ready=0}
  get d(){return this.D[this.k]}get nxt(){return this.X[this.k]}
  begin(seeds){const w=1-this.k;this.D[w].fill(INF);this.head.fill(-1);this.fr=0;this.free=-1;this.cnt=0;this.cur=0;this.on=1;for(const[q,c]of seeds)if(q>=0&&this.D[w][q]>c){this.D[w][q]=c;this.X[w][q]=q;this.push(q,c)}}
  push(q,c){let e;if(this.free>=0){e=this.free;this.free=this.nx[e]}else{if(this.fr>=this.nx.length)return;e=this.fr++}const b=c&(S-1);this.qq[e]=q;this.nx[e]=this.head[b];this.head[b]=e;this.cnt++}
  step(K){if(!this.on)return true;const w=1-this.k,D=this.D[w],X=this.X[w],n=this.n,h=n.h,NX=n.NX,NZ=n.NZ,N=n.N,H=this.H,m_=this.mode,L=H.lin;let c=this.cur;
    while(this.cnt>0&&K>0){let e=this.head[c&(S-1)];if(e<0){c++;continue}this.head[c&(S-1)]=this.nx[e];const q=this.qq[e];this.nx[e]=this.free;this.free=e;this.cnt--;if(D[q]!==c)continue;K--;
      const pq=H.pen(q,m_);if(pq>=INF&&c>0)continue;const base=c+pq,i=q%N,x=i%NX,z=i/NX|0,l=q>=N?1:0,hq=h[q];
      for(let d=0;d<8;d++){const X_=x+D8[d][0],Z_=z+D8[d][1];if(X_<0||Z_<0||X_>=NX||Z_>=NZ)continue;for(let k=0;k<2;k++){const o=(k?1-l:l)*N,m=X_+Z_*NX+o,dh=h[m]-hq;if(!(dh<=.48&&dh>=-.48)||n.st[m]&&!H.lift[m])continue;const v=base+D8[d][2];if(v>=D[m])continue;if(d>3){const l0=l*N,A=X_+z*NX,C=x+Z_*NX;if(!(n.ok(A+l0)||n.ok(A+o))||!(n.ok(C+l0)||n.ok(C+o)))continue}if(H.pen(m,m_)>=INF)continue;D[m]=v;X[m]=q;this.push(m,v)}}
      const li=L.get(q);if(li)for(const j of li){const k=H.links[j];if(k.off||!(k.mask>>m_&1))continue;const v=base+k.cost(m_);if(v<D[k.a]&&v<60000){D[k.a]=v;X[k.a]=-2-j;this.push(k.a,v)}}}
    this.cur=c;if(this.cnt<=0){this.on=0;this.k=w;this.ready=1;return true}return false}
}
// ---------------------------------------------------------------- jeden zombie
let ID=1;const STUB=()=>({cr:0,sl:0,gone:false,act:null,rag:null,dropped:false,gun:{visible:false,position:V()},remove(){},syncGun(){},mask(){},root:{visible:false,position:V(),rotation:{y:0},updateWorldMatrix(){}}});
export class Zombie{
  constructor(H){this.H=H;const w=this.w=H.w;this.g=H.g;this.p=V();this.v=V();this.s=STUB();this.team=1;this.alive=false;this.hop=0;this.aw=2;this.lost=9;this.shotT=-9;this.tint=[1,1,1];this.cut=0;this.glow=.5;this.up=0;this.rx=this.rz=0;this.fa=this.fb=this.bl=0;this.size=1;this.zom=1;this.name='';const me=this;
    this.T={bot:this,zom:1,p:this.p,v:this.v,lean:0,yaw:0,get eye(){return me.eye()},get h(){return me.low?.7:1.7*me.sc},get cr(){return me.low?1:0},get alive(){return me.alive&&!me.under},dn:0,hurt(d,from,kind,src,head){me.hurt(d*1.3*(head?2:1),{dir:me.p.clone().sub(from).setY(0).normalize(),part:head?'head':'torso',from,by:src,point:me.eye()})}};
    const R=w.R;this.body=w.rw.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,-40,0));const c=(d,part)=>{const k=w.rw.createCollider(d.setCollisionGroups(GRP.enemy),this.body);w.cols.set(k.handle,{t:'enemy',e:this,part});return k};this.cH=c(R.ColliderDesc.ball(.15),'head');this.cT=c(R.ColliderDesc.capsule(.2,.22),'torso');this.cL=c(R.ColliderDesc.capsule(.3,.17),'legs');this.weak=[];this.on_(false)}
  on_(b){for(const c of[this.cH,this.cT,this.cL,...this.weak])c.setEnabled(b)}
  get low(){return this.crawl?1:0}
  spawn(kind,p,o={}){const k=this.k=ZK[kind],H=this.H;this.kind=kind;this.id=o.id??(ID=ID%65000+1);const hs=Math.imul(this.id,2654435761)>>>0,ML=kind==='zw'?H.models:k.m;this.model=o.model||ML[(hs>>>5)%ML.length];const T=Z.T[this.model];this.sc=T.sc;this.size=o.size??(k.boss?1:.95+.11*(hs>>>12&63)/63);this.sc*=this.size;this.hp=this.max=Math.round(k.hp*(o.hp??1));this.sp=o.sp??rnd(k.sp[0],k.sp[1]);this.dmgK=o.dmg??1;this.p.set(p.x,p.y,p.z);this.base=p.y;this.v.set(0,0,0);this.yaw=o.yaw??rnd(6.28);this.alive=true;this.dead=0;this.cut=0;this.crawl=!!k.low;this.team=1;this.tint=k.boss||k.big?[1,1,1]:TINT[hs>>>20&7];this.glow=.5;this.rx=this.rz=this.up=0;this.hid=false;this.under=0;this.frz=this.shk=this.brn=0;this.buff=0;this.ld=null;this.link=null;this.air=null;this.cd=rnd(.2,.6);this.hcd=0;this.think=rnd(.15);this.tp=V().copy(this.p);this.stuck=0;this.anc=this.p.clone();this.ab=rnd(3,7);this.ph=1;this.lastBy=null;this.tg=null;this.seen=0;this.q=-1;this.cl=null;this.bl=0;this.vz=0;this.leg=0;this.arm=k===ZK.pan?3:0;this.vo=rnd(1,5);this.wpn=null;this.rem=o.rem;this.inh=0;this.hitN=0;this.sup=0;this.act=null;this.mv=0;this.gone=0;this.boss=k.boss;this.buf=null;this.nc=-1;this.fl=0;this.nv=0;
    const s=this.sc,big=k.big;this.cH.setRadius(.150*s*(big?1.05:1));this.cT.setRadius((big===2?.36:big?.33:.215)*s);this.cT.setHalfHeight(this.crawl?.06:.20*s);this.cL.setRadius((big?.26:.17)*s);this.cL.setHalfHeight(this.crawl?.02:.30*s);
    const W=WEAK[kind]||[],R=this.w.R;while(this.weak.length<W.length){const c=this.w.rw.createCollider(R.ColliderDesc.ball(.1).setCollisionGroups(GRP.enemy),this.body);this.w.cols.set(c.handle,{t:'enemy',e:this,part:'weak',wi:this.weak.length});this.weak.push(c)}this.wk=W;this.wh=W.map(()=>1);W.forEach((q,i)=>this.weak[i].setRadius(q[3]*s*1.15));this.on_(true);this.weak.forEach((c,i)=>i>=W.length&&c.setEnabled(false));
    this.loop();if(o.rise){this.under=1;this.up=-1.5*s;this.play('rise',0);this.act={k:'rise',t:0,T:Z.clip.rise.T}}else this.play(this.gait,0);this.place();return this}
  // chód dobrany do prędkości; każdy zombie trzyma swój wariant
  loop(){const s=this.sp,k=this.kind;this.gait=this.crawl?'crawl':k==='mat'?'glide':this.k.big?'heavy':s>3.7?'run':s>1.75?s<3.3&&this.id%2?'jogb':'jog':[s<1.2?'walkd':'walk','walkc','walkb','walk','walkc'][this.id%5]}
  eye(o=V()){const u=this.crawl?.35:1.58*this.sc;return o.set(this.p.x,this.p.y+this.up+u,this.p.z)}
  play(c,f=.16){if(this.cl===c&&Z.clip[c].loop)return;this.fb=this.fa;this.bl=this.cl?1:0;this.bf=f?1/f:99;this.cl=c;this.ct=0;this.C=Z.clip[c]}
  anim(dt,rate=1){const C=this.C;this.ct+=dt*rate;if(this.bl>0)this.bl=Math.max(0,this.bl-dt*this.bf);let u=this.ct/C.T;u=C.loop?u-Math.floor(u):Math.min(1,u);this.fa=C.f+u*C.n}
  // --- kolizje trafień jadą za kośćmi ---
  place(){const s=this.sc,c=Math.cos(this.yaw),n=Math.sin(this.yaw),f=this.fa,I=Z.id,put=(k,b,x,y,z)=>{bone(f,b,x,y,z,_o);k.setTranslationWrtParent({x:(_o.x*c+_o.z*n)*s,y:_o.y*s,z:(-_o.x*n+_o.z*c)*s});return _o.y};put(this.cH,I.head,.012,1.668,0);put(this.cT,I.chest,.01,1.25,0);const hy=bone(f,I.hips,0,.95,0,_o).y;const hx=_o.x,hz=_o.z;this.cL.setTranslationWrtParent({x:(hx*c+hz*n)*s,y:Math.max(.2,hy*.5)*s,z:(-hx*n+hz*c)*s});this.wk.forEach((q,i)=>{if(this.wh[i]>0)put(this.weak[i],I.chest,q[0],q[1],q[2])});this.body.setTranslation({x:this.p.x,y:this.p.y+this.up,z:this.p.z},true)}
  at(b,x,y,z,o=V()){bone(this.fa,Z.id[b],x,y,z,_o);const s=this.sc,c=Math.cos(this.yaw),n=Math.sin(this.yaw);return o.set(this.p.x+(_o.x*c+_o.z*n)*s,this.p.y+this.up+_o.y*s,this.p.z+(-_o.x*n+_o.z*c)*s)}
  face(x,z,dt,k=7){const y=Math.atan2(-(z-this.p.z),x-this.p.x);this.yaw+=angDiff(this.yaw,y)*Math.min(1,k*dt)}
  // --- obrażenia ---
  hurt(d,o){if(!this.alive||this.gone)return false;const H=this.H;if(this.rem)return H.nt?.hit(this,d,o)||false;const k=this.k;if(H.md?.dmg)d=H.md.dmg(this,d,o);if(this.frz>0)d*=1.35;let pt=o.part;
    if(pt==='torso'&&this.wk.length&&o.boom)d*=k===ZK.mat?.7:.55;else if(k.boss&&pt!=='weak'&&!o.boom){d*=k===ZK.kol?.22:k===ZK.bur?.60:k===ZK.mat?this.open?1:.45:1;if(pt==='head')d*=.45}
    if(this.arm>0&&!o.st&&!o.melee){if(pt==='head'){if((this.arm-=o.heavy?1.5:.5)<=0){this.w.fx?.sparks(o.point,V(0,1,0),14,6);this.H.md?.armor?.(this,o)}d*=.10;this.w.fx?.sparks(o.point,o.dir.clone().negate(),4,4);H.snd('plate',this)}else if(pt==='torso'&&!o.boom){const back=Math.cos(Math.atan2(o.dir.z,-o.dir.x)+this.yaw)<-.2;if(!back){d*=.16;this.w.fx?.sparks(o.point,o.dir.clone().negate(),3,4)}}}
    if(pt==='weak'){d*=k===ZK.kol?1.5:2.4;const i=o.wi??this.near(o.point);if(k===ZK.kol){this.wh[i]-=d/(this.max/3)}}
    this.hp-=d;this.lastBy=o;if(o.by){const q=(this.dl=this.dl||new Map()).get(o.by)||0;this.dl.set(o.by,q+d)}if(o.by==='player')this.g.damaged?.(this,d,o);if(d>1&&!o.dot)H.md?.hitPts?.(this,d,o);
    if(o.point&&!o.dot)this.w.fx?.puff(o.point,o.dir,k===ZK.wyb?[.35,.42,.08]:[.12,.035,.03],.7);
    if(this.kind==='kol'){for(let i=0;i<3;i++)if(this.wh[i]<=0&&this.weak[i].isEnabled()){this.weak[i].setEnabled(false);this.hp=Math.min(this.hp,this.max*(this.wh.filter(x=>x>0).length/3));H.burst(this.at('chest',...this.wk[i].slice(0,3)),1.4,[1.6,1.1,.2]);H.boss?.phase(this)}}
    if(this.hp<=0){this.die(o);return true}
    if(!this.act&&this.hcd<=0&&!k.boss&&d>6){const hv=o.heavy||o.boom||d>70||o.melee;if(k.big){if(d>220)this.stagger()}else if(o.boom&&!this.crawl&&d>25)this.fall_();else if(hv&&Math.random()<.65)this.stagger();else{this.hcd=rnd(.5,.9);const a=angDiff(this.yaw,Math.atan2(o.dir.z,-o.dir.x));this.flinch=.26;this.play(this.crawl?'crawl':Math.abs(a)<1?'hitf':a>0?'hitl':'hitr',.06)}}
    // przestrzelone nogi: zombie pada i pełznie dalej
    if(pt==='legs'&&!this.crawl&&!k.big&&!k.boss&&(this.leg+=d)>this.max*.42&&this.hp<this.max*.6){this.cut|=8|16;this.drop()}if(H.snT<=0&&Math.random()<.3)H.snd('hurt',this);return false}
  near(p){let b=0,bd=9;this.wk.forEach((q,i)=>{if(this.wh[i]<=0)return;const d=this.at('chest',q[0],q[1],q[2],_u).distanceTo(p);if(d<bd){bd=d;b=i}});return b}
  drop(){this.crawl=true;this.sp=rnd(1.0,1.7);this.act=null;this.link=null;this.loop();this.play('crawl',.3);this.cT.setHalfHeight(.06);this.cL.setHalfHeight(.02);if(this.k.fl===2)this.k_=0}
  // wybuch, po którym zombie przeżył: pada na ziemię i dopiero po chwili wstaje
  fall_(){this.hcd=4;this.act={k:'pad',t:0,T:2.7,r:Z.clip.wstaje.T/2.7};this.play('wstaje',.10)}
  stagger(){this.hcd=1.4;if(this.crawl)return;this.act={k:'stag',t:0,T:.85};this.play('stag',.08)}
  die(o){const H=this.H,k=this.k;this.alive=false;this.dead=.0001;this.on_(false);const big=o.boom||o.heavy;if(o.part==='head'&&!k.boss&&this.arm<=0||o.gib){if(o.by&&Math.random()<.75||o.gib){this.cut|=1;H.burst(this.at('head',.01,1.66,0),.55,[.16,.05,.04])}}if(o.boom&&!k.big&&!k.boss)for(let i=1;i<5;i++)if(Math.random()<.4)this.cut|=1<<i;
    if(this.kind==='wyb'&&!this.pop&&!this.rem)H.later(.12,()=>this.explode());
    const a=angDiff(this.yaw,Math.atan2(o.dir.z,-o.dir.x)),run=Math.hypot(this.v.x,this.v.z)>3;const c=k.boss||k.big?'dboss':this.crawl?'dcrawl':this.cut&24?'dcrawl':run&&Math.random()<.6?'drun':o.part==='head'?(Math.random()<.6?'dhead':'dback'):Math.abs(a)<1?(Math.random()<.6?'dback':'dside'):Math.abs(a)>2.1?'dfront':'dside';this.play(c,.08);const f=o.boom?6*Math.min(1,o.boom):o.heavy?2.6:1;this.v.copy(o.dir).setY(0).multiplyScalar(k.big||k.boss?0:f);this.vz=o.boom&&!k.big&&!k.boss?3.4*Math.min(1,o.boom):0;this.spin=o.boom?rnd(-5,5):0;H.snd(k.boss?'bdie':'die',this);H.died(this,o)}
  explode(){if(this.pop)return;this.H.nt?.pop(this);this.pop=1;this.hid=true;this.gone=1;const p=this.p.clone();p.y+=.9;this.H.burst(p,2.2,[.55,.85,.10]);if(!this.rem){this.w.explode(p,'zom',this.byBoom||null);this.H.pool(this.p,2.2,5,10)}if(this.alive){this.alive=false;this.dead=9;this.on_(false);this.H.died(this,{dir:V(0,1,0),part:'torso',self:1})}}
  // --- krok ---
  update(dt){if(this.gone){return}const H=this.H,n=H.nav,k=this.k,s=this.sc;
    if(!this.alive){this.dead+=dt;this.anim(dt);if(this.vz||this.up>0){this.vz-=11*this.w.grav*dt;this.up+=this.vz*dt;this.yaw+=this.spin*dt;if(this.up<=0){this.up=0;this.vz=0}}const m=Math.hypot(this.v.x,this.v.z);if(m>.05){this.step_(this.v.x*dt,this.v.z*dt);this.v.multiplyScalar(Math.max(0,1-(this.up>0?.6:4.5)*dt))}if(!this.vz&&(this.fc=(this.fc||0)-dt)<=0){this.fc=.3;const f=this.w.floorAt(this.p.x,this.p.y+.5,this.p.z);if(f<this.p.y-.05)this.p.y=Math.max(f,this.p.y-1.2)}const T=k.boss?7:4.2;if(this.dead>T){this.up-=dt*.35*s;if(this.dead>T+2.2)this.gone=1}return}
    if(this.mir)return;if(this.rem){this.nup(dt);return}
    this.glow=this.frz>0?-1:this.inh>0?1+this.inh:.5;this.inh=Math.max(0,this.inh-dt*5);this.hcd-=dt;this.cd-=dt;this.buff-=dt;
    if(this.brn>0){this.brn-=dt;this.bt=(this.bt||0)-dt;if(Math.random()<dt*22)this.w.fx?.fire(this.at(pick(['chest','hips','head']),0,pick([1.1,1.4,1.0]),0,_u));if(this.bt<=0){this.bt=.5;this.hurt(this.max*(k.boss?.004:.09)+8,{dir:V(0,1,0),part:'torso',dot:1,by:this.brnBy,st:'fire'});if(!this.alive)return}}
    if(this.frz>0){this.frz-=dt;if(!k.boss){this.place();return}}
    if(this.shk>0){this.shk-=dt;if(!k.boss){this.play('shock',.08);this.anim(dt);if(Math.random()<dt*14)this.w.fx?.sparks(this.at('chest',0,1.2,0,_u),V(0,1,0),2,3);this.place();return}}
    if(this.flinch>0){this.flinch-=dt;if(this.flinch<=0&&!this.act)this.play(this.gait,.14)}
    if((this.vo-=dt)<=0){this.vo=rnd(3,9);if(H.snT<=0)H.snd(k.boss?'bidle':this.sp>3.7?'growl':'groan',this)}
    if(this.fall||(this.fc=(this.fc||rnd(.3))-dt)<=0&&!this.act&&!this.link){if(!this.fall){this.fc=.28;const f=this.w.floorAt(this.p.x,this.p.y+.5,this.p.z,12,1);if(f<this.p.y-.8)this.fall=.01}if(this.fall){this.fall+=13*this.w.grav*dt;this.p.y-=this.fall*dt;const f=this.w.floorAt(this.p.x,this.p.y+1,this.p.z,12,1);if(this.p.y<=f+.02){this.p.y=f;if(this.fall>7&&!k.big&&!k.boss){this.fall=0;this.hurt(40,{dir:V(0,-1,0),part:'legs'});if(!this.alive)return}this.fall=0;this.q=-1;this.base=f}this.anim(dt);this.place();return}}
    if(this.act){this.doAct(dt);if(!this.alive)return;this.place();return}if(this.link){this.doLink(dt);this.place();return}if(this.air){this.fly(dt);this.place();return}
    this.brain(dt);if(!this.alive||this.gone)return;const sp=Math.hypot(this.v.x,this.v.z);if(this.flinch>0)this.anim(dt);else{const C=Z.clip[this.gait];if(sp<.12&&!this.act){if(!this.crawl)this.play('idle',.25);this.anim(dt)}else if(!this.act){this.play(this.gait,.2);this.anim(dt,clamp(sp/(C.v*s),.35,2.6))}else this.anim(dt)}this.place()}
  nup(dt){const H=this.H,b=this.buf,p=this.p,s=this.sc;if(!b?.length)return;const t=H.nt.now;while(b.length>2&&b[1].t<=t)b.shift();const a=b[0],c=b[1]||a,k=c===a?0:clamp((t-a.t)/(c.t-a.t),0,1.2),q=k>.5?c:a,ox=p.x,oz=p.z,far=Math.hypot(c.x-a.x,c.z-a.z)>4;
    p.set(far?q.x:lerp(a.x,c.x,k),far?q.y:lerp(a.y,c.y,k),far?q.z:lerp(a.z,c.z,k));this.base=p.y;this.yaw+=angDiff(this.yaw,q.yaw)*Math.min(1,14*dt);const sp=far?0:Math.hypot(p.x-ox,p.z-oz)/Math.max(dt,.001);this.nv=damp(this.nv,sp,10,dt);this.v.set((p.x-ox)/Math.max(dt,.001),0,(p.z-oz)/Math.max(dt,.001));
    const f=q.f;this.cut=q.cut;if(f&1&&!this.crawl)this.drop();const hid=!!(f&2);if(hid!==this.hid){this.hid=hid;this.under=hid?1:0;this.on_(!hid);if(this.boss){H.burst(V(p.x,p.y+1,p.z),1.4,[.10,.05,.16]);if(!hid)H.snd('scream',this)}}this.frz=f&4?1:0;this.open=f&32?1:0;
    if(q.c!==this.nc){this.nc=q.c;this.play(CL[q.c]||'idle',.12);this.sfx(CL[q.c])}
    this.glow=this.frz?-1:this.open?2:this.cl==='swell'?1+this.ct*2.2:.5;if(f&8&&Math.random()<dt*22)this.w.fx?.fire(this.at(pick(['chest','hips','head']),0,pick([1.1,1.4,1.0]),0,_u));if(f&16&&Math.random()<dt*14)this.w.fx?.sparks(this.at('chest',0,1.2,0,_u),V(0,1,0),2,3);
    if(this.cl==='rise'&&this.ct<1.2&&Math.random()<dt*16)this.w.fx?.dust(p,[.34,.28,.22],1,.5);if(this.cl==='charge'&&(this.fc=(this.fc||0)-dt)<=0){this.fc=.24;H.stomp(this)}if((this.vo-=dt)<=0){this.vo=rnd(3,9);if(H.snT<=0)H.snd(this.boss?'bidle':this.gait==='run'?'growl':'groan',this)}
    if(!this.frz){const C=Z.clip[this.cl];this.anim(dt,C.v>0&&this.cl!=='climb'?clamp(this.nv/(C.v*s),.35,2.6):1)}this.place()}
  // obraz cudzej postaci: miejsce, obrót i chód bierze z niej
  mirror(dt,p,yaw,v,hit){this.p.copy(p);this.base=p.y;this.yaw+=angDiff(this.yaw,yaw)*Math.min(1,16*dt);this.v.set(0,0,0);this.nv=damp(this.nv||0,v,10,dt);if(hit&&this.nv<3){if(this.cl!=='atka'||this.ct>Z.clip.atka.T)this.play('atka',.1)}else this.play(this.nv<.3?'idle':this.nv>3.7?'run':this.nv>1.75?'jog':'walk',.18);const C=Z.clip[this.cl];this.anim(dt,C.v>0?clamp(this.nv/(C.v*this.sc),.35,2.6):1);this.place()}
  sfx(c){const H=this.H,go=(t,f)=>H.later(t,()=>{if(this.alive&&this.cl===c)f()});if(c==='atka'||c==='atkb'||c==='atkc'||c==='atkd'||c==='crawlk'){if(Math.random()<.6)H.snd('att',this)}else if(c==='slam')go(.88,()=>H.quake(this,this.k.big===2?4.2:2.8));else if(c==='scream'&&this.kind==='plu')H.snd('swell',this);else if(c==='scream')go(.55,()=>{H.snd('scream',this);const e=this.eye(V());for(let i=0;i<3;i++)H.later(i*.18,()=>this.w.fx?.ring?.(e,3+i*2))});else if(c==='roar')go(.1,()=>H.snd('roar',this));else if(c==='leap')H.snd('leap',this);else if(c==='swell')H.snd('swell',this)}
  // przesunięcie po siatce ze ślizganiem wzdłuż przeszkód
  step_(dx,dz){const n=this.H.nav,p=this.p,ok=(x,z)=>{for(const l of[0,1]){const q=n.id(x,z,l);if(q>=0&&Math.abs(n.h[q]-this.base)<.75&&(n.ok(q)||n.pr[q]&&!n.st[q]&&!n.pb[q]&&this.H.pen(q,this.k.fl)<INF)){this.nb=n.h[q];return true}}return false},go=()=>{this.base=this.nb};if(ok(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz;go();return 3}if(ok(p.x+dx,p.z)){p.x+=dx;go();return 1}if(ok(p.x,p.z+dz)){p.z+=dz;go();return 2}return 0}
  // komórka pod nogami
  cell(){const n=this.H.nav,p=this.p;let b=-1,bd=.8;for(const l of[0,1]){const q=n.id(p.x,p.z,l);if(q<0)continue;const d=Math.abs(n.h[q]-this.base);if(d<bd){bd=d;b=q}}if(b>=0&&n.st[b]&&!this.H.lift[b]||b<0)b=n.cell(_u.set(p.x,this.base,p.z));return b}
  speed(){return this.sp*(!this.boss&&this.dt_>15?Math.min(1.75,1+(this.dt_-15)*.07):1)*(this.buff>0?1.45:1)*(this.H.rage||1)*(this.slow>0?.5:1)}
  // gracz stoi na czymś wysokim (bus, kontener, wagon): zombie podciąga się na krawędź i idzie po wierzchu
  mount(t){const w=this.w,p=this.p,dx=t.p.x-p.x,dz=t.p.z-p.z,h=Math.hypot(dx,dz);if(h<.05)return false;const x=dx/h,z=dz/h,Y=t.p.y+1;if(!w.sees(_u.set(p.x,Y+.2,p.z),t.eye))return false;let k=.2,y=0;for(;k<Math.min(h+.3,3.4);k+=.15){y=w.floorAt(p.x+x*k,Y,p.z+z*k,6,1);if(y>p.y+.75&&y<t.p.y+.6)break;y=0}
    if(!y)return false;if(k>1.85){if(this.H.free(p,_u.set(p.x+x*(k-.9),p.y,p.z+z*(k-.9)),this)){this.tp.copy(_u);this.goal='mnt'}else this.goal='go';return false}
    const hi=y-p.y,A=p.clone(),E=V(p.x+x*Math.max(0,k-.34),0,p.z+z*Math.max(0,k-.34)),B=V(p.x+x*(k+.42),y,p.z+z*(k+.42)),f=this.sp>3.7?1.7:this.sp>1.75?1.25:1,yaw=Math.atan2(-z,x),W=Math.min(.34,.14+Math.max(0,k-.6)*.16);this.v.set(0,0,0);this.play(hi>1.3?'climb':'vault',.12);
    this.act={k:'mnt',t:0,T:(hi/1.9+.65)/f,r:f*(hi>1.3?1.3:1),lv:hi<=1.3,f_:(a,dt)=>{const u=clamp(a.t/a.T),q=this.p;this.yaw+=angDiff(this.yaw,yaw)*Math.min(1,10*dt);if(u<W){const s=u/W;q.x=lerp(A.x,E.x,s);q.z=lerp(A.z,E.z,s)}else if(u<.74){q.x=E.x;q.z=E.z;q.y=lerp(A.y,B.y-.38,(u-W)/(.74-W))}else{const s=smooth((u-.74)/.26);q.x=lerp(E.x,B.x,s);q.z=lerp(E.z,B.z,s);q.y=lerp(B.y-.38,B.y,Math.min(1,s*1.7));if(!a.lv){a.lv=1;this.play('vault',.1)}}},end:()=>{this.p.copy(B);this.base=B.y;this.top=1;this.q=-1;this.cd=Math.min(this.cd,.25)}};return true}
  // marsz po wierzchu: bez siatki, po wysokości podłoża pod nogami; za krawędzią zeskakuje
  topGo(dt){const H=this.H,p=this.p,w=this.w,k=this.k,t=this.tg=H.target(this);if(!t){this.v.multiplyScalar(.8);return}const dx=t.p.x-p.x,dz=t.p.z-p.z,h=Math.hypot(dx,dz)||1,dy=t.p.y-p.y;this.dt_=h;const R=1.35;
    if(h<R&&Math.abs(dy)<1.5&&this.cd<=0&&this.kind!=='wyb'){this.attack(t);return}if(this.kind==='wyb')this.skill(t,h);if(this.act)return;
    const sp=h<k.r+.6&&Math.abs(dy)<1.5?0:this.speed()*(this.flinch>0?.25:1);this.v.x=damp(this.v.x,dx/h*sp+(this.sepx||0)*.4,7,dt);this.v.z=damp(this.v.z,dz/h*sp+(this.sepz||0)*.4,7,dt);this.face(t.p.x,t.p.z,dt,8);
    const nx=p.x+this.v.x*dt,nz=p.z+this.v.z*dt,l=Math.hypot(this.v.x,this.v.z)||1,f=w.floorAt(p.x+this.v.x/l*.25+this.v.x*dt,p.y+.75,p.z+this.v.z/l*.25+this.v.z*dt,8,1);
    if(f<p.y-.8&&dy>-.8){this.v.set(0,0,0);return}p.x=nx;p.z=nz;const g=w.floorAt(p.x,p.y+.75,p.z,8,1);if(g>=p.y-.8){p.y=damp(p.y,g,14,dt);this.base=g;if(H.onNav(p))this.top=0}else{this.top=0;this.q=-1}}
  brain(dt){const H=this.H,n=H.nav,k=this.k,p=this.p,pl=this.g.pl;if(this.slow>0)this.slow-=dt;if(this.top){this.topGo(dt);return}
    if((this.think-=dt)<=0){this.think=rnd(.10,.16)+(this.far?.12:0);this.tg=H.target(this);const t=this.tg;if(!t){this.goal=null;this.v.multiplyScalar(.6)}else{
        const d=_t.copy(t.p).sub(p),h=Math.hypot(d.x,d.z);this.dt_=h;this.far=h>26;const fl=H.flow[k.fl]?.ready?H.flow[k.fl]:H.flow[0];const q=this.q=this.cell();
        if(k.boss)H.boss?.think(this,t,h);else this.skill(t,h);if(this.act||this.air||!this.alive)return;const bg=t.pch&&k.big&&h<5.5&&d.y<4;const up=t.pch>0&&d.y>.9&&d.y<4.3&&!k.big&&!this.crawl&&h<3.8;this.goal='go';if(up&&this.mount(t))return;if(up&&this.goal==='mnt')return;
        const lvl=Math.abs(d.y)<1.3;if(bg){const e=k.r+.55,x=p.x+d.x/h*e,z=p.z+d.z/h*e,f=this.w.floorAt(x,p.y+2.7,z,4,1);if(f>p.y+.9)this.tp.copy(p);else this.tp.copy(t.p);this.goal='hit';this.blk=null}else if(h<(this.crawl?1.6:5.5)&&lvl&&H.free(p,t.p,this)){this.tp.set(t.p.x,t.p.y,t.p.z);this.goal='hit'}
        else if(q>=0&&fl.ready&&fl.d[q]<INF){let c=q,m=q,nx=fl.nxt[c];if(nx<-1){this.goLink(H.links[-2-nx]);return}
          for(let i=0;i<7;i++){nx=fl.nxt[c];if(nx<0||nx===c)break;c=nx;const b=H.what(c,k.fl);if(b==='over'){m=c;if(i>0)break;continue}if(b){if(m===q&&i===0||i<2){this.blk={q:c,b}}break}this.blk=null;if(i<2||H.free(p,n.pos(c,_u),this))m=c;else break}
          n.pos(m,this.tp);this.goal='go'}
        else{this.goal='go';this.tp.copy(t.p)}}
      // zator: kto długo nie rusza z miejsca poza zasięgiem wzroku, wraca do puli i wychodzi gdzie indziej
      }
    const t=this.tg;if(!t){this.v.multiplyScalar(Math.max(0,1-6*dt));return}
    const R=(this.crawl?1.15:k.big===2?3.0:k.big?t.pch?2.7:2.0:1.35)+(k.boss&&!k.big?.35:0);
    if(this.dt_<R+.4&&Math.abs(t.p.y-p.y)<(k.big?t.pch?3.2:2.6:1.5)){const h=Math.hypot(t.p.x-p.x,t.p.z-p.z);if(h<R&&this.cd<=0&&this.kind!=='wyb'){this.attack(t);return}}
    if(this.blk&&this.goal==='go'){if(this.block(dt))return}
    // ruch
    const dx=this.tp.x-p.x,dz=this.tp.z-p.z,l=Math.hypot(dx,dz)||1,min=this.goal==='hit'?k.r+.55:.12;let sp=this.speed();if(this.keep&&this.dt_<this.keep&&this.w.sees(this.eye(_u),t.eye))sp=0;if(l<min)sp=0;if(this.flinch>0)sp*=.25;
    const ax=this.sepx||0,az=this.sepz||0;this.v.x=damp(this.v.x,dx/l*sp+ax,k.big?3.5:7,dt);this.v.z=damp(this.v.z,dz/l*sp+az,k.big?3.5:7,dt);const r=this.step_(this.v.x*dt,this.v.z*dt);if(r===0){this.v.x*=.4;this.v.z*=.4}
    if(sp>.05||l>.3)this.face(this.goal==='hit'?t.p.x:p.x+this.v.x*4+dx*.2,this.goal==='hit'?t.p.z:p.z+this.v.z*4+dz*.2,dt,k.big?4:8);
    {const cq=n.id(p.x,p.z,this.base>1.9?1:0),o=cq>=0&&n.pr[cq]&&!n.st[cq]&&k.fl!==1;if(o&&!this.over&&!k.big&&!this.crawl&&this.sp>1.7&&!this.act){this.play('vault',.1);this.flinch=.45}this.over=o;p.y=damp(p.y,o?H.top(cq):n.hAt(p.x,p.z,this.base),o?10:14,dt)}
    if((this.wc=(this.wc??rnd(1,2))-dt)<=0){this.wc=1;const m=this.anc.distanceTo(p);this.anc.copy(p);if(m<.25&&this.dt_>R+.6&&!this.keep){this.stuck++;if(this.stuck===3){this.tp.set(p.x+rnd(-2,2),p.y,p.z+rnd(-2,2));this.think=.6}if(this.stuck>5&&(this.dt_>14||!this.w.sees(pl.eye,this.eye(_u)))||this.stuck>14)H.recycle(this)}else this.stuck=0}}
  // przeszkoda na drodze: deski, drzwi, ściana albo rzecz do przejścia górą
  block(dt){const H=this.H,b=this.blk,n=H.nav,p=this.p;n.pos(b.q,_u);const h=Math.hypot(_u.x-p.x,_u.z-p.z);if(h>(this.k.big===2?1.9:this.k.big?1.5:1.05))return false;const w=H.what(b.q,this.k.fl);if(!w){this.blk=null;return false}
        if(this.cd<=0){this.smash(b.q,w)}this.v.multiplyScalar(Math.max(0,1-8*dt));this.face(_u.x,_u.z,dt);this.anim(dt);return!this.act?(this.play(this.crawl?'crawl':'idle',.2),false)||true:true}
  smash(q,w){const big=this.k.big;this.act={k:'smash',t:0,T:this.crawl?.9:big?1.6:1.05,h:this.crawl?.40:big?.88:.46,q,w};this.play(this.crawl?'crawlk':big?'slam':this.id%2?'atka':'atkb',.12);this.cd=rnd(.1,.3)}
  attack(t){const k=this.k,q=this.crawl?'crawlk':k.big?'slam':pick(['atka','atkb','atka','atkb','atkc','atkd']),C=Z.clip[q],r=(k.big?1:this.sp>3.7?1.25:1.05)*(q==='atkc'?1.4:q==='atkd'?1.7:1);this.act={k:'atk',t:0,T:C.T/r,h:(q==='atka'?.40:q==='atkb'?.46:q==='slam'?.90:q==='atkc'?.60:q==='atkd'?.85:.41)/r,tg:t,r};this.play(q,.10);this.v.multiplyScalar(.3);if(Math.random()<.6)this.H.snd('att',this)}
  // umiejętności rodzajów
  skill(t,h){const H=this.H,k=this.kind,w=this.w;
    if(k==='wyb'){if(h<2.3&&Math.abs(t.p.y-this.p.y)<2){this.act={k:'swell',t:0,T:.85};this.play('swell',.1);H.snd('swell',this)}}
    else if(k==='krz'){this.keep=9;if(this.ab<=0&&h<30&&H.count>0){this.ab=rnd(11,15);this.act={k:'scream',t:0,T:2.1};this.play('scream',.15)}}
    else if(k==='plu'){this.keep=this.ab>0?6.5:0;if(this.ab<=0&&h>2.4&&h<17&&!this.crawl&&w.sees(this.eye(_u),t.eye)){this.ab=rnd(3.2,4.6);this.act={k:'x',t:0,T:1.0,f_:(a,dt)=>{this.face(t.p.x,t.p.z,dt,7);this.glow=1+a.t*2;if(!a.d&&a.t>.52){a.d=1;const v=t.v||{};H.toss(this,this.at('head',.12,1.60,0,V()),V(t.p.x+(v.x||0)*h/22+rnd(-.35,.35),t.p.y+.5,t.p.z+(v.z||0)*h/22+rnd(-.35,.35)),{k:'spit',v:17})}}};this.play('scream',.12);H.snd('swell',this)}}
    else if(k==='brz'){if(this.ab<=0&&h>3&&h<13&&Math.abs(t.p.y-this.p.y)<1.2&&(h<8||clearLine(this.eye(_u),t.eye))){this.ab=rnd(5,8);this.act={k:'roar1',t:0,T:.5,tg:t};this.play('roar',.10);H.snd('roar',this)}}
    else if((k==='wsp'||this.who&&!this.k.big)&&!this.crawl){if(this.ab<=0&&h>3&&h<(this.who?9:7.5)&&Math.abs(t.p.y-this.p.y)<3.2&&w.sees(this.eye(_u),t.eye)){this.ab=this.who?rnd(5,9):rnd(3,5.5);this.leap(t)}}
    else if(k==='czo'){if(this.ab<=0&&h>5&&h<14&&Math.abs(t.p.y-this.p.y)<1&&clearLine(this.eye(_u),t.eye)){this.ab=rnd(7,11);this.act={k:'roar1',t:0,T:.9,tg:t};this.play('roar',.12);H.snd('roar',this)}}
    this.ab-=.14}
  leap(t,vy=4.2){const dx=t.p.x-this.p.x,dz=t.p.z-this.p.z,h=Math.hypot(dx,dz),dy=t.p.y-this.p.y,g=12,T=clamp(h/8.5,.42,.9);this.air={t:0,T,vx:dx/h*(h-.7)/T,vz:dz/h*(h-.7)/T,vy:dy/T+g*T/2,g,y:this.p.y,tg:t,hit:0};this.play('leap',.08);this.H.snd('leap',this)}
  fly(dt){const a=this.air,p=this.p;a.t+=dt;this.base=this.base<p.y-2.2&&p.y>2.4?3.5:this.base;this.step_(a.vx*dt,a.vz*dt);a.vy-=a.g*dt;a.y+=a.vy*dt;this.anim(dt,Z.clip.leap.T/a.T);p.y=a.y;this.yaw=Math.atan2(-a.vz,a.vx);if(!a.hit&&a.t>a.T*.55&&a.tg.alive&&a.tg.p.distanceTo(p)<1.5*this.sc){a.hit=1;this.deal(a.tg,1.2)}if(a.vy<0){const f=this.w.floorAt(p.x,p.y+.8,p.z,14,1);if(p.y<=f){p.y=this.base=f;this.top=this.H.onNav(p)?0:1;this.air=null;this.cd=.35;this.think=0;this.play(this.gait,.15)}}if(a.t>2.5)this.air=null}
  deal(t,k=1){const d=this.k.dmg*this.dmgK*k*this.H.dk;if(t===this.g.pl){if(this.g.pl.alive&&!this.g.pl.dn){this.H.cur=this;t.hurt(d,this.p,'zom',this);this.H.md?.bitten?.(this,d)}}else if(t.zom){}else t.hurt?.(t.bot?.prof?.hu?d:d*.7,this.p,'zom',this);this.H.snd('hit',this)}
  doAct(dt){const a=this.act,H=this.H,w=this.w,k=this.k,p=this.p;a.t+=dt;this.v.multiplyScalar(Math.max(0,1-7*dt));
    if(a.k==='rise'){this.up=Math.min(0,-1.5*this.sc*(1-smooth(clamp(a.t/(a.T*.55)))));if(a.t>.5)this.under=0;if(a.t<a.T*.6&&Math.random()<dt*16)w.fx?.dust(p,[.34,.28,.22],1,.5)}
    else if(a.k==='atk'){const t=a.tg;if(a.t<a.h)this.face(t.p.x,t.p.z,dt,6);if(!a.d&&a.t>=a.h){a.d=1;const h=Math.hypot(t.p.x-p.x,t.p.z-p.z),R=(this.crawl?1.45:k.big===2?3.7:k.big?2.6:1.75)+(k.boss&&!k.big?.4:0),f=Math.abs(angDiff(this.yaw,Math.atan2(-(t.p.z-p.z),t.p.x-p.x)));if(k.big)H.quake(this,k.big===2?4.2:2.8);else if(t.alive&&h<R&&f<1.0&&Math.abs(t.p.y-p.y)<1.7&&w.sees(this.eye(_u),t.eye))this.deal(t);else if(Math.random()<.5)H.snd('miss',this)}if(a.t>=a.T)this.cd=k.big?rnd(.5,1):this.sp>3.7?rnd(.05,.3):rnd(.15,.6)}
    else if(a.k==='smash'){if(!a.d&&a.t>=a.h){a.d=1;H.bash(this,a.q,a.w)}}
    else if(a.k==='swell'){this.glow=1+a.t*2.2;if(a.t>=a.T){this.explode();return}}
    else if(a.k==='scream'){if(!a.d&&a.t>.55){a.d=1;H.scream(this)}}
    else if(a.k==='roar1'){this.face(a.tg.p.x,a.tg.p.z,dt,5);if(a.t>=a.T){this.act={k:'charge',t:0,T:k.ram?1.15:2.2,yaw:this.yaw};this.play('charge',.12);return}}
    else if(a.k==='charge'){const s=k.ram?11.5:k.big===2?8.2:6.6,dx=Math.cos(a.yaw)*s,dz=-Math.sin(a.yaw)*s;const r=this.step_(dx*dt,dz*dt);this.v.set(dx,0,dz);p.y=damp(p.y,H.nav.hAt(p.x,p.z,this.base),14,dt);if((a.f=(a.f||0)-dt)<=0){a.f=k.ram?.09:.24;if(!k.ram||(a.sn=!a.sn))H.stomp(this);if(r!==3)a.st=(a.st||0)+1;H.ram(this,a)}for(const t of H.foes())if(t.alive&&!t.dn&&!(a.h_||=new Set()).has(t)&&t.p.distanceTo(p)<1.1+k.r){a.h_.add(t);if(k.ram){H.wbij?.(t,V(dx/s,0,dz/s),this);this.act={k:'stag',t:0,T:.45};this.play('stag',.12);return}this.deal(t,1.1);H.knock(t,dx*.9,3.4,dz*.9)}if(a.st>(k.ram?7:2)||a.t>=a.T){this.act={k:'stag',t:0,T:a.st>2?1.3:.5};this.play('stag',.12);return}this.anim(dt);return}
    else if(a.f_)a.f_(a,dt);
    if(this.act!==a)return;this.anim(dt,a.r||1);if(a.t>=a.T){const e=a.end;this.act=null;this.play(this.gait,.18);this.think=0;e?.()}}
  // --- przejścia: okno z deskami, wspinaczka po ścianie, niski otwór ---
  goLink(l){const n=this.H.nav;n.pos(l.a,_u);const p=this.p,h=Math.hypot(_u.x-p.x,_u.z-p.z);if(h>.75){this.tp.copy(_u);this.goal='go';this.blk=null;return}this.link=l;this.lt=0;this.ls=0;this.lp=p.clone();this.v.set(0,0,0);if(l.k==='bar')this.ls=l.bar.n>0?0:1}
  doLink(dt){const l=this.link,H=this.H,p=this.p,n=H.nav,A=n.pos(l.a,_t),yaw=l.yaw;this.lt+=dt;this.yaw+=angDiff(this.yaw,yaw)*Math.min(1,10*dt);
    if(l.k==='bar'&&this.ls===0){const b=l.bar;p.x=damp(p.x,A.x,6,dt);p.z=damp(p.z,A.z,6,dt);if(b.n<=0){this.ls=1;this.lt=0;return}if(this.act)return;this.play(this.crawl?'crawlk':'bash',.15);this.anim(dt,1+(this.buff>0?.3:0));const T=(this.k.big?.7:1.35)/(this.H.rage>1?1.4:1);if((this.bT=(this.bT||0)+dt)>T){this.bT=0;H.bars.rip(b,this.k.big?3:1)}
      // przez szpary sięga gracza, który stoi tuż przy oknie
      const t=this.tg=H.target(this);if(t&&t.p.distanceTo(p)<1.75&&this.cd<=0){this.cd=1.6;this.deal(t,.6)}return}
    const B=n.pos(l.b,_u).clone(),T=l.k==='climb'?l.T:l.k==='crawl'?l.T:(this.sp>3.7?.62:.95)*(this.k.big?1.4:1),u=clamp(this.lt/T);
    if(l.k==='bar'){const x=smooth(u);p.x=lerp(A.x,B.x,x);p.z=lerp(A.z,B.z,x);const top=l.bar.y+(this.crawl?.12:.02);p.y=lerp(A.y,B.y,x)+Math.sin(Math.PI*u)*0;this.up=Math.max(0,Math.sin(Math.PI*clamp(u*1.05)))*(top-Math.min(A.y,B.y))*(this.crawl?1:.62);if(this.lt<=dt*1.5)this.play(this.crawl?'crawl':'vault',.12);this.anim(dt,this.crawl?1.6:Z.clip.vault.T/T)}
    else if(l.k==='crawl'){if(this.lt<=dt*1.5)this.play('crawl',.15);p.x=lerp(A.x,B.x,u);p.z=lerp(A.z,B.z,u);p.y=lerp(A.y,B.y,u);this.anim(dt,1.6)}
    else{const v=.16,o=1-.12;if(u<v){const k=u/v;p.x=lerp(A.x,l.x,k);p.z=lerp(A.z,l.z,k);p.y=A.y;if(this.lt<=dt*1.5)this.play('climb',.15)}else if(u<o){p.x=l.x;p.z=l.z;p.y=lerp(A.y,B.y-.35,(u-v)/(o-v))}else{const k=smooth((u-o)/(1-o));p.x=lerp(l.x,B.x,k);p.z=lerp(l.z,B.z,k);p.y=lerp(B.y-.35,B.y,Math.min(1,k*1.6));if(!this.lv){this.lv=1;this.play('vault',.1)}}this.anim(dt,B.y>A.y?1.5:1.2)}
    if(u>=1){this.up=0;p.copy(B);this.base=B.y;this.link=null;this.lv=0;this.q=-1;this.think=0;this.anc.copy(p);this.play(this.gait,.18)}}
}
// numery animacji w migawkach
export const CL=['idle','walk','walkb','jog','run','heavy','glide','charge','crawl','climb','atka','atkb','bash','crawlk','slam','throw','leap','vault','rise','scream','roar','swell','shock','hitf','hitl','hitr','stag','eat','walkc','walkd','jogb','atkc','atkd','wstaje'];
const TINT=[[1,1,1],[1.15,.85,.7],[.7,.95,.75],[.65,.72,.95],[1.1,1.05,.75],[.6,.6,.62],[1.05,.7,.85],[.85,.85,.85]];
// ---------------------------------------------------------------- horda
export class Horde{
  constructor(g,o={}){this.g=g;const w=this.w=g.w;this.nav=w.nav;this.md=o.md;this.models=o.models||ZK.zw.m;this.free_=[];this.L=[];this.flow=[new Flow(this,0)];this.links=[];this.lin=new Map();this.lift=new Uint8Array(this.nav.N*2);this.tops=new Map();this.dc=new Map();this.r=new ZRend(w,g.rend,o.cap||72);this.tasks=[];this.zones=[];this.dk=1;this.snT=0;this.rage=1;this.q_=0;this.fi=0;this.bars=null;this.sent=[];this.proj=[];this.lure=null;for(const d of w.doors)this.door(d);
    const G=new THREE.IcosahedronGeometry(.5,1),n=G.attributes.position.count;this.rock=new THREE.InstancedMesh(G,new THREE.MeshStandardMaterial({color:0x5a544c,roughness:.9}),12);this.rock.count=0;this.rock.frustumCulled=false;this.rock.layers.set(2);w.scene.add(this.rock);this.pla=new Plamy(w.scene)}
  door(d){const n=this.nav,m=d.p.W/2,x=d.ax==='x'?d.x+m:d.x,z=d.ax==='x'?d.z:d.z+m;for(const o of[-.25,.25]){const q=n.id(d.ax==='x'?x+o:x,d.ax==='x'?z:z+o,d.y>3?1:0);if(q>=0)this.dc.set(q,d)}}
  addLink(l){const i=this.links.length;l.i=i;this.links.push(l);(this.lin.get(l.b)||this.lin.set(l.b,[]).get(l.b)).push(i);return l}
  get count(){let n=0;for(const z of this.L)if(z.alive)n++;return n}
  // --- opłata za wejście na komórkę: 0 wolna, INF nie do przejścia ---
  pen(q,m){const n=this.nav;if(n.pb[q]&&this.lock?.[q])return INF;if(!(n.pb[q]|n.pr[q])){if(n.st[q]&&!this.lift[q])return INF;const d=this.dc.get(q);return d&&!d.broken&&Math.abs(d.to)<.2?20:0}if(n.st[q])return INF;let c=0;if(n.pb[q]){if(n.hole[q])return INF;for(const p of n.cellP.get(q)||[]){if(p.ax==='y'||p.alive<=0||!n.blocks(p,q))continue;if(p.column||p.keepz||this.w.solidW)return INF;const k=p.m==='drywall'?130:p.m==='wood'?230:m===1?(p.m==='brick'?90:p.m==='metal'?110:190):INF;if(k===INF)return INF;c=Math.max(c,k)}}if(n.pr[q]){const t=this.top(q)-n.h[q];if(m===1)c+=24;else if(t>1.7)return INF;else c+=18+t*22|0}return c}
  // co stoi na drodze: '' nic, 'door' drzwi, 'wall' ściana, 'over' rzecz, przez którą się przechodzi
  what(q,m){const n=this.nav;if(n.pb[q]&&!n.hole[q])return'wall';if(n.pr[q])return m===1?'prop':'over';const d=this.dc.get(q);return d&&!d.broken&&Math.abs(d.to)<.2?'door':''}
  // wysokość wierzchu przedmiotu na komórce, liczona raz i pamiętana, dopóki nic się tam nie zmieni
  top(q){const n=this.nav,c=this.tops.get(q),v=n.pr[q];if(c&&c[0]===v)return c[1];const h=this.w.ray(_a.set(n.X(q),n.h[q]+3.3,n.Z(q)),DN,3.4,GRP.qSight),y=h?Math.max(n.h[q],h.point.y):n.h[q];this.tops.set(q,[v,y]);return y}
  // prosta droga po siatce bez przeszkód
  free(a,b,z){const n=this.nav,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),k=Math.ceil(l/.3);let y=z?z.base:a.y;for(let i=1;i<=k;i++){const x=a.x+dx*i/k,zz=a.z+dz*i/k;let f=0;for(const l of[0,1]){const q=n.id(x,zz,l);if(q>=0&&Math.abs(n.h[q]-y)<.5&&n.ok(q)&&!this.dc.has(q)){y=n.h[q];f=1;break}}if(!f)return false}return Math.abs(y-b.y)<1.2}
  foes(){const o=this.g.pl.team===0?[this.g.pl]:[];for(const e of this.g.ai.list)if(e.team===0&&e.alive)o.push(e.T);return o}
  target(z){let b=null,bs=1e9;for(const t of this.tl||(this.tl=this.foes())){if(!t.alive||t.dn||t.zsafe)continue;const d=t.p.distanceTo(z.p)+Math.abs(t.p.y-z.p.y)*3-(z.kind==='low'?this.alone(t)*1.6:0)-(t===z.tg?2:0);if(d<bs){bs=d;b=t}}if(this.lure&&this.lure.t>0&&!z.boss){const d=this.lure.p.distanceTo(z.p);if(d<this.lure.r)return this.lure}return b}
  alone(t){let d=20;for(const o of this.tl)if(o!==t&&o.alive)d=Math.min(d,o.p.distanceTo(t.p));return d}
  // --- pula ---
  spawn(kind,p,o){const z=this.free_.pop()||new Zombie(this);z.gone=0;z.mir=0;z.who=null;z.top=0;z.hid=false;z.pop=0;z.open=0;z.keep=0;z.blk=null;z.over=null;z.dl=null;z.byBoom=null;z.fall=0;z.slow=0;z.spin=0;z.flinch=0;z.bT=0;z.lv=0;z.spawn(kind,p,o);this.L.push(z);this.g.ai.list.push(z);this.md?.spawned?.(z);return z}
  drop(z){const i=this.g.ai.list.indexOf(z);if(i>=0)this.g.ai.list.splice(i,1);const j=this.L.indexOf(z);if(j>=0)this.L.splice(j,1);z.on_(false);z.body.setTranslation({x:0,y:-40,z:0},true);z.alive=false;this.free_.push(z)}
  recycle(z){if(z.boss){const s=this.md?.spot?.(z);if(s){z.p.set(...s);z.base=s[1];z.q=-1;z.stuck=0;z.link=null}return}this.md?.back?.(z);z.gone=1}
  died(z,o){const i=this.g.ai.list.indexOf(z);if(i>=0)this.g.ai.list.splice(i,1);this.md?.killed(z,o);if(z.boss)this.boss?.dead(z)}
  clear(){for(const z of[...this.L])this.drop(z)}
  later(t,f){this.tasks.push([this.w.time+t,f])}
  // --- wspólne skutki ---
  snd(k,z){const p=z.eye?z.eye(V()):z;if(k==='groan'||k==='growl'){if(p.distanceTo(this.g.pl.p)>26)return;this.snT=rnd(.18,.5)}this.w.audio?.zom?.(p,k,z.sc||1)}
  burst(p,k,c){const fx=this.w.fx;if(!fx)return;const n=Math.min(26,Math.round(12*k));for(let i=0;i<n;i++)fx.add(p,V(rnd(-1,1),rnd(-.3,1.3),rnd(-1,1)).multiplyScalar(rnd(1,3.6)*Math.sqrt(k)),{life:rnd(.35,.9),s0:rnd(.03,.07)*k,s1:rnd(.10,.24)*k,c,a:.75,drag:2.2,g:6});for(let i=0;i<n/3;i++)fx.add(p,V(rnd(-1,1),rnd(0,1.6),rnd(-1,1)).multiplyScalar(2.4*k),{ty:7,life:rnd(.5,1),s0:rnd(.02,.05)*k,s1:.01,c,a:1,g:9,drag:.6,sp:2});this.w.audio?.zom?.(p,'splat')}
  pool(p,r,t,dmg,by){if(this.zones.length>10)this.zones.shift();const h=this.w.ray(V(p.x,p.y+.6,p.z),DN,9,GRP.qSolid,c=>this.w.cols.get(c.handle)?.t!=='prop'),f=h?h.point.y:this.w.floorAt(p.x,p.y+.6,p.z);if(f<-50)return;this.zones.push({p:V(p.x,f+.03,p.z),r,t,T:t,dmg,by,c:0,no:h&&h.normal.y>.5?h.normal.clone():null});if(!this.guest)this.nt?.pool(p,r,t,dmg)}
  stomp(z){const d=z.p.distanceTo(this.g.pl.p);this.w.shake=Math.max(this.w.shake,clamp(.5-d/40)*(z.k.big===2?1:.5));this.w.audio?.zom?.(z.p,'stomp',z.sc)}
  quake(z,r){const p=z.at('handR',0,1,0,V());p.x=z.p.x+Math.cos(z.yaw)*1.5*z.sc*.8;p.z=z.p.z-Math.sin(z.yaw)*1.5*z.sc*.8;p.y=z.p.y;this.stomp(z);this.w.fx?.dust(p,[.52,.48,.42],10,1.5);this.w.fx?.ring?.(p,r);if(z.rem)return;for(const t of this.tl||this.foes())if(t.alive&&!t.dn&&(t.pch?Math.hypot(t.p.x-p.x,t.p.z-p.z):t.p.distanceTo(p))<r&&Math.abs(t.p.y-p.y)<(t.pch?3.2:1.6)){const k=1-t.p.distanceTo(p)/r*.5;z.deal(t,k);const d=t.p.clone().sub(p).setY(0).normalize();this.knock(t,d.x*6*k,3*k,d.z*6*k)}
    this.smashAt(V(p.x,p.y+1,p.z),r*.42,700,V(Math.cos(z.yaw),0,-Math.sin(z.yaw)));for(const o of[...this.w.props])if(o.alive&&o.hp<1e6&&Math.hypot(o.x-p.x,o.z-p.z)<r*.6&&Math.abs(o.y-p.y)<2)this.w.hurtProp(o,300,V(o.x,o.y+.5,o.z),V(Math.cos(z.yaw),.3,-Math.sin(z.yaw)))}
  knock(t,x,y,z){if(t===this.g.pl){t.v.x+=x;t.v.y+=y;t.v.z+=z;t.gr=false}else if(t.bot?.prof?.hu)this.nt?.knock(t.bot,x,y,z)}
  // wybicie dziury w ścianach wokół punktu
  smashAt(p,r,amt,dir){for(const q of this.w.panels){if(q.alive<=0||q.ax==='y'||q.group||q.keepz||Math.abs(q.cx-p.x)+Math.abs(q.cz-p.z)>5)continue;const l=q.loc(p);if(Math.abs(l[2])>r+.4||l[0]<-r||l[0]>q.W+r||l[1]<-r||l[1]>q.H+r)continue;const o=q.hit(clamp(l[0],0,q.W),clamp(l[1],0,q.H),r,amt,dir.clone(),Math.sign(l[2])||1,1);if(o.length)this.w.spawnCells(q,o,1)}}
  ram(z,a){this.smashAt(V(z.p.x+Math.cos(z.yaw)*.9,z.p.y+1.1,z.p.z-Math.sin(z.yaw)*.9),1.0*z.sc*.8,2600,V(Math.cos(z.yaw),.1,-Math.sin(z.yaw)));for(const o of[...this.w.props])if(o.alive&&o.hp<1e6&&!o.o.obj&&Math.hypot(o.x-z.p.x,o.z-z.p.z)<1.6+z.k.r&&Math.abs(o.y-z.p.y)<2)this.w.hurtProp(o,420,V(o.x,o.y+.6,o.z),V(Math.cos(z.yaw),.3,-Math.sin(z.yaw)))}
  // uderzenie zombie w przeszkodę
  bash(z,q,k){const n=this.nav,w=this.w,p=n.pos(q,V()),dir=V(Math.cos(z.yaw),0,-Math.sin(z.yaw)),big=z.k.big||z.k.ram;if(k==='door'){const d=this.dc.get(q);if(!d||d.broken)return;d.zh=(d.zh??(d.mat==='metal'?10:5))-(big?5:1);w.audio?.zom?.(p,'plank');w.fx?.puff(V(p.x,p.y+1.2,p.z),dir,[.45,.36,.26],1);if(d.zh<=0)w.dropDoor(d);else{const o=d.p.hit(rnd(.2,d.p.W-.2),rnd(.6,1.6),.16,60,dir.clone(),1,.7);if(o.length)w.spawnCells(d.p,o,.6)}return}
    if(k==='wall'){for(const c of n.cellP.get(q)||[]){if(c.ax==='y'||c.alive<=0)continue;for(const y of big?[.5,1.2,1.9]:[rnd(.3,1),rnd(1,1.7)]){const l=c.loc(V(p.x,z.p.y+y,p.z)),o=c.hit(clamp(l[0],0,c.W),clamp(l[1],0,c.H),big?.8:.42,big?2200:c.m==='drywall'?60:46,dir.clone(),Math.sign(l[2])||1,.8);if(o.length)w.spawnCells(c,o,.8)}}w.audio?.zom?.(p,'plank');return}
    for(const o of[...w.props])if(o.alive&&o.hp<1e6&&Math.hypot(o.x-p.x,o.z-p.z)<1.7)w.hurtProp(o,big?400:40,V(o.x,o.y+.6,o.z),dir)}
  scream(z){this.snd('scream',z);this.w.shake=Math.max(this.w.shake,clamp(.6-z.p.distanceTo(this.g.pl.p)/40));for(const x of this.L)if(x.alive&&x!==z&&x.p.distanceTo(z.p)<26){x.buff=8;if(x.sp<2.2&&!x.crawl&&!x.k.big){x.sp=rnd(2.4,3.2);x.loop()}}this.md?.call?.(z,3+(Math.random()*2|0));const e=z.eye(V());for(let i=0;i<3;i++)this.later(i*.18,()=>this.w.fx?.ring?.(e,3+i*2))}
  // --- pociski: głaz i plwocina ---
  toss(z,p,t,o){const d=t.clone().sub(p),h=Math.hypot(d.x,d.z),g=o.g||9.8,T=clamp(h/(o.v||13),.5,2);const b={p:p.clone(),v:V(d.x/T,d.y/T+g*T/2,d.z/T),g,k:o.k,s:o.s||.5,z,t:0,r:rnd(6)};this.proj.push(b);this.nt?.toss(b)}
  projs(dt){const w=this.w,m=this.rock;let n=0;for(let i=this.proj.length-1;i>=0;i--){const b=this.proj[i];b.t+=dt;b.v.y-=b.g*dt;const l=b.v.length()*dt,d=b.v.clone().normalize(),h=w.ray(b.p,d,l+.2,GRP.qSolid);let hit=h?h.point:null;for(const t of this.tl)if(!hit&&t.alive&&_a.set(t.p.x,clamp(b.p.y,t.p.y+.3,t.p.y+1.6),t.p.z).distanceTo(b.p)<.8)hit=b.p.clone();b.p.addScaledVector(b.v,dt);if(b.k==='spit'){if(Math.random()<dt*60)w.fx?.add(b.p,V(rnd(-.4,.4),rnd(-.2,.5),rnd(-.4,.4)),{ty:1,life:rnd(.2,.5),s0:.16,s1:.05,c:[1.1,2.9,.30],a:.8})}else if(n<12){_e.set(b.t*5,b.r,b.t*3);m.setMatrixAt(n++,_M.compose(b.p,_Q.setFromEuler(_e),_a.setScalar(b.s)))}if(hit||b.t>5){this.proj.splice(i,1);if(hit){if(this.guest){if(b.k==='spit')this.burst(hit,1,[.34,.72,.08])}else if(b.k==='spit'){this.burst(hit,1,[.34,.72,.08]);/* kwas ze ściany spływa na podłogę przed nią */if(h&&h.normal.y<.5)hit=hit.clone().addScaledVector(h.normal,.5);const Q=b.pl||[1.8,6,12];this.pool(hit,Q[0],Q[1],Q[2],b.z?.src||b.z);for(const t of this.tl)if(t.alive&&!t.dn&&t.p.distanceTo(hit)<1.9)b.z.deal(t,.5)}else{w.explode(hit.addScaledVector(d,-.1),'zrock',b.z)}}}}m.count=n;m.visible=n>0;if(n)m.instanceMatrix.needsUpdate=true}
  // --- krok: pola marszu na raty, odpychanie, strefy ---
  update(dt){const g=this.g,n=this.nav;this.snT-=dt;this.tl=this.foes();for(const t of this.tl)if(t!==this.g.pl||t.gr)t.pch=this.perch(t);if(this.lure&&(this.lure.t-=dt)<=0)this.lure=null;for(let i=this.tasks.length-1;i>=0;i--)if(this.tasks[i][0]<=this.w.time){const f=this.tasks[i][1];this.tasks.splice(i,1);f()}
    if(!this.guest){let use=0;for(const z of this.L)if(z.alive)use|=1<<z.k.fl;for(const m of[1,2,3])if(use>>m&1&&!this.flow[m])this.flow[m]=new Flow(this,m);const F=this.cf,b=g.rend.q.shadow>1024?1500:900;if(F?.on){F.step(b)}else{let o=null;for(let i=1;i<=4;i++){const f=this.flow[(this.fi+i)%4];if(f&&(f.mode===0||use>>f.mode&1)&&this.w.time-f.t>(f.ready?.28:0)){o=f;this.fi=(this.fi+i)%4;break}}if(o){const s=[];for(const t of this.tl)if(t.alive&&!t.dn&&!t.zsafe){const r=t.pch?this.ring(t.p):null;if(r?.length)s.push(...r);else s.push([this.near_(t.p),0])}if(this.lure)s.push([n.cell(this.lure.p),0]);if(s.length){o.t=this.w.time;o.begin(s);this.cf=o;o.step(b)}}}
      this.push(dt)}
    for(let i=this.L.length-1;i>=0;i--)if(this.L[i].gone)this.drop(this.L[i]);
    for(const z of this.L)if(!z.alive)z.update(dt);
    this.boss?.update(dt);this.projs(dt);const pl=g.pl;for(let i=this.zones.length-1;i>=0;i--){const q=this.zones[i];if((q.t-=dt)<=0){this.zones.splice(i,1);continue}if(Math.random()<dt*9)this.w.fx?.add(V(q.p.x+rnd(-q.r,q.r)*.7,q.p.y+.05,q.p.z+rnd(-q.r,q.r)*.7),V(rnd(-.2,.2),rnd(.2,.7),rnd(-.2,.2)),{life:rnd(.8,1.6),s0:.12,s1:rnd(.4,.8),c:q.col||[.42,.60,.10],a:.28,drag:1.4});if((q.c-=dt)<=0){q.c=.5;for(const t of this.tl)if(t.alive&&!t.dn&&Math.hypot(t.p.x-q.p.x,t.p.z-q.p.z)<q.r&&Math.abs(t.p.y-q.p.y)<1.2)t===pl?pl.hurt(q.dmg*.5*this.dk,null,'acid',q.by):this.guest||t.bot?.prof?.hu||(t.hurt(q.dmg*.4,q.p,'acid',q.by||null),q.by==='player'&&g.onHit(!t.alive,false))}}this.pla.draw(this.zones)}
  // czy pod nogami jest siatka marszu; jeśli nie, ktoś stoi na przedmiocie
  onNav(p){const n=this.nav;for(const l of[0,1]){const q=n.id(p.x,p.z,l);if(q>=0&&Math.abs(n.h[q]-p.y)<.6&&!n.st[q])return true}return false}
  perch(t){const p=t.p,n=this.nav;for(const[x,z]of[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]])for(const l of[0,1]){const q=n.id(p.x+x,p.z+z,l);if(q>=0&&n.ok(q)&&Math.abs(n.h[q]-p.y)<(x||z?.45:.9))return 0}return 1}
  // komórki dookoła przedmiotu, na którym ktoś stoi: stamtąd da się na niego wejść
  ring(p){const n=this.nav,o=[];for(let a=0;a<16;a++){const c=Math.cos(a*.3927),s=Math.sin(a*.3927);for(let r=.5;r<4.2;r+=.4){let f=-1;for(const l of[0,1]){const q=n.id(p.x+c*r,p.z+s*r,l);if(q>=0&&n.ok(q)&&p.y-n.h[q]>.7&&p.y-n.h[q]<4.3)f=q}if(f>=0){o.push([f,r*10|0]);break}}}return o}
  near_(p){let q=this.nav.cell(p);if(q<0){const f=this.w.floorAt(p.x,p.y+.3,p.z,20);q=this.nav.cell(_a.set(p.x,f,p.z));if(q<0)for(let r=1;r<9&&q<0;r+=2)for(let a=0;a<8&&q<0;a++)q=this.nav.cell(_a.set(p.x+Math.cos(a*.785)*r,f,p.z+Math.sin(a*.785)*r))}return q}
  push(dt){const L=this.L,N=L.length;for(const z of L)z.sepx=z.sepz=0;for(let i=0;i<N;i++){const a=L[i];if(!a.alive||a.link||a.air)continue;for(let j=i+1;j<N;j++){const b=L[j];if(!b.alive||b.link||b.air)continue;const dx=b.p.x-a.p.x,dz=b.p.z-a.p.z,R=a.k.r+b.k.r+.10,d2=dx*dx+dz*dz;if(d2>R*R||Math.abs(a.p.y-b.p.y)>1.2)continue;const d=Math.sqrt(d2)||.01,f=(R-d)/R*5,wa=a.k.big?.15:1,wb=b.k.big?.15:1,ux=d2<1e-4?rnd(-1,1):dx/d,uz=d2<1e-4?rnd(-1,1):dz/d;a.sepx-=ux*f*wa*(b.k.big?1.8:1);a.sepz-=uz*f*wa*(b.k.big?1.8:1);b.sepx+=ux*f*wb*(a.k.big?1.8:1);b.sepz+=uz*f*wb*(a.k.big?1.8:1)}
      // ciało gracza też odpycha
      for(const t of this.nt?this.tl:[this.g.pl]){const p=t.p,dx=a.p.x-p.x,dz=a.p.z-p.z,d=Math.hypot(dx,dz),R=a.k.r+.34;if(d<R&&Math.abs(a.p.y-p.y)<1.4&&d>.01){a.sepx+=dx/d*(R-d)*9;a.sepz+=dz/d*(R-d)*9}}}}
  frame(cam){this.r.frame(this.L,cam)}
  end(){this.clear();for(const z of this.free_){this.w.rw.removeRigidBody(z.body);for(const c of[z.cH,z.cT,z.cL,...z.weak])this.w.cols.delete(c.handle)}this.free_=[];this.pla.end();this.rock.removeFromParent();this.rock.geometry.dispose();this.rock.material.dispose();this.r.end();this.bars?.end()}
}
const _a=V(),DN=V(0,-1,0),_M=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_e=new THREE.Euler();
