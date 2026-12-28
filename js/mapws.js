// Warsztat rusznikarski i strzelnica w jednym budynku. Mapa ukryta: wchodzi się na nią z menu, nie ma jej w spisie map.
import * as THREE from 'three';
import {kit} from './mapkit.js';
import {A} from './assets.js';
import {M} from './render.js';
const P2=Math.PI/2,PI=Math.PI;
// imadło: środek obrotnicy na blacie; JZ = wysokość środka szczęk nad blatem
export const VISE=[5,.92,1.06],JZ=.275;
// strzelnica: linia ognia, środki torów i odległości od linii ognia
export const LINE=14.1,LANES=[1.6,3.6,5.6],DIST=[10,25,50];
function build(w,nav){
  const K=kit(w,nav,{seed:31,frame:'steel',leaf:'steel',dt:[.50,.62,.66]}),{S,P,fl,lamp,big,coll,glow,cable}=K;w.statics=[];w.pickups=[];w.objectives=[];w.extract={x:8,y:0,z:6};
  const H=3.4,cw=[.74,.76,.78],lo=[.34,.44,.47],st=[.42,.46,.48],yl=[1.5,1.05,.16],X1=67.5;
  // --- posadzki i ściany; dolny pas malowany farbą olejną, wyżej surowy beton
  S(-.6,-.5,-.6,10.2,0,7.8,'concrete',{nonav:1,t:[.60,.60,.60]});S(10.2,-.5,-.6,X1+.6,0,7.8,'concrete',{nonav:1,t:[.52,.53,.55]});
  const wall=(x0,z0,x1,z1,h=H,dado=1)=>{S(x0,0,z0,x1,h,z1,'concrete',{t:cw});if(!dado)return;const e=.012;S(x0-e,0,z0-e,x1+e,1.12,z1+e,'plaster',{t:lo,nocol:1,novox:1,nonav:1});S(x0-e*1.6,1.12,z0-e*1.6,x1+e*1.6,1.155,z1+e*1.6,'plastic',{t:yl,nocol:1,novox:1,nonav:1})};
  wall(-.3,-.3,10.25,.05);wall(-.3,7.2,10.25,7.55);wall(-.3,.05,.05,7.2);
  // ściana ze strzelnicą: przejście i szyba
  wall(10,.05,10.25,1.2);wall(10,4.0,10.25,4.6);wall(10,6.1,10.25,7.2);S(10,0,1.2,10.25,1.05,4.0,'concrete',{t:cw});S(10,2.35,1.2,10.25,H,4.0,'concrete',{t:cw});S(10,2.45,4.6,10.25,H,6.1,'concrete',{t:cw});
  for(const[a,b]of[[1.2,4.0]]){S(9.96,1.05,a,10.29,1.10,b,'steel',{t:st,nonav:1,novox:1});S(9.96,2.30,a,10.29,2.35,b,'steel',{t:st,nonav:1,novox:1});for(const z of[a,b-.05,(a+b)/2-.025])S(9.96,1.10,z,10.29,2.30,z+.05,'steel',{t:st,nonav:1,novox:1});const g=new THREE.Mesh(new THREE.PlaneGeometry(b-a,1.2),M.glass);g.position.set(10.125,1.70,(a+b)/2);g.rotation.y=P2;g.layers.set(0);g.renderOrder=5;g.updateMatrixWorld();w.scene.add(g);coll(10.05,1.05,a,10.2,2.35,b,{novox:1,nonav:1})}
  for(const z of[4.6,6.1])S(9.95,0,z-.05,10.30,2.50,z+.05,'steel',{t:yl.map(v=>v*.8),novox:1,nonav:1});S(9.95,2.45,4.55,10.30,2.53,6.15,'steel',{t:yl.map(v=>v*.8),novox:1,nonav:1});
  // --- strop z otworem nad stołem: przez niego pada prawdziwe światło, więc broń i imadło rzucają cienie na blat
  const hx=[2.9,6.4],hz=[1.25,2.75],c=[.60,.62,.64];S(-.3,H,-.3,10.25,H+.5,hz[0],'corrugated',{t:c,nonav:1});S(-.3,H,hz[1],10.25,H+.5,7.55,'corrugated',{t:c,nonav:1});S(-.3,H,hz[0],hx[0],H+.5,hz[1],'corrugated',{t:c,nonav:1});S(hx[1],H,hz[0],10.25,H+.5,hz[1],'corrugated',{t:c,nonav:1});
  for(const x of[.6,2.6,6.7,8.8])S(x,H-.22,.05,x+.12,H,7.2,'steel',{t:st,nocol:1,novox:1,nonav:1});
  glow((hx[0]+hx[1])/2,H+.02,(hz[0]+hz[1])/2,hx[1]-hx[0],.02,hz[1]-hz[0],[3.0,2.8,2.4]);
  // --- wyposażenie warsztatu
  big('stol',5,0,.85);coll(2.8,0,.30,7.2,.92,1.40);big('tab',5,1.78,.115);big('rzecz',5,.92,.85);big('szlif',2.62,.92,.78,.5);coll(2.4,.92,.6,2.9,1.25,1.0,{novox:1,nonav:1});
  big('wiert',1.05,0,.62,.35);coll(.75,0,.2,1.35,1.2,1.0);S(.70,0,.18,1.40,.62,.98,'steel',{t:[.30,.36,.38],nonav:1});for(const k of[0])big('szafa',.36,0,2.35,P2),big('szafa',.36,0,3.40,P2);coll(.06,0,1.85,.62,1.96,3.9);
  big('regal',2.1,0,6.92,PI);coll(1.1,0,6.66,3.1,2.05,7.2);big('regal',4.2,0,6.92,PI);coll(3.2,0,6.66,5.2,2.05,7.2);big('stolek',3.55,0,2.15,.6);coll(3.38,0,1.98,3.72,.64,2.32,{novox:1,nonav:1});
  big('kanal',5.4,H-.42,5.2);big('wiatr',.12,2.75,5.4,P2);
  for(const[t,x,z,r,y=0]of[['crate_s',.7,4.75,.2],['crate_s',.72,5.35,.7],['crate',.85,6.3,.1],['barrel',9.4,.62,.4],['barrel',8.72,.55,1.3],['box',.72,4.78,.4,.52],['pallet',9.3,2.3,1.52],['crate_s',9.35,2.0,.15,.16],['crate_s',9.28,2.62,-.1,.16],['box_l',9.33,2.02,.3,.68]])P(t,x,y,z,r,{fixed:1});
  P('ebox',9.93,1.35,.62,-P2,{fixed:1,nonav:1});cable([9.9,2.0,.6],[9.9,3.3,.6],0);cable([9.9,3.28,.6],[6.0,3.24,.7],.12);
  for(const[a,b,x0,x1]of[[1.9,2.02,2.2,7.8]])fl(x0,a,x1,b,'plastic',yl,.002);for(const x of[2.2,7.68])fl(x,.4,x+.12,2.02,'plastic',yl,.002);
  for(const[x,z]of[[2.2,4.9],[7.8,3.4],[7.8,6.2]])lamp(x,H-.02,z,{p:1.35,c:[1,.80,.55]});
  // --- strzelnica: korytarz, stalowe łuki co 7,5 m, kulochwyt na końcu
  const Z0=.35,Z1=6.85;wall(10.25,-.3,X1,Z0-.0,H+.4);wall(10.25,Z1,X1,7.55,H+.4);S(X1,0,-.3,X1+.4,H+.4,7.55,'concrete',{t:cw});S(10.25,H+.35,-.3,X1+.4,H+.7,7.55,'corrugated',{t:[.44,.46,.48],nonav:1});S(10.0,H,-.3,10.4,H+.6,7.55,'concrete',{t:cw,nonav:1});
  for(let i=0;i<8;i++){const x=12.2+i*7.4;big('luk',x,0,3.6,P2)}
  for(const z of[2.6,4.6]){big('boks',13.15,0,z,P2);coll(12.2,0,z-.05,14.1,2.2,z+.05,{nonav:1})}for(const z of LANES)big('lada',LINE+.05,0,z,-P2);coll(LINE-.20,0,Z0,LINE+.32,1.06,Z1);
  w.limit([[LINE+.35,2.4,3.6],[.12,2.6,3.5]]);   // za ladę się nie wchodzi
  for(const z of LANES)for(let x=LINE-.4;x<X1-4;x+=4){const n=Math.min(4,X1-4-x);big('szyna',x+n/2,H+.10,z,P2,1)}
  big('kul',X1-1.35,0,3.6,-P2);coll(X1-.75,0,Z0,X1,H+.3,Z1,{lay:'plastic'});
  // linie i numery odległości na posadzce i ścianach
  fl(LINE-1.45,Z0,LINE-1.35,Z1,'plastic',[1.3,.14,.09],.002);for(const d of DIST){fl(LINE+d-.05,Z0,LINE+d+.05,Z1,'plastic',[1.1,1.1,1.05],.002);sign(w,String(d),LINE+d,1.75,Z0+.03,0,.85);sign(w,String(d),LINE+d,1.75,Z1-.03,PI,.85)}
  for(let d=5;d<52;d+=5)if(!DIST.includes(d))for(const z of LANES)fl(LINE+d-.03,z-.35,LINE+d+.03,z+.35,'plastic',yl,.002);for(const z of[2.6,4.6])fl(LINE+.4,z-.04,X1-1.6,z+.04,'plastic',[.8,.8,.78],.002);
  LANES.forEach((z,i)=>sign(w,String(i+1),LINE+.36,2.72,z,-P2,.36));
  for(let i=0;i<8;i++){const x=16+i*7;lamp(x,H+.33,i%2?2.6:4.6,{p:3.6,c:[.92,.97,1.03]})}for(const z of[2.6,4.6])lamp(12.2,H+.33,z,{p:1.8,c:[1,.90,.72]});
  for(const x of[24.1,39.1,64.1])for(const z of LANES)glow(LINE+(x-14.1),H+.02,z,.05,.03,.5,[1.5,1.7,1.9]);
  P('barrel_red',11.2,0,.75,.3,{fixed:1});P('crate_s',11.1,0,6.4,.2,{fixed:1});P('crate_s',11.12,.51,6.38,.6,{fixed:1});
  w.spawns=[[12.6,0,1.6],[12.6,0,3.6],[12.6,0,5.6],[11.4,0,5.3]];w.reinf=w.spawns.slice(0,3);w.map.air='none'}
// malowany numer: litery z tekstury z przezroczystością
function sign(w,t,x,y,z,ry,h){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.font='800 124px "Big Shoulders",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,68);const T=new THREE.CanvasTexture(c);T.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(h*2,h),new THREE.MeshBasicMaterial({map:T,alphaMap:T,transparent:true,depthWrite:false,color:new THREE.Color(.62,.60,.52),toneMapped:false}));m.position.set(x,y,z);m.rotation.y=ry;m.layers.set(0);m.renderOrder=3;m.updateMatrixWorld();w.scene.add(m)}
export const MAPSW={warsztat:{t:'Warsztat',d:'Warsztat rusznikarski i strzelnica.',hid:1,dry:1,room:1,pk:['warsztat'],b:{x0:-1,x1:69,z0:-1,z1:9,sw:3,sd:13},lay:['steel'],build,box:[[-.3,-.3,68,7.6]],mid:[5,0,4],spawn:{x:12.7,y:0,z:3.6,yaw:-P2},wave:{x:12.7,y:0,z:3.6,yaw:-P2},lob:{x:6.9,z:3.5,yaw:-.7,cam:-1.0},crate:{x:6.9,z:3.5,yaw:-.7,cam:-1.0},prev:[[5,1.5,3.2],[5,1.2,1]],
  env:{al:5,sun:[-.16,.92,.37],col:[10.5,9.2,7.2],lo:[.20,.20,.20],hi:[.34,.33,.31],gl:[.5,.45,.35],gr:[.24,.23,.22]},sky:{kP:[.5,.45,0,0],kF:[.4,.42,.44,.12]},ex:{k:1},veh:[]}};
