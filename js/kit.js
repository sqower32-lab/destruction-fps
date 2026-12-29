// Wyposażenie pod klawiszem X: ładunek C4, zastrzyk, płyta pancerza, skrzynka z amunicją, apteczka polowa, mina i czujnik ruchu.
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {M} from './render.js';
import {GRP} from './config.js';
import {clamp,rnd,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),num=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):0;
// n: ile sztuk na życie, use: działa od razu w dłoni, ttl: ile sekund stoi, r: zasięg
export const EQ={
  c4:{t:'Ładunek C4',d:'Przyklejasz go do ściany, a po chwili robi w niej wyłom.',n:3,i:'chg'},
  med:{t:'Zastrzyk',d:'Od razu oddaje 70 zdrowia, także w trakcie wymiany ognia.',n:2,i:'q_med',use:1,at:.62,T:1.20},
  plate:{t:'Płyta pancerza',d:'Dokłada 50 pancerza, w sumie najwyżej 75.',n:2,i:'q_plate',use:1,at:.74,T:1.20},
  ammo:{t:'Skrzynka z amunicją',d:'Stoi 45 sekund. Ty i koledzy uzupełniacie z niej naboje i granaty.',n:1,i:'q_ammo',ttl:45,r:2.4,c:[2.1,1.5,.25],m:'#ffd21f'},
  medb:{t:'Apteczka polowa',d:'Stoi 30 sekund i leczy całą drużynę w promieniu 4 metrów.',n:1,i:'q_medb',ttl:30,r:4,c:[.25,2.1,.7],m:'#5dffa8'},
  hak:{t:'Hak z liną',d:'Strzelasz w dach, ścianę albo belkę, a lina Cię tam wciąga. Wraca po 6 sekundach.',n:1,i:'q_hak',cd:6},
  mlot:{t:'Młot',d:'Dwa uderzenia robią przejście w cegle i drewnie, trzy w betonie. Prawie bez hałasu i bez limitu.',n:1,i:'q_mlot',inf:1,use:1,at:.36,T:.80},
  bar:{t:'Barykada',d:'Worki z piaskiem na 2 minuty. W przejściu albo dziurze stają deski na całą szerokość.',n:3,i:'q_bar',ttl:120,r:0},
  tarcza:{t:'Tarcza',d:'Zatrzymuje pociski z przodu. Strzelasz z pistoletu, ale nie celujesz i chodzisz wolniej.',n:100,i:'q_tar',tog:1},
  mina:{t:'Mina kierunkowa',d:'Wybucha, gdy wróg wejdzie przed nią. Najwyżej dwie naraz.',n:2,i:'q_mina',ttl:150,r:3.1},
  sonar:{t:'Czujnik ruchu',d:'Przez 30 sekund pokazuje wrogów w promieniu 18 metrów, także za ścianą.',n:1,i:'q_sonar',ttl:30,r:18,c:[.25,1.6,2.2],m:'#5fe3ff'}};
export const EQK=Object.keys(EQ);
export const kitLoad=()=>A.kitP||=fetch('assets/kit.json').then(r=>r.json()).then(d=>{const o={};for(const k in d)o[k]=geo(d[k]);return A.kit=o}).catch(()=>{A.kitP=null});
const RING=new THREE.RingGeometry(.984,1,72).rotateX(-Math.PI/2),glow=(c,o)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
export class Kits{
  constructor(g){this.g=g;this.w=g.w;this.l=[];this.id=1;this.bt=rnd(16,26);this.hl=0;kitLoad()}
  get net(){const n=this.g.net;return n?.on&&n.ready?n:null}
  // miejsce przed graczem, na podłodze i nie za ścianą
  place(k){const pl=this.g.pl,w=this.w,f=V(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),o=V(pl.p.x,pl.p.y+.75,pl.p.z),D=k==='mina'?1.15:1.0,h=w.ray(o,f,D+.35,GRP.qSolid),d=h?h.t-.35:D;if(d<.15)return null;const x=o.x+f.x*d,z=o.z+f.z*d,y=w.floorAt(x,o.y,z,2.4);if(!(y>pl.p.y-1.4))return null;return V(x,y+.01,z)}
  put(k,p,yaw,by,id){const E=EQ[k],g=this.g,me=by==='player',o={k,E,p:p.clone(),yaw,by,me,own:me||!by?.net,team:me?g.pl.team:by?.team??0,t:0,id:id||'',a:rnd(6)};if(k==='bar'){this.stand(o,p);const L=this.l.filter(x=>x.by===by&&x.k===k);if(L.length>2)this.off(L[0],1)}if(k==='mina'){const L=this.l.filter(x=>x.by===by&&x.k===k);if(L.length>1)this.off(L[0],1)}
    if(!id){const n=this.net;o.id=(n?n.idOf(by):0)+'_'+this.id++;n?.L.send(['x',o.id,k,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+o.yaw.toFixed(2),n.idOf(by),...(o.w?[o.w,o.h]:[])])}
    this.l.push(o);if(this.l.length>40)this.off(this.l[0],1);this.w.audio?.mech('in');return o}
  // barykada: kolider, zajęte komórki siatki i wytrzymałość
  stand(o,p){const w=this.w,B=p.w>0;o.w=B?p.w:0;o.h=B?p.h:0;if(p.ry!==undefined)o.yaw=p.ry;const W=B?p.w:1.84,H=B?p.h:.93,c=w.addCol([[o.p.x,o.p.y+H/2,o.p.z],[W/2,H/2,B?.07:.17]],{t:'s',lay:B?'planks':'sand',bar:o});c.setRotation({x:0,y:Math.sin(o.yaw/2),z:0,w:Math.cos(o.yaw/2)});o.col=c;o.hp=B?300:760;o.nav=[];const n=w.nav,ux=Math.cos(o.yaw),uz=-Math.sin(o.yaw);if(n)for(let u=-W/2+.1;u<W/2;u+=.3)n.box(o.nav,o.p.x+ux*u-.05,o.p.y+.02,o.p.z+uz*u-.05,o.p.x+ux*u+.05,o.p.y+H,o.p.z+uz*u+.05)}
  // trafienie w barykadę; u=1: przyszło z sieci
  dmg(o,d,u){if(!this.l.includes(o))return;if(!u&&this.net){o.ds=(o.ds||0)+d}o.hp-=d;if(o.hp<=0){const w=this.w,B=o.w>0,W=B?o.w:1.8,H=B?o.h:.9,ux=Math.cos(o.yaw),uz=-Math.sin(o.yaw);for(let i=0;i<(B?16:12);i++){const a=rnd(-W/2,W/2),q=V(o.p.x+ux*a,o.p.y+rnd(.1,H),o.p.z+uz*a);if(B)w.bits?.one(q,'wood',V(rnd(-2,2),rnd(.5,3),rnd(-2,2)),rnd(.10,.26));w.fx?.puff?.(q,V(0,1,0),B?[.52,.42,.31]:[.72,.62,.44],B?.8:1.6)}w.audio?.debris(o.p,B?'wood':'stone',.8);this.off(o,1)}}
  look(o){if(!A.kit)return;if(o.k==='bar'){const m=o.m=new THREE.Mesh(o.w?A.kit.deski:A.kit.bar,M.world);m.layers.set(2);m.position.copy(o.p);m.rotation.y=o.yaw;if(o.w)m.scale.set(o.w,o.h,1);this.w.scene.add(m);this.w.rend.shDirty=true;return}const m=o.m=new THREE.Mesh(A.kit[o.k],M.world);m.layers.set(2);m.position.copy(o.p);m.rotation.y=o.yaw+(o.k==='mina'?Math.PI:0);this.w.scene.add(m);if(o.E.c&&o.team===this.g.pl.team){const r=o.r=new THREE.Mesh(RING,glow(o.E.c,.5));r.layers.set(0);r.position.copy(o.p);r.position.y+=.04;r.renderOrder=20;this.w.scene.add(r)}}
  // net: 1 = powiedz innym, że przedmiot zniknął
  off(o,net){const i=this.l.indexOf(o);if(i<0)return;this.l.splice(i,1);o.m?.removeFromParent();if(o.col){this.w.rmCol(o.col);o.col=null;const n=this.w.nav;for(const q of o.nav)n.pr[q]--;n.ver++;this.w.rend.shDirty=true}if(o.r){o.r.removeFromParent();o.r.material.dispose()}if(net)this.net?.L.send(['xo',o.id])}
  clear(){while(this.l.length)this.off(this.l[0])}
  blow(o){if(o.gone)return;o.gone=1;this.off(o,1);const p=o.p.clone();p.y+=.16;if(o.own)this.w.explode(p,'mina',o.by)}
  // strzał w przedmiot niszczy go, a minę odpala; wybuch obok tak samo
  shot(a,b,team){for(const o of[...this.l]){if(o.team===team||o.col)continue;const d=_a.subVectors(b,a),l=d.length()||1,q=_b.copy(o.p);q.y+=.16;const t=clamp(_c.subVectors(q,a).dot(d)/(l*l),0,1);if(q.distanceTo(_c.copy(a).addScaledVector(d,t))<.27)this.hit(o)}}
  hit(o){this.w.fx?.sparks(_b.copy(o.p).setY(o.p.y+.2).clone(),V(0,1,0),8,3);if(o.k==='mina'&&!o.own){this.net?.L.send(['xo',o.id,1]);return}if(o.k==='mina')this.blow(o);else this.off(o,1)}
  boom(pos,e){this.g.gr?.boom(pos,e);for(const o of[...this.l])if(o.col){const d=o.p.distanceTo(pos);if(d<e.r*1.1)this.dmg(o,(e.dmg||60)*3.2*(1-d/(e.r*1.1)),1)}else if(!o.gone&&o.p.distanceTo(pos)<e.r*.62){if(o.k==='mina'){if(o.own)this.w.later(.12,()=>this.l.includes(o)&&this.blow(o))}else this.w.later(.02,()=>this.off(o))}}
  // zdarzenia od kolegów
  ev(e,h,host){const n=this.g.net;if(e[0]==='x'){const pid=e[7]|0;if(!EQ[e[2]]?.ttl||typeof e[1]!=='string'||e[1].length>12||!(pid===h||host))return;const by=n.ent(pid);if(!by||by==='player'||this.l.some(o=>o.id===e[1]))return;const v=V(num(e[3],-600,600),num(e[4],-90,300),num(e[5],-600,600));v.w=num(e[8],0,3);v.h=v.w?num(e[9],.5,2.6)||2:0;const o=this.put(e[2],v,num(e[6],-9,9),by,e[1]);o.own=0;return}
    const o=this.l.find(o=>o.id===e[1]);if(!o)return;if(e[0]==='xd'){this.dmg(o,num(e[2],0,900),1);return}if(e[2]&&o.own&&o.k==='mina')this.blow(o);else if(!e[2]||host)this.off(o)}
  full(){const n=this.net;if(n)for(const o of this.l)n.L.send(['x',o.id,o.k,+o.p.x.toFixed(2),+o.p.y.toFixed(2),+o.p.z.toFixed(2),+o.yaw.toFixed(2),n.idOf(o.by),...(o.w?[o.w,o.h]:[])])}
  // czego brakuje graczowi przy skrzynce
  need(){const wp=this.g.wp;return wp.frag<2||wp.belt.some(k=>wp.inv[k].res<wp.cfg[k].reserve||wp.inv[k].mag<wp.cfg[k].mag)}
  fill(){const wp=this.g.wp;for(const k of wp.belt){const c=wp.cfg[k],i=wp.inv[k];if(k==='launcher')continue;i.res=c.reserve;if(k!==wp.cur||wp.st!=='reload')i.mag=Math.max(i.mag,c.mag)}wp.frag=Math.max(wp.frag,2);wp.flash=Math.max(wp.flash,1);wp.smk=Math.max(wp.smk,1)}
  update(dt){const g=this.g,w=this.w,pl=g.pl,T=w.time;this.hl=Math.max(0,this.hl-dt);
    for(const o of[...this.l]){o.t+=dt;if(o.gone)continue;if(!o.m)this.look(o);const E=o.E,mate=o.team===pl.team,near=pl.alive&&!pl.veh&&Math.abs(pl.p.y-o.p.y)<2.2?Math.hypot(pl.p.x-o.p.x,pl.p.z-o.p.z):99;if(o.t>E.ttl||w.map.void&&o.p.y<-40){this.off(o);continue}if(o.col){this.hold(o,dt);continue}
      if((o.gt=(o.gt||0)-dt)<=0){o.gt=.5;const y=w.floorAt(o.p.x,o.p.y+.3,o.p.z,3);if(o.p.y-y>.12){o.fy=y+.01}}if(o.fy!==undefined&&o.fy<o.p.y){o.p.y=Math.max(o.fy,o.p.y-dt*6);if(o.m)o.m.position.y=o.p.y;if(o.r)o.r.position.y=o.p.y+.04}
      if(o.r){const k=o.k==='sonar'?((o.t*.62)%1):1,R=o.k==='sonar'?1+k*7:E.r;o.r.scale.set(R,1,R);o.r.material.opacity=(o.k==='sonar'?1-k:.34+.14*Math.sin(o.t*3))*clamp((E.ttl-o.t)*.7)}
      if(o.k==='medb'){if(mate&&near<E.r&&pl.hp<(pl.max||100)&&!pl.dn){pl.hp=Math.min(pl.max||100,pl.hp+(g.arena?.br?8:24)*dt);this.hl=.3}if((o.ft=(o.ft||0)-dt)<=0){o.ft=.5;if(!this.net?.guest)for(const e of g.ai.list)if(e.alive&&!e.net&&e.team===o.team&&e.hp<e.max&&e.p.distanceTo(o.p)<E.r)e.hp=Math.min(e.max,e.hp+(g.arena?.br?4:9))}}
      else if(o.k==='ammo'){if(mate&&near<E.r&&(!o.ut||T-o.ut>12)&&this.need()){o.ut=T;this.fill();w.audio?.mech('mag');g.ui.toast('Amunicja i granaty uzupełnione')}}
      else if(o.k==='sonar'){if(mate&&(o.ft=(o.ft||0)-dt)<=0){o.ft=1.6;let n=0;for(const e of g.ai.list)if(e.alive&&e.team!==o.team&&e.p.distanceTo(o.p)<E.r){e.son=T+1.75;n++}if(n&&near<26)w.audio?.beep?.(o.p,1500)}}
      else if(o.own&&o.t>.8&&(o.ft=(o.ft||0)-dt)<=0){o.ft=.07;const fx=-Math.sin(o.yaw),fz=-Math.cos(o.yaw);if(!o.arm)for(const e of g.ai.list){if(!e.alive||e.team===o.team)continue;const x=e.p.x-o.p.x,z=e.p.z-o.p.z,d=Math.hypot(x,z);if(d>E.r||Math.abs(e.p.y-o.p.y)>1.7||d>.7&&(x*fx+z*fz)/d<.30||!w.sees(_b.copy(o.p).setY(o.p.y+.35),_c.copy(e.p).setY(e.p.y+.9)))continue;o.arm=1;w.audio?.beep?.(o.p,2600);w.later(.24,()=>this.blow(o));break}}}
    // boty też wspierają drużynę: co jakiś czas ktoś spokojny stawia apteczkę albo amunicję
    const a=g.arena;if(a&&!a.br&&!a.zom&&!a.only&&!a.ffa&&!a.md?.rounds&&!this.net?.guest&&a.size>=4&&(this.bt-=dt)<=0){this.bt=rnd(17,30);const L=g.ai.list.filter(e=>e.alive&&!e.net&&!e.veh&&!e.busy&&e.prof&&(e.lost>2.5||e.lost===undefined)&&!(e.fall>.2)),n=t=>this.l.filter(o=>o.team===t&&!o.me).length,e=pick(L.filter(e=>n(e.team)<2));if(e){const k=e.team===pl.team&&Math.random()<.5?'ammo':'medb',y=w.floorAt(e.p.x,e.p.y+.6,e.p.z,2);if(y>e.p.y-1){this.put(k,V(e.p.x,y+.01,e.p.z),e.yaw-Math.PI/2,e);if(e.team===pl.team&&e.p.distanceTo(pl.p)<22)g.ui.sub(k==='ammo'?'Stawiam amunicję!':'Stawiam apteczkę!')}}}
  }
  // zablokowani wrogowie rozbijają barykadę, a pojazd ją taranuje
  hold(o,dt){const g=this.g,w=this.w;if(o.ds&&(o.dt=(o.dt||0)-dt)<=0){o.dt=.25;this.net?.L.send(['xd',o.id,Math.round(o.ds)]);o.ds=0}if((o.ft=(o.ft||0)-dt)>0)return;o.ft=.5;if(o.p.y-w.floorAt(o.p.x,o.p.y+.4,o.p.z,3)>.4){this.dmg(o,9999);return}const R=(o.w||1.8)/2+1.1;for(const v of g.veh.list)if(!v.dead&&!v.gone&&!v.d.fix&&Math.hypot(v.p.x-o.p.x,v.p.z-o.p.z)<R+1.6&&Math.hypot(v.v?.x||0,v.v?.z||0)>2.5){this.dmg(o,9999);return}if(this.net?.guest)return;for(const e of g.ai.list)if(e.alive&&!e.net&&!e.veh&&e.team!==o.team&&e.p.distanceTo(o.p)<R&&(e.still>.4||!e.see&&Math.random()<.3)){this.dmg(o,46);w.audio?.bash?.();w.audio?.debris(o.p,o.w?'wood':'stone',.3)}}
  map(dot){for(const o of this.l)if(o.E.m&&o.team===this.g.pl.team)dot(o.p,o.E.m,0,4.2)}
}
const _a=V(),_b=V(),_c=V();
