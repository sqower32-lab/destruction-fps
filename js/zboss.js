// Apokalipsa: bossowie z fazami, tajna misja złożona z kroków opisanych w mapie i ewakuacja śmigłowcem.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {ZK} from './zombie.js';
import {Z as ZG} from './zrend.js';
import {plate,GLOW} from './zstuff.js';
import {clearLine} from './gi.js';
import {clamp,damp,lerp,rnd,pick,smooth,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),UP=V(0,1,0),_t=V(),$=i=>document.getElementById(i),RY={s:0,n:Math.PI,e:Math.PI/2,w:-Math.PI/2};
export const BN={bur:['Burzyciel','Świecące narośle na plecach to jego słaby punkt'],low:['Łowca','Trzymajcie się razem, szuka samotnych'],kol:['Kolos','Rozstrzelaj trzy żółte worki'],mat:['Matka','Rdzeń w piersi odsłania się, gdy krzyczy']};
export class Boss{
  constructor(Z){this.Z=Z;this.list=[];this.wait=[]}
  get w(){return this.Z.w}get H(){return this.Z.H}
  // wejście: miejsce osiągalne dla burzących ściany, zapowiedź i ryk
  enter(kind,at,name){const Z=this.Z;let p=at?V(at[0],0,at[1]):Z.place('czo');if(!p){this.wait.push([kind,at,name]);return null}if(at){const q=Z.w.nav.cell(p);if(q>=0)Z.w.nav.pos(q,p)}const z=Z.spawn(kind,p,at?{rise:1}:{});z.name=name||BN[kind][0];z.fz=1;z.ab=3;z.cdA={};this.list.push(z);Z.g.ui.banner(z.name,BN[kind][1]);this.H.snd('roar',z);this.w.shake=Math.max(this.w.shake,.6);Z.nt?.boss?.(z);return z}
  dead(z){const i=this.list.indexOf(z);if(i>=0)this.list.splice(i,1);this.H.burst(z.at('chest',0,1.2,0),2.4,[.5,.16,.10]);this.w.shake=.8}
  // próg zdrowia otwiera kolejną fazę
  phase(z){z.fz=Math.min(3,(z.fz||1)+1);const H=this.H;z.act={k:'x',t:0,T:2.0,f_:(a,dt)=>{if(!a.d&&a.t>.5){a.d=1;H.snd('roar',z);this.w.fx?.ring?.(z.eye(V()),7);this.w.shake=Math.max(this.w.shake,.7);this.Z.call(z,2+this.Z.sq+z.fz)}}};z.link=z.air=null;z.play('roar',.12);this.Z.ui.warn(`${z.name}: faza ${z.fz}`)}
  think(z,t,h){const H=this.H,w=this.w,k=z.kind,f=z.fz,T=w.time,c=z.cdA,ok=(n,s)=>{if((c[n]||0)>T)return false;c[n]=T+s;return true},sees=()=>w.sees(z.eye(_t),t.eye),lvl=Math.abs(t.p.y-z.p.y)<1.2;const hp=z.hp/z.max;
    if(k!=='kol'&&(f===1&&hp<.62||f===2&&hp<.28)){this.phase(z);return}
    if(k==='bur'){z.sp=2.3+(f-1)*.75;if(h>6&&h<18&&lvl&&clearLine(z.eye(V()),t.eye)&&ok('ch',f>2?6:9)){z.act={k:'roar1',t:0,T:.75,tg:t};z.play('roar',.12);H.snd('roar',z);return}
      if(h>9&&sees()&&ok('ro',f>1?5:8)){this.rock(z,t);return}if(h<5&&ok('sl',4)){z.attack(t);return}}
    else if(k==='low'){z.sp=5.8+f*.35;if(h>3.2&&h<11&&Math.abs(t.p.y-z.p.y)<4&&sees()&&ok('le',f>2?2.0:3.4)){z.leap(t,4.8);return}
      if(f>1&&h>4&&ok('hi',f>2?9:13)){this.fade(z,t);return}}
    else if(k==='kol'){z.sp=1.6+(f-1)*.35;if(h>5&&h<20&&sees()&&ok('sp',f>1?3.6:5.5)){this.spit(z,t,f>1?3:1,'spit');return}if(h<4.6&&ok('sl',3.4)){z.attack(t);return}if(f>1&&h<9&&ok('ri',9)){this.rings(z);return}}
    else{z.sp=1.6+f*.35;z.keep=f>2?0:8;if(ok('sc',f>2?9:13)){this.chant(z);return}if(h>4&&h<22&&sees()&&ok('sp',f>1?2.6:4)){this.spit(z,t,f,'spit');return}if(h<4&&ok('pu',7)){this.shove(z);return}}}
  rock(z,t){const H=this.H;z.act={k:'x',t:0,T:1.6,tg:t,f_:(a,dt)=>{z.face(t.p.x,t.p.z,dt,5);if(!a.d&&a.t>.82){a.d=1;H.toss(z,z.at('handR',.1,1,0,V()),V(t.p.x+t.v.x*.6,t.p.y+.6,t.p.z+t.v.z*.6),{k:'rock',s:.95,v:16})}}};z.play('throw',.12)}
  spit(z,t,n,k){const H=this.H;z.act={k:'x',t:0,T:1.2,f_:(a,dt)=>{z.face(t.p.x,t.p.z,dt,5);if(!a.d&&a.t>.55){a.d=1;H.snd('swell',z);for(let i=0;i<n;i++){const s=(i-(n-1)/2)*2.2,dx=t.p.x-z.p.x,dz=t.p.z-z.p.z,l=Math.hypot(dx,dz)||1;H.toss(z,z.at('head',.12,1.62,0,V()),V(t.p.x-dz/l*s+rnd(-.5,.5),t.p.y+.2,t.p.z+dx/l*s+rnd(-.5,.5)),{k,v:13})}}}};z.play('scream',.12)}
  // kręgi kwasu wokół Kolosa: trzeba się cofnąć
  rings(z){const H=this.H;z.act={k:'x',t:0,T:1.8,f_:a=>{if(!a.d&&a.t>.9){a.d=1;H.quake(z,5.5);for(let i=0;i<7;i++){const b=i/7*6.283;H.later(rnd(.5),()=>H.pool(V(z.p.x+Math.cos(b)*4,z.p.y,z.p.z+Math.sin(b)*4),1.7,7,14))}}}};z.play('slam',.12)}
  // Łowca znika i pojawia się za plecami najbardziej samotnego gracza
  fade(z,t){const H=this.H,Z=this.Z,n=this.w.nav;z.act={k:'x',t:0,T:2.4,f_:a=>{if(a.t>.35&&!a.d){a.d=1;H.burst(z.at('chest',0,1.2,0),1.4,[.10,.05,.16]);H.snd('leap',z);z.hid=true;z.under=1;z.on_(false)}if(a.t>1.7&&!a.e){a.e=1;const y=(t.yaw??0),b=[2.4,3.2,-2.4].map(d=>n.cell(V(t.p.x+Math.sin(y)*d,t.p.y,t.p.z+Math.cos(y)*d))).find(q=>q>=0);if(b!==undefined){n.pos(b,z.p);z.base=z.p.y;z.q=-1}H.burst(V(z.p.x,z.p.y+1,z.p.z),1.4,[.10,.05,.16]);z.hid=false;z.under=0;z.on_(true);H.snd('scream',z)}}};z.play('swell',.1)}
  // Matka: krzyk ściąga hordę, a rdzeń przez chwilę nie jest osłonięty
  chant(z){const H=this.H,Z=this.Z;z.act={k:'x',t:0,T:3.4,f_:a=>{z.open=a.t>.5?1:0;z.glow=2;if(!a.d&&a.t>.55){a.d=1;H.scream(z)}if(a.t>1.5&&!a.e){a.e=1;Z.call(z,1+z.fz);z.play('scream',.2)}},end:()=>{z.open=0}};z.play('scream',.15)}
  shove(z){const H=this.H;z.act={k:'x',t:0,T:1.1,f_:a=>{if(!a.d&&a.t>.4){a.d=1;this.w.fx?.ring?.(V(z.p.x,z.p.y+1,z.p.z),5,[2,.6,2.6]);for(const t of H.foes())if(t.alive&&t.p.distanceTo(z.p)<5){z.deal(t,.5);if(t===this.Z.g.pl){const d=t.p.clone().sub(z.p).setY(0).normalize();t.v.addScaledVector(d,13);t.v.y+=4;t.gr=false}}}}};z.play('roar',.1)}
  update(dt){if(this.wait.length&&(this.wt=(this.wt||0)-dt)<=0){this.wt=1;const q=this.wait.shift();this.enter(...q)}for(const z of this.list)if(z.kind==='low'&&z.hid&&!z.act){z.hid=false;z.under=0;z.on_(true)}}
  end(){this.list=[]}
}
// ================================================================ tajna misja
export const QREW={zmiasto:'z_miasto',zbaza:'z_baza',zszpital:'z_szpital',zoboz:'z_oboz',zreaktor:'z_reaktor'};
export class Quest{
  constructor(Z,D){this.Z=Z;this.D=D;this.i=0;this.obj=[];this.known=0;this.c=0;this.fin=0;this.G=new THREE.Group();Z.w.scene.add(this.G);this.pl=(D.plates||[]).map(p=>this.plate(p));this.R=Math.random;this.step()}
  get s(){return this.D.steps[this.i]}
  mesh(n,x,y,z,s=1,glow){const m=new THREE.Mesh(A.big[n]||A.props.props[n]?.geo,glow?GLOW(glow):M.world);m.layers.set(glow?0:2);m.position.set(x,y,z);m.scale.setScalar(s);this.G.add(m);return m}
  halo(m){const h=new THREE.Mesh(new THREE.SphereGeometry(.05,6,5),new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.2,1.2)}));h.layers.set(0);h.position.y=.34;m.add(h);return h}
  clean(){for(const o of this.obj){o.m?.removeFromParent();const i=this.Z.S.L.indexOf(o);if(i>=0)this.Z.S.L.splice(i,1)}this.obj=[]}
  add(o){this.Z.S.add(o);this.obj.push(o);return o}
  // --- kolejny krok: przygotowuje przedmioty i czeka na zdarzenie ---
  step(){this.clean();const s=this.s,Z=this.Z;this.c=0;this.n=s?.c||1;if(!s){this.win();return}
    if(s.k==='take'){const P=s.at.slice().sort(()=>Math.random()-.5).slice(0,this.n);this.n=P.length;P.forEach((p,j)=>{const m=this.mesh(s.n,p[0],p[1],p[2],s.sc||1.25);m.rotation.y=rnd(6);this.halo(m);this.add({k:'q',p:V(p[0],Math.max(p[1],Math.floor(p[1]/3.5)*3.5+.9),p[2]),r:1.9,m,y:p[1],hint:()=>({t:s.h||'Podnieś'}),act:()=>{this.pick(j);return true},j})})}
    else if(s.k==='gens'){if(Z.S.gens>=(Z.S.gn||0)&&Z.S.gn){this.next();return}}
    else if(s.k==='use'||s.k==='soul'){const[x,y,z,d]=s.at,m=this.mesh(s.n,x,y,z,s.sc||1);m.rotation.y=RY[d]||0;if(s.k==='soul')this.sm=m;const f=V(Math.sin(RY[d]||0),0,Math.cos(RY[d]||0));if(s.k==='use')this.add({k:'q',p:V(x+f.x*.4,y>2.6?y:Math.max(y,.9),z+f.z*.4),r:2.2,m,hold:s.T||2.5,n:s.w||'Uruchamiasz',hint:()=>({t:s.h||'Użyj',h:1}),act:()=>{this.did();return true}});else this.obj.push({m})}
    else if(s.k==='seq'){this.sq=[];const o=s.at.map((_,j)=>j).sort(()=>Math.random()-.5);this.ord=s.ord||o;s.at.forEach((p,j)=>{const m=this.mesh('zasil',p[0],p[1],p[2],.72),d=this.mesh('zasil_d',p[0]+Math.sin(RY[p[3]])*.09,p[1],p[2]+Math.cos(RY[p[3]])*.09,.72);m.rotation.y=d.rotation.y=RY[p[3]];d.rotation.order='YXZ';d.rotation.x=1;const t=plate(.42,.42,(x,W)=>{x.fillStyle='rgba(10,14,16,.92)';x.fillRect(0,0,W,W);x.fillStyle=['#ff6a5a','#ffd21f','#5bd6ff','#8be06a','#d6a2ff'][j];x.beginPath();x.arc(W/2,W/2,W*.32,0,7);x.fill()},1.6);t.position.set(m.position.x+Math.sin(RY[p[3]])*.03,p[1]+.55,m.position.z+Math.cos(RY[p[3]])*.03);t.rotation.y=RY[p[3]];this.G.add(t);const g=new THREE.Group();this.add({k:'q',p:V(p[0]+Math.sin(RY[p[3]])*.35,p[1],p[2]+Math.cos(RY[p[3]])*.35),r:1.9,m:{removeFromParent:()=>{m.removeFromParent();d.removeFromParent();t.removeFromParent()}},d,j,hint:()=>this.sq.includes(j)?null:{t:'Przestaw dźwignię'},act:()=>{this.lever(j);return true}})})}
    else if(s.k==='shoot'){s.at.forEach((p,j)=>{const m=this.mesh(s.n||'w_x2',p[0],p[1],p[2],s.sc||1.1,s.col||[4,2.6,.5]);this.obj.push({m,p:V(...p),j,shot:1})})}
    else if(s.k==='boss'){Z.w.later(2.5,()=>{if(Z.fin||this.s!==s||Z.nt?.guest)return;const L=[s.b].flat();this.n=L.length;this.bz=L.map((b,j)=>Z.boss.enter(b,[s.at[0]+j*5,s.at[1]],[s.nm].flat()[j])).filter(Boolean);this.n=Math.max(1,this.bz.length);for(const z of this.bz){z.hp=z.max=Math.round(z.max*(L.length>1?.9:1.35));z.secret=1}})}
    if(this.known)Z.ui.quest(this)}
  pick(j){const o=this.obj.find(o=>o.j===j&&!o.off);if(!o)return;o.off=1;o.m.removeFromParent();this.Z.g.audio.mech?.('in');this.learn();this.did()}
  learn(){if(this.known)return;this.known=1;this.Z.stats.sec++;this.Z.earn(500,'dev');this.Z.g.ui.banner('Tajna misja: '+this.D.t,this.D.steps[0].say||'')}
  // jeden element kroku zrobiony
  did(net){const s=this.s,Z=this.Z;if(!s)return;this.c++;if(!net)Z.nt?.quest?.(this.i,this.c);if(s.k==='use')this.obj.forEach(o=>o.off=1);if(this.c>=this.n){if(this.i>0||s.k!=='take')Z.earn(500,'dev');if(s.open)Z.S.unlock(s.open);if(this.i>0&&s.say)Z.g.ui.banner(s.say.length<34?s.say:'Dalej',s.say.length<34?'':s.say);else if(this.i>0)Z.g.audio.chime?.(1);this.next()}else if(this.known){Z.g.ui.toast(`${this.c} z ${this.n}`);Z.ui.quest(this)}}
  next(){this.i++;this.step()}
  lever(j){const Z=this.Z,n=this.sq.length;Z.g.audio.mech?.('sw');if(this.ord[n]===j){this.sq.push(j);const o=this.obj.find(o=>o.j===j);if(o)o.d.rotation.x=2.1;this.c=this.sq.length;this.n=this.ord.length;Z.g.audio.uiTick?.(700+n*160);if(this.c>=this.n){this.c--;this.did()}else Z.ui.quest(this)}else{this.sq=[];this.c=0;for(const o of this.obj)if(o.d)o.d.rotation.x=1;Z.g.audio.zom?.(null,'deny');Z.g.ui.toast('Zła kolejność, od początku');Z.call({p:Z.g.pl.p},3);Z.ui.quest(this)}}
  ev(k,n){if(this.s?.k==='gens'&&k==='gen'&&n>=this.Z.S.gn){this.known||this.learn();this.did()}}
  kill(z,o){const s=this.s,Z=this.Z;if(!s)return;if(s.k==='soul'&&this.known&&D2(z.p,V(s.at[0],0,s.at[2]))<s.r){const a=z.eye(V()),b=V(s.at[0],s.at[1]+1.4,s.at[2]);Z.w.fx?.line?.(a,b,.05,[2.4,.8,4.5],.45,{a:.8});Z.w.audio?.zom?.(b,'elec');this.did()}if(s.k==='boss'&&this.bz?.includes(z)){this.bz.splice(this.bz.indexOf(z),1);this.did()}}
  // strzał w świecący cel
  shot(o,dir,end){if(this.s?.k!=='shoot')return;for(const q of this.obj)if(q.shot&&!q.off){const d=q.p.clone().sub(o),t=d.dot(dir);if(t<0||d.addScaledVector(dir,-t).length()>.45||end&&o.distanceTo(end)<t-.6)continue;q.off=1;q.m.removeFromParent();this.Z.w.fx?.sparks(q.p,UP,20,6);this.Z.g.audio.uiTick?.(1200);this.n=this.s.at.length;this.learn();this.did();break}}
  map(dot){if(!this.known||!this.s)return;const s=this.s;if(s.k==='use'||s.k==='soul')dot({x:s.at[0],y:s.at[1],z:s.at[2]},'#d6a2ff',0,5.4);else if(s.k==='take'&&this.i>0||s.k==='seq')for(const o of this.obj)if(!o.off)dot(o.p,'#d6a2ff',0,4.6)}
  // --- płyty naciskowe: cały skład musi stanąć na nich jednocześnie ---
  plate(p){const m=this.mesh('dysza',p[0],p[1]+.01,p[2],1.5);const g=new THREE.Mesh(new THREE.RingGeometry(.44,.54,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(.4,.9,1.4),transparent:true,opacity:.8}));g.layers.set(0);g.position.set(p[0],p[1]+.09,p[2]);this.G.add(g);return{p:V(p[0],p[1],p[2]),g,on:0}}
  plates(){if(this.pd||!this.pl.length)return;const Z=this.Z,need=Math.min(this.pl.length,Z.sq),L=Z.men();let n=0;for(const q of this.pl){q.on=L.some(t=>Math.abs(t.p.y-q.p.y)<.9&&D2(t.p,q.p)<.75);if(q.on)n++;q.g.material.color.setRGB(...(q.on?[.6,5,1.2]:[.4,.9,1.4]))}if(n>=need){this.pd=1;Z.stats.sec++;for(const q of this.pl)q.g.material.color.setRGB(5,3.6,.6);Z.earn(2000,'dev');Z.free+=2;Z.g.ui.banner(Z.sq>1?'Wspólny sekret':'Sekret odkryty','2000 punktów i dwa darmowe losowania');Z.g.audio.trick?.(2,false);Z.nt?.plates?.()}}
  update(dt){const t=this.Z.t;for(const o of this.obj)if(o.k==='q'&&o.y!==undefined&&!o.off){o.m.rotation.y+=dt*.9;o.m.position.y=o.y+.04*Math.sin(t*2+o.j)}else if(o.shot&&!o.off)o.m.rotation.y+=dt*2;if((this.pt=(this.pt||0)-dt)<=0){this.pt=.2;this.plates()}if(this.s?.k==='soul'&&this.sm&&this.known&&Math.random()<dt*8){const p=this.s.at;this.Z.w.fx?.sparks(V(p[0],p[1]+1.5,p[2]),UP,2,2)}}
  // --- ukończenie: broń, unikalny zastrzyk, kamuflaż i osiągnięcie ---
  win(){if(this.fin)return;this.fin=1;const Z=this.Z,g=Z.g,y=Z.you,id=QREW[Z.w.map.id],v=g.vault.v;Z.ui.quest(null);Z.earn(5000,'gift');Z.maxP=9;if(Z.g.pl.alive){if(!Z.perks.includes('uni'))Z.addPerk('uni');Z.give('coil',1,{k:'coil',lv:3,el:'prad',sp:'„Gromobój”'})}if(id&&!v.own.includes(id)){v.own.push(id);g.save();g.ui.unlock('coil',id,this.D.skin||'Kamuflaż z tajnej misji',`Nagroda za misję „${this.D.t}”`)}g.ui.banner(this.D.done||'Tajna misja ukończona','Gromobój, Drugie Serce, kamuflaż i 5000 punktów');g.audio.trick?.(3,false);const p=g.pl.p;for(let i=0;i<60;i++){const a=i/60*18.8;Z.w.fx?.add(V(p.x+Math.cos(a)*(1+i*.03),p.y+.1+i*.04,p.z+Math.sin(a)*(1+i*.03)),V(0,3,0),{ty:2,life:1.2,s0:.03,c:[2.4,1.2,6],g:0,drag:1})}g.set.zq={...(g.set.zq||{}),[Z.w.map.id]:1};g.save()}
  end(){this.clean();this.G.removeFromParent()}
}
// ================================================================ ewakuacja
export class Exit{
  constructor(Z){this.Z=Z;const D=Z.D,w=Z.w;this.from=8;this.ok=!!D.lz&&!!D.radio;this.on=0;this.st='';if(!this.ok)return;const q=D.radio;this.lz=V(D.lz[0],D.lz[2]||0,D.lz[1]);this.lz.y=w.floorAt?.(this.lz.x,this.lz.y+1,this.lz.z)??this.lz.y;this.r=D.lzr||5;Z.S.put('radio',q);Z.S.col(q.x,q.y||0,q.z,.34,.4,.25,q.r||0);this.o=Z.S.add({k:'radio',p:Z.S.off(q,0,.5).setY((q.y||0)+.9),r:2,hold:2,n:'Wzywasz śmigłowiec',hint:()=>this.on?null:Z.wave<this.from?{t:`Radiostacja. Ewakuacja od fali ${this.from}`}:this.cool>Z.t?{t:'Radiostacja stygnie'}:{t:'Wezwij ewakuację',h:1},act:()=>{if(this.on||Z.wave<this.from||this.cool>Z.t)return false;this.call();return true}})}
  get hold(){return this.on}
  call(net){const Z=this.Z;this.on=1;this.st='call';this.t=80;Z.st_='run';Z.exitN=1;Z.g.ui.banner('Ewakuacja wezwana','Śmigłowiec będzie za 80 sekund. Idzie na Was wielka horda');Z.g.audio.siren?.(this.lz.clone().setY(8));Z.nt?.exit?.('call');this.ring=Z.g.ev.ring(this.lz,this.r,[.6,5,1.4]);this.ring.material.opacity=.7;}
  // w czasie czekania horda nie ma końca
  feed(){const Z=this.Z;if(Z.queue.length<10)for(let i=0;i<10;i++)Z.queue.push(pick(['zw','zw','bie','bie','wsp','pel',Z.wave>9?'pan':'zw',Math.random()<.2?'czo':'wyb']));Z.tac='okr'}
  heli(){const s=this.Z.w.scene,g=this.h=new THREE.Group(),h=A.air?.heli;if(h){const b=new THREE.Mesh(h.geo.body,M.world);b.layers.set(2);g.add(b);for(const[n,k]of[['rotor',0],['tail',1]]){const m=new THREE.Mesh(h.geo[n],M.world);m.layers.set(2);m.position.set(...h.at[n]||[0,2,0]);g.add(m);this[n]=m}}s.add(g)}
  update(dt){if(!this.on&&!this.h)return;const Z=this.Z,w=Z.w,pl=Z.g.pl;this.t-=dt;if(this.ring)this.ring.material.opacity=.45+.3*Math.sin(Z.t*4);if(this.on&&Math.random()<dt*18)w.fx?.add(V(this.lz.x+rnd(-.2,.2),this.lz.y+.1,this.lz.z+rnd(-.2,.2)),V(rnd(-.2,.2),rnd(1.4,2.4),rnd(-.2,.2)),{life:3.2,s0:.2,s1:1.6,c:[.12,.75,.22],a:.5,drag:.3});
    if(this.h){this.ht+=dt;const a=clamp(this.ht/9),k=this.st==='go'?-smooth(clamp((this.gt+=dt)/7)):1-smooth(a),P=this.lz,L=this.st==='go'?-k:k;this.h.position.set(P.x+(this.st==='go'?-1:1)*L*70,P.y+1.0+L*34+.10*Math.sin(Z.t*1.6),P.z+L*30);this.h.rotation.set(0,Math.atan2(-30,70)+Math.PI,this.st==='go'?-.14*L:.12*L,'YXZ');if(this.rotor)this.rotor.rotation.y+=dt*34;if(this.tail)this.tail.rotation.z+=dt*40;if((this.ch=(this.ch||0)-dt)<=0){this.ch=.145;w.audio?.zom?.(this.h.position,'chop')}if(L<.25&&w.q.parts>300)for(let i=0;i<2;i++){const b=rnd(6.283);w.fx?.add(V(P.x+Math.cos(b)*2,P.y+.1,P.z+Math.sin(b)*2),V(Math.cos(b)*9,rnd(.2,1),Math.sin(b)*9),{life:.8,s0:.2,s1:1.4,c:[.5,.46,.4],a:.25,drag:1.2})}w.shake=Math.max(w.shake,.14*(1-L))}
    if(this.st==='call'){if(this.t<9&&!this.h){this.heli();this.ht=0;Z.g.ui.banner('Śmigłowiec nadlatuje','Biegnij do zielonego kręgu')}if(this.t<=0){this.st='land';this.t=45;this.in=0;Z.g.ui.banner('Wsiadajcie!','Stańcie w zielonym kręgu. Odleci za 45 sekund');Z.nt?.exit?.('land')}}
    else if(this.st==='land'){const inn=p=>D2(p,this.lz)<this.r&&Math.abs(p.y-this.lz.y)<2,M_=Z.men(),n=M_.filter(t=>inn(t.p)).length,me=pl.alive&&!pl.dn&&inn(pl.p);this.inn=n;this.of=M_.length;if(n&&n===M_.length)this.in+=dt;else if(me||n)this.in=Math.max(0,this.in-dt*.5);if(!Z.nt?.guest){if(this.in>3||this.t<=0&&n){this.leave(true);return}if(this.t<=0)this.leave(false)}}
    else if(this.st==='go'&&this.gt>7&&!Z.fin){this.h?.removeFromParent();this.h=null;this.on=0;this.st='';this.cool=Z.t+90}}
  leave(ok){const Z=this.Z;Z.nt?.exit?.(ok?'win':'lost');this.ring?.removeFromParent();this.ring=null;this.st='go';this.gt=0;if(ok){for(const b of Z.all)if(b.alive&&!b.dn){b.pts+=3000;b.tot+=3000}Z.g.ui.banner('Udało się!','Śmigłowiec zabiera Was z miasta');Z.g.earn(150,'win');Z.g.pl.safe=1e9;Z.finish(true)}else{Z.g.ui.banner('Śmigłowiec odleciał','Radiostacja będzie gotowa za półtorej minuty');Z.queue.length=Math.min(Z.queue.length,6);this.on=0}}
  map(dot){if(this.on)dot(this.lz,'#5dffa8',0,7);else if(this.ok&&this.Z.wave>=this.from)dot(this.o.p,'#5dffa8',0,4)}
  end(){this.h?.removeFromParent();this.ring?.removeFromParent()}
}
