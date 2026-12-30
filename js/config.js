// Konfiguracja: profile jakości, wytrzymałość materiałów, parametry broni.
export const LAYERS=['concrete','concrete_broken','brick','brick_core','plaster','lamperia','wallpaper','planks','wood_raw','corrugated','metal','rust','tile','carpet','ground','gypsum','ceiling','fabric','plastic','cardboard','sand','asphalt','snow','rock','moon','steel','kora','kamo','ciez','heli','meble','auto','ulica','czolg','autobus','furgon','szpital','magazyn','auta2'];
export const BASE_LAYERS=20;   // dalsze warstwy dociągają się dopiero dla map, które ich używają
export const L=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
export const METAL=[0,0,0,0,0,0,0,0,0,.55,.7,.15,0,0,0,0,0,0,0,0,0,0,0,0,0,.45,0,0,0,0,0,0,0,0,0,0,0,0,0];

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
  // --- druga partia: fam = broń podstawowa, od której nowa bierze animacje, uchwyty i zachowanie botów; sec = broń boczna ---
  mp:{name:'MP-18 „Osa”',kind:'Pistolet automatyczny',fam:'pistol',sec:1,vert:1,model:'mp',auto:1,rpm:980,dmg:18,struct:11,mag:20,reserve:120,spread:.024,adsSpread:.0062,pellets:1,range:48,
    kick:.0105,side:.0068,push:.030,rise:.060,recover:11,ads:.095,fov:58,reload:1.15,reloadEmpty:1.42,rtype:'mag',switchT:.155,loud:34,head:2.4,snd:{body:250,crack:.85,len:.15,tail:.45,punch:.6},hold:[.095,-.105,-.40],sprint:1.07},
  sc:{name:'PS-4 „Cień”',kind:'Pistolet z tłumikiem',fam:'pistol',sec:1,quiet:1,model:'sc',auto:0,rpm:400,dmg:34,struct:16,mag:12,reserve:60,spread:.010,adsSpread:.0021,pellets:1,range:64,
    kick:.011,side:.0038,push:.032,rise:.085,recover:11,ads:.092,fov:57,reload:1.0,reloadEmpty:1.24,rtype:'mag',switchT:.155,loud:9,head:3,snd:{body:230,crack:.10,len:.14,tail:.20,punch:.45},hold:[.095,-.105,-.40],sprint:1.08},
  de:{name:'P-50 „Orzeł”',kind:'Ciężki pistolet',fam:'pistol',sec:1,model:'de',auto:0,rpm:215,dmg:62,struct:58,mag:7,reserve:35,spread:.018,adsSpread:.0028,pellets:1,range:90,
    kick:.034,side:.0090,push:.072,rise:.210,recover:7.5,ads:.118,fov:56,reload:1.20,reloadEmpty:1.50,rtype:'mag',switchT:.20,loud:50,head:2.6,snd:{body:92,crack:1.1,len:.36,tail:1.15,punch:1.5},hold:[.098,-.112,-.40],sprint:1.03},
  mk:{name:'MK-9 „Bąk”',kind:'Mały pistolet maszynowy',fam:'smg',model:'mk',auto:1,rpm:1120,dmg:17,struct:10,mag:32,reserve:192,spread:.026,adsSpread:.0075,pellets:1,range:46,
    kick:.0066,side:.0070,push:.020,rise:.032,recover:12,ads:.088,fov:57,reload:1.10,reloadEmpty:1.38,rtype:'mag',switchT:.155,loud:36,head:2.3,snd:{body:235,crack:.85,len:.13,tail:.40,punch:.6},hold:[.105,-.125,-.31],sprint:1.09},
  pm:{name:'PM-5 „Ryś”',kind:'Pistolet maszynowy',fam:'smg',model:'pm',auto:1,rpm:770,dmg:25,struct:15,mag:30,reserve:180,spread:.016,adsSpread:.0034,pellets:1,range:78,
    kick:.0052,side:.0042,push:.022,rise:.030,recover:11,ads:.108,fov:54,reload:1.35,reloadEmpty:1.70,rtype:'mag',switchT:.195,loud:36,head:2.7,snd:{body:205,crack:.80,len:.18,tail:.55,punch:.7},hold:[.112,-.128,-.31],sprint:1.04},
  pp:{name:'PP-50 „Szerszeń”',kind:'Pistolet maszynowy, 50 naboi',fam:'smg',model:'pp',auto:1,rpm:860,dmg:21,struct:13,mag:50,reserve:200,spread:.019,adsSpread:.0046,pellets:1,range:68,
    kick:.0056,side:.0054,push:.022,rise:.030,recover:11,ads:.124,fov:55,reload:1.75,reloadEmpty:2.15,rtype:'mag',switchT:.215,loud:36,head:2.4,snd:{body:195,crack:.82,len:.17,tail:.50,punch:.7},hold:[.114,-.130,-.32],sprint:1.02},
  sd:{name:'SA-12 „Dzik”',kind:'Strzelba samopowtarzalna',fam:'shotgun',model:'sd',auto:0,rpm:215,dmg:11,struct:20,mag:8,reserve:40,spread:.060,adsSpread:.046,pellets:9,range:32,
    kick:.030,side:.010,push:.085,rise:.140,recover:6,ads:.175,fov:57,reload:1.85,reloadEmpty:2.25,rtype:'mag',switchT:.29,loud:46,head:1.7,snd:{body:92,crack:.75,len:.42,tail:1.05,punch:1.4},hold:[.118,-.132,-.33],sprint:.96},
  db:{name:'Dubeltówka „Burza”',kind:'Strzelba dwulufowa',fam:'shotgun',note:'Dwa strzały jeden po drugim, z bliska najmocniejsza strzelba w grze. Potem trzeba ją złamać i załadować.',model:'db',auto:0,rpm:320,dmg:17,struct:34,mag:2,reserve:32,spread:.066,adsSpread:.050,pellets:11,range:26,
    kick:.048,side:.013,push:.125,rise:.210,recover:5.2,ads:.150,fov:58,reload:1.75,rtype:'brk',switchT:.25,loud:50,head:1.6,snd:{body:74,crack:.85,len:.55,tail:1.4,punch:1.7},hold:[.120,-.130,-.31],sprint:1.02},
  ks:{name:'KS-47 „Wilk”',kind:'Karabin szturmowy',fam:'rifle',model:'ks',auto:1,rpm:600,dmg:37,struct:34,mag:30,reserve:120,spread:.014,adsSpread:.0024,pellets:1,range:118,
    kick:.0112,side:.0064,push:.044,rise:.060,recover:8.4,ads:.148,fov:52,reload:1.70,reloadEmpty:2.10,rtype:'mag',switchT:.255,loud:46,head:3.2,snd:{body:126,crack:1,len:.34,tail:1,punch:1.2},hold:[.115,-.130,-.335],sprint:.99},
  bp:{name:'BP-2 „Lis”',kind:'Karabin bezkolbowy',fam:'rifle',model:'bp',auto:1,rpm:660,dmg:30,struct:25,mag:30,reserve:120,spread:.012,adsSpread:.0011,pellets:1,range:132,
    kick:.0074,side:.0040,push:.032,rise:.045,recover:9.2,ads:.150,fov:42,reload:1.80,reloadEmpty:2.15,rtype:'mag',switchT:.250,loud:42,head:3.1,snd:{body:158,crack:1,len:.31,tail:.9,punch:.95},hold:[.112,-.132,-.37],sprint:.99},
  kt:{name:'KT-3 „Trójka”',kind:'Karabin, seria po trzy',fam:'rifle',note:'Jedno naciśnięcie to trzy szybkie strzały. Trzymaj spust, żeby strzelać kolejnymi seriami.',model:'kt',auto:1,burst:3,bgap:.165,rpm:960,dmg:35,struct:28,mag:30,reserve:150,spread:.012,adsSpread:.0015,pellets:1,range:128,
    kick:.0070,side:.0036,push:.034,rise:.046,recover:9.5,ads:.136,fov:49,reload:1.50,reloadEmpty:1.90,rtype:'mag',switchT:.240,loud:42,head:3,snd:{body:165,crack:1.05,len:.27,tail:.85,punch:1},hold:[.114,-.130,-.335],sprint:1},
  zb:{name:'KW-7 „Żubr”',kind:'Ciężki karabin',fam:'rifle',model:'zb',auto:1,rpm:500,dmg:44,struct:46,mag:20,reserve:100,spread:.017,adsSpread:.0019,pellets:1,range:140,
    kick:.0138,side:.0066,push:.052,rise:.075,recover:7.6,ads:.168,fov:48,reload:1.75,reloadEmpty:2.15,rtype:'mag',switchT:.285,loud:49,head:2.7,snd:{body:108,crack:1.08,len:.36,tail:1.1,punch:1.35},hold:[.118,-.134,-.335],sprint:.96},
  sl:{name:'SL-2 „Czapla”',kind:'Lekki karabin snajperski',fam:'sniper',note:'Lżejsza i szybsza od „Żurawia”. W tułów zostawia wrogowi trochę zdrowia, w głowę zabija.',model:'sl',auto:0,rpm:68,dmg:82,struct:60,mag:8,reserve:40,spread:.014,adsSpread:.0003,pellets:1,range:150,
    kick:.020,side:.0045,push:.075,rise:.105,recover:6,ads:.155,fov:22,reload:1.70,reloadEmpty:2.05,rtype:'mag',switchT:.245,loud:48,head:3,snd:{body:100,crack:1.1,len:.36,tail:1.2,punch:1.25},hold:[.12,-.136,-.33],pump:.8,bolt:1,scope:1,sprint:1.03},
  sw:{name:'SW-50 „Grzmot”',kind:'Ciężki karabin snajperski',fam:'sniper',note:'Samopowtarzalna, kaliber 12,7. Kruszy ściany i pojazdy, ale jest ciężka i mocno kopie.',model:'sw',auto:0,rpm:100,dmg:135,struct:240,mag:5,reserve:20,spread:.034,adsSpread:.0004,pellets:1,range:200,ap:1,
    kick:.052,side:.012,push:.150,rise:.200,recover:4.2,ads:.285,fov:19,reload:2.70,reloadEmpty:3.20,rtype:'mag',switchT:.42,loud:62,head:3,snd:{body:58,crack:1.25,len:.60,tail:1.8,punch:2},hold:[.128,-.146,-.33],scope:1,sprint:.86},
  km:{name:'KM-60 „Nosorożec”',kind:'Ciężki karabin maszynowy',fam:'lmg',model:'km',auto:1,rpm:560,dmg:36,struct:46,mag:100,reserve:200,spread:.030,adsSpread:.0042,pellets:1,range:120,
    kick:.0104,side:.0074,push:.050,rise:.060,recover:7.4,ads:.275,fov:52,reload:3.20,reloadEmpty:3.75,rtype:'mag',switchT:.40,loud:50,head:2.5,snd:{body:98,crack:1.05,len:.38,tail:1.15,punch:1.45},hold:[.130,-.156,-.31],sprint:.85},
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
