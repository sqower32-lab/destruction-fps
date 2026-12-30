// Apokalipsa we wspólnej grze. Gospodarz prowadzi hordę, fale, bossów, deski i wydarzenia, a każdy gracz swój ruch, zdrowie, punkty i broń.
// Zombie jadą w migawkach (12 bajtów na sztukę), a wszystko, co musi dojść na pewno, w kolejce zdarzeń.
import * as THREE from 'three';
import {ZK,KIDS,CL} from './zombie.js';
import {POW} from './zstuff.js';
import {BN} from './zboss.js';
import {WEAPONS} from './config.js';
import {CK} from './zclass.js';
import {clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),r2=v=>Math.round(v*100)/100,num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):0,at=(e,i)=>V(num(e[i],-600,600),num(e[i+1],-60,300),num(e[i+2],-600,600)),TAU=Math.PI*2,S1=50,CI=Object.fromEntries(CL.map((c,i)=>[c,i])),PT=['torso','head','legs'];
export class ZNet{
  constructor(Z,N){this.Z=Z;this.N=N;this.g=Z.g;this.w=Z.w;this.L=N.L;this.on=0;this.Z_=new Map();this.dead=new Map();this.nm=new Map();this.hits=new Map();this.tk=0;this.ht=0;this.yt=0;this.hv=0}
  get host(){return this.N.role==='host'}
  get guest(){return this.N.role==='guest'}
  // chwila, którą gość właśnie odtwarza
  get now(){return this.N.when(this.N.hostId)}
  send(...e){if(this.on)this.L.send(e)}
  id(b){return b?b.me?this.N.pid:b.pid??-1:-1}
  prof(i){return this.N.prof(i)||null}
  own(b){return b&&(b.me||this.host&&!b.hu)}
  // sprawca w obrażeniach: postać gracza albo sama jego karta, gdy właśnie nie żyje
  src(b){return b?.e||(b?{prof:b,team:0}:null)}
  begin(){this.on=1;this.me()}
  // cudza postać: ugryzienia idą do jej właściciela
  pup(e){e.T.hurt=(d,from,kind,src)=>{if(this.host&&d>0)this.send('Zd',e.prof.pid,r2(d),typeof kind==='string'?kind:'zom',from?r2(from.x):0,from?r2(from.z):0,this.id(src?.who||src?.prof||null))}}
  // ================= Zarażenie: kto zmienił stronę, kto kogo dopadł, czas rundy =================
  sick(b,f){if(this.host)this.send('ZI',this.id(b),f||0)}
  info(t){if(this.host)this.send('ZJ',this.Z.on?1:0,r2(t))}
  last(b){if(this.host)this.send('ZL',this.id(b))}
  tag(z,b){if(this.host)this.send('ZO',z.id,this.id(b))}
  // klasa zarażonego, plwocina Pluwacza i kamuflaż ocalałego
  cls(b){this.send('ZK',this.id(b),CK.indexOf(b.cls))}
  spit(p,v){this.send('ZS',r2(p.x),r2(p.y),r2(p.z),r2(v.x),r2(v.y),r2(v.z))}
  wbij(b,d){this.send('ZV',this.id(b),r2(d.x),r2(d.z))}
  cam(on){this.send('ZH',this.N.pid,on?1:0)}
  got(k,v){this.send('ZC',this.id(k),this.id(v))}
  knock(e,x,y,z){if(this.host)this.send('Zn',e.prof.pid,r2(x),r2(y),r2(z))}
  // ================= migawka hordy =================
  out_(pack){const Z=this.Z,L=Z.H.L.filter(z=>z.alive&&!z.mir),o=[pack(L.length*12,w=>{for(const z of L){w.u16(z.id);w.i16(z.p.x*S1);w.i16((z.p.y+z.up)*S1);w.i16(z.p.z*S1);w.u8(((z.yaw%TAU+TAU)%TAU)/TAU*256);w.u8(CI[z.cl]??0);w.u8(KIDS.indexOf(z.kind)|(z.cut&1?16:0)|(z.cut&2?32:0)|(z.cut&4?64:0)|(z.cut&24?128:0));w.u8((z.crawl?1:0)|(z.hid?2:0)|(z.frz>0?4:0)|(z.brn>0?8:0)|(z.shk>0?16:0)|(z.open?32:0))}})];
    if((this.tk=(this.tk+1)%6)===0){const Q=Z.quest,X=Z.exit;o.push([Z.wave,Z.st_==='run'?1:0,Z.left||0,Math.round(Math.max(0,Z.bt)*10),Z.boss.list.map(z=>[z.id,Math.max(1,Math.round(z.hp/z.max*1000)),z.fz||1,z.wh.reduce((a,x,i)=>a|(x>0)<<i,0)]),Q?[Q.i,Q.c]:0,X.on?[X.st,Math.round(X.t*10)]:0])}return o}
  in_(s,t,open){if(!Array.isArray(s))return;const Z=this.Z,H=Z.H;if(typeof s[0]==='string'){const r=open(s[0]),T=this.w.time;while(r.left>=12){const id=r.u16(),p=r.v(),yaw=r.u8()/256*TAU,c=r.u8(),kc=r.u8(),f=r.u8();let z=this.Z_.get(id);if(z&&(!z.alive||z.id!==id)){this.Z_.delete(id);z=null}if(!z){if(this.dead.get(id)>T)continue;z=this.make(id,KIDS[kc&15],p,yaw);if(!z)continue}z.seen_=t;const b=z.buf;if(b.length&&b[b.length-1].t>=t)continue;b.push({t,x:p.x,y:p.y,z:p.z,yaw,c,f,cut:(kc&16?1:0)|(kc&32?2:0)|(kc&64?4:0)|(kc&128?24:0)});if(b.length>12)b.shift()}
      // kogo nie ma w migawkach przez ponad sekundę, ten zniknął po cichu: utknął i wyszedł gdzie indziej
      for(const[id,z]of this.Z_)if(!z.alive)this.Z_.delete(id);else if(t-z.seen_>1300){z.gone=1;this.Z_.delete(id)}
      if(this.dead.size>200)for(const[id,u]of this.dead)if(u<T)this.dead.delete(id)}
    if(Array.isArray(s[1]))this.state(s[1])}
  make(id,kind,p,yaw){const Z=this.Z;if(!ZK[kind]||Z.H.L.length>70)return null;const z=Z.H.spawn(kind,p,{id,rem:1,yaw,hp:Z.hpOf(kind)});z.buf=[];z.up=0;this.Z_.set(id,z);{const b=Z.nme?.get(id);if(b){z.who=b;z.name=b.name}}if(z.boss){z.max=1000;z.hp=1000;z.fz=1;z.name=this.nm.get(id)||BN[kind][0];Z.boss.list.push(z);this.g.ui.banner(z.name,BN[kind][1]);this.w.shake=Math.max(this.w.shake,.6)}return z}
  state(a){const Z=this.Z;Z.left=num(a[2],0,999)|0;if(Z.st_==='break'&&!a[1])Z.bt=num(a[3],0,600)/10;
    // zgubiony początek albo koniec fali wyrównuje się po chwili
    if(a[0]!==Z.wave||!!a[1]!==(Z.st_==='run')&&!Z.exit.on){if((this.wx=(this.wx||0)+1)>6){this.wx=0;if(a[1])Z.begW(num(a[0],0,999)|0,0,'');else{Z.wave=num(a[0],0,999)|0;Z.st_='break'}}}else this.wx=0;
    for(const q of a[4]||[]){const z=this.Z_.get(q[0]);if(!z?.boss)continue;z.hp=num(q[1],1,1000);if(q[2]>(z.fz||1)){z.fz=q[2];Z.ui.warn(`${z.name}: faza ${z.fz}`);this.w.fx?.ring?.(z.eye(V()),7);this.w.shake=Math.max(this.w.shake,.7)}z.wh.forEach((x,i)=>{if(x>0&&!(q[3]>>i&1)){z.wh[i]=0;z.weak[i].setEnabled(false);Z.H.burst(z.at('chest',...z.wk[i].slice(0,3)),1.4,[1.6,1.1,.2])}})}
    const Q=Z.quest;if(Q&&Array.isArray(a[5])&&!Q.fin){if(a[5][0]>Q.i){if((this.qx=(this.qx||0)+1)>8){this.qx=0;Q.jump(num(a[5][0],0,20)|0)}}else this.qx=0}
    const X=Z.exit;if(X.on&&a[6]&&a[6][0]===X.st&&Math.abs(X.t-a[6][1]/10)>.8)X.t=num(a[6][1],0,900)/10}
  // ================= trafienia: gość liczy swoje strzały, gospodarz zdrowie hordy =================
  hit(z,d,o){if(!this.guest||o.trap||o.self||!z.alive)return false;const by=o.by;if(by!=='player'&&by)return false;const Z=this.Z;d=Z.dmg(z,d,{...o,by:'player'});if(!(d>0))return false;if(by==='player'){this.g.damaged?.(z,d,o);if(d>1&&!o.dot)Z.hitPts(z,d,o)}if(o.point&&!o.dot)this.w.fx?.puff(o.point,o.dir,z.kind==='wyb'?[.35,.42,.08]:[.12,.035,.03],.7);if(z.kind==='pan'&&!o.boom&&o.part!=='legs')this.w.fx?.sparks(o.point||z.eye(),o.dir.clone().negate(),3,4);if(Z.H.snT<=0&&Math.random()<.2)Z.H.snd('hurt',z);
    const wi=o.part==='weak'?3+z.near(o.point):Math.max(0,PT.indexOf(o.part)),fl=(o.boom?1:0)|(o.melee?2:0)|(o.heavy?4:0)|(o.dot?8:0),k=z.id*64+wi*4+(fl&3),q=this.hits.get(k);if(q){q[2]+=d;q[3]|=fl}else this.hits.set(k,[z.id,wi,d,fl,Math.round(o.dir.x*100),Math.round(o.dir.z*100)]);return false}
  // zamrożenie, ogień i prąd z ulepszonej broni gościa
  stat(z,k,v){if(this.guest)this.send('Zs',z.id,k,r2(v))}
  flush(){if(!this.hits.size)return;const L=[...this.hits.values()].map(h=>(h[2]=Math.round(h[2]*10)/10,h));this.hits.clear();for(let i=0;i<L.length;i+=24)this.send('Zh',L.slice(i,i+24))}
  find(id){for(const z of this.Z.H.L)if(z.id===id&&z.alive)return z;return null}
  died(z,o){if(!this.host)return;const by=o.self?-1:this.id(this.Z.nm(o.by)),d=o.dir||V(1,0,0);this.send('Zk',z.id,by,(o.part==='head'?1:0)|(o.boom?2:0)|(o.heavy?4:0)|(o.melee?8:0)|(o.trap?16:0)|(o.gib?32:0)|(o.self?64:0),Math.round(d.x*100),Math.round(d.z*100),z.cut,KIDS.indexOf(z.kind))}
  // ================= zdarzenia z gry =================
  pop(z){if(this.host)this.send('Zx',z.id)}
  pool(p,r,t,dmg){if(this.host)this.send('Zp',r2(p.x),r2(p.y),r2(p.z),r,t,dmg)}
  toss(b){if(this.host)this.send('Zt',r2(b.p.x),r2(b.p.y),r2(b.p.z),r2(b.v.x),r2(b.v.y),r2(b.v.z),b.g,b.k,b.s)}
  skill(z,k){if(this.host)this.send('Zu',z.id,k)}
  boss(z){if(this.host)this.send('ZN',z.id,z.nq??-1)}
  bar(b,k){if(this.host)this.send('Za',b.i,this.Z.S.bars.mask(b),k||0)}
  bars(){if(this.host)this.send('ZA',this.Z.S.bars.L.map(b=>this.Z.S.bars.mask(b)))}
  fix(b){this.send('Zf',b.i)}
  rip(b){this.send('ZU',b.i)}
  door(o){this.send('Zo',this.Z.S.doors.indexOf(o))}
  gens(){return this.Z.S.L.filter(o=>o.k==='gen')}
  gen(o){this.send('Zg',this.gens().indexOf(o))}
  genOff(o){if(this.host)this.send('ZG',this.gens().indexOf(o))}
  trap(i){this.send('ZT',i)}
  box(b){this.send('Zb',b.k,b.mv?1:0)}
  boxEnd(){this.send('ZB')}
  boxAt(i){this.send('Zq',i)}
  mine(p){this.send('Zm',r2(p.x),r2(p.y),r2(p.z))}
  drop(o){if(this.host)this.send('Zi',o.k,r2(o.g.position.x),r2(o.g.position.y-.8),r2(o.g.position.z),o.id)}
  pow(k,id){if(this.host)this.send('Zw',k,id)}
  wave(bw){if(!this.host)return;const Z=this.Z;this.send('ZW',Z.wave,Z.st_==='run'?1:0,bw?1:0,Z.tac||'')}
  event(k){if(this.host)this.send('Ze',k)}
  meteor(c){if(this.host)this.send('Zc',r2(c.x),r2(c.y),r2(c.z))}
  // stan życia: 0 martwy, 1 stoi, 2 powalony
  me(b=this.Z.you){if(this.on&&this.own(b))this.send('Zl',this.id(b),b.alive?b.dn?2:1:0,b.rise>0?r2(b.rise):0)}
  help(b,by){this.send('Zr',this.id(b),this.id(by))}
  hold(b){const T=this.Z.t;if(T<this.hv)return;this.hv=T+.35;this.send('Zv',this.id(b))}
  quest(k,j,i=this.Z.quest.i){this.send('ZQ',i,k,j||0)}
  plates(){if(this.host)this.send('ZP')}
  exit(k,a){if(k==='call'||this.host&&k!=='land')this.send('ZE',k,a||0)}
  // finał misji: s = stan od gospodarza, a = działanie gracza, b = wybuch pary
  fin(k,a,j){if(k==='a'||this.host)this.send('ZM',k,a??0,j||0)}
  over(w){if(this.host)this.send('Zz',w?1:0)}
  // wszystko, co już się wydarzyło, dla kogoś, kto dołączył później
  full(){if(!this.host)return;const Z=this.Z,S=Z.S,Q=Z.quest;this.send('ZF',Z.wave,Z.st_==='run'?1:0,r2(Math.max(0,Z.bt)),S.bars.L.map(b=>S.bars.mask(b)),S.doors.map((o,i)=>o.open?i:-1).filter(i=>i>=0),this.gens().map((o,i)=>o.on?i:-1).filter(i=>i>=0),Q?[Q.i,Q.fin?1:0]:0,S.bxI??0,S.drops.map(o=>[o.k,r2(o.g.position.x),r2(o.g.position.y-.8),r2(o.g.position.z),o.id]),Z.maxP,Z.exit.on?1:0);Z.fz?.ph&&Z.fz.push();for(const b of Z.all)if(this.own(b))this.me(b);for(const z of Z.boss.list)this.boss(z)}
  // ================= co klatkę =================
  update(dt){if(!this.on)return;if((this.ht-=dt)<=0){this.ht=.05;this.flush()}if((this.yt-=dt)<=0){this.yt=3;const y=this.Z.you,k=[y.kills,y.hs,y.res,y.tot].join();if(k!==this.yk){this.yk=k;this.send('Zy',y.kills,y.hs,y.res,y.tot)}}}
  // ================= odbiór =================
  on_(k,e,h,host){const Z=this.Z,S=Z.S,H=Z.H,g=this.g,x=this.prof(h),P=i=>this.prof(i);
    if(k==='Zl'){const b=P(e[1]);if(!b||b.me||!(e[1]===h||host&&!b.hu))return;const s=e[2],was=b.dn;b.dn=s===2?1:0;if(s===1){b.alive=1;if(was)g.audio.chime?.(1)}else if(s===2){b.alive=1;b.bl=45;b.rise=num(e[3],0,20);if(!was){g.ui.toast(`${b.name} powalony`);g.audio.chime?.(0)}}else b.alive=0;if(this.host)Z.check();return}
    if(k==='ZK'||k==='ZS'||k==='ZH'||k==='ZV'){if(Z.inf)Z.nx(k,e,h,host);return}
    if(Z.inf&&['ZI','ZJ','ZL','ZO','ZC'].includes(k)){if(k==='ZC'){const v=P(e[2]);if(v&&(e[2]===h||host&&!v.hu))Z.fell(P(e[1]),v);return}if(!host)return;if(k==='ZI'){const b=P(e[1]);if(b)Z.infect(b,num(e[2],0,2),1)}else if(k==='ZJ'){const t=num(e[2],0,900);if(e[1]&&!Z.on)Z.start_(t);else if(e[1]){if(Math.abs(Z.tl_-t)>.6)Z.tl_=t}else Z.t0=t}else if(k==='ZL'){const b=P(e[1]);if(b)Z.last(b)}else{const z=this.Z_.get(e[1]),b=P(e[2]);if(b)Z.nme.set(e[1],b);if(z&&b){z.who=b;z.name=b.name}}return}
    if(k==='Zy'){if(x&&!x.me){x.kills=num(e[1],0,1e5);x.hs=num(e[2],0,1e5);x.res=num(e[3],0,1e4);x.tot=num(e[4],0,1e9)}return}
    if(k==='Zr'){const b=P(e[1]);if(b&&this.own(b)&&b.dn&&b.alive)Z.raise(b,P(e[2]),1);return}
    if(k==='Zv'){const b=P(e[1]);if(b){if(!(b.hx>Z.t))b.hT=Z.t;b.hx=Z.t+.9}return}
    if(k==='Zj'){Z.ui.kn?.net(e[1]);return}
    if(k==='Zo'){const o=S.doors[e[1]];if(o)S.openDoor(o,1);return}
    if(k==='Zg'){const o=this.gens()[e[1]];if(o&&!o.on)S.genOn(o);return}
    if(k==='ZT'){const t=S.traps[e[1]];if(t&&!(t.on>0)){t.by=this.src(x);S.trapOn(t)}return}
    if(k==='Zb'){if(!S.bs&&WEAPONS[e[1]])S.roll(x,e[1],!!e[2]);return}
    if(k==='ZB'){if(S.bs&&S.bs.by===x){S.bs=null;S.lidT=0;S.clearShow()}return}
    if(k==='Zq'){if(S.bx&&S.bxP[e[1]]){S.bs=null;S.lidT=0;S.clearShow();S.bn=0;S.bxI=e[1];S.boxPut()}return}
    if(k==='Zm'){S.mine(at(e,1),x);return}
    if(k==='ZQ'){Z.quest?.net(e[1],e[2],e[3],x);return}
    if(k==='ZX'){Z.x?.net(e,h,host);return}
    if(k==='ZM'){const F=Z.fz;if(!F)return;if(e[1]==='a'){if(this.host)F.do_(String(e[2]),e[3]|0)}else if(host&&!this.host){if(e[1]==='s')F.net(e[2]);else if(e[1]==='b'){F.burst();if(g.pl.alive&&!g.pl.dn)g.pl.hurt(45,null,'boom')}}return}
    if(k==='ZE'){const X=Z.exit;if(!X.ok)return;if(e[1]==='call'){if(!X.on&&!X.h)X.call(1,e[2])}else if(host&&(e[1]==='win'||e[1]==='lost')&&X.st!=='go')X.leave(e[1]==='win',1);return}
    if(this.host){
      if(k==='Zh'&&Array.isArray(e[1]))for(const q of e[1]){const z=this.find(q[0]);if(!z)continue;const fl=q[3],wi=q[1];z.hurt(num(q[2],0,60000),{by:this.src(x),part:wi>2?'weak':PT[wi]||'torso',wi:wi>2?Math.min(z.wk.length-1,wi-3):undefined,dir:V(num(q[4],-100,100)/100||.01,.05,num(q[5],-100,100)/100).normalize(),point:z.eye(V()),boom:fl&1?.8:0,melee:fl&2?1:0,heavy:!!(fl&4),dot:fl&8?1:0})}
      else if(k==='Zs'){const z=this.find(e[1]);if(z&&['frz','shk','slow','brn'].includes(e[2])){z[e[2]]=num(e[3],0,4);if(e[2]==='brn')z.brnBy=this.src(x)}}
      else if(k==='Zf'){const b=S.bars.L[e[1]];if(b)S.bars.fix(b)}
      else if(k==='ZU'){const b=S.bars.L[e[1]];if(b&&Z.inf&&P(h)?.inf)S.bars.rip(b,3)}
      return}
    if(!host)return;
    if(k==='Zk'){const z=this.Z_.get(e[1]),fl=e[3],b=P(e[2]),kind=KIDS[e[7]];this.dead.set(e[1],this.w.time+4);if(!ZK[kind])return;const o={by:b?b.me?'player':this.src(b):null,part:fl&1?'head':'torso',boom:fl&2?.8:0,heavy:!!(fl&4),melee:fl&8?1:0,trap:fl&16?1:0,gib:fl&32?1:0,self:fl&64?1:0,dir:V(num(e[4],-100,100)/100||.01,.1,num(e[5],-100,100)/100).normalize()};if(b?.me&&!(fl&80)){g.ui.hit(true,!!(fl&1));g.audio.hit(true,!!(fl&1))}
      if(z?.alive){this.Z_.delete(e[1]);z.cut|=e[6]&31;z.pop=z.pop||fl&64&&z.kind==='wyb'?1:0;z.die(o)}else Z.killed({zom:1,k:ZK[kind],kind,boss:ZK[kind].boss,name:ZK[kind].t,p:V(),nod:1},o)}
    else if(k==='Zx'){const z=this.Z_.get(e[1])||H.L.find(z=>z.id===e[1]);if(z&&!z.pop){this.Z_.delete(e[1]);this.dead.set(e[1],this.w.time+4);z.pop=1;z.hid=true;const p=z.p.clone();p.y+=.9;H.burst(p,2.2,[.55,.85,.10]);z.gone=1}}
    else if(k==='Zd'){if(e[1]!==this.N.pid||!g.pl.alive||g.pl.dn)return;g.pl.hurt(num(e[2],0,400),e[4]||e[5]?V(num(e[4],-600,600),g.pl.p.y,num(e[5],-600,600)):null,['zom','acid','fire','elec','blade'].includes(e[3])?e[3]:'zom',this.src(P(e[6])))}
    else if(k==='Zn'){if(e[1]===this.N.pid&&g.pl.alive&&!g.pl.dn){const v=g.pl.v;v.x+=num(e[2],-20,20);v.y+=num(e[3],0,8);v.z+=num(e[4],-20,20);g.pl.gr=false}}
    else if(k==='Zp')H.pool(at(e,1),num(e[4],0,8),num(e[5],0,30),num(e[6],0,60));
    else if(k==='Zt'){if(e[8]==='spit'||e[8]==='rock')H.proj.push({p:at(e,1),v:V(num(e[4],-60,60),num(e[5],-60,60),num(e[6],-60,60)),g:num(e[7],1,30),k:e[8],s:num(e[9],.1,2),z:null,t:0,r:Math.random()*6})}
    else if(k==='Zu'){const z=this.Z_.get(e[1]);if(z)Z.boss.show(z,String(e[2]))}
    else if(k==='ZN'){const n=e[2]>=0?Z.quest?.boss(e[2]|0):null,z=this.Z_.get(e[1]);if(n)this.nm.set(e[1],n);if(z&&n){z.name=n;Z.ui.c.bn=null}}
    else if(k==='Za'){const b=S.bars.L[e[1]];if(b)S.bars.sync(b,e[2]&63,e[3])}
    else if(k==='ZA'){S.bars.L.forEach((b,i)=>S.bars.set(b,(e[1]?.[i]??63)&63))}
    else if(k==='ZG'){const o=this.gens()[e[1]];if(o?.on)S.genStop(o)}
    else if(k==='Zi'){if(POW[e[1]]&&!S.drops.some(d=>d.id===e[5]))S.drop(e[1],at(e,2),e[5])}
    else if(k==='Zw'){const i=S.drops.findIndex(d=>d.id===e[2]);if(i>=0){S.drops[i].g.removeFromParent();S.drops.splice(i,1)}if(POW[e[1]])Z.apply(e[1])}
    else if(k==='ZW'){const w=num(e[1],0,999)|0;this.wx=0;if(e[2])Z.begW(w,e[3],String(e[4]));else Z.endW(w)}
    else if(k==='Ze')Z.event(e[1]);
    else if(k==='Zc')Z.meteor(at(e,1));
    else if(k==='ZP')Z.quest?.platesOn();
    else if(k==='Zz')Z.finish(!!e[1]);
    else if(k==='ZF'){if(this.ff)return;this.ff=1;const[,w,st,bt,B,D,G,Q,bi,Dr,mp,ex]=e;S.bars.L.forEach((b,i)=>S.bars.set(b,(B?.[i]??63)&63));for(const i of D||[])if(S.doors[i])S.openDoor(S.doors[i],1);const L=this.gens();this.mute=1;for(const i of G||[])if(L[i]&&!L[i].on)S.genOn(L[i]);this.mute=0;if(S.bx&&S.bxP[bi]&&S.bxI!==bi){S.bxI=bi;S.boxPut()}for(const d of Dr||[])if(POW[d[0]]&&!S.drops.some(o=>o.id===d[4]))S.drop(d[0],at(d,1),d[4]);if(Q&&Z.quest&&Q[0]>0)Z.quest.jump(num(Q[0],0,20)|0);Z.maxP=Math.max(Z.maxP,num(mp,4,9)|0);if(w>0){Z.wave=num(w,0,999)|0;Z.st_=st?'run':'break';Z.bt=num(bt,0,60);Z.joined(Z.wave)}if(ex&&!Z.exit.on)Z.exit.call(1)}}
  end(){this.on=0;this.Z_.clear()}
}
