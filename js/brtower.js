// Wieżowce w mieście na wyspie: skrzynia na dachu (nie zawsze), panel z ładunkami wyburzeniowymi na parterze i zawalenie całego budynku.
// Wieżowiec wali się też od samych wybuchów albo gdy zniknie większość ścian parteru. Obrażenia liczy gospodarz, a sam upadek każdy gracz u siebie.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {boxGeo} from './extras.js';
import {clamp,smooth,rnd,rng,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),HP=5600,FUSE=20,WARN=2.4,G=4.4,BALL=new THREE.SphereGeometry(.05,10,8),RED=[9,.4,.25],YEL=[1.5,1.08,.16];
// wolne miejsca na dachu, poza maszynownią i centralą, w układzie wieżowca
const SPOT={drapacz_a:[[-6.4,4.6],[8.2,-5.6],[1,-6],[-1.6,6]],drapacz_b:[[-5.6,4.4],[6.6,-5.4],[.6,-6],[1.4,6.2]]};
export class Towers{
  constructor(R){this.R=R;const w=this.w=R.w;this.g=R.g;this.obj=[];const r=rng((R.seed^0x51ae)>>>0);
    this.L=(w.skys||[]).map((s,i)=>{const t={...s,i,hp:HP,st:0,T:0,arm:0,ck:1+i*.5,big:(w.bigs||[]).find(b=>b.n===s.n&&Math.abs(b.x-s.cx)<.1&&Math.abs(b.z-s.cz)<.1),h:w.struct.mkHouse([s.x0,s.z0,s.x1,s.z1,2])};t.h.sky=1;
      if(r()<.6){const[x,z]=pick0(r,SPOT[s.n]),q=V(s.cx+x,s.top+.01,s.cz+z);t.ch=R.loot.chest(r()<.4?'c':'b',q,r()*6.28,4)}this.panel(t,r);return t});
    w.onTall=(p,e)=>this.hit(p,e)}
  add(m,l){m.layers.set(l);this.w.scene.add(m);this.obj.push(m);return m}
  // panel stoi pod ścianą na parterze: słupek w ostrzegawczych barwach, klawiatura i czerwona lampka
  panel(t,r){const n=this.w.nav,Q=[];n.each(t.x0+1.2,t.z0+1.2,t.x1-1.2,t.z1-1.2,0,i=>{if(!n.ok(i)||!this.w.reach.has(i)||n.h[i]>.4)return;const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([a,b])=>!n.ok(i+a*2+b*2*n.NX)&&n.ok(i-a*2-b*2*n.NX)&&n.ok(i-a-b*n.NX));if(d)Q.push([i,d])});if(!Q.length)return;const[i,d]=Q[Math.min(Q.length-1,r()*Q.length|0)],p=n.pos(i).clone(),yaw=Math.atan2(-d[0],-d[1]),q=V(p.x+d[0]*.35,p.y,p.z+d[1]*.35);
    const b=this.add(new THREE.Mesh(boxGeo(.46,1.02,.26,'metal',YEL),M.world),2);b.position.set(q.x,q.y+.51,q.z);b.rotation.y=yaw;const k=this.add(new THREE.Mesh(A.br.zamek,M.world),2);k.position.set(q.x-d[0]*.13,q.y+.62,q.z-d[1]*.13);k.rotation.y=yaw+Math.PI;t.lamp=this.add(new THREE.Mesh(BALL,new THREE.MeshBasicMaterial({color:new THREE.Color(...RED)})),0);t.lamp.position.set(q.x,q.y+1.09,q.z);t.pan=V(q.x-d[0]*.4,q.y,q.z-d[1]*.4)}
  near(){const p=this.g.pl.p;return this.L.find(t=>t.pan&&!t.arm&&t.st<3&&Math.hypot(t.pan.x-p.x,t.pan.z-p.z)<1.7&&Math.abs(t.pan.y-p.y)<1.4)}
  hint(){const t=this.near();return t?{t:`${this.g.in.touch?'':`<kbd>${this.g.in.keys.nm('KeyF')}</kbd>`}Uzbrój ładunki wyburzeniowe`}:null}
  act(){const t=this.near();if(!t)return false;const R=this.R,H=this.g.wp.hands;if(R.use)return true;R.ui.toggle(false);R.use={k:'praca',n:'Uzbrajasz ładunki',t:0,v:0,T:5,at:this.g.pl.p.clone(),fn:()=>this.start(t)};R.back=R.sel;H.set(true);H.use=R.use;H.mode='use';this.g.audio.mech('sw');return true}
  // odliczanie: gość prosi gospodarza, gospodarz ogłasza wszystkim
  start(t,net){const nt=this.R.nt;if(t.arm||t.st>2)return;if(nt?.guest&&!net){nt.send('BX','arm',t.i);return}if(nt?.host)nt.send('BX','arm',t.i);t.arm=FUSE;t.bp=0;this.g.audio.siren?.();this.g.ui.banner('Wieżowiec zaminowany',`Runie za ${FUSE} sekund. Wszyscy na zewnątrz`);this.R.log('boom','Ktoś zaminował wieżowiec w mieście')}
  net(e,host){const t=this.L[e[2]];if(!t)return;if(e[1]==='arm'){if(this.R.nt.host||host)this.start(t,this.R.nt.host?0:1)}else if(e[1]==='st'&&host)this.stage(t,clamp(e[3]|0,1,3))}
  // wybuch blisko ścian osłabia konstrukcję
  hit(p,e){if(this.R.nt?.guest)return;for(const t of this.L){if(t.st>2)continue;const dx=Math.max(t.x0-p.x,0,p.x-t.x1),dz=Math.max(t.z0-p.z,0,p.z-t.z1),dy=Math.max(0,p.y-t.top),d=Math.hypot(dx,dy,dz),r=e.sr*1.4+.9;if(d<r)this.hurt(t,e.struct*(1-.45*d/r))}}
  hurt(t,d){t.hp-=d;const k=t.hp/HP,s=k<=0?3:k<.34?2:k<.67?1:0;if(s>t.st){this.R.nt?.host&&this.R.nt.send('BX','st',t.i,s);this.stage(t,s)}}
  far(t){const p=this.g.pl.p;return Math.hypot(Math.max(t.x0-p.x,0,p.x-t.x1),Math.max(t.z0-p.z,0,p.z-t.z1))}
  dust(t,n,s,y0=0,y1=t.top){const w=this.w;for(let i=0;i<n;i++){const e=Math.random()*4|0,u=Math.random(),x=e<2?t.x0+u*(t.x1-t.x0):e===2?t.x0:t.x1,z=e<2?(e?t.z0:t.z1):t.z0+u*(t.z1-t.z0);w.fx?.dust(V(x,rnd(y0,y1),z),[.60,.58,.54],2,s)}}
  stage(t,s){if(s<=t.st)return;t.st=s;const g=this.g,w=this.w,d=this.far(t),c=V(t.cx,6,t.cz);w.audio?.creak(c);w.later(.4,()=>w.audio?.creak(c));w.shake=Math.max(w.shake,clamp(.7-d/60));this.dust(t,14,2.2);if(s<3){if(d<70)g.ui.toast(s===1?'Wieżowiec pęka':'Wieżowiec ledwo stoi');return}
    t.T=0;t.arm=0;t.dir=rnd(6.283);if(d<190)g.ui.banner('Wieżowiec się wali!',g.pl.p.y>t.top-3&&d<2?'Skacz i otwórz spadochron':'Uciekaj od budynku');g.audio.siren?.();this.R.log('boom','Wieżowiec w mieście runął')}
  // właściwy upadek: bryła osiada w chmurze pyłu, a dolne piętra walą się jak zwykły dom
  drop(t){const w=this.w,b=t.big;t.go=1;if(b){w.batch.hide(t.range);if(b.col){w.rmCol(b.col);b.col=null}const m=t.m=new THREE.Mesh(A.big[t.n],M.world);m.layers.set(2);m.frustumCulled=false;m.position.set(t.cx,0,t.cz);w.scene.add(m)}
    if(!t.h.raze)w.struct.raze(t.h,[t.cx+Math.cos(t.dir)*4,t.cz+Math.sin(t.dir)*4]);if(t.ch){t.full=!t.ch.open;t.ch.gone=1;if(t.ch.col){w.cols.delete(t.ch.col.handle);w.cc?.del(t.ch.col);w.rw.removeCollider(t.ch.col,false);t.ch.col=null}this.R.loot.cd=1}for(const k of['lamp'])if(t[k])t[k].visible=false;t.pan=null;
    const S=w.sk_;if(S)for(let k=0;k<S.nz;k++)for(let i=0;i<S.nx;i++){const x=S.x0+i*4+2,z=S.z0+k*4+2;if(x>t.x0-3&&x<t.x1+3&&z>t.z0-3&&z<t.z1+3)S.H[k*S.nx+i]=Math.min(S.H[k*S.nx+i],7)}w.rend.farDirty=w.rend.shDirty=true;(t.pil||[]).forEach((s,i)=>w.later(1.3+i*.16,()=>{w.dropSolid(s);w.nav.flat(s.b[0],s.b[2],s.b[3],s.b[5]);w.fx?.dust(V(s.b[0],2,s.b[2]),[.6,.58,.54],6,2)}));for(let i=0;i<5;i++)w.later(1.1+i*.4,()=>{const a=i*1.257+t.dir;this.g.gr?.smk?.(V(t.cx+Math.cos(a)*((t.x1-t.x0)/2+2),.3,t.cz+Math.sin(a)*((t.z1-t.z0)/2+2)),null)});w.audio?.collapse(V(t.cx,8,t.cz));w.noise?.(V(t.cx,2,t.cz),160,'boom')}
  done(t){const w=this.w,R=this.R,L=R.loot;t.end=1;if(t.m){w.scene.remove(t.m);t.m=null}w.rend.farDirty=w.rend.shDirty=true;w.audio?.collapse(V(t.cx,2,t.cz));w.shake=Math.max(w.shake,clamp(1.1-this.far(t)/70));
    for(const e of L.by.values())if(!e.gone&&e.p.x>t.x0-1&&e.p.x<t.x1+1&&e.p.z>t.z0-1&&e.p.z<t.z1+1)e.p.y=L.floor(e.p.x,2.6,e.p.z);L.dirty=1;
    // skrzynia z dachu zostaje obok gruzów
    if(t.full&&!R.nt?.guest){const n=w.nav;for(let i=0;i<40;i++){const a=rnd(6.283),q=n.cell(V(t.cx+Math.cos(a)*((t.x1-t.x0)/2+3),0,t.cz+Math.sin(a)*((t.z1-t.z0)/2+3)));if(q>=0&&n.ok(q)&&w.reach.has(q)){L.chest('c',n.pos(q).clone(),rnd(6.28),4);break}}}}
  update(dt){const w=this.w,g=this.g,R=this.R;for(const t of this.L){if(t.end)continue;const d=this.far(t);
      if(t.arm>0){t.arm-=dt;if((t.bp-=dt)<=0){t.bp=t.arm>10?1:t.arm>4?.5:.22;if(t.lamp){t.lamp.visible=!t.lamp.visible;g.audio.beep(t.lamp.position,t.arm>4?1900:2500)}if(d<40&&Math.ceil(t.arm)%5===0&&t.said!==Math.ceil(t.arm)){t.said=Math.ceil(t.arm);g.ui.toast(`Wieżowiec runie za ${t.said} s`)}}if(t.arm<=0){t.arm=0;const F=[[.2,.2],[.8,.2],[.2,.8],[.8,.8]];F.forEach(([a,b],i)=>w.later(i*.14,()=>{const p=V(t.x0+(t.x1-t.x0)*a,1.2,t.z0+(t.z1-t.z0)*b);w.fx?.explosion(p,{r:6,force:14});g.audio.explosion(p,'charge')}));if(!R.nt?.guest){t.hp=0;this.hurt(t,1)}}}
      // brak ścian na parterze: konstrukcja traci oparcie
      if(t.st<3&&!R.nt?.guest&&(t.ck-=dt)<=0){t.ck=1.2;const s=w.struct,k=t.h.low.reduce((a,q)=>a+q.w*s.carry(q),0)/t.h.S0;if(k<.42)this.hurt(t,HP*2)}
      if(t.st===3){t.T+=dt;const u=t.T-WARN;w.shake=Math.max(w.shake,clamp(.85-d/80)*(u<0?.45:1));if(u<0){if(Math.random()<dt*12)this.dust(t,1,1.6);if((t.cr=(t.cr||0)-dt)<=0){t.cr=.5;w.audio?.creak(V(t.cx,8,t.cz))}continue}
        if(!t.go)this.drop(t);const y=-.5*G*u*u,a=Math.min(.16,.012*u*u);if(t.m){t.m.position.set(t.cx+Math.sin(u*31)*.05,y,t.cz+Math.cos(u*27)*.05);t.m.rotation.set(Math.sin(t.dir)*a,0,-Math.cos(t.dir)*a)}w.rend.shMove=true;
        // pył: słup przy ziemi i pierścień rozchodzący się po ulicach
        if((t.du=(t.du||0)-dt)<=0){t.du=.06;this.dust(t,3,3.4,.3,5);const r=4+u*6;for(let i=0;i<3;i++){const b=rnd(6.283);w.fx?.dust(V(t.cx+Math.cos(b)*((t.x1-t.x0)/2+r),rnd(.4,2.4),t.cz+Math.sin(b)*((t.z1-t.z0)/2+r)),[.62,.60,.56],2,3.6)}}
        if((t.cl=(t.cl||0)-dt)<=0&&u<5.4){t.cl=.07;const k=w.q.parts>400?2:1,hx=(t.x1-t.x0)/2,hz=(t.z1-t.z0)/2;for(let i=0;i<k;i++){const b=rnd(6.283),c=Math.cos(b),s=Math.sin(b),v=rnd(4,9)*(1-u*.08);w.fx?.add(V(t.cx+c*(hx+rnd(0,2)),rnd(1,5),t.cz+s*(hz+rnd(0,2))),V(c*v,rnd(.4,2.2),s*v),{life:rnd(4.5,8),s0:rnd(2.4,4),s1:rnd(8,13),c:pick([[.60,.57,.52],[.54,.52,.48],[.66,.63,.58]]),a:.62,drag:.9,g:-.12})}}
        if((t.dm=(t.dm||0)-dt)<=0){t.dm=.25;const c=V(t.cx,0,t.cz),r=Math.max(t.x1-t.x0,t.z1-t.z0)/2;R.ev.hit(c,r+.6,u<4.4?160:0,'wieza');if(u>.6&&u<4)R.ev.hit(c,r+6,5,'wieza')}
        if(-y>t.top+10)this.done(t)}}}
  draw(x,ln){for(const t of this.L){if(!(t.arm>0||t.st===3&&!t.end))continue;x.strokeStyle='#ff5a45';x.lineWidth=ln(3);x.beginPath();x.arc(t.cx,t.cz,18,0,7);x.stroke()}}
  end(){for(const m of this.obj){this.w.scene.remove(m);if(m.material!==M.world)m.material.dispose()}for(const t of this.L)if(t.m)this.w.scene.remove(t.m);this.w.onTall=null}
}
const pick0=(r,l)=>l[Math.min(l.length-1,r()*l.length|0)];
