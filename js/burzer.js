// Burzer: taran przez ściany. Trafiony leci w najbliższą ścianę i osuwa się po niej, a gdy ściany nie ma w pobliżu, pada na plecy.
import * as THREE from 'three';
import {A} from './assets.js';
import {GRP} from './config.js';
import {clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),R=6.5,V0=17,DSL=62,DPAD=36;
// najbliższa ściana wokół ofiary; przy podobnej odległości wygrywa ta, w którą i tak leci
export function sciana(w,p,dir){let o=null,bs=1e9;const e=V(p.x,p.y+1.1,p.z);for(let i=0;i<16;i++){const a=i*Math.PI/8,d=V(Math.cos(a),0,Math.sin(a)),k=d.dot(dir),h=w.ray(e,d,R,GRP.qSolid);if(!h||Math.abs(h.normal.y)>.4||['glass','prop','enemy','veh'].includes(h.data?.t))continue;const s=h.t+(1-k)*.8;if(s<bs){bs=s;o={dir:d,d:Math.max(0,h.t-.36),at:h.point.clone()}}}return o}
const lot=(w,p,dir)=>{const s=sciana(w,p,dir);if(s)return{...s,wall:1};const h=w.ray(V(p.x,p.y+.6,p.z),dir,3,GRP.qSolid);return{dir:dir.clone(),d:h?Math.max(0,h.t-.4):2.6,wall:0}};
export class Wbijanie{
  constructor(Z){this.Z=Z;this.w=Z.w;this.H=Z.H;this.me=null;Z.H.wbij=(t,d,by)=>this.hit(t,d,by)}
  // t: gracz albo cel bota; by: 'player' albo zombie
  hit(t,dir,by){const Z=this.Z,g=Z.g;if(this.H.guest)return;if(t===g.pl){this.pinMe(dir,by);return}const e=t.bot;if(!e?.alive)return;if(e.prof?.hu){this.H.nt?.knock(e,dir.x*13,3.6,dir.z*13);e.hurt(DSL*1.3,this.o(e,dir,by));return}this.pin(e,dir,by)}
  o(e,dir,by){return{part:'torso',dir,point:V(e.p.x,e.p.y+1.2,e.p.z),from:by==='player'?this.Z.g.pl.p:by?.p,melee:1,by}}
  pin(e,dir,by){if(e.pin||e.veh||e.dn)return;e.pin={k:'lec',t:0,s:0,by,...lot(this.w,e.p,dir)};e.path=null;e.leap=null;e.zip=null;e.sl=0;e.yaw=Math.atan2(e.pin.dir.z,-e.pin.dir.x);this.w.audio?.bash?.();this.w.audio?.voice?.(e.eye(),'pain')}
  // skutki uderzenia w ścianę: pył, pęknięcie i wstrząs dla tych, którzy stoją blisko
  slam(at,dir){const w=this.w;this.H.smashAt(at,.42,420,dir);w.fx?.dust(at,[.56,.53,.48],12,1.3);w.audio?.zom?.(at,'stomp',1.1);w.shake=Math.max(w.shake,clamp(.55-at.distanceTo(this.Z.g.pl.p)/30))}
  // bot w locie i na ziemi; wołane z ai.js zamiast zwykłego myślenia
  step(e,dt){const q=e.pin,w=this.w,p=e.p,n=w.nav,c=A.soldier.clips.death_back,T=c.T-.18;q.t+=dt;e.path=null;e.think=.25;e.see=false;e.cd=.5;e.v.set(0,0,0);let u;
    if(q.k==='lec'){const s=Math.min(V0*dt,q.d-q.s);q.s+=s;p.x+=q.dir.x*s;p.z+=q.dir.z*s;u=.16+q.t*.9;
      if(q.s>=q.d-.005){q.k='lez';q.t=0;q.u=Math.min(u,T);q.T=q.wall?2.1:1.8;q.a=p.clone();const c_=n.cell(p);q.b=c_>=0?n.pos(c_).clone():null;if(q.wall)this.slam(q.at,q.dir);else{w.fx?.dust(p,[.5,.47,.42],6,1);w.audio?.zom?.(p,'splat')}
        const o=this.o(e,q.dir,q.by),k=e.hurt(q.wall?DSL:DPAD,o);if(q.by==='player')this.Z.g.onHit(k,false);if(!e.alive){e.pin=null;return}}}
    else{const up=q.T-q.t;u=up<.7?T*clamp(up/.7):Math.min(T,q.u+q.t*(q.wall?.9:1.7));if(q.b&&up<.7){const k=clamp(1-up/.7);p.x=q.a.x+(q.b.x-q.a.x)*k;p.z=q.a.z+(q.b.z-q.a.z)*k}if(up<=0){e.pin=null;e.s.act=null;return}}
    const f=w.floorAt(p.x,p.y+.6,p.z,9,1);p.y=f>p.y?f:Math.max(f,p.y-7*dt);
    e.s.act={c,n:'pad',t:Math.max(.16,u),sp:0};e.s.root.position.copy(p);e.s.root.rotation.y=e.yaw;e.s.update(Math.min(dt,.05),{speed:0,aim:0},false);e.body.setNextKinematicTranslation({x:p.x,y:p.y,z:p.z});e.boxes(true)}
  // gracz: na chwilę traci sterowanie, leci plecami w ścianę i zbiera się z podłogi
  pinMe(dir,by){const g=this.Z.g,pl=g.pl;if(this.me||!pl.alive||pl.dn||pl.veh||g.pl.god)return;const q=this.me={k:'lec',t:0,by,...lot(this.w,pl.p,dir)};pl.gr=false;pl.v.set(q.dir.x*V0,1.6,q.dir.z*V0);pl.tilt.v+=1.2;this.w.shake=Math.max(this.w.shake,.45);g.audio.bash?.()}
  stepMe(dt){const q=this.me;if(!q)return;const g=this.Z.g,pl=g.pl,i=g.in;if(!pl.alive||pl.dn){this.me=null;pl.mob=1;return}q.t+=dt;i.mx=i.mz=0;i.sprint=false;i.fire=i.ads=false;i.jumpHeld=false;for(const a of['fire','jump','bash','grenade','reload','quick','next','charge','w1','w2','w3'])i.now.delete(a);
    if(q.k==='lec'){pl.mob=.02;const v=Math.hypot(pl.v.x,pl.v.z);if(q.t<.05||q.t<q.d/V0){pl.v.x=q.dir.x*V0;pl.v.z=q.dir.z*V0}if(q.t>=q.d/V0||q.t>.12&&v<3){q.k='lez';q.t=0;pl.v.x=pl.v.z=0;if(q.wall)this.slam(q.at,q.dir);pl.tilt.v+=q.wall?3:1.8;pl.recTP+=q.wall?.16:.28;pl.hurt((q.wall?DSL:DPAD)*1.6,q.by?.p||null,'zom',q.by);g.rend.flash=Math.max(g.rend.flash,.12)}}
    else{pl.mob=.04+.5*clamp((q.t-.7)/.4);i.crouch=q.t<.75;if(q.t>1.1){this.me=null;pl.mob=1;i.uncrouch?.()}}}
}
