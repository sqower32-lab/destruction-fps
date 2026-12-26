// Parkour gracza: bieg po ścianie, wybieg w górę po ścianie i przeskok przez niskie przeszkody bez zatrzymania.
import * as THREE from 'three';
import {GRP} from './config.js';
import {clamp,damp,lerp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// ściana obok albo przed graczem: pionowa, wysoka na wysokości bioder i głowy
const wallAt=(p,d,l)=>{const w=p.w;for(const y of[.55,1.35]){const h=w.ray(V(p.p.x,p.p.y+y,p.p.z),d,l,GRP.qSolid);if(!h||h.data.t==='glass'||Math.abs(h.normal.y)>.2)return null;if(y>1)return h}return null};
export const Park={
  ok(p){return!p.zg&&!p.claw&&!p.veh&&!p.dn&&!p.chute&&!p.nopk&&!p.mant&&p.cr<.5},
  ground(p){p.wrN=0;p.wcN=0;p.wrO=null},
  // --- bieg po ścianie ---
  try(p,f,r,mz){if(p.wrN>=2||p.air<.07||mz<.3||p.v.y>5||p.v.y<-7||!this.ok(p))return false;const hs=Math.hypot(p.v.x,p.v.z);if(hs<4.6)return false;
    for(const s of[1,-1]){const h=wallAt(p,r.clone().multiplyScalar(s),.66);if(!h)continue;const n=V(h.normal.x,0,h.normal.z).normalize(),t=V(-n.z,0,n.x);if(t.dot(f)<0)t.negate();if(t.dot(f)<.42||p.v.x*t.x+p.v.z*t.z<3.8)continue;if(p.wrO&&p.wrO.dot(n)>.8&&p.p.y>p.wrY-.4)continue;
      p.wr={n,t,s,T:0,L:p.pk?.feet?1.75:1.35,v:clamp(hs*1.05,8,11.2),st:0};p.wrN++;p.wrO=n.clone();p.wrY=p.p.y;p.v.y=Math.max(p.v.y*.5,1.9);p.slide=0;p.w.audio?.step(p.p,'concrete',1.1);p.onWall?.(s);return true}return false},
  run(p,dt,i,mz){const q=p.wr,w=p.w;q.T+=dt;const h=wallAt(p,q.n.clone().negate(),1.0),end=j=>{p.wr=null;p.wrE=w.time;if(j){p.v.set(q.t.x*Math.max(7.4,q.v*.86)+q.n.x*5.6,6.1*(p.jk||1),q.t.z*Math.max(7.4,q.v*.86)+q.n.z*5.6);p.wjT=w.time;p.wj=1;p.air=.02;p.jb=0;w.audio?.step(p.p,'concrete',1.2);w.fx?.dust(V(p.p.x-q.n.x*.3,p.p.y+.4,p.p.z-q.n.z*.3),[.6,.56,.5],3,.4);p.tilt.v-=q.s*1.6}};
    if(i.hit('jump')){end(1);return}if(!h||mz<.2||i.crouch||q.T>q.L||p.gr||!this.ok(p)){end(0);return}
    const n=V(h.normal.x,0,h.normal.z).normalize();if(n.dot(q.n)>.6){const t=V(-n.z,0,n.x);if(t.dot(q.t)<0)t.negate();q.n.copy(n);q.t.copy(t)}
    const k=q.T/q.L,pull=clamp(h.t-.40,-.2,.3)*8;p.v.x=q.t.x*q.v-q.n.x*pull;p.v.z=q.t.z*q.v-q.n.z*pull;p.v.y=damp(p.v.y,lerp(1.5,-3.4,k*k),9,dt);p.wjT=w.time;
    if((q.st-=dt)<=0){q.st=.20;w.audio?.step(p.p,h.data.lay||'concrete',.95);w.fx?.dust(V(p.p.x-q.n.x*.34,p.p.y+.15,p.p.z-q.n.z*.34),[.6,.56,.5],1,.25);p.tilt.v+=(q.ft=-(q.ft||1))*.35}},
  // --- wybieg w górę: skok na wprost ściany, której nie da się od razu złapać ---
  up(p,f,mz){if(p.wcN||mz<.4||!this.ok(p)||p.v.y<-5)return false;const h=wallAt(p,f,.80);if(!h||-(h.normal.x*f.x+h.normal.z*f.z)<.72)return false;const c=p.w.ray(V(p.p.x,p.p.y+p.h-.1,p.p.z),V(0,1,0),.7,GRP.qSolid);if(c)return false;p.wcN=1;p.wc={T:0,L:p.pk?.feet?.50:.42,n:V(h.normal.x,0,h.normal.z).normalize(),st:0};p.gr=false;p.air=.05;p.slide=0;p.w.audio?.step(p.p,'concrete',1);return true},
  climb(p,dt,i,mz,f){const q=p.wc,w=p.w;q.T+=dt;const h=wallAt(p,f,1.0);if(i.hit('jump')&&q.T>.12){p.wc=null;p.v.set(q.n.x*5.6,5.4*(p.jk||1),q.n.z*5.6);p.wjT=w.time;p.wj=1;p.jb=0;w.audio?.step(p.p,'concrete',1.1);return}
    if(p.mantle()){p.wc=null;return}if(!h||mz<.3||q.T>q.L){p.wc=null;p.v.y=Math.min(p.v.y,2.4);return}
    p.v.x=damp(p.v.x,-q.n.x*1.2,12,dt);p.v.z=damp(p.v.z,-q.n.z*1.2,12,dt);p.v.y=lerp(5.6,2.6,q.T/q.L)*Math.sqrt(p.w.grav<.9?1:1);if((q.st-=dt)<=0){q.st=.13;w.audio?.step(p.p,'concrete',.9);w.fx?.dust(V(p.p.x-q.n.x*.34,p.p.y+.2,p.p.z-q.n.z*.34),[.6,.56,.5],1,.25);p.tilt.v+=(q.ft=-(q.ft||1))*.5}},
  // --- przeskok: przeszkoda do pasa, a za nią wolne miejsce; gracz leci dalej z tą samą prędkością ---
  vault(p,f,top,near,sp){if(top>1.32||top<.42||sp<5)return null;const w=p.w,y=p.p.y+top;let far=0;for(let d=near+.25;d<=near+1.55;d+=.25){const h=w.ray(V(p.p.x+f.x*d,y+.45,p.p.z+f.z*d),V(0,-1,0),.45+Math.min(.45,top*.6),GRP.qSolid);if(!h){far=d;break}}if(!far)return null;
    const b=V(p.p.x+f.x*(far+.24),y+.06,p.p.z+f.z*(far+.24));if(!p.fits(b.x,b.y-.25,b.z)||!p.fits(p.p.x+f.x*(near+.25),y+.05,p.p.z+f.z*(near+.25)))return null;const o=V(p.p.x,y+.42,p.p.z);if(w.ray(o,f,far+.3,GRP.qSolid))return null;const L=far+.24,v=clamp(sp,6.5,11);return{a:p.p.clone(),b,t:0,T:L/v,top,v,ov:1}}
};
