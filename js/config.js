// Konfiguracja: profile jakości, wytrzymałość materiałów, parametry broni.
export const LAYERS=['concrete','concrete_broken','brick','brick_core','plaster','lamperia','wallpaper','planks','wood_raw','corrugated','metal','rust','tile','carpet','ground','gypsum','ceiling','fabric','plastic','cardboard','sand','asphalt','snow','rock','moon','steel'];
export const BASE_LAYERS=20;   // dalsze warstwy dociągają się dopiero dla map, które ich używają
export const L=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
export const METAL=[0,0,0,0,0,0,0,0,0,.55,.7,.15,0,0,0,0,0,0,0,0,0,0,0,0,0,.45];

// Profile jakości. debris = aktywne bryły fizyczne, rubble = zamrożony gruz, bits = drobne okruchy, parts = cząsteczki
export const QUALITY={
  low:   {label:'Niska',   tex:512, scale:.76,rs:.56,maxPR:1,   shadow:1024,shadowEvery:2,shFull:6,ao:0,vol:0,bloom:1,taa:1,dof:0,debris:60, rubble:220, bits:140,parts:220, decals:90, ragdolls:0,lights:1,lod:9},
  medium:{label:'Średnia',tex:512, scale:.95,rs:.68,maxPR:1.25,shadow:2048,shadowEvery:2,shFull:5,ao:1,vol:1,bloom:1,taa:1,dof:0,debris:120,rubble:500, bits:320,parts:420, decals:160,ragdolls:2,lights:1,lod:14},
  high:  {label:'Wysoka',  tex:1024,scale:1,  rs:.76,maxPR:1.5, shadow:2048,shadowEvery:1,shFull:4,ao:1,vol:1,bloom:1,taa:2,dof:1,debris:220,rubble:1000,bits:600,parts:800, decals:260,ragdolls:4,lights:2,lod:22},
  ultra: {label:'Maksymalna', tex:1024,scale:1,  rs:1,  maxPR:2,   shadow:4096,shadowEvery:1,shFull:3,ao:2,vol:2,bloom:1,taa:2,dof:1,debris:360,rubble:1800,bits:1000,parts:1300,decals:400,ragdolls:6,lights:2,lod:40},
  // osobny tryb obrazu: noc, deszcz, odbicia w mokrym asfalcie, stożki światła i miasto dookoła mapy
  kino:  {label:'Ultra',cine:1,tex:1024,scale:1,rs:.80,maxPR:1.5,shadow:2048,shadowEvery:1,shFull:4,ao:1,vol:1,bloom:1,taa:2,dof:1,debris:300,rubble:1400,bits:800,parts:1100,decals:340,ragdolls:5,lights:2,lod:30},
  // to samo i jeszcze: cienie latarni i reflektorów, głębia w murach i asfalcie, neony odbite w lakierze i szkle, gęstsze odbicia
  super: {label:'Super Ultra',cine:2,tex:1024,scale:1,rs:.92,maxPR:2,shadow:4096,shadowEvery:1,shFull:3,ao:2,vol:2,bloom:1,taa:2,dof:1,debris:360,rubble:1800,bits:1000,parts:1300,decals:400,ragdolls:6,lights:2,lod:40},
};

// Szybki wybór grafiki: jednym kliknięciem ustawia profil i efekty. Na telefonie najwyższy jest profil "high", bo ultra nie mieści się w pamięci.
export const GFX={
  perf:{t:'Wydajność',d:'Najwięcej klatek: niższa rozdzielczość, proste cienie, mniej odłamków.',set:()=>({q:'low',adapt:true,mb:false,dof:false})},
  bal:{t:'Normalna',d:'Ładny obraz i płynna gra na większości komputerów.',set:m=>({q:m?'medium':'high',adapt:true,mb:true,dof:!m})},
  max:{t:'Maksymalna',d:'Pełna rozdzielczość, ostre cienie i najwięcej odłamków. Wymaga mocnego sprzętu.',set:m=>({q:m?'high':'ultra',adapt:!!m,mb:true,dof:true})},
  kino:{t:'Ultra',d:'Osobny tryb obrazu: noc, deszcz, odbicia w mokrym asfalcie, neony i smugi światła. Potrzebuje bardzo mocnej karty graficznej.',set:()=>({q:'kino',adapt:true,mb:true,dof:true})},
  super:{t:'Super Ultra',d:'Ultra z cieniami od latarni i reflektorów, głębią w murach i neonami odbitymi w lakierze. Tylko dla najmocniejszych kart graficznych.',set:()=>({q:'super',adapt:true,mb:true,dof:true})}};
export const gfxOf=(q,m)=>q==='kino'||q==='super'?q:q==='low'?'perf':q==='ultra'||m&&q==='high'?'max':'bal';

// Materiały konstrukcyjne: hp na komórkę, wielkość komórki, sposób podparcia i przebijalność
export const MATS={
  concrete:{hp:150,cell:.42,core:'concrete_broken',chunk:'concrete',nv:3,density:2.3,support:'all',   pen:0,  dust:[.60,.58,.55],snd:'stone',pattern:'voronoi'},
  brick:   {hp:62,cell:.25,core:'brick_core',     chunk:'brick',   nv:3,density:1.8,support:'bottom',pen:0,  dust:[.62,.46,.38],snd:'brick',pattern:'brick'},
  drywall: {hp:24, cell:.38,core:'gypsum',         chunk:'gypsum',  nv:2,density:.8, support:'all',   pen:.72,dust:[.82,.80,.77],snd:'plaster',pattern:'voronoi'},
  wood:    {hp:42, cell:.2, core:'wood_raw',       chunk:'wood',    nv:3,density:.6, support:'all',   pen:.62,dust:[.52,.42,.31],snd:'wood',pattern:'planks'},
  metal:   {hp:85,cell:.25,core:'corrugated',     chunk:'metal',   nv:2,density:2,  support:'all',   pen:.35,dust:[.45,.42,.40],snd:'metal',pattern:'sheet'},
};
export const STAIR={rise:.175,run:.3};

// Pociski z granatnika i bazooki: prędkość na starcie i w locie, opadanie, dodatkowe obrażenia przy trafieniu wprost w pojazd
export const PROJ={gl:{v:33,vm:0,g:11,veh:0},rocket:{v:24,vm:62,g:1.2,veh:145}};

// Broń. struct = obrażenia konstrukcji na pocisk, kick/side = odrzut, spread w radianach
export const WEAPONS={
  rifle:{name:'KR-7 „Kruk”',kind:'Karabin szturmowy',model:'rifle',auto:1,rpm:690,dmg:31,struct:26,mag:30,reserve:150,spread:.011,adsSpread:.0016,pellets:1,range:120,
    kick:0.008,side:.0045,push:.035,rise:.05,recover:9,ads:0.136,fov:50,reload:1.505,reloadEmpty:1.925,rtype:'mag',switchT:0.244,loud:42,head:3.2,snd:{body:150,crack:1,len:.32,tail:.9,punch:1},hold:[.115,-.130,-.335],sprint:1},
  shotgun:{name:'Młot 12',kind:'Strzelba pump-action',model:'shotgun',auto:0,rpm:72,dmg:15,struct:27,mag:7,reserve:42,spread:.052,adsSpread:.038,pellets:9,range:38,
    kick:0.036,side:.010,push:.10,rise:.17,recover:5.5,ads:0.163,fov:58,reload:0.434,rtype:'shell',switchT:0.29,loud:46,head:1.8,snd:{body:85,crack:.75,len:.5,tail:1.2,punch:1.5},hold:[.12,-.135,-.29],pump:.42,sprint:.97},
  smg:{name:'Szept PM',kind:'Pistolet maszynowy z tłumikiem',model:'smg',auto:1,rpm:880,dmg:20,struct:13,mag:32,reserve:192,spread:.018,adsSpread:.005,pellets:1,range:70,
    kick:0.005,side:.0052,push:.02,rise:.028,recover:11,ads:0.102,fov:55,reload:1.225,reloadEmpty:1.54,rtype:'mag',switchT:0.186,loud:11,head:2.6,snd:{body:240,crack:.12,len:.16,tail:.25,punch:.55},hold:[.11,-.13,-.27],sprint:1.05},
  pistol:{name:'P-9 „Jeż”',kind:'Pistolet',model:'pistol',auto:0,rpm:420,dmg:36,struct:20,mag:15,reserve:75,spread:.012,adsSpread:.003,pellets:1,range:70,
    kick:0.015,side:.005,push:.04,rise:.11,recover:10,ads:0.088,fov:58,reload:1.015,reloadEmpty:1.26,rtype:'mag',switchT:0.151,loud:34,head:2.8,snd:{body:210,crack:.8,len:.22,tail:.6,punch:.7},hold:[.095,-.105,-.40],sprint:1.08},
  launcher:{name:'GR-6 „Taran”',kind:'Granatnik rewolwerowy',model:'launcher',auto:0,rpm:85,dmg:0,struct:0,mag:6,reserve:0,spread:.006,adsSpread:.002,pellets:1,range:0,
    kick:0.04,side:.008,push:.09,rise:.14,recover:5,ads:0.177,fov:56,reload:0.546,rtype:'cyl',switchT:0.319,loud:30,snd:{body:95,crack:.05,len:.26,tail:.5,punch:1.1},hold:[.125,-.155,-.28],projectile:'gl',sprint:.93},
  // jedna rakieta w rurze i dwie w zapasie, przeładowanie po każdym strzale
  bazooka:{name:'BR-1 „Grom”',kind:'Bazooka',note:'Jedna rakieta w rurze i dwie w zapasie, przeładowanie po każdym strzale. Skrzynka z amunicją daje jedną.',model:'bazooka',auto:0,rpm:60,dmg:0,struct:0,mag:1,reserve:2,spread:.012,adsSpread:.0012,pellets:1,range:0,
    kick:.030,side:.010,push:.13,rise:.10,recover:4.5,ads:.24,fov:54,reload:2.35,rtype:'rocket',switchT:.38,loud:60,snd:{body:62,crack:.55,len:.62,tail:1.6,punch:1.7},hold:[.150,-.120,-.300],projectile:'rocket',sprint:.88},
  lmg:{name:'UK-9 „Młyn”',kind:'Karabin maszynowy',model:'lmg',auto:1,rpm:640,dmg:29,struct:36,mag:80,reserve:240,spread:.024,adsSpread:.0034,pellets:1,range:110,
    kick:.0085,side:.0062,push:.04,rise:.05,recover:8,ads:.235,fov:52,reload:2.7,reloadEmpty:3.2,rtype:'mag',switchT:.34,loud:46,head:2.6,snd:{body:118,crack:1,len:.34,tail:1,punch:1.25},hold:[.125,-.150,-.31],sprint:.9},
  sniper:{name:'SR-1 „Żuraw”',kind:'Karabin snajperski',model:'sniper',auto:0,rpm:56,dmg:112,struct:95,mag:5,reserve:30,spread:.017,adsSpread:.0003,pellets:1,range:165,
    kick:.030,side:.006,push:.10,rise:.14,recover:5,ads:.20,fov:19,reload:2.0,reloadEmpty:2.4,rtype:'mag',switchT:.30,loud:55,head:3,snd:{body:76,crack:1.15,len:.46,tail:1.5,punch:1.6},hold:[.12,-.140,-.33],pump:.8,bolt:1,scope:1,sprint:.95},
  dmr:{name:'WS-5 „Sokół”',kind:'Karabin wyborowy',model:'dmr',auto:0,rpm:300,dmg:54,struct:46,mag:15,reserve:75,spread:.020,adsSpread:.0007,pellets:1,range:145,
    kick:.017,side:.0048,push:.055,rise:.09,recover:7,ads:.185,fov:29,reload:1.75,reloadEmpty:2.15,rtype:'mag',switchT:.27,loud:48,head:2.4,snd:{body:104,crack:1.1,len:.36,tail:1.15,punch:1.25},hold:[.118,-.136,-.33],scope:3,sprint:.98},
  revolver:{name:'R-44 „Byk”',kind:'Rewolwer',model:'revolver',auto:0,rpm:165,dmg:74,struct:50,mag:6,reserve:42,spread:.014,adsSpread:.0022,pellets:1,range:85,
    kick:.034,side:.008,push:.07,rise:.22,recover:7,ads:.11,fov:56,reload:.27,rtype:'cyl',switchT:.19,loud:48,head:2.4,snd:{body:104,crack:1.05,len:.34,tail:1.1,punch:1.45},hold:[.095,-.108,-.40],sprint:1.04},
  // broń z sekretów: impuls z cewek przechodzi przez ściany; beam = widoczna smuga
  coil:{name:'X-7 „Iskra”',kind:'Karabin cewkowy',note:'Broń eksperymentalna z sekretów. Impuls przechodzi przez ściany i mocno rani pojazdy.',model:'coil',auto:0,rpm:130,dmg:82,struct:170,mag:8,reserve:40,spread:.012,adsSpread:.0006,pellets:1,range:160,
    kick:.020,side:.003,push:.09,rise:.07,recover:6,ads:.17,fov:50,reload:1.9,reloadEmpty:2.2,rtype:'mag',switchT:.30,loud:40,head:2,snd:{body:300,crack:.35,len:.42,tail:1.5,punch:1.1},hold:[.120,-.150,-.31],beam:1,ap:1,sprint:.97},
};
export const EXPLOSIONS={
  mina:   {r:5.4,dmg:130,struct:420,sr:1.2,force:11},
  mini:   {r:1.8,dmg:24,struct:90,sr:.45,force:3},
  frag:   {r:5.6,dmg:135,struct:260,sr:1.15,force:9},
  grenade:{r:4.8,dmg:120,struct:460,sr:1.28,force:10},
  gl:     {r:4.3,dmg:98, struct:320,sr:1.15,force:9},
  rocket: {r:4.9,dmg:150,struct:900,sr:1.45,force:13},
  charge: {r:4.2,dmg:170,struct:1500,sr:1.22,force:13},
  bunker: {r:8.5,dmg:230,struct:2600,sr:3.1,force:15},
  cistern:{r:9.5,dmg:260,struct:1900,sr:2.9,force:17},
  shell:  {r:3.9,dmg:150,struct:1250,sr:1.35,force:12},
  missile:{r:7.2,dmg:220,struct:2300,sr:2.7,force:15},
  wreck:  {r:5.2,dmg:110,struct:420,sr:1.2,force:11},
  meteor: {r:6.2,dmg:165,struct:2100,sr:2.2,force:16},
  spark:  {r:3.4,dmg:130,struct:300,sr:.9,force:8},
  c4:     {r:13,dmg:460,struct:2300,sr:2.6,force:18},
  crush:  {r:4.4,dmg:330,struct:1700,sr:1.6,force:14},
  mortar: {r:4.6,dmg:165,struct:1050,sr:1.35,force:13},
  kan:    {r:5.4,dmg:165,struct:520,sr:1.45,force:12},
  zom:    {r:3.9,dmg:95,struct:420,sr:1.05,force:9},
  zrock:  {r:3.2,dmg:62,struct:900,sr:1.0,force:9},
  barrel: {r:5.4,dmg:140,struct:600,sr:1.7,force:12},
};
export const DIFF={
  easy:  {label:'Łatwy', hp:.8, dmg:.38, react:1.5,acc:1.7,count:.75},
  normal:{label:'Normalny',hp:1,dmg:.62,react:1,  acc:1.15,count:1},
  hard:  {label:'Trudny',hp:1.2,dmg:1.05,react:.65,acc:.8,count:1.3},
};
// Grupy kolizji Rapier: (członkostwo<<16)|filtr
const g=(m,f)=>((m<<16)|f)>>>0;
export const G={WORLD:1,DEBRIS:2,PLAYER:4,ENEMY:8,PROP:16,GLASS:32,RAG:64,VEH:128,ZBAR:256};
export const GRP={world:g(G.WORLD,0xffff),glass:g(G.GLASS,G.PLAYER|G.PROP|G.DEBRIS),debris:g(G.DEBRIS,G.WORLD|G.PROP),slab:g(G.PROP,0xffff),fall:g(G.PROP,0),prop:g(G.PROP,0xffff),zbar:g(G.ZBAR,G.PLAYER),limit:g(G.ZBAR,G.PLAYER|G.VEH|G.PROP|G.RAG),player:g(G.PLAYER,G.WORLD|G.PROP|G.GLASS|G.ENEMY|G.ZBAR),enemy:g(G.ENEMY,G.PLAYER),rag:g(G.RAG,G.WORLD|G.PROP),
  veh:g(G.VEH,G.WORLD|G.PROP|G.VEH|G.PLAYER|G.ZBAR),man:g(G.VEH,G.RAG),
  // pojazdy zatrzymują pociski i ludzi, ale nie zasłaniają widoku botom
  qMove:g(G.PLAYER,G.WORLD|G.PROP|G.GLASS|G.ENEMY|G.VEH|G.ZBAR),qBullet:g(0xffff,G.WORLD|G.PROP|G.GLASS|G.ENEMY|G.VEH),qSight:g(G.WORLD|G.PROP|G.PLAYER|G.ENEMY,G.WORLD|G.PROP),qSolid:g(0xffff,G.WORLD|G.PROP|G.GLASS|G.VEH),qRam:g(G.WORLD|G.PROP|G.PLAYER,G.WORLD|G.PROP|G.GLASS)};

// Spadochron otwierany skokiem i zrzut z nieba w Dominacji są wyłączone. Zostaje tylko przy wyskoku z lecącego śmigłowca.
export const para=()=>!!globalThis.__PARA;
