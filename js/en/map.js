// Mapa Kompleks: magazyn, korytarze, klatki schodowe, biura, garaż, mieszkania i podwórze.
import {L} from './config.js';
import {kit,F1,WH,RF} from './mapkit.js';
export function buildKompleks(w,nav){
  const {f,S,wall,col,P,lamp,win,door,gate,fl,tile,slab,rf,cable,stairs,rail,R}=kit(w,nav,{inner:(x,z)=>x>18&&x<44&&z>0&&z<28||x===18&&z>0&&z<28||z===22.2});
  const pl=f('plaster'),pw=f('plaster',[1.08,1.05,.98]),lm=f('lamperia'),bk=f('brick'),bk2=f('brick',[1.12,1.02,.96]),wp=f('wallpaper'),wpg=f('wallpaper',[.86,1.02,.98]),cc=f('concrete'),co=f('corrugated'),wd=f('planks',[1.15,1.05,.95]);
  // --- teren ---
  S(-12,-.6,-12,56,0,40,'ground',{nonav:1});
  for(const[a,b,c,d]of[[-11.2,-11.2,55.2,-10.9],[-11.2,38.9,55.2,39.2],[-11.2,-11.2,-10.9,39.2],[54.9,-11.2,55.2,39.2]])S(a,0,b,c,2.6,d,'concrete',{t:[.8,.8,.78]});
  for(const[a,b,c,d]of[[-12,-12,56,-11.2],[-12,39.2,56,40],[-12,-12,-11.2,40],[55.2,-12,56,40]])w.addCol([[(a+c)/2,6,(b+d)/2],[(c-a)/2,6,(d-b)/2]],{t:'s',lay:'concrete'});
  // --- posadzki parteru ---
  fl(0,0,18,28,'concrete',[.86,.85,.82]);fl(18,0,21,28,'tile');fl(21,0,27,6,'tile');fl(27,0,35,6,'planks');fl(35,0,44,6,'tile',[.9,.95,1]);fl(21,6,44,16,'carpet');fl(21,16,44,28,'concrete',[.7,.7,.7]);
  // --- strop i dach ---
  S(21,WH,0,22.5,F1,6,['concrete','concrete','tile','plaster','concrete','concrete']);
  slab(18,0,21,28,'tile','plaster');slab(27,0,44,6,'planks');slab(21,6,28,16,'planks');slab(28,6,34,16,'tile');slab(34,6,44,16,'planks');slab(21,16,24,28,'planks','concrete');slab(27,16,32,28,'planks','concrete');slab(24,16,27,21,'planks','concrete');slab(24,24,27,28,'planks','concrete');slab(32,16,42,28,'concrete','concrete');slab(42,16,44,20,'concrete','concrete');slab(42,26,44,28,'concrete','concrete');slab(0,22,18,28,'concrete','concrete');
  w.panel({m:'wood',ax:'y',o:[24,F1-.05,21],W:3,H:3,T:.1,fa:f('planks',[.9,.8,.7]),fb:f('planks',[1.1,1,.9]),anc:{b:1,t:1,l:1,r:1},y0:0,tough:.8,floor:1});const beam=w.batch.i.length;for(const x of[24.05,25.5,26.95])S(x-.05,3.24,21,x+.05,3.38,24,'wood_raw',{novox:1,nonav:1,nocol:1});
  rf(18,0,44,28);rf(0,0,18,7,'corrugated');rf(0,12,18,17,'corrugated');rf(0,20,18,28,'corrugated');rf(0,7,3,12,'corrugated');rf(8,7,11,12,'corrugated');rf(16,7,18,12,'corrugated');rf(0,17,5,20,'corrugated');rf(10,17,18,20,'corrugated');
  for(const[a,b,c,d]of[[-.15,-.15,44.15,.1],[-.15,27.9,44.15,28.15],[-.15,-.15,.1,28.15],[43.9,-.15,44.15,28.15]])S(a,RF,b,c,7.5,d,'concrete',{nonav:1,novox:1});
  for(const z of[3.5,9.5,14.5,18.5,24])S(0,6.35,z-.08,18,6.7,z+.08,'metal',{t:[.8,.45,.3],novox:1,nonav:1});for(const[x,z]of[[3,7],[8,7],[11,7],[16,7]])S(x-.05,6.6,z,x+.05,6.7,z+5,'metal',{t:[.7,.7,.7],novox:1,nonav:1});
  // podpory stałe: [x0,x1,z0,z1,poziom spodu płyty,waga]
  w.statics=[];for(const y of[WH,RF])w.statics.push([0,44,0,0,y],[0,44,28,28,y],[0,0,0,28,y],[44,44,0,28,y]);w.statics.push([21,22.5,6,6,WH],[42,44,20,20,WH,.6]);for(const z of[3.5,9.5,14.5,18.5,24])w.statics.push([0,18,z,z,RF,.55]);
  // wieniec stropowy na obwodzie
  for(const[a,b,c,d]of[[-.15,-.15,44.15,.15],[-.15,27.85,44.15,28.15],[-.15,.15,.15,27.85],[43.85,.15,44.15,27.85]])S(a,WH,b,c,F1,d,'concrete',{t:[.9,.9,.88],nonav:1});
  // --- słupy nośne (niezniszczalne) ---
  for(const x of[0,6,12,18])for(const z of[0,28]){col(x,z,0);col(x,z,F1)}for(const z of[7,14,21])for(const x of[0,18]){col(x,z,0);col(x,z,F1)}for(const x of[6,12])col(x,22.2,0);
  for(const x of[21,27,32,38,44])for(const z of[0,6,16,28]){if(x===32&&z===6)continue;col(x,z,0,WH,.17);col(x,z,F1,WH,.17)}for(const z of[11,22]){col(44,z,0,WH,.17);col(44,z,F1,WH,.17);col(21,z,0,WH,.17);col(21,z,F1,WH,.17)}col(32,22,0,WH,.17);
  // --- magazyn ---
  wall('z',0,0,28,0,'brick',bk,f('concrete',[.95,.95,.95]),{open:[win(3.5,2),gate(12,4),win(17.5,2),win(24.5,2)]});wall('z',0,0,28,F1,'metal',co,co,{open:[win(3.5,3,{y0:1.2,h:1.3}),win(10.5,3,{y0:1.2,h:1.3}),win(17.5,3,{y0:1.2,h:1.3})]});
  wall('x',0,0,18,0,'brick',bk,f('concrete',[.95,.95,.95]),{open:[win(3,2),door(9.5,{leaf:'metal',t:[.5,.6,.5]}),win(15,2)]});wall('x',0,0,18,F1,'metal',co,co,{open:[win(3,3,{y0:1.2,h:1.3}),win(15,3,{y0:1.2,h:1.3})]});
  wall('x',28,0,18,0,'brick',f('concrete',[.95,.95,.95]),bk,{open:[door(3.5,{leaf:'metal',t:[.55,.4,.35]}),win(9,2),win(15,2)]});wall('x',28,0,18,F1,'metal',co,co,{open:[win(4,2),win(9,2),win(14,2)]});
  wall('z',18,0,28,0,'brick',f('concrete',[.95,.95,.95]),lm,{open:[door(4.5,{leaf:'metal',t:[.6,.62,.6]}),door(17.5)]});wall('z',18,0,28,F1,'drywall',pl,wpg,{T:.14,open:[win(3.5,3,{y0:.9,h:1.4}),win(10.5,4,{y0:.9,h:1.4}),win(18,3,{y0:.9,h:1.4}),door(25.5)]});
  stairs(1,16,3,22,'z',0,20);rail(3,22.05,18,22.05);rail(3.05,16.5,3.05,22,1);
  for(const[x,z]of[[5.5,3.2],[5.5,8],[9,5.5],[9,10],[12.6,3.2],[12.6,8]])P('rack',x,0,z,Math.PI/2);
  for(const[x,z]of[[5.5,3.2],[5.5,8],[9,5.5],[9,10],[12.6,3.2],[12.6,8]])for(let k=0;k<3;k++)for(let i=-1;i<2;i++)if(R()>.32)P(R()<.4?'box':R()<.6?'crate_s':'box_l',x+(R()-.5)*.1,.63+k,z+i*.78,(R()-.5)*.5+Math.PI/2,{nonav:1});
  for(const[x,z,r]of[[3,13.2,.1],[4.2,13.6,.7],[3.4,1.6,0],[14.8,13,.2],[15.9,13.4,1],[15.2,14.3,.4],[7,16,.1],[8.1,16.3,.5],[7.5,17.2,1.2],[13,19.5,.3],[10,25,.2],[11.1,25.4,.7],[15.6,26.4,0]])P('crate',x,z>22?F1:0,z,r);P('crate',3.3,1,13.3,.4);P('crate_s',7.4,1,16.1,.2);P('crate',15.3,1,13.4,.3);
  P('pallet',11,0,15,.2);P('pallet',11.1,.15,15,.35);P('pallet',2,0,8,1.4);P('barrel_red',16.6,0,9.5);P('barrel_red',17.1,0,10.2);P('barrel',16.5,0,10.6);P('barrel_red',6.2,0,13);P('barrel',1,0,14.8);P('barrel',1.1,0,15.4);P('barrel_red',13.9,0,20.6);
  P('sandbags',10.6,0,18.4,0);P('sandbags',5.6,F1,23.2,0);P('jersey',14.2,0,17.2,Math.PI/2);
  const sv=[P('server',4,F1,26.6,Math.PI,{obj:1}),P('server',36.4,0,1.1,0,{obj:2}),P('server',40.6,F1,15.2,Math.PI,{obj:3})];
  lamp(9,3.2,25,{});lamp(4,3.2,25);lamp(5.5,6.35,14.5,{p:3});lamp(13,6.35,14.5,{p:3});lamp(5.5,6.35,3.5,{p:3});lamp(13,6.35,3.5,{p:3});lamp(8,RF,25);
  // --- zwisające kable ---
  for(const[a,b,s]of[[[0.2,6.3,3.5],[8,6.32,3.6],.9],[[8,6.32,3.6],[17.8,6.3,3.4],1.1],[[.2,6.3,14.4],[11,6.3,14.6],1.3],[[11,6.3,14.6],[17.8,6.2,9.6],.8],[[18.2,3.17,1],[18.3,3.17,7],.22],[[18.3,3.17,7],[20.8,3.17,12],.35],[[20.8,3.17,12],[20.7,3.17,19],.26],[[21.3,3.17,17],[30,3.17,17.4],.4],[[30,3.17,17.4],[36,3.17,23],.55],[[36,3.17,23],[43.7,3.17,21.6],.45],[[22,3.17,8],[31.8,3.17,9],.3],[[35.2,3.17,.5],[43.7,3.17,1],.35],[[18.3,6.67,3],[20.7,6.67,9],.3],[[21.4,6.67,18],[31.8,6.67,21],.5],[[34.3,6.67,8],[43.7,6.67,11],.45],[[-.3,6.2,2],[-1.6,4.9,-1.6],.5],[[-.3,6.2,26],[-1.8,4.9,29.6],.4]])cable(a,b,s);

  // --- korytarze ---
  wall('x',0,18,21,0,'brick',bk,lm,{open:[door(19.5,{leaf:'metal',t:[.4,.5,.6]})]});wall('x',28,18,21,0,'brick',lm,bk,{open:[door(19.5,{leaf:'metal',t:[.4,.5,.6]})]});wall('x',0,18,21,F1,'brick',bk,wpg,{open:[win(19.5,1.5)]});wall('x',28,18,21,F1,'brick',wpg,bk,{open:[win(19.5,1.5)]});
  wall('z',21,0,6,0,'brick',lm,lm,{open:[door(1.5)]});wall('z',21,6,16,0,'brick',lm,pl,{open:[door(8.5),door(13.5)]});wall('z',21,16,28,0,'concrete',lm,cc,{open:[door(20.5,{leaf:'metal',t:[.6,.62,.6]})]});
  wall('z',21,0,6,F1,'brick',wpg,pl,{open:[door(4.5)]});wall('z',21,6,16,F1,'brick',wpg,wp,{open:[door(9.5)]});wall('z',21,16,28,F1,'brick',wpg,pl,{open:[door(19.5)]});
  lamp(19.5,WH,3);lamp(19.5,WH,10,{on:false});lamp(19.5,WH,16);lamp(19.5,WH,24,{on:false});lamp(19.5,RF,5);lamp(19.5,RF,15,{on:false});lamp(19.5,RF,23);
  P('radiator',18.22,.02,9.5,Math.PI/2,{nonav:1});P('radiator',18.22,.02,24.5,Math.PI/2,{nonav:1});P('cabinet',20.6,0,11,-Math.PI/2);P('ebox',18.24,1.1,2,Math.PI/2,{nonav:1,fixed:1});P('chair',20.4,F1,12.6,1.2);P('box',20.3,0,26.6,.4);P('box',18.6,F1,26.6,.4);P('wardrobe',20.6,F1,25,-Math.PI/2);P('jersey',19.6,0,22.4,.06);
  // --- klatka schodowa ---
  stairs(22.5,.3,25.5,2.8,'x',0,10);S(25.5,1.45,.12,26.88,1.75,5.88,['concrete','concrete','tile','plaster','concrete','concrete'],{nonav:1,novox:1});nav.ramp(25.5,.2,26.6,5.8,'f',1.75,1.75);stairs(22.5,3.2,25.5,5.7,'-x',1.75,10);
  S(22.5,1.9,2.94,25.5,2.0,3.06,'metal',{nocol:1,novox:1,nonav:1});for(const x of[22.6,24,25.4])S(x-.02,.1+(x-22.5)*.58,2.97,x+.02,2,3.03,'metal',{nocol:1,novox:1,nonav:1});rail(22.5,.2,22.5,3.1,1,F1);
  wall('x',0,21,27,0,'brick',bk,lm,{open:[win(25.9,1.2,{y0:2.2,h:1})]});wall('x',0,21,27,F1,'brick',bk,pl,{open:[win(24,2)]});wall('z',27,0,6,0,'brick',lm,pl);wall('z',27,0,6,F1,'brick',pl,wp);lamp(24,RF,3);lamp(21.8,WH,4.4,{r:Math.PI/2});
  // --- archiwum i serwerownia ---
  wall('x',0,27,44,0,'brick',bk,pl,{open:[win(30,2),win(33.2,1.5),win(39,2),win(42,1.5)]});wall('x',6,21,27,0,'brick',lm,pl);wall('x',6,27,44,0,'brick',pl,pl,{open:[door(30.5),door(38.76,{leaf:'metal',t:[.62,.66,.7]})]});wall('z',35,0,6,0,'drywall',pl,pw,{open:[door(3.5)]});
  for(const[x,z,r]of[[28.5,1.2,0],[31,3.1,0],[33.8,1.4,0],[31,3.55,Math.PI],[28.2,4.4,Math.PI/2]])P('bookshelf',x,0,z,r);P('cabinet',34.5,0,5.3,-Math.PI/2);P('cabinet',34.5,0,4.7,-Math.PI/2);P('box_l',33,0,5,.3);P('box',29.7,0,5.2,.8);P('desk',41.8,0,4.4,Math.PI);P('monitor',41.5,.75,4.5,Math.PI);P('office_chair',41.7,0,3.5,2.6);P('server',37.4,0,1.1,0);P('server',38.4,0,1.1,0);P('ebox',43.8,1.2,2.2,-Math.PI/2,{fixed:1,nonav:1});
  lamp(31,WH,2);lamp(38,WH,3,{c:[.6,.85,1.0]});lamp(41.5,WH,3,{c:[.6,.85,1.0]});
  // --- biura ---
  wall('z',32,6,16,0,'drywall',pw,pw,{open:[door(8.5),win(11.2,1.6,{y0:.9,h:1.5}),door(13.8+.7)]});wall('x',11,32,44,0,'drywall',pw,pw,{open:[win(35,2,{y0:.9,h:1.5}),door(41.5)]});
  wall('z',44,0,6,0,'brick',pl,bk,{open:[win(3,2)]});wall('z',44,6,16,0,'brick',pl,bk,{open:[win(8.5,2),win(13.5,2)]});wall('x',16,21,44,0,'concrete',pl,cc,{open:[door(26.2),door(40.5,{leaf:'metal',t:[.6,.62,.6]})]});
  for(const[x,z,r]of[[23.6,8,0],[23.6,12.6,0],[27,8,Math.PI],[27,12.6,0],[30.2,10.4,Math.PI/2]]){P('desk',x,0,z,r);P('monitor',x-.25*Math.cos(r),.75,z+.05,r);P('office_chair',x+Math.sin(r)*-.8+.1,0,z-Math.cos(r)*.85,r+2.8+R())}
  P('cabinet',21.5,0,10.6,Math.PI/2);P('cabinet',21.5,0,11.2,Math.PI/2);P('bookshelf',24.6,0,15.7,Math.PI);P('bookshelf',28.9,0,6.4,0);P('box',29.8,0,14.8,.5);P('desk',38.5,0,8,Math.PI/2);P('monitor',38.6,.75,8.3,Math.PI/2);P('office_chair',39.5,0,8.1,1.4);P('sofa',35,0,6.75,0);P('bookshelf',43.6,0,6.9,-Math.PI/2);P('table',36.6,0,13.4,0);P('table',37.95,0,13.4,0);for(const[x,z,r]of[[36.3,12.5,3.1],[37.6,12.4,3.3],[36.2,14.4,0],[37.8,14.4,.2],[39.1,13.4,1.5]])P('chair',x,0,z,r);P('cabinet',43.6,0,15.4,-Math.PI/2);
  lamp(24,WH,8);lamp(24,WH,13,{on:false});lamp(29,WH,11);lamp(38,WH,8.5);lamp(38,WH,13.5);
  // --- garaż ---
  wall('x',28,21,44,0,'brick',cc,bk,{open:[door(23.5,{leaf:'metal',t:[.5,.55,.6]}),gate(30,4,{c:[.8,1.05,1.0]}),gate(37,4,{c:[.8,1.05,1.0]})]});wall('z',44,16,28,0,'brick',cc,bk,{open:[win(19,2)]});
  P('car',30,0,22.2,Math.PI/2);P('car_b',37,0,21.2,-Math.PI/2+.08);P('barrel_red',22,0,26.6);P('barrel_red',22.6,0,27.2);P('barrel',22.1,0,25.8);P('barrel_red',34,0,17);P('barrel',40.6,0,27);P('barrel_red',41.2,0,26.7);P('rack',26.5,0,16.75,0);P('crate',24.4,0,18.6,.2);P('crate_s',24.5,1,18.6,.6);P('crate',33.6,0,26.4,.5);P('desk',36.4,0,16.7,0);P('box',36.2,.76,16.7,.3,{nonav:1});P('pallet',27.4,0,27.2,.1);P('pipe',25,3.0,17.2,0,{nonav:1});P('pipe',29,3.0,17.2,0,{nonav:1});P('ammo',28.6,0,17.4,.4,{ghost:1,pick:'ammo'});
  lamp(26,WH,22);lamp(34,WH,22,{on:false});lamp(40,WH,23);stairs(42.3,20,43.8,26,'-z',0,20);rail(42.2,20,42.2,26,1,F1);rail(42.2,26.05,44,26.05,0,F1);
  // --- piętro: mieszkania ---
  wall('x',0,27,44,F1,'brick',bk,wp,{open:[win(30,2),win(36,2),win(41.5,2)]});wall('x',6,21,27,F1,'brick',pl,wp);wall('x',6,27,44,F1,'brick',wp,wp,{open:[door(30.5),door(36.5),door(42.5)]});wall('z',33,0,6,F1,'drywall',wp,wpg,{open:[door(3.5)]});wall('z',39,0,6,F1,'drywall',wpg,wp,{open:[door(4.5)]});
  wall('z',44,0,6,F1,'brick',wp,bk,{open:[win(3,2)]});wall('z',44,6,16,F1,'brick',wp,bk,{open:[win(8.5,2),win(13,2)]});wall('z',44,16,28,F1,'brick',pl,bk,{open:[win(18,2),win(24,2)]});
  wall('z',28,6,16,F1,'wood',wd,wd,{open:[door(12.5)]});wall('z',34,6,16,F1,'drywall',pw,wp,{open:[door(8.5)]});wall('x',16,21,44,F1,'brick',wp,pl,{open:[door(25.5),door(38.76)]});wall('z',32,16,28,F1,'wood',wd,wd,{open:[door(22.5)]});wall('x',28,21,44,F1,'brick',pl,bk,{open:[win(25,2),win(30,2),win(36,2),win(41,2)]});
  P('counter',28.6,F1,.55,0);P('counter',29.6,F1,.55,0);P('counter',30.6,F1,.55,0);P('fridge',27.6,F1,5.4,Math.PI);P('table',30.4,F1,3.2,.1);P('chair',30.2,F1,2.3,3);P('chair',31.3,F1,3.3,1.5);P('chair',30.4,F1,4.1,.1);P('sofa',36,F1,5.3,Math.PI);P('tv',36,F1+.71,.6,0,{nonav:1});P('crate_s',36,F1,.6,0);P('table',36.2,F1,3.4,0);P('wardrobe',38.5,F1,1.2,-Math.PI/2);P('bed',42.6,F1,1,0);P('wardrobe',39.6,F1,1.3,Math.PI/2);P('chair',40.2,F1,5.3,.4);
  P('sofa',21.8,F1,8.2,Math.PI/2);P('table',24.2,F1,8.4,Math.PI/2);P('tv',27.5,F1,8.3,-Math.PI/2);P('bookshelf',23,F1,15.65,Math.PI);P('wardrobe',26.6,F1,15.5,Math.PI);P('bed',22.3,F1,13.2,Math.PI/2);P('radiator',30,F1+.02,6.22,0,{nonav:1});P('counter',33.6,F1,11,-Math.PI/2);P('counter',33.6,F1,12,-Math.PI/2);P('fridge',33.5,F1,13.2,-Math.PI/2);P('table',30.8,F1,13.6,.4);P('chair',30.2,F1,12.6,2.8);P('chair',31.7,F1,14.1,1.2);
  P('sandbags',36.2,F1,9.4,Math.PI/2);P('desk',40,F1,9.6,Math.PI);P('monitor',39.8,F1+.75,9.7,Math.PI);P('office_chair',40,F1,10.7,.2);P('crate',42.8,F1,14.8,.2);P('crate',42.6,F1+1,14.8,.5);P('crate_s',35.2,F1,14.9,.3);P('bookshelf',38,F1,15.65,Math.PI);P('cabinet',35.4,F1,6.5,0);
  P('sofa',29.4,F1,16.8,0);P('table',29.2,F1,19,0);P('crate',23,F1,25.8,.2);P('crate_s',23,F1+1,25.7,.5);P('chair',28.4,F1,26.4,2);P('barrel',22,F1,17.2);P('box_l',30.8,F1,27,.3);P('crate',34,F1,26.4,.1);P('crate',35.1,F1,26.8,.4);P('barrel_red',40.6,F1,17.3);P('rack',36,F1,17.2,0,{});P('sandbags',38.4,F1,23.4,Math.PI/2);
  lamp(30,RF,3);lamp(36,RF,3,{on:false});lamp(41.5,RF,3);lamp(24.5,RF,11);lamp(31,RF,11,{c:[.75,.9,1]});lamp(39,RF,11);lamp(26,RF,18,{});lamp(29.5,RF,25,{on:false});lamp(37,RF,22);
  // --- podwórze ---
  for(const[t,x,z,r]of[['container',-6.6,3,Math.PI/2],['container',-7,23.5,Math.PI/2+.05],['container',10,33.6,.03],['container',49.4,8,Math.PI/2],['jersey',-1.1,9.2,1.5],['jersey',-1.1,14.8,1.62],['jersey',26,30.3,.1],['jersey',34,32.4,-.2],['jersey',48.6,16.4,.2],['sandbags',-1,19.6,1.57],['sandbags',18.6,30,.1],['sandbags',41.4,31.6,0],['car_b',20.6,36.7,.03],['car',50,25,1.2],['car',2.6,-9.9,.04],['streetlamp',-1.6,-1.6,-.8],['streetlamp',45.8,30,2.4],['streetlamp',-1.8,29.6,.8],['streetlamp',46,-1.8,-2.4],['fence',4,-6,.1],['fence',7.1,-5.9,-.04],['fence',28,-5,0],['fence',31.1,-5,.06],['fence',47.6,20,1.6],['jersey',14,-5,.1],['jersey',36,-6.4,.5]])P(t,x,0,z,r);
  for(const[t,x,z,r]of[['pallet',-4,27,.3],['crate',-4.6,1,.4],['crate',-4.4,17.6,.2],['barrel',-1.2,7.4,0],['barrel_red',-1.1,16.4,0],['barrel_red',14.8,31.4,0],['barrel',15.4,31.9,0],['crate',30.8,34,.3],['crate',31.9,34.2,.1],['crate_s',31.2,33.2,.7],['pallet',44.8+1.4,13,.2],['barrel_red',46.4,22.4,0],['crate',47,-5,.5],['box_l',2.2,-1.6,.3],['barrel',23,-1.4,0]])P(t,x,0,z,r);
  // --- wyposażenie do zebrania ---
  w.pickups=[];for(const[k,x,y,z]of[['medkit',16.8,0,1.4],['ammo',8,F1,26.8],['medkit',24.6,F1,7],['ammo',42.8,F1,12.2],['medkit',43,0,10],['ammo',33.6,0,3.6],['medkit',33,F1,25],['ammo',19,0,.9],['ammo',-5.6,0,8.4],['medkit',21.8,F1,27],['ammo',46.6,0,28]])w.pickups.push({k,p:P(k,x,y,z,R()*6,{ghost:1,nonav:1,fixed:1}),x,y,z,t:0});w.pickups.push({k:'ammo',p:w.props.find(p=>p.o.pick),x:28.6,y:0,z:17.4,t:0});
  w.objectives=sv.map((p,i)=>({p,name:["Node A: warehouse mezzanine","Node B: server room on the ground floor","Node C: apartment upstairs"][i],done:false}));w.extract={x:50.5,y:0,z:34.5};
  // punkty pojawiania się wrogów: strefa startowa i posiłki
  w.spawns=[[8,0,14.2],[15.5,0,5],[3,F1,24.6],[13,F1,24],[19.6,0,13],[19.6,F1,8],[24,0,10],[30,0,13],[36,0,9.5],[41,0,13],[40,0,2.5],[30,0,4.6],[25,0,20.6],[33.5,0,20],[40,0,18],[30,F1,2],[36,F1,1.8],[42,F1,4],[25,F1,10],[31,F1,9],[37,F1,8],[41.5,F1,12.4],[28.6,F1,22.4],[37,F1,20],[34,F1,22],[25,F1,18]];w.reinf=[[52,0,36],[52,0,-7],[24,0,-8],[8,0,37],[34,0,37]];
  for(const p of w.panels)if(!p.group&&p.ax!=='y'){const m=p.ax==='x'?p.o[2]:p.o[0];if(m<.3||m>(p.ax==='x'?27.7:43.7))p.outer=1}
}
