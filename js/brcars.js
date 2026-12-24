// Battle Royale: zwykłe samochody. Paliwo, tankowanie na stacjach i z kanistra, przebite opony, szyby, otwierane drzwi, wraki,
// sieć dróg, boty za kierownicą i uproszczona jazda daleko od gracza.
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {M} from './render.js';
import {vehMat} from './render.js';
import {GRP} from './config.js';
import {VEH} from './vehicle.js';
import {ROADS,WY} from './mapbr.js';
import {IT} from './brloot.js';
import {clamp,damp,lerp,smooth,rnd,pick,rng,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI,UP=V(0,1,0),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// vmax m/s, off = ile prędkości zostaje poza drogą, fc = apetyt na paliwo, box = kadłub i kabina do zderzeń, y = wysokość okien
const seats=(n,t)=>[{t:'Kierowca',w:'',g:[]},...Array.from({length:n-1},(_,i)=>({t:t?.[i]||'Pasażer',w:'',g:[]}))];
const T=(t,hp,m,vmax,acc,off,fc,wb,y,top,cam,n,x={})=>({t,w:'',hp,arm:.75,bk:1.6,m,vmax,acc,grip:7,ram:70+m*22,rr:.42,loss:1.1,gun:'none',slew:9,pit:[-.3,.3],cam,top:[y>1.3?.9:.7,-1.5,top+.35],n:4,flip:1,wb,off,fc,crew:{k:1,y,top,pass:1,hd:[.4,.24,.15]},seats:seats(n),...x});
export const CARS={
  hatch:T('Hatchback „Bąk”',330,1.15,23,10,.62,1.0,2.38,.95,1.44,[6.0,2.45],4),sedan:T('Sedan „Szpak”',360,1.35,25.5,10.5,.58,1.15,2.68,.93,1.40,[6.4,2.45],4),suv:T('SUV „Ryś”',450,1.8,23.5,10,.80,1.45,2.76,1.15,1.72,[6.8,2.8],4),van:T('Dostawczy „Muł”',480,2.0,19.5,8,.60,1.4,3.36,1.18,2.05,[7.6,3.2],2),
  pickup:T('Pickup „Wół”',450,1.8,22,10,.78,1.5,3.17,1.17,1.76,[7.2,2.9],2),teren:T('Terenowy „Kozioł”',480,1.9,20.5,11,.95,1.6,2.56,1.25,1.92,[6.8,3.0],4),jeep:T('Jeep wojskowy „Dzik”',500,1.7,21.5,11.5,.92,1.5,2.34,1.12,1.80,[6.4,2.8],4),
  moto:T('Motocykl „Osa”',170,.42,30,14,.70,.55,1.54,.75,1.75,[5.0,2.1],1,{moto:1,ram:36,tk:.10,leg:[.16,-.50,.20],grip:8,arm:1}),eks:T('Prototyp „Widmo”',950,1.7,33,19,1,0,2.34,1.12,1.80,[6.6,2.9],2,{hop:1,arm:.5,ram:220,loss:.5,grip:9}),truck:T('Ciężarówka „Tur-6”',900,6,15.5,6,.62,2.4,4.48,1.66,2.56,[10.5,4.6],2,{n:6,arm:.45,ram:260,loss:.5,grip:8})};
const BOX={hatch:[[.0,.58,0,1.84,.34,.83],[-.35,1.18,0,1.20,.28,.72]],sedan:[[0,.57,0,2.16,.34,.86],[-.32,1.14,0,1.06,.27,.75]],suv:[[0,.74,0,2.22,.38,.93],[-.62,1.42,0,1.55,.33,.82]],van:[[-.05,.76,0,2.50,.42,.96],[-.55,1.62,0,1.98,.48,.88]],pickup:[[-.1,.78,0,2.50,.36,.94],[.12,1.45,0,.86,.32,.82]],teren:[[0,.84,0,2.04,.38,.90],[-.58,1.58,0,1.44,.38,.84]],jeep:[[0,.80,0,1.84,.32,.88],[-.45,1.40,0,.95,.26,.70]],moto:[[-.10,.62,0,.95,.30,.18],[-.15,1.0,0,.45,.15,.16]],truck:[[.0,.95,0,3.18,.36,1.10],[2.28,1.92,0,.85,.62,1.02],[-.98,2.0,0,2.18,.90,1.10]]};
// kolory lakieru
const PAL=[[1.05,.16,.12],[.14,.32,.82],[1.0,1.0,1.02],[.10,.105,.12],[.92,.66,.12],[.18,.44,.24],[.55,.57,.60],[.62,.30,.10],[.30,.52,.62],[.44,.14,.18]],OLV=[.36,.40,.24],SAND=[.72,.60,.38];
// niskie dachy: skala postaci, o ile niżej siedzi i o ile tylna kanapa jest bliżej
const LOW={sedan:[.90,-.12,.16],hatch:[.92,-.10,.04],suv:[.96,0,.06],pickup:[.96,0,0]};
let CP=null;export const carsLoad=()=>CP||=fetch('assets/br/cars.json').then(r=>{if(!r.ok)throw new Error('cars '+r.status);return r.json()}).then(d=>{for(const k in d){const q=d[k],L=LOW[k]||[1,0,0],up=LOW[k]?0:.04;q.seat[1]+=L[1];const s={geo:{},at:{...q.at},seat:q.seat,r:q.r,wh:q.wh,box:BOX[k],muz:[0,0,0],pal:{}};for(const n in q.nodes)s.geo[n]=geo(q.nodes[n]);const b=BOX[k][0];s.ext=[b[0]+b[3],b[3]-b[0]];if(k==='moto')s.sus=[[.80,.20],[.80,-.20],[-.74,.20],[-.74,-.20]];const c=CARS[k];c.crew.sc=L[0];c.crew.hd=[q.hd[0]/L[0],(q.hd[1]-L[1])/L[0],q.hd[2]/L[0]];const S=c.seats,y=q.sy;if(S[1])S[1].at=k==='truck'?[-1.6,1.32,.62]:[q.seat[0],q.seat[1],y];if(S[2])S[2].at=[q.seat[0]-.92+L[2],q.seat[1]+up,-y];if(S[3])S[3].at=[q.seat[0]-.92+L[2],q.seat[1]+up,y];A.veh[k]=s;VEH[k]=c}A.veh.eks=A.veh.jeep;VEH.eks=CARS.eks;CARS.eks.crew.hd=CARS.jeep.crew.hd;CARS.eks.seats[1].at=CARS.jeep.seats[1].at}).catch(e=>{CP=null;throw e});
// lakier zapisany jest jako znacznik (r = b, g = 0); wariant koloru ma własną tablicę barw, a resztę siatki współdzieli
const tinted=(s,n,c)=>{const key=n+c.join();if(s.pal[key])return s.pal[key];const g=s.geo[n],o=new THREE.BufferGeometry(),a=g.attributes.color,src=a.array,st=a.itemSize||4,d=new Uint8Array(src);for(let i=0;i<d.length;i+=st)if(d[i+1]===0&&d[i]>8&&Math.abs(d[i]-d[i+2])<3){const k=d[i];d[i]=Math.min(255,k*c[0]);d[i+1]=Math.min(255,k*c[1]);d[i+2]=Math.min(255,k*c[2])}for(const q in g.attributes)o.setAttribute(q,q==='color'?new THREE.BufferAttribute(d,st,a.normalized):g.attributes[q]);o.setIndex(g.index);o.boundingBox=g.boundingBox;o.boundingSphere=g.boundingSphere;return s.pal[key]=o};
// --- sieć dróg: punkty co kilka metrów, z osobnym pasem dla każdego kierunku ---
export class RoadNet{
  constructor(w,vh){this.w=w;const P=this.P=[],B=w.map.b,clr=(x,z)=>{const i=clamp(x-B.x0|0,0,vh.X-1),k=clamp(z-B.z0|0,0,vh.Z-1);return vh.clr[i+k*vh.X]};
    ROADS.forEach(([wd,kind,pts],ri)=>{let prev=-1;const L=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/6));for(let k=i?1:0;k<=n;k++)L.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,(b[0]-a[0])/l,(b[1]-a[1])/l])}
      for(const[x,z,dx,dz]of L){const nx=-dz,nz=dx,h=wd/2-1.1,lane=s=>{let b=null,bs=-1e9;for(let o=-h;o<=h+.01;o+=.5){const X=x+nx*o,Z=z+nz*o,c=clr(X,Z);if(c<1.5)continue;const q=Math.min(c,3)*1.2-Math.abs(o-s*Math.min(h,wd*.24))*1.0;if(q>bs){bs=q;b=[X,Z]}}return b},r=lane(1),l=lane(-1);if(!r&&!l){prev=-1;continue}const id=P.length;P.push({x,z,dx,dz,r:r||l,l:l||r,wd,ri,e:[],tun:ri===2&&z>118&&z<178});if(prev>=0){const d=Math.hypot(P[prev].x-x,P[prev].z-z);P[prev].e.push([id,d]);P[id].e.push([prev,d])}prev=id}});
    // skrzyżowania
    for(let i=0;i<P.length;i++)for(let k=i+1;k<P.length;k++){const a=P[i],b=P[k];if(a.ri===b.ri)continue;const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<Math.max(a.wd,b.wd)/2+3.2){a.e.push([k,d+1]);b.e.push([i,d+1])}}
    // tylko największa spójna część
    const lab=new Int16Array(P.length);let L=0,best=0,bn=0;for(let i=0;i<P.length;i++){if(lab[i])continue;L++;const Q=[i];lab[i]=L;for(let q=0;q<Q.length;q++)for(const[m]of P[Q[q]].e)if(!lab[m]){lab[m]=L;Q.push(m)}if(Q.length>bn){bn=Q.length;best=L}}this.ok=i=>lab[i]===best;this.n=bn}
  near(p){let b=-1,bd=1e9;for(let i=0;i<this.P.length;i++){if(!this.ok(i))continue;const d=Math.hypot(this.P[i].x-p.x,this.P[i].z-p.z);if(d<bd){bd=d;b=i}}this.nd=bd;return b}
  // najkrótsza droga; zwraca listę punktów już na właściwym pasie
  path(a,b,o={}){const P=this.P,s=typeof a==='number'?a:this.near(a),e=typeof b==='number'?b:this.near(b);if(s<0||e<0||s===e)return null;const G=new Float32Array(P.length).fill(1e9),F=new Int32Array(P.length).fill(-1),D=new Uint8Array(P.length);G[s]=0;for(;;){let q=-1,g=1e9;for(let i=0;i<P.length;i++)if(!D[i]&&G[i]<g){g=G[i];q=i}if(q<0||q===e)break;D[q]=1;for(const[m,d]of P[q].e){if(P[m].cut)continue;const c=g+d*(o.no?.tun&&P[m].tun?8:1);if(c<G[m]){G[m]=c;F[m]=q}}}if(F[e]<0)return null;const I=[];for(let q=e;q>=0;q=F[q])I.push(q);I.reverse();return this.lanes(I)}
  lanes(I){const P=this.P,o=[];I.forEach((q,i)=>{const a=P[q],n=P[I[Math.min(i+1,I.length-1)]],p=P[I[Math.max(0,i-1)]],dx=n.x-p.x,dz=n.z-p.z,f=dx*a.dx+dz*a.dz;const c=f>=0?a.r:a.l,v=V(c[0],0,c[1]);v.q=q;if(!o.length||D2(o.at(-1),v)>1.5)o.push(v)});return o}
}
export class Cars{
  constructor(R){this.R=R;const g=this.g=R.g,w=this.w=g.w,vh=this.vh=g.veh;this.t=0;for(const k in CARS)CARS[k].civ=this;this.net=new RoadNet(w,vh);this.list=[];this.nid=0;this.gm=M.glass;this.spawn(R.seed^0x3c4);
    this.hose=new THREE.Mesh(new THREE.BufferGeometry(),M.world);this.hose.visible=false;this.hose.frustumCulled=false;this.hose.layers.set(0);w.scene.add(this.hose)}
  // --- rozstawienie: przy domach i ulicach, zawsze na wolnym miejscu ---
  spawn(seed){const w=this.w,R=rng(seed),vh=this.vh,B=w.map.b,P=this.net.P,at=[];const clr=(x,z)=>vh.clr[clamp(x-B.x0|0,0,vh.X-1)+clamp(z-B.z0|0,0,vh.Z-1)*vh.X],free=(x,z,r,yaw,L)=>{if(at.some(q=>Math.hypot(q[0]-x,q[1]-z)<r))return false;const c=Math.cos(yaw),s=-Math.sin(yaw);for(let i=-2;i<=2;i++)if(clr(x+c*L*i/2,z+s*L*i/2)<1.35)return false;return Math.abs(w.land.at(x,z))<1.2&&w.land.at(x,z)>-.3};
    const put=(k,x,z,yaw,c)=>{at.push([x,z]);return this.make(k,x,z,yaw,{c,fuel:Math.round(14+R()*62)})};
    const near=(px,pz,r0,r1,L,tr=60)=>{for(let i=0;i<tr;i++){const a=R()*6.283,d=r0+R()*(r1-r0),x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;let bd=1e9,q=null;for(const p of P){const e=Math.hypot(p.x-x,p.z-z);if(e<bd){bd=e;q=p}}if(!q||bd<q.wd/2-.6||bd>q.wd/2+9)continue;const yaw=Math.atan2(-q.dz,q.dx)+(R()<.5?PI:0)+(R()<.25?PI/2:0);if(free(x,z,9,yaw,L))return[x,z,yaw]}return null};
    const col=()=>PAL[R()*PAL.length|0],pickK=o=>{let s=0;for(const k in o)s+=o[k];let x=R()*s;for(const k in o){x-=o[k];if(x<=0)return k}return'hatch'};
    const MIX={miasto:[{hatch:4,sedan:5,suv:2,moto:2,van:1},7],baza:[{jeep:5,truck:2,teren:1},4],lotnisko:[{van:2,sedan:2,jeep:1,truck:1},4],port:[{truck:3,van:3,pickup:2},4],fabryka:[{van:3,truck:2,pickup:2},3],farma:[{pickup:4,teren:2,moto:1},3],zalesie:[{hatch:3,suv:2,sedan:2,moto:1},3],elektrownia:[{van:2,suv:1,truck:1},2],rafineria:[{pickup:3,truck:2,teren:1},3],piaski:[{teren:3,moto:2,pickup:1},2],las:[{teren:3,moto:2},2],gora:[{suv:1,teren:1,hatch:1},1],jezioro:[{suv:2,moto:1},1],wzgorza:[{teren:2,moto:1},1]};
    for(const p of w.places){const[mx,n]=MIX[p.k]||[{hatch:1},1],cx=(p.r[0]+p.r[2])/2,cz=(p.r[1]+p.r[3])/2,r=Math.hypot(p.r[2]-p.r[0],p.r[3]-p.r[1])/2;for(let i=0;i<n;i++){const k=pickK(mx),q=near(cx,cz,4,r,CARS[k].wb);if(q)put(k,...q,k==='jeep'?OLV:k==='truck'?(R()<.6?OLV:SAND):col())}}
    for(const s of w.stationsBR){const k=pickK({hatch:2,sedan:2,suv:1,pickup:1}),q=near(s.x,s.z,6,17,CARS[k].wb);if(q){const v=put(k,...q,col());v.fuel=Math.round(2+R()*8)}}}
  make(k,x,z,yaw,o={}){const v=this.vh.make({k,x,y:(o.y??Math.max(this.w.land.at(x,z),this.w.nav.id(x,z,0)>=0?this.w.nav.h[this.w.nav.id(x,z,0)]:0))+.05,z,yaw,lock:1,c:o.c||pick(PAL)});v.ni=o.ni??this.nid++;v.fuel=o.fuel??60;v.flat=[0,0,0,0];v.fh=[60,60,60,60];v.gl_=1;this.list.push(v);this.vh.block(v,true);if(o.tag===1)this.cargo(v);const nt=this.R.nt;if(nt?.on&&nt.host)nt.made(v,k,x,z,yaw,o);return v}
  cargo(v){v.cg=new THREE.Mesh(v.s.geo.cargo,v.mat);v.cg.layers.set(1);v.nr.add(v.cg);v.relayer()}
  // samochód, który gospodarz dostawił w trakcie meczu
  take_(ni,k,x,z,yaw,o){if(!CARS[k])return;const v=this.make(k,x,z,yaw,{...o,ni});this.nid=Math.max(this.nid,ni+1);if(o.tag===2)this.R.ev.ekv=v;return v}
  // --- siatki: z bliska pełny model z drzwiami i szybami, z daleka jedna uproszczona bryła ---
  mesh(v,w){const s=v.s,g=s.geo,c=v.pad.c||PAL[0],root=v.root=new THREE.Group(),mt=v.mat=vehMat(),mi=v.mat2=vehMat(mt.un),nr=v.nr=new THREE.Group(),add=(q,par,m=mt)=>{const x=new THREE.Mesh(q,m);x.layers.set(1);par.add(x);return x};root.add(nr);add(tinted(s,'body',c),nr);v.gls=[];const gl=(q,par)=>{const x=add(q,par,M.glass);x.renderOrder=6;x.gls=1;v.gls.push(x)};if(g.glass)gl(g.glass,nr);
    v.dr=[];if(g.door)for(const sg of[1,-1]){const p=new THREE.Group();p.position.set(s.at.door[0],0,s.at.door[2]*sg);p.scale.z=sg;add(tinted(s,'door',c),p);if(g.dglass)gl(g.dglass,p);nr.add(p);v.dr.push(p)}
    if(g.steer){v.sw=add(g.steer,nr);v.sw.position.set(...s.at.steer)}if(g.fork){v.fk=add(tinted(s,'fork',c),nr);v.fk.position.set(...s.at.fork)}if(g.tarp){v.tp=add(g.tarp,nr)}if(v.k==='eks'){const E=new THREE.MeshBasicMaterial({color:new THREE.Color(.6,4.6,8)}),st=(sx,sy,sz,x,y,z)=>{const m=add(new THREE.BoxGeometry(sx,sy,sz),nr,E);m.position.set(x,y,z);m.gls=1};for(const s of[-1,1]){st(2.9,.045,.03,0,.60,s*.905);st(.04,.05,.5,1.90,.86,s*.55);st(.5,.05,.05,.62,1.14,s*.80)}st(.05,.06,1.4,-1.86,.92,0)}
    v.fm=add(tinted(s,'far',c),root);v.fm.visible=false;v.im=new THREE.InstancedMesh(g.wheel,mi,s.wh.length);v.ly=1;v.on=true;v.relayer=()=>{const l=v.on?v.ly:v.ly+2;root.traverse(m=>{if(m.isMesh)m.layers.set(m.gls?0:l)})};v.relayer();v.im.frustumCulled=false;nr.add(v.im);w.scene.add(root)}
  // --- wygląd zależny od stanu ---
  pose(v,dt){if(v.inT>0)v.inT=Math.max(0,v.inT-dt);if(v.dt>0)v.dt-=dt;const o=v.dt>0?Math.sin(Math.min(1,v.dt/.9)*PI):0;for(let i=0;i<v.dr.length;i++){const k=(v.ds||0)===i?o:0;v.dr[i].rotation.y=(k*1.15)}if(v.sw)v.sw.rotation.set(0,0,0),v.sw.rotateOnAxis(SWX,-(v.steer||0)*3.2);if(v.fk)v.fk.rotation.y=(v.steer||0)*.9;
    if(v.d.moto){const om=v.vf*Math.tan(v.st*.3)/v.d.wb,l=v.drv?-clamp(v.vf*om*.055,-.62,.62):-.16;v.ln=damp(v.ln??l,l,6,dt);v.root.quaternion.multiply(_q.setFromAxisAngle(XA,v.ln));if(!v.drv)v.root.position.y-=.02}}
  // --- trafienia: opony i szyby ---
  hit(v,o){const l=_a.copy(o.point).sub(v.cp).applyQuaternion(_q.copy(v.cq).invert());for(let i=0;i<v.s.wh.length&&i<4;i++){const q=v.s.wh[i];if(!v.flat[i]&&Math.hypot(l.x-q[0],l.y-q[1])<v.s.r+.06&&Math.abs(l.z-q[2])<.42&&(v.fh[i]-=30)<=0){v.flat[i]=1;this.w.audio?.uiTick;this.w.fx?.puff(o.point,UP,[.5,.5,.5],1.4);this.w.audio?.hiss?.(o.point);if(v.crew.includes('player'))this.g.ui.toast('Przebita opona');this.R.nt?.car(v)}}
    if(v.gl_&&l.y>v.d.crew.y&&(v.hp<v.d.hp*.72||(v.gh=(v.gh||0)+1)>2))this.smash(v)}
  smash(v){if(!v.gl_)return;v.gl_=0;for(const m of v.gls)m.visible=false;const p=V(v.p.x,v.p.y+v.d.crew.y+.2,v.p.z);this.w.audio?.glass?.(p);for(let i=0;i<14;i++)this.w.fx?.add(V(p.x+rnd(-.8,.8),p.y+rnd(-.1,.4),p.z+rnd(-.8,.8)),V(rnd(-2,2),rnd(0,2),rnd(-2,2)),{ty:2,life:rnd(.4,.8),s0:rnd(.015,.04),c:[1.6,1.9,2],grav:9,drag:.4})}
  crash(v,k){if(v.gl_&&k>11)this.smash(v);const pl=this.g.pl;if(v.crew.includes('player')&&k>(v.d.moto?8.5:13)){pl.killer=null;pl.hurt((k-(v.d.moto?7:12))*(v.d.moto?4.5:3),null,'fall');if(v.d.moto&&pl.alive&&pl.veh===v){const u=v.lv0?v.lv0.clone().multiplyScalar(.7):V();this.vh.exit();pl.v.copy(u);pl.v.y=3.4;pl.gr=false}}}
  // --- wrak zostaje na mapie jako osłona ---
  wreck(v,dt){if(!v.wr){v.wr=1;v.fuel=0;for(const m of v.gls)m.visible=false;if(v.tp)v.tp.visible=false;for(let i=0;i<4;i++)v.flat[i]=1;this.vh.layer(v,2)}const w=this.w,near=v.p.distanceToSquared(this.g.rend.cam.position)<8100;if(near&&v.dead<26&&Math.random()<dt*(v.dead<9?22:7)){const p=this.vh.loc(v,rnd(-.8,.8),1.0,rnd(-.5,.5));w.fx.add(p,V(rnd(-.2,.2),rnd(1.2,2.2),rnd(-.2,.2)),{life:rnd(1.4,2.6),s0:.25,s1:1.5,c:[.05,.05,.05],a:.5,drag:.4});if(v.dead<14)w.fx.fire(p)}if(v.dead>4&&!v.nav&&v.idle){this.vh.block(v,true);this.vh.layer(v,1)}}
  // --- tankowanie ---
  pump(v){if(!v||v.dead||this.R.ev?.black)return null;for(const s of this.w.stationsBR)for(const d of s.D)if(d.alive&&Math.hypot(d.x-v.p.x,d.z-v.p.z)<v.front+2.6)return d;return null}
  // auto, przy którym stoi gracz i które można teraz zatankować
  can(){const pl=this.g.pl,R=this.R;if(!pl.alive||pl.veh||R.use||R.phase!=='ground')return null;let b=null,bd=2.1;for(const v of this.list){if(v.dead||v.gone||v.vir||v.fuel>97||v.team!==2&&v.team!==pl.team||v.p.distanceToSquared(pl.p)>40)continue;const d=this.vh.gap(v,pl.p);if(d<bd){bd=d;b=v}}if(!b)return null;const p=this.pump(b);return p?{v:b,p}:R.bag.has('kanister')?{v:b,p:null}:null}
  fill(){const c=this.can(),R=this.R;if(!c)return false;const g=this.g,H=g.wp.hands;R.ui.toggle(false);if(c.p){R.use={k:'pump',n:'Tankowanie',v:0,t:0,T:Math.max(.6,(100-c.v.fuel)/8.5),car:c.v,pmp:c.p,at:g.pl.p.clone()};g.audio.mech('in')}else R.use={k:'kanister',n:'Dolewanie paliwa',v:0,t:0,T:3.6,car:c.v,at:g.pl.p.clone()};R.back=R.sel;H.set(true);if(!c.p){H.use=R.use;H.mode='use'}else H.reach=1;return true}
  // co klatkę w trakcie nalewania; zwraca fałsz, gdy trzeba przerwać
  pour(u,dt){const v=u.car,pl=this.g.pl;if(v.dead||v.crew.some(Boolean)||this.vh.gap(v,pl.p)>2.8||D2(pl.p,u.at)>2.2||u.pmp&&!u.pmp.alive)return false;if(u.pmp){v.fuel=Math.min(100,v.fuel+8.5*dt);this.hz=(this.hz||0)-dt;if(this.hz<=0){this.hz=1.1;this.R.heard(pl.p,46);this.w.audio?.pump?.(v.p)}this.pipe(u)}return true}
  // wąż od dystrybutora do wlewu
  pipe(u){const v=u.car,a=V(u.pmp.x,(u.pmp.y||0)+1.05,u.pmp.z),sd=Math.sign(_a.copy(a).sub(v.p).applyQuaternion(_q.copy(v.root.quaternion).invert()).z)||1,b=this.vh.loc(v,-v.back*.62,.82,sd*(v.hw+.02),V()),m=a.clone().lerp(b,.5);m.y=.12;if(u.hs)return;u.hs=1;const c=new THREE.CatmullRomCurve3([a,V(lerp(a.x,b.x,.18),.55,lerp(a.z,b.z,.18)),m,V(lerp(a.x,b.x,.86),.5,lerp(a.z,b.z,.86)),b]),G=new THREE.TubeGeometry(c,28,.026,6),n=G.attributes.position.count;G.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(18),1));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.05),3));this.hose.geometry.dispose();this.hose.geometry=G;this.hose.visible=true}
  poured(u,ok){this.hose.visible=false;if(ok&&u.k==='kanister'&&this.R.bag.take('kanister')){u.car.fuel=Math.min(100,u.car.fuel+40);this.g.ui.toast('Paliwo w baku: '+Math.round(u.car.fuel)+'%');this.R.nt?.car(u.car)}else if(u.pmp){this.g.ui.toast('Paliwo w baku: '+Math.round(u.car.fuel)+'%');this.R.nt?.car(u.car)}}
  hint(){const c=this.can();if(!c)return null;const g=this.g,t=c.p?'zatankuj':'wlej paliwo z kanistra';return{t:g.in.touch?'Wsiądź albo '+t:`<kbd>${g.in.keys.nm('KeyF')}</kbd>Wsiądź <kbd>${g.in.keys.nm('KeyX')}</kbd>${t[0].toUpperCase()+t.slice(1)}`}}
  // --- klatka ---
  update(dt){this.t+=dt;const g=this.g,w=this.w,e=g.rend.cam.position,pl=g.pl;this.fr=(this.fr||0)+1;
    for(let i=0;i<this.list.length;i++){const v=this.list[i];if(v.gone)continue;const d=Math.hypot(v.p.x-e.x,v.p.z-e.z,(v.p.y-e.y)*.6);
      // obraz: pełny model, uproszczony albo nic
      const full=d<(v.lodN?52:46)||v===pl.veh,vis=d<340||full;if(full!==v.lodN){v.lodN=full;v.nr.visible=full;v.fm.visible=!full}if(v.root.visible!==vis)v.root.visible=vis;for(const m of v.men)if(m)m.root.visible=full&&!(pl.veh===v&&m===this.vh.me&&v.hood>.6);
      if(v.dead)continue;
      if(!v.drv){v.eoff=0;if(v.vir)this.real(v);continue}
      const th=Math.abs(v.thr);if(!v.vir&&(v.inT>0&&v.inI===0||v.fuel<=0||v.wet>1.2)){v.eoff=1}else v.eoff=0;
      const NV=this.vh.N?.V;if((!v.vir||(i+this.fr)%20===0)&&(!NV||NV.mine(v))){const k=v.vir?dt*20:dt;v.fuel=Math.max(0,v.fuel-(.045+.30*th*(v.vir?.6:1)+.05*Math.abs(v.vf)/v.d.vmax)*v.d.fc*k)}
      if(v.fuel<=0&&!v.dry){v.dry=1;if(v.drv==='player'){g.ui.toast('Skończyło się paliwo');g.audio.ignite?.(v.p)}}else if(v.fuel>0)v.dry=0;if(v.drv==='player'&&v.fuel<15&&!v.lowT){v.lowT=1;g.ui.toast('Mało paliwa. Stacje są na mapie jako żółte punkty')}else if(v.fuel>25)v.lowT=0;
      if(v.vir)continue;
      // podłoże: poza drogą wolniej i ślisko, przebite opony ściągają na bok, woda zalewa silnik
      if((i+this.fr)%6===0){const kn=w.floorType?.(v.p.x,v.p.z,v.p.y),road=kn==='asphalt'||kn==='concrete',fl=v.flat[0]+v.flat[1]+v.flat[2]+v.flat[3],off=road?1:v.d.off;v.slow=off*(1-fl*.13);v.gk=(road?1:kn==='sand'?.62:.78)*(1-fl*.10)*(this.R.ev?.wet?.55:1);const lv=Math.max(WY,this.R.ev?.level??-9)-v.p.y;v.wd=lv>(this.R.ev?.level>WY?.66:.35)?1:lv>.05?.5:0}
      if(v.wd){v.slow*=v.wd>=1?.35:.8;v.wet=v.wd>=1?(v.wet||0)+dt:0;if(v.wet>1.2&&!v.wetT){v.wetT=1;if(v.drv==='player')g.ui.toast('Silnik zalany wodą')}}else{v.wet=0;v.wetT=0}
      const fd=(v.flat[0]||0)-(v.flat[1]||0);if(fd&&Math.abs(v.vf)>3)v.st=clamp(v.st-fd*.05,-1,1)}
    this.near(dt);if(!this.R.nt?.guest)this.traffic(dt)}
  // najbliższe auto z pasażerem: dźwięk przelatującego auta i ostrzeżenie nic nie zmieniają, liczy to zwykły system pojazdów
  near(dt){}
  // ruch na drogach: kilku wyposażonych botów jest zawsze w trasie, czasem na stację, gdy w baku pusto
  traffic(dt){if((this.tt=(this.tt??14)-dt)>0)return;this.tt=rnd(5,10);const R=this.R,A=R.ai,z=R.zone,L=R.bots.filter(b=>b.alive&&b.st==='ground'&&!b.hu&&!b.dn&&!R.tm.ht[b.team]&&(!R.tm.on||R.tm.lead(b)===b));if(L.filter(b=>b.car||b.gk==='car').length>=clamp(Math.ceil(L.length/11),1,4))return;const C=L.filter(b=>!b.car&&!b.foe&&!b.ride&&b.gun&&b.gk!=='zone'&&!A.urgent(b)&&!(b.e&&(b.e.see||b.e.lost<6)));for(let i=0;i<8&&C.length;i++){const b=pick(C),q=pick(this.w.places),t=A.graph.rep[A.graph.near(V((q.r[0]+q.r[2])/2+rnd(-20,20),0,(q.r[1]+q.r[3])/2+rnd(-20,20)))];if(!t||z.on&&Math.hypot(t.x-z.next.x,t.z-z.next.z)>z.next.r*.9)continue;const v=this.want(b,t,120);if(!v)continue;const s=A.w.nav.cell(this.vh.loc(v,-.2,.2,-(v.hw+.8),V()));if(s<0)continue;b.item=b.box=null;b.bt=0;b.ride=v;v.res=b;b.dst=t.clone();A.to(b,A.w.nav.pos(s).clone(),'car');return}}
  // --- przejście między jazdą po trasie a prawdziwą fizyką ---
  virt(v){if(v.vir)return;const R=this.w.R;v.vir=1;v.idle=0;v.body.setBodyType(R.RigidBodyType.KinematicPositionBased,true);v.lv0=null}
  real(v,sp=0){if(!v.vir)return;v.vir=0;const R=this.w.R,b=v.body;b.setBodyType(R.RigidBodyType.Dynamic,true);const f=V(Math.cos(v.yaw),0,-Math.sin(v.yaw));b.setTranslation({x:v.cp.x,y:v.cp.y+.06,z:v.cp.z},true);b.setRotation(v.cq,true);b.setLinvel({x:f.x*sp,y:0,z:f.z*sp},true);b.setAngvel({x:0,y:0,z:0},true);v.pp.copy(v.cp);v.pq.copy(v.cq);v.hold=0;v.idle=0;v.vf=sp;b.wakeUp()}
  // jazda uproszczona: s metrów po trasie; zwraca fałsz, gdy trasa się skończyła
  slide(v,dt,sp){const P=v.path;if(!P||v.pi>=P.length)return false;let s=sp*dt;v.pp.copy(v.cp);v.pq.copy(v.cq);const p=v.cp;while(s>0&&v.pi<P.length){const q=P[v.pi],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<=s){p.x=q.x;p.z=q.z;v.pi++;s-=l}else{p.x+=dx/l*s;p.z+=dz/l*s;s=0;const y=Math.atan2(-dz,dx);v.yv=(v.yv??v.yaw)+clamp(angDiff(v.yv??v.yaw,y),-2.6*dt,2.6*dt)}}const h=this.ground(p.x,p.z);p.y=damp(p.y,h+.02,6,dt);v.cq.setFromAxisAngle(UP,v.yv??v.yaw);v.body.setNextKinematicTranslation(p);v.body.setNextKinematicRotation(v.cq);v.vf=sp;v.thr=.6;v.vel.set(Math.cos(v.yv??0)*sp,0,-Math.sin(v.yv??0)*sp);v.p.copy(p);v.yaw=v.yv??v.yaw;v.gr=1;return v.pi<P.length}
  ground(x,z){const n=this.w.nav,q=n.id(x,z,0);return q>=0&&n.h[q]>-.6&&n.h[q]<1.4?Math.max(n.h[q],Math.min(0,this.w.land.at(x,z))):Math.max(-.2,this.w.land.at(x,z))}
  // trasa z miejsca auta na drogę, drogą i do celu
  plan(v,to,o={}){const n=this.net,a=n.near(v.p),da=n.nd,b=n.near(to);if(da>26)return false;let P=n.path(a,b,o);if(!P)return false;const f=V(Math.cos(v.yaw),0,-Math.sin(v.yaw));while(P.length>2&&(D2(P[0],v.p)<4||D2(P[1],v.p)<D2(P[0],P[1])))P.shift();if(da>8||P[0]&&D2(P[0],v.p)>10){const r=this.vh.route(v.p,P[0]);if(r?.length)P=[...r.slice(0,-1),...P]}v.path=P;v.pi=0;v.yv=v.yaw;v.dest=to.clone();return true}
  // kierowca prowadzi po trasie: patrzy kilka metrów naprzód, zwalnia przed zakrętem i przed przeszkodą
  steer(e,v,dt){if(v.vir)return;const P=v.path;if(!P||v.pi>=P.length){v.thr=damp(v.thr,0,6,dt);v.hb=true;v.st=0;return}const sp=Math.abs(v.vf),L=4.6+sp*.42;while(v.pi<P.length-1&&(D2(P[v.pi],v.p)<L||D2(P[v.pi+1],v.p)<D2(P[v.pi],P[v.pi+1])*.8))v.pi++;if(v.pi===P.length-1&&D2(P[v.pi],v.p)<5){v.pi++;return}const q=P[v.pi],a=angDiff(v.yaw,Math.atan2(-(q.z-v.p.z),q.x-v.p.x)),aa=Math.abs(a);
    let want=(v.cruise||v.d.vmax*.74)*(v.slow||1);let ya=v.yaw,tot=0,len=0;for(let i=v.pi;i<Math.min(P.length,v.pi+5);i++){const s=i?P[i-1]:v.p,y=Math.atan2(-(P[i].z-s.z),P[i].x-s.x);tot+=Math.abs(angDiff(ya,y));ya=y;len+=6}want=Math.min(want,lerp(want,5.2,clamp(tot/1.5)));if(aa>.7)want=Math.min(want,4.5);const rest=(P.length-v.pi)*6;if(!v.loop&&rest<24)want=Math.min(want,3+rest*.4);
    if((v.lk=(v.lk||0)-dt)<=0){v.lk=.12;v.stop=0;const f=V(Math.cos(v.yaw+a*.5),0,-Math.sin(v.yaw+a*.5));for(const o of this.list){if(o===v||o.gone||v.ram&&o.conv===v.conv)continue;const dx=o.p.x-v.p.x,dz=o.p.z-v.p.z,al=dx*f.x+dz*f.z,sd=Math.abs(-dx*f.z+dz*f.x);if(al>0&&al<v.front+o.front+3+sp*.9&&sd<v.hw+o.hw+.3)v.stop=Math.max(v.stop,1-clamp((al-v.front-o.front-1)/(2+sp*.9)))}}want*=1-v.stop;
    let th=clamp((want-v.vf)*.35,-1,1),st=clamp(a*1.9,-1,1);if(want<.4&&sp<1)th=0;
    if(e.rev>0){e.rev-=dt;th=-.8;st=-Math.sign(st||1)*.8}else if(sp<.6&&th>.2){if((e.stk=(e.stk||0)+dt)>1.5){e.stk=0;e.rev=rnd(.9,1.6);e.sn=(e.sn||0)+1;if(e.sn>3){e.sn=0;v.pi=Math.min(P.length-1,v.pi+1)}}}else e.stk=Math.max(0,(e.stk||0)-dt*.5);v.thr=damp(v.thr,th,8,dt);v.st=damp(v.st,st,8,dt);v.hb=false}
  // --- boty i ich auta ---
  // dalekiemu botowi opłaca się podjechać, gdy cel jest daleko, a auto blisko
  want(b,to,rr=58){const D=D2(b.p,to);if(D<95)return null;let r=null,bs=1e9;for(const v of this.list){if(v.dead||v.gone||v.vir||v.crew.some(Boolean)||v.res&&v.res!==b||v.fuel<12||v.hp<v.d.hp*.5||v.flat[0]+v.flat[1]+v.flat[2]+v.flat[3]>1||v.conv)continue;const d=D2(v.p,b.p);if(d<rr&&d<bs){bs=d;r=v}}return r}
  // bot dociera do auta i wsiada; e istnieje tylko blisko gracza
  board(b){const v=b.ride;b.ride=null;if(!v||v.dead||v.gone||v.crew.some(Boolean))return false;if(!this.plan(v,b.dst)){v.res=null;return false}b.car=v;v.res=b;v.bot=b;b.gk='drive';b.path=null;b.tg=b.dst;b.gt=0;b.lim=999;if(b.e){this.vh.enter(v,b.e,b.team,0);this.door(v,0);b.e.p.copy(v.p)}else{v.team=b.team===2?99:b.team;v.crew[0]=this.ghost(b);this.vh.block(v,false);this.virt(v)}this.crew(b,v);return true}
  // drużyna zabiera się razem z kierowcą
  crew(b,v){const T=this.R.tm;if(!T.on)return;let i=1;for(const x of T.T[b.team]){if(i>=v.d.seats.length)break;if(x===b||!x.alive||x.dn||x.me||x.hu||x.car||x.foe||x.st!=='ground'||x.e&&(x.e.see||x.e.lost<2)||D2(x.p,b.p)>52)continue;x.pas=v;x.psi=i++;x.gk='pas';x.path=null;x.bt=0;x.item=x.box=null;if(x.e)this.sit(x)}}
  sit(x){const v=x.pas,e=x.e;if(!v||v.dead||v.gone||v.crew[x.psi]){x.pas=null;x.gk=null;return}e.busy=0;e.path=null;this.vh.enter(v,e,x.team,x.psi);e.p.copy(v.p)}
  // daleki pasażer jedzie z samochodem
  ride(x){const v=x.pas;if(v.dead||v.gone){x.pas=null;x.gk=null;this.R.elim(x,this.R.nm(v.by),this.R.w3(v.by),false);return}x.p.copy(v.vir&&v.cp?v.cp:v.p)}
  empty(v){for(const x of this.R.bots)if(x.pas===v){x.pas=null;x.gk=null;x.path=null;if(!x.alive)continue;if(x.e){if(x.e.veh===v)this.vh.drop(v,x.e)}else{const n=this.w.nav,c=n.cell(this.vh.loc(v,rnd(-1.6,1),.3,(x.psi%2?1:-1)*(v.hw+rnd(.8,1.6)),V()));if(c>=0)x.p.copy(n.pos(c))}}}
  // jazda dalekiego bota
  far(b,dt){const v=b.car;if(v.dead||v.gone){b.car=null;if(b.alive)this.R.elim(b,this.R.nm(v.by),this.R.w3(v.by),false);return}if(v.fuel<=0||!v.crew[0]?.ghost){this.out(b);return}const q=v.d.vmax*.62,k=this.slide(v,dt,Math.min(q,(v.fs=damp(v.fs||0,q,1,dt))));b.p.copy(v.cp);if(!k||D2(v.p,b.dst)<18)this.out(b)}
  out(b){const v=b.car;b.car=null;b.gk=null;b.path=null;if(!v)return;this.empty(v);v.res=null;v.bot=null;v.fs=0;v.path=null;if(b.e&&b.e.veh===v)this.vh.drop(v,b.e);else if(v.crew[0]?.ghost){v.crew[0]=null;v.team=2;v.thr=0}if(!v.dead&&!v.gone){if(v.vir)this.real(v,0)}const n=this.w.nav,s=this.vh.loc(v,-.2,.3,-(v.hw+.9),V());if(!b.e){const c=n.cell(s);if(c>=0)b.p.copy(n.pos(c))}}
  ghost(b){return ghost(b,this.R)}
  // usuwa auto z meczu razem z bryłą i siatkami
  drop(v){const vh=this.vh,w=this.w;for(const c of v.crew)if(c==='player')vh.leave(v,'player');vh.block(v,false);if(!v.gone){v.gone=1;for(const c of v.cols)w.cols.delete(c.handle);w.rw.removeRigidBody(v.body)}w.scene.remove(v.root);v.im.dispose();v.mat.dispose();v.mat2.dispose();for(const l of[vh.list,this.list]){const i=l.indexOf(v);if(i>=0)l.splice(i,1)}w.rend.shDirty=true}
  door(v,i){v.dt=.9;v.ds=i===1||i===3?1:0}
  // po zamianie postaci: daleki bot staje się prawdziwym kierowcą albo odwrotnie
  swap(b,up){const v=b.car;if(!v)return;if(up){if(v.crew[0]?.ghost)v.crew[0]=null;this.vh.enter(v,b.e,b.team,0);v.inT=0;b.e.p.copy(v.p);b.gk='drive'}else{const e=b.e;v.crew[0]=this.ghost(b);v.team=b.team===2?99:b.team;if(e){e.veh=null;const m=v.men[0];v.men[0]=null;m?.stand?.()}this.virt(v)}}
  // prawdziwy kierowca: blisko gracza pełna fizyka, dalej przesuw po trasie
  drivers(dt){const p=this.g.pl.p;for(const v of this.list){if(v.gone||v.dead||v.conv||!v.crew[0]||v.crew[0]==='player')continue;const d=D2(v.p,p),e=v.crew[0];if(v.vir&&d<60&&!e.ghost){this.real(v,v.vf)}else if(!v.vir&&d>74&&v.path){this.virt(v);v.yv=v.yaw}
      if(v.vir&&!e.ghost&&!v.conv){const q=v.d.vmax*.62;this.slide(v,dt,Math.min(q,(v.fs=damp(v.fs??Math.abs(v.vf),q,1,dt))));e.p?.copy(v.cp)}
      const b=v.bot;if(!b||!b.e||b.e!==e)continue;b.p.copy(v.p);const far=!v.path||v.pi>=v.path.length,hurt=v.hp<v.d.hp*.34||v.fuel<=0||v.wet>1||v.flat[0]+v.flat[1]+v.flat[2]+v.flat[3]>2;b.dr=(b.dr||0)+dt;if(far||hurt||D2(v.p,b.dst)<16||e.alive&&e.hp<34&&Math.abs(v.vf)<6){v.thr=0;v.hb=true;if(Math.abs(v.vf)<3.5||hurt&&Math.abs(v.vf)<7)this.out(b)}}}
  // liczba jadących pojazdów w pobliżu punktu, dla mapy i dźwięku
  end(){this.w.scene.remove(this.hose);this.hose.geometry.dispose();for(const v of[...this.list])this.drop(v)}
}
// zastępczy kierowca dla auta prowadzonego przez dalekiego bota
const ghost=(b,R)=>({ghost:1,net:1,alive:1,team:b.team,prof:b,name:b.name,hp:100,k:{armor:1},s:{root:{visible:false,position:V(),rotation:V()},stand(){}},hurt(d,o){if(!b.alive)return false;b.hp-=b.vest?b.vest.soak(d,o.part==='head'):d;if(b.hp<=0){R.elim(b,R.nm(o.by),R.w3(o.by),o.part==='head');return true}return false}});
const _a=V(),_q=new THREE.Quaternion(),XA=V(1,0,0),SWX=V(-.47,.88,0).normalize();
