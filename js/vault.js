// Sejf gracza: monety, posiadane skiny i skrzynki. Monety zdobywa się wyłącznie grą, ceny i szanse są jawne w menu.
import {POOL,RAR,BASE,SKINS,GLOVES,skin} from './skins.js';
import {Missions,MIS} from './missions.js';
import {CHARMS,isCharm,CCOST,STCOST} from './charms.js';
import {ACC,isAcc} from './acc.js';
export const PITY=20;   // najpóźniej po tylu skrzynkach wypada legendarny skin
export const BOXES=[{k:'wood',t:'Drewniana',d:'Skiny i rękawice, głównie zwykłe.',price:150},{k:'steel',t:'Stalowa',d:'Co najmniej rzadki skin.',price:500},{k:'charm',t:'Z breloczkiem',d:'Breloczek do dowolnej broni.',price:200},{k:'stat',t:'StatTrak',d:'Licznik zabójstw do losowej broni.',price:400},{k:'gold',t:'Złota',d:'Epicki albo legendarny skin do jednej, wylosowanej broni. Najpierw te, których nie masz.',price:1200}];
// ile monet za co: stawki widać na ekranie wyników
// skin przypisany do jednej broni ma w zapisie postać „id@broń”; skiny zdobyte wcześniej bez dopisku pasują nadal do wszystkich
export const one=id=>id in SKINS&&skin(id).r===3;
export const PAY={kill:10,assist:4,head:2,trick:[0,3,8,20],veh:40,wave:20,goal:40,tag:4,deny:2,cap:12,plant:15,defuse:25,round:15,win:100,mission:150,end:40};
const n0=(v,d=0)=>Number.isFinite(v)&&v>=0?Math.min(Math.floor(v),9999999):d;
export class Vault{
  constructor(g){this.g=g;const v=g.set.vault||{},ok=k=>{if(typeof k!=='string')return false;const[a,w]=k.split('@');return w?a in SKINS&&w in MIS&&skin(a).r>=0:(k in SKINS||k in GLOVES||k in CHARMS||k in ACC)&&skin(k).r>=0},st={};for(const w in MIS)if(v.st?.[w])st[w]={n:n0(v.st[w].n),on:v.st[w].on?1:0};
    // na start trzy drewniane skrzynki i jedna stalowa; stare punkty i części z poprzedniej wersji zamieniają się w monety
    this.v=g.set.vault={own:[...new Set(Array.isArray(v.own)?v.own.filter(ok):[])],box:[3,1,1,1,0].map((d,i)=>n0(v.box?.[i],d)),st,coin:n0(v.coin,Math.floor(n0(v.pts)%1500/10)+n0(v.parts)*3),pity:n0(v.pity),opened:n0(v.opened),ch:v.ch};this.mis=new Missions(g,this.v)}
  // skiny podstawowe są osobno dla każdej broni (w), za misje; legendarne i te ze złotej skrzynki też należą do jednej broni, reszta pasuje do wszystkich
  has(id,w){return id==='none'||id==='a_zeg'||(BASE.includes(id)?!!w&&this.mis.done(w,id):this.v.own.includes(id)||(w?this.v.own.includes(id+'@'+w):this.v.own.some(k=>k.startsWith(id+'@'))))}
  all(id){return this.v.own.includes(id)}
  on(id){return Object.keys(MIS).filter(w=>this.has(id,w))}
  uniq(){return new Set(this.v.own.map(k=>k.split('@')[0])).size}
  count(r){return POOL[r].filter(k=>this.has(k)).length}
  // ile skrzynek da się teraz rozbić: posiadane i te, na które starczy monet
  can(t){return this.v.box[t]+Math.floor(this.v.coin/BOXES[t].price)}
  get boxes(){return this.v.box.reduce((a,b)=>a+b,0)+Math.floor(this.v.coin/BOXES[0].price)}
  add(n){n=n0(n);this.v.coin=n0(this.v.coin+n);this.g.save();return n}
  // StatTrak: liczy zabójstwa tą bronią od chwili zamontowania
  stat(w){return this.v.st[w]}
  track(w){const s=this.v.st[w];if(!s||this.g.pm==='sandbox')return;s.n=n0(s.n+1);this.g.wp?.lcdOn?.()}
  cost(id){return isAcc(id)?ACC[id].c:isCharm(id)?CCOST[skin(id).r]:id.startsWith('st_')?STCOST:RAR[skin(id).r]?.cost}
  rar(t){let x=Math.random()*100;if(t<2&&this.v.pity>=PITY-1)return 3;for(let r=3;r>0;r--){if((x-=RAR[r].p[t])<0)return r}return[0,1,0,2,2][t]}
  open(t){const v=this.v;if(v.box[t]>0)v.box[t]--;else if(v.coin>=BOXES[t].price)v.coin-=BOXES[t].price;else return null;v.opened++;
    if(t===3){const W=Object.keys(MIS),f=W.filter(w=>!v.st[w]),w=(f.length?f:W)[Math.random()*(f.length||W.length)|0],dup=!f.length;if(dup)v.coin+=250;else v.st[w]={n:0,on:1};this.g.save();return{id:'st_'+w,w,r:2,dup,back:dup?250:0}}
    const r=this.rar(t);if(t<2)v.pity=r===3?0:v.pity+1;const rn=l=>l[Math.random()*l.length|0],W=Object.keys(MIS),ps=k=>k in SKINS&&(t===4||r===3);let l=t===2?Object.keys(CHARMS).filter(k=>CHARMS[k].r===r):POOL[r];if(t===4){const f=l.filter(k=>ps(k)?W.some(w=>!this.has(k,w)):!this.has(k));if(f.length)l=f}
    // najpierw wzór, potem broń: najpierw taka, na której go jeszcze nie ma
    const id=rn(l),p=ps(id),fr=p?W.filter(w=>!this.has(id,w)):[],wp=p?rn(fr.length?fr:W):undefined,dup=p?this.has(id,wp):this.all(id),bk=RAR[r].dup*(t===4?2:1);if(dup)v.coin+=bk;else v.own.push(p?id+'@'+wp:id);this.g.save();return{id,wp,r,dup,back:dup?bk:0}}
  buy(id,w){const c=this.cost(id),p=one(id);if(p&&!w)return false;if(id.startsWith('st_')){const w=id.slice(3);if(!MIS[w]||this.v.st[w]||this.v.coin<c)return false;this.v.coin-=c;this.v.st[w]={n:0,on:1};this.g.save();return true}if(!c||this.has(id,p?w:undefined)&&(p||this.all(id))||this.v.coin<c)return false;this.v.coin-=c;this.v.own.push(p?id+'@'+w:id);this.g.save();return true}
}
