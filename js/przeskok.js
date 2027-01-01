// Przechodzenie nad przeszkodą: nagrany ruch (A.mv, klipy aj_v*) dopasowany do miejsca i wysokości murka. Niski: sus bez rąk, średni: nogi bokiem i dłoń na górze, wysoki: przysiad na krawędzi albo nogi podkurczone.
// Klip idzie w tempie, w jakim ciało zbliża się do murka, dłoń stoi w jednym miejscu świata, a stopy zawsze przechodzą powyżej krawędzi.
import * as THREE from 'three';
import {GRP} from './config.js';
import {CX} from './cx.js';
import {A} from './assets.js';
import {ID,LIMB,BODY} from './skel.js';
import {clamp,smooth,lerp,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),DN=V(0,-1,0),_t=V(),_h=V(),_p=V(),_q=new THREE.Quaternion(),WHL=new THREE.Quaternion().setFromEuler(new THREE.Euler(.2,.15,-.75));
// wysokość przeszkody przed postacią i odległość do jej przedniej krawędzi; yaw jak w root.rotation.y żołnierza
export function topAt(w,p,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);let b=0,f=.45;for(let d=.1;d<1.25;d+=.16){const h=w.ray(V(p.x+c*d,p.y+1.75,p.z-s*d),DN,1.6,GRP.qSolid),t=h?h.point.y-p.y:0;if(t>.3&&t>b+.12){b=t;f=d-.08}}return{top:b>.3?clamp(b,.35,1.45):.8,d:f}}
export function begin(S,o){const M=A.mv;if(!M?.aj_v1)return;const r=S.root,y=r.rotation.y,c=Math.cos(y),s=Math.sin(y),h=o.top,d=clamp(o.d??.5,.1,1.6)+.14,f=Math.random(),q=M['aj_v'+(h<.62?1:h>1?f<.55?4:5:S.spd>5.2||f<.6?2:3)];
  S.vl={q,t:0,c:clamp(q.x-d/q.v,0,q.x-.06),top:h,x:r.position.x+c*d+s*-.30,y:r.position.y+h,z:r.position.z-s*d+c*-.30,g:r.position.y,w:0,cs:c,sn:s}}
// przed policzeniem kości: klip na całe ciało poza rękami i bronią
export function pre(S,dt,P){const q=S.vl,C=q.q,r=S.root.position,v=Math.max(2.5,S.spd),dx=(q.x-r.x)*q.cs-(q.z-r.z)*q.sn;q.t+=dt;q.c+=dt*(q.c<C.x?clamp((C.x-dx/C.v-q.c)/Math.max(dt,.004),.5,2.4):/* lądowanie czeka na ziemię */S.fly&&q.c>C.T-.24?.15:clamp(v/C.v,1,1.45));
  if(q.c>=C.T||q.t>1.6){S.vl=null;S.ph=C.ph;S.land=Math.max(S.land,.4);return}const w=q.w=smooth(clamp(q.t/.09))*(1-smooth(clamp((q.c-C.T+.13)/.13))),b=P.hp.y;P.put(C,q.c,w,BODY);
  // biodra na wysokości z nagrania, mierzonej od górnej krawędzi murka
  const i=Math.min(C.n,Math.round(q.c/C.T*C.n))*3,on=q.c>C.x&&r.y>q.y-.12;P.hp.y=lerp(b,clamp(q.y-r.y+C.h[i+1]-C.top,on?.74:.5,1.3),w)}
// po policzeniu kości: stopy nad krawędzią i dłoń na murku
export function post(S,P){const q=S.vl,C=q.q,w=q.w,r=S.root.position,dx=(q.x-r.x)*q.cs-(q.z-r.z)*q.sn,dz=(q.x-r.x)*q.sn+(q.z-r.z)*q.cs,ed=q.y-r.y,fl=q.g-r.y+.085;
  for(const l of[LIMB.legR,LIMB.legL]){const p=P.p[l.c],n=1-clamp((Math.abs(p.x-dx)-.24)/.16),y=Math.max(fl,lerp(-9,ed+.10,n>0?1:0)),up=Math.min(y-p.y,.45)*w*(p.y<fl?1:n);if(up>.004){_t.copy(p);_t.y=Math.min(p.y+up,P.p[0].y-.05);P.ik(l,_t)}}
  if(C.d){const a=P.p[LIMB.armL.a],hw=w*smooth(clamp((q.c-C.d[0]+.09)/.09))*(1-smooth(clamp((q.c-C.d[1])/.10)))*(1-smooth(clamp((_h.set(dx,ed+.05,dz).distanceTo(a)-.60)/.16)));if(hw>.01){const l=LIMB.armL;_t.lerpVectors(P.p[l.c],_h,hw);_q.copy(P.w[l.c]).slerp(WHL,hw);P.ik(l,_t,_q,_p.set(-.5,.2,-.6))}}}
// ---------------------------------------------------------------- boty: skrót przez murek, gdy ścieżka obchodzi go naokoło
export function tryVault(e,dt){if((e.vbc=(e.vbc??Math.random()*.4)-dt)>0)return false;e.vbc=.22+Math.random()*.1;const w=e.w,p=e.p,L=e.path;if(!L||!e.run||e.hop||e.hv||e.fall||e.leap||e.busy||e.sl>0||e.dn||e.throwT>0||w.zg?.on||CX.pg<0||(e.sz||1)>1.15)return false;
  let acc=0,best=null,bg=.42,a=p;for(let i=e.pi;i<L.length&&acc<11;i++){const b=L[i],l=Math.hypot(b.x-a.x,b.z-a.z);for(let k=.4;k<l+.39;k+=.4){const f=Math.min(1,k/(l||1)),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,d=Math.hypot(x-p.x,z-p.z);if(d<1.15||d>3.6||Math.abs(a.y+(b.y-a.y)*f-p.y)>.4)continue;const g=acc+l*f-d;if(g>bg){bg=g;best={x,z,d,i}}}acc+=l;a=b}
  if(!best)return false;const f=V((best.x-p.x)/best.d,0,(best.z-p.z)/best.d),at=(d,y)=>V(p.x+f.x*d,p.y+y,p.z+f.z*d),h=w.ray(at(0,.32),f,best.d,GRP.qSolid);if(!h||h.t>1.3||h.data?.t==='glass')return false;if(w.ray(at(0,1.35),f,best.d+.2,GRP.qSolid))return false;
  let top=0,far=0;for(let d=h.t+.12;d<=h.t+1.5;d+=.18){const g=w.ray(at(d,1.34),DN,1.05,GRP.qSolid);if(!g){far=d;break}top=Math.max(top,1.34-g.t)}if(!far||top<.36||top>1.18||w.ray(at(0,Math.min(1.95,top+1.0)),f,far+.4,GRP.qSolid))return false;
  const D=far+.38,n=w.nav,b=at(D,0),c=n.cell(b);if(c<0)return false;const by=n.hAt(b.x,b.z,p.y);if(!(Math.abs(by-p.y)<.45)||Math.hypot(n.pos(c).x-b.x,n.pos(c).z-b.z)>.5)return false;for(const o of e.m.list)if(o!==e&&o.alive&&o.vb&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<1.2)return false;
  e.vb={a:p.clone(),b:V(b.x,by,b.z),d:h.t,t:0,T:clamp(D/4.4,.44,.72),top,i:best.i,yaw:Math.atan2(-f.z,f.x),f};w.audio?.step(p,'planks',.9,false);return true}
export function vbStep(e,dt){const q=e.vb;q.t+=dt;const s=Math.min(1,q.t/q.T),v=Math.hypot(q.b.x-q.a.x,q.b.z-q.a.z)/q.T;e.p.x=lerp(q.a.x,q.b.x,s);e.p.z=lerp(q.a.z,q.b.z,s);e.p.y=lerp(q.a.y,q.b.y,s)+Math.sin(Math.PI*Math.pow(s,.85))*Math.max(.14,q.top-.36);e.v.set(q.f.x*v,0,q.f.z*v);e.yaw+=angDiff(e.yaw,q.yaw)*Math.min(1,dt*14);if(s>=1){e.vb=null;e.p.y=q.b.y;e.stuck=0;if(e.path){e.pi=Math.min(q.i,e.path.length-1)}e.vbc=3+Math.random()*5}}
