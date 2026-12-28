// Zombie: finał tajnej misji. Po pokonaniu bossa na mapie budzi się wielkie wydarzenie, inne w każdym miejscu, a kto je przetrwa,
// ucieka i kończy grę wygraną. Zaczyna je sam gracz, więc można też zostać i grać dalej. Stan prowadzi gospodarz.
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {M,SKYU,U} from './render.js';
import {clamp,rnd,lerp,smooth,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const RY={s:0,n:Math.PI,e:Math.PI/2,w:-Math.PI/2},$=i=>document.getElementById(i),r1=v=>+v.toFixed(1);
export const FN={
  zmiasto:{k:'pociag',t:'Skład 505',at:[50.9,1.3,8.16,'s'],m:'panel',h:'Podaj prąd na tory',s:'Skład 505 może jeszcze ruszyć. Włącz prąd w panelu na stacji metra',o:'Pilnujcie wagonu na peronie, aż skład się rozgrzeje',go:'Wsiadajcie do wagonu',end:'Skład 505 wywiózł Was tunelem',p:[67.4,0,13.7],r:4.4,T:50},
  zbaza:{k:'baza',t:'Samozniszczenie',at:[75.6,0,26,'n'],m:'maszyna_x',h:'Uruchom samozniszczenie bazy',s:'Baza ma jeszcze jeden przycisk. Czeka w zamkniętej części laboratorium',o:'Baza wyleci w powietrze. Biegnijcie do śmigłowca',T:68},
  zszpital:{k:'karetka',t:'Karetka numer 3',at:[47.4,0,28.4,Math.PI/2+.2],h:'Przekręć kluczyk',s:'Na dziedzińcu stoi karetka z pełnym bakiem. Trzeba ją tylko odpalić',o:'Silnik musi się rozgrzać. Nie dajcie im rozbić karetki',go:'Wsiadajcie do karetki',end:'Karetka przebiła bramę i nie zwolniła ani razu',p:[47.4,0,28.4],r:5,T:70},
  zoboz:{k:'ogien',t:'Do świtu',at:[32,0,47],h:'Rozpal wielkie ognisko',s:'One boją się światła. Rozpalcie wielkie ognisko na polanie',o:'Dorzucajcie drewno, ogień nie może zgasnąć przed świtem',go:'Wyjdźcie z lasu, droga jest wolna',end:'Słońce wypaliło las do ostatniego zombie',p:[32,0,47],r:4,T:100},
  zreaktor:{k:'reaktor',t:'Stopienie rdzenia',at:[78.4,0,51.2,'s'],m:'maszyna_x',h:'Zatrzymaj reaktor',s:'Reaktor dalej pracuje. Wygaście go z zamkniętego laboratorium',o:'Zbijajcie ciśnienie, odkręcając dwa zawory na zmianę',T:75,v:[[60.6,1.3,6.16,'s'],[24,1.3,6.16,'s']]}};
export class Final{
  constructor(Z,D){this.Z=Z;this.D=D;this.ph=0;this.t=0;this.v=0;this.a=0;this.cd=0;this.o=[];this.G=new THREE.Group();Z.w.scene.add(this.G);if(D.k==='karetka')this.car()}
  get on(){return this.ph===2||this.ph===3}
  get host(){return!this.Z.nt?.guest}
  get spot(){const D=this.D;return this.pt||V(...(D.p||D.at.slice(0,3)))}
  mesh(n,q,s=1){const m=new THREE.Mesh(A.big[n]||A.props.props[n]?.geo,M.world);m.layers.set(2);m.position.set(q[0],q[1],q[2]);m.rotation.y=typeof q[3]==='number'?q[3]:RY[q[3]]||0;m.scale.setScalar(s);this.G.add(m);return m}
  // karetka stoi na dziedzińcu od początku gry
  car(){const D=this.D,q=D.at;this.Z.S.col(q[0],0,q[2],2.7,1.2,1.05,q[3]);fetch('assets/zom/karetka.json').then(r=>r.json()).then(d=>{if(this.gone)return;const m=this.cm=new THREE.Mesh(A.kar||=geo(d.karetka),M.world);m.layers.set(2);m.position.set(q[0],0,q[2]);m.rotation.y=q[3];this.G.add(m)}).catch(()=>{})}
  add(o){this.Z.S.add(o);this.o.push(o);return o}
  clean(){for(const o of this.o){o.m?.removeFromParent();const i=this.Z.S.L.indexOf(o);if(i>=0)this.Z.S.L.splice(i,1)}this.o=[]}
  // misja ukończona, boss padł: teraz można zacząć finał
  open(){if(this.ph)return;this.ph=1;const Z=this.Z,D=this.D;Z.w.later(5.5,()=>{if(Z.fin||this.ph!==1)return;Z.g.ui.banner('Można się stąd wydostać',D.s);Z.g.audio.trick?.(2,false)});this.ready()}
  ready(){this.clean();const D=this.D,q=D.at,Z=this.Z,d=typeof q[3]==='string'?RY[q[3]]:0,m=D.m?this.mesh(D.m,q):null;this.add({k:'q',p:V(q[0]+Math.sin(d)*.4,Math.max(q[1],.9),q[2]+Math.cos(d)*.4),r:D.k==='karetka'?3.4:2.4,m,hold:3,n:'Uruchamiasz',hint:()=>this.ph!==1?null:this.cd>Z.t?{t:`Spróbuj ponownie za ${Math.ceil(this.cd-Z.t)} s`}:{t:D.h,h:1},act:()=>{if(this.ph!==1||this.cd>Z.t)return false;this.say('g');return true}})}
  // działanie gracza: u gospodarza od razu, od kolegi przez sieć
  say(k,j=0){if(this.host)this.do_(k,j);else this.Z.nt.fin('a',k,j)}
  do_(k,j){const D=this.D;if(k==='g'&&this.ph===1&&this.cd<=this.Z.t&&!this.Z.exit.on)this.go();else if(this.ph!==2)return;else if(k==='d'&&D.k==='ogien')this.v=Math.min(100,this.v+18);else if(k==='n'&&D.k==='karetka')this.v=Math.min(100,this.v+30);else if(k==='v'&&D.k==='reaktor'&&this.a===j){this.v=Math.max(0,this.v-34);this.a=1-j}this.push()}
  go(){const D=this.D;this.ph=2;this.t=D.T;this.v={pociag:0,baza:0,karetka:100,ogien:62,reaktor:30}[D.k];this.a=0;this.in=0;this.show(1);if(D.k==='baza')this.Z.exit.call(0,24)}
  push(){this.Z.nt?.fin('s',[this.ph,r1(this.t),r1(this.v),this.a,this.cd>this.Z.t?r1(this.cd-this.Z.t):0])}
  net(s){if(!Array.isArray(s))return;const o=this.ph;this.ph=clamp(s[0]|0,0,5);this.t=clamp(+s[1]||0,0,200);this.v=clamp(+s[2]||0,0,100);this.a=s[3]|0;this.cd=s[4]>0?this.Z.t+clamp(+s[4],0,99):0;if(o!==this.ph)this.show(o)}
  // --- przejście do nowego etapu, u każdego gracza ---
  show(o){const Z=this.Z,g=Z.g,D=this.D,ph=this.ph;if(ph===2){this.clean();Z.st_='run';g.ui.banner(D.t,D.o);g.audio.siren?.(this.spot.clone().setY(9));g.audio.alarm?.();if(D.k==='baza')this.t=D.T;if(D.k==='karetka'){Z.S.dim(1);g.pw?.cut(1e5,'','',1);const q=D.at;this.add({k:'q',p:V(q[0],.9,q[2]),r:3.6,hold:2.4,n:'Naprawiasz karetkę',hint:()=>this.v<97?{t:'Napraw karetkę',h:1}:null,act:()=>{this.say('n');return true}})}
      if(D.k==='ogien')this.wood();if(D.k==='reaktor')D.v.forEach((q,j)=>{const m=this.mesh('zasil',q,.8),d=RY[q[3]];this.add({k:'q',p:V(q[0]+Math.sin(d)*.35,q[1]-.3,q[2]+Math.cos(d)*.35),r:2,m,j,hold:1.2,n:'Odkręcasz zawór',hint:()=>this.a===j?{t:'Zbij ciśnienie',h:1}:{t:'Ten zawór stygnie, biegnij do drugiego'},act:()=>{if(this.a!==j)return false;this.say('v',j);return true}})});this.rim()}
    else if(ph===3){this.clean();if(D.k==='ogien'){this.pt=this.edge();this.sun()}this.rim();g.ui.banner('Droga wolna',D.go);g.audio.trick?.(3,false)}
    else if(ph===5)this.clean();else if(ph===1&&o===2){this.rim(1);if(D.k==='ogien')this.sky(0);if(D.k==='karetka'){Z.S.dim(0);const w=g.pw;if(w?.t>100)w.t=.1}g.ui.banner('Nie udało się',{pociag:'Prąd padł',karetka:'Karetka zgasła. Naprawcie ją i spróbujcie jeszcze raz',ogien:'Ognisko zgasło',reaktor:'Ciśnienie rozerwało rury'}[D.k]||'');g.audio.chime?.(0);this.ready()}
    else if(ph===4)this.out()}
  rim(off){this.ring?.removeFromParent();this.ring=null;const D=this.D;if(off||D.k==='baza'||D.k==='reaktor')return;this.ring=this.Z.g.ev.ring(this.spot,D.r,[.6,5,1.4]);this.ring.material.opacity=.6}
  fail(){const Z=this.Z;this.ph=1;this.cd=Z.t+30;Z.queue.length=Math.min(Z.queue.length,8);this.show(2);this.push()}
  // horda nie ma końca, dopóki trwa finał; po świcie nikt już nie wychodzi z ziemi
  feed(){const Z=this.Z;if(this.D.k==='ogien'&&this.ph===3)return;if(Z.queue.length<10)for(let i=0;i<10;i++)Z.queue.push(this.D.k==='baza'?pick(['bie','bie','bie','zw','wyb']):pick(['zw','zw','bie','bie','wsp','pel','pan','wyb']));Z.tac='okr'}
  near(p,r){return D2(p,this.spot)<r&&Math.abs(p.y-this.spot.y)<3.2}
  // wyjście z lasu: osiągalne miejsce jak najdalej od ogniska
  edge(){const n=this.Z.w.nav,f=V(...this.D.p),B=this.Z.w.map.b;const RS=new Set(this.Z.w.reach||[]);let b=f,bs=-1;for(let i=0;i<260;i++){const x=B.x0+4+(i*37%97)/97*(B.x1-B.x0-8),z=B.z0+4+(i*59%89)/89*(B.z1-B.z0-8),c=n.cell(V(x,0,z));if(c<0||!RS.has(c))continue;const p=n.pos(c);if(p.y>.6||this.Z.w.map.inside(p.x,p.z))continue;const s=Math.min(44,D2(p,f))-i*.004;if(s>bs){bs=s;b=p.clone()}}return b}
  // --- drewno do ogniska: pięć stosów wokół polany, za każdym razem po jednym kawałku ---
  wood(){const n=this.Z.w.nav,f=V(...this.D.p),L=[];this.log=0;for(let i=0;i<400&&L.length<5;i++){const a=i*2.399,r=9+(i%7)*1.7,c=n.cell(V(f.x+Math.cos(a)*r,0,f.z+Math.sin(a)*r));if(c<0)continue;const p=n.pos(c).clone();if(p.y>.5||this.Z.w.map.inside(p.x,p.z)||L.some(q=>D2(p,q)<7)||D2(p,f)<7)continue;L.push(p)}
    for(const p of L){const m=this.mesh('klody',[p.x,p.y,p.z,rnd(6)],.62),o=this.add({k:'q',p:p.clone().setY(p.y+.9),r:1.9,m,hint:()=>this.log?null:{t:'Weź drewno'},act:()=>{if(this.log)return false;this.log=1;this.Z.g.audio.mech?.('in');this.Z.g.ui.toast('Niesiesz drewno, wrzuć je do ogniska');o.off=1;m.visible=false;this.Z.w.later(9,()=>{o.off=0;m.visible=true});return true}})}
    this.add({k:'q',p:f.clone().setY(.9),r:3,hint:()=>this.log?{t:'Dorzuć do ognia'}:null,act:()=>{if(!this.log)return false;this.log=0;this.say('d');this.Z.w.fx?.sparks(f.clone().setY(1),UP,26,8);return true}})}
  // świt: słońce pali wszystko, co jeszcze stoi
  sun(){const Z=this.Z,H=Z.H,w=Z.w;Z.queue.length=0;Z.g.rend.flash=Math.max(Z.g.rend.flash,.3);if(this.host)for(const[i,z]of[...H.L].entries())if(z.alive)w.later(.3+i*.12,()=>{if(z.alive)z.hurt(1e7,{by:null,part:'torso',dir:V(.01,.2,.01),point:z.eye(V()),trap:1,dot:1})});this.dw=1}
  sky(k){const S=this.Z.sky0,L=(n,r,g,b,q=k)=>{const v=SKYU[n].value,o=S[n];v.x=lerp(o.x,r,q);v.y=lerp(o.y,g,q);v.z=lerp(o.z,b,q)};L('kH',1.35,.62,.30);L('kZ',.16,.26,.50);L('kC',.95,.55,.38);const s=U.uSunC.value,o=this.Z.sun0;s.x=lerp(o.x,3.3,k);s.y=lerp(o.y,2.0,k);s.z=lerp(o.z,1.15,k);U.uDayC.value.set(lerp(1,1.9,k),lerp(1,1.5,k),lerp(1,1.15,k))}
  // --- co klatkę ---
  update(dt){const Z=this.Z,D=this.D,w=Z.w,g=Z.g,pl=g.pl;if(this.ring)this.ring.material.opacity=.42+.28*Math.sin(Z.t*4);if(D.k==='karetka')this.lights(dt);if(this.ph===1&&this.o[0]&&Math.random()<dt*6){const p=this.o[0].p;w.fx?.add(V(p.x+rnd(-.4,.4),p.y+rnd(-.2,.6),p.z+rnd(-.4,.4)),V(0,rnd(.3,.9),0),{ty:2,life:.9,s0:.04,s1:.01,c:[1,5,1.8],drag:.3,sp:0})}
    if(!this.on||Z.fin)return;this.fx(dt);const M_=Z.men();this.t=Math.max(0,this.t-dt*(D.k==='pociag'&&this.ph===2?0:1));if(!this.host){if(D.k==='ogien'&&this.ph===2)this.sky(.25*smooth(clamp(1-this.t/D.T)));return}
    if((this.pT=(this.pT||0)-dt)<=0){this.pT=.4;this.push()}const n=M_.filter(m=>this.near(m.p,D.r||4)).length;
    if(this.ph===3){if(n&&n===M_.length)this.in+=dt;else this.in=Math.max(0,this.in-dt*.5);this.a=n;if(this.in>2.4||this.t<=0&&n){this.ph=4;this.push();this.show(3)}else if(this.t<=0)this.t=20;return}
    if(D.k==='pociag'){const c=M_.filter(m=>this.near(m.p,8.5)).length;this.a=c;this.v=clamp(this.v+(c?100/D.T*(1+.15*(c-1)):-1.6)*dt,0,100);if(this.v>=100)this.board(40)}
    else if(D.k==='karetka'){let c=0;for(const z of Z.H.L)if(z.alive&&D2(z.p,this.spot)<3.6)c++;const s=M_.some(m=>D2(m.p,this.spot)<15);this.a=c;this.v=clamp(this.v-(Math.min(c,11)*.8/(1+.25*(Z.sq-1))+(s?0:4))*dt,0,100);if(this.v<=0)this.fail();else if(this.t<=0)this.board(35)}
    else if(D.k==='ogien'){this.v=clamp(this.v-(1.55+.3*(Z.sq-1))*dt,0,100);this.sky(.25*smooth(clamp(1-this.t/D.T)));if(this.v<=0)this.fail();else if(this.t<=0)this.board(75)}
    else if(D.k==='reaktor'){this.v=clamp(this.v+(3.3+.016*(D.T-this.t))*dt,0,100);if(this.v>=100){for(const m of M_)if(m===pl)pl.hurt(45,null,'boom');Z.nt?.fin('b');this.burst();this.fail()}else if(this.t<=0){this.ph=5;this.push();this.show(2);g.ui.banner('Rdzeń wygaszony','Śmigłowiec już leci. Biegnijcie do zielonego kręgu');Z.exit.call(0,22)}}
    else if(D.k==='baza'&&this.t<=0&&Z.exit.st==='go'&&!Z.fin){this.blow();Z.finish(false)}}
  board(t){this.ph=3;this.t=t;this.in=0;this.push();this.show(2)}
  burst(){const Z=this.Z,p=Z.g.pl.p;Z.w.shake=1;Z.g.rend.flash=Math.max(Z.g.rend.flash,.5);Z.w.audio?.explosion?.(p.clone().add(V(4,1,2)),'x')}
  blow(){const Z=this.Z,w=Z.w,pl=Z.g.pl;Z.g.rend.flash=1;w.shake=1.6;w.audio?.explosion?.(pl.p.clone().add(V(12,2,4)),'x');for(let i=0;i<40;i++){const a=rnd(6.283),r=rnd(4,26);w.fx?.fire(V(pl.p.x+Math.cos(a)*r,rnd(.2,3),pl.p.z+Math.sin(a)*r))}}
  // wygrana bez śmigłowca: pociąg, karetka albo droga przez las
  out(){const Z=this.Z,g=Z.g,D=this.D;this.rim(1);for(const b of Z.all)if(b.alive&&!b.dn){b.pts+=3000;b.tot+=3000}g.ui.banner('Udało się!',D.end);g.earn(150,'win');g.pl.safe=1e9;this.ride();if(this.host)Z.finish(true)}
  // krótki przejazd zasłania świat: światła tunelu, niebieskie koguty albo poranne słońce
  ride(){const e=this.rd=document.createElement('div');e.id='zrd';e.className=this.D.k;e.innerHTML='<i></i><i></i><i></i>';($('hud')||document.body).before(e);const a=this.Z.g.audio;if(!a.on)return;if(this.D.k==='pociag')a.cue('zf_poc',1,5,(r,o)=>{for(let i=0;i<9;i++)for(const d of[0,.11])r.n(o,{type:'lowpass',f:420,d:.09,g:.8,at:.3+i*.5-i*i*.012+d});r.n(o,{type:'bandpass',f:160,q:.6,d:4.8,g:.7,a:.6});r.t(o,{type:'sawtooth',f:311,d:.9,g:.10,a:.06});r.t(o,{type:'sawtooth',f:370,d:.9,g:.10,a:.06})},a.src(null),{});else if(this.D.k==='karetka')a.cue('zf_kar',1,5,(r,o)=>{for(let i=0;i<7;i++)r.t(o,{type:'triangle',f:i%2?440:587,d:.62,g:.3,at:i*.66,a:.03});r.n(o,{type:'lowpass',f:240,d:4.8,g:.7,a:.4})},a.src(null),{})}
  lights(dt){const c=this.cm;if(!c||!this.on)return;const w=this.Z.w,q=this.D.at,f=Math.sin(this.Z.t*9)>0;if(f!==this.lf){this.lf=f;const s=f?.55:-.55,a=q[3];w.fx?.light?.(V(q[0]+Math.cos(a)*.9+Math.sin(a)*s,2.9,q[2]-Math.sin(a)*.9+Math.cos(a)*s),46,.30,17,f?0x3060ff:0xff2a20)}if(this.v<55&&Math.random()<dt*14)w.fx?.add(V(q[0]+Math.cos(q[3])*2.2,1.3,q[2]-Math.sin(q[3])*2.2),V(rnd(-.3,.3),rnd(.9,1.8),rnd(-.3,.3)),{life:rnd(1.4,2.6),s0:.2,s1:1.3,c:this.v<25?[.05,.05,.05]:[.5,.5,.52],a:.5,drag:.4})}
  fx(dt){const w=this.Z.w,D=this.D,p=this.spot,g=this.Z.g;if(D.k==='pociag'){if(Math.random()<dt*(3+this.v*.16))w.fx?.sparks(V(p.x+rnd(-6,6),rnd(.1,.4),12.2),V(0,1,.4),7,5);if(this.v>40)w.shake=Math.max(w.shake,.02+this.v*.0009);if((this.fT=(this.fT||0)-dt)<=0){this.fT=rnd(1.2,3);w.fx?.light?.(V(p.x+rnd(-5,5),2.4,12.6),50,.2,14,0x9fd0ff);g.audio.zap?.(V(p.x+rnd(-5,5),.4,12))}}
    else if(D.k==='baza'){w.shake=Math.max(w.shake,.04+.10*clamp(1-this.t/D.T));if((this.fT=(this.fT||0)-dt)<=0){this.fT=rnd(1.4,3.2)*(this.t<25?.5:1);const q=g.ev.open(g.pl.p,20);if(q&&this.host)this.Z.meteor(q);g.audio.siren?.(g.pl.p.clone().add(V(rnd(-20,20),8,rnd(-20,20))))}}
    else if(D.k==='ogien'&&this.ph===2){const k=.3+this.v/100,f=D.p;if(D2(g.pl.p,p)<46)for(let i=0;i<3;i++)if(Math.random()<dt*34*k)w.fx?.add(V(f[0]+rnd(-.5,.5)*k,rnd(.2,.5),f[2]+rnd(-.5,.5)*k),V(rnd(-.3,.3),rnd(1.6,3.6)*k,rnd(-.3,.3)),{ty:1,life:rnd(.5,1.1),s0:rnd(.5,1)*k,s1:.12,c:[6.8,2.6,.5],a:.9,cool:1,drag:.3});if((this.fT=(this.fT||0)-dt)<=0){this.fT=.16;w.fx?.light?.(V(f[0]+rnd(-.2,.2),1.8,f[2]+rnd(-.2,.2)),70*k*rnd(.8,1.1),.30,20,0xff8a3c)}}
    else if(D.k==='ogien'){this.dk=Math.min(1,(this.dk||.25)+dt*.22);this.sky(this.dk)}
    else if(D.k==='reaktor'){w.shake=Math.max(w.shake,.02+this.v*.0016);if(this.v>65&&(this.fT=(this.fT||0)-dt)<=0){this.fT=1.5;g.audio.siren?.(g.pl.p.clone().add(V(0,9,0)))}const q=D.v[this.a];if(q&&Math.random()<dt*26)w.fx?.add(V(q[0],q[1]+rnd(-.2,.4),q[2]+.3),V(rnd(-.5,.5),rnd(.4,1.6),rnd(.8,2.4)),{life:rnd(.5,1),s0:.12,s1:rnd(.6,1.1),c:[.85,.9,.88],a:.4,drag:1.2})}}
  // --- napisy, znaczniki i mapa ---
  text(){const D=this.D;if(this.ph===1)return this.cd>this.Z.t?[D.t,`Spróbuj ponownie za ${Math.ceil(this.cd-this.Z.t)} s`]:[D.t,D.h];if(this.ph===3)return[D.t,D.go,`${this.a||0} z ${this.Z.men().length}`,Math.ceil(this.t)];if(this.ph===2){const s=Math.ceil(this.t),v=Math.round(this.v);return[D.t,D.o,{pociag:v+'%',baza:s+' s',karetka:`${s} s, karetka ${v}%`,ogien:`${s} s, ogień ${v}%`,reaktor:`${s} s, ciśnienie ${v}%`}[D.k]]}return null}
  marks(){const D=this.D;if(this.ph===1)return this.o[0]&&!(this.cd>this.Z.t)&&this.o[0].p.distanceTo(this.Z.g.pl.eye)<16?[this.o[0].p]:[];if(this.ph===3)return[this.spot];if(this.ph!==2)return[];if(D.k==='reaktor')return[V(...D.v[this.a].slice(0,3))];if(D.k==='ogien')return this.log?[this.spot]:this.o.filter(o=>o.m&&!o.off).map(o=>o.p);if(D.k==='baza')return[];return[this.spot]}
  map(dot){for(const p of this.marks())dot(p,'#5dffa8',0,this.on?6.4:5.4)}
  end(){this.gone=1;this.clean();this.G.removeFromParent();this.ring?.removeFromParent();this.rd?.remove();if(this.dk||this.D.k==='ogien')this.sky(0)}
}
