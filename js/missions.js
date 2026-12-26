// Misje na skiny podstawowe: każda broń ma własne pięć zadań. Postęp zapisuje się od razu po zabójstwie, poligon się nie liczy.
import {BASE,SKINS} from './skins.js';
import {WEAPONS} from './config.js';
import {fill} from './arms.js';
// skin: [rodzaj, ile, opis]; rodzaj 'row' liczy najlepszą serię bez śmierci, pozostałe sumują się między meczami
export const MIS=fill({
  rifle:{night:['row',3,'Zabij 3 wrogów z rzędu bez śmierci'],sand:['nade',1,'Zabij wroga granatem, gdy masz ten karabin w klasie'],ember:['kill',50,'Zabij łącznie 50 wrogów'],ice:['win',5,'Wygraj 5 gier']},
  smg:{night:['kill',15,'Zabij 15 wrogów'],sand:['move',10,'Zabij 10 wrogów w locie albo podczas ślizgu'],ember:['row',4,'Zabij 4 wrogów z rzędu bez śmierci'],ice:['hip',20,'Zabij 20 wrogów bez celowania']},
  shotgun:{night:['near',10,'Zabij 10 wrogów z odległości do 5 metrów'],sand:['back',5,'Zabij 5 wrogów strzałem w plecy'],ember:['dbl',1,'Zabij dwóch wrogów jednym strzałem'],ice:['row',5,'Zabij 5 wrogów z rzędu bez śmierci']},
  lmg:{night:['kill',20,'Zabij 20 wrogów'],sand:['wb',5,'Zabij 5 wrogów przez ścianę'],ember:['veh',3,'Zniszcz 3 pojazdy'],ice:['row',6,'Zabij 6 wrogów z rzędu bez śmierci']},
  sniper:{night:['long',5,'Zabij 5 wrogów z ponad 24 metrów'],sand:['noscope',5,'Zabij 5 wrogów bez lunety'],ember:['head',10,'Zabij 10 wrogów strzałem w głowę'],ice:['spin',3,'Zabij 3 wrogów po obrocie o 360°']},
  dmr:{night:['long',5,'Zabij 5 wrogów z ponad 24 metrów'],sand:['head',8,'Zabij 8 wrogów strzałem w głowę'],ember:['kill',40,'Zabij łącznie 40 wrogów'],ice:['row',4,'Zabij 4 wrogów z rzędu bez śmierci']},
  revolver:{night:['kill',5,'Zabij 5 wrogów'],sand:['head',5,'Zabij 5 wrogów strzałem w głowę'],ember:['last',3,'Zabij 3 wrogów ostatnim nabojem w bębnie'],ice:['row',3,'Zabij 3 wrogów z rzędu bez śmierci']},
  coil:{night:['wb',5,'Zabij 5 wrogów przez ścianę'],sand:['veh',2,'Zniszcz 2 pojazdy'],ember:['dbl',1,'Zabij dwóch wrogów jednym strzałem'],ice:['kill',30,'Zabij łącznie 30 wrogów']},
  pistol:{night:['kill',5,'Zabij 5 wrogów'],sand:['head',5,'Zabij 5 wrogów strzałem w głowę'],ember:['last',2,'Zabij 2 wrogów ostatnim nabojem w magazynku'],ice:['row',3,'Zabij 3 wrogów z rzędu bez śmierci']},
  bazooka:{night:['kill',3,'Zabij 3 wrogów rakietą'],sand:['veh',2,'Zniszcz 2 pojazdy'],ember:['raze',1,'Zawal cały dom rakietą na mapie Osiedle lub Kopalnia'],ice:['dbl',1,'Zabij dwóch wrogów jedną rakietą']},
  launcher:{night:['kill',3,'Zabij 3 wrogów'],sand:['row',3,'Zabij 3 wrogów w jednym życiu'],ember:['dbl',1,'Zabij dwóch wrogów jednym granatem'],ice:['win',3,'Wygraj 3 gry']}});
// złoto jest nagrodą za komplet: odblokowuje się samo po czterech pozostałych
for(const w in MIS)MIS[w].gold=['all',4,'Odblokuj cztery pozostałe skiny podstawowe tej broni'];
const OLD={rifle:25,smg:7,shotgun:75,lmg:100,sniper:3,pistol:40,bazooka:30,launcher:40};
export const MSK=BASE.filter(s=>s!=='none'),REST=MSK.filter(s=>s!=='gold');
export class Missions{
  constructor(g,v){this.g=g;const old=v.ch;this.v=v.ch={v:2};for(const w in MIS){this.v[w]={};for(const s of MSK){let n=old?.[w]?.[s];if(old&&old.v!==2){if(s==='gold')n=n>=OLD[w]?4:0;if(w==='sniper'&&s==='sand'&&n<20)n=0}if(s==='gold'&&n<4)n=0;if(Number.isFinite(n)&&n>0)this.v[w][s]=Math.min(Math.floor(n),this.goal(w,s))}}
    // skiny podstawowe były wcześniej darmowe: te, które gracz ma już założone, zostają odblokowane
    if(!old)for(const c of Array.isArray(g.set.cls)?g.set.cls:[])for(const w in c?.att||{})if(MIS[w]?.[c.att[w]?.paint])this.v[w][c.att[w].paint]=this.goal(w,c.att[w].paint);this.start()}
  goal(w,s){return MIS[w][s][1]}
  val(w,s){const n=this.v[w]?.[s]||0;return s==='gold'&&n<4?REST.filter(k=>this.done(w,k)).length:n}
  done(w,s){return s==='none'||!!MIS[w]&&this.val(w,s)>=this.goal(w,s)}
  count(w){return MSK.filter(s=>this.done(w,s)).length}
  start(){this.g.ka?.start();this.row={};this.used=new Set();this.log=new Map()}
  died(){this.row={};this.g.ka?.died()}
  get on(){return this.g.pm!=='sandbox'&&this.g.state!=='menu'}
  // zdarzenie: zestaw rodzajów, które właśnie zaliczyła broń w
  put(w,kinds,row=0){if(!MIS[w]||!this.on)return;let ch=0;for(const s of REST){const[k,n]=MIS[w][s],o=this.val(w,s);if(o>=n)continue;const x=k==='row'?Math.max(o,Math.min(n,row)):kinds.has(k)?o+1:o;if(x===o)continue;this.v[w][s]=x;ch=1;const id=w+':'+s;if(!this.log.has(id))this.log.set(id,{w,s,from:o});if(x>=n){this.unlock(w,s);if(!this.v[w].gold){const m=this.val(w,'gold');if(!this.log.has(w+':gold'))this.log.set(w+':gold',{w,s:'gold',from:m-1});if(m>=4){this.v[w].gold=4;this.unlock(w,'gold')}}}}if(ch)this.g.save()}
  unlock(w,s){this.g.ui.unlock?.(w,s,`${SKINS[s].t}`,WEAPONS[w].name)}
  kill(w,k){this.used.add(w);this.row[w]=(this.row[w]||0)+1;this.put(w,k,this.row[w])}
  win(){for(const w of this.used)this.put(w,new Set(['win']))}
  // na ekran wyników: najpierw odblokowane, potem najbliższe końca
  report(){return[...this.log.values()].map(q=>({...q,v:this.val(q.w,q.s),n:this.goal(q.w,q.s),t:MIS[q.w][q.s][2]})).sort((a,b)=>b.v/b.n-a.v/a.n).slice(0,4)}
}
