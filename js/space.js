// Kosmos nad mapą: pas asteroid, satelity, stacja orbitalna oraz meteoryty, które co jakiś czas spadają i niszczą teren.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {clamp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const FALL=3.4,SPD=52;   // sekundy od ostrzeżenia do uderzenia, prędkość w m/s
export class Space{
  constructor(g){this.g=g;const w=this.w=g.w;this.met=[];this.left=[];this.t=rnd(22,34);this.a=0;this.T=0;
    // tło jedzie z kamerą, więc nie da się do niego dojechać
    const G=this.grp=new THREE.Group();w.scene.add(G);const sun=w.map.env.sun,E=V(...w.map.sky.kE).normalize(),S=V(...sun).normalize();
    // pas asteroid: dwie warstwy wzdłuż pochylonego okręgu, z dala od Ziemi i słońca
    this.belt=new THREE.Group();G.add(this.belt);const ax=V(.42,.86,-.28).normalize(),u=V(0,0,1).cross(ax).normalize(),v=ax.clone().cross(u),n=w.rend.q.parts>400?46:26,L=[[],[],[]];
    for(let i=0;i<n*4&&L[0].length+L[1].length+L[2].length<n;i++){const big=L[0].length<4&&i<60,a=rnd(6.283),e=rnd(-.20,.20)*(big?1.4:1),d=u.clone().multiplyScalar(Math.cos(a)*Math.cos(e)).addScaledVector(v,Math.sin(a)*Math.cos(e)).addScaledVector(ax,Math.sin(e));if(d.y<.05&&big||d.angleTo(E)<(w.map.sky.kE[3]||.2)+.18||d.angleTo(S)<.16)continue;const r=rnd(130,185);
      L[big?0:1+(i&1)].push({p:d.multiplyScalar(r),s:big?rnd(6,10):Math.pow(Math.random(),2.2)*4.2+.7,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(6),rnd(6),rnd(6))),x:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),w:rnd(.04,.22)*(big?.35:1)})}
    this.rocks=L.map((l,i)=>{const m=new THREE.InstancedMesh(A.big[['ast_a','ast_b','ast_c'][i]],M.worldI,Math.max(1,l.length));m.count=l.length;m.frustumCulled=false;m.layers.set(0);this.belt.add(m);return{m,l}});this.ax=ax;
    // stacja z obracającym się pierścieniem i satelity na niskich orbitach
    this.st=this.mesh('stacja',1.55);this.st.position.set(-.40,.47,.62).normalize().multiplyScalar(178);if(w.map.space>1)this.st.visible=false;this.st.rotation.set(.3,1.1,.2);
    this.sat=[0,1,2].map(i=>{const m=this.mesh('sputnik',rnd(.75,1.05)),h=rnd(6.283);return{m,d:V(Math.cos(h),0,Math.sin(h)),up:rnd(.42,.9),t:rnd(-.9,.7),w:rnd(.022,.038),k:rnd(9),b:0}});this.move(0)}
  mesh(n,s){const m=new THREE.Mesh(A.big[n],M.world);m.scale.setScalar(s);m.layers.set(0);m.frustumCulled=false;this.grp.add(m);return m}
  move(dt){this.T+=dt;this.grp.position.copy(this.w.rend.cam.position);this.belt.quaternion.setFromAxisAngle(this.ax,this.T*.0035);for(const{m,l}of this.rocks){l.forEach((r,i)=>{r.q.premultiply(_q.setFromAxisAngle(r.x,r.w*dt));m.setMatrixAt(i,_m.compose(r.p,r.q,_s.setScalar(r.s)))});m.instanceMatrix.needsUpdate=true}
    this.st.rotateX(dt*.075);for(const s of this.sat){s.t+=s.w*dt;if(s.t>1.25){s.t=-1.25;const h=rnd(6.283);s.d.set(Math.cos(h),0,Math.sin(h));s.up=rnd(.42,.9)}const a=s.t*1.5;s.m.position.copy(s.d).multiplyScalar(Math.sin(a)).add(_a.set(-s.d.z*(1-s.up),s.up,s.d.x*(1-s.up)).multiplyScalar(Math.cos(a))).normalize().multiplyScalar(150);s.m.rotation.set(.5+s.k,this.T*.08+s.k,.3);
      // światło pozycyjne
      if((s.b-=dt)<=0&&this.w.fx){s.b=1.5;this.w.fx.add(s.m.position.clone().add(this.grp.position),V(),{ty:4,life:.22,s0:2.4,c:[9,.8,.5],drag:0,sp:0})}}}
  // --- meteoryty ---
  ring(r){const m=new THREE.Mesh(this.rg||=new THREE.RingGeometry(.93,1,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(9,2.6,.6),transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}));m.scale.setScalar(r);m.renderOrder=20;this.w.scene.add(m);return m}
  // miejsce: przeważnie okolica walki, czasem środek budynku; nigdy dokładnie w gracza
  spot(){const g=this.g,w=this.w,n=w.nav,F=w.struct.floors.filter(f=>f.o[1]>5&&f.alive>.6);if(F.length&&Math.random()<.4){const f=F[Math.random()*F.length|0];return V(rnd(f.x0+1,f.x1-1),0,rnd(f.z0+1,f.z1-1))}
    const L=g.ai.list.filter(e=>e.alive).map(e=>e.p);if(g.pl.alive){L.push(g.pl.p,g.pl.p)}for(let i=0;i<14&&L.length;i++){const p=L[Math.random()*L.length|0],a=rnd(6.283),r=rnd(5,17),c=n.cell(V(p.x+Math.cos(a)*r,0,p.z+Math.sin(a)*r));if(c<0)continue;const q=n.pos(c);if(!g.pl.alive||Math.hypot(q.x-g.pl.p.x,q.z-g.pl.p.z)>4.5)return V(q.x,0,q.z)}return null}
  fall(p,k=1){const w=this.w,h=w.ray(V(p.x,30,p.z),V(0,-1,0),40),y=h?h.point.y:0,d=V(rnd(-.55,.55),-1,rnd(-.55,.55)).normalize(),m=new THREE.Mesh(A.big.meteor,M.world);m.layers.set(2);m.scale.setScalar(k*1.25);w.scene.add(m);const o={p:V(p.x,y,p.z),d,t:FALL,m,k,x:V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize(),r:[this.ring(4.6*k)]};o.r[0].position.set(p.x,y+.07,p.z);if(y>5){const r=this.ring(4.6*k);r.position.set(p.x,.09,p.z);o.r.push(r)}this.met.push(o);w.audio?.whistle(o.p)}
  call(n=Math.random()<.34?3+(Math.random()*3|0):1){const g=this.g;let near=0,k=0;for(let i=0;i<n;i++){const p=this.spot();if(!p)continue;k++;near=Math.max(near,Math.hypot(p.x-g.pl.p.x,p.z-g.pl.p.z)<13?1:0);const go=()=>{if(g.state==='play')this.fall(p,n>1?rnd(.7,1):rnd(.95,1.25))};i?this.w.later(i*.55,go):go()}
    if(k)n>1?g.ui.banner('Deszcz meteorytów','Uciekaj z czerwonych pierścieni'):near?g.ui.banner('Meteoryt','Uciekaj z czerwonego pierścienia'):0}
  danger(p){return this.met.some(o=>Math.hypot(o.p.x-p.x,o.p.z-p.z)<6.2*o.k)}
  hit(o){const w=this.w,g=this.g,p=o.p.clone();w.scene.remove(o.m);for(const r of o.r){w.scene.remove(r);r.material.dispose()}
    // przebija dach i kolejne stropy, a potem ciągnie za sobą podłogi obok
    const L=p.y>5?[p.y+.3,3.9,.7]:p.y>2.5?[p.y+.3,.7]:[p.y+.35];L.forEach((y,i)=>w.later(i*.12,()=>{w.vk='meteor';const pl=g.pl;pl.kvk=pl.alive&&pl.p.distanceTo(V(p.x,y,p.z))<8?'meteor':pl.kvk;w.explode(V(p.x,y,p.z),'meteor','world');w.vk=null;w.later(.3,()=>{if(g.pl.alive&&g.pl.kvk==='meteor')g.pl.kvk=null})}));if(L.length>1)for(const f of w.struct.floors){const d=Math.hypot((f.x0+f.x1)/2-p.x,(f.z0+f.z1)/2-p.z);if(d<3.4*o.k)w.later(.25+d*.07,()=>w.struct.plan(f,rnd(.05,.3)))}
    w.shake=Math.max(w.shake,clamp(1.1-p.distanceTo(g.pl.p)*.022,0,.9));for(let i=0;i<34;i++)w.bits.one(V(p.x+rnd(-.8,.8),p.y+rnd(.1,.6),p.z+rnd(-.8,.8)),'concrete',V(rnd(-8,8),rnd(4,13),rnd(-8,8)),rnd(.05,.24));for(let i=0;i<2;i++)w.fx?.add(V(p.x,p.y+.3,p.z),V(),{ty:6,life:.38+i*.14,s0:.4,s1:7+i*4,c:[2.0,1.0,.45],a:.34,drag:0,sp:0});
    // rozżarzone resztki dymią jeszcze chwilę
    w.later(.4,()=>{const f=w.ray(V(p.x,p.y+1.2,p.z),V(0,-1,0),44);if(!f||f.point.y<-.5)return;const q=f.point,m=new THREE.Mesh(A.big.meteor,M.world);m.layers.set(2);m.scale.setScalar(.42*o.k);m.position.set(q.x,q.y+.06,q.z);m.rotation.set(rnd(6),rnd(6),rnd(6));w.scene.add(m);this.left.push({m,t:16});w.fx?.decal({point:q,normal:UP,data:null},8,3.4*o.k,1)})}
  update(dt,play){this.move(dt);const w=this.w,g=this.g;for(const q of[...this.left]){q.t-=dt;if(q.t>5&&Math.random()<dt*20){const p=q.m.position;w.fx?.fire(V(p.x+rnd(-.3,.3),p.y+.2,p.z+rnd(-.3,.3)))}if(q.t<1.2)q.m.position.y-=dt*.5;if(q.t<=0){w.scene.remove(q.m);this.left.splice(this.left.indexOf(q),1)}}
    if(!play){if(this.met.length&&g.state!=='pause')this.end();return}if(!this.off&&!g.arena?.done&&(this.t-=dt)<=0){this.t=rnd(26,46)*(this.w.map.space||1);this.call()}
    for(const o of[...this.met]){o.t-=dt;const l=Math.max(0,o.t)*SPD,p=_a.copy(o.p).addScaledVector(o.d,-l);o.m.position.copy(p);o.m.rotateOnAxis(o.x,dt*5);const k=1-o.t/FALL;o.r.forEach(r=>{r.material.opacity=clamp(k*4)*(.45+.4*Math.sin(w.time*(9+k*16)));r.scale.setScalar(4.6*o.k*(1.35-.35*clamp(k*1.4)))});
      for(let i=0;i<3;i++)if(Math.random()<dt*70){const q=p.clone().addScaledVector(o.d,-rnd(.2,2.4)).add(V(rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4)));w.fx?.add(q,o.d.clone().multiplyScalar(SPD*.35),{ty:1,life:rnd(.25,.6),s0:rnd(.7,1.4)*o.k,s1:.2,c:[8,2.9,.7],cool:1,drag:1.5});if(i<2)w.fx?.add(q,V(rnd(-.4,.4),rnd(-.4,.4),rnd(-.4,.4)),{life:rnd(1.4,2.8),s0:.5,s1:rnd(1.6,2.8),c:[.16,.14,.13],a:.5,drag:.6})}w.fx?.add(p,V(),{ty:4,life:.05,s0:2.6*o.k,c:[7,3,.9],drag:0,sp:0});
      if(o.t<=0){this.met.splice(this.met.indexOf(o),1);this.hit(o)}}}
  end(){for(const o of this.met){this.w.scene.remove(o.m);for(const r of o.r)this.w.scene.remove(r)}this.met=[];for(const q of this.left)this.w.scene.remove(q.m);this.left=[]}
}
const _q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_s=V(),_a=V();
