// Styl gry: wykrywanie trików przy zabójstwie (noscope, 360, kolateral...), punkty, mnożnik, adrenalina i efekty.
import {clamp,angDiff,esc,el} from './util.js';
import {PAY} from './vault.js';
const $=el;
// p = punkty, v = waga trudności; suma wag wyznacza poziom efektu i nagrody
export const TRICK={
  s360:{t:'360',p:200,v:2,d:'pełny obrót i zabójstwo w ciągu sekundy'},s720:{t:'720',p:400,v:3,d:'dwa pełne obroty i zabójstwo'},s1080:{t:'1080',p:800,v:4,d:'trzy pełne obroty i zabójstwo'},
  noscope:{t:'Noscope',p:100,v:1,d:'snajperka bez celowania'},quick:{t:'Quickscope',p:75,v:1,d:'strzał od razu po wejściu w lunetę'},
  coll:{t:'Kolateral',p:150,v:2,d:'dwóch jednym strzałem'},long:{t:'Daleki strzał',p:75,v:1,d:'powyżej 24 m'},wall:{t:'Od ściany',p:100,v:1,d:'w locie po odbiciu od ściany'},
  head:{t:'Głowa',p:50,v:0,d:'trafienie w głowę'},wb:{t:'Przez ścianę',p:50,v:.5,d:'pocisk przebił osłonę'},air:{t:'W locie',p:50,v:.5,d:'zabójstwo w powietrzu'},slide:{t:'Ze ślizgu',p:50,v:.5,d:'zabójstwo podczas ślizgu'},fast:{t:'Rozpędzony',p:50,v:.5,d:'przy ponad 11 m/s'},
  high:{t:'Z góry',p:50,v:0,d:'cel piętro niżej'},back:{t:'W plecy',p:25,v:0,d:'cel odwrócony tyłem'},last:{t:'Ostatni nabój',p:50,v:.5,d:'ostatni pocisk w magazynku'},edge:{t:'O włos',p:75,v:.5,d:'gdy masz najwyżej 20 zdrowia'},
  melee:{t:'Z bliska',p:75,v:0,d:'cios wręcz'},boom:{t:'Wybuchowo',p:25,v:0,d:'granat, rakieta lub ładunek'},crush:{t:'Zawalenie',p:75,v:.5,d:'wróg przygnieciony gruzem'},foe:{t:'Zemsta',p:50,v:0,d:'na bocie, który Cię zabił'},first:{t:'Pierwsza krew',p:100,v:0,d:'pierwsze zabójstwo w meczu'},crew:{t:'Kierowca',p:75,v:.5,d:'wróg trafiony za kierownicą'},tur:{t:'Wieżyczka',p:0,v:0},ram:{t:'Rozjechany',p:75,v:.5,d:'wróg potrącony pojazdem'},veh:{t:'Z pojazdu',p:0,v:0},wreck:{t:'Pojazd zniszczony',p:150,v:1,d:'pojazd z wrogiem w środku'}};
const DEG=Math.PI/180,SPIN=[[1000,'s1080'],[660,'s720'],[310,'s360']],KEEP=1.1;
export class Tricks{
  constructor(g){this.g=g;this.reset();$('trl').innerHTML=Object.values(TRICK).filter(t=>t.d).map(t=>`<dt>${t.t}</dt><dd>${t.d}<b>+${t.p}</b></dd>`).join('')}
  reset(){this.turn();this.txt='';this.combo=0;this.ct=-9;this.pts=0;this.n=0;this.best=null;this.foe=null;for(const i of['pops','med','elim'])$(i).innerHTML='';$('adr').hidden=true;this.g.pl&&(this.g.pl.adr=0)}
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
    if(o.part==='head')m('head');if(o.crew)m('crew');if(o.wb)m('wb');if(o.melee)m('melee');if(o.wreck)m('wreck');else if(o.ram)m('ram');else if(o.vk)m('veh');else if(o.boom&&!pl.veh)m('boom');if(o.crush)m('crush');if(o.tur&&!o.st)m('tur');
    if(own&&pl.alive&&!pl.veh){if(!pl.gr&&!pl.zg&&T-(pl.wjT??-9)<1.1)m('wall');else if(pl.slide>0)m('slide');else if(!pl.gr&&!pl.zg)m('air');if(Math.hypot(pl.v.x,pl.v.z)>11)m('fast');if(pl.hp<=20)m('edge');if(hand&&pl.p.y-e.p.y>2.4)m('high');if(s?.last)m('last');if(hand&&o.dir&&Math.abs(angDiff(e.yaw,Math.atan2(o.dir.z,-o.dir.x)))>2.2)m('back')}
    if(this.foe&&this.foe===e.prof){m('foe');this.foe=null}if(first)m('first');
    this.combo=T-this.ct<4?this.combo+1:1;this.ct=T;if(this.combo>1){M.push(['','','Podwójne','Potrójne','Poczwórne','Demolka'][Math.min(5,this.combo)]);pts+=50*(this.combo-1)}
    const mul=M.length>=6?2:M.length>=4?1.5:1;pts=Math.round(pts*mul/5)*5;const tier=v>=3?3:v>=2?2:v>=1?1:0,kk=o.kw||s?.k||(o.boom&&g.w.xw?.k),xw=g.w.xw;if(o.kn&&own)g.vault.track(o.kn);
    // misje na skiny: co dokładnie zaliczyła broń tym zabójstwem
    if(kk&&own&&!(pl.veh&&!o.kw)){g.lev?.add(kk,pts);const S=new Set(xw?.nade?['nade']:['kill',...K.map(k=>k==='coll'?'dbl':SPIN.some(q=>q[1]===k)?'spin':k==='wall'||k==='slide'||k==='air'?'move':k)]);if(!xw?.nade){if(o.boom&&xw&&++xw.n===2)S.add('dbl');if(s&&!s.snip&&s.ads<.4)S.add('hip');if(pl.p.distanceTo(e.p)<5)S.add('near')}xw?.nade?g.vault.mis.put(kk,S):(g.vault.mis.kill(kk,S),g.vault.track(kk))}
    // zadania z karnetu; w Battle Royale samo zabójstwo zgłasza elim, bo powalony może umrzeć później
    if(g.ka){const E=new Set(K.map(k=>k==='coll'?'dbl':k==='s720'||k==='s1080'||k==='s360'?'spin':k));if(K.some(k=>k==='slide'||k==='air'||k==='wall'))E.add('move');if(own&&!pl.veh&&pl.p.distanceTo(e.p)<5)E.add('near');if(this.combo===2)E.add('c2');if(this.combo===3)E.add('c3');if(!g.arena?.br)E.add('kill');for(const k of E)g.ka.ev(k)}
    const title=[sk&&TRICK[sk].t,M.includes('Noscope')&&'Noscope',M.includes('Quickscope')&&'Quickscope',M.includes('Kolateral')&&'Kolateral'].filter(Boolean).join(' ')||(tier>=2?'Popis':'');
    if(hand){this.peak=this.sp=0;this.pt=9}if(tier)this.n++;this.pts+=pts;if(!this.best||pts>this.best.pts)this.best={pts,t:title||M.slice(0,2).join(', ')||'Czyste zabójstwo'};
    // monety: zabójstwo, głowa i poziom trudności triku
    g.earn?.(PAY.kill,'kill');g.earn?.((o.part==='head'?PAY.head:0)+PAY.trick[tier],'trick');if(o.wreck)g.earn?.(PAY.veh,'veh');
    // nagroda za trudny trik: adrenalina i szybsza seria
    if(tier>=2&&pl.alive){pl.adr=Math.max(pl.adr||0,tier>2?7:4);if(tier>2)pl.hp=100}
    if(e.prof?.name&&!g.arena?.br&&!g.arena?.zom)g.ui.elim(e.prof.name,o.part==='head');this.show(pts,tier>=2?M.filter(x=>!title.split(' ').includes(x)):M,tier,tier>=2?title:'',mul);const p={x:e.p.x,y:e.p.y+(e.hop||0)+1.05,z:e.p.z};g.w.fx.kill(g.set.kfx,p,{head:o.part==='head',tier});g.ul?.kill(o.kn||kk,p);if(tier>=2)g.w.fx.trick(p,tier);
    g.audio.medal(Math.min(6,this.combo+(M.length>1?1:0)));if(tier>=2)g.audio.trick(tier,g.set.horn);return{pts,tier,tag:title,names:M.filter(Boolean),inc:o.tur||g.w.xw?.st||o.st?0:tier>2?2:1}}
  assist(d,n){const pts=d>=70?75:50;this.pts+=pts;this.g.earn?.(PAY.assist,'assist');this.show(pts,['Asysta: '+n],0,'',1);this.g.audio.chime?.(1)}
  show(pts,M,tier,title,mul){const ui=this.g.ui;this.txt=[title,...M].filter(Boolean).join(' ');if(ui&&!this.g.arena?.zom){ui.gain(pts,mul);if(tier<2){ui.medals(M);return}}const d=document.createElement('div');d.className='t'+tier;d.innerHTML=`${title?`<em>${esc(title)}</em>`:''}${this.g.arena?.zom?`<b>+${pts}${mul>1?`<small>×${String(mul).replace('.',',')}</small>`:''}</b>`:''}<p>${M.map(x=>`<span>${esc(x)}</span>`).join('')}</p>`;const p=$('pops');p.replaceChildren(d);clearTimeout(this.to);this.to=setTimeout(()=>d.remove(),tier>=2?2600:1700)}
  summary(){return this.n?`Triki: ${this.n}. Najlepsza akcja: ${this.best.t}, ${this.best.pts} pkt.`:''}
}
