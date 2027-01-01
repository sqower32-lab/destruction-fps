// Battle Royale: przedmioty, rzadkości, plecak z limitem miejsca, łupy leżące na mapie, skrzynie i worki po poległych.
import {fill} from './arms.js';
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {M} from './render.js';
import {WEAPONS,GRP} from './config.js';
import {rng,clamp,smooth,rnd,pick} from './util.js';
import {allow} from './loadout.js';
import {kitLoad} from './kit.js';
import {Sito} from './sito.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const RAR=[{t:'Zwykły',c:'#b7c3c7',g:[.75,.85,.9]},{t:'Niezwykły',c:'#5fd66b',g:[.35,2.2,.5]},{t:'Rzadki',c:'#46a6ff',g:[.35,1.5,4]},{t:'Epicki',c:'#b968ff',g:[2.2,.55,4.2]},{t:'Legendarny',c:'#ffb224',g:[5,2.6,.35]}];
export const AMMO=['pist','smg','ar','shot','snip','lmg','spec'];
// w = ile miejsca zajmuje sztuka, s = największy stos w jednym polu, m = model, use = czas użycia, hp i pl = zdrowie i płyty
export const IT={
  pist:{t:'Naboje pistoletowe',g:'am',w:.5,s:60,m:'am_pist',pk:[15,30]},smg:{t:'Naboje PM',g:'am',w:.45,s:90,m:'am_smg',pk:[30,60]},ar:{t:'Naboje karabinowe',g:'am',w:.65,s:90,m:'am_ar',pk:[30,60]},shot:{t:'Naboje do strzelby',g:'am',w:1.6,s:24,m:'am_shot',pk:[8,16]},snip:{t:'Naboje snajperskie',g:'am',w:2.4,s:20,m:'am_snip',pk:[5,10]},lmg:{t:'Naboje do karabinu maszynowego',g:'am',w:.6,s:150,m:'am_lmg',pk:[40,80]},spec:{t:'Amunicja specjalna',g:'am',w:9,s:6,m:'am_spec',pk:[1,2]},
  bandaz:{t:'Bandaż',d:'+15 zdrowia, najwyżej do 75',g:'med',w:4,s:10,m:'bandaz',use:2.2,hp:15,cap:75,r:0,pk:[2,4]},apt_s:{t:'Mała apteczka',d:'+40 zdrowia',g:'med',w:14,s:3,m:'apt_s',use:3.6,hp:40,cap:100,r:1},apt_d:{t:'Duża apteczka',d:'+75 zdrowia',g:'med',w:28,s:2,m:'apt_d',use:5.4,hp:75,cap:100,r:2},zestaw:{t:'Zestaw medyczny',d:'Pełne zdrowie i minuta powolnego leczenia',g:'med',w:38,s:1,m:'zestaw',use:7,hp:100,cap:100,reg:60,r:3},
  plyta:{t:'Płyta pancerza',d:'+50 pancerza',g:'arm',w:10,s:4,m:'plyta',use:2.1,pl:50,r:1,pk:[1,2]},naprawa:{t:'Zestaw naprawczy',d:'Naprawia całą kamizelkę',g:'arm',w:30,s:1,m:'naprawa',use:4.6,pl:999,r:3},
  frag:{t:'Granat odłamkowy',g:'gr',w:9,s:2,m:'!grenade',r:1},flash:{t:'Granat błyskowy',g:'gr',w:7,s:2,m:'!grenade',tint:[1.6,1.75,1.8],r:1},smk:{t:'Granat dymny',g:'gr',w:7,s:2,m:'!grenade',tint:[.6,.75,.85],r:1},
  kanister:{t:'Kanister z paliwem',d:'Dolewa 40 litrów do pojazdu. Można nim rzucić i wysadzić go strzałem',g:'too',w:34,s:1,m:'kanister',r:1},karta:{t:'Karta dostępu',d:'Otwiera tajny bunkier na Wzgórzach albo pod górą Kruk',g:'too',w:2,s:3,m:'karta',r:4},
  rdzen:{t:'Rdzeń meteorytu',d:'40 s lekkości: wyższy skok, szybszy bieg',g:'too',w:16,s:2,m:'rdzen',use:2.0,fx:40,r:4},// max = pełny stan: sztuka haka to jedno użycie, a sztuka młota to jedno uderzenie; gd = działa od razu, bez opatrywania
  hak:{t:'Hak z liną',d:'5 użyć. Wciąga Cię na dach, ścianę albo belkę',g:'too',w:2.4,s:5,max:5,m:'hak',gd:1,r:2},mlot:{t:'Młot',d:'Rozbija ściany. Wytrzymuje 30 uderzeń',g:'too',w:.6,s:30,max:30,m:'mlot',gd:1,r:1},
  paczka:{t:'Paczka amunicji',d:'Naboje pasujące do obu Twoich broni',g:'too',w:10,s:3,m:'ammo',use:1.8,am:1,r:2},apt_r:{t:'Apteczka polowa',d:'Rzucasz ją na ziemię, a przez 20 sekund leczy drużynę w pobliżu',g:'too',w:14,s:2,m:'medb',gd:1,r:2},
  nota:{t:'Kartka z cyframi',d:'Połowa kodu do bunkra pod górą Kruk',g:'too',w:0,s:2,m:'nota',r:4}};
export const VEST=[null,{t:'Kevlar I',a:.30,p:50,c:[.95,.92,.84]},{t:'Kevlar II',a:.40,p:100,c:[.55,.66,.46]},{t:'Kevlar III',a:.48,p:150,c:[.46,.56,.72]},{t:'Kevlar IV',a:.56,p:200,c:[.34,.32,.36]}];
export const PACK=[{t:'Kieszenie',v:60},{t:'Mały plecak',v:130,c:[.95,.86,.66]},{t:'Średni plecak',v:190,c:[.52,.66,.44]},{t:'Duży plecak',v:260,c:[.42,.52,.70],b:1},{t:'Plecak wojskowy',v:340,c:[.40,.43,.32],b:1}];
export const GUNA=fill({pistol:'pist',revolver:'pist',smg:'smg',rifle:'ar',dmr:'ar',sniper:'snip',lmg:'lmg',shotgun:'shot',coil:'spec',launcher:'spec',bazooka:'spec'},{mp:'pist'});
export const GUNS=Object.keys(GUNA);
// broń bez wyposażenia; im rzadszy egzemplarz, tym więcej dodatków, a nie obrażeń
const KIT=fill({pistol:[{},{rail:'laser'},{rail:'laser',mag:'ext'},{muzzle:'comp',mag:'ext',rail:'laser'},{muzzle:'supp',mag:'ext',rail:'laser',bolt:'slick'}],revolver:[{},{stock:'light'},{stock:'light',bolt:'slick'},{muzzle:'short',stock:'sport',bolt:'slick'},{muzzle:'heavy',stock:'sport',bolt:'rapid'}],smg:[{},{rail:'laser'},{rail:'laser',mag:'ext'},{stock:'light',mag:'ext',rail:'laser'},{stock:'sport',mag:'drum',rail:'laser',bolt:'slick'}],
  rifle:[{},{rail:'grip'},{rail:'grip',mag:'ext'},{muzzle:'comp',rail:'grip',mag:'ext'},{sight:'x3',muzzle:'comp',rail:'grip',mag:'ext',stock:'heavy'}],dmr:[{},{stock:'light'},{mag:'ext',stock:'light'},{muzzle:'comp',mag:'ext',stock:'light'},{muzzle:'supp',mag:'ext',bolt:'match',stock:'heavy'}],sniper:[{},{stock:'light'},{mag:'ext',stock:'light'},{mag:'ext',muzzle:'comp',stock:'light'},{mag:'ext',muzzle:'supp',stock:'sport',bolt:'slick'}],
  lmg:[{},{rail:'grip'},{rail:'grip',bolt:'slick'},{muzzle:'comp',rail:'grip',bolt:'slick'},{sight:'x3',muzzle:'comp',rail:'grip',mag:'ext',stock:'heavy'}],shotgun:[{},{rail:'laser'},{rail:'laser',mag:'ext'},{sight:'dot',rail:'laser',mag:'ext'},{sight:'dot',muzzle:'heavy',mag:'ext',bolt:'rapid'}],coil:[{},{},{},{mag:'fast'},{mag:'ext',sight:'x3'}],launcher:[{},{},{},{},{}],bazooka:[{},{},{},{bolt:'slick'},{bolt:'slick',stock:'light'}]});
const PAINT=fill({pistol:'zar',revolver:'zar',smg:'zar',rifle:'zar',dmr:'zar',sniper:'zar',lmg:'zar',shotgun:'zar'});
export const kitOf=(k,r)=>{const o={muzzle:'none',mag:'none',ammo:'none',stock:'none',bolt:'none',rail:'none',paint:'none',charm:'none'};for(const[s,v]of Object.entries(KIT[k]?.[r]||{}))if(allow(k,s).includes(v))o[s]=v;return o};
export const itemT=i=>i.id==='gun'?WEAPONS[i.k].name:i.id==='vest'?VEST[i.l].t:i.id==='pack'?PACK[i.l].t:IT[i.id].t;
export const itemR=i=>i.id==='gun'?i.r:i.id==='vest'||i.id==='pack'?[0,0,1,2,4][i.l]:IT[i.id].r??0;
// --- plecak ---
export class Bag{
  constructor(){this.n={};this.l=0;this.card=0}
  get cap(){return PACK[this.l].v}
  get used(){let s=0;for(const k in this.n)s+=this.n[k]*IT[k].w;return s}
  get free(){return this.cap-this.used}
  has(k){return this.n[k]||0}
  // zwraca, ile sztuk naprawdę się zmieściło
  add(k,n){const f=Math.max(0,Math.min(n,Math.floor((this.free+1e-6)/IT[k].w),(IT[k].max||1e9)-this.has(k)));if(f)this.n[k]=this.has(k)+f;return f}
  take(k,n=1){const t=Math.min(n,this.has(k));if(t){this.n[k]-=t;if(this.n[k]<=0)delete this.n[k]}return t}
  // pola na ekranie: duże stosy zajmują kilka pól
  slots(){const o=[];for(const k of Object.keys(IT)){let n=this.has(k);while(n>0){const q=Math.min(n,IT[k].s);o.push({id:k,n:q});n-=q}}return o}
}
// --- losowanie łupów; t = ryzyko miejsca 1-3, 4 = legendarna skrzynia ---
const RT=[null,[.60,.28,.10,.02,0],[.40,.33,.20,.06,.01],[.24,.31,.29,.13,.03],[0,0,.34,.44,.22]];
const wpick=(R,o)=>{let s=0;for(const k in o)s+=o[k];let x=R()*s;for(const k in o){x-=o[k];if(x<=0)return k}return Object.keys(o)[0]};
const rar=(R,t)=>{let x=R();for(let i=0;i<5;i++){x-=RT[t][i];if(x<=0)return i}return 0};
const GT=[null,{pistol:3,sc:1.2,mp:1,revolver:1.4,de:.8,smg:1.4,mk:1.6,pm:1.4,pp:.8,shotgun:1.6,db:1.4,sd:.5,rifle:1.4,ks:1.2,kt:.6,dmr:.6,sl:.5},{sc:1,mp:1,revolver:1,de:1.2,smg:1.2,mk:1,pm:1.4,pp:1.2,shotgun:1.4,db:1,sd:1,rifle:1.8,ks:1.8,bp:1.2,kt:1.2,zb:.8,dmr:1.4,sl:1,lmg:1,km:.4,sniper:.6},{de:1,smg:1,pm:1,pp:1.2,shotgun:.8,sd:1.4,rifle:1.6,ks:1.6,bp:1.4,kt:1.4,zb:1.4,dmr:2.2,sl:1.2,lmg:1.6,km:1,sniper:1.3,sw:.4,coil:.3},{rifle:1.4,ks:1.4,bp:1.4,kt:1.2,zb:1.6,dmr:2,lmg:1.8,km:1.6,sniper:2.4,sw:1.8,sl:1,pp:1,smg:1,sd:1,coil:1.6,launcher:1,bazooka:1.2}];
export function gun(R,t,k){k=k||wpick(R,GT[t]);const r=Math.max(k==='coil'||k==='launcher'||k==='bazooka'?3:0,rar(R,t));return{id:'gun',k,r,n:1,mag:Math.max(1,Math.round(WEAPONS[k].mag*(.4+.6*R())))}}
export const ammoOf=(R,k,f=1)=>{const a=GUNA[k],p=IT[a].pk;return{id:a,n:Math.max(1,Math.round((p[0]+(p[1]-p[0])*R())*f))}};
const LV=(R,t)=>{const x=R();return t===1?(x<.75?1:2):t===2?(x<.40?1:x<.88?2:3):t===3?(x<.2?1:x<.66?2:x<.95?3:4):x<.55?3:4};
const med=(R,t)=>{const k=wpick(R,t===1?{bandaz:8,apt_s:3,apt_d:.4}:t===2?{bandaz:5,apt_s:4,apt_d:1.4,zestaw:.2}:{bandaz:3,apt_s:4,apt_d:2.6,zestaw:.8});return{id:k,n:k==='bandaz'?2+(R()*3|0):1}};
// sprzęt: hak ma pięć użyć, a młot bywa trochę zużyty
const gad=(R,o={hak:3,mlot:3,paczka:4,apt_r:3})=>{const k=wpick(R,o);return{id:k,n:k==='hak'?5:k==='mlot'?18+(R()*13|0):1}};
// pojedyncze miejsce na podłodze: zwykle broń z amunicją, czasem reszta wyposażenia
export function roll(R,t){const k=wpick(R,{gun:t===1?28:33,am:25,med:17,arm:7+t*2,gr:7,vest:5+t,pack:5+t*.6,fuel:2,gad:9+t});
  if(k==='gun'){const g=gun(R,t),o=[g];if(R()<.82)o.push(ammoOf(R,g.k));return o}if(k==='am')return[ammoOf(R,wpick(R,GT[t])),...(R()<.3?[ammoOf(R,wpick(R,GT[t]))]:[])];if(k==='med')return[med(R,t)];if(k==='arm')return[{id:R()<.06*t?'naprawa':'plyta',n:1}];if(k==='gr')return[{id:wpick(R,{frag:5,flash:2,smk:2}),n:1}];if(k==='vest')return[{id:'vest',l:LV(R,t),n:1}];if(k==='pack')return[{id:'pack',l:LV(R,t),n:1}];if(k==='gad')return[gad(R)];return[{id:'kanister',n:1}]}
export const CHEST={a:{t:'Skrzynia',c:[2.2,1.6,.5]},b:{t:'Wojskowa skrzynia',c:[.5,2.6,.6]},c:{t:'Legendarna skrzynia',c:[5,2.8,.4]},d:{t:'Skrzynia medyczna',c:[3.6,.4,.3]},e:{t:'Skrzynia z amunicją',c:[3.2,1.8,.3]},f:{t:'Zrzut',c:[5,2.8,.4]},g:{t:'Rdzeń meteorytu',c:[.5,3.2,4.6]}};
export function chestLoot(R,k,t){const o=[];if(k==='a'){const g=gun(R,Math.min(2,t));o.push(g,ammoOf(R,g.k,1.2),{id:'bandaz',n:3});if(R()<.5)o.push({id:'pack',l:1,n:1});if(R()<.5)o.push({id:'plyta',n:1})}
  else if(k==='b'){const g=gun(R,3);o.push(g,ammoOf(R,g.k,1.5),R()<.55?{id:'vest',l:R()<.7?2:3,n:1}:{id:'pack',l:R()<.7?2:3,n:1},{id:'plyta',n:2},{id:pick(['frag','flash','smk']),n:1});if(R()<.55)o.push(gad(R))}
  else if(k==='c'){const g=gun(R,4);o.push(g,ammoOf(R,g.k,2),R()<.5?{id:'vest',l:4,n:1}:{id:'pack',l:4,n:1},R()<.5?{id:'naprawa',n:1}:{id:'zestaw',n:1},{id:'frag',n:2});if(R()<.45)o.push({id:'karta',n:1});o.push(gad(R,{hak:3,mlot:1.5,paczka:2}))}
  else if(k==='d')o.push({id:'bandaz',n:5},{id:'apt_s',n:2},{id:'apt_d',n:1},...(R()<.4?[{id:'zestaw',n:1}]:[]),{id:'plyta',n:1},...(R()<.6?[{id:'apt_r',n:1}]:[]));
  else{const s=['pist','smg','ar','shot','snip','lmg'].sort(()=>R()-.5).slice(0,4);for(const a of s)o.push({id:a,n:IT[a].pk[1]});if(R()<.35)o.push({id:'spec',n:1});if(R()<.7)o.push({id:'paczka',n:1})}return o}
// --- modele ---
let IP=null;export const itemLoad=()=>IP||=fetch('assets/br/items.json').then(r=>{if(!r.ok)throw new Error('items '+r.status);return r.json()}).then(async d=>{const o={};for(const k in d)o[k]=geo(d[k]);await kitLoad();for(const k of['hak','mlot','ammo','medb'])o[k]=A.kit?.[k]||o.kanister;return A.br=o}).catch(e=>{IP=null;throw e});
const keyOf=i=>i.id==='gun'?'g:'+i.k:i.id==='vest'?'kevlar':i.id==='pack'?(PACK[i.l].b?'plecak_d':'plecak'):IT[i.id].m;
const tintOf=i=>i.id==='vest'?VEST[i.l].c:i.id==='pack'?PACK[i.l].c:IT[i.id]?.tint||null;
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_s=V(),_p=V(),_c=new THREE.Color(),X=V(1,0,0),Y=V(0,1,0),SZ=12,FAR=52;
export class Loot{
  constructor(g){this.g=g;const w=this.w=g.w;this.B=w.map.b;this.nx=Math.ceil((this.B.x1-this.B.x0)/SZ);this.nz=Math.ceil((this.B.z1-this.B.z0)/SZ);this.c=Array.from({length:this.nx*this.nz},()=>[]);this.n=0;this.id=1;this.by=new Map();this.cans=new Set();this.nt=null;this.pby=-1;this.im={};this.gr=new THREE.Group();w.scene.add(this.gr);this.fly=[];this.chests=[];this.R=Math.random;
    // krążek światła pod przedmiotem w barwie rzadkości
    const g_=new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2);this.halo=new THREE.InstancedMesh(g_,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:'varying vec2 q;varying vec3 c;void main(){q=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;varying vec3 c;void main(){float r=length(q),a=smoothstep(1.,.86,r)*(.10+.55*smoothstep(.70,.92,r));gl_FragColor=vec4(c*a*.55,1.);}'}),260);this.halo.setColorAt(0,_c.set(1,1,1));this.halo.count=0;this.halo.frustumCulled=false;this.halo.layers.set(0);this.halo.renderOrder=13;this.gr.add(this.halo);this.hit=0}
  cell(p){return clamp((p.x-this.B.x0)/SZ|0,0,this.nx-1)+clamp((p.z-this.B.z0)/SZ|0,0,this.nz-1)*this.nx}
  // i = opis przedmiotu, p = miejsce na podłodze
  // we wspólnej grze przedmioty tworzy tylko gospodarz: gość wysyła prośbę i czeka na numer
  add(i,p,o={}){if(this.nt?.guest&&!o.net)return this.nt.put(i,p,o);const e={...i,p:p.clone(),yaw:o.yaw??rnd(6.28),nid:o.nid??this.id++};this.by.set(e.nid,e);if(e.id==='kanister')this.cans.add(e);e.cl=this.cell(e.p);this.c[e.cl].push(e);this.n++;if(o.from){e.a=o.from.clone();e.t=0;this.fly.push(e)}this.dirty=1;if(this.nt?.host)this.nt.added(e,this.pby);return e}
  del(e,net){if(e.gone||this.nt?.guest&&!net)return false;e.gone=1;this.by.delete(e.nid);this.cans.delete(e);if(this.nt?.host)this.nt.gone(e);const l=this.c[e.cl],i=l.indexOf(e);if(i>=0){l.splice(i,1);this.n--}this.dirty=1;return true}
  near(p,r,f){const o=[],a=Math.ceil(r/SZ),ci=(p.x-this.B.x0)/SZ|0,ck=(p.z-this.B.z0)/SZ|0;for(let k=ck-a;k<=ck+a;k++)for(let i=ci-a;i<=ci+a;i++){if(i<0||k<0||i>=this.nx||k>=this.nz)continue;for(const e of this.c[i+k*this.nx]){const d=Math.hypot(e.p.x-p.x,e.p.z-p.z);if(d<r&&Math.abs(e.p.y-p.y)<2&&(!f||f(e)))o.push([d,e])}}return o.sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
  // rozrzut kilku przedmiotów wokół punktu, tylko tam, gdzie da się stanąć
  spill(L,p,from,r=.95){const n=this.w.nav,o=[];L.forEach((i,k)=>{let q=null;for(let t=0;t<10;t++){const a=(k+t*.37)/Math.max(L.length,1)*6.283+rnd(.5),d=r*(.75+.5*Math.random())*(1-t*.07),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,c=n.cell(_p.set(x,p.y,z));if(c>=0&&Math.abs(n.h[c]-p.y)<.7&&Math.hypot(n.X(c)-x,n.Z(c)-z)<.5){q=V(x,this.floor(x,p.y+.6,z),z);break}}q=q||V(p.x+rnd(-.3,.3),p.y+.02,p.z+rnd(-.3,.3));o.push(this.add(i,q,{from}))});return o}
  floor(x,y,z){return this.w.floorAt(x,y,z,3)+.01}
  // --- rozmieszczenie na początku meczu ---
  fill(seed){const w=this.w,n=w.nav,R=this.R=rng(seed),N=n.N,NX=n.NX,ok=q=>n.ok(q)&&w.reach.has(q),free=q=>ok(q)&&ok(q+1)&&ok(q-1)&&ok(q+NX)&&ok(q-NX),spots=[];
    const put=(q,t)=>{const p=n.pos(q).clone();spots.push(p);const L=roll(R,t);L.forEach((i,k)=>{const a=R()*6.28;const c=k?V(p.x+Math.cos(a)*.45,p.y,p.z+Math.sin(a)*.45):p;this.add(i,V(c.x,p.y+.01,c.z),{yaw:R()*6.28})})};
    for(const h of w.houses){const[x0,z0,x1,z1,nl]=h,t=h.tier||this.tierAt((x0+x1)/2,(z0+z1)/2),ar=(x1-x0)*(z1-z0);for(let l=0;l<nl;l++){const Q=[];for(let z=z0+.5;z<z1-.4;z+=.5)for(let x=x0+.5;x<x1-.4;x+=.5){const q=n.id(x,z,l);if(q>=0&&free(q))Q.push(q)}if(Q.length<6)continue;
        // skrzynia pod ścianą, jeśli jest na nią miejsce
        if(l===nl-1||R()<.35){const W=Q.filter(q=>[[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>!n.ok(q+a+b*NX)));if(W.length&&R()<(t===1?.42:t===2?.6:.78)){const q=W[R()*W.length|0],p=n.pos(q).clone(),d=[[2,0],[-2,0],[0,2],[0,-2]].find(([a,b])=>!n.ok(q+a+b*NX)),k=wpick(R,t===1?{a:6,d:2,e:2}:t===2?{a:4,b:3,d:2,e:3}:{b:6,c:1.6,d:2,e:3});this.chest(k,p,Math.atan2(-d[0],-d[1]),t);spots.push(p)}}
        const m=Math.max(1,Math.round(Q.length*.25/(t===1?17:t===2?14:12)*(.8+.4*R())));for(let i=0,g=0;i<m&&g<60;g++){const q=Q[R()*Q.length|0],p=n.pos(q,_p);if(spots.some(s=>s.distanceToSquared(p)<4.4))continue;put(q,t);i++}}}
    // pojedyncze znaleziska pod gołym niebem i przy stacjach
    for(const p of w.places)for(let i=0;i<7+p.t*2;i++){const x=p.r[0]+R()*(p.r[2]-p.r[0]),z=p.r[1]+R()*(p.r[3]-p.r[1]),q=n.id(x,z,0);if(q>=0&&free(q)&&n.h[q]>-.2)put(q,p.t)}
    for(const s of w.stationsBR){for(let i=0;i<2;i++){const q=n.cell(V(s.x+(R()-.5)*7,0,s.z+(R()-.5)*7));if(q>=0)this.add({id:'kanister',n:1},n.pos(q).clone())}}
    this.lids();this.dirty=1}
  tierAt(x,z){for(const p of this.w.places)if(x>=p.r[0]-4&&x<=p.r[2]+4&&z>=p.r[1]-4&&z<=p.r[3]+4)return p.t;return 1}
  chest(k,p,yaw,t=2,o={}){const w=this.w,q=new THREE.Quaternion().setFromAxisAngle(Y,yaw),c={k,p:p.clone(),yaw,t,open:0,a:0,i:this.chests.length,loot:o.loot,...o};c.p.y=o.y??p.y;const d=w.R.ColliderDesc.cuboid(k==='f'?.62:.46,.26,.27).setTranslation(p.x,c.p.y+.27,p.z).setRotation(q).setCollisionGroups(GRP.world);c.col=w.rw.createCollider(d);w.cols.set(c.col.handle,{t:'s',lay:'metal',chest:c});w.cc?.add(c.col);const N=w.nav;N.each(p.x-.3,p.z-.3,p.x+.3,p.z+.3,0,i=>{for(const l of[0,1]){const m=i+l*N.N;if(Math.abs(N.h[m]-c.p.y)<.4)N.st[m]=1}});this.chests.push(c);this.cd=1;if(this.nt?.host)this.nt.chest(c);return c}
  chestNear(p,r=1.9){let b=null,bd=r;for(const c of this.chests){if(c.open||c.gone||c.hid)continue;const d=Math.hypot(c.p.x-p.x,c.p.z-p.z);if(d<bd&&Math.abs(c.p.y-p.y)<1.4){bd=d;b=c}}return b}
  open(c){if(c.open)return null;if(c.lock>this.w.time){this.lk?.(c);return null}if(this.nt?.guest){this.nt.send('BO',c.i);return null}if(c.trap){this.trap?.(c);return null}c.open=1;this.nt?.send('Bo',c.i,this.pby);this.g.audio.mech('bolt');this.g.audio.crate?.();const f=V(c.p.x+Math.sin(c.yaw)*.95,c.p.y,c.p.z+Math.cos(c.yaw)*.95);const L=c.loot||chestLoot(Math.random,c.k,c.t);this.cd=1;return this.spill(L,f,V(c.p.x,c.p.y+.55,c.p.z),.8)}
  // worek z całym wyposażeniem poległego
  corpse(p,L){if(!L.length)return;const q=this.w.nav.cell(p);const c=q>=0?this.w.nav.pos(q).clone():p.clone();c.y=this.floor(c.x,p.y+.6,c.z)-.01;this.spill(L,c,V(c.x,c.y+.7,c.z),.9)}
  lids(){for(const k in CHEST){const n=this.chests.filter(c=>c.k===k&&!c.gone).length;for(const s of['sk_','wk_']){const m=this[s+k];if(m&&m.instanceMatrix.count<n){this.gr.remove(m);m.si.off();m.dispose();this[s+k]=null}if(!this[s+k]&&n){const q=this[s+k]=new THREE.InstancedMesh(A.br[s+k],M.worldI,n+12);q.layers.set(2);q.frustumCulled=false;q.si=new Sito(this.w,q,1.7,true);this.gr.add(q)}}}}
  drawChests(e){this.lids();const c0={},cl={};for(const c of this.chests){if(c.gone)continue;if(c.p.distanceToSquared(e)>8100)continue;const i=c0[c.k]=(c0[c.k]??-1)+1;(cl[c.k]||=[]).push(c.vw||={sk_:{},wk_:{}});_q.setFromAxisAngle(Y,c.yaw);_m.compose(c.p,_q,_s.set(1,1,1));this['sk_'+c.k].setMatrixAt(i,_m);_p.set(0,.36,-.26).applyQuaternion(_q).add(c.p);_q.multiply(_q2.setFromAxisAngle(X,-1.95*smooth(c.a)));_m.compose(_p,_q,_s);this['wk_'+c.k].setMatrixAt(i,_m)}for(const k in CHEST)for(const s of['sk_','wk_']){const m=this[s+k];if(!m)continue;m.si.set((c0[k]??-1)+1,cl[k]?.map(v=>v[s]))}}
  mesh(k,n){let m=this.im[k];if(m&&m.instanceMatrix.count>=n)return m;if(m){this.gr.remove(m);m.si.off();m.dispose()}const w=k.startsWith('g:')?k.slice(2):null,G=w?A.wpn[w].geo.low||A.wpn[w].geo.body:k==='!grenade'?A.wpn.grenade.geo.body:A.br[k],mt=w?M.gun[w]:k==='!grenade'?M.gun.grenade:M.worldI;m=this.im[k]=new THREE.InstancedMesh(G,mt,Math.ceil(n*1.5)+8);m.setColorAt(0,_c.set(1,1,1));m.layers.set(2);m.frustumCulled=false;this.gr.add(m);if(!G.boundingBox)G.computeBoundingBox();m.up_=G.boundingBox;m.si=new Sito(this.w,m,w?1.3:.8,true);return m}
  // rysowane jest tylko to, co leży blisko; listy odświeżają się, gdy gracz się przesunie albo coś się zmieni
  update(dt,e){let an=0;for(const f of[...this.fly]){f.t+=dt*2.1;an=1;if(f.t>=1){f.a=null;this.fly.splice(this.fly.indexOf(f),1)}}for(const c of this.chests)if(c.open&&c.a<1){c.a=Math.min(1,c.a+dt*2.4);this.cd=1}
    this.lp=this.lp||V(1e9,0,0);const mv=this.lp.distanceToSquared(e)>9;if(this.cd||mv){this.cd=0;this.drawChests(e)}if(!(this.dirty||an||mv))return;this.dirty=0;this.lp.copy(e);
    const by={},L=this.near(e,FAR,()=>1),H=this.halo;let h=0;for(const i of L)(by[keyOf(i)]=by[keyOf(i)]||[]).push(i);for(const k in this.im)if(!by[k]){this.im[k].si.set(0);this.im[k].visible=false}
    for(const k in by){const l=by[k],m=this.mesh(k,l.length),b=m.up_,gun=k[1]===':';l.forEach((i,j)=>{_p.copy(i.p);if(i.a){const t=smooth(clamp(i.t));_p.lerpVectors(i.a,i.p,t);_p.y+=Math.sin(Math.PI*clamp(i.t))*.45}_q.setFromAxisAngle(Y,i.yaw+(i.a?i.t*5:0));if(gun){_q.multiply(_q2.setFromAxisAngle(X,Math.PI/2));_p.y+=-b.min.z*.0+.035}else if(k==='!grenade')_p.y+=.04;else if(k==='hak')_p.y+=.2;else if(k==='mlot')_p.y+=.115;else if(k==='kevlar'||k==='plyta'||k==='karta'){_q.multiply(_q2.setFromAxisAngle(X,-1.45));_p.y+=k==='kevlar'?.13:.02}_s.setScalar(gun?1.15:k==='karta'?1.8:k==='!grenade'?1.3:k==='hak'?1.5:k==='ammo'||k==='medb'?.78:1);m.setMatrixAt(j,_m.compose(_p,_q,_s));const t=tintOf(i);m.setColorAt(j,t?_c.setRGB(...t):_c.setRGB(1,1,1));
        if(h<260&&!i.a&&_p.distanceToSquared(e)<900){const c=RAR[itemR(i)].g;H.setMatrixAt(h,_m.makeScale(gun?.42:.27,1,gun?.42:.27).setPosition(i.p.x,i.p.y+.012,i.p.z));H.setColorAt(h++,_c.setRGB(...c))}});m.si.set(l.length,l)}
    H.count=h;H.visible=h>0;H.instanceMatrix.needsUpdate=true;H.instanceColor.needsUpdate=true}
  clear(){this.w.scene.remove(this.gr);for(const k in this.im){this.im[k].si.off();this.im[k].dispose()}for(const k in CHEST)for(const s of['sk_','wk_'])this[s+k]?.si.off();this.halo.dispose()}
}
