// Mapy Apokalipsy: baza wojskowa i szpital.
import {F1,WH,RF} from './mapkit.js';
import {zkit,zdef,skyN,P2,PI} from './mapz.js';
const N1={nocol:1,novox:1,nonav:1};
// ---------------------------------------------------------------- Baza wojskowa
function buildBaza(w,nav){
  const K=zkit(w,nav,{seed:733,lc:[1,.94,.82],dt:[.8,.9,.75]},[88,64]),{f,S,P,fl,house,wal,pas,gun,perk,box,gen,sp,vent,cable,big,coll,glow,lamp,strip,R}=K,Z=w.zom;
  const co=f('corrugated',[.50,.56,.42]),co2=f('corrugated',[.80,.82,.74]),cc=f('concrete',[.86,.88,.80]),cd=f('concrete',[.62,.66,.58]),ci=f('plaster',[.84,.90,.80]),lm=f('lamperia'),tl=f('tile',[.86,.95,.92]),bk=f('brick',[.80,.78,.66]);
  S(0,-.6,0,88,0,64,'asphalt',{nonav:1,t:[1.05,1.0,.9]});S(-150,-.5,-150,238,-.08,214,'ground',{nocol:1,novox:1,nonav:1,t:[.80,.72,.54]});K.edge([.62,.62,.52]);
  // --- hangar: samolot, antresola warsztatu ---
  house({x0:8,z0:8,x1:34,z1:28,n:2,m:'metal',out:co,inn:co2,um:'metal',uo:co,ui:co2,roof:'metal',up:'concrete',ceil:'concrete',half:[8,8,13.4,28],st:[11.6,11,13,17,'z'],win_:0,bw:[['w',22],['n',18],['n',28],['s',30]],d:[['s',21,4.4,0],['e',20,1.6,0]],cols:[[13.4,19],[13.4,19,1]],lamps:[[10.6,10],[10.6,24],[18,13,1,{p:4.6}],[27,13,1,{p:4.6}],[18,23,1,{p:4.6}],[27,23,1,{p:4.6}],[10.6,20,1]]});strip(8,8,34,28,RF+.2,[1.4,1.0,.16],.3);vent('z',8,25.6,1);
  pas('x',21,28,4.4,1000,"parade ground");pas('z',34,20,1.6,750,"passage");
  big('szturm',23.6,.98,17.4,.42,.86);coll(19.4,.5,15.6,28.4,2.6,19.2);K.fit([8,8,34,28],[['rack',.8,4,P2],['rack',.8,6,P2],['desk',1.2,13.2,P2],['monitor',1.2,13.2,P2,.75],['crate',24,2,.3],['crate',25,2.6,.8],['barrel_red',24.8,17.6,0],['barrel',23.8,18.6,0],['tyres',8.2,18.8,0],['bomby',10,1.6,0],['pallet',8.6,8,.2],['cabinet',4.8,.7,0]]);K.fit([8,8,34,28],[['desk',1.2,3,P2],['cabinet',.6,17,P2],['ammo',2,19,.3],['prycza',1.2,14.4,P2]],1);
  // --- bunkier: zbrojownia, sypialnia, laboratorium, a za grodzią ukryta część ---
  house({x0:38,z0:8,x1:80,z1:28,m:'concrete',out:cd,inn:ci,rt:'concrete',floor:'concrete',win_:0,par:.7,bw:[['n',43],['n',54],['n',62]],d:[['w',18,1.6,0],['s',45,1.6,0],['s',58,1.8,0]],rooms:[['z',51,8,28,0,[[13,1.6,0],[23.6,1.6,0]],'concrete',ci,lm],['x',18.6,51,66,0,[[55,1.6,0]],'concrete',tl,lm],['z',66,8,28,0,[[23,1.8,0]],'concrete',tl,tl],['x',18,38,46,0,[],'drywall',ci,ci]],lamps:[[44,13],[44,24],[56,13],[62,13],[56,24],[62,24],[73,12,0,{c:[.55,1,.8],p:3}],[73,23,0,{c:[1,.4,.3],p:2.4}]],cols:[[46,18]]});strip(38,8,80,28,F1-.05,[.9,.8,.2],.26);
  pas('z',38,18,1.6,1000,"bunker");pas('x',45,28,1.6,1000,"bunker");pas('x',58,28,1.8,1250,"laboratory");pas('z',51,13,1.6,750,"laboratory",{h:2.5});pas('z',66,23,1.8,0,"bulkhead",{id:'tunel',hid:1,t2:"Bulkhead. You need a card and power"});
  K.fit([38,8,51,28],[['prycza',1.3,1.2,0],['prycza',4.6,1.2,0],['prycza',1.3,4,0],['cabinet',11.8,.7,0],['wardrobe',9.8,.7,0],['rack',12.2,18,-P2],['rack',12.2,16,-P2],['ammo',2,17.6,.4],['ammo',3.2,18.2,.1],['crate',1.4,14.6,.2],['bomby',5,14,P2],['table',6.6,6.4,.2]]);
  K.fit([51,8,66,28],[['stol_op',4,4.4,0],['lampa_op',5.4,3.4,0],['regal_sk',1.6,.8,0],['regal_sk',3.2,.8,0],['desk',9.4,1.2,0],['monitor',9.4,1.2,0,.75],['server',12,.8,0],['server',13.2,.8,0],['komora',14,5.6,-P2],['nosze',2,8.4,.2],['desk',13.6,16.4,-P2],['cabinet',.7,18.4,P2],['sofa',9,19,PI]]);
  K.fit([66,8,80,28],[['komora',2,1.4,0],['komora',5,1.4,0],['komora',8,1.4,0],['beczka_ra',12.6,3,0],['beczka_ra',12.8,4.2,0],['server',13.2,9,-P2],['server',13.2,10.4,-P2],['sterownia',7,10.6,0],['regal_sk',1.6,18.8,PI],['kroplowka',11.4,18.6,0]]);
  w.signs.push({t:"CONTAMINATED ZONE",x:58,y:2.95,z:28.2,w:4.6,h:.5,ry:0,c:[4,2.6,.3]});
  // --- koszary ---
  house({x0:8,z0:42,x1:30,z1:56,n:2,m:'brick',out:bk,uo:bk,inn:ci,ui:ci,up:'planks',floor:'tile',win_:0,bw:[['w',49],['s',14],['s',25]],wn:[['n',13,0],['n',12,1],['n',19,1],['n',26,1],['s',14,1],['s',22,1],['e',46,1]],d:[['n',19,1.8,0],['e',48.6,1.6,0]],st:[27.4,44,28.8,50,'z'],rooms:[['z',17,42,56,0,[[50,1.6,0]],'drywall',ci,lm],['x',49,8,26.6,1,[[13,1.4,0],[22,1.4,0]],'drywall',ci,ci]],lamps:[[12.4,46],[12.4,53],[22,46],[22,53],[12,45.4,1],[21,45.4,1],[13,52.6,1],[23,52.6,1]]});strip(8,42,30,56,RF+.2,[.5,.6,.3],.24);
  pas('x',19,42,1.8,1000,"barracks");pas('z',30,48.6,1.6,1000,"barracks");
  K.fit([8,42,30,56],[['prycza',1.2,2,P2],['prycza',1.2,12.6,P2],['prycza',5.4,12.8,PI],['wardrobe',7.2,.7,0],['table',13,5.6,.1],['chair',12,5.6,1.5],['chair',14,5.7,-1.5],['table',13,9.4,.05],['fridge',10,13,PI],['counter',12,13.2,PI],['counter',13,13.2,PI]]);K.fit([8,42,30,56],[['prycza',1.2,2.2,P2],['prycza',5,1.2,0],['cabinet',9,.7,0],['desk',14,1.2,0],['prycza',2,12.6,PI],['prycza',6,12.6,PI],['wardrobe',11.4,13.2,PI],['bookshelf',18,13.3,PI]],1);
  // --- magazyn z kuźnią ---
  house({x0:60,z0:42,x1:80,z1:56,m:'metal',out:co,inn:co2,rt:'concrete',floor:'concrete',win_:0,bw:[['e',49],['s',66],['s',75]],d:[['n',70,3,0],['w',49,1.6,0]],lamps:[[65,46],[75,46],[65,52],[75,52]],cols:[[70,49]]});strip(60,42,80,56,F1-.05,[1.4,1.0,.16],.24);
  pas('x',70,42,3,1250,"warehouse");pas('z',60,49,1.6,1000,"warehouse");K.fit([60,42,80,56],[['rack',3,1.2,0],['rack',5,1.2,0],['crate',1.4,12.4,.2],['crate',2.6,12.8,.7],['crate_s',2,12.6,.4,.8],['bomby',16.6,11.6,0],['pallet',12.6,10.8,.3],['barrel',18.8,8.4,0],['ammo',17.6,2,.3]]);
  // --- mury i ogrodzenia ---
  wal('z',8,28,42,[33,38],1,'metal',co,co,2.8);wal('z',80,28,42,[32,38],-1,'metal',co,co,2.8);wal('x',8,34,38,[36],1,'concrete',cc,cc);wal('x',56,30,60,[36,45,54],-1,'metal',co,co,2.8);wal('x',42,30,60,[],1,'metal',co,co,2.8,[{k:'door',p:45,w:3,h:2.5,leaf:0}]);
  pas('x',45,42,3,1000,'radar',{h:2.6});
  // --- plac i radar ---
  fl(8,28,80,42,'concrete',[.80,.80,.70],.003);fl(30,42,60,56,'ground',[.74,.66,.48],.004);S(63,0,29.6,77.6,.012,40.6,'concrete',{t:[.58,.58,.54],...N1});for(const[a,b,c,d]of[[66,30.6,67,39.6],[73.6,30.6,74.6,39.6],[67,34.7,73.6,35.6]])S(a,.012,b,c,.02,d,'concrete',{t:[1.9,1.8,1.5],...N1});
  big('radar_b',46,0,51.2,0,.62);big('radar_a',46,0,51.2,.6,.62);coll(44.4,0,49.6,47.6,3,52.8);big('sam_b',30,0,33.6,.3,.85);big('sam_t',30,0,33.6,.9,.85);coll(28.2,0,32,31.8,1.8,35.2);
  K.decor([['sandbags',14,34,.1],['sandbags',15.8,34.2,-.1],['sandbags',38,37.4,P2],['sandbags',52,33,.2],['jersey',24,38.6,.1],['jersey',55,38.4,1.5],['container',60.6,31.2,P2],['cont_g',41.6,31.4,.1],['crate',36,24,.3],['crate',36.4,12,.6],['barrel_red',35.4,14,0],['barrel_red',49.6,40.4,0],['barrel',22,30.4,0],['pallet',26.6,40.6,.2],['bomby',55.6,29.8,0],['tyres',11,40.2,0],['crate',33.6,53.6,.2],['crate',34.8,53.2,.8],['ebox',56.6,42.5,0],['container',36.4,46.6,.05],['tyres',57.6,53.8,0],['car',18,30.8,.15]]);
  for(const[x,z,r]of[[10,29.6,-P2],[34,41,P2],[52,29.2,-P2],[60,41,P2],[78.6,29.6,-P2],[32,55,P2],[58.6,54.6,P2]])K.post(x,z,r,[1,.86,.62],4.4);cable([10,6.2,29.6],[52,6.2,29.2],1.1,.02);cable([34,6.2,41],[60,6.2,41],.9,.02);
  // --- sprzęt ---
  gun('smg',26,8.16,'s');gun('shotgun',33.84,24.6,'w');gun('rifle',38.16,24.6,'e');gun('lmg',44,8.16,'s');gun('sniper',12.6,42.16,'s',F1);gun('dmr',64,28.16,'s');gun('revolver',36.6,28.4,'s');
  perk('san',33.4,13,'w');perk('rece',65.4,25.4,'w');perk('zdr',47.2,27.4,'n');perk('nogi',79.4,46,'w');perk('sila',9,53.6,'e',F1);perk('oko',31,54.8,'e');perk('tarcza',62.2,8.6,'s');perk('trz',58.8,43.2,'w');
  box(30.4,8.7,'s');box(65,55.3,'n');box(56,8.8,'s');box(22,55.3,'n',F1);box(41,55.2,'n');Z.forge={x:73,y:0,z:55,r:PI};gen(15.6,8.8,'s');gen(61.2,53.4,'e');gen(9.2,45.6,'e');Z.ammo.push({x:28,y:0,z:28.16,r:0},{x:50.84,y:0,z:20,r:-P2});
  Z.traps.push({k:'prad',y:0,a:[36,29.4],b:[36,40.8],cost:1250,sw:{x:39.4,y:0,z:28.16,r:0}},{k:'ogien',r:[55,19.4,58.6,22.4],y:0,cost:1000,sw:{x:51.16,y:0,z:26.4,r:P2}},{k:'wieza',x:50,y:0,z:45.4,r:P2,cost:1500,sw:{x:52,y:0,z:42.2,r:0}},{k:'ostrza',x:67,y:0,z:46.6,cost:1000,sw:{x:73.4,y:0,z:42.16,r:0}});
  K.fire(12.6,31);K.fire(54,40.6);K.fire(38.6,54.6);
  sp([4,12],[4,22],[4,33],[4,38],[4,49],[4,58],[13,4],[20,4],[28,4],[36,4],[43,4],[54,4],[62,4],[74,4],[84,12],[84,24],[84,32],[84,38],[84,49],[84,58],[14,60],[25,60],[36,60],[45,60],[54,60],[66,60],[75,60],[20,37,'g'],[44,35,'g'],[57,34,'g'],[70,38,'g'],[36,20,'g'],[40,50,'g'],[52,48,'g'],[56,54,'g']);
  Z.q={t:"Quarantine",done:"The bulkhead is sealed forever",steps:[
    {k:'take',n:'dokument',t:"Find the commander's report",at:[[9.2,.82,21.2],[22,F1+.82,43.2],[60.4,.82,9.2],[9.2,F1+.82,11]],say:"“Switch emergency power on in this order: red, blue, green, yellow.”"},
    {k:'gens',t:"Start three generators"},
    {k:'seq',t:"Levers: red, blue, green, yellow",ord:[0,2,3,1],at:[[16.4,1.3,8.16,'s'],[76.6,1.3,42.16,'s'],[29.84,1.3,45,'w'],[57,1.3,42.2,'s']]},
    {k:'take',n:'karta',t:"Find the officer's card",at:[[19.4,F1+.2,54.6],[36.6,.2,9.4],[79,.2,54.8],[32,.2,43.4]]},
    {k:'use',n:'panel',at:[65.84,1.3,20.6,'w'],T:3,t:"Open the bulkhead in the laboratory",h:"Use the card",w:"Opening the bulkhead",open:'tunel',say:"The bulkhead is open. Nothing should ever come out of there"},
    {k:'take',n:'fiolka',t:"Take the sample from the sealed section",at:[[73,1.0,19.6]]},
    {k:'soul',n:'maszyna_x',at:[75.6,0,26,'n'],r:14,c:20,t:"Start the machine and kill zombies next to it"},
    {k:'boss',b:'bur',nm:"The Colonel",at:[46,35],t:"Defeat the Colonel"}],
    plates:[[11,F1,24.6],[20,F1,53.4],[34.6,0,44.6],[77,0,44.4]]};
  Z.lz=[70.4,35.1];Z.lzr=4.6;Z.radio={x:78.6,y:0,z:35,r:-P2};
  for(const[x,z,r,s]of[[-20,20,.4,1],[-26,48,1.2,1.2],[108,16,2,1.1],[112,44,.8,1.2],[30,-22,1.6,1.1],[64,-24,.2,1.2],[24,86,2.4,1.1],[60,88,1,1.2]])for(let i=0;i<4;i++)P('pine',x+(i%2)*7*s,0,z+(i>>1)*6*s,r+i,{nonav:1});
  big('radar_b',-34,0,34,0,1.6);big('radar_a',-34,0,34,2,1.6);
  K.pickups([['medkit',32.6,0,26.6],['ammo',9.4,0,27],['medkit',49.6,0,9.4],['medkit',28.4,0,43.4],['ammo',52.4,0,17.4],['medkit',61.4,0,44],['ammo',9.4,F1,55]]);w.objectives=[];w.extract={x:70,y:0,z:35};w.map.air='ash'}
// ---------------------------------------------------------------- Szpital
function buildSzpital(w,nav){
  const K=zkit(w,nav,{seed:757,lc:[.86,1,.96],dt:[.9,1,1]},[80,60]),{f,S,P,fl,house,wal,pas,gun,perk,box,gen,sp,vent,cable,big,coll,glow,lamp,strip,R}=K,Z=w.zom;
  const out=f('plaster',[.78,.80,.76]),ob=f('brick',[.70,.66,.64]),tl=f('tile',[.86,1.0,.96]),ci=f('plaster',[.90,.98,.92]),lm=f('lamperia',[.9,1.05,1.0]),cc=f('concrete',[.86,.90,.92]);
  S(0,-.6,0,80,0,60,'asphalt',{nonav:1,t:[.90,.92,.96]});S(-140,-.5,-140,220,-.08,200,'asphalt',{nocol:1,novox:1,nonav:1,t:[.56,.58,.62]});K.edge([.52,.54,.56]);
  // --- skrzydło południowe: izba przyjęć, rejestracja, pracownia ---
  house({x0:8,z0:38,x1:72,z1:52,m:'brick',out:ob,inn:ci,rt:'concrete',floor:'tile',win_:0,par:.8,bw:[['s',12.6],['s',23.6],['w',45],['s',38],['s',55],['s',66],['e',45]],wn:[['s',32,0,2.2],['s',44,0,2.2],['n',30.6,0,2],['n',47,0,2]],d:[['n',17,1.8,0],['n',39,2.6,0],['n',63,1.8,0]],rooms:[['z',28,38,52,0,[[45,2,0]],'brick',ci,lm],['z',50,38,52,0,[[45,2,0]],'brick',lm,tl],['x',46,8,20,0,[[13,1.4,0]],'drywall',tl,ci],['z',61,38,52,0,[[41.4,1.6,0],[49.6,1.6,0]],'drywall',tl,tl]],lamps:[[13,42],[13,49],[24,42],[24,49],[33,45],[45,45],[55,42],[55,49],[67,42],[67,49]],cols:[[39,45]]});strip(8,38,72,52,F1+.55,[.24,1.0,.95],.3);
  pas('z',28,45,2,750,"front desk");pas('z',50,45,2,1000,"lab");pas('x',17,37.85,1.8,1000,"ward");pas('x',39,38,2.6,750,"courtyard");pas('x',63,37.85,1.8,1250,"operating theater");
  K.fit([8,38,28,52],[['nosze',4,2.2,0],['nosze',8,2.4,P2],['kroplowka',5.6,1.6,0],['parawan',6.2,3.8,P2],['counter',18.6,8,-P2],['counter',18.6,9,-P2],['bench',13.6,13,PI],['bench',17,13,PI],['bench',2.6,13,PI],['cabinet',.7,2,P2],['regal_sk',10.6,.8,0],['automat',11.4,9,-P2]]);
  K.fit([28,38,50,52],[['counter',6,6,P2],['counter',6,7,P2],['counter',6,8,P2],['desk',8,7,-P2],['monitor',8,7,-P2,.75],['office_chair',9.4,7,1.2],['bookshelf',2.4,13.4,PI],['bench',16,13,PI],['sofa',19.6,13,PI],['table',19.6,10.8,.1],['automat',.8,11.4,P2],['tv',21.4,4,-P2]]);
  K.fit([50,38,72,52],[['server',1.6,.8,0],['server',2.8,.8,0],['desk',5.6,1.1,0],['monitor',5.6,1.1,0,.75],['nosze',8.4,8.6,.3],['regal_sk',10.2,3,-P2],['stol_op',16.6,4.4,P2],['lampa_op',18.6,3.4,0],['regal_sk',20.8,8,-P2],['cabinet',12.2,12.6,P2],['kroplowka',18.4,6.6,0]]);
  w.signs.push({t:"HOSPITAL",x:39,y:4.2,z:52.22,w:7,h:1.1,ry:0,c:[4,.7,.6]},{t:"ADMISSIONS",x:17,y:2.95,z:38.22,w:3.2,h:.5,ry:0,c:[.6,3.4,3]},{t:'BLOK OPERACYJNY',x:63,y:2.95,z:38.22,w:3.6,h:.5,ry:0,c:[3.6,.8,.6]});
  // --- oddział: sale chorych na dole, na piętrze izolatki ---
  house({x0:8,z0:8,x1:26,z1:37.7,n:2,m:'brick',out:ob,uo:out,inn:lm,ui:ci,up:'tile',floor:'tile',win_:0,bw:[['w',14],['w',28],['n',19]],wn:[['w',14,1],['w',22,1],['w',30,1],['e',14,1],['e',30,1],['n',14,1],['e',12,0]],d:[['s',17,1.8,0],['e',24,1.8,0]],st:[23.4,28,24.8,34,'z'],rooms:[['x',20,8,26,0,[[17,1.6,0]],'drywall',lm,ci],['z',16.4,8,20,0,[[16,1.4,0]],'drywall',ci,ci],['x',18,8,26,1,[[12,1.2,0],[22,1.2,0]],'drywall',ci,ci],['x',27,8,23,1,[[14,1.4,0]],'drywall',ci,tl],['z',17,8,18,1,[],'drywall',ci,ci]],lamps:[[12,12],[21,12],[13,24],[21,24],[13,33],[12,12,1],[21,12,1],[16,22.4,1],[14,32,1]]});strip(8,8,26,37.7,RF+.2,[.24,1.0,.95],.24);
  pas('z',26,24,1.8,1000,"courtyard");
  K.fit([8,8,26,37.7],[['bed',1.4,2,0],['bed',5,2,0],['kroplowka',3.2,1.4,0],['parawan',3.4,4.4,P2],['bed',10,2,0],['bed',13.4,2,0],['parawan',11.8,3.6,P2],['nosze',3,16,.2],['nosze',11,17.6,P2],['kroplowka',12.6,16.4,0],['cabinet',.7,24,P2],['counter',2.6,28.6,PI],['counter',3.6,28.6,PI],['desk',7,28.4,PI],['bench',15.6,14.6,0]]);
  K.fit([8,8,26,37.7],[['bed',1.4,2,0],['kroplowka',3,1.4,0],['wardrobe',6.4,.8,0],['bed',11,2,0],['parawan',13,3.6,P2],['nosze',5,14.4,P2],['stol_op',4.4,24.4,0],['lampa_op',6.2,23.6,0],['regal_sk',1,21,P2],['regal_sk',9,29,PI]],1);
  // --- blok operacyjny i kostnica; za ścianą chłodni tajne laboratorium ---
  house({x0:54,z0:8,x1:72,z1:37.7,m:'concrete',out,inn:tl,rt:'concrete',floor:'tile',win_:0,bw:[['e',22],['e',32]],d:[['s',63,1.8,0],['w',26,1.8,0]],rooms:[['x',17,54,72,0,[[58,1.8,0]],'concrete',cc,tl],['x',27.6,54,72,0,[[60,1.8,0]],'drywall',tl,tl],['z',64,17,27.6,0,[[20,1.6,0]],'drywall',tl,tl]],lamps:[[59,22],[68,22],[58,33],[67,33],[59,12,0,{c:[.5,1,.7],p:2.4}],[67,12,0,{c:[.5,1,.7],p:2.6}]]});
  pas('z',54,26,1.8,1000,"courtyard");pas('x',58,17,1.8,0,"cold storage",{id:'tunel',hid:1,t2:"The lock only responds to blood samples"});
  K.fit([54,8,72,37.7],[['stol_op',4.4,24.4,0],['lampa_op',6.2,23.4,0],['stol_op',13,24.6,0],['lampa_op',14.8,23.6,0],['regal_sk',17,28,-P2],['kroplowka',2.4,23,0],['nosze',5,14.6,0],['nosze',2,12,P2],['cabinet',9.2,10,-P2],['fridge',12,9.8,0],['fridge',13,9.8,0],['fridge',14,9.8,0],['nosze',15.4,16,P2],['komora',9,1.4,0],['komora',12,1.4,0],['komora',15,1.4,0],['regal_sk',1,2.4,P2],['server',17.2,6,-P2],['beczka_ra',2,7.6,0]]);
  // --- dziedziniec: ogród z karetką ---
  wal('x',8,26.12,53.88,[31,40,49],1,'brick',ob,ob);fl(26,8,54,38,'ground',[.46,.56,.40],.003);for(const[a,b,c,d]of[[38,8,41,38],[26,22.6,54,25.4]])fl(a,b,c,d,'concrete',[.92,.94,.96],.006);
  for(let i=0;i<8;i++){const a=i*PI/4;K.beam([39.5+Math.cos(a)*2.7,.28,16+Math.sin(a)*2.7],[39.5+Math.cos(a+PI/4)*2.7,.28,16+Math.sin(a+PI/4)*2.7],.32,.58,'concrete',[1.1,1.1,1.12])}S(38.9,0,15.4,40.1,1.9,16.6,'concrete',{t:[1.05,1.05,1.08]});
  K.decor([['tree',30,13,.4],['tree',49.6,12.4,1.2],['tree',31,32.4,2],['tree',50.4,31.4,.6],['tree',45.4,19.6,1.6],['bench',34.6,16,P2],['bench',44.4,15,-P2],['bench',34,27,0],['car',47.4,28.4,P2+.2],['sandbags',36,34.4,.1],['sandbags',43.4,34.6,-.1],['jersey',30.4,24,1.5],['nosze',42.6,30.4,.8],['barrel_red',52.6,36.4,0],['crate',28,9.6,.3],['crate',29.1,9.8,.8],['pallet',52,9.8,.2]]);
  for(const[x,z,r]of[[37,10,0],[42,24,PI],[37,36,0],[28,26.4,-P2],[52,21.6,P2]])K.post(x,z,r,[.80,.95,1],4.4);
  // --- sprzęt ---
  gun('shotgun',27.84,41,'w');gun('smg',36,38.16,'s');gun('revolver',22,38.16,'s');gun('rifle',50.16,41,'e');gun('dmr',8.16,18,'e',F1);gun('lmg',68,37.54,'n');gun('sniper',53.84,20,'w');
  perk('san',9,51.2,'n');perk('rece',49.4,40,'w');perk('zdr',22,8.6,'s',F1);perk('nogi',26.6,29,'e');perk('sila',71.4,36,'w');perk('oko',55,28.4,'s');perk('tarcza',9,21,'s');perk('trz',53.4,14,'w');
  box(26,51.3,'n');box(41,51.3,'n');box(20,37,'n');box(68,17.9,'s');box(33,37.2,'n');Z.forge={x:55.6,y:0,z:51,r:PI};gen(71,40,'w');gen(9.2,34,'e',F1);gen(47,8.9,'s');Z.ammo.push({x:47.6,y:0,z:38.16,r:0},{x:26.16,y:0,z:20,r:P2});
  Z.traps.push({k:'prad',y:0,a:[46.6,39],b:[46.6,51],cost:1000,sw:{x:42.4,y:0,z:38.16,r:0}},{k:'ogien',r:[18,21.6,21.4,25],y:0,cost:1000,sw:{x:15,y:0,z:20.1,r:0}},{k:'ostrza',x:39.5,y:0,z:28.6,cost:1000,sw:{x:43,y:0,z:37.84,r:PI}},{k:'wieza',x:59,y:0,z:35.4,r:0,cost:1500,sw:{x:56.6,y:0,z:37.54,r:PI}});
  K.fire(29,20.4);K.fire(50.6,25.8);
  sp([4,12],[4,20],[4,28],[4,45],[4,55],[12,4],[19,4],[31,4],[40,4],[49,4],[62,4],[12.6,56],[23.6,56],[38,56],[55,56],[66,56],[76,12],[76,22],[76,32],[76,45],[76,55],[33,12,'g'],[46,33,'g'],[32,29,'g'],[47,15,'g'],[36,21,'g'],[14,50,'g'],[30,47,'g']);
  Z.q={t:"Closed ward",done:"Shift over",steps:[
    {k:'take',n:'dokument',t:"Find the chart of patient number one",at:[[36,.95,45],[10.4,F1+.82,36.2],[9.6,.95,36.6],[55.6,.82,39.1]],say:"“The patient has not breathed for nine days. She still signs the duty roster.”"},
    {k:'take',n:'fiolka',c:4,t:"Collect four blood samples",at:[[25,.2,9.4],[9.4,F1+.2,9.4],[70.6,.2,28.6],[31,.2,51],[27.4,.2,36.4],[52.8,.2,12],[62.6,.2,51.2]]},
    {k:'gens',t:"Start three generators"},
    {k:'use',n:'panel',at:[60.4,1.3,17.16,'s'],T:3,t:"Open the cold storage in the operating theater",h:"Put the samples into the lock",w:"The lock is testing the samples",open:'tunel',say:"Cold storage is open. Someone is humming inside"},
    {k:'soul',n:'maszyna_x',at:[66.6,0,15.4,'n'],r:13,c:20,t:"Start the machine and kill zombies next to it"},
    {k:'boss',b:'mat',nm:"Sister Clara",at:[40,31],t:"Defeat Sister Clara"}],
    plates:[[11.4,F1,16],[14,F1,34.6],[68,0,50.4],[52.6,0,28]]};
  Z.lz=[40,21.4];Z.lzr=4.6;Z.radio={x:27,y:0,z:14,r:P2};
  for(const[n,x,z,r,s]of[['blok',-18,16,0,1],['blok2',-20,46,0,1],['blok',20,-18,P2,1],['blok2',58,-19,0,1],['blok2',99,16,0,1.05],['blok',100,46,P2,1],['blok',16,80,P2,1],['blok2',44,79,0,1],['blok',68,80,0,1.05],['drapacz_b',-60,10,0,.8],['drapacz_a',130,40,0,.8]])big(n,x,0,z,r,s);
  K.pickups([['medkit',10,0,39.4],['ammo',26.6,0,39.4],['medkit',48.6,0,51],['medkit',25,F1,9.4],['ammo',62.6,0,36.6],['medkit',71,0,18.4],['ammo',28,0,31]]);w.objectives=[];w.extract={x:40,y:0,z:22};w.map.air='none'}
zdef('zbaza',{t:"Military base",n:"Base",d:"A hangar, a bunker with a laboratory, barracks and a radar. The most open space.",night:0,b:{x0:0,x1:88,z0:0,z1:64},lay:['asphalt','steel'],pk:['zom','baza','air'],build:buildBaza,models:['zolnierz','zolnierz','robol','cywil'],mid:[44,0,35],spawn:{x:21,y:0,z:25,yaw:0},wave:{x:21,y:0,z:25,yaw:0},lob:{x:46,z:35,yaw:.9,cam:.4},crate:{x:46,z:35,yaw:.9,cam:.4},prev:[[44,2,35],[60,3,30]],
  env:{al:16,sun:[-.72,.24,.46],col:[3.3,1.75,.80],lo:[.40,.32,.24],hi:[.22,.22,.24],gl:[.7,.42,.2],gr:[.12,.10,.07]},sky:{kH:[.72,.42,.20],kZ:[.10,.11,.14],kG:[1.1,.55,.20],kC:[.62,.42,.28],kD:[.22,.18,.16],kS:[.26,.17,.10],kP:[.60,.6,.9,.1],kF:[.42,.28,.16,2.0],kV:.12},ex:{k:.9}});
zdef('zszpital',{t:"St. Lazarus Hospital",n:"Hospital",d:"Cramped wards, an operating theater and a courtyard with nowhere to hide.",b:{x0:0,x1:80,z0:0,z1:60},lay:['asphalt','steel'],pk:['zom','metro','noc'],build:buildSzpital,models:['pacjent','pacjent','lekarz','lekarz','cywil'],mid:[40,0,31],spawn:{x:18,y:0,z:47,yaw:P2},wave:{x:18,y:0,z:47,yaw:P2},lob:{x:36,z:30,yaw:.9,cam:.4},crate:{x:36,z:30,yaw:.9,cam:.4},prev:[[38,2,30],[52,3,20]],
  env:{...skyN.env,col:[.40,.60,.66],lo:[.10,.125,.140]},sky:{...skyN.sky,kH:[.085,.115,.130],kF:[.042,.060,.068,2.2]}});
