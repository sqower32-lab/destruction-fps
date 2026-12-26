// Pojazdy we wspólnej grze. Ruch pojazdu liczy ten, kto siedzi za sterami (bez kierowcy albo z botem: gospodarz), a reszta odtwarza go z migawek.
// Gospodarz rozstrzyga, kto siedzi na którym miejscu, ile zdrowia ma pojazd, kiedy wybucha i kiedy wraca. Każdy strzelec sam celuje i liczy trafienia.
import * as THREE from 'three';
import {clamp,angDiff,TAU} from './util.js';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):0,_f=V3();
const human=c=>c==='player'||!!c?.prof?.hu&&!!c.net;
export class VNet{
  constructor(N,pack,open){this.N=N;this.pack=pack;this.open=open;this.reset()}
  reset(){this.rr=0;this.out=null;this.outT=0;this.sig=new Map();this.hps=new Map();this.ht=0;this.rec=0;this.ask=0}
  get V(){return this.N.g.veh}
  // wyspa jest cztery razy większa od pozostałych map, więc ma rzadszą podziałkę
  get ps(){return this.N.cfg?.m==='br'?62:160}
  at(i){return Number.isInteger(i)?this.V.list.find(v=>v.ni===i):null}
  mine(v){const c=v.crew[0];return c==='player'||this.N.host&&(!c?.net||!!c.ghost)}
  owner(v){const c=v.crew[0];return c?.net&&c.prof.hu?c.prof.w:this.N.hostId}
  // kto obsługuje działko k
  ctl(v,k){for(let i=0;i<v.crew.length;i++)if(v.crew[i]&&this.V.guns(v,i).includes(k))return v.crew[i];return null}
  // --- wysyłanie: jadące pojazdy zawsze, stojące po jednym na migawkę, i kąty moich działek ---
  out_(){const N=this.N,V=this.V,B=[],G=[];if(!V?.list.length)return'';for(const v of V.list){if(v.gone)continue;if(this.mine(v)&&(!v.idle||v.crew[0]))B.push(v);if(!v.dead)for(let k=0;k<=v.ex.length;k++){const c=this.ctl(v,k);if(c==='player'||N.host&&c&&!c.net)G.push([v,k])}}
    if(N.host){const L=V.list.filter(v=>!v.gone&&!B.includes(v)&&this.mine(v));if(L.length)B.push(L[this.rr++%L.length])}if(!B.length&&!G.length)return'';const PS=this.ps,q16=x=>Math.round(clamp(x,-1,1)*32767);
    return this.pack(1+B.length*17+G.length*5,w=>{w.u8(B.length);for(const v of B){w.u8(v.ni);const p=v.vir?v.cp:v.root.position,u=v.vir?v.cq:v.root.quaternion;w.i16(p.x*PS);w.i16(p.y*PS);w.i16(p.z*PS);for(const c of['x','y','z','w'])w.i16(q16(u[c]));w.i8((v.thr||0)*100);w.i8((v.st||0)*100)}for(const[v,k]of G){const q=V.q(v,k);w.u8(v.ni);w.u8(k);w.u16(((q.gy%TAU+TAU)%TAU)/TAU*65535);w.i8(q.gp*80)}})}
  in_(q,s,t){const N=this.N,V=this.V;if(!V?.list.length)return;const r=this.open(s),PS=this.ps;if(!r.left)return;let n=r.u8();while(n-->0&&r.left>=17){const v=this.at(r.u8()),p=V3(r.i16()/PS,r.i16()/PS,r.i16()/PS),u=new THREE.Quaternion(r.i16(),r.i16(),r.i16(),r.i16()).normalize(),th=r.i8()/100,st=r.i8()/100;if(!v||v.gone||this.mine(v)||this.owner(v)!==q.id)continue;const b=v.nb=v.nb||[],l=b[b.length-1];if(l&&t<=l.t)continue;if(l&&l.p.distanceTo(p)>7)b.length=0;b.push({t,p,u,th,st});while(b.length>24)b.shift()}
    while(r.left>=5){const v=this.at(r.u8()),k=r.u8(),gy=r.u16()/65535*TAU,gp=r.i8()/80;if(!v||v.gone||k>v.ex.length)continue;const c=this.ctl(v,k);if(!c||c==='player'||!c.net||(c.prof.hu?c.prof.w:N.hostId)!==q.id)continue;const g=V.q(v,k);g.ny=gy;g.np=gp;g.nt=V.t+.4}}
  // --- co klatkę ---
  frame(dt){const V=this.V,N=this.N,K=1-Math.exp(-18*dt);for(const v of V.list){if(v.gone)continue;if(N.guest)this.crew(v);this.turn(v);if(!v.nm)this.remote(v,dt);for(let k=0;k<=v.ex.length;k++){const q=V.q(v,k);if(q.nt>V.t){q.gy+=angDiff(q.gy,q.ny)*K;q.gp+=(q.np-q.gp)*K;q.hot=V.t+.3}}}if(N.host)this.lead(dt)}
  // zmiana tego, kto liczy ruch: bryła staje się fizyczna albo tylko odtwarzana
  turn(v){const m=this.mine(v);if(v.nm===m)return;const T=this.V.w.R.RigidBodyType,b=v.body;v.nm=m;v.nb=[];if(v.d.fix){v.idle=1;return}if(m){b.setBodyType(T.Dynamic,true);b.setLinvel({x:v.vel.x,y:v.vel.y,z:v.vel.z},true);b.setAngvel({x:0,y:0,z:0},true);if(v.d.fly)b.setGravityScale(v.air?0:1,true);v.idle=0;v.calm=0;v.hold=2}else b.setBodyType(T.KinematicPositionBased,true);v.lv0=null}
  remote(v,dt){const N=this.N,b=v.nb;if(b.length){const t=N.when(this.owner(v));while(b.length>2&&b[1].t<=t)b.shift();const a=b[0],c=b[1];let p=a.p,u=a.u;v.vel.set(0,0,0);if(c&&t>a.t){const D=c.t-a.t,k=clamp((t-a.t)/D,0,1+Math.min(120,D)/D);p=V3().lerpVectors(a.p,c.p,k);u=new THREE.Quaternion().slerpQuaternions(a.u,c.u,Math.min(k,1));if(t-c.t<250)v.vel.subVectors(c.p,a.p).multiplyScalar(1000/D);v.thr=c.th;v.st=c.st}else{v.thr=a.th;v.st=a.st}
      const mv=p.distanceToSquared(v.cp)>1e-6||Math.abs(u.dot(v.cq))<.99999;const far=p.distanceToSquared(v.cp)>9;v.cp.copy(p);v.pp.copy(p);v.cq.copy(u);v.pq.copy(u);if(far){v.body.setTranslation(p,true);v.body.setRotation(u,true)}else if(mv){v.body.setNextKinematicTranslation(p);v.body.setNextKinematicRotation(u)}v.idle=!mv&&!v.crew[0]?1:0;_f.set(1,0,0).applyQuaternion(u);v.vf=v.vel.dot(_f);v.gr=v.air?0:1}else v.idle=v.crew[0]?0:1;
    for(let i=0;i<v.comp.length;i++)v.comp[i]=.12;if(v.d.fly){this.V.rotors(v);if((v.altT=(v.altT||0)-dt)<=0){v.altT=.1;const h=this.V.w.rw.castRay({origin:{x:v.cp.x,y:v.cp.y+.5,z:v.cp.z},dir:{x:0,y:-1,z:0}},60,true,undefined,this.V.sight,undefined,v.body);v.alt=h?h.timeOfImpact-.5:60}}}
  // gospodarz: zmiany załogi i zdrowia
  lead(dt){const N=this.N,V=this.V;for(const v of V.list){const p=v.crew.map(c=>c?N.idOf(c):-1),s=p.join();if((this.sig.get(v.ni)??p.map(()=>-1).join())!==s){this.sig.set(v.ni,s);N.L.send(['vc',v.ni,p])}}if((this.ht-=dt)<=0){this.ht=.25;const l=[];for(const v of V.list){const h=Math.round(v.hp);if(!v.dead&&(this.hps.get(v.ni)??v.d.hp)!==h){this.hps.set(v.ni,h);l.push([v.ni,h])}}if(l.length)N.L.send(['vp',l])}}
  full(){const N=this.N,V=this.V;for(const v of V.list){if(v.dead)N.L.send(['vd',v.ni,-1,1]);else if(v.crew.some(Boolean))N.L.send(['vc',v.ni,v.crew.map(c=>c?N.idOf(c):-1)])}const l=V.list.filter(v=>!v.dead&&v.hp<v.d.hp).map(v=>[v.ni,Math.round(v.hp)]);if(l.length)N.L.send(['vp',l])}
  // gość: sadza ludzi i boty tak, jak podał gospodarz
  crew(v){const W=v.sit,V=this.V,N=this.N,pl=N.g.pl;if(!W||v.dead||v.dying)return;for(let i=0;i<v.crew.length;i++){let x=W[i]>=0?N.ent(W[i]):null;if(x==='player'){if(!pl.alive||this.out===v&&V.t<this.outT)x=null}else if(x&&!x.alive)x=null;const c=v.crew[i];if(c===x||!c&&!x)continue;this.rec=1;try{const j=x?v.crew.indexOf(x):-1;if(j>=0)V.move(v,j,i);else{if(c)c==='player'?pl.alive?V.exit():V.leave(v,c):V.leave(v,c);if(x){const o=x==='player'?pl.veh:x.veh;if(o)V.leave(o,x);V.enter(v,x,x==='player'?pl.team:x.team,i)}}}finally{this.rec=0}}}
  // gracz sam wie najlepiej, czy siedzi w pojeździe: gdy jego migawki od ponad sekundy mówią, że nie, wysadzamy go i tutaj
  check(e,inv){if(!e?.veh){return}if(inv){e.vt=0;return}const T=this.V.t;if(!e.vt)e.vt=T;else if(T-e.vt>1.2){const v=e.veh;e.vt=0;if(v.sit)v.sit=v.sit.map(p=>p===e.prof.pid?-1:p);this.V.leave(v,e)}}
  // --- prośby gościa ---
  board(v){if(this.V.t<this.ask)return;this.ask=this.V.t+.35;this.out=null;this.N.L.send(['ve',v.ni])}
  swap(v,i){if(i!==this.N.g.pl.seat&&!human(v.crew[i]))this.N.L.send(['vw',v.ni,i])}
  left(v){if(this.rec||v.dead)return;this.out=v;this.outT=this.V.t+2;if(v.sit)v.sit=v.sit.map(p=>p===this.N.pid?-1:p);this.N.L.send(['vl',v.ni])}
  hurt(v,d,o){this.N.L.send(['vh',v.ni,Math.round(d),this.N.idOf(o.by),(o.boom?1:0)|(o.crash?2:0)])}
  shell(v,p,s,by){const r=x=>+x.toFixed(2);this.N.L.send(['vs',v.ni,r(p.x),r(p.y),r(p.z),r(s.x),r(s.y),r(s.z),this.N.idOf(by)])}
  // strzał z karabinu w cudzym pojeździe
  flash(e,end){const V=this.V,v=e.veh,w=V.w,k=V.guns(v,e.seat).find(k=>V.q(v,k).d.gun==='mg');e.shotT=w.time;if(k===undefined)return;const q=V.q(v,k),o=V.muz(q),n=end.clone().sub(o),l=n.length()||1;n.multiplyScalar(1/l);q.rec=1;const c=q.d.cal;w.fx?.muzzle(o,n,c?1.45:1.15);w.audio?.shot({snd:c?{body:72,crack:1.1,len:.36,tail:1.3,punch:1.6}:{body:122,crack:.95,len:.24,tail:.8,punch:1.15}},o);w.fx?.tracer(o,end,1.2);const me=N_(this).pl,b=me.eye.clone().sub(o),t=b.dot(n);if(e.team!==me.team&&t>0&&t<l+2&&b.addScaledVector(n,-t).length()<1.4)w.audio?.whiz(me.eye.clone().addScaledVector(n,-.5))}
  // --- zdarzenia ---
  ev(h,q,e){const N=this.N,V=this.V,k=e[0],host=q.id===N.hostId,by=p=>p===h||host;if(!V)return;
    if(k==='vp'){if(host)for(const[i,x]of e[1]||[]){const v=this.at(i);if(v&&!v.dead){if(x<v.hp)v.hurtT=V.t;v.hp=num(x,1,v.d.hp)}}return}
    if(k==='vn'){if(host){const v=this.at(e[1]);if(v)V.renew(v)}return}
    const v=this.at(e[1]);if(!v)return;const x=N.pf[h]?.e;
    if(k==='vc'){if(host&&Array.isArray(e[2]))v.sit=v.crew.map((_,i)=>Number.isInteger(e[2][i])?e[2][i]:-1)}
    else if(k==='vd'){if(!host||v.dead)return;this.rec=1;v.sit=null;try{if(e[3]){for(const c of v.crew.filter(Boolean))V.leave(v,c);v.dead=13;v.hp=0}else N.rx(()=>V.destroy(v,N.ent(e[2])||null))}finally{this.rec=0}}
    else if(k==='vs'){const s=by(e[8])?N.ent(e[8]):null;if(s&&s!=='player')V.ghost(v,V3(...e.slice(2,5).map(a=>num(a,-600,600))),V3(...e.slice(5,8).map(a=>num(a,-200,200))),s)}
    else if(!N.host)return;
    else if(k==='ve'){if(!x?.alive||x.veh||v.dead||v.gone||v.dying||!(v.team===2||(!N.g.arena.ffa||N.g.arena.br)&&v.team===(x.team===2&&N.g.arena.ffa?99:x.team))||V.gap(v,x.p)>3.5)return;const i=V.place(v);if(i>=0)V.enter(v,x,x.team,i)}
    else if(k==='vl'){if(x?.veh===v)V.leave(v,x)}
    else if(k==='vw'){const i=e[2]|0;if(x?.veh===v&&i>=0&&i<v.crew.length&&!human(v.crew[i]))V.move(v,x.seat,i)}
    else if(k==='vh'&&(e[3]<0||by(e[3]))){const s=e[3]<0?null:N.ent(e[3]);V.hurt(v,num(e[2],0,4000),{by:s||undefined,raw:1,boom:e[4]&1,crash:e[4]&2})}}
}
const N_=s=>s.N.g;
export {human};
