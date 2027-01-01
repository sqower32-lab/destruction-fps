// Szkielet postaci: próbkowanie i mieszanie klipów, warstwy addytywne, kinematyka prosta i odwrotna.
import * as THREE from 'three';
import {A} from './assets.js';
import {clamp,lerp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
export let B,PA,ID,REST,INV,OFF; export const LIMB={}, UP=new Set(), LOW=new Set(), BODY=new Set(), LEGS=new Set(), GRIP={};
export function initSkel(){const s=A.soldier;B=s.bones;PA=B.map(b=>b.p);ID=Object.fromEntries(B.map((b,i)=>[b.n,i]));OFF=B.map(b=>V(...b.o));REST=[];B.forEach((b,i)=>{REST[i]=OFF[i].clone();if(b.p>=0)REST[i].add(REST[b.p])});INV=REST.map(r=>new THREE.Matrix4().makeTranslation(-r.x,-r.y,-r.z));
  for(const n of['spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','weapon'])UP.add(ID[n]);B.forEach((b,i)=>{if(!UP.has(i))LOW.add(i)});LOW.hp=1;/* ciało bez rąk i broni; nogi z samym pochyleniem tułowia */for(const i of LOW){BODY.add(i);LEGS.add(i)}for(const n of['spine','chest','neck','head'])BODY.add(ID[n]);LEGS.add(ID.spine);BODY.hp=LEGS.hp=1;
  for(const[k,a,b,c,p]of[['armL','armL','foreL','handL',-1],['armR','armR','foreR','handR',-1],['legL','thighL','shinL','footL',1],['legR','thighR','shinR','footR',1]])LIMB[k]=limb(ID[a],ID[b],ID[c],V(p,0,0));
  for(const c of['L','R']){const g=s.grip[c];GRIP[c]={p:V(...g.p),q:Q().set(...g.q)}}}
const basis=(o,d,n)=>{_a.copy(d).normalize();_b.copy(n).addScaledVector(_a,-n.dot(_a)).normalize();_c.crossVectors(_a,_b);return o.makeBasis(_a,_b,_c)};
function limb(a,b,c,pole){const d0=REST[b].clone().sub(REST[a]),d1=REST[c].clone().sub(REST[b]),l1=d0.length(),l2=d1.length();d0.normalize();d1.normalize();const n0=V().crossVectors(d0,pole).normalize();return{a,b,c,l1,l2,n0,b0:basis(new THREE.Matrix4(),d0,n0).clone().transpose(),b1:basis(new THREE.Matrix4(),d1,n0).clone().transpose()}}
const _a=V(),_b=V(),_c=V(),_u=V(),_p=V(),_k=V(),_e=V(),_n=V(),_v=V(),_m=new THREE.Matrix4(),_q=Q(),_r=Q(),_s=Q();
// Poza: obroty lokalne q, biodra hp, broń wp (względem klatki piersiowej), chwyt dłoni gl/gr
export class Pose{
  constructor(){const n=B.length;this.q=B.map(Q);this.w=B.map(Q);this.p=B.map(()=>V());this.hp=V();this.wp=V();this.gl=1;this.gr=1;this.sum=0;this.n=n}
  begin(){this.sum=0}
  // odczyt klatki klipu z interpolacją
  read(c,t,j,o){const f=this.f,i=this.i,n=this.n,a=(i*n+j)*4,b=a+n*4,q=c.q;let x=q[a],y=q[a+1],z=q[a+2],w=q[a+3];const X=q[b],Y=q[b+1],Z=q[b+2],W=q[b+3],s=x*X+y*Y+z*Z+w*W<0?-f:f,g=1-f;x=x*g+X*s;y=y*g+Y*s;z=z*g+Z*s;w=w*g+W*s;const l=1/Math.sqrt(x*x+y*y+z*z+w*w);return o.set(x*l,y*l,z*l,w*l)}
  at(c,t){const x=(c.loop?((t/c.T)%1+1)%1:clamp(t/c.T))*c.n;this.i=Math.min(c.n-1,x|0);this.f=x-this.i}
  // klip z wagą: kolejne wywołania po begin() dają średnią ważoną
  mix(c,t,w){if(w<.004)return;this.sum+=w;this.put(c,t,w/this.sum)}
  // nałożenie klipu na bieżącą pozę (mask = tylko wybrane kości)
  put(c,t,k,mask){if(k<=0)return;this.at(c,t);const f=this.f,g=this.i*3,h=c.h,W=c.w,q=this.q;for(let j=0;j<this.n;j++){if(mask&&!mask.has(j))continue;if(k>=.999)this.read(c,t,j,q[j]);else{this.read(c,t,j,_q);const a=q[j],s=a.dot(_q)<0?-k:k,r=1-k;a.set(a.x*r+_q.x*s,a.y*r+_q.y*s,a.z*r+_q.z*s,a.w*r+_q.w*s).normalize()}}
    if(!mask||mask.hp)this.hp.lerp(_v.set(lerp(h[g],h[g+3],f),lerp(h[g+1],h[g+4],f),lerp(h[g+2],h[g+5],f)),k);if(mask?.hp)return;this.wp.lerp(_v.set(lerp(W[g],W[g+3],f),lerp(W[g+1],W[g+4],f),lerp(W[g+2],W[g+5],f)),k);
    const G=c.g,l=this.i*2;this.gl=lerp(this.gl,lerp(G[l],G[l+2],f)/255,k);this.gr=lerp(this.gr,lerp(G[l+1],G[l+3],f)/255,k)}
  // warstwa addytywna: różnica między chwilą t a pierwszą klatką klipu
  add(c,t,k,mask){if(k<=0)return;this.at(c,t);const f=this.f,i=this.i,g=i*3,W=c.w,h=c.h;for(let j=0;j<this.n;j++){if(mask&&!mask.has(j))continue;this.i=i;this.f=f;this.read(c,t,j,_q);this.i=0;this.f=0;this.read(c,0,j,_r);_q.premultiply(_r.invert());if(k<1)_q.slerp(_s.identity(),1-k);this.q[j].multiply(_q)}
    this.wp.x+=(lerp(W[g],W[g+3],f)-W[0])*k;this.wp.y+=(lerp(W[g+1],W[g+4],f)-W[1])*k;this.wp.z+=(lerp(W[g+2],W[g+5],f)-W[2])*k;if(!mask){this.hp.x+=(lerp(h[g],h[g+3],f)-h[0])*k;this.hp.y+=(lerp(h[g+1],h[g+4],f)-h[1])*k;this.hp.z+=(lerp(h[g+2],h[g+5],f)-h[2])*k}}
  copy(o){for(let i=0;i<this.n;i++)this.q[i].copy(o.q[i]);this.hp.copy(o.hp);this.wp.copy(o.wp);this.gl=o.gl;this.gr=o.gr}
  // przejście z zapamiętanej pozy
  from(o,k){if(k<=0)return;for(let i=0;i<this.n;i++)this.q[i].slerp(o.q[i],k);this.hp.lerp(o.hp,k);this.wp.lerp(o.wp,k)}
  fk(){const wi=ID.weapon;for(let i=0;i<this.n;i++){const p=PA[i];if(p<0){this.w[i].copy(this.q[i]);this.p[i].copy(this.hp)}else{this.w[i].multiplyQuaternions(this.w[p],this.q[i]);this.p[i].copy(i===wi?this.wp:OFF[i]).applyQuaternion(this.w[p]).add(this.p[p])}}}
  // obrót kości wokół osi w układzie postaci
  turn(i,axis,a){if(Math.abs(a)<.002)return;const p=PA[i];_q.identity();for(let k=p;k>=0;k=PA[k])_q.premultiply(this.q[k]);_n.copy(axis).applyQuaternion(_q.invert());this.q[i].premultiply(_r.setFromAxisAngle(_n,a))}
  // dwukostne IK; biegun = bieżące położenie łokcia lub kolana, więc zgięcie zostaje z animacji
  ik(l,tg,rot,pole){const A0=this.p[l.a];_u.copy(tg).sub(A0);const L=clamp(_u.length(),.06,l.l1+l.l2-.003);_u.normalize();const ca=clamp((l.l1*l.l1+L*L-l.l2*l.l2)/(2*l.l1*L),-1,1);if(pole)_p.copy(pole);else _p.copy(this.p[l.b]).sub(A0);_p.addScaledVector(_u,-_p.dot(_u));if(_p.lengthSq()<1e-6)_p.set(0,-1,0).addScaledVector(_u,_u.y);_p.normalize();
    _k.copy(A0).addScaledVector(_u,l.l1*ca).addScaledVector(_p,l.l1*Math.sqrt(1-ca*ca));_e.copy(A0).addScaledVector(_u,L);_n.crossVectors(_u,_p);if(rot)_s.copy(rot);else _s.copy(this.w[l.c]);
    basis(_m,_v.copy(_k).sub(A0),_n).multiply(l.b0);this.w[l.a].setFromRotationMatrix(_m);basis(_m,_v.copy(_e).sub(_k),_n).multiply(l.b1);this.w[l.b].setFromRotationMatrix(_m);this.p[l.b].copy(_k);this.p[l.c].copy(_e);this.w[l.c].copy(_s);
    this.q[l.a].copy(_q.copy(this.w[PA[l.a]]).invert()).multiply(this.w[l.a]);this.q[l.b].copy(_q.copy(this.w[l.a]).invert()).multiply(this.w[l.b]);this.q[l.c].copy(_q.copy(this.w[l.b]).invert()).multiply(this.w[l.c])}
}
