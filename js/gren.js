// Granaty błyskowe i dymne oraz broń leżąca po poległych. Jeden obiekt na mapę: g.gr
import {SIDE} from './arms.js';
import * as THREE from 'three';
import {COMMON,U} from './render.js';
import {M} from './render.js';
import {A} from './assets.js';
import {WEAPONS} from './config.js';
import {clamp,rnd} from './util.js';
import {SKINS,VIS,skin,gunLook,cutLook} from './skins.js';
import {CHARMS,CG,SPOT,loadCharms,side,chMat} from './charms.js';
import {botLook} from './photo.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),_p=V();
const R_=3.7,LIFE=15;   // promień i czas zasłony dymnej
export const NADES=['frag','flash','smk'],NNAME={frag:'Granat odłamkowy',flash:'Granat błyskowy',smk:'Granat dymny'};
export {SIDE};   // broń boczna: zajmuje drugie miejsce w pasie
export class Gren{
  constructor(g){this.g=g;const w=this.w=g.w;this.sm=[];this.bl=0;w.smoked=(a,b)=>this.sm.length>0&&this.blocks(a,b);this.el=$('blind');this.el.style.opacity=0}
  // --- dym: kłęby rozchodzą się od granatu, ale nie przechodzą przez ściany ---
  smk(p){const w=this.w,n=w.q.parts>400?34:22,c=V(p.x,p.y+.9,p.z),P=new Float32Array(n*4),D=new Float32Array(n*4);for(let i=0;i<n;i++){const a=i*2.39996,u=1-2*(i+.5)/n,s=Math.sqrt(1-u*u),d=V(Math.cos(a)*s,Math.abs(u)*.62-.12,Math.sin(a)*s).normalize(),l=R_*(.45+.5*Math.sqrt((i%7+1)/7)),h=w.ray(c,d,l+.4,undefined);const q=Math.min(l,h?Math.max(.15,h.t-.5):l);P.set([d.x*q,d.y*q,d.z*q,rnd(1.35,1.95)],i*4);D.set([rnd(6.28),rnd(-.25,.25),rnd(.72,1),i%4],i*4)}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('iD',new THREE.InstancedBufferAttribute(D,4));g.instanceCount=n;
    const m=new THREE.Mesh(g,this.mat(c));m.frustumCulled=false;m.renderOrder=29;w.scene.add(m);this.sm.push({c,t:0,m,k:0});w.audio?.hiss?.(c)}
  mat(c){const f=this.w.fx.m.material.uniforms;return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uGI0:U.uGI0,uGI1:U.uGI1,uGIo:U.uGIo,uGIs:U.uGIs,uSun:U.uSun,uSunC:U.uSunC,uSh:U.uSh,uShM:U.uShM,uShT:U.uShT,uSh2:U.uSh2,uShM2:U.uShM2,uSh2K:U.uSh2K,uGIk:U.uGIk,uDayC:U.uDayC,uNLc:U.uNLc,tS:f.tS,uC:{value:c.clone()},uK:{value:0},uA:{value:0},uW:{value:0}},
    vertexShader:`${COMMON}attribute vec4 iP,iD;uniform vec3 uC;uniform float uK,uA,uW;varying vec2 vQ,vO;varying float vA,vH;varying vec3 vL;
      void main(){vec3 p=uC+iP.xyz*uK+vec3(sin(uW*.5+iD.x),.12*sin(uW*.7+iD.x*2.),cos(uW*.4+iD.x))*.10;vec4 c=viewMatrix*vec4(p,1.);float a=iD.x+uW*iD.y,s=iP.w*(.35+.65*uK);vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*s;c.xy+=q;vH=p.y-uC.y+.9+dot(q,(viewMatrix*vec4(0.,1.,0.,0.)).xy);vQ=position.xy;vO=vec2(mod(iD.w,2.),floor(iD.w*.5))*.5;
      vec3 e=giE(p,vec3(0.,1.,0.));vL=(e+uSunC*sunSh(p+vec3(0.,.9,0.),uSun)*(.05+.09*smoothstep(-1.,2.,iP.y)))*iD.z;vA=uA*smoothstep(.05,.55,-c.z);gl_Position=projectionMatrix*c;}`,
    fragmentShader:`varying vec2 vQ,vO;varying float vA,vH;varying vec3 vL;uniform sampler2D tS;void main(){vec4 t=texture2D(tS,vO+(vQ*.5+.5)*.495);float r=length(vQ),a=clamp(t.a*1.5,0.,1.)*smoothstep(1.,.35,r)*smoothstep(.0,.45,vH)*vA;gl_FragColor=vec4(vec3(.43,.44,.45)*vL*(.42+.80*t.r)*(.72+.28*smoothstep(.2,2.6,vH))*a,a);}`})}
  // czy odcinek wzroku przechodzi przez dym
  blocks(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=dx*dx+dy*dy+dz*dz||1;for(const s of this.sm){if(s.k<.55||s.t>LIFE-1.6)continue;const t=clamp(((s.c.x-a.x)*dx+(s.c.y-a.y)*dy+(s.c.z-a.z)*dz)/l),x=a.x+dx*t-s.c.x,y=a.y+dy*t-s.c.y,z=a.z+dz*t-s.c.z;if(x*x+y*y*1.7+z*z<R_*R_*.62)return true}return false}
  // --- błysk: liczy się odległość, ściany i to, czy ktoś patrzył w stronę granatu ---
  flash(p,by){const g=this.g,w=this.w,pl=g.pl,q=V(p.x,p.y+.25,p.z),tm=by==='player'?pl.team:by?.team??-1;w.fx?.add(q,V(),{ty:4,life:.12,s0:2.4,c:[14,14,15],drag:0,sp:0});w.fx?.light(q,90,.16,22,0xffffff);w.fx?.sparks(q,V(0,1,0),14,6);w.audio?.pop?.(q);w.noise?.(q,30,'boom');
    const see=e=>w.sees(q,e)&&!w.smoked(q,e),pow=(d,c)=>clamp(1.28-d/24)*(c>.45?1:c>-.1?.62:.22);
    if(pl.alive&&!(g.god)){const d=pl.eye.distanceTo(q);if(d<24&&see(pl.eye)){const c=q.clone().sub(pl.eye).normalize().dot(pl.fwd),k=pow(d,c);if(k>.08){this.bl=Math.max(this.bl,k*3.1);this.b0=this.bl;w.audio?.ring?.(k)}}}
    for(const e of g.ai.list){if(!e.alive||e.team===tm&&e!==by)continue;const o=e.eye(),d=o.distanceTo(q);if(d>22||!see(o))continue;const a=Math.cos(e.yaw)*(q.x-o.x)/d-Math.sin(e.yaw)*(q.z-o.z)/d,k=pow(d,a);if(k>.15){e.blind=Math.max(e.blind||0,k*3.2);e.see=false;e.s.hit?.('hit_f')}}}
  // --- broń na ziemi ---
  near(){const g=this.g,pl=g.pl;if(!pl.alive||pl.veh||g.dev?.ctl)return null;let b=null,bd=1.75,c=null,cd=.34;const o=pl.eye,f=pl.fwd;for(const e of g.ai.list){const s=e.s;if(e.alive||!s.dropped||s.gone||!s.gun.visible||e.deadT<.35)continue;const q=s.gun.position,d=Math.hypot(q.x-pl.p.x,q.z-pl.p.z);if(d>4)continue;if(d<bd&&Math.abs(q.y-pl.p.y)<1.3){bd=d;b=s}
      // broń, na którą patrzysz, wygrywa z najbliższą i da się ją wziąć z dalsza
      const t=(q.x-o.x)*f.x+(q.y-o.y)*f.y+(q.z-o.z)*f.z;if(t>.3&&t<3.6){const m=Math.hypot(o.x+f.x*t-q.x,o.y+f.y*t-q.y,o.z+f.z*t-q.z);if(m<cd&&(t<1.6||this.w.sees(o,_p.copy(q).setY(q.y+.12)))){cd=m;c=s}}}this.aim=c;return c||b}
  // --- trafiona broń odskakuje, wybuch ją rozrzuca, a but potrąca ---
  guns(fn){for(const e of this.g.ai.list){const s=e.s;if(!e.alive&&s?.gb&&s.dropped&&!s.gone&&s.gun.visible)fn(s,s.gb,s.gun.position)}}
  kick(b,x,y,z,sp){b.wakeUp();const v=b.linvel();b.setLinvel({x:v.x*.3+x,y:Math.max(0,v.y*.3)+y,z:v.z*.3+z},true);b.setAngvel({x:rnd(-sp,sp),y:rnd(-sp,sp),z:rnd(-sp,sp)},true)}
  shot(a,b){const w=this.w,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1;this.guns((s,gb)=>{let m=9;for(const u of[-.28,-.05,.18,.42]){_p.set(u,0,0).applyQuaternion(s.gun.quaternion).add(s.gun.position);const t=clamp(((_p.x-a.x)*dx+(_p.y-a.y)*dy+(_p.z-a.z)*dz)/(l*l));m=Math.min(m,Math.hypot(a.x+dx*t-_p.x,a.y+dy*t-_p.y,a.z+dz*t-_p.z))}if(m>.15)return;const k=rnd(3.6,5.4);this.kick(gb,dx/l*k+rnd(-.8,.8),rnd(2.6,4.2),dz/l*k+rnd(-.8,.8),16);w.fx?.sparks?.(s.gun.position.clone(),V(-dx/l,.6,-dz/l),8,4);w.audio?.hitMat?.(s.gun.position,'metal')})}
  boom(p,e){const R=(e.r||5)*1.25;this.guns((s,gb,q)=>{const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,d=Math.hypot(x,y,z);if(d>R)return;const k=(1-d/R)*13+1.5,n=Math.max(.3,Math.hypot(x,z));this.kick(gb,x/n*k*.7+rnd(-1,1),k*.62+1.2,z/n*k*.7+rnd(-1,1),20)})}
  feet(dt){if((this.ft=(this.ft||0)-dt)>0)return;this.ft=.08;const p=this.g.pl,sp=Math.hypot(p.v.x,p.v.z);if(!p.alive||p.veh||!p.gr||sp<2.5)return;this.guns((s,gb,q)=>{const d=Math.hypot(q.x-p.p.x,q.z-p.p.z);if(d<.36&&Math.abs(q.y-p.p.y)<.35&&Math.hypot(gb.linvel().x,gb.linvel().z)<1.5)this.kick(gb,p.v.x*.34,rnd(.6,1.1),p.v.z*.34,5)})}
  // skin i breloczek poległego: u kolegi prawdziwe, u bota wynikają z imienia
  look(e){const s=e.s,pr=e.prof,N=this.g.net,ok=(D,x)=>typeof x==='string'&&Object.hasOwn(D,x)?x:'none';if(VIS.w!==2)return{p:'none',c:'none'};if(pr?.hu){const d=N?.L.peers.get(N.cfg?.P[pr.pid]?.[3])?.d;return{p:s.gid||gunLook(d?.sk,d?.pc),c:ok(CHARMS,d?.ch)}}const b=botLook(e.name||pr?.name);return{p:ok(SKINS,b.gun),c:ok(CHARMS,b.charm)}}
  // wygląd leżącej broni: malowanie i breloczek położony na boku
  dress(s,k,l){s.lk=l;const m=s.gun,skn=l.p!=='none';m.geometry=A.wpn[k].geo.low||A.wpn[k].geo.body;m.material=skn?(A.gun(k),M.skinned(k,l.p)):M.gun[k];s.chg_?.removeFromParent();s.chg_=null;if(l.c!=='none'&&SPOT[k])loadCharms().then(()=>{if(s.gone||s.lk!==l||!CG[l.c])return;const S=SPOT[k],c=s.chg_=new THREE.Mesh(CG[l.c],CHARMS[l.c]?.gl?chMat(l.c,0):M.charm);c.position.set(S.c[0],S.c[1]-.012,(S.c[2]??side(k,A.wpn[k].geo,...S.c)-.010));c.rotation.set(0,Math.PI,0);m.add(c)})}
  // czy leżąca broń wygląda inaczej niż ta sama w rękach
  odd(s,k){const w=this.g.wp,l=s.lk;return!!l&&(l.p!==w.lookNow(k)||l.c!==(w.acc[k]||'none'))}
  hint(){const s=this.near();if(!s)return'';const k=s.pk||s.kind,l=s.lk,n=l&&l.p!=='none'?` „${skin(l.p).t}”`:'',own=this.g.wp.belt.includes(k);if(own&&this.odd(s,k))return`zamień broń: ${WEAPONS[k].name}${n}`;return own?`zabierz amunicję: ${WEAPONS[k].name}`:`podnieś broń: ${WEAPONS[k].name}${n}`}
  take(){const g=this.g,wp=g.wp,s=this.near();if(!s||wp.st==='throw'||wp.st==='charge')return false;const k=s.pk||s.kind;if(k==='bazooka'&&!wp.belt.includes(k)&&g.arena?.bzOk&&!g.arena.bzOk(1)){g.ui.toast('Bazooki mają już 3 osoby w drużynie');return true}const c=wp.cfg[k],am=s.am||{mag:Math.max(1,Math.ceil(c.mag*rnd(.4,.95))),res:Math.ceil(c.mag*rnd(1,2))},iv=wp.inv[k];g.audio.mech('mag');
    const wear=(o,l)=>{const mine={p:wp.lookNow(o),c:wp.acc[o]||'none'};this.dress(s,o,mine);if(l){wp.outfit(k,{...(wp.models[k].want||wp.cls_.att[k]),paint:cutLook(l.p)[0],pc:cutLook(l.p)[1],charm:l.c,raw:0});wp.lent=1}},L=s.lk;
    // ta sama broń: zamiana malowania i breloczka, a naboje i tak się przydadzą
    if(wp.belt.includes(k)&&this.odd(s,k)){iv.res=Math.min(c.reserve*1.5|0,iv.res+am.mag+am.res);s.am={mag:1,res:0};wear(k,L);wp.st='idle';wp.equip(k,true);g.ui.toast(`Masz broń: ${WEAPONS[k].name}${L.p!=='none'?` „${skin(L.p).t}”`:''}`);return true}
    if(wp.belt.includes(k)){iv.res=Math.min(c.reserve*1.5|0,iv.res+am.mag+am.res);s.gun.visible=false;g.ui.toast('Zabrana amunicja');return true}
    const sd=SIDE.has(k),i=wp.belt.findIndex(x=>SIDE.has(x)===sd&&x!=='bazooka'&&x!=='launcher'),old=i>=0?wp.belt[i]:null,B=wp.belt=wp.belt.slice();if(old){B[i]=k;const o=wp.inv[old];s.am={mag:o.mag,res:o.res};s.pk=old;wear(old,L)}else{B.unshift(k);s.gun.visible=false;if(L){wp.outfit(k,{...(wp.models[k].want||wp.cls_.att[k]),paint:L.p,charm:L.c,raw:0});wp.lent=1}}
    iv.mag=Math.min(c.mag,am.mag);iv.res=am.res;A.gun(k);g.ui.slots(B,wp.cfg);wp.st='idle';wp.equip(k);g.arena?.md?.shop?.picked(k,old);return true}
  update(dt,play){const w=this.w;if(play){this.feet(dt);if((this.dt_=(this.dt_||0)-dt)<=0){this.dt_=.1;for(const e of this.g.ai.list){const s=e.s;if(!e.alive&&s?.dropped&&!s.gone&&!s.lk&&!s.pk&&A.wpn[s.kind])this.dress(s,s.kind,this.look(e))}}}for(const s of[...this.sm]){s.t+=dt;s.k=1-Math.pow(1-clamp(s.t/1.1),3);const u=s.m.material.uniforms;u.uK.value=.12+.88*s.k;u.uW.value+=dt;u.uA.value=clamp(s.t*2.2)*clamp((LIFE-s.t)/2.6);if(s.t>LIFE){this.sm.splice(this.sm.indexOf(s),1);w.scene.remove(s.m);s.m.geometry.dispose();s.m.material.dispose()}}
    if(this.bl>0){this.bl=Math.max(0,this.bl-dt);if(!this.g.pl.alive&&!this.g.arena?.md?.sv)this.bl=Math.min(this.bl,.3)}const o=play?Math.min(1,this.bl*.85):0;if(this.bo!==o){this.bo=o;this.el.style.opacity=o.toFixed(3)}}
  clear(){for(const s of this.sm){this.w.scene.remove(s.m);s.m.geometry.dispose();s.m.material.dispose()}this.sm=[];this.bl=0}
}
