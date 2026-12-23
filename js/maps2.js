// Mapy z interakcjami: Księżyc (słaba grawitacja, skafandry, laser na wieży).
import * as THREE from 'three';
import {kit,F1,WH,RF} from './mapkit.js';
const P2=Math.PI/2,PI=Math.PI;
const fit=(P,[x0,z0,x1,z1],lv,l)=>{for(const[t,dx,dz,r=0,y=0]of l)P(t,dx<0?x1+dx:x0+dx,lv*F1+y,dz<0?z1+dz:z0+dz,r,y?{nonav:1}:undefined)};

// ---------------------------------------------------------------- Księżyc: baza w kraterze, wieża z laserem pośrodku
function buildKsiezyc(w,nav){
  const K=kit(w,nav,{seed:83,ct:[1.35,1.36,1.38],cl:'steel',frame:'steel',fc:[1.2,.52,.14],leaf:'steel',gate:'steel',lc:[.86,.96,1.08],dt:[1.45,.62,.16]}),{f,S,P,fl,house,cliff,ramp,beam,steps,lamp,pickups,goals,R,big,coll,glow,crater,terr,devs,NOI}=K;w.statics=[];
  const wh=f('steel',[1.22,1.23,1.26]),gr=f('steel',[.82,.85,.91]),inn=f('steel',[1.32,1.33,1.35]),in2=f('steel',[.92,1.04,1.20]),or=f('steel',[1.30,.52,.13]),T=[1.12,1.12,1.14],D=[.30,.31,.34];
  S(0,-.6,0,84,0,66,'moon',{nonav:1,t:T});S(-190,-.5,-190,274,-.08,256,'moon',{nocol:1,novox:1,nonav:1,t:[.98,.98,1.0]});
  for(const[s,a,b,c]of[['n',0,84,3],['s',0,84,63],['w',0,66,3],['e',0,66,81]])cliff(s,a,b,c,7.5,{lay:'moon',top:'moon',t:[1.05,1.05,1.07]});
  for(const c of[[[42,20,-1],[46,24,1]],[[42,20,67],[46,24,1]],[[-1,20,33],[1,24,36]],[[85,20,33],[1,24,36]],[[42,38,33],[46,.5,37]]])w.addCol(c,{t:'s',lay:'rock'});
  const M={m:'metal',out:wh,inn,uo:wh,ui:inn,skin:['steel','steel',[1.15,1.16,1.2]],roof:'concrete',rt:'steel',floor:'steel',ft:[.72,.74,.78],up:'steel',ceil:'steel',gc:[1.16,1.18,1.22],step:4.2,ww:1.4};
  const strip=(a,b,c,d,y=3.18)=>K.strip(a,b,c,d,y,[1.30,.52,.13]);
  // --- moduł mieszkalny ---
  house({...M,x0:10,z0:8,x1:24,z1:20,n:2,st:[11,8.6,12.4,14.6,'z'],d:[['s',18,1.6,0],['e',13.7,1.4,0],['w',17.6,1,'metal'],['n',20,1,'metal',0]],rooms:[['z',16.4,8,16,0,[[14.6]],'drywall',inn,in2],['x',16,10,16.4,1,[[14.6]],'drywall',inn,in2],['z',18,8,20,1,[[10.4],[17.8]],'drywall',inn,in2]],lamps:[[13.6,18],[20.2,12],[20.6,18],[14.4,12,1],[14,18,1],[21,11,1],[21,17,1]]});strip(10,8,24,20);
  fit(P,[10,8,24,20],0,[['sofa',9.6,-.8,PI],['table',9.6,-2.6,.1],['chair',8.6,-2.7,1.5],['counter',9,1.0,0],['counter',10,1.0,0],['fridge',11.2,.7,0],['box_t',-.7,-.8,.3],['tv',12.6,9.2,-P2],['o2',4.6,.7,0]]);fit(P,[10,8,24,20],1,[['bed',-1.4,1.2,0],['bed',-1.4,3.6,0],['wardrobe',9,.6,0],['desk',2,-1,PI],['monitor',2,-1,PI,.75],['office_chair',2,-2.1,.3],['bed',-1.4,-1.2,PI],['cabinet',-.6,-3.4,-P2],['box_s',5,4,.3]]);
  // --- szklarnia ---
  house({...M,x0:32,z0:7,x1:46,z1:17,ww:2.2,step:3.4,d:[['w',13.7,1.4,0],['s',40,1.6,0],['e',10,1,'metal']],inn:f('steel',[1.18,1.32,1.18]),lamps:[[35.5,12],[40.5,12],[44,12]]});strip(32,7,46,17);
  for(const x of[34.6,37.4,43.2])for(const z of[8.6,10.4])P('hydro',x,0,z,0);P('hydro',43.4,0,15.4,0);P('hydro',34.4,0,16,0);fit(P,[32,7,46,17],0,[['table',4.8,5.8,.2],['box_t',5.4,-1,.6],['o2',-1,4.6,P2]]);
  // --- łącznik mieszkalny – szklarnia ---
  for(const z of[12.4,15]){S(24.06,0,z-.1,31.94,.9,z+.1,'steel',{t:[1.22,1.23,1.26]});S(24.06,2.1,z-.1,31.94,2.9,z+.1,'steel',{t:[1.22,1.23,1.26],nonav:1});for(const x of[24.2,26.8,29.4,31.8])S(x-.14,.9,z-.12,x+.14,2.1,z+.12,'steel',{t:[1.55,.6,.14]})}S(24.06,2.9,12.3,31.94,3.05,15.1,'steel',{t:[1.16,1.18,1.22],nonav:1});fl(24.1,12.5,31.9,14.9,'steel',[.72,.74,.78]);glow(28,2.86,13.7,5,.03,.16,[3.4,3.7,4.2]);
  // --- hala reaktora ---
  house({...M,x0:56,z0:8,x1:76,z1:24,n:2,out:gr,uo:gr,half:[56,8,64,24],st:[61.8,10,63.2,16,'z'],d:[['s',70,5,'gate'],['w',20,1.4,0],['e',13,1,'metal'],['n',60,1,'metal']],rooms:[['x',17,56,64,1,[[62.4]],'drywall',inn,in2]],lamps:[[59.4,12],[59.4,21],[59.6,12,1],[59.6,21,1]]});strip(56,8,76,24,RF+.2);
  big('reactor',70,0,14.6);coll(68.4,0,13,71.6,3,16.2,{lay:'metal'});for(let i=0;i<8;i++){const a=i*PI/4;glow(70+Math.cos(a)*.62,1.52,14.6+Math.sin(a)*.62,.22,1.72,.22,[.5,3.4,7],0,-a)}for(const g of w.glows)g.keep=1;lamp(70,WH+.1,14.6,{p:4.6,c:[.35,.75,1]});for(const[x,z]of[[66.4,10],[74,20],[66.4,21]])lamp(x,RF,z,{p:3});
  for(const[a,b]of[[[71.9,.25,14.6],[75.6,.25,14.6]],[[70,.25,12.6],[70,.25,8.4]]])beam(a,b,.34,.34,'steel',[1.5,.62,.16],0);fit(P,[56,8,76,24],0,[['rack',.7,5,P2],['server',.7,9.4,P2],['box_s',3,14.8,.2],['box_s',4.2,14.6,.7],['o2',-.8,13,P2],['barrel',18.6,1,0],['box_t',9.4,14.6,.4],['desk',5,-1,PI]]);fit(P,[56,8,76,24],1,[['server',.7,2,P2],['server',.7,3.2,P2],['desk',2.2,-1.2,PI],['monitor',2.2,-1.2,PI,.75],['office_chair',2.2,-2.3,.2],['cabinet',.6,11,P2],['box_t',6.6,.8,.2],['sandbags',7.2,12.8,P2]]);
  // --- hangar łazików ---
  house({...M,x0:8,z0:42,x1:28,z1:56,n:2,uo:or,half:[8,42,15,56],st:[12.9,45,14.3,51,'z'],d:[['n',21.5,5,'gate'],['e',49,5,'gate'],['w',46,1,'metal'],['s',11,1,'metal']],lamps:[[11,45],[11,53],[11,45,1],[11,53,1],[19,46,1,{p:3.2}],[25,46,1,{p:3.2}],[19,53,1,{p:3.2}],[25,53,1,{p:3.2}]]});strip(8,42,28,56,RF+.2);
  fit(P,[8,42,28,56],0,[['rack',9,-.7,0],['rack',12.4,-.7,0],['box_s',2,2,.2],['box_s',2,-2.4,.8],['tyres',18.6,1.2,0],['barrel_red',-1,4,0],['barrel_red',-1.7,4.3,0],['box_t',4,12.4,.5],['cabinet',.6,8,P2],['pallet',14.6,8,.2]]);fit(P,[8,42,28,56],1,[['desk',2,1.2,0],['monitor',2,1.2,0,.75],['server',.7,4,P2],['bed',1.4,-1.2,PI],['box_s',5.4,-1.2,.2],['sandbags',6.3,2,P2]]);
  // --- centrum kontroli z konsolą lasera ---
  house({...M,x0:54,z0:42,x1:70,z1:54,n:2,ww:2.2,step:3.2,st:[67.8,44,69.2,50,'z'],d:[['w',52,1.4,0],['n',62,2,0],['e',52,1,'metal'],['s',57,1,'metal']],rooms:[['x',48,54,66,0,[[57.4],[64]],'drywall',inn,in2],['z',62,48,54,0,[],'drywall',in2,inn],['x',50.4,54,70,1,[[60],[68.4]],'drywall',inn,in2]],lamps:[[58,45],[64,45],[58,51],[65,51],[57,46,1],[63,46,1],[58,52.4,1],[66,52.4,1]]});strip(54,42,70,54);strip(54,42,70,54,RF+.2);
  fit(P,[54,42,70,54],0,[['desk',2,1.2,0],['monitor',2,1.2,0,.75],['desk',4.4,1.2,0],['monitor',4.4,1.2,0,.75],['office_chair',3,2.4,2.8],['server',.7,-1.4,P2],['server',4.4,-.7,PI],['sofa',10.6,-1,PI],['cabinet',7.4,6.7,0],['box_t',13,-1,.3]]);fit(P,[54,42,70,54],1,[['desk',5,1.2,0],['monitor',5,1.2,0,.75],['desk',7.4,1.2,0],['monitor',7.4,1.2,0,.75],['office_chair',6,2.4,2.9],['server',10.4,.7,0],['server',11.4,.7,0],['table',3,-2,.1],['chair',2,-2.1,1.5],['bookshelf',9,-.5,PI]]);
  devs([{k:'laser',at:[55.05,F1,46,P2],head:[40,12.4,31]}]);
  // --- wieża lasera ---
  S(36.6,0,27.6,43.4,.5,34.4,['concrete','concrete','steel','concrete','concrete','concrete'],{t:[1.1,1.1,1.12],nonav:1});nav.ramp(36.6,27.6,43.4,34.4,'f',.42,.42);for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]])beam([40+x*2.7,.4,31+z*2.7],[40+x*1.0,10.8,31+z*1.0],.42,.42,'steel',[1.16,1.18,1.22]);
  for(let k=0;k<4;k++){const y0=.8+k*2.5,y1=y0+2.5,h=y=>2.7-(y-.4)/10.4*1.7;for(const s of[1,-1]){beam([40-h(y0),y0,31+s*h(y0)],[40+h(y1),y1,31+s*h(y1)],.13,.13,'steel',[1.5,.62,.16],0);beam([40+s*h(y0),y0,31-h(y0)],[40+s*h(y1),y1,31+h(y1)],.13,.13,'steel',[1.5,.62,.16],0);beam([40-h(y1),y1,31+s*h(y1)],[40+h(y1),y1,31+s*h(y1)],.16,.16,'steel',D,0);beam([40+s*h(y1),y1,31-h(y1)],[40+s*h(y1),y1,31+h(y1)],.16,.16,'steel',D,0)}}
  S(38.6,10.7,29.6,41.4,11,32.4,'steel',{t:[1.2,1.22,1.25],nonav:1});S(39.3,.5,30.3,40.7,2.5,31.7,'steel',{t:[1.05,1.07,1.12]});for(const z of[30.28,31.72])glow(40,1.6,z,.8,.5,.02,[.3,2.6,1.9]);for(const[x,z]of[[38.55,29.55],[41.45,29.55],[38.55,32.45],[41.45,32.45]])glow(x,11.1,z,.12,.12,.12,[9,.7,.3]);
  // --- lądownik, kratery, kopce ---
  big('lander',63,0,33,.5);coll(61.1,1.2,31.1,64.9,4.7,34.9,{nonav:1});nav.boxes.push([61.4,.3,31.4,64.6,3,34.6]);for(let i=0;i<4;i++){const a=.5+PI/4+i*P2;coll(63+Math.cos(a)*2.9-.25,0,33-Math.sin(a)*2.9-.25,63+Math.cos(a)*2.9+.25,1.4,33-Math.sin(a)*2.9+.25,{novox:1})}
  crater(23.5,30.5,5.2,1.5,'moon',T,1);crater(47.5,51,4,1.25,'moon',T,2);crater(74,34.5,3.8,1.2,'moon',T,3);crater(50.5,25,2.6,.9,'moon',T,5);crater(9.5,32,2.8,.95,'moon',T,7);crater(36,42.5,2.8,.9,'moon',T,8);
  // --- pole paneli i anteny ---
  for(let i=0;i<4;i++)for(let k=0;k<2;k++)P('solar',34.4+i*4.3,0,57+k*3.2,0);P('dish',74.4,0,46,2.4);P('dish',74.6,0,50.6,2.6);P('dish',5.6,0,24.4,-.6);
  // --- moduły i skrzynie na placu ---
  for(const[t,x,z,r]of[['cont_w',30.6,23.4,.35],['cont_w',50.4,33.6,1.35],['cont_w',30,38.6,-.25],['cont_w',50.6,41.2,.12],['cont_w',46.2,20.4,.05],['cont_w',12.6,37.2,.1],['cont_w',76.4,28.4,P2],['cont_w',73.6,58,.1],['box_s',33.4,30,.3],['box_s',34.4,31.2,.9],['box_t',33.6,31,.2],['box_s',46.6,31.4,.2],['box_s',46.4,28,.7],['box_t',45.6,33.6,.1],['o2',37.4,24.4,.4],['o2',53,29.4,1.2],['o2',30.4,46.2,.2],['o2',18,24.4,.1],['box_s',18.6,34.6,.4],['box_s',58.4,38.6,.5],['box_t',59.4,38.2,.1],['box_s',66.8,28.2,.3],['box_s',42,45.8,.8],['box_s',43.2,46.4,.2],['jersey',26.6,40,.3],['jersey',54.4,27.2,1.3],['sandbags',20.6,22.6,0],['sandbags',66,39.4,.1],['sandbags',31,52.4,P2]])P(t,x,0,z,r);
  for(const[t,x,z,r]of[['rock_ma',6,14,.4],['rock_mc',30.6,4.6,.3],['rock_ma',50,6.4,2.2],['rock_mb',52.4,9,.2],['rock_ma',78.6,18.4,.8],['rock_mc',5.4,39.6,1.6],['rock_mb',7.6,26.8,2.2],['rock_ma',31.4,60.4,.7],['rock_mc',52.6,60.4,2.8],['rock_mb',56.6,58.4,.4],['rock_ma',66.4,60.6,1.9],['rock_mb',72,40.6,.6],['rock_ma',79,40.4,1.2],['rock_mb',33.8,47.4,2.5],['rock_mb',14.8,29.8,.9],['rock_ma',44.4,38.4,1.4],['rock_mb',56.6,33.6,2.6],['rock_mb',79,55,1.1],['rock_ma',5.6,58.6,.3],['rock_mb',22,60.4,1.8]])P(t,x,0,z,r);
  // światła przy wejściach
  for(const[x,z,y=2.75]of[[18,20.1],[40,17.1],[62,41.9],[21.5,41.9,3.2],[70,24.1,3.2]])glow(x,y,z,1.2,.07,.07,[4.4,4.7,5.2]);
  ramp(44,56.6,48,59.4,'-x',1.2,'moon',T);
  pickups([['medkit',22.6,0,9],['ammo',11.4,0,18.8],['medkit',11.4,F1,18.8],['ammo',45,0,8.4],['medkit',36,0,16],['ammo',75,0,22.8],['medkit',57,F1,9],['ammo',57.4,0,15.4],['ammo',9.4,0,55],['medkit',9.4,F1,43.2],['medkit',55.4,0,53],['ammo',69.2,F1,53],['medkit',23.5,0,30.5],['ammo',74,0,34.5],['medkit',47.5,0,51],['ammo',40,0,38]]);
  goals([[11,F1,19.2,P2,'Węzeł A: piętro modułu mieszkalnego'],[56.8,F1,16,P2,'Węzeł B: antresola reaktora'],[8.8,F1,48,P2,'Węzeł C: antresola hangaru']]);w.extract={x:77,y:0,z:61};
  w.map.air='none'}

export const MAPS2={
  ksiezyc:{t:'Księżyc',d:'Słaba grawitacja, łaziki z ckm-em, laser na wieży i meteoryty.',b:{x0:0,x1:84,z0:0,z1:66},lay:['moon','steel'],pk:1,space:1,suit:1,grav:.36,build:buildKsiezyc,mid:[40,0,33],spawn:{x:5,y:0,z:20,yaw:-P2-.4},wave:{x:44,y:0,z:36,yaw:0},lob:{x:47.6,z:35.6,yaw:-.7,cam:-1.0},crate:{x:47.6,z:35.6,yaw:-.7,cam:-1.0},prev:[[50,1.9,37.4],[40,4,29]],
    env:{al:10,sun:[-.56,.40,.46],col:[7.6,7.4,7.0],lo:[.055,.06,.08],hi:[.11,.13,.19],gl:[.35,.34,.31],gr:[.24,.24,.245]},sky:{kH:[.004,.0045,.006],kZ:[.0015,.002,.004],kG:[.10,.097,.088],kC:[0,0,0],kD:[0,0,0],kS:[.42,.42,.43],kP:[9,0,7,5],kF:[0,0,0,0],kE:[.62,.36,-.70,.155],kR:1,top:14},ex:{k:.80},clean:1,vt:[3.1,3.5,4.9],
    veh:[{k:'selene',x:27.4,z:20.8,yaw:P2},{k:'selene',x:33,z:35,yaw:P2},{k:'tytan',x:51,z:15,yaw:P2},{k:'selene',x:58,z:29,yaw:0}]}};
