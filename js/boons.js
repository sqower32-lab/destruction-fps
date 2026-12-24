// Ulepszenia rundy na Arenie: losowe dodatki do broni i jedna albo dwie zasady, które działają na wszystkich graczy naraz.
import * as THREE from 'three';
import {WEAPONS} from './config.js';
import {SLOT,allow,lab,tune} from './loadout.js';
import {ID} from './skel.js';
import {clamp,rnd,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const BOON={wampir:['Wampir','Trafienia leczą'],boom:['Wybuchowe pociski','Każdy strzał kończy się małym wybuchem'],rykoszet:['Rykoszety','Pociski odbijają się od ścian'],lod:['Lodowe pociski','Trafiony biegnie o połowę wolniej'],ogien:['Płonące pociski','Trafiony pali się przez chwilę'],dwa:['Podwójne obrażenia','Każde trafienie boli dwa razy bardziej'],krucho:['Kruche życie','Każdy ma tylko 30 HP'],tank:['Pancerniacy','Każdy ma 75 pancerza'],szal:['Szalona szybkostrzelność','Każda broń strzela seriami'],dno:['Magazynek bez dna','Nie trzeba przeładowywać'],turbo:['Turbo','Wszyscy biegają o 40% szybciej'],luna:['Słaba grawitacja','Skaczesz wysoko i wolno spadasz'],glowy:['Wielkie głowy','Dużo łatwiej o strzał w głowę'],mgla:['Mgła','Dym na środku areny'],grad:['Deszcz granatów','Każdy ma pięć granatów'],bhop:['Królicze skoki','Trzymaj skok: skaczesz seriami i nabierasz prędkości'],punkt:['Zero odrzutu','Broń nie podskakuje i trafia w punkt']};
// pary, które się wykluczają albo nic nie dają razem
const NO=[['krucho','tank'],['krucho','wampir'],['dwa','krucho'],['boom','krucho']];
// off: zasady wyłączone przez gracza
export function rollBoons(last=[],off=[]){const E=Object.keys(BOON).filter(k=>!off.includes(k));if(!E.length)return[];const F=E.filter(k=>!last.includes(k)),K=F.length?F:E,a=pick(K),o=[a];if(Math.random()<.28){const L=K.filter(k=>k!==a&&!NO.some(n=>n.includes(k)&&n.includes(a)));if(L.length)o.push(pick(L))}return o}
// losowe dodatki: dwa albo trzy sloty
export function rollMods(gun){const S=Object.keys(SLOT).filter(s=>allow(gun,s).filter(o=>o!=='none').length>(s==='sight'?1:0)).sort(()=>Math.random()-.5).slice(0,Math.random()<.5?2:3),a={};for(const s of S)a[s]=pick(allow(gun,s).filter(o=>o!=='none'));return a}
export const modText=(gun,a)=>Object.entries(a).map(([s,o])=>`${lab(gun,s)}: ${lab(gun,s,o).toLowerCase()}`);
export class Boons{
  constructor(md){this.md=md;this.g=md.g;this.w=md.w;this.on=new Set();this.g0=this.w.grav;this.fires=[];this.touched=new Set();this.cold=0;this.bt=new Map()}
  has(k){return this.on.has(k)}
  // broń gracza: dodatki z losowania i zasady rundy
  arm(gun,att){const s=this.g.wp;this.restore();const c=s.cls_;for(const k of new Set([gun,...s.belt])){const a=k===gun?{...c.att[k],muzzle:'none',mag:'none',ammo:'none',stock:'none',bolt:'none',rail:'none',...att}:c.att[k];const q=s.cfg[k]=tune(k,a,s.pk);s.outfit(k,a);this.touched.add(k);
      if(this.has('dwa'))q.dmg*=2;if(this.has('szal')){q.rpm=Math.max(240,q.rpm*1.7);q.auto=true;q.pump=0}if(this.has('dno')){q.mag=Math.max(200,q.mag*6)}if(this.has('punkt')){q.kick*=.06;q.side*=.05;q.rise*=.1;q.spread*=.15;q.adsSpread*=.2}s.inv[k].mag=q.mag;s.inv[k].res=q.reserve}}
  restore(){const s=this.g.wp,c=s.cls_;for(const k of this.touched){s.cfg[k]=tune(k,c.att[k],s.pk);s.outfit(k,c.att[k])}this.touched.clear()}
  // te same zmiany dla bota
  armBot(e,gun,att){const b=WEAPONS[gun],q=tune(gun,{...att},{}),k=e.k={...e.k};k.dmg*=clamp(q.dmg/b.dmg,.7,1.6);k.rpm*=clamp(q.rpm/b.rpm,.75,1.3);k.spread*=clamp((q.adsSpread/b.adsSpread||1)*.5+.5,.7,1.4);if(this.has('dwa'))k.dmg*=2;if(this.has('szal')){k.rpm*=1.6;k.burst=k.burst.map(v=>v+3)}if(this.has('punkt'))k.spread*=.6;if(this.has('dno')){k.mag=999;e.mag=999}if(this.has('grad'))e.gren=5;
    if(this.has('tank')){e.hp+=75;e.max=e.hp}if(this.has('krucho')){e.hp=e.max=e.base=30}if(this.has('glowy')){e.s.bones[ID.head].scale.setScalar(1.9);e.cH.setRadius?.(.25)}e.pace0=e.pace}
  me(){const p=this.g.pl,s=this.g.wp;if(this.has('tank'))p.armor=75;if(this.has('krucho')){p.hp=30;p.armor=0}if(this.has('grad')){s.frag=5;s.nk='frag'}}
  start(l){this.stop();this.on=new Set(l);this.hop(1);if(this.has('luna')){this.w.grav=.36;this.w.rw.gravity={x:0,y:-9.81*1.35*.36,z:0}}}
  live(){if(this.has('mgla'))for(const d of this.w.map.duels)this.g.gr.smk(V(d.cx,.1,d.cz))}
  stop(){this.on.clear();this.fires=[];this.cold=0;this.bt.clear();if(this.w.grav!==this.g0){this.w.grav=this.g0;this.w.rw.gravity={x:0,y:-9.81*1.35*this.g0,z:0}}this.g.pl.boost=1;this.g.pl.bighead=0}
  end(){this.stop();this.restore();this.g.pl.nohop=this.g.pl.bhop=0}
  // przytrzymany skok powtarza się tylko z dodatkiem; bez niego każdy skok trzeba nacisnąć
  hop(){const p=this.g.pl,b=this.has('bhop');p.nohop=b?0:1;p.bhop=b?1:0}
  // ktoś kogoś trafił: by i v to 'player' albo bot
  dealt(by,v,d,dot){if(dot||!by||by===v)return;if(this.has('wampir')){const h=Math.min(d,60)*.5,p=this.g.pl;if(by==='player'){if(p.alive)p.hp=Math.min(100,p.hp+h)}else if(by.alive)by.hp=Math.min(by.max,by.hp+h)}if(this.has('lod')){if(v==='player')this.cold=1.5;else v.cold=1.5}if(this.has('ogien')){const f=this.fires.find(f=>f.v===v);f?(f.t=2.4):this.fires.push({v,by,t:2.4,c:.4})}}
  // we wspólnej grze: strzelec leczy się u siebie i sam podpala cudze boty; spowolnienie i ogień na człowieku liczy trafiony
  mark(e,d){if(this.has('wampir')){const p=this.g.pl;if(p.alive)p.hp=Math.min(100,p.hp+Math.min(d,60)*.5)}if(this.has('ogien')&&!e.prof.hu){const f=this.fires.find(f=>f.v===e);f?(f.t=2.4):this.fires.push({v:e,by:'player',t:2.4,c:.4})}if(this.has('lod'))e.cold=1.5}
  look(e){if(this.has('glowy')){e.s.bones[ID.head].scale.setScalar(1.9);e.cH.setRadius?.(.25)}}
  // koniec lotu pocisku
  impact(p,by,dir){if(!this.has('boom'))return;const T=this.w.time;if(T-(this.bt.get(by)||-9)<.11)return;this.bt.set(by,T);this.w.explode(p.clone().addScaledVector(dir,-.12),'mini',by)}
  update(dt){const p=this.g.pl,fx=this.w.fx;p.boost=(this.has('turbo')?1.4:1)*(this.cold>0?.5:1);this.cold=Math.max(0,this.cold-dt);p.bighead=this.has('glowy')?1:0;if(this.has('grad'))this.g.ai.grenCd=Math.min(this.g.ai.grenCd,1.4);
    for(const e of this.g.ai.list){if(e.pace0===undefined)continue;e.pace=e.pace0*(this.has('turbo')?1.4:1)*(e.cold>0?.5:1);if(e.cold>0){e.cold-=dt;if(e.alive&&Math.random()<dt*14)fx?.add(V(e.p.x+rnd(-.3,.3),e.p.y+rnd(.3,1.6),e.p.z+rnd(-.3,.3)),V(0,rnd(-.3,.1),0),{ty:4,life:rnd(.3,.6),s0:rnd(.015,.03),c:[1.6,3.4,5],drag:1,sp:0})}}
    for(const f of[...this.fires]){const v=f.v,me=v==='player',al=me?p.alive:v.alive;f.t-=dt;if(f.t<=0||!al){this.fires.splice(this.fires.indexOf(f),1);continue}const q=me?p.p:v.p;if(Math.random()<dt*(me?10:26))fx?.fire(me?p.eye.clone().addScaledVector(p.fwd,.5).add(V(rnd(-.4,.4),-.55,rnd(-.4,.4))):V(q.x+rnd(-.2,.2),q.y+rnd(.5,1.5),q.z+rnd(-.2,.2)));if((f.c-=dt)<=0){f.c=.4;if(me)p.hurt(4.5,null,'dot',f.by);else v.hurt(4.5,{dir:V(.01,0,.01),part:'torso',by:f.by,dot:1})}}}
}
