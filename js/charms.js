// Breloczki i StatTrak: spis, wczytywanie modeli i wyświetlacz licznika. Modele dociągają się dopiero, gdy są potrzebne.
import {fill} from './arms.js';
import * as THREE from 'three';
import {geo} from './assets.js';
import {M} from './render.js';
export const CHARMS={c_nab:{t:'Nabój',r:0},c_kos:{t:'Kostka do gry',r:0},c_opo:{t:'Opona',r:0},c_kac:{t:'Kaczuszka',r:1},c_jez:{t:'Jeż',r:1},c_bec:{t:'Beczka paliwa',r:1},c_dyn:{t:'Dynamit',r:2},c_cza:{t:'Czaszka',r:2},c_kor:{t:'Korona',r:3},c_dia:{t:'Diament',r:3},c_kle:{t:'Klepsydra',r:3,gl:1},c_mie:{t:'Miecz runiczny',r:3,gl:1},c_oko:{t:'Smocze oko',r:3,gl:1},c_czd:{t:'Czarna dziura',r:6,gl:1,ul:'dysk'},c_rea:{t:'Serce reaktora',r:6,gl:1,ul:'rdzen'},c_fen:{t:'Feniks',r:6,gl:1,ul:'zar'},c_bal:{t:'Bałwanek',r:5},c_pie:{t:'Piernik',r:5},c_dzw:{t:'Dzwonek',r:5},c_pla:{t:'Płatek śniegu',r:5}};
export const isCharm=id=>id in CHARMS,CCOST=[1200,2500,6000,18000,,,60000];
// świecące breloczki mają osobny materiał; vm = widok z oczu
export const chMat=(id,vm=1)=>CHARMS[id]?.gl?vm?M.charmX:M.charmW:vm?M.charm:M.world;
export const chImg=id=>new URL(`assets/ui/ch_${id.replace('c_','')}.png`,document.baseURI).href;
let P=null;export const CG={};
export const loadCharms=()=>P||=fetch('assets/charms.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{for(const k in d)CG[k==='stat'?k:'c_'+k]=geo(d[k]);return CG}).catch(()=>{P=null;return CG});
// gdzie co wisi: [x wzdłuż broni, y]; głębokość wynika z kształtu boku broni albo jest podana jako trzecia. s = skala modułu; moduł jest lekko obrócony do oczu gracza
export const SPOT=fill({dmr:{c:[-.012,.010],t:[.050,.010],s:.95},revolver:{c:[.120,.0142],t:[.110,-.004],s:.60},coil:{c:[-.080,.036],t:[.020,.036],s:.95},rifle:{c:[.012,.016],t:[.072,.012],s:.95},smg:{c:[.002,.014],t:[.060,.016],s:.85},shotgun:{c:[.120,.004,-.046],t:[-.020,.006],s:.9},lmg:{c:[-.012,.018],t:[.050,.022],s:1},sniper:{c:[-.012,.006],t:[.050,.006],s:.95},pistol:{c:[.128,.016],t:[.050,.030],s:.62},launcher:{c:[-.030,.046,-.040],t:[.030,.050,-.026],s:.9},bazooka:{c:[.16,.000],t:[-.02,.020],s:1.1}},{mp:{c:[.146,.016],t:[.050,.030],s:.62},sc:{c:[.142,.018],t:[.050,.030],s:.62},de:{c:[.150,.012],t:[-.010,.022],s:.66},mk:{c:[.070,.010],t:[.010,.026],s:.75},pm:{c:[.130,.008],t:[.010,.012],s:.85},pp:{c:[.100,.004],t:[-.050,.004],s:.9},sd:{c:[.100,.004],t:[-.050,.004],s:.9},db:{c:[-.052,.000],t:[-.010,.002],s:.85},
  ks:{c:[.100,.004],t:[-.050,.004],s:.9},bp:{c:[.110,.014],t:[-.030,.012],s:.95},kt:{c:[.128,.014],t:[-.040,.012],s:.95},zb:{c:[.016,.014],t:[-.070,.012],s:.95},sl:{c:[.150,.012],t:[-.080,.010],s:.85},sw:{c:[-.030,.010],t:[.060,.010],s:1.1},km:{c:[-.012,.012],t:[-.100,.004],s:1}});
// lewy bok broni w punkcie (x, y): najmniejsze z spośród trójkątów, które ten punkt przykrywają
const Z=new Map();
export function side(k,G,x,y){const id=k+x+','+y;if(Z.has(id))return Z.get(id);let z=0;for(const n in G){if(n==='low'||n==='sight')continue;const p=G[n].attributes.position.array,ix=G[n].index.array;for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,x0=p[a]-x,y0=p[a+1]-y,x1=p[b]-x,y1=p[b+1]-y,x2=p[c]-x,y2=p[c+1]-y,u=x1*y2-x2*y1,v=x2*y0-x0*y2,w=x0*y1-x1*y0;if((u<0||v<0||w<0)&&(u>0||v>0||w>0))continue;const s=u+v+w;if(!s)continue;z=Math.min(z,(p[a+2]*u+p[b+2]*v+p[c+2]*w)/s)}}Z.set(id,z);return z}
// wyświetlacz siedmiosegmentowy
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
export class Lcd{
  constructor(){const c=this.c=document.createElement('canvas');c.width=192;c.height=56;this.x=c.getContext('2d');this.t=new THREE.CanvasTexture(c);this.t.generateMipmaps=true;this.t.minFilter=THREE.LinearMipmapLinearFilter;this.t.anisotropy=8;this.v=-1;this.set(0)}
  set(n){if(n===this.v)return;this.v=n;const x=this.x,s=String(Math.min(999999,n)).padStart(6,'0'),lead=6-String(Math.min(999999,n)).length;x.fillStyle='#000';x.fillRect(0,0,192,56);for(let i=0;i<6;i++){const X=9+i*30,Y=8,w=22,h=40,q=5,seg=(k,a,b,c,d)=>{x.fillStyle=SEG[s[i]].includes(k)?(i<lead?'#5a5a5a':'#fff'):'#161616';x.fillRect(X+a,Y+b,c,d)};seg('a',q,0,w-2*q,q);seg('g',q,h/2-q/2,w-2*q,q);seg('d',q,h-q,w-2*q,q);seg('f',0,q*.7,q,h/2-q);seg('b',w-q,q*.7,q,h/2-q);seg('e',0,h/2+q*.3,q,h/2-q);seg('c',w-q,h/2+q*.3,q,h/2-q)}this.t.needsUpdate=true}
}
