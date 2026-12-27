// Tryb Desant: cztery sektory zdobywane po kolei. Atakujący mają wspólne bilety i przypływają barkami, obrońcy wracają bez limitu, ale straconego sektora już nie odbiją.
import * as THREE from 'three';
import {Fleet,WL} from './barki.js';
import {PAY} from './vault.js';
import {ic} from './icons.js';
import {clamp,rnd,pick,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const DSIZE=[10,15,20,30],dsOf=(v,touch)=>DSIZE.includes(v)?v:touch?15:30,tickets=n=>n>=30?400:n>=20?300:n>=15?230:n>=10?165:Math.max(30,n*16);
const CAP=[40,24,20,22],NAME=['Linia wody','Falochron','Umocnienia','Sztab'],WON=['Linia wody zdobyta','Falochron zdobyty','Umocnienia zdobyte','Sztab zdobyty'],LOST=['Tracimy linię wody','Tracimy falochron','Tracimy umocnienia','Tracimy sztab'];
export const desantClass=Dom=>class Desant extends Dom{
  get tix(){return 1}
  get sek(){return this.w.map.sek||{n:NAME,w:WON,l:LOST,a:['Naprzód na falochron','Teraz bunkry na grzbiecie','Zostaje sztab obrońców'],o:['Cofnąć się na falochron','Brońcie bunkrów i okopów','Ostatnia linia: brońcie sztabu']}}
  constructor(a){const N=a.g.net?.on?a.g.net:null;super(a);const g=this.g,w=this.w;this.nt=N;const H=a.H,c=N?.cfg;this.hf=(N?c.hf:H)?1:0;this.sc=c?.hf?[...(N.myT?[c.sc[1],c.sc[0]]:c.sc)]:H?H.sc.slice():[0,0];this.atk=N?N.tm((c.at?1:0)^this.hf):(g.dsd|0)^this.hf;this.def=1-this.atk;this.cur=0;this.n=1;this.t0=0;this.stf=0;this.br=1.6;this.sal=26;this.home=[0,0];this.goal=a.goal;this.s=this.atk?-1:1;for(const z of this.z){z.own=this.def;z.v=-this.s}a.team[this.atk]=a.goal;a.team[this.def]=this.z.length;
    w.fleet?.off?.();this.fl=this.fleet_();this.fl.onSink=(b,by)=>{const p=by==='player'?a.you:by?.prof;if(p&&p.team===this.def)this.score({prof:p,me:p.me},100,this.tx.s,'',PAY.cap);if(b.st.t<30&&g.pl.team===this.def&&by!=='player')g.ui.toast(this.tx.s)};
    this.pc=(w.map.post||[]).map(l=>l.map(p=>({p:V(p[0],p[2],p[1]),e:null})));this.front(1);setTimeout(()=>g.arena===a&&this.intro(),60)}
  fleet_(){return new Fleet(this.g,this.w.map.lanes)}
  // czym wracają atakujący: barkami, dopóki walka toczy się przy plaży
  ride(){return this.cur<2}
  op(z){return z.i===this.cur}
  nx(z){return z.i+1}
  capT(z){return CAP[z.i]}
  nxt(z,us){return(us?this.sek.a:this.sek.o)[z.i]}
  far0(){return[88,62]}
  get wk(){return 5}
  get tx(){return{t:'Desant',a:'Płyniecie na plażę. Zdobądźcie cztery sektory',o:'Nadpływają barki. Utrzymajcie sektory',a2:'Teraz Wy atakujecie plażę',o2:'Teraz bronicie bunkrów',sw:'Zamiana stron: teraz bronicie bunkrów',sw2:'Zamiana stron: teraz atakujecie plażę',ww:'Czekasz na następną barkę',w:'Barka za',tr:'Barka',s:'Barka zatopiona',cap:'Zdobywasz sektor',few:'Za dużo obrońców w sektorze',def:'Bronisz sektora',lose:'Tracimy sektor',war:'Wyrównana walka o sektor'}}
  end(){this.g.pl.sky=0;for(const e of this.g.ai.list){if(e.bt)e.s.root.visible=true;e.chute=0;e.bt=null;e.far=0}this.g.pl.bt=null;super.end()}
  side(t){return t===this.atk}
  intro(){const me=this.g.pl.team===this.atk;if(this.hf){this.g.ui.banner('Druga połowa',(me?this.tx.a2:this.tx.o2)+this.tl());return}this.g.ui.banner(this.tx.t,me?this.tx.a:this.tx.o)}
  // --- połowy: punkt dostaje drużyna, która zdobyła wszystkie sektory albo ich nie oddała; potem zamiana stron ---
  tl(){const[a,b]=this.sc;return a>b?'. Prowadzicie 1:0':a<b?'. Przegrywacie 0:1':''}
  // koniec połowy: prawda, gdy to przerwa, a nie koniec meczu
  half(){const a=this.a,N=this.nt,w=this.cur>=this.z.length?this.atk:this.def;this.sc[w]++;const fin=this.hf;if(N?.host){N.score();const s=N.myT?[this.sc[1],this.sc[0]]:this.sc;N.L.send(['Te',s[0],s[1],fin])}if(fin){a.team=this.sc.slice();return false}this.brk();return true}
  brk(){const a=this.a,g=this.g,w=this.sc[0]>this.sc[1],at=this.atk===0;a.done=a.brk=1;g.over=2.2;g.slow=.35;g.audio.chime(w?1:0);g.ui.banner(w?'Połowa wygrana, 1:0':'Połowa przegrana, 0:1',at?this.tx.sw:this.tx.sw2)}
  // --- wynik i napisy ---
  pos(){return(this.hf?`2. połowa (${this.sc.join(':')}), `:'1. połowa, ')+(this.cur<this.z.length?`sektor ${this.cur+1} z 4: ${this.sek.n[this.cur]}`:'wszystkie sektory zdobyte')}
  frac(t){return t===this.atk?clamp(this.a.team[t]/this.goal):this.a.team[t]/this.z.length}
  // co stało się z sektorem: tylko bieżący, przewaga atakujących posuwa pasek, a obrońcy go cofają
  flow(z,dt){z.cont=false;if(!this.op(z)||this.a.done||this.nt?.guest)return;const a=z.c[this.atk],d=z.c[this.def];this.hs+=dt;const w=this.wear,b=a?a+w*this.wk:0;z.cont=a>0&&a===d&&w<.2;let v=z.v*this.s;const on=b>d?1:b<d||!a?-1:0;v+=on>0?dt*2/this.capT(z)*Math.min(1.6,.55+.17*(b-d)):on<0?-dt*2/this.capT(z)*(a?.40:.28):0;v=clamp(v,-1,1);z.v=v*this.s;if(v>=1)this.take(z)}
  // im dłużej broni się ten sam sektor, tym bardziej obrona słabnie: posiłki idą wolniej, a okręty wstrzeliwują się w gniazda
  get wear(){return clamp((this.hs-35)/80)}
  take(z){const g=this.g,a=this.a,us=g.pl.team===this.atk;z.own=this.atk;this.lz=z.i;z.v=this.s;for(const x of this.live())if(x.team===this.atk&&flat(x.p,z.p)<z.r+2&&Math.abs(x.p.y-z.p.y)<2.6)this.score(x,150,'Sektor zdobyty','',PAY.cap);this.cur=this.nx(z);a.team[this.def]=this.z.length-this.cur;if(!this.nt?.guest&&this.cur<this.z.length){a.team[this.atk]=Math.min(this.goal,a.team[this.atk]+Math.round(this.goal*.28));a.time=Math.min(a.time+100,900)}
    g.audio.chime(us?1:0);if(this.cur<this.z.length){g.ui.banner((us?this.sek.w:this.sek.l)[z.i],this.nxt(z,us));this.front();if(us&&this.pts().includes(z.i))g.ui.toast(`Możecie wracać przy punkcie ${z.l}`)}a.tk=null}
  // przesunięcie frontu: skąd się wraca, które gniazda mają obsadę i które pojazdy są do wzięcia
  front(first){const g=this.g;this.hs=0;this.nav_=rnd(24,34);this.fl.on=this.cur<2?1:0;for(const l of this.pc)for(const p of l)p.e=null;if(first)return;for(const e of g.ai.list){e.zone=null;e.zt=0;e.pst=null;if(!e.veh&&!e.bt)e.think=Math.min(e.think,rnd(.1,1.2))}const x0=this.z[this.cur].p.x-15;for(const v of g.veh.list)if(v.d.fix&&v.drv&&v.drv!=='player'&&!v.drv.net&&v.p.x<x0)g.veh.drop(v,v.drv)}
  tally(dt){const t=this.a.team,k=this.atk;this.acc[0]=this.acc[1]=0;if(this.a.time<=dt*1.5&&this.cur<this.z.length)t[k]=0;if(!this.w0&&t[k]<=this.goal*.18){this.w0=1;this.g.ui.banner(this.g.pl.team===k?'Kończą się nam bilety':'Atakujący są na wyczerpaniu',this.g.pl.team===k?'Każda śmierć zabiera jeden':'Jeszcze trochę i odpuszczą')}}
  killed(v){if(this.a.done||this.nt?.guest)return;const t=this.a.team;if(v.team===this.atk)t[this.atk]=Math.max(0,t[this.atk]-1)}
  capBar(z,me){if(!z||!this.g.pl.alive||!this.op(z)){this.bar('');return}const v=(z.v*this.s+1)/2,at=me===this.atk;if(z.cont)this.bar(this.tx.war,v,'war');else if(at)this.bar(z.c[this.atk]>z.c[this.def]?this.tx.cap:this.tx.few,v,z.c[this.atk]>z.c[this.def]?'al':'en');else this.bar(z.c[this.def]>=z.c[this.atk]?this.tx.def:this.tx.lose,1-v,z.c[this.def]>=z.c[this.atk]?'al':'en')}
  // --- klatka ---
  update(dt){const g=this.g,F=this.fl,N=this.nt;if(!this.pl_&&!F.sky&&F.T>5&&F.T<12){this.pl_=1;for(let i=0;i<3;i++)this.a.st.plane('szturm',V(64,0,22+i*31),V(1,0,.06*(i-1)),1.5+i*.42)}if(N?.guest)this.take_in();F.update(dt);for(const e of g.ai.list)if(!e.far&&e.alive)e.far=this.far0()[e.team===this.def?0:1];super.update(dt);
    for(const z of this.z){const c=this.op(z),fa=!c&&z.own!==this.atk;if(!c)z.m.on=0;z.ring.visible=z.in.visible=!fa;const e=this.pe[z.i],k=(c?' now':'')+(fa?' far':'');if(e.dk!==k+e.className){e.classList.toggle('now',c);e.classList.toggle('far',fa);e.dk=k+e.className}}
    if(!N?.guest&&!this.a.done){this.barrage(dt);if((this.stf-=dt)<=0){this.stf=.5;this.staff()}}
    if(!g.pl.alive&&g.pl.team===this.atk&&this.ride()&&this.pt_()<0){const w=this.a.dead<=.35&&!F.free()?1:0;if(this.wq!==w){this.wq=w;$('rsp').textContent=w?this.tx.ww:this.tx.w}}
    // brodzenie spowalnia boty
    for(const e of g.ai.list)if(e.alive&&!e.bt)e.wet=e.p.y<WL-.3?.62:e.p.y<WL?.8:1}
  // wsparcie z okrętów: salwa w obsadzone gniazdo albo skupisko obrońców, z dala od swoich
  naval(){const g=this.g,w=this.w,x0=this.z[Math.min(3,this.cur)].p.x-10,A_=[...this.live()],at=A_.filter(x=>x.team===this.atk&&!x.e?.bt),c=[...g.veh.list.filter(v=>v.d.fix&&v.drv&&v.drv!=='player'&&!v.dead).map(v=>v.p),...A_.filter(x=>x.team===this.def&&!x.veh).map(x=>x.p)].filter(p=>p.x>x0&&p.x<x0+62&&at.every(q=>flat(q.p,p)>9.5));if(!c.length)return;const p=pick(c).clone(),n=4+Math.round(this.wear*2),me=g.pl.team===this.atk;g.ui.toast(me?'Okręty ostrzeliwują pozycje obrońców':'Uwaga, ostrzał z okrętów!');
    for(let i=0;i<n;i++){const k=i?5.2:1.6,q=V(clamp(p.x+rnd(-k,k),60,170),0,clamp(p.z+rnd(-k,k),4,108));w.later(.4+i*.42,()=>w.audio?.whistle(q));w.later(1.75+i*.42,()=>{if(g.arena?.done)return;w.vk='shell';const f=w.floorAt(q.x,14,q.z,16);w.explode(V(q.x,Math.max(f,w.land.at(q.x,q.z))+.12,q.z),i%2?'shell':'bunker','world');w.vk=null})}}
  // ostrzał: na starcie salwy orzą plażę, potem co jakiś czas moździerze obrońców biorą na cel skupisko
  barrage(dt){const g=this.g,w=this.w,T=this.fl.T,h=p=>{if(!g.arena?.done)w.explode(V(p.x,w.land.at(p.x,p.z)+.1,p.z),'shell','world')};if(T<14&&(this.br-=dt)<=0){this.br=rnd(.45,1.15);if(Math.random()<.55){const p=V(rnd(30,60),0,rnd(8,104));w.audio?.whistle(p);w.later(.9,()=>h(p))}else{const b=pick(this.fl.b.filter(b=>b.vis));if(b)this.fl.splash(V(Math.min(b.x+rnd(2,16),14),WL,b.z+pick([-1,1])*rnd(3.4,7)),rnd(.8,1.15))}}
    if(T>30&&this.hs>30&&this.cur<this.z.length&&(this.nav_-=dt)<=0){this.nav_=rnd(20,28)*(1-.45*this.wear);this.naval()}
    if(this.cur<2&&T>30&&(this.sal-=dt)<=0){this.sal=rnd(17,27);const L=[...this.live()].filter(x=>x.team===this.atk&&!x.veh&&x.p.x>20&&x.p.x<72);if(L.length>2){const c=pick(L).p.clone();for(let i=0;i<3;i++){const p=V(clamp(c.x+rnd(-7,7),22,74),0,clamp(c.z+rnd(-8,8),4,108));w.later(i*.55,()=>w.audio?.whistle(p));w.later(1.25+i*.55,()=>{w.vk='shell';h(p);w.vk=null})}}}}
  // obsada nieruchomych ckm-ów i dział: najbliższy wolny obrońca biegnie do gniazda, na początku siada od razu
  vt(v,team){const p=v.pad;return(p.tm==='a'?this.atk:p.tm==='o'?this.def:team)===team&&(p.ph||0)<=this.cur}
  staff(){const g=this.g,T=this.fl.T,x0=this.z[Math.min(3,this.cur)].p.x-14,L=g.ai.list.filter(e=>e.alive&&!e.net&&!e.veh&&!e.bt&&e.team===this.def);const max=Math.max(2,Math.ceil(this.a.size*.36));let n=g.veh.list.filter(v=>v.d.fix&&v.drv&&v.drv!=='player'&&!v.dead&&v.p.x>=x0).length;for(const v of g.veh.list){if(!v.d.fix||v.dead||v.gone||v.drv||v.team!==2||!this.vt(v,this.def)||v.p.x<x0||v.p.x>x0+75)continue;let e=L.find(q=>q.ride===v);if(!e){if(n>=max)continue;let bd=T<4?1e9:34;for(const q of L){if(q.ride)continue;const d=q.p.distanceTo(v.p);if(d<bd){bd=d;e=q}}if(!e)continue;e.ride=v;e.rideT=11;e.think=0}n++;if(T<4||g.veh.gap(v,e.p)<1.9&&Math.abs(e.p.y-v.p.y)<1.4){e.ride=null;e.far=95;L.splice(L.indexOf(e),1);g.veh.board(e,v)}else if((e.rideT-=.5)<=0)e.ride=null}}
  // --- odrodzenie ---
  wait(t){return t===this.atk?this.cur<2?2.4:2.8:(this.cur<2?4.6:5.6)+5*this.wear}
  may(b){this.bp_=-1;if(b.team!==this.atk||!this.ride())return true;const L=this.pts();if(!L.length)return this.fl.free();b.go_??=Math.random()<.45;if(b.go_){this.bp_=pick(L);return true}return this.fl.free()}
  // zdobyte miejsca, przy których atakujący mogą wrócić, zamiast czekać na barkę albo samolot
  pts(){return this.ride()&&this.cur>0&&this.cur<this.z.length?[this.cur-1]:[]}
  pt_(){const L=this.pts();return this.ch_==='air'?-1:L.includes(this.ch_)?this.ch_:L.includes(this.lz)?this.lz:L.at(-1)??-1}
  at_(z,t){const w=this.w,F=this.live().filter(x=>x.team!==t);let b=null,bs=-1e9;for(let i=0;i<24;i++){const q=this.around(z.p,z.r+7,3);if(!q||w.reach&&!w.reach.has(w.nav.cell(q)))continue;const p=q.clone();let d=36,see=0;for(const e of F){const l=e.p.distanceTo(p);d=Math.min(d,l);if(l<30&&see<2&&w.clear(V(p.x,p.y+1.5,p.z),V(e.p.x,e.p.y+1.6,e.p.z)))see++}const s=d-see*10+rnd(5);if(s>bs){bs=s;b=p}}return b}
  back(){return this.g.pl.team!==this.atk||!this.ride()||this.pt_()>=0||this.a.dead>.3||this.fl.free()}
  picker(){this.g.in.now.clear();this.wq=-1;this.rk=''}
  choose(i){const L=this.pts();if(!L.length||this.g.pl.team!==this.atk)return;if(i<9&&!L.includes(i)){this.g.ui.toast(`Punkt ${this.z[i]?.l||''} nie jest nasz`);this.g.audio.uiTick(240);return}this.ch_=i===9?'air':i;this.wq=-1;this.g.audio.uiTick(760)}
  picking(){const g=this.g,I=g.in,L=this.pts();if(g.pl.team!==this.atk||!L.length)return;const O=[...L,9];O.forEach((q,i)=>{if(I.now.has('w'+(i+1))){I.now.delete('w'+(i+1));this.choose(q)}});const s=this.pt_(),k=[s,I.touch,...L].join();if(this.rk===k)return;this.rk=k;if(s>=0)$('rsp').textContent='Odrodzenie za';const e=$('rsel'),B=(i,t,c,on,key)=>`<button data-z="${i}" class="${c}" aria-pressed="${on}">${I.touch?'':`<kbd>${key}</kbd>`}${t}</button>`;e.hidden=false;e.innerHTML='<p>Gdzie wrócić?</p>'+O.map((q,i)=>q===9?B(9,this.tx.tr,'al',s<0,i+1):B(q,'Punkt '+this.z[q].l,'al',s===q,i+1)).join('')}
  zoneFor(t){const R=this.w.map.sp4[t===this.atk?'a':'o'];return R[Math.min(3,this.cur)]}
  comeback(...q){const t=q[0],me=q.length>1,w=this.w,n=w.nav;if(t===this.atk&&this.ride()){const h=me?this.pt_():this.bp_??-1;this.bp_=-1;if(h>=0){const p=this.at_(this.z[h],t);if(p)return{p}}const c=this.fl.seat(me?'player':null);if(c)return c;if(this.land)return{p:this.land({id:0})};for(let i=0;i<20;i++){const c=n.cell(V(rnd(19,23),-.7,rnd(8,104)));if(c>=0)return{p:n.pos(c).clone()}}}
    let r=this.zoneFor(t);if(!r)return{p:this.a.spot(t)};if(Array.isArray(r[0]))r=pick(r);const F=this.g.ai.list.filter(e=>e.alive&&e.team!==t);let b=null,bs=-1e9;for(let i=0;i<26;i++){const x=rnd(r[0],r[2]),z=rnd(r[1],r[3]),c=n.id(x,z,0);if(c<0||!n.ok(c)||w.reach&&!w.reach.has(c)||w.map.inside(x,z))continue;const p=n.pos(c).clone();let d=40,see=0;for(const e of F){const l=e.p.distanceTo(p);d=Math.min(d,l);if(l<34&&see<2&&w.clear(V(p.x,p.y+1.5,p.z),e.eye()))see++}const s=d-see*10+rnd(7);if(s>bs){bs=s;b=p}}return{p:b||this.a.spot(t)}}
  board(e,c){if(c?.boat){this.fl.board(e,c);return true}return false}
  // --- boty ---
  pickZone(){return this.z[Math.min(this.z.length-1,this.cur)]}
  post(e){const L=this.pc[this.cur];if(!L?.length||(e.id*7+3)%20>=(this.cur<2?9:12))return null;if(e.pst&&e.pst.e===e&&L.includes(e.pst))return e.pst;let b=null,bd=60;for(const q of L){if(q.e&&q.e!==e&&q.e.alive&&q.e.pst===q)continue;const d=q.p.distanceTo(e.p)+rnd(6);if(d<bd){bd=d;b=q}}if(b){b.e=e;e.pst=b}return b}
  want(e){const w=this.w,n=w.nav,z=e.zone=this.pickZone(e);if(e.team===this.def){const q=this.post(e);if(q){const c=n.cell(q.p);if(c>=0)return{p:n.pos(c),t:rnd(5,8),look:V(Math.max(20,q.p.x-34),0,q.p.z+rnd(-9,9))}}// na plaży obrońcy trzymają się falochronu, a w otwarty piach wychodzą dopiero, gdy ktoś przejmuje sektor
      if(this.cur===0&&!z.c[this.atk]&&z.v*this.s<-.7||this.cur<2&&(e.id%5)<2){const x=this.cur?rnd(66,78):rnd(64.6,70),c=n.id(x,clamp(e.p.z+rnd(-9,9),6,106),0);if(c>=0&&n.ok(c))return{p:n.pos(c),t:rnd(2.5,5),look:V(24,0,e.p.z+rnd(-12,12))}}const p=this.around(z.p,z.r*(this.cur<2?1.25:1.1));return p&&{p,t:rnd(1.6,3)}}
    // natarcie szeroką ławą: skokami do przodu we własnym pasie, a dopiero przy sektorze wszyscy zbiegają się do środka
    const dx=z.p.x-e.p.x,d=flat(e.p,z.p);if(d<z.r*.9){const p=this.around(z.p,z.r*.8);return p&&{p,t:rnd(1,2.2)}}if(dx>15&&Math.random()<.86){for(let i=0;i<8;i++){const x=e.p.x+rnd(8,15),k=clamp(1-(dx-15)/40,0,1),q=n.id(x,clamp(e.p.z+rnd(-7,7)+(z.p.z-e.p.z)*(.10+.30*k),4,108),0);if(q>=0&&n.ok(q)&&(!w.reach||w.reach.has(q)))return{p:n.pos(q),t:rnd(1.5,2.6)}}}const p=this.around(z.p,z.r*.8);return p&&{p,t:rnd(1.8,3)}}
  stand(e){const q=e.pst;return!!q&&q.e===e&&this.pc[this.cur]?.includes(q)&&flat(e.p,q.p)<1.5}
  hold(e){const z=this.z[this.cur];return z&&flat(e.p,z.p)<z.r+3?{p:z.p,r:z.r*.85}:null}
  chase(e,K){if(e.pst)return false;const z=this.z[this.cur];if(!z||flat(e.p,z.p)<z.r)return false;return e.team===this.def?e.p.distanceTo(K)<13&&Math.random()<.4:e.p.distanceTo(K)<15&&Math.random()<.45}
  spawn(team,p){const r=[this.zoneFor(team)].flat(Array.isArray(this.zoneFor(team)?.[0])?1:0)[0];return r&&p.x>r[0]&&p.x<r[2]&&p.z>r[1]&&p.z<r[3]?12:0}
  map(x,dot,k,S){for(const z of this.z)if(z.i<=this.cur)this.letter(x,z.p,z.l,z.i===this.cur&&z.cont&&this.w.time*4%1>.5?'#ffd21f':['#5bb8ff','#ff5a45'][z.own]||'#f1f6f4',k,S);for(const b of this.fl.b)if(b.vis&&b.x>-30)dot(V(b.x-3,0,b.z),'#dfe9ee',1,3)}
  // --- wspólna gra: czas rejsów, bieżący sektor, bilety i zatopione barki podaje gospodarz ---
  zs_(){const F=this.fl,z=this.z[Math.min(3,this.cur)];let m=0;for(const b of F.b)if(F.T-b.sunk<30)m|=1<<b.i;return['s',this.cur,Math.round(z.v*this.s*100),this.a.team[this.atk],Math.round(F.T*20),m]}
  take_in(){const q=this.nt.zs;if(!Array.isArray(q)||q[0]!=='s'||q===this.lq)return;this.lq=q;const F=this.fl,T=q[4]/20,d=T-F.T;if(Math.abs(d)>.6)F.T=T;else F.T+=d*.08;while(this.cur<(q[1]|0)&&this.cur<this.z.length)this.take(this.z[this.cur]);const z=this.z[this.cur];if(z)z.v=clamp(q[2]/100,-1,1)*this.s;this.a.team[this.atk]=q[3]|0;for(const b of F.b)if(q[5]>>b.i&1&&F.T-b.sunk>=30)F.sink(b,null)}
  full(){const l=this.w.land?.log||[];for(let i=0;i<l.length;i+=60)this.nt.L.send(['Tl',l.slice(i,i+60)])}
  net(k,e,h,host){if(k==='Te'&&host&&this.nt.guest){const s=[e[1],e[2]].map(v=>clamp(v|0,0,2)),q=this.nt.myT?[s[1],s[0]]:s;if(e[3])this.fs=q;else if(!this.a.done){this.sc=q;this.brk()}return}if(k==='Tl'&&host&&this.nt.guest&&Array.isArray(e[1])){const L=this.w.land;for(const c of e[1].slice(0,60))if(Array.isArray(c)&&c.every(Number.isFinite)&&c[0]>0&&c[0]<176&&c[1]>0&&c[1]<112&&!(L.log||[]).some(q=>Math.abs(q[0]-c[0])<.15&&Math.abs(q[1]-c[1])<.15))L.crater(c[0],c[1],clamp(c[2],.5,5),clamp(c[3],.05,1.5))}}
};
