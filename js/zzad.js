// Fale zombie: zlecenia w trakcie fali, misja poboczna każdej mapy i znajdźki (kasety, figurki, skrytki).
// Zlecenia i misję prowadzi gospodarz, a goście rysują to samo ze stanu, który przysyła. Kasety każdy zbiera dla siebie.
import * as THREE from 'three';
import {A} from './assets.js';
import {M,U} from './render.js';
import {CG,loadCharms} from './charms.js';
import {PERK,GLOW} from './zstuff.js';
import {TAPES,SIDE} from './zkasety.js';
import {rng,clamp,rnd,pick,esc} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),UP=V(0,1,0),r1=v=>Math.round(v*10)/10,num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):0,at=(p,o)=>o.set(num(p?.[0],-600,600),num(p?.[1],-60,300),num(p?.[2],-600,600)),_p=V(),$=i=>document.getElementById(i);
const RING=new THREE.RingGeometry(.94,1,64).rotateX(-Math.PI/2),STAR='M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',FLAG='M5 2h2v20H5zM8 3h12l-4 5 4 5H8z',AIM='M11 1h2v5h-2zM11 18h2v5h-2zM1 11h5v2H1zM18 11h5v2h-5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z';
const FIG={zmiasto:'c_kac',zbaza:'c_jez',zszpital:'c_mie',zoboz:'c_pie',zreaktor:'c_bec'},FS={c_kac:1,c_jez:1,c_mie:1,c_pie:1,c_bec:1};
// zlecenia: k = rodzaj, n(ile zombie w fali, ilu graczy), T = czas w sekundach
const ORD={
  head:{k:'kill',f:'head',t:'Zabijaj strzałem w głowę',T:110,n:(z,s)=>clamp(Math.round(z*.30),4,18+4*s)},
  noz:{k:'kill',f:'melee',t:'Zabijaj z bliska',T:110,n:(z,s)=>clamp(Math.round(z*.18),3,8+2*s)},
  huk:{k:'kill',f:'boom',t:'Zabijaj wybuchami',T:120,w:4,n:(z,s)=>clamp(Math.round(z*.14),3,8+2*s)},
  seria:{k:'fast',t:'Zrób serię zabójstw w dziesięć sekund',T:110,w:3,n:(z,s)=>clamp(Math.round(z*.22),5,9+3*s)},
  strefa:{k:'zone',t:'Utrzymaj zaznaczony krąg',T:120,n:()=>25},
  paczka:{k:'carry',m:'w_mag',t:'Odbierz skrzynkę i zanieś ją do celu',T:110,n:()=>1},
  gniazda:{k:'nest',t:'Zniszcz gniazda, zanim się otworzą',T:110,w:3,n:(z,s)=>4+(s>2?1:0)},
  cel:{k:'target',t:'Zabij naznaczonego',T:120,w:4,n:()=>1}};
export class Extra{
  constructor(Z){this.Z=Z;this.g=Z.g;this.w=Z.w;this.id=Z.w.map.id;this.G=new THREE.Group();Z.w.scene.add(this.G);this.J=[null,null];this.nid=0;this.ok=0;this.cnt=0;this.step_=-1;this.done=0;this.wt=0;this.last='';this.T=0;const s=this.g.set;if(!s.zx||typeof s.zx!=='object')s.zx={};const q=this.sv=s.zx;q.k??={};q.m??={};q.o=+q.o||0;
    const R=rng((Z.seed^0x5a17)>>>0),A_=this.walk(1);this.C=[];
    // figurki i skrytki są wspólne, kasety tylko dla tego, kto ich jeszcze nie ma
    this.fg=this.spots(A_,5,R,{gap:11,wall:1}).map((p,j)=>({p,j}));this.sk=this.spots(A_,4,R,{gap:12,wall:1}).map((p,j)=>({p,j}));this.brf=this.spots(this.walk(0),1,R,{gap:0,wall:1,from:3,to:30})[0]||null;
    const T=TAPES[this.id]||[],mine=Array.isArray(q.k[this.id])?q.k[this.id]:[],miss=T.map((_,i)=>i).filter(i=>!mine.includes(i)).slice(0,3),K=this.spots(A_,miss.length,rng((Z.seed^0x91c3^Math.random()*1e6)>>>0),{gap:14,wall:1});this.kt=K.map((p,j)=>({p,i:miss[j]}));
    for(const o of this.sk)this.skr(o);for(const o of this.kt)this.tape(o);loadCharms().then(()=>{if(!this.over)for(const o of this.fg)this.fig(o)});if(this.brf&&SIDE[this.id])this.brief(this.brf);
    const e=this.e=document.createElement('div');e.id='zjb';Z.ui.l.append(e);const t=this.te=document.createElement('div');t.id='zkt';t.hidden=true;$('hud').append(t)}
  end(){this.over=1;for(const j of[0,1])this.wipe(j);this.G.removeFromParent();this.e.remove();this.te.remove()}
  get guest(){return!!this.Z.nt?.guest}
  send(...e){this.Z.nt?.send('ZX',...e)}
  // ================================================================ miejsca
  // komórki, do których dojdzie gracz; all = tak, jakby wszystkie płatne przejścia były otwarte
  walk(all){const Z=this.Z,n=this.w.nav,N=n.N,NX=n.NX,NZ=n.NZ,h=n.h,P=new Set();if(all)for(const o of Z.S.doors)if(!o.open&&!o.d.hid)for(const q of o.c.q)P.add(q);const s=this.w.map.spawn,S=new Uint8Array(N*2),L=[],go=q=>n.ok(q)||P.has(q);let c=n.cell(V(s.x,s.y,s.z));if(c<0)c=n.near(0,1,1)[0]??-1;if(c<0)return[];S[c]=1;L.push(c);
    for(let i=0;i<L.length;i++){const q=L[i],b=q%N,x=b%NX,z=b/NX|0;for(let d=0;d<4;d++){const X=x+(d===0)-(d===1),Y=z+(d===2)-(d===3);if(X<0||Y<0||X>=NX||Y>=NZ)continue;for(let l=0;l<2;l++){const m=X+Y*NX+l*N;if(S[m]||!go(m)||!(Math.abs(h[m]-h[q])<=.48))continue;S[m]=1;L.push(m)}}}return L}
  // miejsca oddalone od siebie, od maszyn i od startu; wall = przy ścianie, a nie na środku drogi
  spots(L,k,R,{gap=10,wall=0,from=9,to=1e9,c=null}={}){const n=this.w.nav,N=n.N,NX=n.NX,o=[],B=this.Z.S.L,s=c||this.w.map.spawn,free=(q,r)=>{const b=q%N,x=b%NX,z=b/NX|0;let f=0,a=0;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(!i&&!j)continue;a++;const X=x+i,Y=z+j;if(X>=0&&Y>=0&&X<NX&&Y<n.NZ&&n.ok(X+Y*NX+(q>=N?N:0)))f++}return f/a};if(!L.length)return o;
    for(let g=gap||3;o.length<k&&g>2;g*=.7)for(let i=0;i<900&&o.length<k;i++){const q=L[R()*L.length|0];if(!n.ok(q))continue;const p=n.pos(q).clone(),d=D2(p,s);if(p.y<-.4||p.y>5||d<from||d>to||o.some(x=>D2(x,p)<g&&Math.abs(x.y-p.y)<2||D2(x,p)<3)||B.some(x=>x.p&&D2(x.p,p)<1.9&&Math.abs(x.p.y-p.y-1)<1.8))continue;const f=free(q,1);if(wall?f>.75||f<.35:free(q,2)<.93)continue;p.y=this.w.floorAt(p.x,p.y+.8,p.z);o.push(p)}return o}
  // ================================================================ znajdźki
  mesh(geo,p,s=1,y=0,mat=M.world){const m=new THREE.Mesh(geo,mat);m.layers.set(mat===M.world?2:0);m.position.set(p.x,p.y+y,p.z);m.scale.setScalar(s);m.rotation.y=(p.x*7+p.z*3)%6.28;this.G.add(m);return m}
  rm(o){o.off=1;o.m?.removeFromParent();if(o.S){const L=this.Z.S.L,i=L.indexOf(o.S);if(i>=0)L.splice(i,1);o.S=null}}
  act(p,q){return this.Z.S.add({k:'x',p:V(p.x,p.y+1,p.z),r:1.9,...q})}
  spark(p,c,y=.3){this.w.fx?.add(V(p.x+rnd(-.3,.3),p.y+rnd(0,y),p.z+rnd(-.3,.3)),V(rnd(-.1,.1),rnd(.2,.7),rnd(-.1,.1)),{ty:2,life:1.1,s0:.03,s1:.008,c,drag:.3,sp:0})}
  tape(o){const b=o.m=new THREE.Group();const k=new THREE.Mesh(BOX,KM());k.layers.set(0);b.add(k);b.position.set(o.p.x,o.p.y+.75,o.p.z);this.G.add(b);o.S=this.act(o.p,{hint:()=>({t:'Podnieś kasetę'}),act:()=>{this.rm(o);this.gotTape(o.i);return true}})}
  gotTape(i){const g=this.g,Z=this.Z,T=TAPES[this.id],q=this.sv,L=q.k[this.id]=[...new Set([...(q.k[this.id]||[]),i])];Z.stats.sec++;Z.earn(300,'gift');g.earn(25,'goal');g.audio.trick?.(1,false);this.read(`Kaseta ${L.length} z ${T.length}: ${T[i][0]}`,T[i][1]);if(L.length>=T.length){g.earn(1500,'goal');this.w.later(4,()=>!this.over&&g.ui.banner('Wszystkie kasety z tej mapy','1500 monet. Przeczytasz je znowu w Karierze'))}g.save()}
  read(t,s){const e=this.te;e.innerHTML=`<b>${esc(t)}</b><p>${esc(s)}</p>`;e.hidden=false;e.className='';void e.offsetWidth;e.className='on';clearTimeout(this.tt);this.tt=setTimeout(()=>{e.hidden=true},11000)}
  fig(o){const id=FIG[this.id]||'c_mie',G=CG[id];if(!G||o.off)return;G.boundingBox||G.computeBoundingBox();const b=G.boundingBox,h=b.max.y-b.min.y,s=.34*FS[id]/h;o.m=this.mesh(G,o.p,s,-b.min.y*s);o.c=V(o.p.x,o.p.y+.17,o.p.z)}
  hitFig(o,net){if(o.off)return;this.rm(o);const Z=this.Z,g=this.g,n=this.fg.filter(x=>x.off).length;this.w.fx?.sparks(o.c||o.p,UP,22,6);this.w.fx?.puff?.(o.c||o.p,UP,[.9,.7,.3],1);g.audio.uiTick?.(900+n*140);if(!net){this.send('P',o.j);Z.earn(100,'gift')}Z.stats.sec++;if(n<this.fg.length){g.ui.toast(`Ukryta figurka: ${n} z ${this.fg.length}`);return}
    const L=Object.keys(PERK).filter(k=>k!=='uni'&&!Z.perks.includes(k)&&!(k==='san'&&!Z.solo&&0));if(L.length&&Z.perks.length<Z.maxP&&g.pl.alive){const k=pick(L);Z.addPerk(k);g.ui.banner('Wszystkie figurki zestrzelone',`Darmowy zastrzyk: ${PERK[k].t}`)}else{Z.earn(2500,'gift');g.ui.banner('Wszystkie figurki zestrzelone','2500 punktów')}g.audio.trick?.(2,false)}
  skr(o){o.m=this.mesh(A.props.props.ammo?.geo||A.big.w_mag,o.p,.8);o.S=this.act(o.p,{hold:1.3,n:'Przeszukujesz',hint:()=>({t:'Przeszukaj skrytkę',h:1}),act:()=>{if(o.off)return false;this.loot(o);this.send('S',o.j);return true}})}
  loot(o,net){if(o.off)return;this.rm(o);this.w.fx?.sparks(V(o.p.x,o.p.y+.4,o.p.z),UP,14,4);const Z=this.Z,g=this.g;if(!net){Z.stats.sec++;g.audio.mech?.('in');if(o.j===0){const n=800+100*Z.wave;Z.earn(n,'gift');g.ui.toast('Skrytka: punkty')}else if(o.j===1){Z.free++;g.ui.toast('Skrytka: darmowe losowanie w skrzyni')}else if(o.j===2){Z.refit();g.ui.toast('Skrytka: miny i granaty')}else g.ui.toast('Skrytka: wzmocnienie dla wszystkich')}if(o.j===3&&!this.guest)Z.S.drop(pick(['mag','x2','czacha']),o.p)}
  // ================================================================ misja poboczna
  brief(p){this.bm=this.mesh(A.big.dokument,p,1.5,.9,GLOW([.7,1.9,3.2]));this.bs={p,m:this.bm};this.bs.S=this.act(p,{hint:()=>({t:'Przeczytaj meldunek'}),act:()=>{this.do_(1,0,'go');return true}})}
  mission(i){const D=SIDE[this.id];if(!D||this.guest)return;this.step_=i;const s=D.s[i];if(!s){this.over_();return}this.open(1,s,i)}
  over_(net){if(this.done)return;this.done=1;this.step_=99;if(!this.guest)this.send('M');const Z=this.Z,g=this.g,q=this.sv;q.m[this.id]=(+q.m[this.id]||0)+1;Z.stats.sec++;Z.earn(3000,'gift');g.earn(150,'goal');if(Z.maxP<8)Z.maxP++;let s='3000 punktów i miejsce na dodatkowy zastrzyk';const c=g.pl.alive&&!g.pl.dn?Z.cur():null;if(c&&(c.lv||0)<3&&!c.tmp){Z.upgrade(c);Z.look(c);Z.retune();Z.ammo(c.k);s=`3000 punktów, miejsce na zastrzyk i lepsza broń: ${Z.gname(c)}`}g.ui.banner(SIDE[this.id].done,s);g.audio.trick?.(3,false);g.save()}
  // ================================================================ zlecenia
  wave(w,bw){if(this.guest)return;this.wt=w>=2&&!bw&&!this.J[0]&&!this.Z.exit.on&&!this.Z.fz?.on&&Math.random()<(w<4?1:.8)?rnd(4,8):0}
  order(k){const Z=this.Z,w=Z.wave;if(this.J[0]||this.guest)return;const L=Object.keys(ORD).filter(x=>x!==this.last&&w>=(ORD[x].w||2)),q=k||pick(L);this.last=q;this.open(0,ORD[q],q)}
  // P = miejsca, o = maska zrobionych, c = postęp
  open(s,d,q){const Z=this.Z,sq=Z.all.length,L=this.walk(0),M_=Z.men()[0]?.p||Z.g.pl.p,R=Math.random,n=typeof d.n==='function'?d.n(Math.max(8,Z.total||0),sq):d.n||1,J={s,id:++this.nid,q,d,n,c:0,o:0,T:d.T||0,left:d.T||0,P:[],z:-1,by:-1};
    const S=(k,o)=>this.spots(L,k,R,{from:7,to:48,c:M_,...o});if(d.k==='zone'||d.k==='near')J.P=S(1,{gap:0});else if(d.k==='carry'){const a=S(1,{gap:0,wall:1})[0],b=a&&this.spots(L,1,R,{gap:0,from:18,to:60,c:a})[0]||a&&this.spots(L,1,R,{gap:0,from:9,c:a})[0];if(a&&b)J.P=[a,b]}/* zadania misji rozkładają się po całej mapie, a zlecenie musi dać się zrobić od ręki */else if(d.k==='nest'||d.k==='item')J.P=s?this.spots(this.walk(1),n,R,{gap:14,wall:1,from:6}):S(n,{gap:9,wall:1,to:60});
    if(['zone','near','carry','nest','item'].includes(d.k)){if(!J.P.length){if(s===0)this.order('head');else this.w.later(3,()=>!this.over&&this.mission(q));return}if(d.k==='nest'||d.k==='item')J.n=J.P.length}
    this.J[s]=J;this.show(J);this.push(J)}
  push(J){this.send('J',this.pack(J))}
  pack(J){return[J.s,J.id,J.q,J.n,r1(J.c),J.o,r1(J.left),J.P.map(p=>[r1(p.x),Math.round(p.y*100)/100,r1(p.z)]),J.z,J.by]}
  take(a){if(!Array.isArray(a))return;const s=a[0]?1:0,d=s?SIDE[this.id]?.s[a[2]]:Object.hasOwn(ORD,a[2])?ORD[a[2]]:null;if(!d)return;const o=this.J[s],n=!o||o.id!==a[1],J=n?{s,id:a[1],q:a[2],d,T:d.T||0}:o;J.n=num(a[3],1,999);J.c=num(a[4],0,999);J.o=num(a[5],0,65535)|0;J.left=num(a[6],0,999);J.P=(Array.isArray(a[7])?a[7]:[]).slice(0,12).map(p=>at(p,V()));J.z=a[8]|0;J.by=a[9]|0;if(s){this.step_=a[2];if(this.bs){this.rm(this.bs);this.bs=null}}if(n)this.wipe(s);this.J[s]=J;n?this.show(J):this.draw(J)}
  // zapowiedź i przedmioty
  show(J){const g=this.g,D=SIDE[this.id];if(J.s)g.ui.banner(J.q?'Dalej':D.t,J.q?J.d.t:D.d);else g.ui.banner('Zlecenie',J.d.t);g.audio.chime?.(1);this.draw(J)}
  wipe(s){for(const o of this.C.filter(o=>o.s===s))this.rm(o);this.C=this.C.filter(o=>o.s!==s)}
  ring(p,r,c){const m=new THREE.Mesh(RING,new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));m.layers.set(0);m.renderOrder=21;m.position.set(p.x,p.y+.07,p.z);m.scale.set(r,1,r);this.G.add(m);return m}
  draw(J){const k=J.d.k,s=J.s,C=s?[.7,1.9,3.2]:[3.2,2.4,.5];this.wipe(s);
    J.P.forEach((p,j)=>{const o={s,j,p};if(k==='zone'){o.m=this.ring(p,ZR,C);o.zone=1}else if(k==='near'){o.m=this.ring(p,NR,C)}
      else if(k==='carry'){if(j===0&&J.c<1){o.m=this.mesh(A.big[J.d.m]||A.props.props[J.d.m]?.geo,p,J.d.sc||1.6,.75,GLOW(C));o.spin=1;o.S=this.act(p,{hint:()=>({t:J.d.h||'Weź skrzynkę'}),act:()=>{this.do_(s,J.id,'take');return true}})}else if(j===1&&J.c>=1)o.m=this.ring(p,1.6,C);else return}
      else if(J.o>>j&1)return;else if(k==='nest'){o.m=new THREE.Group();for(const[x,y,z,r]of NEST){const q=new THREE.Mesh(EGG,EM());q.layers.set(0);q.position.set(x,y,z);q.scale.set(r,r*1.25,r);o.m.add(q)}o.m.position.copy(p);this.G.add(o.m);o.nest=1;o.c=V(p.x,p.y+.3,p.z)}
      else if(k==='item'){o.m=this.mesh(A.big[J.d.m]||A.props.props[J.d.m]?.geo,p,J.d.sc||1.4,.8,GLOW(C));o.spin=1;o.S=this.act(p,{hint:()=>({t:J.d.h||'Podnieś'}),act:()=>{this.rm(o);this.do_(s,J.id,'item',j);return true}})}
      this.C.push(o)})}
  // działanie gracza trafia do gospodarza; a = co, j = który przedmiot
  do_(s,id,a,j=0,pid){if(this.guest&&pid===undefined){this.send('A',s,id,a,j);return}pid??=this.Z.nt?this.Z.nt.N.pid:0;if(a==='go'){if(this.step_<0&&this.bs){this.rm(this.bs);this.bs=null;this.mission(0)}return}const J=this.J[s];if(!J||J.id!==id)return;const k=J.d.k;
    if(a==='take'&&k==='carry'&&J.c<1){J.c=1;J.by=pid;this.draw(J);this.push(J);if(pid===(this.Z.nt?this.Z.nt.N.pid:0))this.g.audio.mech?.('in')}
    else if((a==='item'&&k==='item'||a==='nest'&&k==='nest')&&!(J.o>>j&1)&&j<J.P.length){J.o|=1<<j;J.c++;if(a==='nest'){this.pop(J.P[j]);this.send('N',r1(J.P[j].x),r1(J.P[j].y),r1(J.P[j].z));this.Z.call({p:J.P[j]},2)}this.draw(J);if(J.c>=J.n)this.close(J,1);else this.push(J)}}
  pop(p){const c=V(p.x,p.y+.35,p.z);this.Z.H.burst(c,1.3,[.45,.9,.12]);this.Z.H.snd?.('swell',{p,k:{},eye:()=>c})}
  body(pid){const Z=this.Z;if(!Z.nt||pid===Z.nt.N.pid)return Z.g.pl.alive&&!Z.g.pl.dn?Z.g.pl.p:null;const b=Z.nt.prof(pid);return b?.e?.alive&&!b.dn?b.e.p:null}
  // śmierć zombie u gospodarza
  kill(z,o,k){for(const J of this.J){if(!J)continue;const d=J.d;let h=0;if(d.k==='kill')h=k&&(d.f==='head'?o.part==='head'&&!o.trap:d.f==='melee'?o.melee:d.f==='boom'?o.boom&&!o.melee:1);else if(d.k==='near')h=J.P[0]&&D2(z.p,J.P[0])<NR&&Math.abs(z.p.y-J.P[0].y)<3;else if(d.k==='target')h=z.id===J.z;else if(d.k==='fast'){if(!k)continue;const T=this.T;(J.L??=[]).push(T);J.L=J.L.filter(t=>T-t<=10);if(J.L.length!==J.c){J.c=J.L.length;if(J.c>=J.n)this.close(J,1);else this.push(J)}continue}
      if(h){J.c++;if(J.c>=J.n)this.close(J,1);else this.push(J)}}}
  close(J,win){if(this.J[J.s]!==J)return;this.send('E',J.s,J.id,win);this.ended(J.s,win);if(J.s)this.mission(J.q+1)}
  // koniec zlecenia albo kroku misji u każdego gracza
  ended(s,win){const J=this.J[s],Z=this.Z,g=this.g;if(!J)return;this.wipe(s);this.J[s]=null;if(s){if(J.q<SIDE[this.id].s.length-1){Z.earn(500,'gift');g.audio.trick?.(1,false);if(J.d.say)this.read(SIDE[this.id].t,J.d.say)}return}
    if(!win){g.ui.banner('Zlecenie przepadło','Następne przyjdzie w kolejnej fali');g.audio.chime?.(0);this.cnt=0;return}
    this.ok++;this.cnt++;this.sv.o++;const n=Math.min(1600,350+60*Z.wave);Z.earn(n,'gift');g.earn(12,'goal');let t=`+${n} pkt dla każdego`;if(this.cnt%3===0){Z.free++;t+=' i darmowe losowanie za trzy z rzędu'}g.ui.banner('Zlecenie wykonane',t);g.audio.trick?.(1,false)}
  // ================================================================ sieć
  net(e,h,host){const a=e[1];if(a==='P'){const o=this.fg[e[2]];if(o)this.hitFig(o,1);return}if(a==='S'){const o=this.sk[e[2]];if(o)this.loot(o,1);return}if(a==='A'){if(!this.guest)this.do_(e[2]?1:0,e[3],String(e[4]),num(e[5],0,15)|0,h);return}if(!host||!this.guest)return;
    if(a==='J')this.take(e[2]);else if(a==='C'){const J=this.J[e[2]?1:0];if(J&&J.id===e[3]){J.c=num(e[4],0,999);J.left=num(e[5],0,999)}}else if(a==='E'){const J=this.J[e[2]?1:0];if(J&&J.id===e[3])this.ended(e[2]?1:0,e[4]?1:0)}else if(a==='N')this.pop(at(e.slice(2),V()));else if(a==='M')this.over_(1);
    else if(a==='F'){const[,,fm,sm,st,J,fp,sp]=e;const mv=(L,P,f)=>L.forEach((o,j)=>{if(!P?.[j]||o.off)return;const q=at(P[j],V());if(q.distanceTo(o.p)>.35){this.rm(o);o.off=0;o.p=q;f(o)}});mv(this.fg,fp,o=>this.fig(o));mv(this.sk,sp,o=>this.skr(o));this.fg.forEach(o=>{if(fm>>o.j&1&&!o.off)this.rm(o)});this.sk.forEach(o=>{if(sm>>o.j&1&&!o.off)this.rm(o)});if(st>=0&&this.bs){this.rm(this.bs);this.bs=null}if(st===99)this.done=1;for(const q of J||[])this.take(q)}}
  full(){if(this.guest)return;const m=L=>L.reduce((a,o)=>a|(o.off?1<<o.j:0),0),P=L=>L.map(o=>[r1(o.p.x),Math.round(o.p.y*100)/100,r1(o.p.z)]);this.send('F',m(this.fg),m(this.sk),this.step_,this.J.filter(Boolean).map(J=>this.pack(J)),P(this.fg),P(this.sk))}
  // ================================================================ co klatkę
  // strzał gracza w figurkę albo gniazdo
  shot(o,dir,end){const hit=(c,r)=>{const d=_p.copy(c).sub(o),t=d.dot(dir);return t>0&&d.addScaledVector(dir,-t).length()<r&&!(end&&o.distanceTo(end)<t-.7)};for(const f of this.fg)if(!f.off&&f.c&&hit(f.c,.26)){this.hitFig(f);return}for(const n of this.C)if(n.nest&&!n.off&&hit(n.c,.50)){const J=this.J[n.s];n.hp=(n.hp??3)-1;this.w.fx?.sparks(n.c,UP,6,3);if(n.hp<=0){n.off=1;n.m.visible=false;this.do_(n.s,J.id,'nest',n.j)}return}}
  // wybuch też niszczy gniazda
  boom(p,r){for(const n of this.C)if(n.nest&&!n.off&&n.c.distanceTo(p)<r){n.off=1;n.m.visible=false;this.do_(n.s,this.J[n.s].id,'nest',n.j)}}
  update(dt){const Z=this.Z,g=this.g,run=Z.st_==='run'&&!Z.fin;this.T+=dt;const t=this.T;
    for(const o of this.C){if(o.spin&&o.m){o.m.rotation.y+=dt*1.4;o.m.position.y=o.p.y+.78+.05*Math.sin(t*2+o.j)}else if(o.nest&&!o.off)o.m.scale.setScalar(1+.05*Math.sin(t*4+o.j))}
    for(const o of this.kt)if(!o.off){o.m.rotation.y+=dt*1.2;o.m.position.y=o.p.y+.75+.05*Math.sin(t*2);if(o.p.distanceTo(g.pl.p)<14&&Math.random()<dt*7)this.spark(o.p,[1.2,3.4,4.4],1)}
    for(const o of this.sk)if(!o.off&&o.p.distanceTo(g.pl.p)<9&&Math.random()<dt*5)this.spark(o.p,[4.4,3.2,1],.6);if(this.bs){this.bs.m.rotation.y+=dt;if(Math.random()<dt*4)this.spark(this.bs.p,[1,3,5],1.2)}
    const bm=this.w.boom;if(bm?.length&&bm[bm.length-1]!==this.lb){this.lb=bm[bm.length-1];if(t>1)this.boom(this.lb.pos,2.6)}
    if(!this.guest&&!Z.fin){if(run&&this.wt>0&&(this.wt-=dt)<=0)this.order();for(const J of this.J)if(J)this.tick(J,dt,run)}else for(const J of this.J)if(J&&J.T&&run)J.left=Math.max(0,J.left-dt);
    if((this.ut=(this.ut||0)-dt)<=0){this.ut=.2;this.panel()}}
  tick(J,dt,run){const Z=this.Z,d=J.d;if(J.T&&run&&(J.left-=dt)<=0&&!(d.k==='zone'&&J.c>J.n-3)){this.close(J,0);return}
    if(d.k==='zone'){const P=J.P[0],n=Z.men().filter(m=>D2(m.p,P)<ZR&&Math.abs(m.p.y-P.y)<2.2).length;J.in=n;if(n&&(run||J.s)){J.c+=dt*(1+.25*(n-1));if(J.c>=J.n){this.close(J,1);return}}if((J.pt=(J.pt||0)-dt)<=0){J.pt=.5;this.send('C',J.s,J.id,r1(J.c),r1(J.left))}}
    else if(d.k==='fast'){if(J.L?.length&&this.T-J.L[0]>10){J.L=J.L.filter(t=>this.T-t<=10);J.c=J.L.length;this.push(J)}}
    else if(d.k==='carry'&&J.c>=1){const p=this.body(J.by);if(!p){J.c=0;J.by=-1;if(J.lp)J.P[0]=J.lp;this.draw(J);this.push(J);return}J.lp=V(p.x,this.w.floorAt(p.x,p.y+.8,p.z),p.z);if(D2(p,J.P[1])<1.8&&Math.abs(p.y-J.P[1].y)<1.8)this.close(J,1)}
    // naznaczony zombie; gdy utknie i zniknie, wychodzi następny
    else if(d.k==='target'&&(!J.m||!J.m.alive||J.m.gone)&&run){const k=d.b||(Z.wave>8?'czo':'bie'),p=Z.place(k==='bie'?'zw':k);if(p){const z=J.m=Z.spawn(k,p,{hp:Z.hpOf(k)*(d.hp||(k==='bie'?9:3.2)),rise:p.k==='g'});z.nod=1;J.z=z.id;this.push(J)}}}
  text(J){const me=J.d.k==='carry'&&J.c>=1;return me?(J.by===(this.Z.nt?this.Z.nt.N.pid:0)?J.d.t2||'Zanieś skrzynkę do kręgu':J.d.t3||'Osłaniaj kolegę ze skrzynką'):J.d.t}
  panel(){const h=this.J.map((J,i)=>{if(!J)return'';const k=J.d.k,n=J.n>1?k==='zone'?`${Math.floor(J.c)}/${J.n} s`:`${Math.floor(J.c)}/${J.n}`:'';return`<div class="${i?'m':''}"><b>${i?esc(SIDE[this.id].t):'Zlecenie'}${J.T?`<u class="${J.left<20?'z':''}">${Math.ceil(J.left)} s</u>`:''}</b><span>${esc(this.text(J))}${n?` <em>${n}</em>`:''}</span></div>`}).join('');if(h!==this.ph){this.ph=h;this.e.innerHTML=h}}
  // znaczniki nad celami
  marks(i,U){const g=this.g,e=g.pl.eye,mk=(p,y,d,c,mn=3)=>{if(i>=14)return;_p.set(p.x,p.y+y,p.z);const l=_p.distanceTo(e);if(l>mn)i=U.mark(i,_p,d,c,Math.round(l)+' m',.9)};if(!g.pl.alive)return i;if(this.bs&&this.Z.wave>=1)mk(this.bs.p,1.6,STAR,'#7fd0ff');
    for(const J of this.J){if(!J)continue;const c=J.s?'#7fd0ff':'#ffd21f',k=J.d.k;if(k==='target'){const z=J.z>=0?this.Z.H.L.find(z=>z.id===J.z&&z.alive):null;if(z)mk(z.p,2.3*(z.sc||1),AIM,'#ff6a4a',0);continue}if(k==='carry'){if(J.c<1)mk(J.P[0],1.5,STAR,c);else{mk(J.P[1],1.8,FLAG,c);if(J.by!==(this.Z.nt?this.Z.nt.N.pid:0)){const p=this.body(J.by);if(p)mk(p,2.4,STAR,c,0)}}continue}J.P.map((p,j)=>[p,j,p.distanceToSquared(e)]).filter(q=>!(J.o>>q[1]&1)).sort((a,b)=>a[2]-b[2]).slice(0,2).forEach(([p])=>{mk(p,k==='zone'||k==='near'?2.2:1.3,k==='zone'||k==='near'?FLAG:k==='nest'?AIM:STAR,c,k==='zone'?ZR:3)})}return i}
  map(dot){const y=this.g.pl.p.y,d=(p,c,s)=>dot(p,c,Math.abs(p.y-y)>2.2,s);if(this.bs)d(this.bs.p,'#7fd0ff',4.6);for(const J of this.J)if(J)J.P.forEach((p,j)=>{if(!(J.o>>j&1)&&!(J.d.k==='carry'&&j!==(J.c>=1?1:0)))d(p,J.s?'#7fd0ff':'#ffd21f',4.4)});for(const J of this.J)if(J?.d.k==='target'){const z=this.Z.H.L.find(z=>z.id===J.z&&z.alive);if(z)d(z.p,'#ff6a4a',5)}}
}
const ZR=3.4,NR=11,NEST=[[0,.22,0,.26],[.28,.16,.10,.19],[-.24,.15,.16,.18],[.06,.14,-.27,.17],[-.20,.12,-.16,.14]],EGG=new THREE.IcosahedronGeometry(1,2);let em=null,km=null;
// jajo: ciemna skorupa, jaśniejsze żyłki i środek, który pulsuje od wewnątrz
const EM=()=>em||=new THREE.ShaderMaterial({uniforms:{uT:U.uTime},vertexShader:'varying vec3 n,p,v;void main(){n=normalize(normalMatrix*normal);p=position;vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform float uT;varying vec3 n,p,v;void main(){float f=max(dot(normalize(n),v),0.),l=.35+.65*max(dot(normalize(n),vec3(.25,.85,.35)),0.),w=abs(sin(p.x*7.+sin(p.y*5.)*1.6)*sin(p.z*6.+sin(p.x*4.+1.)*1.5+p.y*3.)),g=smoothstep(.16,.02,w),b=.55+.45*sin(uT*3.2+p.y*2.);vec3 c=mix(vec3(.030,.018,.030),vec3(.095,.050,.070),f)*l;c+=vec3(.25,.95,.12)*g*(.25+.75*b)*.75+vec3(.10,.42,.05)*pow(f,5.)*b*.35+vec3(.30,.32,.26)*pow(max(dot(normalize(n),normalize(v+vec3(.2,.9,.3))),0.),42.);gl_FragColor=vec4(c,1.);}'});
const BOX=new THREE.BoxGeometry(.30,.19,.045);
// kaseta: rysunek na obu dużych bokach
const KM=()=>{if(km)return km;const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');x.fillStyle='#23282b';x.fillRect(0,0,256,160);x.fillStyle='#e9dcc0';x.fillRect(18,16,220,92);x.fillStyle='#d8512f';x.fillRect(18,16,220,16);x.fillStyle='#15181a';x.fillRect(58,48,140,44);for(const X of[86,170]){x.fillStyle='#e9dcc0';x.beginPath();x.arc(X,70,17,0,7);x.fill();x.fillStyle='#15181a';x.beginPath();x.arc(X,70,7,0,7);x.fill()}x.fillStyle='#3a4146';x.fillRect(58,122,140,38);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const a=new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.25,1.25,1.25)}),b=new THREE.MeshBasicMaterial({color:new THREE.Color(.05,.06,.065)});return km=[b,b,b,b,a,a]};
