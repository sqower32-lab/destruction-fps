// Liny do zjeżdżania: dwa słupki, stalowa lina i wózek. Zjazd jest szybki, pod górę ciągnie silnik; w drodze można strzelać, a skok puszcza linę z całym pędem.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {kitLoad} from './kit.js';
import {LINY} from './linymap.js';
import {clamp,lerp,damp,rnd,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),HEAD=2.98,HANG=2.12,_a=V(),_b=V(),_q=new THREE.Quaternion();
export class Lines{
  constructor(g){this.g=g;const w=this.w=g.w;w.liny=this;kitLoad();this.t=0;this.car=[];this.l=(LINY[w.map.id]||[]).map((q,i)=>{const a=V(q[0],q[1],q[2]),b=V(q[3],q[4],q[5]),d=V(b.x-a.x,0,b.z-a.z),L=d.length();d.multiplyScalar(1/L);const A_=a.clone().addScaledVector(d,.30).setY(a.y+HEAD),B_=b.clone().addScaledVector(d,-.30).setY(b.y+HEAD);return{i,a,b,d,L,A:A_,B:B_,len:A_.distanceTo(B_),sag:.22+L*.011,ok:true,m:[]}});
    for(const l of this.l){const pts=[];for(let i=0;i<=18;i++)pts.push(this.at(l,i/18,V()));const c=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,.0095,5),new THREE.MeshStandardMaterial({color:0x2a2d30,roughness:.5,metalness:.7}));c.frustumCulled=true;c.layers.set(2);w.scene.add(c);l.m.push(c);for(const p of[l.a,l.b])l.cols=[...(l.cols||[]),w.addCol([[p.x,p.y+1.5,p.z],[.07,1.5,.07]],{t:'s',lay:'metal'})]}}
  // tryby z rundami, areny, Battle Royale i Zombie mają własny ruch
  get off(){const a=this.g.arena,m=a?.md;return!!(m?.rounds||m?.duel||a?.br||a?.zom)}
  at(l,s,o){o.lerpVectors(l.A,l.B,s);o.y-=l.sag*4*s*(1-s);return o}
  build(){this.made=1;for(const l of this.l)for(const[p,k]of[[l.a,1],[l.b,-1]]){const m=new THREE.Mesh(A.kit.slup,M.world);m.layers.set(2);m.position.copy(p);m.rotation.y=-Math.atan2(l.d.z*k,l.d.x*k);this.w.scene.add(m);l.m.push(m)}for(let i=0;i<6;i++){const m=new THREE.Mesh(A.kit.wozek,M.world);m.layers.set(2);m.visible=false;this.w.scene.add(m);this.car.push(m)}}
  // najbliższy koniec liny w zasięgu ręki
  near(p=this.g.pl){if(this.off||!p.alive||p.veh||p.zip||p.bt||p.dn||p.chute||p.zg)return null;for(const l of this.l)if(l.ok)for(const[e,k]of[[l.a,1],[l.b,-1]]){const y=p.p.y-e.y;if(y>-.8&&y<2.2&&Math.hypot(p.p.x-e.x,p.p.z-e.z)<1.7)return{l,k}}return null}
  up(q){return(q.l.B.y-q.l.A.y)*q.k>.6}
  hint(){const q=this.near();return q?{t:this.up(q)?'wjedź po linie':'zjedź po linie',k:1}:null}
  press(){const q=this.near(),pl=this.g.pl;if(!q)return false;this.ride(pl,q);this.g.wp.grab=0;pl.slide=0;pl.wr=pl.wc=pl.mant=null;return true}
  ride(p,q){p.zip={l:q.l,k:q.k,s:q.k>0?.012:.988,v:2.4,t:0,up:this.up(q)};p.v.set(0,0,0);this.w.audio?.mech('in')}
  // ruch wspólny dla gracza i botów; prawda = koniec jazdy
  step(z,p,dt){const l=z.l;z.t+=dt;z.v=Math.min(z.v+dt*(z.up?9:16),z.up?9.5:17);z.s=clamp(z.s+z.k*z.v*dt/l.len);this.at(l,z.s,_a);const y=_a.y-HANG,k=Math.min(1,z.t*5);_a.x-=l.d.z*z.k*.24;_a.z+=l.d.x*z.k*.24;p.x=lerp(p.x,_a.x,k);p.z=lerp(p.z,_a.z,k);p.y=lerp(p.y,y,k);return z.k>0?z.s>=.985:z.s<=.015}
  dir(z,o){this.at(z.l,clamp(z.s+.01),o).sub(this.at(z.l,clamp(z.s-.01),_b)).normalize().multiplyScalar(z.k);return o}
  me(p,dt){const z=p.zip,i=p.in,w=this.w,jp=i.hit('jump'),end=this.step(z,p.p,dt),d=this.dir(z,V());p.v.copy(d).multiplyScalar(z.v);p.cr=damp(p.cr,0,10,dt);p.setH?.(1.72);p.sync();p.gr=false;p.bobA=damp(p.bobA,0,8,dt);
    if((z.sn=(z.sn||0)-dt)<=0){z.sn=z.up?.16:.085;w.audio?.step?.(null,'metal',.34)}if(Math.random()<dt*(z.up?6:26)){this.at(z.l,z.s,_a);w.fx?.sparks(_a.clone(),d.clone().multiplyScalar(-1),2,2)}
    if(jp||end||!z.l.ok||!p.alive){p.zip=null;p.air=.1;if(jp){p.v.multiplyScalar(z.up?.8:.86);p.v.y=Math.max(p.v.y,0)+4.6}else if(end)p.v.multiplyScalar(.45);p.sync()}p.setCam(dt)}
  bot(e,dt){const z=e.zip,end=this.step(z,e.p,dt),n=this.w.nav,d=this.dir(z,V());e.v.copy(d).multiplyScalar(z.v).setY(0);e.yaw+=angDiff(e.yaw,Math.atan2(-d.z,d.x))*Math.min(1,dt*8);e.fall=0;e.hop=0;e.hv=0;e.still=0;e.s.root.position.copy(e.p);e.s.root.rotation.set(0,e.yaw,0);const D=e.p.distanceTo(this.g.pl.p);e.an={speed:0,dir:0,crouch:false,aim:0,pitch:0,air:true};e.s.update(dt,e.an);e.s.lod(D,this.w.q.lod*(this.w.rend.lodK||1));e.body.setNextKinematicTranslation({x:e.p.x,y:e.p.y,z:e.p.z});e.boxes(D<45);
    if(end||!z.l.ok){e.zip=null;const q=z.k>0?z.l.b:z.l.a,c=n.cell(_a.copy(q).addScaledVector(z.l.d,z.k>0?-1:1));if(c>=0&&end)e.p.copy(n.pos(c));else e.fall=.01;e.path=null;e.think=0;e.zcd=this.t+14;if(z.G)e.go(z.G,'run')}}
  // boty wybierają linę, gdy skraca im drogę do celu
  bots(){for(const e of this.g.ai.list){if(!e.alive||e.net||e.veh||e.bt||e.zip||e.dn||e.busy||e.chute||e.fall||(e.zcd||0)>this.t)continue;if(e.ropeT){const q=e.ropeT,E=q.k>0?q.l.a:q.l.b;if(!q.l.ok||this.t>q.t){e.ropeT=null;continue}if(Math.hypot(e.p.x-E.x,e.p.z-E.z)<1.5&&Math.abs(e.p.y-E.y)<1){e.ropeT=null;this.ride(e,q);e.zip.G=q.G}continue}
      const P=e.path;if(!P||e.see||Math.random()<.35)continue;const G=P[P.length-1];for(const l of this.l)if(l.ok){const near=e.p.distanceTo(l.a)<e.p.distanceTo(l.b)?1:-1,E=near>0?l.a:l.b,F=near>0?l.b:l.a,de=e.p.distanceTo(E);if(de>18||Math.abs(e.p.y-E.y)>1.2)continue;const fun=Math.random()<.035;if(fun||!this.up({l,k:near})&&de+l.len*.35+F.distanceTo(G)<e.p.distanceTo(G)*1.02){const c=this.w.nav.cell(_a.copy(E).addScaledVector(l.d,near>0?-.6:.6));if(c>=0&&e.go(this.w.nav.pos(c).clone(),'run'))e.ropeT={l,k:near,G:fun?null:G.clone(),t:this.t+8};break}}}}
  // słupek bez podłogi pod sobą ciągnie całą linę w dół
  fail(l){l.ok=false;const w=this.w;for(const m of l.m)m.removeFromParent();for(const c of l.cols||[])if(c)w.rmCol?.(c);for(let i=0;i<10;i++){this.at(l,i/9,_a);w.fx?.sparks(_a.clone(),V(0,-1,0),3,2)}w.audio?.crash?.(l.A,.4)}
  update(dt,play){this.t+=dt;if(!this.made&&A.kit?.slup)this.build();const vis=!this.off;if(vis!==this.vis){this.vis=vis;for(const l of this.l)if(l.ok)for(const m of l.m)m.visible=vis}if(!play||!vis)return;
    if((this.ck=(this.ck||0)-dt)<=0){this.ck=.7;for(const l of this.l)if(l.ok)for(const p of[l.a,l.b])if(this.w.floorAt(p.x+.18,p.y+.5,p.z+.18,3,1)<p.y-1&&this.w.floorAt(p.x-.18,p.y+.5,p.z-.18,3,1)<p.y-1){this.fail(l);break}if(!this.g.net?.guest)this.bots()}
    // wózki nad każdym, kto wisi na linie; u kolegów poznajemy to po położeniu
    let n=0;const put=(l,s)=>{const m=this.car[n];if(!m)return;n++;this.at(l,s,m.position);m.position.y-=.02;m.rotation.y=-Math.atan2(l.d.z,l.d.x);m.visible=true},g=this.g,z=g.pl.zip;if(z)put(z.l,z.s);for(const e of g.ai.list){if(!e.alive||e.veh)continue;if(e.zip){put(e.zip.l,e.zip.s);continue}if(!e.net&&!g.net?.guest)continue;for(const l of this.l){if(!l.ok)continue;const s=((e.p.x-l.A.x)*l.d.x+(e.p.z-l.A.z)*l.d.z)/(l.L-.6);if(s<.02||s>.98)continue;this.at(l,s,_a);if(Math.hypot(_a.x-e.p.x,_a.z-e.p.z)<.55&&Math.abs(_a.y-HANG-e.p.y)<.45){put(l,s);break}}}for(let i=n;i<this.car.length;i++)this.car[i].visible=false}
  map(dot){if(this.off)return;const y=this.g.pl.p.y;for(const l of this.l)if(l.ok)for(const p of[l.a,l.b])dot(p,'#9fd8ff',Math.abs(p.y-y)>2,3.4)}
  // droga pod ostrzałem: nic; ale po końcu meczu nikt nie wisi
  end(){this.g.pl.zip=null;for(const e of this.g.ai?.list||[])e.zip=e.ropeT=null}
}
