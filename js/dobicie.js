// Dobicie: cios z bliska w plecy (albo w rannego wroga od przodu) pokazuje krótką scenę zza boku, w której obie postacie odgrywają nagrane ruchy.
// Działa tylko na boty, gdy grasz bez kolegów, bo u nich ta sama scena musiałaby iść co do klatki.
import * as THREE from 'three';
import {A,movLoad} from './assets.js';
import {Soldier} from './soldier.js';
import {GRP} from './config.js';
import {wear} from './career.js';
import {clamp,smooth,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),H=Math.PI/2,UP=V(0,1,0);
// d = odstęp postaci, h = chwila ciosu w nagraniu, sp = tempo, T = koniec sceny w nagraniu
const K={back:{d:.60,h:.90,sp:1.3,T:2.0},front:{d:.936,h:.733,sp:1.3,T:1.8}};
// postać odgrywa klip; k = płynne wejście z poprzedniej pozy
Soldier.prototype.mov=function(dt,c,t,back){const P=this.ps;if(this.mvc!==c){this.old.copy(P);this.mvc=c;this.mvt=0}this.mvt+=dt;P.begin();P.put(c,t,1);const k=smooth(clamp(this.mvt/.14));if(k<1)P.from(this.old,1-k);P.fk();(this.last??=new P.constructor()).copy(P);const w=this.wk;if(back)this.wk=1;this.write();this.wk=w};
export class Dobicie{
  constructor(g){this.g=g;this.w=g.w;this.c=null;this.s=null;movLoad()}
  // wróg na wyciągnięcie ręki; zwraca [wróg, rodzaj]
  find(){const g=this.g,pl=g.pl,a=g.arena,f=_f.set(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw));if(g.set.dob===false||!A.mv||g.net?.on||!a||a.br||a.zom||a.mode==='duel'||g.over||!pl.alive||pl.veh||pl.bt||pl.hk||pl.zip||pl.dn||!pl.gr||pl.prone||g.w.zg?.on)return null;let b=null,bd=1.75;
    for(const e of g.ai.list){if(!e.alive||e.net||e.team===pl.team||e.veh||e.bt||e.zip||e.dn||e.fall||e.safe>g.w.time||e.s.pn>.2||Math.abs(e.p.y-pl.p.y)>.35)continue;const x=e.p.x-pl.p.x,z=e.p.z-pl.p.z,d=Math.hypot(x,z);if(d>bd||d<.05||(x*f.x+z*f.z)/d<.72)continue;const back=Math.abs(angDiff(e.yaw,Math.atan2(-z,x)))<1.05,k=back?'back':e.hp<=e.max*.5&&Math.abs(angDiff(e.yaw,Math.atan2(-z,x)))>2.1?'front':null;if(!k||!g.w.sees(pl.eye,_a.copy(e.p).setY(e.p.y+1.2)))continue;b=[e,k];bd=d}return b}
  // miejsce kamery z boku: strona, po której jest więcej wolnego
  side(m,yaw){const w=this.w;let b=null;for(const s of[1,-1]){const d=V(Math.sin(yaw)*s,.06,Math.cos(yaw)*s).addScaledVector(V(Math.cos(yaw),0,-Math.sin(yaw)),-.42).normalize(),h=w.ray(m,d,2.6,GRP.qSolid),l=h?h.t-.25:2.35;if(!b||l>b.l+.3)b={d,l:Math.min(2.35,l)}}return b}
  try(){if(this.c)return true;const q=this.find();if(!q)return false;const g=this.g,pl=g.pl,[e,k]=q,D=K[k],yaw=Math.atan2(-(e.p.z-pl.p.z),e.p.x-pl.p.x),fx=Math.cos(yaw),fz=-Math.sin(yaw),to=V(e.p.x-fx*D.d,e.p.y,e.p.z-fz*D.d);const y=this.w.floorAt(to.x,to.y+.5,to.z,1.2);if(!(Math.abs(y-e.p.y)<.3))return false;to.y=y;
    if(!this.s)this.s=new Soldier(this.w.scene,'pistol',pl.team>1?1:pl.team);const s=this.s;if(g.car)wear(s,g.car.v.on,1);s.root.visible=true;s.mvc=null;s.knife(g.wp.kn?.k||'n_kiel',g.wp.kn?.id);s.ps.begin();s.ps.mix(A.soldier.clips.idle,0,1);s.ps.fk();s.knHands?.();
    const m=V(e.p.x-fx*D.d/2,e.p.y+1.25,e.p.z-fz*D.d/2);this.c={e,k,D,t:0,yaw,a:pl.p.clone(),to,ey:e.yaw,vy:k==='back'?yaw:yaw+Math.PI,m,cam:this.side(m,yaw),hit:0,q:g.rend.cam.quaternion.clone(),e0:pl.eye.clone(),pit:pl.pitch,hp:pl.hp};e.fz=1;e.path=null;e.v.set(0,0,0);pl.v.set(0,0,0);pl.safe=Math.max(pl.safe||0,this.w.time+1.8);g.wp.st='idle';g.audio.mech?.('sw');document.body.classList.add('emo');return true}
  pre(i){if(!this.c)return;i.mx=i.mz=0;i.lx=i.ly=0;i.fire=i.ads=false;i.jumpHeld=false;i.wheel=0;for(const a of['fire','jump','grenade','bash','reload','charge','crouch','quick','next','w1','w2','w3','emo','streak'])i.now.delete(a)}
  stop(){const c=this.c;if(!c)return;this.c=null;c.e.fz=0;c.e.s.mvc=null;const g=this.g;if(this.s)this.s.root.visible=false;g.wp.root.visible=true;document.body.classList.remove('emo');g.pl.yaw=c.yaw-H;g.rend.fr=0}
  update(dt){const c=this.c;if(!c)return;const g=this.g,w=this.w,pl=g.pl,{e,D,k}=c,s=this.s,C=A.mv;if(!pl.alive||e.gone||!e.alive&&!c.hit){this.stop();return}c.t+=dt;const t=c.t*D.sp,u=smooth(clamp(c.t/.16));pl.p.lerpVectors(c.a,c.to,u);pl.v.set(0,0,0);pl.sync();
    s.root.position.copy(pl.p);s.root.rotation.set(0,c.yaw,0);s.mov(dt,C[`finish_${k}_attacker`],t);s.lod(0,99);
    if(e.alive){e.yaw=c.ey+angDiff(c.ey,c.vy)*u;e.s.root.rotation.set(0,e.yaw,0);e.s.root.position.copy(e.p);e.s.mov(dt,C[`finish_${k}_victim`],t,1);e.s.lod(0,99)}
    // cios: dźwięk i krew od razu, a wróg osuwa się chwilę później
    if(!c.hit&&t>=D.h){c.hit=1;const p=V(c.m.x,e.p.y+1.2,c.m.z),d=V(Math.cos(c.yaw),0,-Math.sin(c.yaw));g.wp.kn?.snd?.('flesh');w.fx?.blood(p,d);w.shake=Math.max(w.shake,.10)}
    if(c.hit===1&&t>=D.h+.42){c.hit=2;const d=V(Math.cos(c.yaw),0,-Math.sin(c.yaw));e.fz=0;g.onHit(e.hurt(9999,{part:'torso',dir:d,point:V(e.p.x,e.p.y+1.2,e.p.z),from:pl.p,melee:1,by:'player',kn:g.wp.kn?.k}),false);w.fx?.blood(V(e.p.x,e.p.y+1.2,e.p.z),d)}
    if(t>=D.T){this.stop();return}g.wp.root.visible=false;
    const cam=g.rend.cam,at=_a.copy(c.m).addScaledVector(c.cam.d,Math.max(.5,c.cam.l-.12*c.t)),o=clamp((D.T-t)/.22),v=Math.min(u,smooth(o));cam.position.copy(at).lerp(_b.copy(pl.p).setY(pl.p.y+1.65),1-v);_m.lookAt(at,_b.copy(c.m).setY(c.m.y-.12),UP);_q.setFromRotationMatrix(_m);cam.quaternion.copy(o<1?_e.setFromEuler(_r.set(c.pit*.3,c.yaw-H,0,'YXZ')):c.q).slerp(_q,v);cam.updateMatrixWorld()}
  end(){this.stop();this.s?.remove(this.w);this.s=null}
}
const _a=V(),_b=V(),_f=V(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Quaternion(),_r=new THREE.Euler();
