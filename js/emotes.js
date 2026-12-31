// Emotki: pozy liczone na żywo na szkielecie żołnierza, wybór z paska, widok zza pleców na czas emotki i przesyłanie kolegom.
import * as THREE from 'three';
import {A,movLoad} from './assets.js';
import {Soldier} from './soldier.js';
import {LIMB,ID,PA,GRIP} from './skel.js';
import {GRP} from './config.js';
import {clamp,damp,smooth,rnd,angDiff} from './util.js';
import {wear} from './career.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),TAU=Math.PI*2,$=i=>document.getElementById(i);
// klucz, nazwa, czas trwania (0 = aż do ruchu), rysunek na przycisk
export const EMO=[
  {k:'salut',t:'Salut',T:2.6,i:'<circle cx="11" cy="6" r="3"/><path d="M7 22v-9h8v9M15 13l4-1-5.500-6"/>'},
  {k:'macha',t:'Machanie',T:3,i:'<circle cx="10" cy="7" r="3"/><path d="M6 22v-9h8v9M14 14l4-4V3M20 3l2-1M21 7h2"/>'},
  {k:'taniec',t:'Taniec',T:0,i:'<circle cx="12" cy="5" r="3"/><path d="M12 9v7l-4 6M12 16l5 5M12 11l-7-3M12 11l6 3 3-4"/>'},
  {k:'pompki',t:'Pompki',T:0,i:'<circle cx="19.500" cy="9" r="2.500"/><path d="M16 11L3 18M15 12v7M3 18l-1 2"/>'},
  // z karnetu; kolejność jest częścią wiadomości w sieci, więc nowe tylko na końcu
  {k:'brawo',t:'Brawa',T:3,kar:1,i:'<path d="M9 21l-4-5 1-7 3 3M15 21l4-5-1-7-3 3M9 12l3-5 3 5M12 2v2M7 3l1 2M17 3l-1 2"/>'},
  {k:'kozak',t:'Kozak',T:0,kar:1,i:'<circle cx="9" cy="5" r="3"/><path d="M9 9v6M9 11l5 1-3 2M9 15l-3 2 1 5M9 15l6 1 6-1"/>'},
  {k:'salto',t:'Salto',T:1.95,kar:1,i:'<path d="M4 15a8 8 0 1 1 6 6M4 15l-2-3M4 15l3-2"/><circle cx="13" cy="10" r="2"/><path d="M11.500 12.500l1.500 3 3-1"/>'},
  {k:'aniolek',t:'Aniołek',T:0,kar:1,i:'<circle cx="12" cy="5" r="2.500"/><path d="M12 8v7M12 10L4 5M12 10l8-5M12 15l-5 7M12 15l5 7M3 10c1 3 3 4 5 4M21 10c-1 3-3 4-5 4"/>'},
  // z nagranych ruchów; na telefonie i komputerze pasek ma dwie strony
  {k:'robot',t:'Robot',T:0,i:'<rect x="8" y="2" width="8" height="6" rx="1"/><path d="M12 8v2M7 10h10v7H7zM7 11H3v5M17 11h4V6M9 17v5M15 17v5"/>'},
  {k:'fala',t:'Fala',T:0,i:'<circle cx="12" cy="5" r="2.500"/><path d="M12 8v7M2 13c2-4 4-4 6-2s3-1 4-1 2 3 4 1 4-2 6 2M12 15l-3 7M12 15l3 7"/>'},
  {k:'reka',t:'Facepalm',T:2.93,i:'<circle cx="11" cy="7" r="4"/><path d="M7 22v-8h8v8M15 15l4-2-5-6M13 6l2 2"/>'},
  {k:'wzrusza',t:'Nie wiem',T:2.17,i:'<circle cx="12" cy="5" r="2.500"/><path d="M9 22v-10h6v10M9 13l-4 1-2-4M15 13l4 1 2-4M2 10l1 0M21 10l1 0"/>'},
  {k:'smiech',t:'Śmiech',T:2.87,i:'<circle cx="12" cy="12" r="9"/><path d="M7 13c1 5 9 5 10 0zM8 9l2-1M16 9l-2-1"/>'},
  {k:'siad',t:'Siad',T:0,i:'<circle cx="12" cy="5" r="3"/><path d="M12 9v7M12 11l-6 5M12 11l6 5M4 20c3-4 6-4 8-2 2-2 5-2 8 2z"/>'},
  {k:'bicek',t:'Mięśnie',T:2.5,i:'<circle cx="12" cy="6" r="3"/><path d="M12 10v7l-3 5M12 17l3 5M12 11H5V5M12 11h7V5"/>'},
  {k:'wytyka',t:'Wytykanie',T:2.5,i:'<circle cx="8" cy="5" r="3"/><path d="M8 9v7l-3 6M8 16l3 6M8 11h13M18 8l3 3-3 3M8 12l-4 4"/>'},
  {k:'uklon',t:'Ukłon',T:2.2,i:'<circle cx="18" cy="9" r="3"/><path d="M15 10L8 11v11M8 11l5 5M8 12l-5 2"/>'},
  {k:'szur',t:'Szuranie',T:0,i:'<circle cx="12" cy="5" r="3"/><path d="M12 9v6l-6 6H3M12 15l5 6h4M12 10l-6 1M12 10l6 1M2 17h3M19 17h3"/>'},
  {k:'biodra',t:'Biodra',T:0,i:'<circle cx="12" cy="4" r="2.500"/><path d="M12 7l2 7-4 8M14 14l3 8M12 9L6 6V2M12 9l6-3V2M5 13c-2 1-2 3 0 4M20 13c2 1 2 3 0 4"/>'},
  {k:'gitara',t:'Gitara',T:0,i:'<path d="M9 13a4 4 0 1 0 2 5c2 0 3-2 2-4zM12 13l8-8M18 3l3 3M20 5l1-1"/>'}];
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
  pompki(P,t){const w=clamp(.5-.5*Math.cos(Math.max(0,t-.55)*TAU/1.5)),k=1-w*.96,th=.075+.275*k,S=Math.sin(th),C=Math.cos(th),hy=.085+.885*S;P.hp.set(.30,hy,0);P.q[0].setFromAxisAngle(Z,-(Math.PI/2-th)-.02);for(const i of[1,2])P.q[i].identity();P.q[ID.neck].setFromAxisAngle(Z,.30);P.q[ID.head].setFromAxisAngle(Z,.34);P.fk();for(const g of[1,-1]){leg(P,g,.30-.875*C,.115,.085*g,-1.05);arm(P,g,.30+.475*C+.03,.075,.255*g,[1,0,.10*g],[0,.05,-1*g],-.75,.35,.8*g)}},
  brawo(P,t,T){const k=smooth(clamp(Math.min(t/.3,(T-t)/.35))),o=.5-.5*Math.cos(t*TAU*3.3),n=Math.sin(t*TAU*1.65);P.hp.set(0,.955+.006*n*k,0);P.turn(1,Z,-.05*k);P.turn(ID.head,Z,.05*k*n);P.turn(2,Y,.05*n*k);P.fk();leg(P,1,-.02,.09,.11,0,-.16);leg(P,-1,-.02,.09,-.11,0,.16);for(const g of[1,-1]){const u=1-k;arm(P,g,.36*k+.02*u,1.27*k+.83*u+(g>0?.02:-.02)*k,((.045+.125*o)*k+.27*u)*g,[.72*k+.05,.62*k-u,(-.22+.3*o)*g*k+.06*g*u],[-.5*k+u,.75*k,.15*g*k],-.35,-1,.75*g)}},
  // przysiad, ręce skrzyżowane na piersi, nogi wyrzucane na zmianę do przodu
  kozak(P,t){const b=t*2.55,i=Math.floor(b),h=b-i,e=Math.pow(Math.sin(Math.PI*h),.75),w=i%2?1:-1,q=smooth(clamp(t/.4));P.hp.set(-.10*q,.955+(.475+.065*e-.955)*q,.015*w*e);P.turn(0,Y,.10*w*e*q);P.turn(1,Z,(-.10-.05*e)*q);P.turn(2,Z,-.05*q);P.turn(ID.head,Z,.12*q);P.turn(ID.head,X,.06*w*e);P.fk();
    for(const g of[1,-1]){const x=g===w?e:0;leg(P,g,(.03+.60*x)*q,.095+.17*x*q+(1-x)*.02*q,(.11+.03*x)*g,(-.42*(1-x)+.40*x)*q,-.12*g);const y=P.hp.y+.415;arm(P,g,.27*q+.02,y*q+.83*(1-q)+(g>0?.045:-.02)*q,(-.105*q+.27*(1-q))*g,[.10,.06*q-(1-q),-1*g*q+.05*g*(1-q)],[1-q,q,0],.35,-.25,1*g)}},
  // salto w tył: zamach, obrót w podkurczeniu, lądowanie i ręce w górę
  salto(P,t,T){const K=(x,L)=>{for(let j=1;j<L.length;j++)if(x<L[j][0]){const[a,b]=[L[j-1],L[j]];return a[1]+(b[1]-a[1])*smooth((x-a[0])/(b[0]-a[0]))}return L[L.length-1][1]},u=clamp((t-.36)/.68),k=Math.pow(Math.sin(Math.PI*clamp((u-.06)/.86)),.65),a=TAU*(u*.72+.28*smooth(u)),hy=K(t,[[0,.955],[.24,.66],[.36,.95],[1.04,.80],[1.18,.64],[1.44,.955]])+2.5*u*(1-u),C=Math.cos(a),S=Math.sin(a),R=(x,y)=>[x*C-y*S,x*S+y*C];
    P.hp.set(0,hy,0);P.q[0].setFromAxisAngle(Z,a);const cr=1-clamp((hy-.64)/.31),gd=u<=0||u>=1?1:0;P.turn(1,Z,-.45*k-.30*cr*gd);P.turn(2,Z,-.35*k-.12*cr*gd);P.turn(ID.head,Z,-.25*k+.25*cr*gd);P.fk();
    for(const g of[1,-1]){const ly=gd?.09-hy:Math.max(-.87,.09-hy),l=R(-.02+(.33+.02)*k,ly+(-.40-ly)*k);leg(P,g,l[0],hy+l[1],.10*g,a+.35*k,-.10*g);
      const up=K(t,[[0,0],[.22,-1],[.38,1],[.48,.4],[.98,.2],[1.18,0],[1.42,1],[1.72,1],[1.95,0]]),d=Math.max(0,-up),U=Math.max(0,up)*(1-k),x=.03-.38*d+.10*U,y=-.12+.20*d+1.03*U,m=R(x+(.36-x)*k,y+(-.02-y)*k),f=R(.05-.5*d+.35*k,(U>.5?1:-1)*(1-k)-.6*k),th=R(1-U*1.6,.1);arm(P,g,m[0],hy+m[1],(.27+.07*U-.09*k)*g,[f[0],f[1],.08*g],[th[0],th[1],-.3*g*U],...R(-.6,-.1),.7*g)}},
  // leży na plecach i zamiata śnieg rękami i nogami
  aniolek(P,t){const q=smooth(clamp(t/.55)),w=.5-.5*Math.cos(Math.max(0,t-.5)*TAU/1.55);P.hp.set(.02,.955+(.125-.955)*q,0);P.q[0].setFromAxisAngle(Z,(Math.PI/2-.03)*q);P.turn(ID.head,Z,-.10*q);P.fk();const _pp=V();
    for(const g of[1,-1]){const a=.07+.42*w,b=.35+1.95*w,L=(p,r)=>p+(r-p)*q;_q.setFromAxisAngle(Y,-a*g*q).multiply(_r.setFromAxisAngle(Z,1.42*q));P.ik(g>0?LIMB.legR:LIMB.legL,_t.set(L(-.02,.02+.86*Math.cos(a)),L(.09,.10),(.09+.86*Math.sin(a)*q)*g),_q,_pp.set(.5,1,.08*g));
      const cb=Math.cos(b),sb=Math.sin(b);arm(P,g,L(.02,-.46+.54*cb),L(.83,.085),L(.27,.19+.54*sb)*g,[L(.05,cb),L(-1,0),L(.06,sb)*g],[L(1,-sb),0,L(0,cb)*g],L(-.6,-.4),L(0,-.2),1*g)}}};
// nagrany klip jako poza; a i b = pętla w środku nagrania (siadanie)
const clip=(n,a,b)=>(P,t)=>{const c=A.mv?.[n];if(!c){movLoad();P.fk();return}if(b&&t>b)t=a+(t-a)%(b-a);P.put(c,t,1);P.fk()};
Object.assign(POSE,{robot:clip('emote_robot'),fala:clip('emote_wave_dance'),reka:clip('emote_facepalm'),wzrusza:clip('emote_shrug'),smiech:clip('emote_laugh'),siad:clip('emote_sit',1.867,4.867),zw0:clip('win_fist'),zw1:clip('win_arms'),zw2:clip('win_kneel'),zw3:clip('win_salute2'),zw4:clip('win_jump'),zw5:clip('win_flag'),bicek:clip('emote_flex'),wytyka:clip('emote_point_laugh'),uklon:clip('emote_bow'),szur:clip('emote_dance_shuffle'),biodra:clip('emote_dance_hips'),gitara:clip('emote_air_guitar'),
  // podnoszenie rannego i skok przez okno; „zw” na początku wiesza broń na plecach
  zwl:clip('heal_ally',.8,2.3),zwv:clip('vault_low'),zwb:clip('bandage_arm',.75,1.95),
  // powalenie i wstawanie; „zp” na początku zostawia broń w prawej dłoni
  zpb:clip('knock_back'),zpf:clip('knock_front'),zpw:clip('wall_slam'),zps:clip('stunned'),zpg:clip('getup_back'),zpu:clip('getup_front')});
const ZW=['zwl','zwv','zwb','zpb','zpf','zpw','zps','zpg','zpu'].map(k=>({k,T:k==='zwv'?.8:0}));
const inHand=P=>{const h=LIMB.armR.c,w=ID.weapon,c=PA[w],G=GRIP.R,W=_q.copy(P.w[h]).multiply(_r.copy(G.q).invert());P.wp.copy(_t.copy(P.p[h]).sub(_p.copy(G.p).applyQuaternion(W)).sub(P.p[c]).applyQuaternion(_r.copy(P.w[c]).invert()));P.q[w].copy(_r).multiply(W);P.fk()};
export const WIN=[2.3,3,3.8,2.17,2.5,3].map((T,i)=>({k:'zw'+i,T}));
Soldier.prototype.emote=function(dt,k,t){const P=this.ps,D=EMO.find(e=>e.k===k)||WIN.find(e=>e.k===k)||ZW.find(e=>e.k===k),F=POSE[k];if(!F)return;this.t+=dt;if(this.emk!==k){this.old.copy(P);this.emk=k;this.emt=0}this.emt+=dt;P.begin();P.mix(A.soldier.clips.idle,this.t,1);F(P,t,D.T);const zp=k[0]==='z'&&k[1]==='p',B_=zp?.16:.38;if(zp)inHand(P);if(this.emt<B_){P.from(this.old,1-smooth(this.emt/B_));P.fk()}(this.last??=P.clone?.()??new P.constructor()).copy(P);this.dnT=0;/* przy geście zwycięstwa broń wisi na plecach */const zw=k[0]==='z'&&k[1]==='w';if(zw)this.wk=1;this.write();if(zw)this.wk=0};
// ---------------------------------------------------------------- wybór i odgrywanie
const icon=e=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${e.i}</svg>`;
export const EMI=icon(EMO[1]),EMI_=icon;
export class Emotes{
  constructor(R){this.R=R;this.g=R.g;this.w=R.w;this.on=false;this.cur=null;this.d=3;const e=this.e=document.createElement('div');movLoad();e.id='emo';e.hidden=true;const own=this.g.car?.v.em||[];this.L=EMO.map((q,i)=>i).filter(i=>!EMO[i].kar||own.includes(EMO[i].k));e.classList.toggle('big',this.L.length>5);this.pg=0;this.draw();e.addEventListener('pointerdown',v=>{const b=v.target.closest('[data-e]');if(b?.dataset.e==='x'){v.preventDefault();v.stopPropagation();this.pg=(this.pg+1)%this.pn;this.draw()}else if(b){v.preventDefault();v.stopPropagation();this.play(+b.dataset.e)}});(R.el||$('br')).append(e)}
  can(){const p=this.g.pl,R=this.R,g=this.g;return p.alive&&!p.claw&&!g.dev?.ctl&&!g.over&&(R.br||!g.rk?.on&&!['duel','bomb'].includes(g.pm))&&!p.dn&&!p.veh&&p.gr&&!R.use&&(R.phase==='wait'||R.phase==='ground')}
  // pasek: najwyżej 7 emotek na stronie, dalsze po ponownym J
  get two(){return this.L.length>7}
  get pn(){return Math.ceil(this.L.length/7)}
  draw(){const s=this.pg*7,L=this.L.slice(s,s+7);this.e.innerHTML=`<h4>Emotki${this.two?` ${this.pg+1} z ${this.pn}${this.g.in.touch?'':`, <kbd>${this.g.in.keys.nm('KeyJ')}</kbd> ${this.pg===this.pn-1?'zamyka':'dalej'}`}`:''}</h4><ul>`+L.map((i,n)=>`<li><button data-e="${i}"><kbd>${n+1}</kbd>${icon(EMO[i])}<b>${EMO[i].t}</b></button></li>`).join('')+(this.two?`<li class="wi"><button data-e="x">${icon({i:'<path d="M9 5l7 7-7 7"/>'})}<b>Więcej</b></button></li>`:'')+'</ul>'}
  open(v){if(v){this.pg=0;this.draw()}if(v===this.on)return;this.on=v;this.e.hidden=!v}
  // klawisze: J otwiera pasek, cyfry wybierają; ruch, strzał albo skok przerywa
  pre(i){if(i.hit('emo')){i.now.delete('emo');if(this.cur)this.stop();else if(this.on)if(this.pg<this.pn-1){this.pg++;this.draw()}else this.open(false);else if(this.can())this.open(true)}if(this.on){if(!this.can()){this.open(false);return}this.L.slice(this.pg*7,this.pg*7+7).forEach((k,n)=>{const a='w'+(n+1);if(i.hit(a)){i.now.delete(a);this.play(k)}});if(i.hit('fire')||i.hit('jump'))this.open(false)}
    if(this.cur){if(Math.hypot(i.mx,i.mz)>.35||i.fire||i.ads||['fire','jump','grenade','bash','reload','w1','w2','crouch','charge'].some(a=>i.hit(a))||!this.can()||this.g.pl.hp<this.hp-1)this.stop();else{i.mx=i.mz=0;i.jumpHeld=false}}}
  play(k){const D=EMO[k],g=this.g,pl=g.pl;if(!D||!this.L.includes(k)||!this.can())return;this.open(false);if(this.cur)this.stop(1);const R=this.R;R.ui.toggle?.(false);if(!this.s){this.s=new Soldier(this.w.scene,'pistol',0);R.dress(this.s,R.you)}this.s.root.visible=true;this.s.gun.visible=false;this.cur={k:D.k,T:D.T,t:0,yaw:pl.yaw+Math.PI/2};this.hp=pl.hp;this.d=.4;R.nt?.send('BE',k);document.body.classList.add('emo');R.wt?.saw?.(D.k)}
  stop(q){if(!this.cur)return;this.cur=null;if(this.s)this.s.root.visible=false;this.g.wp.root.visible=true;document.body.classList.remove('emo');if(!q)this.R.nt?.send('BE',-1)}
  // co chwilę: własna postać i kamera zza pleców, a u innych licznik czasu emotki
  update(dt){for(const b of this.R.bots){const e=b.emo;if(e){e.t+=dt;const v=b.e?.v;if(e.T&&e.t>e.T||v&&Math.hypot(v.x,v.z)>.8)b.emo=null}}const c=this.cur;if(!c)return;const g=this.g,pl=g.pl;c.t+=dt;if(c.T&&c.t>=c.T||!pl.alive){this.stop();return}
    const s=this.s;s.root.position.copy(pl.p);s.root.rotation.set(0,c.yaw,0);s.update(dt,{emo:c});s.lod(0,99);s.gun.visible=false;g.wp.root.visible=false;
    const C=g.rend.cam,f=V(-Math.sin(pl.yaw)*Math.cos(pl.pitch),Math.sin(pl.pitch),-Math.cos(pl.yaw)*Math.cos(pl.pitch)),T=V(pl.p.x,pl.p.y+1.25,pl.p.z),b=f.clone().negate(),h=this.w.ray(T,b,3.5,GRP.qSolid);this.d=damp(this.d,Math.min(3.3,h?h.t-.22:3.3),h?18:5,dt);C.position.copy(T).addScaledVector(b,Math.max(.35,this.d));C.position.y=Math.max(C.position.y,pl.p.y+.25);C.quaternion.setFromEuler(new THREE.Euler(pl.pitch,pl.yaw,0,'YXZ'));C.updateMatrixWorld()}
  // emotka kolegi z sieci
  net(x,k){if(!x)return;const D=EMO[k];x.emo=D?{k:D.k,T:D.T,t:0}:null}
  // emotki poza Battle Royale: ten sam pasek i widok, a koledzy dostają osobną wiadomość
  static solo(g){const a=g.arena;if(!a||a.br){if(g.em){g.em.end();g.em=null}const b=document.querySelector('#touch>[data-a=emo]');if(b&&!b.hidden)b.hidden=true;return null}if(g.em?.a===a)return g.em;g.em?.end();const N=g.net?.on?g.net:null;g.em=new Emotes({g,w:g.w,phase:'ground',ui:{},el:document.body,get use(){return a.zom&&a.use},get bots(){return a.bots||[]},you:a.you,dress:s=>wear(s,g.car.v.on,1),nt:N&&{send:(_,k)=>N.L.send(['em',k])}});g.em.a=a;g.em.e.classList.add('sol');const tb=document.querySelector('#touch>[data-a=emo]');if(tb)tb.hidden=!!g.rk?.on||['duel','bomb'].includes(g.pm);return g.em}
  end(){this.stop(1);document.body.classList.remove('emo');this.s?.remove(this.w);this.s=null;this.e.remove()}
}
