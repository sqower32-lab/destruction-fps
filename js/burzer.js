// Burzer: taran przez ściany. Trafiony leci w najbliższą ścianę i osuwa się po niej, a gdy ściany nie ma w pobliżu, pada na plecy.
import * as THREE from 'three';
import {A,movLoad} from './assets.js';
import {GRP} from './config.js';
import {clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=6.5,V0=17,DSL=62,DPAD=36;
// najbliższa ściana wokół ofiary; przy podobnej odległości wygrywa ta, w którą i tak leci
export function sciana(w,p,dir){let o=null,bs=1e9;const e=V(p.x,p.y+1.1,p.z);for(let i=0;i<16;i++){const a=i*Math.PI/8,d=V(Math.cos(a),0,Math.sin(a)),k=d.dot(dir),h=w.ray(e,d,R,GRP.qSolid);if(!h||Math.abs(h.normal.y)>.4||['glass','prop','enemy','veh'].includes(h.data?.t))continue;const s=h.t+(1-k)*.8;if(s<bs){bs=s;o={dir:d,d:Math.max(0,h.t-.36),at:h.point.clone()}}}return o}
const lot=(w,p,dir)=>{const s=sciana(w,p,dir);if(s)return{...s,wall:1};const h=w.ray(V(p.x,p.y+.6,p.z),dir,3,GRP.qSolid);return{dir:dir.clone(),d:h?Math.max(0,h.t-.4):2.6,wall:0}};
// lot, upadek i wstawanie bota. Przy ścianie: osuwa się po niej, siedzi ogłuszony i wstaje; bez ściany: pada na plecy i wstaje przez kolano.
const UP_=.95;
export function padaj(e,dt,w,hit){const q=e.pin,p=e.p,n=w.nav;q.t+=dt;q.l=(q.l||0)+dt;e.path=null;e.think=.25;e.see=false;e.cd=.5;e.v.set(0,0,0);let k='zpb',t=.10+q.l*1.05;
  if(q.k==='lec'){const s=Math.min((q.v||V0)*dt,q.d-q.s);q.s+=s;p.x+=q.dir.x*s;p.z+=q.dir.z*s;
    if(q.s>=q.d-.005){q.k='lez';q.t=0;q.T=q.T||(q.wall?2.1:1.95);q.a=p.clone();const fw=w.ray(V(p.x,p.y+.7,p.z),V(-q.dir.x,0,-q.dir.z),1.5,GRP.qSolid),c=n.cell(fw?p:V(p.x-q.dir.x*.95,p.y,p.z-q.dir.z*.95)),c_=c>=0?c:n.cell(p);q.b=c_>=0?n.pos(c_).clone():null;hit(q);if(!e.alive){e.pin=null;return}}}
  if(q.k==='lez'){const up=q.T-q.t;if(up<UP_){const u=1-up/UP_,m=A.mv?.getup_back?.mv;k='zpg';t=(q.wall?.42:.22)+u*(1.5-(q.wall?.42:.22));if(q.b){const x=m?clamp(m[Math.min(m.length-1,Math.round(t/1.5*(m.length-1)))]/m[m.length-1]):u,s0=q.s0??=x,y=clamp((x-s0)/(1-s0));p.x=q.a.x+(q.b.x-q.a.x)*y;p.z=q.a.z+(q.b.z-q.a.z)*y}}else if(q.wall){t=.40+q.t*1.25;k=t<1.36?'zpw':'zps';if(k==='zps')t-=1.36}
    if(up<=0){e.pin=null;return}}
  const f=w.floorAt(p.x,p.y+.6,p.z,9,1);p.y=f>p.y?f:Math.max(f,p.y-7*dt);
  e.s.root.position.copy(p);e.s.root.rotation.y=e.yaw;e.s.update(Math.min(dt,.05),{speed:0,aim:0,emo:{k,t}},false);e.body.setNextKinematicTranslation({x:p.x,y:p.y,z:p.z});e.boxes(true)}
// silny wybuch przewraca bota, który go przeżył
export const powal=(e,dir)=>{const d=V(dir.x,0,dir.z);if(d.lengthSq()<.01)return;d.normalize();const h=e.w.ray(V(e.p.x,e.p.y+.6,e.p.z),d,1.9,GRP.qSolid);e.pin={k:'lec',t:0,s:0,v:4.2,bm:1,dir:d,d:h?Math.max(0,h.t-.4):1.3,wall:0};e.path=null;e.leap=null;e.sl=0;e.yaw=Math.atan2(d.z,-d.x)};
export const padB=(e,dt)=>padaj(e,dt,e.w,()=>{e.w.fx?.dust(e.p,[.5,.47,.42],5,.8);e.w.audio?.zom?.(e.p,'splat')});
export class Wbijanie{
  constructor(Z){movLoad();this.Z=Z;this.w=Z.w;this.H=Z.H;this.me=null;Z.H.wbij=(t,d,by)=>this.hit(t,d,by)}
  // t: gracz albo cel bota; by: 'player' albo zombie
  hit(t,dir,by){const Z=this.Z,g=Z.g;if(this.H.guest)return;if(t===g.pl){this.pinMe(dir,by);return}const e=t.bot;if(!e?.alive)return;if(e.prof?.hu){this.H.nt?.knock(e,dir.x*13,3.6,dir.z*13);e.hurt(DSL*1.3,this.o(e,dir,by));return}this.pin(e,dir,by)}
  o(e,dir,by){return{part:'torso',dir,point:V(e.p.x,e.p.y+1.2,e.p.z),from:by==='player'?this.Z.g.pl.p:by?.p,melee:1,by}}
  pin(e,dir,by){if(e.pin||e.veh||e.dn)return;e.pin={k:'lec',t:0,s:0,by,...lot(this.w,e.p,dir)};e.path=null;e.leap=null;e.zip=null;e.sl=0;e.yaw=Math.atan2(e.pin.dir.z,-e.pin.dir.x);this.w.audio?.bash?.();this.w.audio?.voice?.(e.eye(),'pain')}
  // skutki uderzenia w ścianę: pył, pęknięcie i wstrząs dla tych, którzy stoją blisko
  slam(at,dir){const w=this.w;this.H.smashAt(at,.42,420,dir);w.fx?.dust(at,[.56,.53,.48],12,1.3);w.audio?.zom?.(at,'stomp',1.1);w.shake=Math.max(w.shake,clamp(.55-at.distanceTo(this.Z.g.pl.p)/30))}
  // bot w locie i na ziemi; wołane z ai.js zamiast zwykłego myślenia
  step(e,dt){padaj(e,dt,this.w,q=>{if(q.wall)this.slam(q.at,q.dir);else{this.w.fx?.dust(e.p,[.5,.47,.42],6,1);this.w.audio?.zom?.(e.p,'splat')}const k=e.hurt(q.wall?DSL:DPAD,this.o(e,q.dir,q.by));if(q.by==='player')this.Z.g.onHit(k,false)})}
  // gracz: na chwilę traci sterowanie, leci plecami w ścianę i zbiera się z podłogi
  pinMe(dir,by){const g=this.Z.g,pl=g.pl;if(this.me||!pl.alive||pl.dn||pl.veh||g.pl.god)return;const q=this.me={k:'lec',t:0,by,...lot(this.w,pl.p,dir)};pl.gr=false;pl.v.set(q.dir.x*V0,1.6,q.dir.z*V0);pl.tilt.v+=1.2;this.w.shake=Math.max(this.w.shake,.45);g.audio.bash?.()}
  stepMe(dt){const q=this.me;if(!q)return;const g=this.Z.g,pl=g.pl,i=g.in;if(!pl.alive||pl.dn){this.me=null;pl.mob=1;return}q.t+=dt;i.mx=i.mz=0;i.sprint=false;i.fire=i.ads=false;i.jumpHeld=false;for(const a of['fire','jump','bash','grenade','reload','quick','next','charge','w1','w2','w3'])i.now.delete(a);
    if(q.k==='lec'){pl.mob=.02;const v=Math.hypot(pl.v.x,pl.v.z);if(q.t<.05||q.t<q.d/V0){pl.v.x=q.dir.x*V0;pl.v.z=q.dir.z*V0}if(q.t>=q.d/V0||q.t>.12&&v<3){q.k='lez';q.t=0;pl.v.x=pl.v.z=0;if(q.wall)this.slam(q.at,q.dir);pl.tilt.v+=q.wall?3:1.8;pl.recTP+=q.wall?.16:.28;pl.hurt((q.wall?DSL:DPAD)*1.6,q.by?.p||null,'zom',q.by);g.rend.flash=Math.max(g.rend.flash,.12)}}
    else{pl.mob=.04+.5*clamp((q.t-.7)/.4);i.crouch=q.t<.75;if(q.t>1.1){this.me=null;pl.mob=1;i.uncrouch?.()}}}
}
