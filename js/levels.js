// Poziomy broni: punkty za zabójstwa i cele są jednocześnie doświadczeniem broni, a każdy poziom odblokowuje jedno ulepszenie.
import {skin,UBON} from './skins.js';
import {SLOT,NATIVE,CLASSES,allow,lab} from './loadout.js';
import {WEAPONS} from './config.js';
import {fill} from './arms.js';
import {MIS} from './missions.js';
// kolejność nagród; każda broń bierze z listy tylko to, co do niej pasuje
const BASE_=['mag:fast','sight:x3','muzzle:comp','stock:light','ammo:light','rail:grip','mag:ext','muzzle:supp','bolt:slick','ammo:hollow','rail:laser','muzzle:short','stock:heavy','sight:dot','mag:small','muzzle:barrel','ammo:ap','bolt:match','stock:sport','muzzle:heavy','bolt:rapid','mag:drum','ammo:heavy'];
// snajperka najpierw dostaje obrażenia i szybkie celowanie
const OWN=fill({sniper:['stock:light','bolt:match','ammo:heavy','muzzle:heavy','rail:grip','mag:fast','sight:x3','muzzle:short','stock:sport','bolt:slick','mag:ext','ammo:hollow','sight:dot','muzzle:comp','ammo:light','muzzle:supp','stock:heavy','ammo:ap','bolt:rapid']});
const L_={};
export const track=w=>L_[w]||=(OWN[w]||BASE_).filter(q=>{const[s,o]=q.split(':');return allow(w,s).includes(o)&&o!==(s==='sight'?NATIVE[w]:'none')});
// ile doświadczenia kosztuje przejście z poziomu n na następny
export const need=n=>600+110*n;
// dawne, szybsze progi: potrzebne tylko do przeliczenia starego zapisu
const old_=n=>250+45*n,MAXP=200;
const num=x=>Number.isFinite(x)&&x>0?Math.min(Math.floor(x),9999999):0;
export class Levels{
  constructor(g){this.g=g;const old=g.set.lev,x={},u={};for(const w in MIS){x[w]=num(old?.x?.[w]);u[w]=Array.isArray(old?.u?.[w])?old.u[w].filter(q=>track(w).includes(q)):[]}
    // pierwsze uruchomienie: zostają ulepszenia założone w klasach, a dotychczasowe zabójstwa liczą się na poczet poziomów
    const add=(w,a)=>{for(const s in SLOT){const q=s+':'+a?.[s];if(MIS[w]&&track(w).includes(q)&&!u[w].includes(q))u[w].push(q)}};for(const c of CLASSES())for(const w in c.att)add(w,c.att[w]);
    if(!old){for(const c of Array.isArray(g.set.cls)?g.set.cls:[])for(const w in c?.att||{})add(w,c.att[w]);const v=g.vault;for(const w in MIS){let k=num(v.stat(w)?.n);for(const s in MIS[w])if(!['all','win','raze'].includes(MIS[w][s][0]))k=Math.max(k,v.mis.val(w,s));x[w]=k*110}}
    // przy wolniejszych progach nikt nie traci poziomu: stare doświadczenie przechodzi na ten sam poziom i ten sam ułamek paska
    if(old&&old.k!==2)for(const w in x){const m=track(w).length;let n=0,r=x[w],s=0;while(n<m&&r>=old_(n)){r-=old_(n);s+=need(n);n++}x[w]=Math.floor(s+(n<m?r/old_(n)*need(n):0))}
    this.v=g.set.lev={x,u,k:2};this.start()}
  start(){this.log=new Map()}
  at(w,xp=this.v.x[w]){const T=track(w);let n=0,x=xp;while(n<T.length&&x>=need(n)){x-=need(n);n++}return{n,x,need:need(n),max:T.length,full:n>=T.length,next:T[n]}}
  has(w,s,o){if(o==='none'||s==='sight'&&o===NATIVE[w])return true;const q=s+':'+o,i=track(w).indexOf(q);return i<0||i<this.at(w).n||this.v.u[w].includes(q)}
  // na którym poziomie i ile jeszcze brakuje
  when(w,s,o){const i=track(w).indexOf(s+':'+o),a=this.at(w);let left=need(a.n)-a.x;for(let n=a.n+1;n<=i;n++)left+=need(n);return{lvl:i+1,left}}
  // przymiotnik potrzebuje nazwy części (lufa ciężka), rzeczownik stoi sam (kompensator)
  title(w,q){const[s,o]=q.split(':'),t=lab(w,s,o);return['comp','supp','drum','dot','x3','laser','grip','slick'].includes(o)?t:`${lab(w,s)} ${t.toLowerCase()}`}
  add(w,pts){if(!MIS[w]||!this.g.vault.mis.on||!(pts>0))return;pts=Math.min(pts,MAXP);if(skin(this.g.set.cls[this.g.set.ci]?.att[w]?.paint).r===6)pts*=1+UBON;   // premie za medale nie przeskakują całych poziomów
    const a=this.at(w),l=this.log.get(w)||{w,xp:0,from:a.n,got:[]};this.log.set(w,l);this.v.x[w]+=Math.round(pts);l.xp+=Math.round(pts);const b=this.at(w);for(let n=a.n;n<b.n;n++){const q=track(w)[n];if(this.v.u[w].includes(q))continue;l.got.push(q);this.g.ui.unlock(w,null,this.title(w,q),WEAPONS[w].name,`Poziom ${n+1}`)}this.g.save()}
  report(){return[...this.log.values()].sort((a,b)=>b.xp-a.xp).slice(0,3).map(l=>({...l,...this.at(l.w),name:WEAPONS[l.w].name,titles:l.got.map(q=>this.title(l.w,q))}))}
}
