// Zadania sekretów dopasowane do mapy: nazwy oraz trzy rodzaje, w których się szuka na słuch, biegnie na czas i nosi rzeczy.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {rnd,damp,clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),UP=V(0,1,0);
// n = co trzeba zrobić, w kolejności zadań; it = przedmiot: model, podpowiedź, dźwięk (tropienie) albo cel (noszenie)
export const ZAD={
  zapora:{n:['Odkręć trzy zawory upustowe','Ustaw zasuwy w kolejności z pulpitu','Znajdź po syku trzy przecieki w tamie'],it:{m:'rura',h:'zatkaj przeciek',s:'syk'}},
  atom:{n:['Znajdź trzy bezpieczniki zapalnika','Przełącz dźwignie według kodu próby','Znajdź licznikiem trzy źródła promieniowania'],it:{m:'kanister',h:'zabezpiecz źródło',s:'licznik'}},
  kompleks:{n:['Znajdź trzy bezpieczniki rdzenia','Zestrzel pięć czujników ruchu','Przenieś trzy akumulatory do rozdzielni, po jednym'],it:{m:'akum',h:'podnieś akumulator',c:'skrzynka',ch:'podłącz akumulator'}},
  kopalnia:{n:['Odkręć trzy zawory pomp odwadniających','Zestrzel pięć czujników metanu','Stój przy radiu, aż kopalnia odpowie']},
  metro:{n:['Znajdź trzy bezpieczniki trakcji','Ustaw zwrotnice w kolejności z pulpitu','Odbierz trzy dzwoniące telefony, szukaj na słuch'],it:{m:'telefon',h:'odbierz telefon',s:'dzwonek'}},
  budowa:{n:['Ustaw żurawie w kolejności z pulpitu','Znajdź trzy bezpieczniki windy','Stój przy radiu, aż dźwigowy się zgłosi']},
  port:{n:['Odkręć trzy zawory paliwa','Stój przy nadajniku, aż statek odpowie','Ustaw dźwigi w kolejności z pulpitu']},
  platforma:{n:['Odkręć trzy zawory wiertnicy','Zestrzel pięć czujników dymu','Znajdź po syku trzy wycieki gazu'],it:{m:'rura',h:'zatkaj wyciek',s:'syk'}},
  zatoka:{n:['Zestrzel pięć lamp sygnałowych','Odkręć trzy zawory cysterny','Stój przy nadajniku, aż kuter odpowie']},
  uzdro:{n:['Odkręć trzy zawory źródła','Znajdź trzy bezpieczniki pompy','Zanieś trzy dzbany na postument, po jednym'],it:{m:'dzban',h:'podnieś dzban',c:'postument',ch:'odstaw dzban'}},
  osiedle:{n:['Zestrzel pięć domofonów','Zdąż na autobus: pięć przystanków na czas','Przełącz dźwignie w kolejności z węzła cieplnego']},
  noc:{n:['Znajdź trzy bezpieczniki latarni','Dogoń gasnące światła: pięć punktów na czas','Przełącz dźwignie w kolejności z dyspozytorni']},
  klasztor:{n:['Pociągnij dźwignie dzwonów w kolejności z księgi','Zanieś trzy świece na ołtarz, po jednej','Zestrzel pięć czerwonych lampek'],it:{m:'swieca',h:'weź świecę',c:'postument',ch:'postaw świecę'}},
  browar:{n:['Odkręć trzy zawory kadzi','Zanieś trzy beczki do kadzi, po jednej','Znajdź trzy bezpieczniki tłoczni'],it:{m:'beczka',h:'podnieś beczkę',c:'kadz',ch:'wlej beczkę do kadzi'}},
  dzungla:{n:['Zestrzel pięć kamer badaczy','Znajdź trzy szepczące posążki, szukaj na słuch','Stój przy nadajniku, aż zgłosi się baza'],it:{m:'posag',h:'odwróć posążek',s:'szept'}},
  ksiezyc:{n:['Stój przy nadajniku, aż odezwie się Ziemia','Znajdź trzy bezpieczniki anteny','Ustaw antenę w kolejności z pulpitu']},
  kosmodrom:{n:['Znajdź trzy bezpieczniki rampy','Stój przy nadajniku, aż wieża da zgodę','Przełącz dźwignie w kolejności startowej']},
  orbita:{n:['Znajdź trzy bezpieczniki generatora','Ustaw śluzy w kolejności z pulpitu','Stój przy nadajniku, aż odpowie druga stacja']},
  mars:{n:['Stój przy nadajniku, aż Arka odpowie','Odkręć trzy zawory tlenu','Zamknij pięć śluz, zanim przyjdzie burza']},
  lotnisko:{n:['Stój przy radiu, aż lot 505 się zgłosi','Znajdź trzy bezpieczniki świateł pasa','Zapal światła pasa w kolejności z wieży']},
  baza:{n:['Przełącz dźwignie według rozkazu','Zalicz tor przeszkód: pięć punktów na czas','Stój przy radiu, aż sztab potwierdzi']},
  rafineria:{n:['Odkręć trzy zawory ropociągu','Zestrzel pięć czujników ciśnienia','Ustaw pompy w kolejności z pulpitu']},
  medyna:{n:['Zestrzel pięć lamp na murach','Ustaw dźwignie studni w kolejności z tabliczki','Obiegnij bazar, zanim przesypie się piasek']},
  lodowiec:{n:['Znajdź trzy bezpieczniki wiertła','Odkręć trzy zamarznięte zawory','Stój przy radiu, aż odpowie druga ekipa']},
  reaktor:{n:['Odkręć trzy zawory chłodzenia','Znajdź trzy bezpieczniki alarmu','Ustaw pręty w kolejności z pulpitu']}};
const NIES={akum:'akumulator',dzban:'dzban',swieca:'świecę',beczka:'beczkę'};
export function tasks(Quest){Object.assign(Quest.prototype,{
  title(i=this.i){return ZAD[this.id]?.n[i]},
  // trasa biegu: pięć miejsc daleko od siebie, za każdym razem do najbliższego następnego
  run5(){if(this.R5)return this.R5;const L=[...this.W,...this.F,this.O[0]].map(s=>s.p),o=[this.O[0].p];while(o.length<5&&L.length){const a=o[o.length-1];L.sort((x,y)=>flat(x,a)-flat(y,a));const k=L.findIndex(p=>flat(p,a)>11&&o.every(q=>flat(p,q)>7&&Math.abs(p.y-a.y)<4));if(k<0)break;o.push(L.splice(k,1)[0])}let l=0;for(let i=1;i<o.length;i++){const P=this.w.nav.path(o[i-1],o[i]);let d=flat(o[i-1],o[i])*1.5;if(P?.length>1){d=0;for(let j=1;j<P.length;j++)d+=flat(P[j-1],P[j])}l+=d}this.T5=Math.round(clamp(l/5.1+6,14,60));return this.R5=o},
  place2(k,at){const I=ZAD[this.id].it;if(k==='trop')return[0,1,2].map(j=>({...at(j),m:I.m,h:I.h}));
    if(k==='bieg')return this.run5().map(p=>({p,r:0,m:'punkt',ring:2.2}));
    if(k==='nies')return[...this.F.map(s=>({...s,m:I.m,h:I.h})),{...at(3),m:I.c,h:I.ch}];return null},
  act2(k,j,by){const b=1<<j;if(k==='trop'){if(this.ord[this.n]!==j)return 0;this.on|=b;return++this.n===3?2:1}
    if(k==='bieg'){if(j!==this.n)return 0;this.on|=b;if(!j)this.t=this.T5;return++this.n===5?2:1}
    const H=this.hd_=Array.isArray(this.hd_)?this.hd_:[null,null,null];if(j<3){if(this.on&b||H[j]!==null||H.includes(by))return 0;H[j]=by;return 1}const i=H.indexOf(by);if(i<0)return 0;H[i]=null;this.on|=1<<i;return this.on===7?2:1},
  mine(){const H=this.hd_,n=this.g.net;return Array.isArray(H)?H.indexOf(n?.on?n.pid:-1):-1},
  // czy przy tym urządzeniu jest teraz coś do zrobienia
  can2(k,d){if(k==='trop')return this.ord[this.n]===d.j;if(k==='bieg')return false;const m=this.mine();return d.j===3?m>=0:m<0&&this.hd_?.[d.j]==null},
  marks2(k){const L=this.d;if(k==='trop')return[];if(k==='bieg')return L.filter(d=>d.j===this.n);const m=this.mine();return m>=0?L.filter(d=>d.j===3):L.filter(d=>d.j<3&&!(this.on>>d.j&1)&&this.hd_?.[d.j]==null)},
  text2(k){if(k==='trop'){const d=this.dl_??99;return`${this.n} z 3, sygnał: ${d<5?'tuż obok':d<12?'blisko':d<24?'słaby':'prawie nic'}`}if(k==='bieg')return this.n?`${this.n} z 5`:'wejdź w krąg, żeby zacząć';const m=this.mine();return m>=0?`niesiesz ${NIES[ZAD[this.id].it.m]}`:`${[0,1,2].filter(i=>this.on>>i&1).length} z 3`},
  up2(k,dt){const g=this.g,w=this.w,p=g.pl,au=g.audio;
    if(k==='trop'){const d=this.d.find(x=>x.j===this.ord[this.n]);if(!d)return;const l=this.dl_=d.p.distanceTo(p.eye);if((this.tt=(this.tt||0)-dt)<=0){this.tt=this.ping(ZAD[this.id].it.s,d.p.clone().setY(d.p.y+1.1),l)}if(ZAD[this.id].it.s==='syk'&&l<18&&Math.random()<dt*26){const f=V(Math.sin(d.r),0,Math.cos(d.r));w.fx?.add(d.p.clone().add(V(f.x*.2,1.12,f.z*.2)),f.multiplyScalar(rnd(1.6,3)).add(V(rnd(-.3,.3),rnd(-.1,.5),rnd(-.3,.3))),{life:rnd(.4,.8),s0:.05,s1:rnd(.25,.5),c:[.88,.92,.95],a:.4,drag:1.6})}}
    else if(k==='bieg'){for(const d of this.d){const a=d.j===this.n,o=d.j<this.n;d.rg.visible=d.b.visible=!o;d.rg.material.color.setRGB(...(a?[.4,4,3.4]:[.5,.5,.5]));if(a&&Math.random()<dt*22)w.fx?.add(V(d.p.x+rnd(-.2,.2),d.p.y+rnd(1,2),d.p.z+rnd(-.2,.2)),V(0,rnd(1,3),0),{ty:2,life:.9,s0:.05,s1:.01,c:[.6,5,4.2],drag:.2,sp:0})}const d=this.d.find(x=>x.j===this.n);if(d&&p.alive&&!p.veh&&flat(d.p,p.p)<2.2&&Math.abs(d.p.y-p.p.y)<1.8&&w.time>(this.dT||0)){this.dT=w.time+(this.host?.1:.6);this.do_(d.j)}}
    else{const H=this.hd_||[];if(this.host)for(let j=0;j<3;j++){const h=H[j];if(h==null)continue;const n=g.net,al=!n?.on||h===n.pid?p.alive:n.prof(h)?.e?.alive;if(!al){H[j]=null;this.push()}}
      const T=this.d.find(d=>d.j===3);for(const d of this.d)if(d.j<3){const h=H[d.j],n=g.net,on=this.on>>d.j&1,m=d.b;if(on&&T){const a=T.r+(d.j-1)*.9;m.visible=T.m!=='kadz';m.position.set(T.p.x+(d.j-1)*.30*Math.cos(T.r),T.p.y+1.02,T.p.z-(d.j-1)*.30*Math.sin(T.r));m.rotation.y=a}else if(h!=null){const me=!n?.on||h===n.pid,e=!me&&n.prof(h)?.e;m.visible=!!e;if(e){m.position.set(e.p.x-Math.cos(e.yaw)*.28,e.p.y+.95,e.p.z+Math.sin(e.yaw)*.28);m.rotation.y=e.yaw}}else{m.visible=true;m.position.copy(d.p);if(Math.random()<dt*5)w.fx?.add(V(d.p.x+rnd(-.25,.25),d.p.y+.5,d.p.z+rnd(-.25,.25)),V(0,rnd(.3,.9),0),{ty:2,life:.7,s0:.03,s1:.01,c:[5,3.4,.5],drag:.3,sp:0})}}}},
  // odgłos szukanej rzeczy; im bliżej, tym częściej. Zwraca przerwę do następnego
  ping(s,p,l){const a=this.g.audio;if(!a.on||l>60)return .8;const src=()=>a.src(p,7,70);
    if(s==='syk'){a.cue('tr_syk',2,1.5,(r,o)=>{r.n(o,{type:'bandpass',f:4600,q:.6,d:1.4,g:.42,a:.10});r.n(o,{type:'bandpass',f:1500,q:1.4,d:1.2,g:.14,a:.1})},src(),{});return 1.15}
    if(s==='licznik'){a.cue('tr_gm',4,.06,(r,o)=>{r.n(o,{type:'highpass',f:2600,d:.012,g:.8});r.t(o,{type:'square',f:1900,d:.008,g:.22})},a.src(null),{g:.55});return rnd(.5,1.5)*clamp(l*l/420,.03,1.1)}
    if(s==='dzwonek'){a.cue('tr_tel',1,1.5,(r,o)=>{for(let i=0;i<18;i++)for(const f of[1180,1475])r.t(o,{type:'triangle',f,d:.05,g:.16,at:i*.062})},src(),{});return 2.6}
    a.cue('tr_sz',4,1.6,(r,o)=>{for(let i=0;i<6;i++)r.n(o,{type:'bandpass',f:rnd(1400,3400),q:3,d:rnd(.12,.26),g:.4,a:.05,at:i*.2+rnd(0,.08)});r.t(o,{f:rnd(92,120),f2:rnd(70,90),d:1.4,g:.12,a:.4})},src(),{});return 1.9}})}
