// Mapy Apokalipsy: wspólny zestaw (okna z deskami, przejścia za punkty, broń na ścianach, miejsca wyjścia hordy) i pierwsza mapa, Opuszczone miasto.
import * as THREE from 'three';
import {kit,F1,WH,RF} from './mapkit.js';
import {fit} from './maps3.js';
export const P2=Math.PI/2,PI=Math.PI,N1={nocol:1,novox:1,nonav:1},NC={novox:1,nonav:1};
// strony: s = przód na południe, n = na północ, e = na wschód, w = na zachód
export const RY={s:0,n:PI,e:P2,w:-P2};
export function zkit(w,nav,o,size){const K=kit(w,nav,o),{S,P,house,wall,f,big,coll,glow,lamp}=K,Z=w.zom={bars:w.zb=[],doors:[],guns:[],box:[],perks:[],gens:[],traps:[],ammo:[],spawn:[],vents:[],plates:[],q:null,ev:null},[X,Zz]=size;w.statics=[];w.feat=[];w.street=[];w.signs=[];
  // mur dookoła: niezniszczalny, wyższy niż skok
  K.edge=(t,lay='concrete',h=4.2)=>{for(const[a,b,c,d]of[[.2,.2,X-.2,.7],[.2,Zz-.7,X-.2,Zz-.2],[.2,.2,.7,Zz-.2],[X-.7,.2,X-.2,Zz-.2]])S(a,0,b,c,h,d,lay,{t});for(const c of[[[X/2,14,.2],[X/2+1,16,.4]],[[X/2,14,Zz-.2],[X/2+1,16,.4]],[[.2,14,Zz/2],[.4,16,Zz/2+1]],[[X-.2,14,Zz/2],[.4,16,Zz/2+1]]])w.addCol(c,{t:'s',lay:'concrete'})};
  // płot albo mur pod gołym niebem, z oknami na deski: ax, linia, od, do, [miejsca okien], strona graczy (+1 = większa współrzędna)
  K.wal=(ax,at,a,b,bw,side,m='brick',fa=f('brick'),fb=fa,h=WH,op=[])=>{for(const p of bw)Z.bars.push({x:ax==='x'?p:at,z:ax==='x'?at:p,y:1.6,y0:0,ax,w:1.6,h:1.4,in:ax==='x'?[p,at+side]:[at+side,p]});wall(ax,at,a,b,0,m,fa,fb,{h,open:[...bw.map(p=>({k:'win',p,w:1.7,y0:.9,h:1.4,glass:0})),...op]})};
  // przejście za punkty: roleta, zapora ze złomu
  K.pas=(ax,x,z,wd,cost,t,o={})=>Z.doors.push({ax,x,z,w:wd,cost,t,y:0,h:o.h||2.5,k:'roleta',...o});
  K.gun=(k,x,z,s,y=0)=>Z.guns.push({k,x,y,z,r:RY[s]});K.perk=(k,x,z,s,y=0)=>Z.perks.push({k,x,y,z,r:RY[s]});K.box=(x,z,s,y=0)=>Z.box.push({x,y,z,r:RY[s]});K.gen=(x,z,s,y=0)=>Z.gens.push({x,y,z,r:RY[s]});K.sp=(...l)=>{for(const[x,z,k,y]of l)Z.spawn.push({x,z,y:y||0,k:k||'y'})};
  // kratka przy podłodze: przeciśnie się tylko pełzacz
  K.vent=(ax,x,z,side)=>{Z.vents.push({ax,x,z,side});const h=ax==='x'?[.42,.27]:[.27,.42];for(const s of[-1,1])S(x-(ax==='x'?.42:.02)+(ax==='x'?0:s*.14),.06,z-(ax==='x'?.02:.42)+(ax==='x'?s*.14:0),x+(ax==='x'?.42:.02)+(ax==='x'?0:s*.14),.60,z+(ax==='x'?.02:.42)+(ax==='x'?s*.14:0),'steel',{t:[.10,.11,.12],...N1})};
  // wrak: spalony samochód
  K.decor=l=>{for(const[t,x,z,r=0,y=0]of l)P(t,x,y,z,r)};K.fit=(r,l,lv=0)=>fit(P,r,lv,l);
  // ognisko w beczce: światło, które nie zależy od prądu
  K.fire=(x,z,y=0)=>{(Z.fires=Z.fires||[]).push([x,y,z])};
  // latarnia uliczna z własnym światłem
  K.post=(x,z,ry,c=[1,.72,.40],p=5)=>{const X=x+Math.cos(ry)*1.25,Zz=z-Math.sin(ry)*1.25,l={x:X,y:4.86,z:Zz,on:true,p,c,flick:0,u:0,v:0,i:w.lamps.length,st:1,k:'streetlamp',R:3.1,H:4.8};w.lamps.push(l);l.prop=P('streetlamp',x,0,z,ry,{fixed:1,lamp:l,hp:60});l.g=glow(X,4.92,Zz,.44,.03,.18,c.map((v,i)=>v*[13,11.4,9][i]),1,ry);w.street.push(l)};
  return K}
export const skyN={env:{al:16,sun:[-.50,.58,.42],col:[.44,.56,.76],lo:[.105,.118,.150],hi:[.046,.060,.100],gl:[.05,.05,.06],gr:[.020,.022,.026]},sky:{kH:[.110,.105,.130],kZ:[.010,.016,.036],kG:[.16,.17,.22],kC:[.080,.086,.110],kD:[.026,.028,.040],kS:[.026,.029,.038],kP:[.52,.72,.95,1.4],kF:[.046,.052,.070,1.7],kV:.05,top:12},ex:{k:.70}};
// ---------------------------------------------------------------- Opuszczone miasto
function buildMiasto(w,nav){
  const K=zkit(w,nav,{seed:701,lc:[1,.90,.74],dt:[.9,.92,.95]},[84,60]),{f,S,P,fl,house,wal,pas,gun,perk,box,gen,sp,vent,cable,big,coll,glow,lamp,strip,steps,signs,R}=K,Z=w.zom;
  const br=f('brick',[.92,.82,.78]),br2=f('brick',[.74,.72,.76]),ci=f('plaster',[.92,.94,.88]),lm=f('lamperia'),wp=f('wallpaper'),cc=f('concrete',[.92,.92,.95]),co=f('corrugated',[.62,.50,.42]),tl=f('tile',[.9,.96,.98]);
  S(0,-.6,0,84,0,60,'asphalt',{nonav:1,t:[.92,.92,.96]});S(-140,-.5,-140,224,-.08,200,'asphalt',{nocol:1,novox:1,nonav:1,t:[.6,.6,.64]});K.edge([.56,.56,.60]);
  // --- pasaż: market (start), za ścianką magazyn, obok przychodnia ---
  house({x0:8,z0:8,x1:44,z1:26,m:'brick',out:br,inn:ci,rt:'concrete',floor:'tile',par:.8,win_:0,bw:[['n',12],['n',21],['w',20],['n',31],['n',40]],wn:[['s',11,0,2.4],['s',22.4,0,2.4],['s',30,0,1.6],['s',40.6,0,1.6]],d:[['s',17,2.5,0],['s',35,1.6,0],['e',14,1.6,0]],gap:['s',12,14],rooms:[['x',14,8,26,0,[[23,1.4,0]],'drywall',lm,ci],['z',26,8,26,0,[[19,1.8,0]],'brick',ci,tl],['x',16,26,44,0,[[29,1.4,0],[41.5,1.4,0]],'drywall',tl,tl],['z',35,8,16,0,[[12,1.4,0]],'drywall',tl,tl]],lamps:[[13,20],[21,20],[13,11],[22,11],[31,21],[39,21],[30,12],[40,12]],cols:[[17,20]]});strip(8,8,44,26,F1+.55,[1.3,.32,.16],.34);
  vent('z',8,11.4,1);vent('x',26.9,8,1);
  pas('x',17,26,2.5,750,"street");pas('z',26,19,1.8,1000,"clinic",{h:2.5});pas('x',35,26,1.6,750,"street");pas('z',44,14,1.6,750,"alley");
  K.fit([8,8,26,26],[['counter',3,8,0],['counter',4,8,0],['counter',5,8,0],['fridge',.8,8.6,P2],['fridge',.8,9.6,P2],['rack',11.4,8.6,P2],['rack',11.4,10.4,P2],['rack',14.6,9.6,P2],['rack',14.6,11.4,P2],['automat',17.2,16.6,-P2],['crate',2,1,.2],['crate',3.1,1.2,.8],['crate_s',2.4,1.1,.4,.8],['pallet',8,1.4,.1],['box_l',9.6,1,.3],['cabinet',17.3,2.4,-P2],['box',6.4,4.8,.5]]);
  K.fit([26,8,44,26],[['nosze',4,12.6,.2],['nosze',12.4,15.8,P2],['kroplowka',5.6,12.2,0],['kroplowka',13.4,14.6,0],['parawan',8.2,14.6,P2],['parawan',10.6,12.4,.2],['counter',1.4,15,P2],['counter',1.4,16,P2],['stol_op',4.4,3.2,0],['lampa_op',5.4,2.4,0],['regal_sk',7.9,2,-P2],['regal_sk',10.2,1.6,P2],['cabinet',14.6,.7,0],['desk',16.4,3,-P2],['monitor',16.4,3,-P2,.75],['kroplowka',2.6,2.6,0]]);
  w.signs.push({t:'MARKET',x:17,y:4.2,z:26.22,w:6,h:1.0,ry:0,c:[3.8,.9,.5]},{t:"CLINIC",x:35,y:4.2,z:26.22,w:6.4,h:.9,ry:0,c:[.6,3.6,1.6]});
  // --- stacja metra z peronem i wagonem, za ścianą tunel z ukrytym laboratorium ---
  house({x0:50,z0:2,x1:76,z1:26,m:'concrete',out:cc,inn:tl,rt:'concrete',floor:'concrete',win_:0,bw:[['w',21],['e',19.6],['e',13]],d:[['s',60,2.8,0],['s',71,1.6,0]],rooms:[['x',8,50,76,0,[[53,1.8,0]],'concrete',cc,tl],['z',63,2,8,0,[[5,1.6,0]],'concrete',cc,tl],['x',19.4,64,76,0,[[67,1.8,0]],'brick',tl,ci]],lamps:[[54,22],[62,22],[54,12],[63,12],[72,12],[70,23],[57,5,0,{c:[1,.35,.28],p:1.6}],[69.6,5,0,{c:[.5,.9,1],p:2.6}]],cols:[[57,17],[63,17]]});strip(50,2,76,26,F1-.05,[.24,.62,1.5],.30);
  pas('x',60,26,2.8,1250,"subway station");pas('x',71,26,1.6,1000,"control room");pas('x',67,19.4,1.8,750,"platform",{h:2.5});pas('x',53,8,1.8,0,"tunnel",{id:'tunel',hid:1,t2:"The door has no power"});
  // tory w obniżeniu tylko z rysunku: szyny, podkłady i żółta krawędź peronu
  for(const z of[10.3,11.7])S(50.3,.0,z-.05,75.7,.10,z+.05,'steel',{t:[.55,.52,.5],...N1});for(let i=0;i<24;i++)S(50.8+i*1.05,.0,9.9,51.1+i*1.05,.05,12.1,'planks',{t:[.45,.38,.34],...N1});S(50.3,0,14.2,75.7,.015,14.5,'concrete',{t:[1.9,1.5,.2],...N1});
  big('wagon',67.4,.05,11,0,.62);coll(61.2,0,9.9,73.6,2.4,12.1);K.fit([50,8,76,26],[['bench',4,10.6,0],['bench',11,10.6,PI],['automat',.8,7,P2],['jersey',9.6,4.6,1.5],['tyres',2,15,0],['desk',22,13.4,0],['monitor',22,13.4,0,.75],['cabinet',25.3,15,-P2],['server',15.4,16.8,PI],['server',16.6,16.8,PI],['crate',24,2,.3]]);
  K.fit([50,2,76,8],[['barrel',1,1,0],['pipe',5,.6,0],['regal_sk',13.6,.7,0],['regal_sk',15,.7,0],['komora',24.8,3.2,-P2],['beczka_ra',14.2,5,0],['server',19,.8,0],['server',20.2,.8,0]]);
  w.signs.push({t:'M METRO',x:60,y:3.0,z:26.2,w:4.4,h:.9,ry:0,c:[.5,1.6,4.2]});
  // --- parking: brama od ulicy, schody na dach ---
  house({x0:8,z0:36,x1:34,z1:54,m:'concrete',out:cc,inn:cc,rt:'concrete',floor:'concrete',par:.9,win_:0,bw:[['w',45],['s',14],['s',25],['e',50]],d:[['n',14,4.4,0],['n',29,1.4,0]],gap:['n',29.8,31.6],st:[9.2,39,10.6,45,'z'],cols:[[17,42],[17,48],[25,42],[25,48]],lamps:[[13,42],[21,45],[29,42],[29,50],[13,50]]});vent('z',8,51.4,1);
  pas('x',14,36,4.4,1250,"parking garage");pas('x',29,36,1.4,1000,"parking garage");
  K.fit([8,36,34,54],[['car',12.6,3.4,P2],['car_b',20.2,3.6,P2+.05],['car',12.2,14.4,-P2],['car_b',4.6,14.6,-P2+.1],['tyres',24.6,2,0],['tyres',24.8,3.2,0],['pallet',22,15.6,.3],['barrel_red',25,8.4,0],['jersey',9,8.6,.1],['cabinet',.7,11.6,P2]]);K.fit([8,36,34,54],[['crate',14,4,.3],['crate',15.1,4.2,.7],['sandbags',18,1.4,0],['pallet',22,12,.4]],1);
  S(17.0,F1,36.35,18.2,F1+.9,37.55,'concrete',{t:[.8,.8,.82]});for(let i=0;i<5;i++)S(20.6+i*2.7,0,36.6,20.72+i*2.7,.012,41,'concrete',{t:[1.6,1.6,1.6],...N1});
  // --- kamienica: dwa piętra, klatka schodowa ---
  house({x0:40,z0:38,x1:56,z1:54,n:2,out:br2,uo:br2,inn:wp,ui:wp,up:'planks',floor:'planks',win_:0,bw:[['w',49],['s',52],['e',42]],wn:[['n',50,0],['n',43,1],['n',48,1],['n',53,1],['w',46,1],['s',45,1],['s',51,1],['e',46,1]],d:[['n',45,1.6,0],['e',49,1.6,0]],st:[53.4,44,54.8,50,'z'],rooms:[['x',46,40,52.6,0,[[43,1.4,0]],'drywall',wp,lm],['z',48,46,54,0,[[51,1.4,0]],'drywall',lm,wp],['x',46.4,40,52.6,1,[[44,1.4,0],[50]],'drywall',ci,wp],['z',47,46.4,54,1,[[52]],'drywall',wp,ci]],lamps:[[44,42],[51,41],[43.6,50],[50.4,50],[44,42.4,1],[51,42,1],[43.4,50,1],[50,50,1]]});vent('x',42,54,-1);
  pas('x',45,38,1.6,1000,"tenement");pas('z',56,49,1.6,1000,"courtyard");
  K.fit([40,38,56,54],[['sofa',4,1,0],['tv',4,5,PI],['table',4,2.8,.2],['counter',1,9.4,P2],['fridge',.8,14.8,P2],['table',4.6,12.4,.1],['chair',5.6,12.4,1.5],['chair',3.6,12.2,-1.5],['wardrobe',9.4,15,PI],['bed',11,14.4,PI]]);K.fit([40,38,56,54],[['bed',1.4,1.4,0],['wardrobe',5.4,.7,0],['desk',9.6,1.2,0],['bookshelf',.7,6,P2],['bed',1.4,-1.4,PI],['sofa',9,-1,PI],['cabinet',12,-.8,PI],['table',9.4,-3,.2]],1);
  // --- mury: końce ulicy, zaułki, podwórko ---
  wal('z',6,26,36,[29,33],1,'brick',br2);wal('z',78,26,54,[28.6,33.4,43,50],-1,'brick',br2);wal('x',26,6,8,[],1,'brick',br2);wal('x',36,6,8,[],-1,'brick',br2);wal('x',26,76,78,[],1,'brick',br2);wal('x',8,44,50,[47],1,'brick',br2);wal('x',54,34,40,[37],-1,'brick',br2);wal('x',54,56,78,[61,71],-1,'brick',br2);wal('x',36,56,78,[],1,'metal',co,co,2.8,[{k:'door',p:66,w:3,h:2.5,leaf:0}]);
  pas('x',66,36,3,1250,"courtyard",{h:2.6});
  // --- ulica i podwórko ---
  for(const[a,b,c,d]of[[6,26,78,27.6],[6,34.4,78,36]])fl(a,b,c,d,'concrete',[.84,.84,.9],.003);fl(56,36,78,54,'ground',[.62,.58,.48],.004);for(let i=0;i<14;i++)S(8+i*5,0,30.9,10.4+i*5,.014,31.05,'concrete',{t:[1.6,1.6,1.6],...N1});
  K.decor([['bus',29,31.4,.12],['car',13,29,.3],['car_b',20.6,33.2,PI-.2],['car',52,33,.1],['car_b',63,29,PI+.15],['car',73,33.6,P2+.2],['jersey',41,29.4,1.5],['jersey',41.2,33.4,1.45],['jersey',9,31,1.5],['sandbags',24,28.4,.1],['sandbags',56,34.6,.1],['barrel',37.4,28.6,0],['barrel_red',69,34,0],['pallet',46.8,12,.3],['crate',45.4,20.4,.3],['crate',46.2,21.4,.7],['tyres',48.6,17,0],['crate',36,48,.2],['barrel_red',38.8,44,0],['pallet',38.6,40.6,.5],
    ['container',61.6,40.2,.05],['cont_b',74,47.6,P2],['tree',59,51.4,.6],['tree',70.6,39,1.4],['crate',64,51.8,.3],['crate',65.2,52,.8],['pallet',68.6,51.6,.2],['bench',58,44.6,P2],['tyres',76.4,38,0]]);
  for(const[x,z,r]of[[12,27,-P2],[38,27,-P2],[64,27,-P2],[25,35.2,P2],[50,35.2,P2],[72,35.2,P2],[57.4,45,0],[77,41,PI],[37,37,-P2]])K.post(x,z,r);
  for(const[a,b]of[[8,36],[34,58],[56,80]])cable([a,6.4,27],[b,6.6,35],.9,.02);
  // --- broń, automaty, skrzynia, prąd, pułapki ---
  gun('revolver',12.2,14.16,'s');gun('shotgun',20,14.16,'s');gun('smg',28.6,26.16,'s');gun('rifle',55.2,25.84,'n');gun('dmr',46.7,45.84,'n');gun('sniper',33.84,41,'w');gun('lmg',69,19.24,'n');
  perk('san',25.5,11.6,'w');perk('rece',42.6,16.6,'s');perk('zdr',41,45.8,'n',F1);perk('nogi',9,53.4,'n');perk('sila',75.4,23.6,'w');perk('oko',77.4,46.6,'w');perk('trz',56.6,38.4,'e');
  box(32,8.7,'s');box(73.6,8.6,'s');box(42,53.3,'n',F1);box(31,52.6,'n');box(66,53.2,'n');Z.forge={x:55.6,y:0,z:24.9,r:PI};
  gen(38.6,9.2,'s');gen(24,52.9,'n');gen(75.6,37.4,'s');Z.ammo.push({x:36.6,y:0,z:26.16,r:0},{x:53.4,y:0,z:43.84,r:PI});
  Z.traps.push({k:'prad',y:0,a:[44.6,27.8],b:[44.6,34.2],cost:1000,sw:{x:43.4,y:0,z:26.16,r:0}},{k:'ostrza',x:66,y:0,z:43.4,cost:1000,sw:{x:69.4,y:0,z:36.16,r:0}},{k:'ogien',r:[58.6,22.2,61.4,25.2],y:0,cost:1000,sw:{x:62.6,y:0,z:25.84,r:PI}},{k:'wieza',x:17.6,y:F1+.9,z:36.95,r:P2,cost:1500,sw:{x:21,y:F1,z:36.16,r:0}});
  K.fire(47,29.2);K.fire(10.4,34.6);K.fire(75.6,28.6);K.fire(60,47);
  sp([3,10],[3,20],[3,30],[3,44],[3,54],[12,4],[21,4],[31,4],[40,4],[47,4],[14,57],[25,57],[37,57],[48,57],[61,57],[71,57],[80.6,13],[80.6,20],[80.6,30],[80.6,43],[80.6,51],[18,32,'g'],[34,29,'g'],[48,31,'g'],[70,31,'g'],[47,23,'g'],[37,45,'g'],[60,42,'g'],[70,50,'g'],[56,11,'g']);
  // --- tajna misja ---
  Z.q={t:"The last train",done:"The tunnel is silent again",steps:[
    {k:'take',n:'dokument',t:"Find the driver's logbook",at:[[33.6,.82,9.0],[42.3,.95,11.2],[50,F1+.8,39.2],[71.9,.95,21.5]],say:"“Train 505 never came back. There is something under the station that sings in the rails.”"},
    {k:'gens',t:"Start three generators"},
    {k:'take',n:'bezpiecznik',c:3,t:"Find three railway fuses",at:[[9.4,.3,9],[47.4,.2,9.4],[75.2,.3,9.2],[31.8,F1+.2,52.6],[41.2,F1+.75,52.4],[76.2,.2,52.8],[36.4,.2,52.8]]},
    {k:'use',n:'panel',at:[50.9,1.3,8.16,'s'],T:3,t:"Put the fuses into the subway panel",open:'tunel',say:"The tunnel door is open"},
    {k:'take',n:'rdzen',t:"Take the core from the laboratory",at:[[70.6,1.0,3.2]]},
    {k:'soul',n:'maszyna_x',at:[66,0,3.4,'s'],r:13,c:18,t:"Start the machine and kill zombies next to it",say:"The machine feeds on whatever falls beside it"},
    {k:'boss',b:'kol',nm:"Passenger Zero",at:[48,31],t:"Defeat Passenger Zero"}],
    plates:[[14.5,F1,50],[51,F1,48.6],[70.6,0,46],[56,0,16.4]]};
  Z.lz=[20,48.5,F1];Z.lzr=4.5;Z.radio={x:32.6,y:F1,z:46,r:-P2};
  // --- tło ---
  for(const[n,x,z,r,s]of[['blok',-18,12,0,1],['blok2',-20,42,0,1],['blok',18,-18,P2,1],['blok2',48,-20,0,1.1],['blok',80,-18,P2,1],['blok2',103,14,0,1.05],['blok',104,44,P2,1],['blok2',14,78,P2,1],['blok',42,79,0,1.05],['blok2',70,80,0,1],['blok2',-46,24,0,1.6],['blok',130,30,0,1.5],['drapacz_a',30,-60,0,.8],['drapacz_b',60,120,0,.8]])big(n,x,0,z,r,s);
  K.pickups([['medkit',24.8,0,24.8],['ammo',9,0,24.8],['medkit',42.8,0,24.8],['medkit',52,0,24.6],['ammo',32.6,0,37.4],['medkit',54.6,F1,39.2],['ammo',57.4,0,52.8]]);w.objectives=[];w.extract={x:30,y:0,z:31};w.map.air='ash'}
export const ZMAPS={};
export const zdef=(id,o)=>ZMAPS[id]={hid:1,zom:1,night:1,clean:1,ev:{},...skyN,...o};
zdef('zmiasto',{t:"Abandoned City",n:"City",d:"A market, a clinic, a subway and a parking garage. You start in a shop with a pistol.",b:{x0:0,x1:84,z0:0,z1:60},lay:['asphalt','steel'],pk:['zom','metro','noc'],build:buildMiasto,mid:[42,0,31],spawn:{x:14.6,y:0,z:17,yaw:PI},wave:{x:14.6,y:0,z:17,yaw:PI},lob:{x:44,z:31.4,yaw:.9,cam:.4},crate:{x:44,z:31.4,yaw:.9,cam:.4},prev:[[40,2,31],[60,3,24]]});
