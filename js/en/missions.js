// Misje na skiny podstawowe: każda broń ma własne pięć zadań. Postęp zapisuje się od razu po zabójstwie, poligon się nie liczy.
import {BASE,SKINS} from './skins.js';
import {WEAPONS} from './config.js';
// skin: [rodzaj, ile, opis]; rodzaj 'row' liczy najlepszą serię bez śmierci, pozostałe sumują się między meczami
export const MIS={
  rifle:{night:['row',3,"Get 3 kills in a row without dying"],sand:['nade',1,"Get a grenade kill with this rifle in your class"],ember:['kill',50,"Get 50 kills in total"],ice:['win',5,"Win 5 games"]},
  smg:{night:['kill',15,"Get 15 kills"],sand:['move',10,"Get 10 kills while airborne or sliding"],ember:['row',4,"Get 4 kills in a row without dying"],ice:['hip',20,"Get 20 hip-fire kills"]},
  shotgun:{night:['near',10,"Get 10 kills from 5 meters or closer"],sand:['back',5,"Get 5 kills by shooting enemies in the back"],ember:['dbl',1,"Kill two enemies with one shot"],ice:['row',5,"Get 5 kills in a row without dying"]},
  lmg:{night:['kill',20,"Get 20 kills"],sand:['wb',5,"Get 5 kills through a wall"],ember:['veh',3,"Destroy 3 vehicles"],ice:['row',6,"Get 6 kills in a row without dying"]},
  sniper:{night:['long',5,"Get 5 kills from beyond 24 meters"],sand:['noscope',5,"Get 5 no-scope kills"],ember:['head',10,"Get 10 headshot kills"],ice:['spin',3,"Get 3 kills after a 360° spin"]},
  dmr:{night:['long',5,"Get 5 kills from beyond 24 meters"],sand:['head',8,"Get 8 headshot kills"],ember:['kill',40,"Get 40 kills in total"],ice:['row',4,"Get 4 kills in a row without dying"]},
  revolver:{night:['kill',5,"Get 5 kills"],sand:['head',5,"Get 5 headshot kills"],ember:['last',3,"Get 3 kills with the last round in the cylinder"],ice:['row',3,"Get 3 kills in a row without dying"]},
  coil:{night:['wb',5,"Get 5 kills through a wall"],sand:['veh',2,"Destroy 2 vehicles"],ember:['dbl',1,"Kill two enemies with one shot"],ice:['kill',30,"Get 30 kills in total"]},
  pistol:{night:['kill',5,"Get 5 kills"],sand:['head',5,"Get 5 headshot kills"],ember:['last',2,"Get 2 kills with the last round in the magazine"],ice:['row',3,"Get 3 kills in a row without dying"]},
  bazooka:{night:['kill',3,"Get 3 rocket kills"],sand:['veh',2,"Destroy 2 vehicles"],ember:['raze',1,"Collapse a whole house with a rocket on Estate or Quarry"],ice:['dbl',1,"Kill two enemies with one rocket"]},
  launcher:{night:['kill',3,"Get 3 kills"],sand:['row',3,"Get 3 kills in one life"],ember:['dbl',1,"Kill two enemies with one grenade"],ice:['win',3,"Win 3 games"]}};
// złoto jest nagrodą za komplet: odblokowuje się samo po czterech pozostałych
for(const w in MIS)MIS[w].gold=['all',4,"Unlock the other four basic skins for this weapon"];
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
  start(){this.row={};this.used=new Set();this.log=new Map()}
  died(){this.row={}}
  get on(){return this.g.pm!=='sandbox'&&this.g.state!=='menu'}
  // zdarzenie: zestaw rodzajów, które właśnie zaliczyła broń w
  put(w,kinds,row=0){if(!MIS[w]||!this.on)return;let ch=0;for(const s of REST){const[k,n]=MIS[w][s],o=this.val(w,s);if(o>=n)continue;const x=k==='row'?Math.max(o,Math.min(n,row)):kinds.has(k)?o+1:o;if(x===o)continue;this.v[w][s]=x;ch=1;const id=w+':'+s;if(!this.log.has(id))this.log.set(id,{w,s,from:o});if(x>=n){this.unlock(w,s);if(!this.v[w].gold){const m=this.val(w,'gold');if(!this.log.has(w+':gold'))this.log.set(w+':gold',{w,s:'gold',from:m-1});if(m>=4){this.v[w].gold=4;this.unlock(w,'gold')}}}}if(ch)this.g.save()}
  unlock(w,s){this.g.ui.unlock?.(w,s,`${SKINS[s].t}`,WEAPONS[w].name)}
  kill(w,k){this.used.add(w);this.row[w]=(this.row[w]||0)+1;this.put(w,k,this.row[w])}
  win(){for(const w of this.used)this.put(w,new Set(['win']))}
  // na ekran wyników: najpierw odblokowane, potem najbliższe końca
  report(){return[...this.log.values()].map(q=>({...q,v:this.val(q.w,q.s),n:this.goal(q.w,q.s),t:MIS[q.w][q.s][2]})).sort((a,b)=>b.v/b.n-a.v/a.n).slice(0,4)}
}
