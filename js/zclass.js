// Klasy zarażonych: zdrowie, bieg, ciosy i umiejętność pod prawym przyciskiem. Do tego wybór klasy na ekranie i licznik umiejętności.
import * as THREE from 'three';
import {GRP} from './config.js';
import {clamp,rnd,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i);
const svg=d=>`<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
// k = rodzaj zombie, który widzą inni; hp, v, j = mnożniki zdrowia, biegu i skoku; d, cd, r = siła, odstęp i zasięg ciosu; reg = leczenie na sekundę; cl = odnowienie umiejętności
// b = bot tej klasy: [zdrowie, siła ciosu, bieg od, do], n = jak często się trafia
export const CLS={
  zar:{t:'Zarażony',d:'równy we wszystkim i szybko się leczy',a:'Doskok',ad:'skok prosto na ofiarę',k:'zw',hp:1,v:1.30,j:1,dm:75,cd:.40,r:2.6,reg:70,cl:2.2,b:[430,78,4.0,4.7],n:30,ic:'M12 2a9 9 0 0 1 9 9c0 3-1.500 5-3 6v4h-3v-2h-1.500v2h-3v-2H9v2H6v-4c-1.500-1-3-3-3-6a9 9 0 0 1 9-9zM8.500 9.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'},
  tank:{t:'Tank',d:'dwa razy więcej zdrowia, ale wolny',a:'Szarża',ad:'pędzi przed siebie i rozbija ściany',k:'czo',hp:2.1,v:1.0,j:1,dm:105,cd:.62,r:3.0,reg:32,cl:6,b:[1000,100,2.7,3.1],n:12,ic:'M4 3h6v3h4V3h6v8l-2 2v8h-4v-5h-4v5H6v-8l-2-2z'},
  bieg:{t:'Biegacz',d:'najszybszy, ale kruchy',a:'Zryw',ad:'przez 3 sekundy pędzi jak szalony',k:'bie',hp:.68,v:1.46,j:1.05,dm:55,cd:.28,r:2.5,reg:55,cl:7,b:[340,66,5.3,6.0],n:24,ic:'M13 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM8 8l6-1 3 4h4v2h-5l-2-2-2 4 4 3-1 6h-2l1-5-5-3-3 5H2v-2h3l3-6z'},
  skok:{t:'Skoczek',d:'skacze dwa razy wyżej i dalej',a:'Długi skok',ad:'spada na ofiarę nawet z 26 metrów',k:'wsp',hp:.82,v:1.28,j:1.42,dm:65,cd:.38,r:2.6,reg:50,cl:1.4,b:[380,72,4.4,5.0],n:20,ic:'M12 1l7 8h-4v5H9V9H5zM5 17h14v2H5zM8 21h8v2H8z'},
  plu:{t:'Pluwacz',d:'atakuje z daleka',a:'Kwas',ad:'przytrzymaj, żeby wycelować, puść, żeby splunąć. Kałuża na ziemi rani każdego, kto w niej stoi',k:'plu',hp:.85,v:1.22,j:1,dm:60,cd:.45,r:2.5,reg:50,cl:3.0,b:[360,60,3.4,3.9],n:14,ic:'M12 1.500c4 6 6.500 9 6.500 12.700a6.500 6.500 0 0 1-13 0C5.500 10.500 8 7.500 12 1.500zM9 14a3.200 3.200 0 0 0 3 4v-2a1.500 1.500 0 0 1-1.300-2z'}};
CLS.burz={t:'Burzer',d:'przebija ściany i miota ludźmi',a:'Taran',ad:'pędzi przez ściany, a trafionego wbija w najbliższą ścianę albo powala',k:'brz',hp:1.25,v:1.24,j:1,dm:70,cd:.5,r:2.6,reg:50,cl:4.5,b:[560,80,3.2,3.7],n:18,ic:'M3 4h5v4H3zm7 0h4v4h-4zM3 10h3v4H3zm0 6h5v4H3zM13 10l8-4-2 5h3l-2 3h2l-9 6 2-5h-4l2-3h-3z'};
export const CK=Object.keys(CLS),TPICK=8;
// klasy wyłączone z gry: Pluwacz ranił z daleka i był za mocny. CK zostaje w całości, bo jego numerami klasy idą przez sieć
const OFF=new Set(['plu']),PK=CK.filter(k=>!OFF.has(k));
// klasa bota: losowa, ale tanków najwyżej jeden, a przy dużej hordzie dwóch
export function draw_(all,first){const inf=all.filter(b=>b.inf),tk=inf.filter(b=>b.z?.alive&&b.cls==='tank').length,L=[];for(const k of PK){if(k==='tank'&&tk>=(inf.length>7?2:1)||first&&k==='zar')continue;for(let i=0;i<CLS[k].n;i++)L.push(k)}return pick(L)}
export class ZClass{
  constructor(Z){this.Z=Z;this.g=Z.g;this.cd=0;this.sp=0;this.ch=null;this.t=0;this.on=0;const e=this.e=document.createElement('div');e.id='zcl';e.hidden=true;e.innerHTML=`<div>${PK.map((k,i)=>`<button type="button" data-c="${k}">${this.g.in.touch?'':`<kbd>${i+1}</kbd>`}${svg(CLS[k].ic)}<b>${CLS[k].t}</b></button>`).join('')}</div><p></p>`;
    e.addEventListener('touchstart',v=>v.stopPropagation(),{passive:true});e.addEventListener('click',v=>{const b=v.target.closest('[data-c]');if(b)this.pick(b.dataset.c)});
    const a=this.a=document.createElement('div');a.id='zab';a.hidden=true;a.innerHTML=`<i></i><div><b></b><kbd></kbd><small><kbd>${this.g.in.keys.nm('KeyB')}</kbd>${'klasa'}</small></div>`;$('hud').append(a);document.body.append(e);this.tb=document.querySelector('#touch [data-a=ads]');this.sb=[['zf_','M9 2h6v2h-1v5l5.500 9.500A2.300 2.300 0 0 1 17.500 22h-11a2.300 2.300 0 0 1-2-3.500L10 9V4H9z'],['zk_',CLS.zar.ic]].map(([c,d])=>{const t=document.createElement('div');t.innerHTML=svg(d);const e=t.firstChild;e.classList.add(c);document.querySelector('#touch [data-a=shop]').append(e);return e})}
  end(){this.g.wp.arc?.hide();this.e.remove();this.a.remove();for(const e of this.sb)e.remove();if(this.tb)this.tb.style.opacity=''}
  get y(){return this.Z.you}
  get c(){return CLS[this.y.cls]||CLS.zar}
  // klasa na nowe życie
  born(){const y=this.y;y.cls=PK.includes(this.g.set.zcls)?this.g.set.zcls:'zar';this.cd=0;this.sp=0;this.ch=null;this.t=TPICK;this.use_();this.Z.nt?.cls?.(y)}
  use_(){const C=this.g.pl.claw,c=this.c;if(C)Object.assign(C,{d:c.dm,cd:c.cd,r:c.r});this.g.pl.jk=c.j;this.show()}
  pick(k){const y=this.y,g=this.g;if(!PK.includes(k)||!y.inf||this.Z.fin)return;const now=this.t>0&&g.pl.alive;if(g.set.zcls===k&&(y.cls===k||!now)){this.open_=0;if(now)this.t=Math.min(this.t,1.2);return}g.set.zcls=k;g.save?.();g.audio.uiTick?.(900);if(now){y.cls=k;this.cd=0;this.sp=0;this.ch=null;this.use_();this.Z.applyPk();g.pl.hp=g.pl.max;this.t=Math.min(this.t,2.5);this.Z.nt?.cls?.(y);g.audio.zom?.(null,k==='tank'?'roar':'growl')}else g.ui.toast(`Po odrodzeniu: ${CLS[k].t}`);this.open_=0;this.show()}
  show(){const k=this.g.pl.alive&&this.t>0?this.y.cls:this.g.set.zcls||'zar',c=CLS[k]||CLS.zar;for(const b of this.e.querySelectorAll('[data-c]'))b.classList.toggle('on',b.dataset.c===k);this.e.lastChild.innerHTML=`<b>${c.t}</b>: ${c.d}. <b>${c.a}</b>: ${c.ad}.`;const K=this.a.querySelector('kbd');K.hidden=!!this.g.in.touch;K.textContent='PPM';this.a.querySelector('b').textContent=this.c.a}
  // cyfry wybierają klasę tylko wtedy, gdy wybór jest na ekranie
  input(i){if(i.hit('shop')){i.now.delete('shop');this.open_=this.on?0:1;if(!this.open_)this.t=0;this.show()}for(let n=1;n<=9;n++)if(i.now.has('w'+n)){i.now.delete('w'+n);if(this.on&&PK[n-1])this.pick(PK[n-1])}}
  frame(dt){const Z=this.Z,g=this.g,pl=g.pl,y=this.y,on=!!y.inf&&!Z.fin&&g.state==='play'&&(this.open_||!pl.alive||this.t>0);this.t-=dt;if(on!==!!this.on){this.on=on?1:0;this.e.hidden=!on;if(on)this.show()}
    const ab=!!y.inf&&pl.alive&&!Z.fin;if(this.am&&!ab){this.am=0;g.wp.arc?.hide()}if(this.a.hidden===ab)this.a.hidden=!ab;if(ab){const v=this.sp>0?this.sp/3:this.ch?1:clamp(1-this.cd/this.c.cl),q=Math.round(v*50);if(q!==this.vq){this.vq=q;this.a.style.setProperty('--v',v*100+'%')}const r=this.cd<=0?1:0;if(r!==this.rq){this.rq=r;this.a.classList.toggle('r',!!r);if(this.tb)this.tb.style.opacity=r?'':'.45'}}else if(this.rq!==undefined&&this.tb){this.tb.style.opacity='';this.rq=undefined}}
  // --- umiejętności ---
  go(){if(this.cd>0||this.ch)return;const k=this.y.cls;this.cd=this.c.cl;this[k==='tank'?'charge':k==='burz'?'taran':k==='bieg'?'rush':k==='plu'?'spit':'jump_']()}
  jump_(){const s=this.y.cls==='skok';this.Z.lunge(s?{R:26,v:21,T:1.25,f:19,u:7}:{})}
  rush(){const g=this.g;this.sp=3;this.Z.applyPk();g.audio.zom?.(null,'scream2');this.Z.w.shake=Math.max(this.Z.w.shake,.12);g.pl.tilt.v+=.6}
  charge(){const g=this.g,pl=g.pl;this.ch={t:1.7,f:0,st:0,S:new Set()};pl.claw.on=0;pl.slide=0;g.in.uncrouch?.();g.audio.zom?.(null,'roar')}
  // przytrzymany prawy przycisk pokazuje tor jak przy granacie, puszczenie pluje dokładnie tam
  aim(i,ok){const h=i.hd.has('ads'),A=this.g.wp.arc,rdy=ok&&this.cd<=0;if(i.cut){this.am=0;A?.hide();return}if(h){this.am=(this.am||0)+1/60;if(rdy){const o=this.lob();A?.show(o.p,o.v,'kwas',4,this.am*7)}else A?.hide()}else if(this.am){this.am=0;A?.hide();if(rdy)this.go()}}
  lob(){const pl=this.g.pl,f=pl.fwd,p=pl.eye.clone().addScaledVector(f,.45);p.y-=.30;p.x+=Math.cos(pl.yaw)*.10;p.z-=Math.sin(pl.yaw)*.10;return{p,v:f.clone().multiplyScalar(19).add(V(0,2.6,0))}}
  spit(){const Z=this.Z,{p,v}=this.lob();this.g.audio.zom?.(null,'att');this.g.pl.recTP+=.02;if(Z.nt?.guest)Z.nt.spit(p,v);else Z.acid(Z.you,p,v)}
  // taran Burzera: krótki, szybki i kończy się na pierwszej osobie
  taran(){this.charge();Object.assign(this.ch,{t:1.0,bz:1});this.g.pl.tilt.v+=.8}
  // szarża tanka: bieg przed siebie, dziury w ścianach, powaleni ludzie
  step(dt){const Z=this.Z,g=this.g,pl=g.pl,i=g.in;this.cd-=dt;if(this.sp>0&&(this.sp-=dt)<=0)Z.applyPk();const c=this.ch;if(!c)return;c.t-=dt;i.mz=1;i.mx*=.25;i.lx*=.45;i.sprint=true;i.now.delete('jump');i.now.delete('fire');i.fire=false;pl.stam=1;pl.stX=0;pl.noSprint=false;pl.mob=(c.bz?17:11)/(8.3*(pl.boost||1));
    const s=Math.hypot(pl.v.x,pl.v.z),F=V(-Math.sin(pl.yaw),0,-Math.cos(pl.yaw)),me={p:pl.p,yaw:Math.atan2(-F.z,F.x),sc:1.25,k:{r:.62,big:1}};if((c.f-=dt)<=0){c.f=c.bz?.05:.12;if(c.bz){Z.H.smashAt(V(pl.p.x+F.x*1.5,pl.p.y+1.05,pl.p.z+F.z*1.5),1.25,2600,F);Z.H.smashAt(V(pl.p.x+F.x*.6,pl.p.y+1.05,pl.p.z+F.z*.6),1.15,2600,F)}Z.H.ram(me);c.n=(c.n||0)+1;if(c.n%2)Z.H.stomp(me);pl.tilt.v+=c.n%4<2?.35:-.35}
    for(const b of Z.bots){const e=b.e;if(b.inf||!e?.alive||c.S.has(e)||e.p.distanceTo(pl.p)>1.75||Math.abs(e.p.y-pl.p.y)>1.6)continue;c.S.add(e);if(c.bz){this.ch=null;pl.mob=1;pl.v.multiplyScalar(.2);pl.tilt.v+=1.2;Z.w.shake=Math.max(Z.w.shake,.35);if(Z.nt?.guest){Z.nt.wbij(b,F);g.onHit(false,false)}else Z.wb.hit(e.T,F,'player');return}const d=e.p.clone().sub(pl.p).setY(.15).normalize();g.onHit(e.hurt(95,{part:'torso',dir:d,point:V(e.p.x,e.p.y+1.2,e.p.z),from:pl.p,melee:1,by:'player'}),false);Z.w.fx?.blood(V(e.p.x,e.p.y+1.2,e.p.z),d);Z.w.audio?.bash?.();Z.H.knock(e.T,F.x*9,3.4,F.z*9)}
    if((c.bz?c.t<.75:c.t<1.4)&&s<2.2)c.st+=dt;else c.st=0;if(c.t<=0||c.st>.35){this.ch=null;pl.mob=1;if(c.st>.35){Z.w.shake=Math.max(Z.w.shake,.5);pl.tilt.v+=1.4}}}
}
