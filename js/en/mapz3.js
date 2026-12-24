// Mapy Apokalipsy: obóz w lesie i elektrownia.
import * as THREE from 'three';
import {F1,WH,RF} from './mapkit.js';
import {zkit,zdef,skyN,P2,PI} from './mapz.js';
const N1={nocol:1,novox:1,nonav:1};
// ---------------------------------------------------------------- Obóz w lesie
function buildOboz(w,nav){
  const K=zkit(w,nav,{seed:771,lc:[1,.78,.48],dt:[1,.9,.7]},[88,68]),{f,S,P,fl,house,wal,pas,gun,perk,box,gen,sp,vent,cable,big,coll,glow,lamp,strip,stairs,rail,R}=K,Z=w.zom;
  const wd=f('planks',[.74,.58,.42]),wi=f('planks',[1.0,.84,.64]),wo=f('wood_raw',[.80,.66,.50]),cc=f('concrete',[.66,.72,.64]),ci=f('plaster',[.84,.88,.78]),lm=f('lamperia'),co=f('corrugated',[.44,.52,.40]),tl=f('tile',[.86,.95,.9]);
  S(0,-.6,0,88,0,68,'ground',{nonav:1,t:[.44,.50,.34]});S(-150,-.5,-150,238,-.08,218,'ground',{nocol:1,novox:1,nonav:1,t:[.34,.40,.27]});K.edge([.30,.34,.28],'rock',3.4);
  // --- chata strażnika: tu zaczyna się noc ---
  house({x0:36,z0:28,x1:52,z1:42,m:'wood',out:wd,inn:wi,rt:'planks',floor:'planks',ceil:'wood_raw',rtt:[.42,.36,.30],win_:0,bw:[['n',40],['n',48],['w',35],['e',38]],wn:[['s',39.4,0],['s',48.6,0]],d:[['s',44,1.6,0]],rooms:[['x',33,36,52,0,[[44,1.6,0]],'wood',wi,wi]],lamps:[[40,38],[48,38],[44,30.6]]});vent('z',52,30.2,-1);
  pas('x',44,42,1.6,750,"clearing");K.fit([36,28,52,42],[['sofa',4,6.4,0],['table',4,8.4,.1],['chair',3,8.5,1.5],['wardrobe',1.4,5.7,0],['bookshelf',15.3,7.6,-P2],['fridge',.8,12.6,P2],['counter',2.2,13.3,PI],['counter',3.2,13.3,PI],['prycza',2,1.2,0],['prycza',6,1.2,0],['crate',14.6,1,.3],['klody',13.4,12.8,0],['radiator',15.6,11.4,-P2]]);
  // --- stołówka i warsztat ---
  house({x0:14,z0:14,x1:30,z1:26,m:'wood',out:wd,inn:wi,rt:'planks',floor:'planks',ceil:'wood_raw',rtt:[.42,.36,.30],win_:0,bw:[['n',18],['n',26],['w',20]],wn:[['s',17.4,0]],d:[['s',23,1.8,0],['e',21.4,1.6,0]],rooms:[['z',25,14,20,0,[[17.6,1.4,0]],'wood',wi,wi]],lamps:[[19,20],[27.4,17],[26,23]]});
  pas('x',23,26,1.8,1000,"canteen");pas('z',30,21.4,1.6,1000,"canteen");K.fit([14,14,30,26],[['table',3.4,6,.05],['table',3.4,8.6,-.05],['table',6.4,7.2,.1],['chair',2.4,6,1.5],['chair',4.4,8.6,-1.5],['chair',7.4,7.2,-1.5],['counter',9.4,1,0],['counter',10.4,1,0],['fridge',7.6,.7,0],['rack',14.6,1.2,0],['crate',15.2,4.8,.2],['tv',.5,10.6,P2]]);
  house({x0:58,z0:14,x1:74,z1:26,m:'metal',out:co,inn:co,rt:'corrugated',floor:'concrete',win_:0,bw:[['n',62],['n',70],['e',20]],d:[['s',66,3,0],['w',21,1.6,0]],lamps:[[62,20],[70,20]]});
  pas('x',66,26,3,1000,"workshop");pas('z',58,21,1.6,1000,"workshop");K.fit([58,14,74,26],[['car',11.6,6.4,P2],['tyres',14.8,1.6,0],['tyres',14.6,2.8,0],['rack',1.2,2,P2],['rack',1.2,4,P2],['desk',5,1.2,0],['cabinet',6.6,.7,0],['barrel_red',14.8,10.6,0],['barrel',13.8,10.8,0],['crate',2,10.4,.3]]);
  // --- wieża obserwacyjna: schody i podest ---
  for(const[a,b]of[[15,46],[21.6,46],[15,52.6],[21.6,52.6]])S(a,0,b,a+.4,F1+3.0,b+.4,'planks',{t:[.6,.5,.4]});K.tile(15,46,22,53,F1-.15,.3,'wood','planks','wood_raw',{t:[.8,.7,.55]});S(14.6,F1+3.0,45.6,22.4,F1+3.2,53.4,'planks',{t:[.45,.40,.34],nonav:1});stairs(15.2,40,16.6,46,'z',0,20);
  rail(16.8,46,22,46,0);rail(15,53,22,53,0);rail(15,46.2,15,53,1);rail(22,46,22,53,1);P('sandbags',19.4,F1,46.7,0);P('crate',21.2,F1,52.2,.3);lamp(18.5,F1+3.0,49.6,{p:2.6});
  // --- bunkier pod wzgórzem: magazyn, generatory, za ścianą kompleks ---
  house({x0:56,z0:40,x1:78,z1:58,m:'concrete',out:cc,inn:ci,rt:'ground',rtt:[.42,.50,.32],floor:'concrete',win_:0,bw:[['s',62],['e',45]],d:[['w',45,1.8,0],['n',62,1.6,0]],rooms:[['x',50,56,78,0,[[60,1.6,0]],'concrete',ci,lm],['z',67,40,50,0,[[47,1.6,0]],'concrete',ci,lm],['z',66,50,58,0,[[54,1.8,0]],'concrete',tl,tl]],lamps:[[61,45],[72,45],[61,54],[72,54,0,{c:[.55,.8,1],p:2.8}]]});
  pas('z',56,45,1.8,1500,"bunker");pas('x',62,40,1.6,1500,"bunker");pas('z',66,54,1.8,0,"complex",{id:'tunel',hid:1,t2:"A steel door with no handle"});
  K.terr(66,30,84,39,(x,z)=>2.0*Math.pow(Math.max(0,1-Math.hypot((x-75)/8.6,(z-34.6)/4.2)),.8),'ground',[.42,.50,.32]);
  K.fit([56,40,78,58],[['prycza',2,1.2,0],['ammo',9,1,.3],['ammo',9.6,2,.1],['rack',14,.9,0],['rack',16,.9,0],['bomby',19.6,8.2,0],['server',13.4,8.4,PI],['server',14.6,8.4,PI],['desk',4,17,PI],['monitor',4,17,PI,.75],['beczka_ra',8.6,16.6,0],['komora',13,16.6,PI],['komora',16,16.6,PI],['komora',19,16.6,PI],['sterownia',18,11.2,0],['regal_sk',11.2,11.4,P2]]);
  // --- palisada dookoła polany ---
  wal('z',8,8,60,[14,24,35,50],1,'wood',wo,wo);wal('z',80,8,60,[14,30,37,52],-1,'wood',wo,wo);wal('x',8,8,80,[22,36,50,66],1,'wood',wo,wo);wal('x',60,8,80,[18,32,46,68],-1,'wood',wo,wo);
  // --- polana: ognisko, namioty, ścieżki, drzewa ---
  for(const[a,b,c,d]of[[42.6,42,45.4,58],[24,31,43,33.6],[31,20,33.4,32],[45.4,46,56,48.4],[52,20.4,58,22.6]])fl(a,b,c,d,'sand',[.72,.60,.44],.004);
  K.decor([['ognisko',32,47,0],['klody',30,45,.6],['klody',34.4,48.6,-.5],['bench',29.6,48.8,1.0],['namiot',38,52,.3],['namiot',26.6,54.6,-.4],['namiot',48.4,53.4,1.2],['klody',48,24,0],['crate',35,24.4,.3],['crate',36.1,24.6,.7],['barrel',54.6,32,0],['sandbags',24,38,.2],['sandbags',46.6,51,.1],['jersey',53.6,48.8,P2],['car_b',44,17,.5],['pallet',56,30.4,.3],['table',36.4,46,.4],['crate',27.4,43.6,.2],['barrel_red',50.6,18,0]]);
  const TR=[[11,11],[12,29.4],[10.6,42],[11.6,57],[25,57.4],[36.6,57],[53.6,57.6],[33,11],[39.4,12.4],[54,11],[76.6,11.4],[77.4,24],[55,37],[31,38.6],[24.4,29.6],[33,29],[47,20.6],[51.6,42.6],[40.6,20.4],[20,33.4],[13,36.6]];for(const[x,z]of TR)P('pine',x,0,z,R()*6,{});
  // ściana lasu za murem: drzewa wtopione w tło, bez kolizji
  for(let i=0;i<150;i++){const e=i%4,u=R(),d=2+R()*R()*26,x=e===0?-d:e===1?88+d:u*118-15,z=e===2?-d:e===3?68+d:u*98-15,s=1.7+R()*1.5;w.batch.geo(w.props_('pine').geo,new THREE.Matrix4().compose(new THREE.Vector3(x,-.1,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),R()*6.28),new THREE.Vector3(s,s*(1.1+R()*.5),s)))}
  for(const[x,z]of[[4,18],[4,40],[84,20],[84,44],[28,4],[58,4],[24,64],[56,64]])P('pine',x,0,z,R()*6,{});
  for(const[x,z,r]of[[34,33,-P2],[46,45,0],[31.6,24,0],[55,26.6,P2],[25,47,PI],[54.6,51,P2],[13,31,0]])K.post(x,z,r,[1,.74,.42],4.6);cable([34,6,33],[46,6,45],.8,.02);cable([31.6,6,24],[34,6,33],.6,.02);cable([46,6,45],[54.6,6,51],.7,.02);
  // --- sprzęt ---
  gun('shotgun',38,41.92,'n');gun('smg',30.16,17,'e');gun('rifle',57.92,17,'w');gun('sniper',18.4,52.6,'n',F1);gun('lmg',74,40.16,'s');gun('dmr',22,25.92,'n');gun('revolver',52.16,33.6,'e');
  perk('san',51.4,36,'w');perk('rece',14.6,23,'e');perk('zdr',57,41.4,'e');perk('nogi',8.8,46,'e');perk('sila',73.4,17,'w');perk('oko',21.4,48.6,'w',F1);perk('tarcza',56.8,53,'e');perk('trz',79.2,33.4,'w');
  box(45,33.7,'s');box(20,59.2,'n');box(63.4,25.4,'n');box(70,41,'s');box(40,9,'s');Z.forge={x:73.4,y:0,z:49.2,r:PI};gen(28.4,14.9,'s');gen(9,56,'e');gen(77.4,42.4,'w');Z.ammo.push({x:42,y:0,z:42.1,r:0},{x:60,y:0,z:26.1,r:0});
  Z.traps.push({k:'prad',y:0,a:[36,43.4],b:[27,43.4],cost:1000,sw:{x:37.4,y:0,z:42.1,r:0}},{k:'ostrza',x:33,y:0,z:36,cost:1000,sw:{x:35.9,y:0,z:39,r:-P2}},{k:'ogien',r:[57,46.6,59.6,49.6],y:0,cost:1000,sw:{x:62,y:0,z:49.84,r:PI}},{k:'wieza',x:47.6,y:0,z:45.4,r:P2,cost:1500,sw:{x:47,y:0,z:42.1,r:0}});
  K.fires_=1;(Z.fires=Z.fires||[]).push([53.6,0,24.4],[12.4,0,33],[40,0,56.4]);
  sp([4,12],[4,22],[4,34],[4,48],[4,60],[14,4],[22,4],[36,4],[50,4],[66,4],[78,4],[84,14],[84,28],[84,37],[84,52],[84,62],[18,64],[32,64],[46,64],[68,64],[26,40,'g'],[40,48,'g'],[52,54,'g'],[34,18,'g'],[52,30,'g'],[70,33,'g'],[20,56,'g'],[46,11,'g'],[11,17,'g']);
  Z.q={t:"Stay out of the forest",done:"The forest sleeps at last",steps:[
    {k:'take',n:'dokument',t:"Find the forester's journal",at:[[40,.80,36.4],[17.4,.80,20],[63,.82,15.3],[36.8,.2,29.2]],say:"“Eyes hang from the trees. When the last one goes out, it will come down to the clearing.”"},
    {k:'shoot',n:'w_czacha',t:"Shoot six glowing skulls in the trees",sc:1.5,col:[1.2,4.4,1.6],at:[[11.4,3.4,11.6],[76.4,3.6,11.9],[24.6,3.2,57],[54,3.5,57.1],[24.6,3.4,30.1],[54.6,3.0,37.4]]},
    {k:'gens',t:"Start three generators"},
    {k:'take',n:'bezpiecznik',c:2,t:"Find two fuses",at:[[28.6,.2,19],[73.4,.2,24.8],[21.4,F1+.2,47],[9.4,.2,9.6],[78.6,.2,58.6]]},
    {k:'use',n:'panel',at:[65.84,1.3,51.4,'w'],T:3,t:"Connect the panel in the bunker",h:"Insert the fuses",open:'tunel',say:"The steel door stands open"},
    {k:'soul',n:'maszyna_x',at:[70,0,51.2,'s'],r:13,c:20,t:"Start the machine and kill zombies next to it"},
    {k:'boss',b:'low',nm:"White Wolf",at:[32,40],t:"Defeat the White Wolf"}],
    plates:[[18.4,F1,50.6],[70.4,0,22.6],[27.8,0,24.4],[76,0,55]]};
  Z.lz=[36,49.4];Z.lzr=4.6;Z.radio={x:16.4,y:F1,z:52,r:P2};
  K.pickups([['medkit',37,0,33.8],['ammo',50.8,0,40.8],['medkit',29,0,25],['medkit',73,0,15],['ammo',20.6,F1,50],['medkit',57,0,57],['ammo',9.4,0,59]]);w.objectives=[];w.extract={x:36,y:0,z:49};w.map.air='ash'}
// ---------------------------------------------------------------- Elektrownia
function buildReaktor(w,nav){
  const K=zkit(w,nav,{seed:797,lc:[.90,1,.86],dt:[1,.95,.7]},[92,66]),{f,S,P,fl,house,wal,pas,gun,perk,box,gen,sp,vent,cable,big,coll,glow,lamp,strip,rail,R}=K,Z=w.zom;
  const cc=f('concrete',[.90,.94,.86]),cd=f('concrete',[.66,.72,.64]),ci=f('plaster',[.86,.94,.82]),lm=f('lamperia',[1.0,1.05,.85]),tl=f('tile',[.90,1.0,.94]),st=f('steel',[.84,.88,.84]),co=f('corrugated',[.70,.74,.62]);
  S(0,-.6,0,92,0,66,'concrete',{nonav:1,t:[.58,.62,.52]});S(-150,-.5,-150,242,-.08,216,'ground',{nocol:1,novox:1,nonav:1,t:[.58,.60,.40]});K.edge([.54,.58,.48]);
  // --- szatnia i dyspozytornia (start) ---
  house({x0:8,z0:24,x1:26,z1:42,m:'concrete',out:cc,inn:lm,rt:'concrete',floor:'tile',win_:0,par:.7,bw:[['w',29],['w',38],['s',13],['n',20]],wn:[['s',21,0,1.8]],d:[['e',36,1.8,0],['n',12,1.8,0]],rooms:[['x',32.4,8,26,0,[[14,1.8,0]],'brick',ci,lm]],lamps:[[12,28],[21,28],[13,37],[21,37]]});strip(8,24,26,42,F1+.45,[1.6,1.3,.14],.28);vent('z',8,33.6,1);
  pas('z',26,36,1.8,750,"yard");pas('x',12,24,1.8,1000,"turbine hall");
  K.fit([8,24,26,42],[['sterownia',5.4,10.2,0],['desk',14,9.6,0],['monitor',14,9.6,0,.75],['office_chair',14,11,3],['server',10,9.4,0],['server',11.2,9.4,0],['cabinet',.7,16.4,P2],['wardrobe',9.6,.8,0],['wardrobe',14.6,.8,0],['bench',10.6,5,0],['wardrobe',16.6,.8,0],['bench',4.4,17,PI],['cabinet',17.3,16.6,-P2]]);
  // --- hala turbin: antresola, dwie turbiny ---
  house({x0:8,z0:6,x1:52,z1:20,n:2,m:'concrete',um:'metal',out:cc,uo:co,inn:st,ui:co,roof:'metal',up:'steel',ceil:'steel',half:[40,6,52,20],st:[38.4,8,39.8,14,'z'],win_:0,bw:[['n',15],['n',27],['n',46],['w',13]],d:[['s',12,1.8,0],['s',32,3,0],['e',10,1.8,0]],cols:[[40,16],[52,13],[40,16,1]],lamps:[[14,13,1,{p:4.8}],[25,13,1,{p:4.8}],[34,13,1,{p:4.8}],[46,10],[46,16],[46,13,1]]});strip(8,6,52,20,RF+.2,[1.6,1.3,.14],.3);
  for(const x of[19,30]){K.beam([x-4,1.25,12],[x+4,1.25,12],2.3,2.3,'steel',[.44,.60,.52]);K.beam([x-5,1.0,12],[x-4,1.0,12],1.5,1.5,'steel',[.8,.7,.2]);K.beam([x+4,1.0,12],[x+4.8,1.0,12],1.2,1.2,'steel',[.5,.52,.5]);S(x-4.4,0,10.6,x+4.4,.35,13.4,'concrete',{t:[.6,.64,.58]});nav.boxes.push([x-5,0,10.7,x+4.8,2.4,13.3])}
  pas('x',32,20,3,1000,"turbine hall");pas('z',52,10,1.8,1250,"reactor hall");
  K.fit([8,6,52,20],[['barrel',2,1.2,0],['crate',5,12.6,.3],['crate',6.1,12.8,.8],['pipe',22.6,.7,0],['ebox',12.4,.4,0],['ebox',13.4,.4,0],['tyres',35.6,1.4,0],['desk',38.6,12.8,PI],['monitor',38.6,12.8,PI,.75],['cabinet',43.3,5,-P2]]);K.fit([8,6,52,20],[['sterownia',38,12.6,PI],['cabinet',43.2,10,-P2],['server',34,12.8,PI],['ammo',42.6,1.4,.3]],1);
  // --- hala reaktora ---
  house({x0:58,z0:6,x1:84,z1:32,n:2,m:'concrete',um:'concrete',out:cd,uo:cd,inn:tl,ui:ci,up:'steel',ceil:'steel',roof:'concrete',half:[58,24,84,32],st:[59,18,60.4,24,'z'],win_:0,bw:[['e',12],['e',24],['n',64],['n',78]],d:[['w',10,1.8,0],['s',66,2.6,0],['s',79,1.6,0]],cols:[[66,24.4],[76,24.4],[66,24.4,1],[76,24.4,1]],lamps:[[63,28],[79,28],[62,10,1,{p:4.6,c:[.7,1,.7]}],[80,10,1,{p:4.6,c:[.7,1,.7]}],[71,8,1,{p:4.6}],[62,28,1],[80,28,1]]});strip(58,6,84,32,RF+.2,[1.6,1.3,.14],.34);
  big('reaktor_z',72,0,15,0,.92);coll(69.8,0,12.8,74.2,4.6,17.2);coll(69.2,0,13.8,74.8,4,16.2);for(let i=0;i<10;i++){const a=i*PI/5+.3;glow(72+Math.cos(a)*2.34,1.9,15+Math.sin(a)*2.34,.16,2.2,.30,[.9,5.2,.7],0,-a)}lamp(72,WH+2.6,18.6,{p:5,c:[.45,1,.40]});
  pas('x',66,32,2.6,1250,"reactor hall");pas('x',79,32,1.6,1250,"reactor hall");
  K.fit([58,6,84,32],[['beczka_ra',2,2,0],['beczka_ra',3,1.4,0],['beczka_ra',24.4,20,0],['sterownia',14,24.6,PI],['server',5,25.2,PI],['server',6.2,25.2,PI],['crate',24.6,10.4,.3],['pipe',12,.7,0],['ebox',18,.4,0],['cabinet',.7,23,P2]]);K.fit([58,6,84,32],[['sandbags',13,19.4,0],['crate',24.8,24.4,.3],['desk',9,25,PI],['monitor',9,25,PI,.75]],1);
  w.signs.push({t:'BLOK 4',x:72,y:7.4,z:32.2,w:6,h:1.4,ry:0,c:[3.6,3.0,.3]});
  // --- tunele techniczne ---
  house({x0:30,z0:44,x1:56,z1:58,m:'concrete',out:cd,inn:cd,rt:'concrete',floor:'steel',win_:0,bw:[['s',36],['s',50],['w',51]],d:[['n',34,1.8,0],['n',52,1.8,0],['e',55,1.8,0]],rooms:[['x',48.4,30,56,0,[[44,1.6,0]],'concrete',cd,cd],['x',53,38,56,0,[[41,1.6,0]],'concrete',cd,cd]],lamps:[[34,46.2],[52,46.2],[44,50.6,0,{c:[1,.4,.3],p:2.6}],[34,55],[48,55.6]]});
  pas('x',34,44,1.8,1000,"tunnels");pas('x',52,44,1.8,1000,"tunnels");pas('z',56,55,1.8,1000,"tunnels");K.fit([30,44,56,58],[['pipe',10,1,0],['pipe',16,1,0],['barrel',1,2.6,0],['ebox',5.4,4.1,PI],['beczka_ra',24.8,6.4,0],['pallet',3,8,.2],['crate',1.4,12.8,.3],['tyres',24.8,2.4,0]]);
  // --- laboratorium i zamknięta część ---
  house({x0:62,z0:40,x1:84,z1:58,m:'brick',out:f('brick',[.72,.72,.62]),inn:tl,rt:'concrete',floor:'tile',win_:0,par:.7,bw:[['e',45],['s',67]],wn:[['n',72,0,2]],d:[['n',66,1.8,0],['w',46,1.8,0]],rooms:[['x',50,62,84,0,[[66,1.6,0]],'brick',tl,lm],['z',73,50,58,0,[[54,1.8,0]],'concrete',ci,tl],['z',74,40,50,0,[[47,1.6,0]],'drywall',tl,tl]],lamps:[[68,45],[79,45],[67,54],[79,54,0,{c:[.6,1,.5],p:2.8}]]});strip(62,40,84,58,F1+.45,[.4,1.3,.5],.28);
  pas('x',66,40,1.8,1000,"laboratory");pas('z',62,46,1.8,1000,"laboratory");pas('z',73,54,1.8,0,"chamber",{id:'tunel',hid:1,t2:"Airlock. The reactor has to stop first"});
  K.fit([62,40,84,58],[['stol_op',8,4.4,0],['regal_sk',10.6,.8,0],['desk',14.4,1.2,0],['monitor',14.4,1.2,0,.75],['server',20.8,.8,0],['komora',20.8,8,-P2],['cabinet',4.6,17.3,PI],['desk',8,16.8,PI],['regal_sk',.9,14.6,P2],['komora',14,16.8,PI],['komora',17,16.8,PI],['komora',20,16.8,PI],['beczka_ra',20.8,11.4,0],['server',12.4,11,P2]]);
  // --- mury i przejścia placu ---
  wal('z',86,32,40,[36],-1,'concrete',cc,cc);wal('x',32,84,86,[],1,'concrete',cc,cc);wal('x',40,84,86,[],-1,'concrete',cc,cc);wal('x',60,26,30,[],-1,'concrete',cc,cc) ;wal('z',26,42,60,[47,55],1,'concrete',cc,cc);wal('x',60,56,62,[59],-1,'concrete',cc,cc);wal('x',6,52,58,[55],1,'concrete',cc,cc);wal('z',30,58,60,[],1,'concrete',cc,cc);wal('z',56,58,60,[],-1,'concrete',cc,cc);wal('z',62,58,60,[],-1,'concrete',cc,cc);
  for(const[a,b,c,d]of[[26,20.3,58,44],[56,32,86,40],[26,44,30,60],[56,40,62,60]])fl(a,b,c,d,'asphalt',[.86,.92,.78],.003);for(let i=0;i<9;i++)S(28+i*6.4,0,34.6,31+i*6.4,.012,34.76,'concrete',{t:[1.6,1.5,.5],...N1});
  big('zbiornik',44,0,28.6,0,.42);coll(41.2,0,25.8,46.8,4.6,31.4);
  K.decor([['container',34,40.4,.05],['cont_y',55,37.6,P2],['jersey',38,34.6,1.5],['jersey',62,36.6,1.5],['sandbags',30,30.4,.1],['sandbags',50.4,40.6,.1],['beczka_ra',49.6,23,0],['beczka_ra',50.6,23.4,0],['barrel_red',29,42.6,0],['crate',54.6,29,.3],['crate',55.6,28.4,.8],['tyres',28.4,23,0],['pallet',36.4,22.4,.2],['car',72,36.6,.1],['crate',58.6,51.4,.3],['ebox',60.6,58.6,-P2],['pipe',44,42.8,0]]);
  for(const[x,z,r]of[[28,29,0],[40,42.6,P2],[56.6,25,PI],[60.6,38.6,P2],[84,33.4,-P2],[28,56,0],[59,42,-P2]])K.post(x,z,r,[.92,1,.70],4.4);cable([40,6.2,42.6],[60.6,6.2,38.6],1,.02);
  // --- sprzęt ---
  gun('smg',16,32.24,'n');gun('shotgun',26.16,30,'e');gun('rifle',36.4,20.16,'s');gun('lmg',61,32.16,'s');gun('dmr',74.16,43,'e');gun('sniper',46,19.84,'n',F1);gun('revolver',44,44-.16,'n');
  perk('san',25.4,27,'w');perk('rece',9.2,18.6,'e');perk('zdr',83.4,29.6,'w',F1);perk('nogi',31,52.6,'e');perk('sila',82.6,40.8,'s');perk('oko',51.4,8.6,'w',F1);perk('tarcza',59.2,58.8,'n');perk('trz',57.6,26,'w');
  box(23.4,41.3,'n');box(36,7,'s');box(80,7,'s');box(49,52.3,'n');box(70.6,57.3,'n');Z.forge={x:80.6,y:0,z:31.2,r:PI};gen(47.6,6.9,'s');gen(27.2,58.4,'e');gen(63.4,57.1,'n');Z.ammo.push({x:38.8,y:0,z:20.16,r:0},{x:57.84,y:0,z:21,r:-P2});
  Z.traps.push({k:'prad',y:0,a:[37,21],b:[37,33.4],cost:1250,sw:{x:35,y:0,z:20.16,r:0}},{k:'ostrza',x:48.6,y:0,z:36,cost:1000,sw:{x:48,y:0,z:43.84,r:PI}},{k:'ogien',r:[42.4,44.8,45.8,47.8],y:0,cost:1000,sw:{x:40,y:0,z:48.24,r:PI}},{k:'wieza',x:64,y:0,z:21.6,r:0,cost:1500,sw:{x:58.16,y:0,z:15.4,r:P2}});
  K.fire(31.4,43);K.fire(53,31.6);K.fire(84.6,38.6);
  sp([4,13],[4,28],[4,38],[4,52],[4,62],[14,3],[27,3],[46,3],[55,3],[64,3],[78,3],[88,12],[88,24],[88,36],[88,45],[88,62],[13,47],[14,60],[22,50],[36,62],[50,62],[59,63],[67,62],[78,62],[32,36,'g'],[40,38,'g'],[50,33,'g'],[66,36,'g'],[78,35,'g'],[28,50,'g'],[59,48,'g'],[55,14,'g']);
  Z.q={t:"Unit four",done:"Reactor shut down",steps:[
    {k:'take',n:'dokument',t:"Find the shift log",at:[[22,.82,33.6],[46.6,.82,18.8],[76.4,.82,41.2],[67,F1+.82,31]],say:"“Shutdown: green, yellow, red, purple, blue. No one went down to do it.”"},
    {k:'gens',t:"Start three generators"},
    {k:'seq',t:"Valves: green, yellow, red, purple, blue",ord:[3,1,0,4,2],at:[[60.6,1.3,6.16,'s'],[24,1.3,6.16,'s'],[56-.16,1.3,51,'w'],[83.84,1.3,18,'w'],[30.16,1.3,56,'e']]},
    {k:'take',n:'rdzen',c:3,t:"Collect three fuel rods",at:[[49.6,F1+.2,8],[9.6,.2,7.4],[82.4,.2,7.4],[54.6,.2,57],[83,F1+.2,25.6],[58.2,.2,59]]},
    {k:'use',n:'panel',at:[72.84,1.3,51.4,'w'],T:3,t:"Open the airlock in the laboratory",h:"Insert the rods into the airlock",open:'tunel',say:"The airlock is open. The counter has stopped counting"},
    {k:'soul',n:'maszyna_x',at:[78.4,0,51.2,'s'],r:13,c:22,t:"Start the machine and kill zombies next to it"},
    {k:'boss',b:['kol','bur'],nm:["The Liquidator","The Foreman"],at:[34,36],t:"Defeat the night shift"}],
    plates:[[50,F1,16.6],[80,F1,26],[33.4,0,55.6],[64.4,0,48.2]]};
  Z.lz=[72,36];Z.lzr=3.9;Z.radio={x:60.6,y:F1,z:30.6,r:P2};
  big('chlodnia',-30,0,20,0,1);big('chlodnia',-34,0,64,0,1);big('chlodnia',126,0,10,0,1.05);for(const[n,x,z,r,s]of[['kolumna',104,44,0,1],['kolumna',110,52,0,1.1],['zbiornik',106,66,0,1],['zbiornik',40,86,0,1],['zbiornik',60,90,0,1],['piec',14,88,0,1]])big(n,x,0,z,r,s);
  K.pickups([['medkit',9,0,41],['ammo',25,0,25],['medkit',38,0,7],['medkit',83,0,24],['ammo',63,0,41],['medkit',46.6,F1,7],['ammo',55,0,45]]);w.objectives=[];w.extract={x:72,y:0,z:36};w.map.air='ash'}
zdef('zoboz',{t:"Forest Camp",n:"Camp",d:"A cabin, a canteen, a workshop, a tower and a bunker in a clearing behind a palisade.",b:{x0:0,x1:88,z0:0,z1:68},lay:['sand','rock','steel'],pk:['zom','noc','baza'],build:buildOboz,models:['cywil','cywil','robol','zolnierz','pacjent'],mid:[44,0,36],spawn:{x:44,y:0,z:39,yaw:0},wave:{x:44,y:0,z:39,yaw:0},lob:{x:34,z:50,yaw:.9,cam:.4},crate:{x:34,z:50,yaw:.9,cam:.4},prev:[[36,2,50],[24,3,46]],
  env:{...skyN.env,col:[.42,.62,.60],lo:[.095,.120,.115],hi:[.040,.062,.076]},sky:{...skyN.sky,kS:[.060,.084,.080],kH:[.080,.110,.100],kZ:[.010,.020,.028],kF:[.050,.070,.064,3.2]}});
zdef('zreaktor',{t:"Power plant",n:"Reactor",d:"A turbine hall, a reactor, tunnels and a laboratory. The hardest map.",night:0,b:{x0:0,x1:92,z0:0,z1:66},lay:['asphalt','steel'],pk:['zom','rafineria','noc'],build:buildReaktor,models:['robol','robol','lekarz','zolnierz'],mid:[46,0,34],spawn:{x:16,y:0,z:39,yaw:0},wave:{x:16,y:0,z:39,yaw:0},lob:{x:52,z:37,yaw:.9,cam:.4},crate:{x:52,z:37,yaw:.9,cam:.4},prev:[[50,2,38],[64,3,30]],
  env:{al:16,sun:[.60,.46,.50],col:[1.7,1.75,1.05],lo:[.34,.40,.28],hi:[.26,.33,.26],gl:[.3,.35,.2],gr:[.12,.14,.09]},sky:{kH:[.44,.50,.30],kZ:[.13,.17,.13],kG:[.62,.66,.34],kC:[.52,.58,.40],kD:[.22,.26,.18],kS:[.22,.25,.15],kP:[.72,.7,.4,0],kF:[.34,.40,.24,2.8],kV:.1},ex:{k:.92}});
