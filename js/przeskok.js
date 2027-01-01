// Przechodzenie nad przeszkodą liczone na bieżąco: niski murek bez rąk, średni z jedną dłonią na górze i nogami bokiem, wysoki z przysiadem na krawędzi.
// Dłoń stoi w jednym miejscu świata, a ciało przesuwa się nad nią; stopy zawsze przechodzą powyżej krawędzi.
import * as THREE from 'three';
import {GRP} from './config.js';
import {CX} from './cx.js';
import {ID,LIMB} from './skel.js';
import {clamp,smooth,lerp,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),X=V(1,0,0),Z=V(0,0,1),DN=V(0,-1,0),_t=V(),_p=V(),_q=new THREE.Quaternion(),WHL=new THREE.Quaternion().setFromEuler(new THREE.Euler(.2,.15,-.75));
// wysokość przeszkody tuż przed postacią; yaw jak w root.rotation.y żołnierza
export function topAt(w,p,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);let b=0;for(const d of[.35,.6,.85]){const h=w.ray(V(p.x+c*d,p.y+1.75,p.z-s*d),DN,1.6,GRP.qSolid);if(h)b=Math.max(b,h.point.y-p.y)}return b>.3?clamp(b,.35,1.45):.8}
export function begin(S,top){const r=S.root,y=r.rotation.y,c=Math.cos(y),s=Math.sin(y),d=.50;S.vl={t:0,T:.44+.16*clamp(top),h:top,x:r.position.x+c*d+s*-.20,y:r.position.y+top,z:r.position.z-s*d+c*-.20,w:0}}
// przed policzeniem kości: tułów, biodra i broń
export function pre(S,dt,P){const q=S.vl;q.t+=dt;const s=q.t/q.T;if(s>=1){S.vl=null;S.land=Math.max(S.land,.55);return}const w=q.w=smooth(clamp(s/.20))*(1-smooth(clamp((s-.74)/.26))),m=clamp((q.h-.45)/.35),hi=clamp((q.h-.9)/.3);q.s=s;q.m=m;q.hi=hi;
  P.turn(1,Z,-(.16+.12*m+.20*hi)*w);P.turn(2,Z,-(.10+.08*m)*w);P.turn(0,X,-.26*m*w);P.turn(ID.head,Z,(.14+.16*m)*w);P.turn(ID.head,X,.16*m*w);P.hp.y-=(.05+.09*m+.10*hi)*w;P.hp.z+=.05*m*w;
  if(m>.02){_q.setFromAxisAngle(Z,.62*m*w);P.q[ID.weapon].multiply(_q);P.wp.y+=.03*m*w}}
// po policzeniu kości: nogi i dłoń na murku
export function post(S,P){const q=S.vl,w=q.w,r=S.root,y=r.rotation.y,c=Math.cos(y),n=Math.sin(y),dx=q.x-r.position.x,dz=q.z-r.position.z,ed=q.y-r.position.y,hy=P.p[0].y;
  for(const[l,z,o]of[[LIMB.legR,1,0],[LIMB.legL,-1,.16]]){const p=P.p[l.c],s=clamp((q.s-o)/(1-.16)),u=Math.sin(Math.PI*clamp(s*1.06)),k=w*clamp(u*1.5);if(k<.01)continue;
    _t.set(lerp(lerp(-.30,.16,z>0?1:0),.34,s),hy-lerp(.52,.46,q.m)+.06*u,lerp(.11*z,.30+.10*z,q.m*(1-q.hi*.7)));const near=1-clamp((Math.abs(dx*c-dz*n-_t.x)-.25)/.25);if(near>0)_t.y=Math.max(_t.y,lerp(_t.y,ed+.13,near));_t.y=Math.min(_t.y,hy-.20);_t.lerpVectors(p,_t,k);P.ik(l,_t,null,_p.set(.9,.35,.10*z))}
  if(q.m>.05){const hw=q.m*smooth(clamp(q.s/.22))*(1-smooth(clamp((q.s-.58)/.20)));if(hw>.01){const l=LIMB.armL;_t.set(dx*c-dz*n,ed+.05,dx*n+dz*c);_t.lerpVectors(P.p[l.c],_t,hw);_q.copy(P.w[l.c]).slerp(WHL,hw);P.ik(l,_t,_q,_p.set(-.5,.2,-.6))}}}
// ---------------------------------------------------------------- boty: skrót przez murek, gdy ścieżka obchodzi go naokoło
export function tryVault(e,dt){if((e.vbc=(e.vbc??Math.random()*.4)-dt)>0)return false;e.vbc=.22+Math.random()*.1;const w=e.w,p=e.p,L=e.path;if(!L||!e.run||e.hop||e.hv||e.fall||e.leap||e.busy||e.sl>0||e.dn||e.throwT>0||w.zg?.on||CX.pg<0||(e.sz||1)>1.15)return false;
  let acc=0,best=null,bg=.42,a=p;for(let i=e.pi;i<L.length&&acc<11;i++){const b=L[i],l=Math.hypot(b.x-a.x,b.z-a.z);for(let k=.4;k<l+.39;k+=.4){const f=Math.min(1,k/(l||1)),x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,d=Math.hypot(x-p.x,z-p.z);if(d<1.15||d>3.6||Math.abs(a.y+(b.y-a.y)*f-p.y)>.4)continue;const g=acc+l*f-d;if(g>bg){bg=g;best={x,z,d,i}}}acc+=l;a=b}
  if(!best)return false;const f=V((best.x-p.x)/best.d,0,(best.z-p.z)/best.d),at=(d,y)=>V(p.x+f.x*d,p.y+y,p.z+f.z*d),h=w.ray(at(0,.32),f,best.d,GRP.qSolid);if(!h||h.t>1.3||h.data?.t==='glass')return false;if(w.ray(at(0,1.35),f,best.d+.2,GRP.qSolid))return false;
  let top=0,far=0;for(let d=h.t+.12;d<=h.t+1.5;d+=.18){const g=w.ray(at(d,1.34),DN,1.05,GRP.qSolid);if(!g){far=d;break}top=Math.max(top,1.34-g.t)}if(!far||top<.36||top>1.18||w.ray(at(0,Math.min(1.95,top+1.0)),f,far+.4,GRP.qSolid))return false;
  const D=far+.38,n=w.nav,b=at(D,0),c=n.cell(b);if(c<0)return false;const by=n.hAt(b.x,b.z,p.y);if(!(Math.abs(by-p.y)<.45)||Math.hypot(n.pos(c).x-b.x,n.pos(c).z-b.z)>.5)return false;for(const o of e.m.list)if(o!==e&&o.alive&&o.vb&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<1.2)return false;
  e.vb={a:p.clone(),b:V(b.x,by,b.z),t:0,T:clamp(D/4.4,.44,.72),top,i:best.i,yaw:Math.atan2(-f.z,f.x),f};w.audio?.step(p,'planks',.9,false);return true}
export function vbStep(e,dt){const q=e.vb;q.t+=dt;const s=Math.min(1,q.t/q.T),v=Math.hypot(q.b.x-q.a.x,q.b.z-q.a.z)/q.T;e.p.x=lerp(q.a.x,q.b.x,s);e.p.z=lerp(q.a.z,q.b.z,s);e.p.y=lerp(q.a.y,q.b.y,s)+Math.sin(Math.PI*Math.pow(s,.85))*Math.max(.14,q.top-.36);e.v.set(q.f.x*v,0,q.f.z*v);e.yaw+=angDiff(e.yaw,q.yaw)*Math.min(1,dt*14);if(s>=1){e.vb=null;e.p.y=q.b.y;e.stuck=0;if(e.path){e.pi=Math.min(q.i,e.path.length-1)}e.vbc=3+Math.random()*5}}
