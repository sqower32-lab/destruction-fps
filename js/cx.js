// Chaos: wspólne parametry gry i spis efektów. Efekt nigdy nie zmienia gry na stałe: po każdej zmianie liczymy CX od nowa z tego, co właśnie działa,
// więc po ostatnim efekcie wszystko samo wraca do wartości z DEF. Poza trybem Chaos CX zawsze równa się DEF.
export const DEF={
  size:1,head:1,hand:1,foot:1,leg:1,gun:1,prop:1,          // wygląd
  grav:1,pg:1,jump:1,speed:1,sup:1,grip:1,slide:1,          // ruch: pg = grawitacja samych graczy, sup = mnożnik sprintu, grip = przyczepność
  nofall:0,nosp:0,hop:0,stam:0,noprone:0,
  dmg:1,me:1,rec:1,recR:0,rel:1,spread:1,bul:1,rc:0,home:0, // broń: me = własny mnożnik obrażeń, rc = rykoszety, home = rykoszet szuka wroga
  inf:0,one:0,mel:0,fm:0,noads:0,drift:null,
  frag:1,boom:1,fov:1,mb:0,vis:99,hidr:99,shk:0,dry:0,
  pitch:1,voice:1,echo:0,
  pts:1,xp:1,hp:0,peace:0,life:0,zone:null,hideMap:0};
export const CX={...DEF,inp:null};
// parametry z tej samej grupy nie łączą się ze sobą
const GR={pg:'grav',grav:'grav',nosp:'speed',sup:'speed',speed:'speed',jump:'jump',hop:'jump',grip:'grip',slide:'grip',size:'size',head:'head',hand:'hand',foot:'leg',leg:'leg',gun:'gunsize',prop:'prop',
  rc:'bul',bul:'bul',home:'bul',dmg:'dmg',rec:'rec',recR:'rec',rel:'ammo',inf:'ammo',one:'ammo',mel:'gun',fm:'fm',noads:'aim',fov:'fov',pitch:'snd',voice:'voice',echo:'echo',peace:'team',hp:'hp',life:'life',pts:'pts',xp:'xp',frag:'frag',boom:'boom',mb:'mb',shk:'shk',vis:'air'};
// kategorie: litera, nazwa, kolor
export const CATS={A:['Postać','#7ee081'],B:['Broń','#ff8a5c'],C:['Fizyka i otoczenie','#ffd21f'],D:['Pogoda i światło','#6fc8ff'],E:['Obraz i dźwięk','#c79bff'],F:['Teleportacja','#4fe3d1'],G:['Wydarzenia','#ff5a7a'],H:['Interfejs i sterowanie','#a8bfc5'],I:['Drużyny','#5b9bff']};
// rzadkość: nazwa i waga w losowaniu; 4 = tylko z głosowania, 5 = tylko z panelu gospodarza
export const RAR=[['Zwykły',10],['Rzadki',4],['Legendarny',1.2],['Mityczny',.4],['Od społeczności',0],['Tylko dla gospodarza',0]];
export const REG=new Map();
let cur='A';export const cat=c=>{cur=c};
// id, znak, nazwa, opis, reszta: p parametry, g grupy, lv poziom chaosu, ra rzadkość, T czas, now = jednorazowy, on/up/off/hit/kill/... funkcje
export const E=(id,ic,n,d,o={})=>{const g=new Set(o.g?o.g.split(' '):[]);if(o.p&&typeof o.p==='object')for(const k in o.p)if(GR[k])g.add(GR[k]);REG.set(id,{lv:1,ra:0,T:30,...o,id,ic,n,d,c:cur,g})};
// teksty, które gospodarz wysyła wszystkim: idzie sam klucz, a każdy widzi zdanie w swoim języku
export const MSG={};
export const clash=(a,b)=>{for(const k of a.g)if(b.g.has(k))return true;return a.solo||b.solo||!!a.no?.includes(b.id)||!!b.no?.includes(a.id)};
