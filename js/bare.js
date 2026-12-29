// Puste dłonie z oczu gracza: marsz, bieg, ciosy, swobodny lot, spadochron, sięganie po łup, opatrywanie i zakładanie płyt.
import * as THREE from 'three';
import {M,U} from './render.js';
import {A} from './assets.js';
import {IT} from './brloot.js';
import {QX} from './vmanim.js';
import {GRP} from './config.js';
import {clamp,damp,lerp,smooth,keys,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
// ułożenie dłoni: kierunek palców i grzbietu; lewa jest lustrem prawej
const mir=(f,b)=>[QX(f,b),QX([-f[0],f[1],f[2]],[-b[0],b[1],b[2]])];
const FIST=mir([-.22,.42,-.88],[.42,.80,.36]),PUNCH=mir([-.10,.04,-1],[.18,1,.05]),RUN=mir([-.25,.75,-.6],[.9,.1,-.3]),SPREAD=mir([.50,.16,-.85],[-.10,.98,.12]),RISER=mir([-.10,.96,-.18],[.35,.10,.92]),REACH=mir([-.10,-.30,-.95],[.25,.92,-.25]),HOLDQ=mir([-.62,.30,-.72],[.30,-.20,.92]),PRESS=mir([-.80,-.10,-.58],[.10,.94,-.30]),PALM=mir([-.55,.35,-.75],[.10,-.92,-.36]);
export class Bare{
  constructor(wp){this.wp=wp;this.on=false;this.t=0;this.p=[V(),V()];this.q=[Q(),Q()];this.first=1;this.mode='idle';this.hit=null;this.side=0;this.cd=0;this.reach=0;this.use=null;this.sw=V();this.it=new THREE.Mesh(new THREE.BufferGeometry(),M.charm);this.it.frustumCulled=false;this.it.renderOrder=-10;this.it.visible=false;wp.root.add(this.it)}
  // on = dłonie zamiast broni; mode ustawia tryb gry
  set(on){if(this.on===on)return;this.on=on;this.first=1;const w=this.wp;w.gun.visible=!on;w.big.visible=false;if(!on){this.it.visible=false;w.st='up';w.stT=0;w.ev=0}else{w.st='idle';w.ads=0;w.pl.aiming=false;w.scoped=false;w.pl.adsK=0;w.pl.swx=w.pl.swy=0;for(const k of['grenade','charge','kit'])w.models[k].visible=false;w.dot.visible=false;document.body.classList.remove('scoped')}}
  punch(){if(this.cd>0||this.use)return;this.hit={t:0,s:this.side,d:0};this.side=1-this.side;this.cd=this.wp.pl.claw?.cd||.42;this.wp.w.audio?.swing?.()}
  strike(){const wp=this.wp,w=wp.w,pl=wp.pl,C=pl.claw;if(C?.rip?.())return;if(C?.near){const e=C.near();if(e){const o=e.eye?.()||V(e.p.x,e.p.y+1.3,e.p.z),d=o.clone().sub(pl.eye).normalize(),pt=V(e.p.x-d.x*.2,Math.min(o.y,e.p.y+1.25),e.p.z-d.z*.2);w.audio?.bash();wp.g.onHit(e.hurt(C.d,{part:'torso',dir:d,point:pt,from:pl.p,melee:1,by:'player'}),false);w.fx?.blood(pt,d);return}}for(const[a,b]of[[0,0],[.16,0],[-.16,0],[0,-.28],[0,.16]]){const d=V(a,b,-1).applyQuaternion(wp.rend.cam.quaternion).normalize(),h=w.ray(pl.eye,d,C?.r||1.95,GRP.qBullet);if(!h)continue;w.audio?.bash();if(h.data.t==='enemy'){if(h.data.e.team===pl.team)continue;const k=h.data.e.hurt(C?.d||26,{part:h.data.part,dir:d,point:h.point,from:pl.p,melee:1,by:'player'});wp.g.onHit(k,false);w.fx?.blood(h.point,d);return}if(h.data.t==='glass'){w.breakGlass(h.data.g,h.point,d);return}if(h.data.t==='p'){const p=h.data.p,l=p.loc(h.point),k={wood:34,drywall:46,brick:0,concrete:0,metal:4}[p.m];if(p.door&&!p.door.broken&&Math.abs(p.door.to)<.2)w.useDoor(p.door,pl.p,true);const o=k?p.hit(l[0],l[1],.24,k,d,Math.sign(l[2])||1,.7):[];if(o.length)w.spawnCells(p,o,.6)}else w.impact(h,16,d,{by:'player'});w.fx?.puff(h.point,h.normal,[.6,.57,.52],.6);return}}
  // m = 'idle' | 'fall' | 'chute' | 'use' | 'down'; o = {k: rodzaj, v: postęp 0-1}
  update(dt,sp){const w=this.wp,pl=w.pl,i=w.in,cam=w.rend.cam,t=this.t+=dt,m=this.mode,P=[_a,_b],R=[_qa,_qb];w.t+=dt;w.stT+=dt;this.cd-=dt;w.root.visible=pl.alive;w.pl.aiming=false;w.spr=0;
    const run=damp(this.run||0,pl.sprint&&Math.hypot(pl.v.x,pl.v.z)>5&&m==='idle'?1:0,8,dt);this.run=run;const bp=pl.bob,b=pl.bobA,cb=Math.cos(bp),sb=Math.abs(Math.sin(bp)),lk=1/Math.max(dt,.004);this.sw.x=damp(this.sw.x,clamp(-i.lx*lk*.014,-.05,.05),10,dt);this.sw.y=damp(this.sw.y,clamp(i.ly*lk*.014,-.05,.05),10,dt);let pose=['fist','fist'];
    this.it.visible=false;if(this.reach>0)this.reach=Math.max(0,this.reach-dt*2.4);
    for(const s of[0,1]){const g=s?-1:1,ph=s?-cb:cb;
      if(m==='fall'){const n=Math.sin(t*9+s*2)*.006+Math.sin(t*5.3+s)*.010,l=this.lean||0;P[s].set(g*(.37+n)+l*.05,-.09+n+Math.abs(l)*.02*g*Math.sign(l||1),-.47+n);R[s].copy(SPREAD[s]);pose[s]='open'}
      else if(m==='chute'){const l=this.lean||0,n=Math.sin(t*1.8+s)*.006;P[s].set(g*.235,.155+n-Math.max(0,l*g)*.09,-.40+Math.max(0,l*g)*.03);R[s].copy(RISER[s])}
      else if(pl.claw?.on){const a=pl.claw.t*11+(s?Math.PI:0),u=.5+.5*Math.sin(a),o=Math.cos(a)>0?1:0;P[s].set(g*.17,-.17+.27*u,-.47-.05*(1-o)*(1-u));R[s].copy(RISER[s]);pose[s]=o?'open':'fist'}
      else if(m==='down'){const v=clamp(Math.hypot(pl.v.x,pl.v.z)/.7),a=bp*.62+(s?Math.PI:0),up=Math.max(0,Math.sin(a))*v,hu=Math.sin(t*2.1)*.006;P[s].set(g*(.20-.02*up)+(s?0:.01),-.268+up*.075+hu+(s?.05*(1-v):0),-.52-Math.cos(a)*.085*v+(s?.16*(1-v):0));R[s].copy(REACH[s]);if(s)R[s].slerp(PRESS[s],1-v);pose[s]=up>.4?'fist':'open'}
      else{P[s].set(g*(.165-.02*run)+cb*.008*b,-.215-sb*.012*b+Math.sin(t*1.6)*.003-.03*run,-.44);R[s].copy(FIST[s]);if(run>.01){_v.set(g*.20,-.20+ph*.02*g*-1+sb*.02,-.34-ph*.13);P[s].lerp(_v,run);R[s].slerp(RUN[s],run)}pose[s]='fist'}}
    if(this.hit){const h=this.hit,s=h.s,g=s?-1:1;h.t+=dt;const k=keys(h.t,[[0,0],[.05,-.25],[.13,1],[.20,.95],[.40,0]]);_v.set(g*.03,-.075,-.70);if(k>=0){P[s].lerp(_v,k);R[s].slerp(PUNCH[s],k)}else P[s].z-=k*.10;if(!h.d&&h.t>.11){h.d=1;this.strike()}if(h.t>.42)this.hit=null}
    if(this.reach>0){const k=smooth(clamp(Math.sin(this.reach*Math.PI)));P[0].lerp(_v.set(.07,-.20,-.70),k);R[0].slerp(REACH[0],k);pose[0]=k>.3?'open':'fist'}
    if(m==='use'&&this.use){const u=this.use,v=u.v,k=smooth(clamp(Math.min(v*7,(1-v)*7))),it=this.it,G=u.g||A.br?.[IT[u.k]?.m];if(G){it.geometry=G;it.visible=k>.02}
      if(u.k==='bandaz'){ // rolka krąży wokół lewego przedramienia
        const a=v*6.283*4.5;P[1].set(-.10,-.13,-.40);R[1].copy(QF);pose[1]='fist';_v.set(-.02+Math.cos(a)*.085,-.115+Math.sin(a)*.080,-.33+Math.sin(a*.5)*.03);P[0].copy(_v).add(_w.set(.055,-.035,.045));R[0].copy(PRESS[0]);pose[0]='mag';it.position.copy(_v);it.scale.setScalar(.62);it.rotation.set(0,0,a)}
      else if(u.k==='zast'){ // zastrzyk: prawa dłoń unosi ampułkę, wbija ją w lewe przedramię i wciska
        const a=smooth(clamp((v-.22)/.22)),b=clamp((v-.5)/.3),tr=Math.sin(t*22)*.0025*(v>.5&&v<.85?1:0);P[1].set(-.09,-.150,-.42);R[1].copy(QF);pose[1]=v>.5?'fist':'open';P[0].set(lerp(.12,.02,a)+tr,lerp(-.06,-.075,a)-.012*b,lerp(-.46,-.33,a));R[0].copy(PRESS[0]);pose[0]='mag';it.position.set(P[0].x-.045,P[0].y-.02-.055*a,P[0].z+.01);it.scale.setScalar(.55);it.rotation.set(0,0,lerp(.2,-.55,a))}
      else if(u.k==='praca'){ // obie dłonie przy maszynie
        const a=Math.sin(t*9);P[0].set(.10+.03*a,-.13+.02*Math.cos(t*9),-.50);P[1].set(-.10,-.16-.012*a,-.50);R[0].copy(HOLDQ[0]);R[1].copy(HOLDQ[1]);pose=['pinch','mag'];it.position.set(.02,-.20,-.54);it.scale.setScalar(.5);it.rotation.set(.5,a*.2,0)}
      else if(u.k==='mlot'){ // zamach znad prawego ramienia i cios w dół
        const s=keys(v,[[0,0],[.26,-.6],[.46,1],[.60,.9],[1,0]]),a=lerp(.55,-1.15,clamp((s+.6)/1.6));it.scale.setScalar(.72);it.rotation.set(0,Math.PI/2,0);it.rotation.order='YXZ';it.rotation.set(0,Math.PI/2+.12,a+.25);it.position.set(.10-.05*s,-.20-.03*s,-.30);const dx=Math.sin(.12)*-1,cz=-Math.cos(a+.25),cy=Math.sin(a+.25);for(const[n,l]of[[1,.05],[0,.26]]){P[n].set(it.position.x+dx*l*.72,it.position.y+cy*l*.72,it.position.z+cz*l*.72);R[n].copy(HOLDQ[n])}pose=['fist','fist']}
      else if(u.k==='plyta'){ // płyta uniesiona przed oczami, potem wsunięta do kieszeni kamizelki
        const e=smooth(clamp((v-.42)/.40)),y=lerp(-.10,-.50,e),z=lerp(-.46,-.24,e);it.position.set(.0,y-.13,z);it.scale.setScalar(.82);it.rotation.set(lerp(-.12,.5,e),lerp(.25,0,e),0);P[0].set(.125,y-.03,z+.03);P[1].set(-.125,y-.05,z+.03);R[0].copy(HOLDQ[0]);R[1].copy(HOLDQ[1]);pose=['mag','mag'];const h=keys(v,[[.80,0],[.86,1],[.93,0]]);P[0].y+=.05*h;P[0].z-=.05*h}
      else{ // apteczka na lewej dłoni, prawa wyjmuje opatrunki i dociska je do ramienia
        const c=v*3.0,f=c-Math.floor(c),d=keys(f,[[0,0],[.35,1],[.55,1],[1,0]]),s=u.k==='apt_s'||u.k==='naprawa'?.95:u.k==='kanister'||u.k==='paczka'?.40:.62;it.position.set(-.045,-.285+Math.sin(t*2)*.003,-.47);it.scale.setScalar(s);it.rotation.set(.42,.22,0);P[1].set(-.10,-.300,-.40);R[1].copy(PALM[1]);pose[1]='open';P[0].set(lerp(.03,-.15,d),lerp(-.15,-.10,d),lerp(-.47,-.30,d));R[0].copy(PRESS[0]);pose[0]=d>.4&&d<.9?'pinch':'open'}
      if(k<1){for(const s of[0,1]){P[s].y-=.32*(1-k)}it.position.y-=.34*(1-k)}}
    const f=this.first?1:1-Math.exp(-dt*(this.hit?46:m==='use'?22:15));this.first=0;const land=pl.land.x*.35;U.uVM.value=Math.tan(cam.fov*Math.PI/360)/Math.tan(56*Math.PI/360)*(cam.aspect<1?clamp(cam.aspect*1.25+.12,.6,1):1);
    for(const s of[0,1]){const a=s?w.L:w.R,g=s?-1:1;P[s].x+=this.sw.x*.5;P[s].y+=this.sw.y*.5+land;this.p[s].lerp(P[s],f);this.q[s].slerp(R[s],f);a.visible=true;a.pose(pose[s],1-Math.exp(-dt*18));a.set(this.p[s],this.q[s],m==='chute'?_e.set(g*.30,-.30,-.12):m==='fall'?_e.set(g*.55,-.36,-.06):_e.set(g*.32,-.50,-.02))}
    if(sp)return;pl.adsK=0;pl.adsFov=pl.baseFov=w.g.fov;const fv=(w.g.fov+(this.fovA||0))*(cam.aspect<1?1.12:1)+clamp((Math.hypot(pl.v.x,pl.v.z)-6)/7)*8*(m==='idle'?1:0);if(Math.abs(cam.fov-fv)>.02){cam.fov=damp(cam.fov,fv,8,dt);cam.updateProjectionMatrix()}w.rend.focus=0;
    if(m==='idle'&&pl.alive&&!this.use){pl.noSprint=!!this.hit;if(i.hit('fire')||i.fire&&this.cd<-.02||i.hit('bash')&&!w.g.arena?.busyF)this.punch();if(i.hit('grenade'))this.nade?.()}}
}
const _a=V(),_b=V(),_v=V(),_w=V(),_e=V(),_qa=Q(),_qb=Q(),QF=QX([.92,.22,-.30],[.0,.90,.42]);
