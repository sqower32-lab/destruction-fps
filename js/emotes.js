// Emotki: pozy liczone na żywo na szkielecie żołnierza, wybór z paska, widok zza pleców na czas emotki i przesyłanie kolegom.
import * as THREE from 'three';
import {A} from './assets.js';
import {Soldier} from './soldier.js';
import {LIMB,ID} from './skel.js';
import {GRP} from './config.js';
import {clamp,damp,smooth,rnd,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),TAU=Math.PI*2,$=i=>document.getElementById(i);
// klucz, nazwa, czas trwania (0 = aż do ruchu), rysunek na przycisk
export const EMO=[
  {k:'salut',t:'Salut',T:2.6,i:'<circle cx="11" cy="6" r="3"/><path d="M7 22v-9h8v9M15 13l4-1-5.500-6"/>'},
  {k:'macha',t:'Machanie',T:3,i:'<circle cx="10" cy="7" r="3"/><path d="M6 22v-9h8v9M14 14l4-4V3M20 3l2-1M21 7h2"/>'},
  {k:'taniec',t:'Taniec',T:0,i:'<circle cx="12" cy="5" r="3"/><path d="M12 9v7l-4 6M12 16l5 5M12 11l-7-3M12 11l6 3 3-4"/>'},
  {k:'pompki',t:'Pompki',T:0,i:'<circle cx="19.500" cy="9" r="2.500"/><path d="M16 11L3 18M15 12v7M3 18l-1 2"/>'}];
// obrót dłoni: dokąd wskazują palce (f) i kciuk (t); s = 1 prawa, -1 lewa
const _m=new THREE.Matrix4(),_n=new THREE.Matrix4(),a_=V(),b_=V(),c_=V(),hand=(o,s,f,t)=>{const S=Math.SQRT1_2;a_.set(0,-S,S*s);b_.copy(X);c_.crossVectors(a_,b_);_n.makeBasis(a_,b_,c_).transpose();a_.set(...f).normalize();b_.set(...t).addScaledVector(a_,-(t[0]*a_.x+t[1]*a_.y+t[2]*a_.z)).normalize();c_.crossVectors(a_,b_);_m.makeBasis(a_,b_,c_).multiply(_n);return o.setFromRotationMatrix(_m)};
const _q=Q(),_t=V(),_p=V();
const arm=(P,s,x,y,z,f,t,px,py,pz)=>P.ik(s>0?LIMB.armR:LIMB.armL,_t.set(x,y,z),hand(_q,s,f,t),_p.set(px,py,pz));
const leg=(P,s,x,y,z,rz=0,yaw=0)=>{_q.setFromAxisAngle(Y,yaw);if(rz)_q.multiply(_r.setFromAxisAngle(Z,rz));P.ik(s>0?LIMB.legR:LIMB.legL,_t.set(x,y,z),_q,_p.set(1,.1,.08*s))},_r=Q();
const side=(P,s,b=0)=>arm(P,s,.02+b,.83,.27*s,[.05,-1,.06*s],[1,0,0],-.6,0,.5*s);
const POSE={
  // baczność i dłoń przy skroni
  salut(P,t,T){const k=smooth(clamp(Math.min(t/.28,(T-t)/.30)));P.hp.set(0,.965,0);P.turn(2,Z,.05*k);P.turn(ID.head,Z,.04*k);P.fk();leg(P,1,-.02,.09,.075,0,-.14);leg(P,-1,-.02,.09,-.075,0,.14);side(P,-1);const u=1-k;arm(P,1,.085+u*-.05,1.60-u*.76,.205+u*.07,[.22*k,-u+.42*k,-.88*k+.05],[1-k*1.5,-.35*k,-.2*k],-.15,-.35,1)},
  macha(P,t,T){const k=smooth(clamp(Math.min(t/.3,(T-t)/.35))),w=Math.sin(t*10.5);P.hp.set(0,.955,-.02*k);P.turn(0,X,-.03*k);P.turn(2,X,.05*k+.03*w*k);P.turn(ID.head,X,-.06*k);P.fk();leg(P,1,-.03,.09,.13,0,-.12);leg(P,-1,.02,.09,-.12,0,.2);side(P,-1,.02);const u=1-k;arm(P,1,.10*k+.02*u,.83*u+1.86*k,.27*u+(.40+.13*w)*k,[.05,k*1.0-u,(.05+.42*w)*k+.05*u],[u+.05,-.1*k,-1*k],-.2,-.6*k,1)},
  // dwa takty po osiem uderzeń: najpierw praca łokciami i krok w bok, potem ręce w górze i skręt bioder
  taniec(P,t){const b=t*2.08,B=b*Math.PI,s=Math.sin(B),c=Math.cos(B),bo=Math.abs(s),u=smooth(clamp((((b/8)%2+2)%2-1)*6+.5))*(1-smooth(clamp((((b/8)%2+2)%2-1.92)*14)));P.hp.set(.01*c,.915-.055*bo,.070*s);P.turn(0,X,-.10*s);P.turn(0,Y,.22*s*(1-u)+.34*c*u);P.turn(1,X,.13*s);P.turn(2,Y,-.30*s*(1-u)-.30*c*u);P.turn(2,X,.09*s);P.turn(1,Z,-.08);P.turn(ID.head,X,-.10*s);P.turn(ID.head,Z,.10*Math.cos(B*2));P.fk();
    const l=Math.max(0,s),r=Math.max(0,-s);leg(P,1,-.02+.05*r,.09+.10*r*(1-u*.5),.15,-.35*r,-.25);leg(P,-1,-.02+.05*l,.09+.10*l*(1-u*.5),-.15,-.35*l,.25);
    for(const g of[1,-1]){const q=g>0?s:-s,x=.30+.06*q,y=1.16+.13*q,z=(.17+.05*q)*g+.03*s,X2=.10+.05*q,Y2=1.80+.07*Math.sin(B*2+(g>0?0:1.2)),Z2=(.26+.02*q)*g+.14*s;arm(P,g,x+(X2-x)*u,y+(Y2-y)*u,z+(Z2-z)*u,[.75*(1-u)+.1,.55*(1-u)+u,-.45*g*(1-u)-.1*g*u+.35*s*u],[0,.7*(1-u),-.3*g*(1-u)-1*g*u],-.7*(1-u),-.5,1*g)}},
  pompki(P,t){const w=clamp(.5-.5*Math.cos(Math.max(0,t-.55)*TAU/1.5)),k=1-w*.96,th=.075+.275*k,S=Math.sin(th),C=Math.cos(th),hy=.085+.885*S;P.hp.set(.30,hy,0);P.q[0].setFromAxisAngle(Z,-(Math.PI/2-th)-.02);for(const i of[1,2])P.q[i].identity();P.q[ID.neck].setFromAxisAngle(Z,.30);P.q[ID.head].setFromAxisAngle(Z,.34);P.fk();for(const g of[1,-1]){leg(P,g,.30-.875*C,.115,.085*g,-1.05);arm(P,g,.30+.475*C+.03,.075,.255*g,[1,0,.10*g],[0,.05,-1*g],-.75,.35,.8*g)}}};
Soldier.prototype.emote=function(dt,k,t){const P=this.ps,D=EMO.find(e=>e.k===k),F=POSE[k];if(!F)return;this.t+=dt;if(this.emk!==k){this.old.copy(P);this.emk=k;this.emt=0}this.emt+=dt;P.begin();P.mix(A.soldier.clips.idle,this.t,1);F(P,t,D.T);if(this.emt<.38){P.from(this.old,1-smooth(this.emt/.38));P.fk()}(this.last??=P.clone?.()??new P.constructor()).copy(P);this.dnT=0;this.write()};
// ---------------------------------------------------------------- wybór i odgrywanie
const icon=e=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${e.i}</svg>`;
export const EMI=icon(EMO[1]);
export class Emotes{
  constructor(R){this.R=R;this.g=R.g;this.w=R.w;this.on=false;this.cur=null;this.d=3;const e=this.e=document.createElement('div');e.id='emo';e.hidden=true;e.innerHTML='<h4>Emotki</h4><ul>'+EMO.map((q,i)=>`<li><button data-e="${i}"><kbd>${i+1}</kbd>${icon(q)}<b>${q.t}</b></button></li>`).join('')+'</ul>';e.addEventListener('pointerdown',v=>{const b=v.target.closest('[data-e]');if(b){v.preventDefault();v.stopPropagation();this.play(+b.dataset.e)}});$('br').append(e)}
  can(){const p=this.g.pl,R=this.R;return p.alive&&!p.dn&&!p.veh&&p.gr&&!R.use&&(R.phase==='wait'||R.phase==='ground')}
  open(v){if(v===this.on)return;this.on=v;this.e.hidden=!v}
  // klawisze: J otwiera pasek, 1-4 wybiera; ruch, strzał albo skok przerywa
  pre(i){if(i.hit('emo')){i.now.delete('emo');if(this.cur)this.stop();else if(this.on)this.open(false);else if(this.can())this.open(true)}if(this.on){if(!this.can()){this.open(false);return}EMO.forEach((_,k)=>{const a='w'+(k+1);if(i.hit(a)){i.now.delete(a);this.play(k)}});if(i.hit('fire')||i.hit('jump'))this.open(false)}
    if(this.cur){if(Math.hypot(i.mx,i.mz)>.35||i.fire||i.ads||['fire','jump','grenade','bash','reload','w1','w2','crouch','charge'].some(a=>i.hit(a))||!this.can()||this.g.pl.hp<this.hp-1)this.stop();else{i.mx=i.mz=0;i.jumpHeld=false}}}
  play(k){const D=EMO[k],g=this.g,pl=g.pl;if(!D||!this.can())return;this.open(false);if(this.cur)this.stop(1);const R=this.R;R.ui.toggle?.(false);if(!this.s){this.s=new Soldier(this.w.scene,'pistol',0);R.dress(this.s,R.you)}this.s.root.visible=true;this.s.gun.visible=false;this.cur={k:D.k,T:D.T,t:0,yaw:pl.yaw+Math.PI/2};this.hp=pl.hp;this.d=.4;R.nt?.send('BE',k);document.body.classList.add('emo');R.wt?.saw?.(D.k)}
  stop(q){if(!this.cur)return;this.cur=null;if(this.s)this.s.root.visible=false;this.g.wp.root.visible=true;document.body.classList.remove('emo');if(!q)this.R.nt?.send('BE',-1)}
  // co chwilę: własna postać i kamera zza pleców, a u innych licznik czasu emotki
  update(dt){for(const b of this.R.bots){const e=b.emo;if(e){e.t+=dt;const v=b.e?.v;if(e.T&&e.t>e.T||v&&Math.hypot(v.x,v.z)>.8)b.emo=null}}const c=this.cur;if(!c)return;const g=this.g,pl=g.pl;c.t+=dt;if(c.T&&c.t>=c.T||!pl.alive){this.stop();return}
    const s=this.s;s.root.position.copy(pl.p);s.root.rotation.set(0,c.yaw,0);s.update(dt,{emo:c});s.lod(0,99);s.gun.visible=false;g.wp.root.visible=false;
    const C=g.rend.cam,f=V(-Math.sin(pl.yaw)*Math.cos(pl.pitch),Math.sin(pl.pitch),-Math.cos(pl.yaw)*Math.cos(pl.pitch)),T=V(pl.p.x,pl.p.y+1.25,pl.p.z),b=f.clone().negate(),h=this.w.ray(T,b,3.5,GRP.qSolid);this.d=damp(this.d,Math.min(3.3,h?h.t-.22:3.3),h?18:5,dt);C.position.copy(T).addScaledVector(b,Math.max(.35,this.d));C.position.y=Math.max(C.position.y,pl.p.y+.25);C.quaternion.setFromEuler(new THREE.Euler(pl.pitch,pl.yaw,0,'YXZ'));C.updateMatrixWorld()}
  // emotka kolegi z sieci
  net(x,k){if(!x)return;const D=EMO[k];x.emo=D?{k:D.k,T:D.T,t:0}:null}
  end(){this.stop(1);document.body.classList.remove('emo');this.s?.remove(this.w);this.s=null;this.e.remove()}
}
