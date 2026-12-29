// Sejf gracza: monety, posiadane skiny i skrzynki. Monety zdobywa się wyłącznie grą, ceny i szanse są jawne w menu.
import {POOL,RAR,BASE,SKINS,GLOVES,skin,RORD,top_} from './skins.js';
import {Missions,MIS} from './missions.js';
import {CHARMS,isCharm,CCOST} from './charms.js';
import {ACC,isAcc} from './acc.js';
import {KNIVES,isKnife,KNP} from './noze.js';
export const PITY=20;   // najpóźniej po tylu skrzynkach wypada co najmniej epicki skin
export const STP=10,STC=10000;   // szansa na StatTrak przy skinie do jednej broni i cena licznika
export const BOXES=[{k:'wood',t:'Drewniana',d:'Skiny i rękawice, głównie zwykłe.',price:500},{k:'steel',t:'Stalowa',d:'Co najmniej rzadki skin.',price:1000},{k:'charm',t:'Z breloczkiem',d:'Breloczek do dowolnej broni.',price:800},{k:'stat',t:'StatTrak',d:'',price:400,off:1},{k:'gold',t:'Złota',d:'Co najmniej epicki skin do jednej, wylosowanej broni. Najpierw te, których nie masz.',price:15000}];
// ile monet za co: stawki widać na ekranie wyników
// skin przypisany do jednej broni ma w zapisie postać „id@broń”; skiny zdobyte wcześniej bez dopisku pasują nadal do wszystkich
export const one=id=>id in SKINS&&top_(skin(id).r);
export const PAY={kill:10,assist:4,head:2,trick:[0,3,8,20],veh:40,wave:20,goal:40,tag:4,deny:2,cap:12,plant:15,defuse:25,round:15,win:100,mission:150,end:40};
// broń i noże, na które może trafić skin do jednej sztuki
const isW=w=>w in MIS||isKnife(w),KN=Object.keys(KNIVES);
export const pickW=(R,has)=>{const G=Object.keys(MIS),l=R()*100<KNP?KN:G,F=l=>has?l.filter(w=>!has(w)):l,f=F(l),h=f.length?f:F(l===KN?G:KN),q=h.length?h:l;return q[Math.min(q.length-1,R()*q.length|0)]};
const n0=(v,d=0)=>Number.isFinite(v)&&v>=0?Math.min(Math.floor(v),9999999):d;
export class Vault{
  constructor(g){this.g=g;const v=g.set.vault||{},ok=k=>{if(typeof k!=='string')return false;const[a,w]=k.split('@');return w?a in SKINS&&isW(w)&&skin(a).r>=0:isKnife(k)||(k in SKINS||k in GLOVES||k in CHARMS||k in ACC)&&skin(k).r>=0},st={},ks=k=>isW(k)||(([a,w])=>a!=='none'&&Object.hasOwn(SKINS,a)&&(!w||isW(w)))(k.split('@'));for(const w in v.st||{})if(v.st[w]&&ks(w))st[w]={n:n0(v.st[w].n),on:v.st[w].on?1:0};
    // na start trzy drewniane skrzynki i jedna stalowa; stare punkty i części z poprzedniej wersji zamieniają się w monety
    this.v=g.set.vault={own:[...new Set(Array.isArray(v.own)?v.own.filter(ok):[])],box:[3,1,1,0,0].map((d,i)=>n0(v.box?.[i],d)),st,coin:n0(v.coin,Math.floor(n0(v.pts)%1500/10)+n0(v.parts)*3),pity:n0(v.pity),opened:n0(v.opened),ch:v.ch};/* skrzynek StatTrak już nie ma: niewykorzystane wracają jako monety */if(this.v.box[3]){this.v.coin=n0(this.v.coin+this.v.box[3]*BOXES[3].price);this.v.box[3]=0}this.mis=new Missions(g,this.v)}
  // skiny podstawowe są osobno dla każdej broni (w), za misje; legendarne i te ze złotej skrzynki też należą do jednej broni, reszta pasuje do wszystkich
  has(id,w){if(isKnife(id))return!KNIVES[id].cost||this.v.own.includes(id)||this.v.own.some(k=>k.endsWith('@'+id));return id==='none'||id==='a_zeg'||(BASE.includes(id)?!!w&&this.mis.done(w,id):this.v.own.includes(id)||(w?this.v.own.includes(id+'@'+w):this.v.own.some(k=>k.startsWith(id+'@'))))}
  all(id){return this.v.own.includes(id)}
  on(id){return[...Object.keys(MIS),...KN].filter(w=>this.has(id,w))}
  uniq(){return new Set(this.v.own.map(k=>k.split('@')[0]).filter(k=>!isKnife(k))).size}
  count(r){return POOL[r].filter(k=>this.has(k)).length}
  // ile skrzynek da się teraz rozbić: posiadane i te, na które starczy monet
  can(t){return BOXES[t].off?0:this.v.box[t]+Math.floor(this.v.coin/BOXES[t].price)}
  get boxes(){return this.v.box.reduce((a,b)=>a+b,0)+Math.floor(this.v.coin/BOXES[0].price)}
  add(n){n=n0(n);this.v.coin=n0(this.v.coin+n);this.g.save();return n}
  // StatTrak siedzi na skinie: osobno na skinie do jednej broni, a na zwykłym wspólnie dla wszystkich; liczniki z dawnych skrzynek zostają na broni
  stk(id,w){return id&&id!=='none'?this.v.own.includes(id)?id:id+'@'+w:null}
  stat(w,id=this.g.wp?.pid?.[w]){const s=this.v.st;return id&&id!=='none'&&(s[id+'@'+w]||s[id])||s[w]}
  canSt(id,w){return id in SKINS&&id!=='none'&&!top_(skin(id).r)&&this.has(id,w)&&!this.v.st[id+'@'+w]&&!this.v.st[id]}
  track(w){const s=this.stat(w);if(!s||this.g.pm==='sandbox')return;s.n=n0(s.n+1);this.g.wp?.lcdOn?.()}
  cost(id){return isKnife(id)?KNIVES[id].cost:isAcc(id)?ACC[id].c:isCharm(id)?CCOST[skin(id).r]:id.startsWith('st_')?STC:RAR[skin(id).r]?.cost}
  rar(t){const f=this.g.tst?.rar(t);if(f!=null)return f;let x=Math.random()*100;let q=[0,1,0,2,2][t];for(const r of RORD)if(r&&(x-=RAR[r].p[t])<0){q=r;break}return t<2&&q<2&&this.v.pity>=PITY-1?2:q}
  open(t){const v=this.v;if(BOXES[t].off)return null;if(v.box[t]>0)v.box[t]--;else if(v.coin>=BOXES[t].price)v.coin-=BOXES[t].price;else return null;v.opened++;const r=this.rar(t);if(t<2)v.pity=r>1?0:v.pity+1;const rn=l=>l[Math.random()*l.length|0],W=[...Object.keys(MIS),...KN],ps=k=>k in SKINS&&(t===4||top_(r));let l=t===2?Object.keys(CHARMS).filter(k=>CHARMS[k].r===r):POOL[r];if(t===4){const f=l.filter(k=>ps(k)?W.some(w=>!this.has(k,w)):!this.has(k));if(f.length)l=f}
    // najpierw wzór, potem broń: najpierw taka, na której go jeszcze nie ma
    const id=rn(l),p=ps(id),wp=p?pickW(Math.random,w=>this.has(id,w)):undefined,dup=p?this.has(id,wp):this.all(id),bk=RAR[r].dup*(t===4&&!top_(r)?2:1),stt=p&&!v.st[id+'@'+wp]&&Math.random()*100<STP?1:0;if(dup)v.coin+=bk;else v.own.push(p?id+'@'+wp:id);if(stt)v.st[id+'@'+wp]={n:0,on:1};this.g.save();return{id,wp,r,dup,stt,back:dup?bk:0}}
  buy(id,w){const c=this.cost(id),p=one(id);if(!w&&p)return false;if(id.startsWith('st_')){const s=id.slice(3);if(!this.canSt(s,w)||this.v.coin<c)return false;this.v.coin-=c;this.v.st[this.stk(s,w)]={n:0,on:1};this.g.save();return true}if(!c||this.has(id,p?w:undefined)&&(p||this.all(id))||this.v.coin<c)return false;this.v.coin-=c;this.v.own.push(p?id+'@'+w:id);this.g.save();return true}
}
