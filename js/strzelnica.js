// Strzelnica przy warsztacie: tarcza papierowa z pomiarem skupienia, wyskakujące sylwetki i cele ruchome. Broń dokładnie taka, jak w imadle.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {LINE} from './mapws.js';
import {WEAPONS,L as LAY} from './config.js';
import {Batch} from './world.js';
import {clamp,damp,rnd,esc} from './util.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),P2=Math.PI/2;
const TW=.66,TH=.90,TY=1.56,TZ=3.6,CW=440,CH=600,R1=.030,DS=[10,25,50];   // tarcza w metrach, kanwa w pikselach, szerokość pierścienia
const POP=[[10,1.6],[22,1.6],[36,1.6],[14,5.6],[28,5.6],[44,5.6],[18,3.6],[32,3.6]],TR=[[16,1.7],[30,2.6]];
const MODES=[['Skupienie','Seria do papierowej tarczy. Zobaczysz rozrzut i odrzut.'],['Sylwetki','Dwanaście celów, każdy stoi niecałe trzy sekundy.'],['Ruchome','Cele jeżdżą w poprzek hali na 16 i 30 metrach.']];
const n1=(x,d=1)=>x.toFixed(d).replace('.',',');
// szerokość sylwetki na danej wysokości; głowa liczy się osobno
const inSil=(u,y)=>y<0||y>1.03?0:y>.80?Math.hypot(u,(y-.92)*.95)<.112?2:0:Math.abs(u)<(y<.54?.215:y<.72?.235:.19)?1:0;
export class Range{
  constructor(ws){this.ws=ws;this.g=ws.g;this.on=false;this.mode=0;this.di=0;this.prev={};
    addEventListener('keydown',e=>{if(!this.on||this.g.state!=='play'||e.repeat||e.target.closest?.('input'))return;const i=['Digit1','Digit2','Digit3'].indexOf(e.code),c=i>=0?'m:'+i:{KeyT:'d:1',KeyN:'n:1',KeyB:'b:1'}[e.code];if(!c)return;e.preventDefault();e.stopImmediatePropagation();this.act(c)},true)}
  // --- cele: powstają raz na mapę ---
  make(){const w=this.g.w;if(this.root?.parent===w.scene)return;const R=this.root=new THREE.Group(),mk=(n,p,l=2)=>{const m=new THREE.Mesh(A.big[n],M.world);m.layers.set(l);p.add(m);return m};w.scene.add(R);
    const c=this.cv||=Object.assign(document.createElement('canvas'),{width:CW,height:CH});this.x=c.getContext('2d');this.tex?.dispose();const t=this.tex=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
    const C=this.car=new THREE.Group();const k=mk('wozek',C);k.position.y=3.46;k.rotation.y=-P2;const b=new Batch();for(const z of[-.22,.22])b.box(-.006,TY+TH/2-.03,z-.006,.006,3.05,z+.006,LAY.steel,[.5,.52,.55]);b.box(-.010,TY+TH/2-.045,-TW/2,.010,TY+TH/2-.015,TW/2,LAY.steel,[.4,.42,.45]);const r=b.mesh(M.world);r.matrixAutoUpdate=true;r.renderOrder=0;r.layers.set(2);C.add(r);
    this.pm=new THREE.MeshStandardMaterial({map:t,roughness:.95});const p=new THREE.Mesh(new THREE.PlaneGeometry(TW,TH),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,color:new THREE.Color(.95,.95,.95)}));p.rotation.y=-P2;p.position.set(-.012,TY,0);p.layers.set(0);C.add(p);this.paper=p;C.position.set(LINE+DS[this.di],0,TZ);R.add(C);
    const sil=(x,z,base,h)=>{const G=new THREE.Group();G.position.set(x,0,z);mk(base,G).rotation.y=-P2;const T=new THREE.Group();T.position.y=h;T.rotation.y=-P2;const m=mk('sylw',T);G.add(T);R.add(G);return{G,m,x,z,h,a:1,up:0,t:0}};
    this.pop=POP.map(([d,z])=>sil(LINE+d,z,'podn',.185));this.trk=TR.map(([d,v],i)=>({...sil(LINE+d,3.6,'jezd',.155),v,dir:i?1:-1}));{const q=new Batch();for(const[d]of TR)for(const s of[-.085,.085])q.box(LINE+d+s-.012,0,.7,LINE+d+s+.012,.022,6.5,LAY.steel,[.45,.47,.5]);const m=q.mesh(M.world);m.layers.set(1);R.add(m);this.rail=m}}
  hide(){if(this.root)this.setMode(0,1)}
  // --- wejście ---
  start(k){const g=this.g,ws=this.ws,w=g.w;this.k=k;this.make();ws.root.visible=false;this.on=true;const c=structuredClone(ws.cls),s=ws.isS(k);c[s?'s':'p']=k;c.perks=c.perks.slice();
    g.pm='sandbox';g.paid=true;g.run={};g.stat={shots:0,hits:0,heads:0,kills:0,t:0};g.over=0;g.phase=0;g.slow=1;g.arena=null;g.ev.off=1;g.in.reset();g.tricks.reset();g.pend=0;g.wp.load(c,2);g.wp.only=false;g.wp.belt=g.wp.belt0=[k];g.ui.slots([k],g.wp.cfg);g.wp.keep=null;g.wp.unshow();g.wp.reset({inf:true});g.wp.equip(k,true);g.pl.pk=g.wp.pk;g.pl.spawn({x:12.75,y:0,z:3.6,yaw:-P2});g.pl.god=true;for(const n of['frag','flash','smk'])if(n in g.wp)g.wp[n]=0;
    g.wp.root.visible=true;g.rend.hurt=g.rend.flash=0;g.rend.fr=0;g.rend.focus=0;g.ui.obj([]);if(g.rend.cam.fov!==g.set.fov){g.rend.cam.fov=g.set.fov;g.rend.cam.updateProjectionMatrix()}g.state='play';g.ui.show(null);g.in.active=true;if(!g.in.touch)g.in.lock();g.last=performance.now();document.body.classList.add('range');this.build();this.setMode(this.mode);$('rng').hidden=false}
  stop(){if(!this.on)return;this.on=false;const g=this.g;this.keep();document.body.classList.remove('range');$('rng').hidden=true;g.pl.god=false;g.in.active=false;g.in.reset();g.wp.st='idle';g.wp.scoped=false;document.body.classList.remove('scoped');g.wp.root.visible=false}
  // wynik poprzedniej serii zostaje do porównania po zmianie części
  keep(){const r=this.res();if(this.mode===0&&r.n>=3)this.prev[this.k]={s:r.size,n:r.n,d:DS[this.di]}}
  act(c){const[a,v]=c.split(':'),g=this.g;g.audio.uiTick();if(a==='m'){this.setMode(+v);g.ui.toast(MODES[+v][1])}else if(a==='d'){if(this.mode){this.setMode(0);return}this.keep();this.di=(this.di+1)%3;this.clear()}else if(a==='n'){this.keep();this.setMode(this.mode)}else if(a==='b')this.ws.fromRange()}
  setMode(m,q){this.mode=m;this.dr=m===1?{i:0,w:1.6,cur:null,hit:0,head:0,rt:0,last:-1}:null;this.sc={shots:0,hit:0,head:0,st:0,best:0};this.clear();if(!this.root)return;this.car.visible=m===0;for(const p of this.pop){p.up=0;p.G.visible=m===1;if(q)p.a=1}for(const t of this.trk){t.up=m===2?1:0;t.G.visible=m===2}this.rail.visible=m===2;this.g.rend.shDirty=true;if(!q&&this.on)this.hud()}
  clear(){this.H=[];this.sT=0;this.draw_();if(this.on)this.hud()}
  // --- strzał: linia pocisku kontra płaszczyzny tarcz; same tarcze nie mają kolizji, więc kula leci dalej w kulochwyt ---
  shot(o,dir,end){if(!this.on||dir.x<.05)return;const L=end.distanceTo(o)+.3,at=x=>{const t=(x-o.x)/dir.x;return t>0&&t<L?{y:o.y+dir.y*t,z:o.z+dir.z*t,t}:null},g=this.g;this.sc.shots++;
    if(this.mode===0){const p=at(this.car.position.x-.012);if(!p)return;const u=p.z-TZ,v=p.y-TY;const now=g.w.time;if(this.H.length&&now-this.lT>6&&this.H.length>=30)this.clear();this.lT=now;if(Math.abs(u)<TW/2&&Math.abs(v)<TH/2){this.H.push([u,v,now]);this.hole(u,v,this.H.length);if(g.audio.on&&this.H.length%2)g.audio.n(g.audio.ui,{type:'bandpass',f:1300,q:2,d:.03,g:.08,at:Math.min(.12,p.t/340)})}this.hd=1;return}
    const L_=this.mode===1?this.pop:this.trk;let b=null;for(const q of L_){if(q.a>.35||!q.G.visible)continue;const p=at(q.G.position.x);if(!p)continue;const k=inSil(p.z-q.G.position.z,p.y-q.h);if(k&&(!b||p.t<b.p.t))b={q,p,k}}
    if(!b)return;const{q,p,k}=b,pt=V(q.G.position.x-.02,p.y,p.z);q.up=0;q.t=1.5;g.w.fx.sparks(pt,V(-1,.2,0),8,6);const a=g.audio;if(a.on){const d=a.src(pt)||a.ui,f=k===2?1480:980;for(const[m,e,l]of[[1,.16,.55],[2.76,.07,.35],[5.4,.03,.18]])a.t(d,{type:'sine',f:f*m,d:l,g:e});a.n(d,{type:'bandpass',f:2600,q:2,d:.04,g:.3})}g.onHit(true,k===2);const s=this.sc;s.hit++;s.st++;s.best=Math.max(s.best,s.st);if(k===2)s.head++;if(this.dr?.cur===q){const D=this.dr;D.hit++;D.rt+=g.w.time-D.t0;D.cur=null;D.w=rnd(.35,.9)}this.hd=1}
  // papierowa tarcza: pierścienie, a na nich przestrzeliny
  draw_(){const x=this.x;if(!x)return;const s=CW/TW,cx=CW/2,cy=CH/2;x.fillStyle='#e9e2d0';x.fillRect(0,0,CW,CH);x.fillStyle='rgba(120,100,70,.10)';for(let i=0;i<60;i++)x.fillRect((i*97)%CW,(i*173)%CH,3+(i%7)*6,1);x.strokeStyle='#8d8674';x.lineWidth=2;x.strokeRect(9,9,CW-18,CH-18);
    for(let i=10;i>=1;i--){const r=R1*i*s;x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle=i<=4?'#1d2226':'#efe9da';x.fill();x.strokeStyle=i<=4?'#d9d3c4':'#3a3f42';x.lineWidth=1.6;x.stroke()}x.beginPath();x.arc(cx,cy,R1*s*.42,0,7);x.fillStyle='#e0402c';x.fill();x.font='700 15px "Sofia Semi",sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=2;i<=10;i++){x.fillStyle=i<=4?'#e9e2d0':'#3a3f42';const r=(i-.5)*R1*s;for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r]])x.fillText(String(11-i),cx+a,cy+b)}
    x.fillStyle='#3a3f42';x.font='800 24px "Big Shoulders",sans-serif';x.textAlign='left';x.fillText(DS[this.di]+' m',22,CH-26);if(this.tex)this.tex.needsUpdate=true}
  hole(u,v,i){const x=this.x,s=CW/TW,a=CW/2+u*s,b=CH/2-v*s,r=5.2;x.beginPath();for(let k=0;k<9;k++){const q=k/9*6.283,l=r*(1.25+.5*Math.random());x.lineTo(a+Math.cos(q)*l,b+Math.sin(q)*l)}x.closePath();x.fillStyle='rgba(250,246,236,.95)';x.fill();x.beginPath();x.arc(a,b,r*.86,0,7);x.fillStyle='#0a0c0d';x.fill();this.tex.needsUpdate=true}
  // skupienie: największa odległość między przestrzelinami; punkty według pierścieni
  res(){const H=this.H||[],n=H.length;let size=0,cx=0,cy=0,pts=0;for(const[u,v]of H){cx+=u/n;cy+=v/n;pts+=Math.max(0,11-Math.ceil(Math.max(.001,Math.hypot(u,v))/R1))}for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)size=Math.max(size,Math.hypot(H[i][0]-H[j][0],H[i][1]-H[j][1]));let mr=0;for(const[u,v]of H)mr+=Math.hypot(u-cx,v-cy)/n;return{n,size,pts,mr,cx,cy}}
  update(dt){if(!this.root)return;const g=this.g,w=g.w,k=1-Math.exp(-9*dt);let mv=0;
    {const X=LINE+DS[this.di],c=this.car.position,d=X-c.x;if(Math.abs(d)>.01){const v=clamp(d*3,-16,16)*dt;c.x+=Math.abs(v)>Math.abs(d)?d:v;mv=1;if(g.audio.on&&(this.mt=(this.mt||0)-dt)<=0){this.mt=.09;g.audio.n(g.audio.ui,{type:'bandpass',f:420+Math.abs(v/dt)*26,q:3,d:.10,g:.035})}}this.paper.rotation.x=Math.sin(w.time*1.7)*.012+clamp(d*.02,-.3,.3)}
    const D=this.dr;if(D&&this.on){if(D.cur){if(w.time-D.t0>2.7){D.cur.up=0;D.cur=null;this.sc.st=0;D.w=rnd(.4,.9);this.hd=1}}else if(D.i<12&&(D.w-=dt)<=0){let j;do j=Math.random()*POP.length|0;while(j===D.last);D.last=j;D.i++;D.cur=this.pop[j];D.cur.up=1;D.t0=w.time;this.hd=1;if(g.audio.on)g.audio.n(g.audio.ui,{type:'bandpass',f:900,q:2,d:.08,g:.12})}else if(D.i>=12&&!D.end){D.end=1;this.hd=1;g.ui.banner(`${D.hit} z 12`,D.hit?`Średnia reakcja ${n1(D.rt/D.hit,2)} s`:'Spróbuj jeszcze raz')}}
    for(const t of this.trk)if(t.G.visible){t.G.position.z+=t.v*t.dir*dt;if(t.G.position.z>6.15||t.G.position.z<1.05){t.dir*=-1;t.G.position.z=clamp(t.G.position.z,1.05,6.15);if(!t.up&&t.t<=0)t.up=1}t.t-=dt;if(!t.up&&t.t<-1.2)t.up=1;mv=1}
    for(const p of[...this.pop,...this.trk]){const a=p.up?0:1;if(Math.abs(p.a-a)>.002){p.a+=(a-p.a)*(p.up?1-Math.exp(-11*dt):k);p.m.rotation.x=-p.a*1.52;mv=1}}if(mv)g.rend.shDirty=true;
    if(!this.on)return;const wp=g.wp;
    // prawdziwe czasy z ręki gracza: celowanie i przeładowanie z tą konfiguracją
    if(wp.ads>.02&&wp.ads<.97){if(!this.a0)this.a0=w.time}else{if(this.a0&&wp.ads>=.97){this.mA=w.time-this.a0;this.hd=1}this.a0=0}if(wp.st==='reload'){if(!this.r0)this.r0=w.time}else if(this.r0){if(wp.st==='idle'){this.mR=w.time-this.r0;this.hd=1}this.r0=0}
    if(this.hd&&(this.ht=(this.ht||0)-dt)<=0){this.ht=.12;this.hd=0;this.hud()}else this.ht-=dt}
  // --- ekran ---
  build(){const g=this.g,T=g.in.touch,K=k=>T?'':`<kbd>${k}</kbd>`;this.mA=this.mR=0;$('rng').innerHTML=`<div id="rngm" role="group" aria-label="Ćwiczenie">${MODES.map((m,i)=>`<button data-r="m:${i}">${K(i+1)}${m[0]}</button>`).join('')}<button data-r="d:1">${K('T')}<span id="rngd"></span></button><button data-r="n:1">${K('N')}Od nowa</button><button data-r="b:1" class="bk">${K('B')}Do warsztatu</button></div><div id="rngr"><canvas id="rngc" width="${CW/2}" height="${CH/2}"></canvas><dl id="rngs"></dl></div>`;$('rng').onclick=e=>{const b=e.target.closest('[data-r]');if(b)this.act(b.dataset.r)}}
  hud(){const g=this.g,m=this.mode,r=this.res(),E=$('rngs');if(!E)return;for(const[i,b]of[...document.querySelectorAll('#rngm [data-r^=m]')].entries())b.setAttribute('aria-pressed',i===m);$('rngd').textContent=`Tarcza ${DS[this.di]} m`;const d=[],s=this.sc||{},D=this.dr,pv=this.prev[this.k];
    if(m===0){d.push(['Strzały',r.n],['Skupienie',r.n>1?n1(r.size*100)+' cm':'–'],['Średni rozrzut',r.n>1?n1(r.mr*100)+' cm':'–'],['Punkty',r.n?`${r.pts} z ${r.n*10}`:'–']);if(pv&&pv.d===DS[this.di])d.push(['Poprzednia seria',n1(pv.s*100)+' cm'])}
    else if(m===1)d.push(['Cel',`${Math.min(12,D.i)} z 12`],['Trafione',D.hit],['Reakcja',D.hit?n1(D.rt/D.hit,2)+' s':'–'],['W głowę',s.head]);else d.push(['Trafione',s.hit],['Celność',s.shots?Math.min(100,Math.round(s.hit/s.shots*100))+'%':'–'],['Najdłuższa seria',s.best],['W głowę',s.head]);
    const c=g.wp.cfg[this.k];d.push(['Celowanie',this.mA?n1(this.mA,2)+' s':n1(c.ads,2)+' s'],['Przeładowanie',this.mR?n1(this.mR,2)+' s':n1(c.reload,2)+' s']);E.innerHTML=d.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');const cv=$('rngc');cv.hidden=m!==0;if(m===0){const x=cv.getContext('2d'),k=cv.width/CW;x.drawImage(this.cv,0,0,cv.width,cv.height);if(this.H.length>1){x.strokeStyle='rgba(255,140,30,.85)';x.lineWidth=1.4;x.beginPath();for(const[u,v]of this.H)x.lineTo((CW/2+u*CW/TW)*k,(CH/2-v*CW/TW)*k);x.stroke()}}}
}
