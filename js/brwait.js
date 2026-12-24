// Czas przed wylotem: pokład lotniskowca u brzegów wyspy, na którym zawodnicy czekają na samolot. Można pobiegać, pokopać piłkę i pokazać emotkę.
// Pokład istnieje tylko do startu; potem znika razem z kolizjami, a mecz rusza od zera.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {boxGeo} from './extras.js';
import {Soldier} from './soldier.js';
import {GRP,L} from './config.js';
import {EMO} from './emotes.js';
import {clamp,rnd,pick,angDiff,esc} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=V(-32,2.4,256),HX=14,HZ=31,$=i=>document.getElementById(i),GR=[.62,.66,.70],DK=[.34,.37,.41],YE=[1.6,1.2,.2],WH=[1.7,1.7,1.72];
// piłka: ciemne łaty tam, gdzie ściany patrzą na wierzchołki dwudziestościanu
function ballGeo(){const g=new THREE.IcosahedronGeometry(.26,4),p=g.attributes.position,n=p.count,c=new Float32Array(n*3),u=new Float32Array(n*2),f=(1+Math.sqrt(5))/2,l=Math.hypot(1,f),W=[];for(const a of[-1,1])for(const b of[-f,f])W.push(V(0,a/l,b/l),V(a/l,b/l,0),V(b/l,0,a/l));const q=V();for(let i=0;i<n;i+=3){q.set(0,0,0);for(let k=0;k<3;k++)q.x+=p.getX(i+k),q.y+=p.getY(i+k),q.z+=p.getZ(i+k);q.normalize();const d=W.some(v=>v.dot(q)>.93);for(let k=0;k<3;k++){c.fill(d?.05:1,(i+k)*3,(i+k)*3+3);u[(i+k)*2]=p.getX(i+k);u[(i+k)*2+1]=p.getY(i+k)}}g.computeVertexNormals();for(let i=0;i<n;i++){q.fromBufferAttribute(p,i).normalize();g.attributes.normal.setXYZ(i,q.x,q.y,q.z)}g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(L.plastic),1));return g}
export class Wait{
  constructor(R){this.R=R;this.w=R.w;this.g=R.g;this.T=this.t=R.nt?20:10;this.m=[];this.c=[];this.box=[];this.sol=[];this.gr=new THREE.Group();this.w.scene.add(this.gr);this.build();this.crowd();
    const pl=this.g.pl;pl.p.set(C.x+2,C.y+.05,C.z+12);pl.v.set(0,0,0);pl.yaw=-.35;pl.pitch=-.03;pl.gr=true;pl.sync?.();pl.setCam(0);R.plane.g.visible=false;const e=this.e=document.createElement('div');e.id='brw';e.innerHTML='<small>Wylot za</small><b></b><span></span><em></em>';$('br').append(e);document.body.classList.add('brwait');this.g.ui.banner('Zbiórka przed wylotem',this.g.in.touch?'Pobiegaj po pokładzie albo pokaż emotkę':`${this.g.in.keys.nm('KeyJ')}: emotki${R.nt?'':`. ${this.g.in.keys.nm('KeyF')}: lecimy od razu`}`)}
  mesh(g,x,y,z,ry=0,l=1,mt=M.world){const m=new THREE.Mesh(g,mt);m.position.set(x,y,z);m.rotation.y=ry;m.layers.set(l);m.updateMatrixWorld(true);this.gr.add(m);return m}
  // bryła z kolizją; pominięta kolizja = sama ozdoba
  put(x,y,z,w,h,d,lay,t,col=1){this.mesh(boxGeo(w,h,d,lay,t),C.x+x,C.y+y+h/2,C.z+z);if(col)this.col(C.x+x,C.y+y+h/2,C.z+z,w/2,h/2,d/2)}
  col(x,y,z,a,b,c,ry=0,g=GRP.world){const w=this.w,q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ry),k=w.rw.createCollider(w.R.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z).setRotation(q).setCollisionGroups(g).setFriction(.8));w.cols.set(k.handle,{t:'s',lay:'metal'});this.c.push(k);if(g===GRP.world&&y-b<C.y+1.5&&y+b>C.y+.4){const s=Math.abs(Math.sin(ry)),o=Math.abs(Math.cos(ry));this.box.push([x-a*o-c*s,z-a*s-c*o,x+a*o+c*s,z+a*s+c*o])}}
  prop(n,x,z,ry=0,y=0){const d=A.props.props[n];if(!d)return;this.mesh(d.geo,C.x+x,C.y+y,C.z+z,ry,2);const q=V(d.c[0],0,d.c[2]).applyAxisAngle(V(0,1,0),ry);this.col(C.x+x+q.x,C.y+y+d.c[1],C.z+z+q.z,d.h[0],d.h[1],d.h[2],ry)}
  build(){const P=(...a)=>this.put(...a);P(0,-.5,0,HX*2,.5,HZ*2,'steel',GR);P(0,-6,0,HX*2-3,5.5,HZ*2-6,'metal',DK,0);P(0,-1.1,0,HX*2+.5,.35,HZ*2+.5,'metal',[.5,.12,.08],0);
    // linie: oś, obrys i lądowisko
    for(let z=-HZ+3;z<HZ-4;z+=5)P(-3,0,z+1.2,.22,.012,2.6,'concrete',WH,0);for(const s of[-1,1])P(s*(HX-.7),0,0,.2,.012,HZ*2-1.4,'concrete',YE,0);for(const s of[-1,1])P(0,0,s*(HZ-.7),HX*2-1.4,.012,.2,'concrete',YE,0);for(let i=0;i<24;i++){const a=i/24*6.283,m=this.mesh(boxGeo(1.05,.012,.2,'concrete',WH),C.x-3+Math.cos(a)*4,C.y+.006,C.z+17+Math.sin(a)*4);m.rotation.y=-a+Math.PI/2}for(const x of[-1.2,1.2])P(-3+x,0,17,.4,.014,3.4,'concrete',WH,0);P(-3,0,17,2.2,.014,.4,'concrete',WH,0);
    // barierki, a za nimi niewidzialna granica
    for(const s of[-1,1]){for(const y of[.55,1.05])P(s*(HX-.1),y,0,.06,.06,HZ*2,'steel',YE,0);for(let z=-HZ;z<=HZ;z+=4)P(s*(HX-.1),0,z,.08,1.1,.08,'steel',YE,0);for(const y of[.55,1.05])P(0,y,s*(HZ-.1),HX*2,.06,.06,'steel',YE,0);for(let x=-HX;x<=HX;x+=4)P(x,0,s*(HZ-.1),.08,1.1,.08,'steel',YE,0);this.col(C.x+s*(HX+.15),C.y+9,C.z,.25,10,HZ+1,0,GRP.limit);this.col(C.x,C.y+9,C.z+s*(HZ+.15),HX+1,10,.25,0,GRP.limit)}
    // nadbudówka z oknami i masztem
    P(9.6,0,-4,6,3.2,13,'steel',[.50,.55,.60]);P(10,3.2,-4,5,2.6,10,'steel',[.66,.71,.76]);P(10.2,5.8,-4,4,2.2,6,'steel',[.50,.55,.60]);for(const[x,y,z,a,c]of[[9.6,3.2,-4,6.3,13.3],[10,5.8,-4,5.3,10.3],[10.2,8,-4,4.3,6.3]])P(x,y,z,a,.14,c,'steel',DK,0);P(10.2,8,-4,.5,6,.5,'steel',DK);P(10.2,13.5,-4,.3,.3,5,'steel',DK,0);P(10.2,12.1,-4,.3,.3,3,'steel',DK,0);P(9.2,8.6,-4,.25,.5,2.6,'steel',GR,0);const gl=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c)});for(const[x,y,z,a,b,c]of[[7.48,4.3,-4,.05,.7,8.6],[8.18,6.7,-4,.05,.9,5.2]])this.mesh(new THREE.BoxGeometry(a,b,c),C.x+x,C.y+y,C.z+z,0,0,gl([.5,.95,1.1]));this.beac=this.mesh(new THREE.SphereGeometry(.16,10,8),C.x+10.2,C.y+14.2,C.z-4,0,0,gl([9,.5,.3]));
    // samolot, do którego zaraz wsiądziemy
    this.mesh(A.air.cargo.geo.body,C.x-2,C.y+2.72,C.z-17,-Math.PI/2+.06,2);for(const s of[-1,1])this.mesh(A.air.cargo.geo.prop,C.x-2+4.2*s,C.y+3.7,C.z-14.6,-Math.PI/2+.06,2);this.col(C.x-2,C.y+2.2,C.z-17,1.7,2.2,9.4,.06);this.col(C.x-2,C.y+4.4,C.z-15,11.4,.25,1.6,.06);
    for(const[n,x,z,r,y]of[['container',-10,4,Math.PI/2],['cont_b',-10,11,Math.PI/2+.04],['cont_y',-10,7.4,Math.PI/2,2.62],['crate',5.2,8.4,.2],['crate',6.3,8.9,.7],['crate',5.7,8.6,.4,1.0],['pallet',3.2,9.6,.1],['sandbags',-1.5,1.8,.05],['sandbags',2.6,-1.4,Math.PI/2],['barrel_red',7.4,24.6,0],['barrel_red',8.2,25,0],['barrel',8.9,24.4,0],['tyres',-11.4,24,0],['jersey',4.6,24.8,.1],['crate_s',-6.2,1.6,.5],['cabinet',7.9,4.6,0]])this.prop(n,x,z,r,y||0);
    // piłka
    const w=this.w,R_=w.R,b=this.ball=w.rw.createRigidBody(R_.RigidBodyDesc.dynamic().setTranslation(C.x+3,C.y+1.4,C.z+15).setLinearDamping(.35).setAngularDamping(.5).setCcdEnabled(true)),k=w.rw.createCollider(R_.ColliderDesc.ball(.26).setRestitution(.72).setFriction(.6).setDensity(.35).setCollisionGroups(GRP.prop),b);w.cols.set(k.handle,{t:'s',lay:'plastic'});this.c.push(k);this.bm=this.mesh(ballGeo(),0,0,0,0,2)}
  free(x,z,r=.5){if(Math.abs(x-C.x)>HX-1||Math.abs(z-C.z)>HZ-1)return false;return!this.box.some(b=>x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r)}
  line(a,x,z){const n=Math.ceil(Math.hypot(x-a.x,z-a.z)/.6);for(let i=1;i<=n;i++)if(!this.free(a.x+(x-a.x)*i/n,a.z+(z-a.z)*i/n,.42))return false;return true}
  spot(){for(let i=0;i<60;i++){const x=C.x+rnd(-HX+1.5,HX-1.5),z=C.z+rnd(-HZ+2,HZ-2);if(this.free(x,z))return V(x,C.y,z)}return V(C.x,C.y,C.z+10)}
  // zawodnicy z listy meczu: najpierw drużyna gracza; ludzie z sieci przychodzą sami jako swoje postacie
  crowd(){const R=this.R,L=[...R.tm.me.filter(b=>!b.me&&!b.hu),...R.bots.filter(b=>b.team&&!b.hu).sort(()=>Math.random()-.5)].slice(0,this.w.q.parts>400?13:8);for(const b of L){const s=new Soldier(this.w.scene,'pistol',b.team?1:0);R.dress(s,b);s.gun.visible=false;const p=this.spot();this.sol.push({b,s,p,to:null,yaw:rnd(6.283),v:0,sp:0,t:rnd(.2,3),emo:null})}}
  // ktoś pokazał emotkę: kilku z najbliższych odpowiada
  saw(k){const p=this.g.pl.p;for(const q of this.sol)if(q.p.distanceTo(p)<9&&Math.random()<.65){q.to=null;q.look=1;q.rq=[k==='taniec'||k==='pompki'?k:pick(['macha','salut']),rnd(.4,1.4)]}}
  pre(i){if(!this.R.nt&&i.hit('bash')&&this.T-this.t>.8){this.t=Math.min(this.t,.01)}i.now.delete('bash')}
  sync(t){if(t<=0)this.t=0;else if(Math.abs(t-this.t)>.6)this.t=t}
  update(dt){const g=this.g,R=this.R,pl=g.pl,w=this.w;this.t-=dt;const n=Math.ceil(Math.max(0,this.t));if(n!==this.n){this.n=n;this.e.querySelector('b').textContent=n;if(n<=5&&n>0){g.audio.uiTick?.(n<=3?1200:900);this.e.classList.add('hot')}const f=1-clamp(this.t/this.T),N=Math.min(R.np,Math.round(this.sol.length+1+(R.np-this.sol.length-1)*Math.min(1,f*1.25)));this.e.querySelector('span').textContent=`Zawodnicy: ${N} z ${R.np}`;if(R.nt?.host)R.nt.send('Bw',+Math.max(0,this.t).toFixed(1))}
    for(const q of this.sol){const s=q.s;q.t-=dt;if(q.rq&&(q.rq[1]-=dt)<=0){const D=EMO.find(e=>e.k===q.rq[0]);q.emo={k:D.k,t:0,T:D.T||rnd(4,6)};q.rq=null}
      if(q.emo){q.emo.t+=dt;q.v=0;if(q.emo.t>=q.emo.T){q.emo=null;q.t=rnd(.5,2)}}else if(q.to){const dx=q.to.x-q.p.x,dz=q.to.z-q.p.z,l=Math.hypot(dx,dz);if(l<.25){q.to=null;q.t=rnd(1,4)}else{q.v+=(q.sp-q.v)*Math.min(1,5*dt);const k=Math.min(l,q.v*dt);q.p.x+=dx/l*k;q.p.z+=dz/l*k;q.yaw+=angDiff(q.yaw,Math.atan2(-dz,dx))*Math.min(1,8*dt)}}
      else{q.v*=Math.max(0,1-8*dt);if(q.look){const dx=pl.p.x-q.p.x,dz=pl.p.z-q.p.z;q.yaw+=angDiff(q.yaw,Math.atan2(-dz,dx))*Math.min(1,6*dt)}if(q.t<=0){q.look=0;const r=Math.random();if(r<.30){const D=pick(EMO);q.emo={k:D.k,t:0,T:D.T||rnd(4,8)}}else{for(let i=0;i<8;i++){const p=this.spot();if(this.line(q.p,p.x,p.z)){q.to=p;q.sp=Math.random()<.4?4.6:1.7;break}}if(!q.to)q.t=.5}}}
      // nikt nie wchodzi w gracza
      const dx=q.p.x-pl.p.x,dz=q.p.z-pl.p.z,d=Math.hypot(dx,dz);if(d<.7&&d>.01){const x=q.p.x+dx/d*(.7-d),z=q.p.z+dz/d*(.7-d);if(this.free(x,z,.3)){q.p.x=x;q.p.z=z}}
      s.root.position.copy(q.p);s.root.rotation.set(0,q.yaw,0);s.update(dt,q.emo?{emo:q.emo}:{speed:q.v,dir:0,aim:0});s.gun.visible=false;s.lod(q.p.distanceTo(pl.p),w.q.lod)}
    const t=this.ball.translation(),r=this.ball.rotation();this.bm.position.copy(t);this.bm.quaternion.copy(r);if(t.y<C.y-1.5){this.ball.setTranslation({x:C.x+3,y:C.y+2,z:C.z+15},true);this.ball.setLinvel({x:0,y:0,z:0},true)}{const dx=t.x-pl.p.x,dz=t.z-pl.p.z,d=Math.hypot(dx,dz);if(d<.72&&Math.abs(t.y-pl.p.y)<1.2&&(this.kc=(this.kc||0)-dt)<=0){this.kc=.25;const s=2.2+Math.hypot(pl.v.x,pl.v.z)*1.15;this.ball.setLinvel({x:dx/(d||1)*s,y:1.2+s*.22,z:dz/(d||1)*s},true);g.audio.step?.(pl.p,'carpet',1)}}
    this.beac.visible=Math.sin(w.time*4)>-.2;w.rend.shMove=true;if(pl.p.y<C.y-3){pl.p.set(C.x,C.y+.1,C.z+12);pl.v.set(0,0,0);pl.sync?.()}
    if(this.t<=0&&!(R.nt?.guest&&this.t>-1.5))this.go()}
  go(){if(this.gone)return;if(this.R.nt?.host)this.R.nt.send('Bw',0);this.end();this.R.depart()}
  end(){if(this.gone)return;this.gone=1;const w=this.w;for(const q of this.sol)q.s.remove(w);this.sol=[];w.scene.remove(this.gr);this.gr.traverse(m=>{if(m.isMesh&&m.material!==M.world)m.material.dispose()});for(const c of this.c){w.cols.delete(c.handle);w.rw.removeCollider(c,false)}w.rw.removeRigidBody(this.ball);this.e.remove();document.body.classList.remove('brwait');w.rend.shDirty=true;this.R.plane.g.visible=true}
}
