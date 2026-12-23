// Arenki: pięć małych placów do pojedynków 1 na 1, każdy z innymi osłonami. Układ osłon jest obrócony o pół obrotu, więc obie strony mają tak samo.
import * as THREE from 'three';
import {kit} from './mapkit.js';
const P2=Math.PI/2,PI=Math.PI,AW=13,AD=23,GAP=1;   // szerokość, długość i mur między arenkami
export const DUEL=Array.from({length:5},(_,i)=>{const cx=i*(AW+GAP)+AW/2,cz=AD/2;return{i,cx,cz,hw:AW/2,hd:AD/2,a:[cx,cz-AD/2+1.6],b:[cx,cz+AD/2-1.6]}});
function build(w,nav){
  const K=kit(w,nav,{seed:97}),{f,S,P,fl,lamp}=K;w.statics=[];w.pickups=[];w.objectives=[];w.extract={x:32,y:0,z:11};
  const X1=5*(AW+GAP)-GAP,H=5.2,bk=f('brick',[1.05,.98,.92]),pl=f('plaster',[1.05,1.0,.92]);
  // podłoże poza placami
  S(-3,-.6,-3,X1+3,-.02,AD+3,'concrete',{nonav:1,t:[.8,.82,.86]});
  const TH=[ // podłoga, mur, kolor muru, pas
    ['concrete',[.95,.96,1],'concrete',[.62,.66,.74],[1.9,1.45,.2]],['asphalt',[1.7,1.7,1.75],'corrugated',[.62,.92,1.08],[.3,1.0,1.5]],['planks',[1.0,.95,.88],'planks',[.92,.78,.62],[1.5,.72,.2]],['sand',[1,1,1],'concrete',[1.0,.92,.76],[.55,1.1,.35]],['tile',[.95,.95,.95],'brick',[1.0,.92,.86],[1.6,.3,.22]]];
  // mury: od zewnątrz i między placami, nie do zburzenia
  for(let i=0;i<=5;i++){const a=i===0?-1:i*(AW+GAP)-GAP,b=i===5?X1+1:a+GAP,L=TH[Math.max(0,i-1)],R=TH[Math.min(4,i)];S(a,0,-1,b,H,AD+1,[R[2],L[2],'concrete',null,'concrete','concrete'],{t:[1,1,1].map((_,k)=>(L[3][k]+R[3][k])/2)});S(a-.08,H,-1.08,b+.08,H+.16,AD+1.08,'concrete',{t:[.55,.57,.6],nonav:1})}
  // niewidzialne ściany nad murami i sufit: z areny nie da się wyskoczyć
  for(let i=0;i<=5;i++){const a=i===0?-1:i*(AW+GAP)-GAP;w.addCol([[a+.5,H+17,AD/2],[.52,17,AD/2+1.2]],{t:'s',lay:'concrete'})}for(const z of[-.5,AD+.5])w.addCol([[X1/2,H+17,z],[X1/2+1.2,17,.52]],{t:'s',lay:'concrete'});w.addCol([[X1/2,H+15,AD/2],[X1/2+1.2,.3,AD/2+1.2]],{t:'s',lay:'concrete'});
  DUEL.forEach((d,i)=>{const[fl_,ft,wl,wt,st]=TH[i],x0=d.cx-d.hw,x1=d.cx+d.hw;S(x0,-.4,0,x1,0,AD,['concrete','concrete',fl_,'concrete','concrete','concrete'],{nonav:1,t:ft});
    S(x0,0,-1,x1,H,0,wl,{t:wt});S(x0,0,AD,x1,H,AD+1,wl,{t:wt});for(const z of[[-1.08,.0],[AD,AD+1.08]])S(x0,H,z[0],x1,H+.16,z[1],'concrete',{t:[.55,.57,.6],nonav:1});
    // kolorowy pas i linie startu
    for(const[a,b]of[[0,.03],[AD-.03,AD]])S(x0,1.0,a,x1,1.16,b,'plastic',{t:st,nocol:1,novox:1,nonav:1});for(const z of[3.1,AD-3.2])fl(x0+.4,z,x1-.4,z+.1,'plastic',st,.002);
    for(const[sx,z]of[[-1,.35],[1,AD-.35]])lamp(d.cx,4.2,z===.35?.5:AD-.5)});
  // para osłon: bryła i jej odbicie przez środek placu
  const two=(d,dx,dz,sx,sz,h,lay,t,y=0)=>{for(const s of[1,-1]){const x=d.cx+dx*s,z=d.cz+dz*s;S(x-sx/2,y,z-sz/2,x+sx/2,y+h,z+sz/2,lay,{t})}},mid=(d,sx,sz,h,lay,t)=>S(d.cx-sx/2,0,d.cz-sz/2,d.cx+sx/2,h,d.cz+sz/2,lay,{t}),
    pr=(d,t,dx,dz,r=0,y=0,o)=>{P(t,d.cx+dx,y,d.cz+dz,r,o);if(dx||dz)P(t,d.cx-dx,y,d.cz-dz,r+PI,o)},[A,B,C,D,E]=DUEL;
  // 1: beton i stal, wysoki filar pośrodku
  const g1=[.86,.88,.92],yl=[1.7,1.3,.2];two(A,0,-7.2,3.6,.5,2.5,'concrete',g1);mid(A,2.2,2.2,2.6,'concrete',[.7,.72,.78]);mid(A,2.3,2.3,.12,'plastic',yl);two(A,-4.2,-3.4,2.2,.5,1.15,'concrete',g1);two(A,4.4,-4.4,.5,2.4,2.3,'concrete',g1);two(A,3.0,-1.0,1.6,.5,1.15,'concrete',yl);two(A,-5.4,1.6,2.2,.5,2.3,'concrete',g1);
  // 2: kontenery
  pr(B,'container',0,0,0);two(B,0,-7.4,3.4,.45,2.4,'metal',[.62,.7,.8]);pr(B,'cont_y',-4.5,-3.9,P2);pr(B,'pallet',3.4,-5.2,.3);pr(B,'crate',4.9,-3.2,.2);pr(B,'crate',4.7,-1.9,.6);two(B,2.4,-3.9,1.4,.5,1.15,'metal',[1.3,1.0,.2]);
  // 3: drewniany magazyn, skrzynie i regały
  const wd=[1.15,1.0,.82];two(C,0,-7.3,3.4,.4,2.4,'planks',wd);mid(C,.5,4.6,2.5,'planks',wd);for(const s of[1,-1])S(C.cx-2.2,0,C.cz-.2,C.cx+2.2,1.15,C.cz+.2,'planks',{t:wd});two(C,-4.4,-4.2,1.5,1.5,1.5,'planks',[1.25,1.05,.75]);two(C,4.2,-4.8,.4,2.6,2.3,'planks',wd);pr(C,'crate',3.6,-2.0,.2);pr(C,'crate',4.7,-1.7,.7);pr(C,'crate_s',3.7,-2.0,.5,1);pr(C,'crate',-5.6,-1.2,.1);pr(C,'crate_s',-3.2,-4.4,.4);
  // 4: okop, worki i bariery
  two(D,0,-7.4,3.2,.6,2.3,'sand',[.95,.92,.86]);pr(D,'car_b',0,0,.55);pr(D,'sandbags',-3.7,-3.6,0);pr(D,'sandbags',-4.9,-3.6,0);pr(D,'sandbags',4.4,-2.4,P2);pr(D,'jersey',3.0,-5.0,.1);pr(D,'jersey',-4.9,.8,P2);two(D,5.6,-5.2,1.4,1.4,2.2,'concrete',[1.0,.92,.76]);pr(D,'tyres',1.9,-2.7,0);pr(D,'barrel',-1.7,-4.9,0);
  // 5: ruiny z cegły; ściany z oknami da się rozbić
  two(E,0,-7.4,3.4,.5,2.4,'brick',[1,.94,.88]);const win=(p,o={})=>({k:'win',p,w:1.5,glass:0,...o});K.wall('x',E.cz-3.6,E.cx-5.2,E.cx+1.2,0,'brick',bk,pl,{h:2.6,open:[win(E.cx-3.2)]});K.wall('x',E.cz+3.6,E.cx-1.2,E.cx+5.2,0,'brick',pl,bk,{h:2.6,open:[win(E.cx+3.2)]});mid(E,1.0,1.0,2.6,'brick',[.9,.86,.82]);two(E,4.6,-1.5,2.6,.5,1.15,'brick',[1,.94,.88]);two(E,-4.8,-.4,.5,2.2,2.3,'brick',[1,.94,.88]);two(E,4.4,-5.2,.5,2.0,2.3,'brick',[1,.94,.88]);pr(E,'crate_s',2.2,-3.0,.3);
  // numery na ścianach szczytowych
  DUEL.forEach(d=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.font='800 232px "Big Shoulders",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(d.i+1),128,138);const t=new THREE.CanvasTexture(c);t.anisotropy=4;for(const s of[0,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:t,alphaMap:t,transparent:true,depthWrite:false,color:new THREE.Color(...TH[d.i][4]).multiplyScalar(.75),toneMapped:false}));m.position.set(d.cx,3.2,s?AD-.03:.03);m.rotation.y=s?PI:0;m.renderOrder=3;w.scene.add(m)}});
  w.map.duels=DUEL;w.spawns=DUEL.flatMap(d=>[d.a,d.b]).map(([x,z])=>[x,0,z]);w.reinf=w.spawns.slice(0,6);w.map.air='dust'}
export const MAPS7={arenki:{t:'Areny',d:'Pięć małych placów do pojedynków.',hid:1,b:{x0:-4,x1:74,z0:-4,z1:28},lay:['sand','asphalt'],build,box:[],mid:[34.5,0,11.5],spawn:{x:DUEL[2].a[0],y:0,z:DUEL[2].a[1],yaw:PI},wave:{x:DUEL[2].a[0],y:0,z:DUEL[2].a[1],yaw:PI},lob:{x:DUEL[1].cx+3.4,z:DUEL[1].cz-7.6,yaw:.6,cam:.9},crate:{x:DUEL[1].cx+3.4,z:DUEL[1].cz-7.6,yaw:.6,cam:.9},prev:[],
  env:{al:6,sun:[-.46,.74,.40],col:[6.2,5.5,4.5],lo:[.70,.72,.74],hi:[.42,.56,.82],gl:[.9,.8,.6],gr:[.34,.33,.32]},sky:{kH:[.80,.80,.78],kZ:[.16,.34,.66],kG:[1.0,.86,.6],kC:[1.25,1.2,1.1],kD:[.80,.76,.70],kS:[.56,.54,.52],kP:[.5,.45,1,0],kF:[.76,.76,.76,.5]},veh:[]}};
