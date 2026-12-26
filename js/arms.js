// Rodziny broni: nowa broń bierze zachowanie (animacje, uchwyty, bota, łupy) od broni podstawowej, a tabele podają tylko różnice.
import {WEAPONS} from './config.js';
export const fam=k=>WEAPONS[k]?.fam||k;
// dopisuje do tabeli bronie, których w niej nie ma: d = różnice (obiekt dokłada się do wpisu rodziny, reszta go zastępuje)
export const fill=(t,d={})=>{const O=x=>x&&typeof x==='object'&&!Array.isArray(x);for(const k in WEAPONS){const f=WEAPONS[k].fam;if(!f||k in t)continue;const b=t[f],o=d[k];if(o!==undefined)t[k]=O(b)&&O(o)?{...b,...o}:o;else if(b!==undefined)t[k]=b}return t};
// broń boczna: zajmuje drugie miejsce w pasie i trzyma się ją jak pistolet
export const SIDE=new Set(['pistol','revolver',...Object.keys(WEAPONS).filter(k=>WEAPONS[k].sec)]);
export const NEW=Object.keys(WEAPONS).filter(k=>WEAPONS[k].fam);
// broń botów na jeden mecz: karabiny i pistolety maszynowe po równo, co jakiś czas strzelba; na słabym sprzęcie tylko trzy podstawowe, bo każda następna to dodatkowe tekstury
const some=(l,n)=>l.slice().sort(()=>Math.random()-.5).slice(0,n);
export const kinds=(only,lite)=>{if(only)return only.length>3?only.slice():[only[0],only[0],only[1]||only[0],only[0],only.at(-1)];if(lite)return['rifle','smg','rifle','smg','shotgun'];const R=some(['rifle','ks','kt','bp','zb'],3),S=some(['smg','pm','mk','pp'],2),G=some(['shotgun','sd'],1)[0];return[R[0],S[0],R[1],S[1],G,R[2],S[0],R[0],S[1],R[1],S[0],Math.random()<.5?'lmg':'km']};
