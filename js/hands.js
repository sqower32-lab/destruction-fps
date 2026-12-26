// Dłonie gracza: jedna skóra z rękawem na 17 kościach, chwyty mieszane płynnie, przedramię podąża za łokciem.
import * as THREE from 'three';
import {A} from './assets.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),X=V(1,0,0);
export class Arm{
  constructor(parent,side,mat,watch){const H=A.hands;this.side=side;const add=g=>{const m=new THREE.SkinnedMesh(g,mat);m.frustumCulled=false;m.renderOrder=-10;return m};this.m=add(H.geo[side]);const rest=[];this.b=H.bones.map((b,i)=>{const o=new THREE.Bone();o.position.set(...b[side]);rest[i]=o.position.clone();if(b.p>=0){rest[i].add(rest[b.p]);this.b_[b.p].add(o)}else this.m.add(o);(this.b_??=[]).push(o);return o});this.sk=new THREE.Skeleton(this.b,rest.map(r=>new THREE.Matrix4().makeTranslation(-r.x,-r.y,-r.z)));const I=new THREE.Matrix4();this.m.bind(this.sk,I);if(watch){this.w=add(H.geo.W);this.w.bind(this.sk,I);this.m.add(this.w)}
    this.q=H.pose.rest[side].map(q=>q.clone());this.p=V();this.r=Q();parent.add(this.m)}
  b_=null;
  // przejście do chwytu; k = szybkość, mix = domieszka drugiego chwytu
  pose(n,k,mix,f=0){const P=A.hands.pose[n][this.side],R=f>0?A.hands.pose[mix][this.side]:null;for(let i=0;i<15;i++){_q.copy(P[i]);if(R)_q.slerp(R[i],f);this.q[i].slerp(_q,k);this.b[i+2].quaternion.copy(this.q[i])}}
  // nadgarstek, obrót dłoni i położenie łokcia w układzie kamery
  set(w,q,e){this.p.copy(w);this.r.copy(q);const[f,h]=this.b;h.position.copy(w);h.quaternion.copy(q);f.position.copy(w);_x.copy(w).sub(e).normalize();_h.copy(X).applyQuaternion(q);{const a=_x.angleTo(_h);if(a>BEND)_x.lerpVectors(_h,_x,Math.sin(BEND)/(Math.sin(BEND)+Math.sin(Math.min(3,a-BEND)))).normalize()}f.quaternion.setFromUnitVectors(_h,_x).multiply(q)}
  set visible(v){this.m.visible=v}
  get visible(){return this.m.visible}
}
// nadgarstek zgina się najwyżej o tyle; dalej ucieka łokieć
const BEND=.62;
const _q=Q(),_x=V(),_h=V();
