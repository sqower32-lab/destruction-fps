// Styl gry: wykrywanie trików przy zabójstwie (noscope, 360, kolateral...), punkty, mnożnik, adrenalina i efekty.
import {clamp,angDiff,esc,el} from './util.js';
import {PAY} from './vault.js';
const $=el;
// p = punkty, v = waga trudności; suma wag wyznacza poziom efektu i nagrody
export const TRICK={
  s360:{t:'360',p:200,v:2,d:"a full spin and a kill within a second"},s720:{t:'720',p:400,v:3,d:"two full spins and a kill"},s1080:{t:'1080',p:800,v:4,d:"three full spins and a kill"},
  noscope:{t:"No-scope",p:100,v:1,d:"sniper rifle without aiming"},quick:{t:'Quickscope',p:75,v:1,d:"a shot right after scoping in"},
  coll:{t:"Collateral",p:150,v:2,d:"two with one shot"},long:{t:"Long shot",p:75,v:1,d:"beyond 24 m"},wall:{t:"Off the wall",p:100,v:1,d:"airborne after a wall jump"},
  head:{t:"Head",p:50,v:0,d:"headshot"},wb:{t:"Wallbang",p:50,v:.5,d:"the bullet went through cover"},air:{t:"Airborne",p:50,v:.5,d:"a kill in midair"},slide:{t:"Slide kill",p:50,v:.5,d:"a kill while sliding"},fast:{t:"Speeding",p:50,v:.5,d:"at more than 11 m/s"},
  high:{t:"From above",p:50,v:0,d:"target one floor below"},back:{t:"In the back",p:25,v:0,d:"target facing away"},last:{t:"Last round",p:50,v:.5,d:"the last bullet in the magazine"},edge:{t:"Close call",p:75,v:.5,d:"with 20 health or less"},
  melee:{t:"Up close",p:75,v:0,d:"melee hit"},boom:{t:"Explosive",p:25,v:0,d:"grenade, rocket or charge"},crush:{t:"Cave-in",p:75,v:.5,d:"enemy crushed by rubble"},foe:{t:"Revenge",p:50,v:0,d:"on the bot that killed you"},first:{t:"First blood",p:100,v:0,d:"first kill of the match"},crew:{t:"Driver",p:75,v:.5,d:"enemy hit behind the wheel"},tur:{t:"Turret",p:0,v:0},ram:{t:"Roadkill",p:75,v:.5,d:"enemy hit by a vehicle"},veh:{t:"From a vehicle",p:0,v:0},wreck:{t:"Vehicle destroyed",p:150,v:1,d:"vehicle with an enemy inside"}};
const DEG=Math.PI/180,SPIN=[[1000,'s1080'],[660,'s720'],[310,'s360']],KEEP=1.1;
export class Tricks{
  constructor(g){this.g=g;this.reset();$('trl').innerHTML=Object.values(TRICK).filter(t=>t.d).map(t=>`<dt>${t.t}</dt><dd>${t.d}<b>+${t.p}</b></dd>`).join('')}
  reset(){this.turn();this.combo=0;this.ct=-9;this.pts=0;this.n=0;this.best=null;this.foe=null;$('pops').innerHTML='';$('adr').hidden=true;this.g.pl&&(this.g.pl.adr=0)}
  // --- obrót: suma kąta w jedną stronę, krótka przerwa (np. podniesienie palca) go nie zrywa ---
  turn(){this.py=null;this.sp=0;this.peak=0;this.pt=9;this.idle=0}
  update(dt){const p=this.g.pl;if(p.adr>0){p.adr-=dt;this.g.w.fx.adrenaline(p,dt)}const on=p.adr>0;if(on!==this.on){this.on=on;$('adr').hidden=!on}if(this.py===null||!p.alive){this.py=p.yaw;this.sp=0;return}
    const d=p.yaw-this.py,r=Math.abs(d)/dt;this.py=p.yaw;this.pt+=dt;if(r>(this.g.in.touch?2.2:3)){this.sp=this.sp*d>=0?this.sp+d:d;this.idle=0}else{this.idle+=dt;if(this.idle>(this.g.in.touch?.45:.22))this.sp=0;else if(this.sp*d>0)this.sp+=d}
    const a=Math.abs(this.sp);if(a>=310*DEG){this.peak=Math.max(a,this.pt<KEEP?this.peak:0);this.pt=0}}
  // kąt zaliczonego obrotu w stopniach, ważny jeszcze przez 1,1 s
  spin(){return this.pt<KEEP?this.peak/DEG:0}
  spinKey(a){return SPIN.find(s=>a>=s[0])?.[1]}
  // --- ocena zabójstwa ---
  score(e,o,first){const g=this.g,pl=g.pl,T=g.w.time,s=o.shot,M=[],K=[];let pts=100,v=0;const m=k=>{const q=TRICK[k];K.push(k);M.push(q.t);pts+=q.p;v+=q.v},own=!o.tur&&!o.crush&&!o.vk,hand=own&&!o.boom&&!pl.veh;
    const sk=hand&&this.spinKey(s?s.spin:this.spin());if(sk)m(sk);if(s){s.kills++;if(s.snip&&s.ads<.6)m('noscope');else if(s.snip&&s.scope&&s.sc<.4)m('quick');if(s.kills===2)m('coll');if(pl.p.distanceTo(e.p)>24)m('long')}
    if(o.part==='head')m('head');if(o.crew)m('crew');if(o.wb)m('wb');if(o.melee)m('melee');if(o.wreck)m('wreck');else if(o.ram)m('ram');else if(o.vk)m('veh');else if(o.boom&&!pl.veh)m('boom');if(o.crush)m('crush');if(o.tur)m('tur');
    if(own&&pl.alive&&!pl.veh){if(!pl.gr&&T-(pl.wjT??-9)<1.1)m('wall');else if(pl.slide>0)m('slide');else if(!pl.gr)m('air');if(Math.hypot(pl.v.x,pl.v.z)>11)m('fast');if(pl.hp<=20)m('edge');if(hand&&pl.p.y-e.p.y>2.4)m('high');if(s?.last)m('last');if(hand&&o.dir&&Math.abs(angDiff(e.yaw,Math.atan2(o.dir.z,-o.dir.x)))>2.2)m('back')}
    if(this.foe&&this.foe===e.prof){m('foe');this.foe=null}if(first)m('first');
    this.combo=T-this.ct<4?this.combo+1:1;this.ct=T;if(this.combo>1){M.push(['','',"Double kill","Triple kill","Quad kill","Demolition"][Math.min(5,this.combo)]);pts+=50*(this.combo-1)}
    const mul=M.length>=6?2:M.length>=4?1.5:1;pts=Math.round(pts*mul/5)*5;const tier=v>=3?3:v>=2?2:v>=1?1:0,kk=o.kw||s?.k||(o.boom&&g.w.xw?.k),xw=g.w.xw;
    // misje na skiny: co dokładnie zaliczyła broń tym zabójstwem
    if(kk&&own&&!(pl.veh&&!o.kw)){g.lev?.add(kk,pts);const S=new Set(xw?.nade?['nade']:['kill',...K.map(k=>k==='coll'?'dbl':SPIN.some(q=>q[1]===k)?'spin':k==='wall'||k==='slide'||k==='air'?'move':k)]);if(!xw?.nade){if(o.boom&&xw&&++xw.n===2)S.add('dbl');if(s&&!s.snip&&s.ads<.4)S.add('hip');if(pl.p.distanceTo(e.p)<5)S.add('near')}xw?.nade?g.vault.mis.put(kk,S):(g.vault.mis.kill(kk,S),g.vault.track(kk))}
    const title=[sk&&TRICK[sk].t,M.includes("No-scope")&&"No-scope",M.includes('Quickscope')&&'Quickscope',M.includes("Collateral")&&"Collateral"].filter(Boolean).join(' ')||(tier>=2?"Show-off":'');
    if(hand){this.peak=this.sp=0;this.pt=9}if(tier)this.n++;this.pts+=pts;if(!this.best||pts>this.best.pts)this.best={pts,t:title||M.slice(0,2).join(', ')||"Clean kill"};
    // monety: zabójstwo, głowa i poziom trudności triku
    g.earn?.(PAY.kill,'kill');g.earn?.((o.part==='head'?PAY.head:0)+PAY.trick[tier],'trick');if(o.wreck)g.earn?.(PAY.veh,'veh');
    // nagroda za trudny trik: adrenalina i szybsza seria
    if(tier>=2&&pl.alive){pl.adr=Math.max(pl.adr||0,tier>2?7:4);if(tier>2)pl.hp=100}
    this.show(pts,tier>=2?M.filter(x=>!title.split(' ').includes(x)):M,tier,tier>=2?title:'',mul);const p={x:e.p.x,y:e.p.y+(e.hop||0)+1.05,z:e.p.z};g.w.fx.kill(g.set.kfx,p,{head:o.part==='head',tier});if(tier>=2)g.w.fx.trick(p,tier);
    g.audio.medal(Math.min(6,this.combo+(M.length>1?1:0)));if(tier>=2)g.audio.trick(tier,g.set.horn);return{pts,tier,tag:title,names:M.filter(Boolean),inc:o.tur||g.w.xw?.st||o.st?0:tier>2?2:1}}
  assist(d,n){const pts=d>=70?75:50;this.pts+=pts;this.g.earn?.(PAY.assist,'assist');this.show(pts,["Assist",n],0,'',1);this.g.audio.chime?.(1)}
  show(pts,M,tier,title,mul){const d=document.createElement('div');d.className='t'+tier;d.innerHTML=`${title?`<em>${esc(title)}</em>`:''}<b>+${pts}${mul>1?`<small>×${String(mul)}</small>`:''}</b><p>${M.map(x=>`<span>${esc(x)}</span>`).join('')}</p>`;const p=$('pops');p.replaceChildren(d);clearTimeout(this.to);this.to=setTimeout(()=>d.remove(),tier>=2?2600:1700)}
  summary(){return this.n?`Tricks: ${this.n}. Best play: ${this.best.t}, ${this.best.pts} pts.`:''}
}
