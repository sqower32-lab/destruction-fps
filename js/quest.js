// Drugi sekret mapy: po pięciu symbolach mapa daje zadania, a ostatnie zmienia ją do końca meczu.
// Stan prowadzi gospodarz (albo gracz sam); u kolegów to samo rysuje się ze stanu przysłanego przez sieć.
import * as THREE from 'three';
import {A,geo} from './assets.js';
import {M,SKYU,U} from './render.js';
import {waterMat} from './extras.js';
import {ACC} from './acc.js';
import {rng,clamp,rnd,lerp,smooth,damp} from './util.js';
import {finals,FINN} from './finaly.js';
import {tasks} from './zadania.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const geo_=()=>A.questP||=fetch('assets/quest.json').then(r=>r.json()).then(d=>{const o={};for(const k in d)o[k]=geo(d[k]);return A.quest=o}).catch(()=>{A.questP=null});
// s = kolejne zadania, f = co się dzieje na końcu
export const QUEST={
  zapora:{s:['valve','code','trop'],f:'dam'},atom:{s:['fuse','code','trop'],f:'nuke',end:[69.2,0,54.6,-1.5708]},
  kompleks:{s:['fuse','shoot','nies'],f:'prad'},kopalnia:{s:['valve','shoot','hold'],f:'metan'},metro:{s:['fuse','code','trop'],f:'quake'},budowa:{s:['code','fuse','hold'],f:'dzwig'},
  port:{s:['valve','hold','code'],f:'kont'},platforma:{s:['valve','shoot','trop'],f:'pozar'},zatoka:{s:['shoot','valve','hold'],f:'tide'},uzdro:{s:['valve','fuse','nies'],f:'gejzer'},
  osiedle:{s:['shoot','bieg','code'],f:'gazo'},noc:{s:['fuse','bieg','code'],f:'mrok'},klasztor:{s:['code','nies','shoot'],f:'dzwon'},browar:{s:['valve','nies','fuse'],f:'piwo'},dzungla:{s:['shoot','trop','hold'],f:'zarod'},
  ksiezyc:{s:['hold','fuse','code'],f:'meteor'},kosmodrom:{s:['fuse','hold','code'],f:'grav'},orbita:{s:['fuse','code','hold'],f:'wir'},mars:{s:['hold','valve','bieg'],f:'pyl'},
  lotnisko:{s:['hold','fuse','code'],f:'samolot'},baza:{s:['code','bieg','hold'],f:'salwa'},rafineria:{s:['valve','shoot','code'],f:'lancuch'},medyna:{s:['shoot','code','bieg'],f:'storm'},lodowiec:{s:['fuse','valve','hold'],f:'mroz'},
  reaktor:{s:['valve','fuse','code'],f:'melt'}};
const COL=[['czerwona',[6,.5,.3],'przełącz czerwoną dźwignię'],['niebieska',[.4,1.6,7],'przełącz niebieską dźwignię'],['żółta',[6,4,.4],'przełącz żółtą dźwignię']];
export const TASK={
  valve:{t:'Odkręć trzy zawory',n:3,T:80,late:'Zawory się zakręciły, zacznij od nowa'},
  code:{t:'Sprawdź kolejność na konsoli i przełącz dźwignie',n:3},
  fuse:{t:'Znajdź trzy bezpieczniki i włóż je do skrzynki',n:4},
  trop:{n:3},bieg:{n:5,late:'Za wolno, zacznij trasę od początku'},nies:{n:3},
  hold:{t:'Stój przy nadajniku, aż skończy nadawać',n:100},
  shoot:{t:'Zestrzel pięć czujników',n:5,T:60,late:'Czujniki się włączyły, zacznij od nowa'},
  end:{t:'Znajdź ostatnią konsolę i ją uruchom',n:1}};
export const FIN={
  dam:['Tama pęka','Woda zaraz zaleje dolinę'],nuke:['Bomba uzbrojona','Zaraz wybuchnie'],quake:['Mapa się wali','Uciekaj z budynków'],tide:['Woda się podnosi','I już nie opadnie'],
  blood:['Krwawy księżyc','Każde zabójstwo leczy 40 zdrowia'],grav:['Grawitacja wyłączona na stałe','Skacz pod sufit'],storm:['Burza bez końca','Widać tylko na kilkanaście metrów'],melt:['Reaktor się topi','Trzymaj się z dala od hali reaktora'],...FINN};
const NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
const RG=new THREE.RingGeometry(.93,1,60).rotateX(-Math.PI/2);
export class Quest{
  constructor(sec){this.sec=sec;this.g=sec.g;this.w=sec.w;this.id=sec.id;this.D=QUEST[this.id];this.i=-1;this.on=0;this.n=0;this.t=0;this.ord=[0,1,2];this.ft=-1;this.d=[];this.o=[];this.zs=[];this.jt=[];this.pz=[];this.nt=0;if(this.D){geo_();this.spots()}}
  get host(){const n=this.g.net;return!n?.on||n.host}
  get kind(){return this.i<0||!this.D?null:this.i<3?this.D.s[this.i]:'end'}
  get live(){return this.i>=0&&this.ft<0&&!this.sg}
  // --- miejsca: przy ścianach i na otwartym, zawsze te same dla danej mapy ---
  spots(){const w=this.w,n=w.nav,C=[...w.reach||[]],R=rng([...this.id+'zadania'].reduce((a,c)=>a*33+c.charCodeAt(0)|0,11)>>>0),all=[],B=w.map.b;this.W=[];this.O=[];this.F=[];this.S=[];if(!C.length)return;
    const far=(p,m)=>all.every(q=>q.distanceTo(p)>=m),free=(p,r)=>{let f=0;for(let a=0;a<8;a++){const k=n.id(p.x+Math.cos(a*.785)*r,p.z+Math.sin(a*.785)*r,p.y>1.8?1:0);if(k>=0&&n.ok(k)&&Math.abs(n.pos(k).y-p.y)<.3)f++}return f},yes=p=>p.x>B.x0+3&&p.x<B.x1-3&&p.z>B.z0+3&&p.z<B.z1-3&&!(this.D.no||[]).some(q=>p.x>q[0]&&p.x<q[2]&&p.z>q[1]&&p.z<q[3]);
    const wall=(p,y,l)=>{for(const d of[0,1,2,3].sort(()=>R()-.5)){const v=V(Math.cos(d*1.5708),0,Math.sin(d*1.5708)),H=[0,-.4,.4].map(s=>w.ray(V(p.x-v.z*s,y,p.z+v.x*s),v,l));if(H.every(h=>h&&!['glass','prop','veh'].includes(h.data.t)&&Math.abs(h.normal.y)<.1&&!h.data.p?.door&&Math.abs(h.t-H[0].t)<.08))return{q:H[0].point.clone(),n:H[0].normal.clone()}}return null};
    const seek=(L,N,f)=>{for(let k=0;k<2600&&L.length<N;k++){const p=n.pos(C[R()*C.length|0]).clone(),m=Math.max(6,22-k*.012);if(!yes(p)||!far(p,m))continue;const s=f(p);if(s){all.push(s.p);L.push(s)}}};
    seek(this.O,2,p=>p.y<1&&!w.map.inside(p.x,p.z)&&free(p,1.3)===8?{p,r:R()*6.28}:null);
    seek(this.W,8,p=>{const h=wall(p,p.y+1,1.5);if(!h||free(p,.6)<5)return null;const q=V(h.q.x+h.n.x*.42,p.y,h.q.z+h.n.z*.42);return{p:q,r:Math.atan2(h.n.x,h.n.z)}});
    seek(this.F,3,p=>w.map.inside(p.x,p.z)&&free(p,.7)>=6?{p,r:R()*6.28}:null);if(this.F.length<3)seek(this.F,3,p=>free(p,.7)>=6?{p,r:R()*6.28}:null);
    seek(this.S,5,p=>{const y=p.y+2.35,h=wall(p,y,3.2);return h?{p:V(h.q.x+h.n.x*.10,y,h.q.z+h.n.z*.10),r:Math.atan2(h.n.x,h.n.z)}:null});
    const e=this.D.end;this.E=e?{p:V(e[0],e[1],e[2]),r:e[3]||0}:this.O[1]||this.W[7]||this.F[0];this.ok=this.O.length>0&&this.W.length>=7&&this.F.length>=3&&this.S.length>=5&&!!this.E}
  // co stoi na mapie w danym zadaniu
  place(){const k=this.kind,W=this.W,f=this.i*0+(this.i>1?4:this.i===1?3:0),at=(j)=>W[(f+j)%W.length];
    if(k==='valve')return[0,1,2].map(j=>({...at(j),m:'zawor',h:'odkręć zawór'}));
    if(k==='code')return[...[0,1,2].map(j=>({...at(j),m:'dzwignia',h:COL[j][2],c:COL[j][1]})),{...this.O[0],m:'con',h:'sprawdź kolejność'}];
    if(k==='fuse')return[...this.F.map(s=>({...s,m:'bezp',h:'weź bezpiecznik',fl:1})),{...at(3),m:'skrzynka',h:'włóż bezpieczniki'}];
    if(k==='hold')return[{...this.O[0],m:'nadajnik',ring:5.5}];
    if(k==='shoot')return this.S.map(s=>({...s,m:'czujnik',hit:1}));if(k==='end')return[{...this.E,m:'con',h:'uruchom konsolę'}];return this.place2(k,at)||[]}
  // --- przebieg (tylko u gospodarza) ---
  open(){if(this.i<0&&this.ok&&this.host){this.i=clamp(this.sec.s.z|0,0,3);this.fresh();this.push()}}
  fresh(){this.on=0;this.n=0;this.t=0;this.hd_=[null,null,null];if(this.kind==='code'||this.kind==='trop')this.ord=[0,1,2].sort(()=>Math.random()-.5)}
  next(){this.i++;this.fresh();this.push()}
  act(j,by){if(!this.live)return;const k=this.kind,b=1<<j;if(k==='trop'||k==='bieg'||k==='nies'){const r=this.act2(k,j,by);return r===2?this.next():r?this.push():undefined}if(k==='valve'){if(this.on&b)return;this.on|=b;if(!this.t)this.t=TASK.valve.T;if(this.on===7)return this.next()}
    else if(k==='code'){if(j===3||this.on&b)return;if(this.ord[this.n]===j){this.on|=b;if(++this.n===3)return this.next()}else{this.on=this.n=0;this.bad=(this.bad||0)+1}}
    else if(k==='fuse'){if(j===3){if(this.on!==7)return;return this.next()}if(this.on&b)return;this.on|=b}
    else if(k==='shoot'){if(this.on&b)return;this.on|=b;if(!this.t)this.t=TASK.shoot.T;if(this.on===31)return this.next()}
    else if(k==='end'){if(this.cdE>this.w.time)return;const A_=this.g.arena;if(!(A_&&this.g.ai.list.length&&this.hunt0(by))){this.by=by;this.ft=0}this.push();return}else return;this.push()}
  // --- stan i sieć ---
  st(){return[this.i,this.on,this.n,Math.round(this.t),this.ord,this.ft<0?-1:+this.ft.toFixed(1),this.by??-1,this.bad||0,this.kind==='nies'?this.hd_:0,this.sg?this.sgs():0,Math.max(0,+((this.cdE||0)-this.w.time).toFixed(1)),this.rk_||0]}
  push(){const s=this.st(),n=this.g.net;this.show(s);if(n?.on&&n.host)n.L.send(['Q','s',s])}
  full(){if(this.i>=0)this.g.net.L.send(['Q','s',this.st()])}
  ev(e,h,isHost){const g=this.g,n=g.net;if(!this.D)return;if(e[1]==='s'&&isHost&&!n.host){const s=e[2];if(!Array.isArray(s)||!(s[0]>=0&&s[0]<4))return;this.i=s[0]|0;this.on=s[1]|0;this.n=+s[2]||0;this.t=clamp(+s[3]||0,0,200);if(Array.isArray(s[4])&&s[4].length===3)this.ord=s[4].map(x=>clamp(x|0,0,2));this.by=s[6];this.hd_=Array.isArray(s[8])?s[8].slice(0,3).map(x=>typeof x==='number'?x:null):[null,null,null];const f=+s[5];this.hin(s);this.show(s);if(f>=0&&this.ft<0){this.ft=f}}
    else if(e[1]==='z'&&isHost&&!n.host){if(Array.isArray(e[2])){if(e[2][4]==='bim')this.bim();else if(this.zs.length<60)this.strike_(e[2])}}else if(n.host&&e[1]==='a')this.act(clamp(e[2]|0,0,7),h);else if(n.host&&e[1]==='g')this.open()}
  do_(j){if(this.host)this.act(j,this.g.net?.on?this.g.net.pid:-1);else this.g.net.L.send(['Q','a',j])}
  // --- rysowanie stanu ---
  clear(){for(const d of this.d)for(const m of d.l)m.removeFromParent();this.d=[]}
  mk(n,x){if(!A.quest||n==='con'&&!A.mode?.secret)return null;const m=new THREE.Mesh(n==='con'?A.mode.secret:A.quest[n],M.world);m.layers.set(2);this.w.scene.add(m);if(x){m.position.copy(x.p);m.rotation.y=x.r}return m}
  build(){this.clear();if(this.ft>=0||this.sg)return;for(const[j,s]of this.place().entries()){const d={...s,j,l:[],a:0};d.b=this.mk(s.m,s);if(!d.b){this.late=1;return}d.l.push(d.b);
      const loc=(x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),s.r).add(s.p);if(s.m==='zawor'){d.k=this.mk('zawor_k');d.k.position.copy(loc(0,1.02,.31));d.k.rotation.y=s.r;d.l.push(d.k)}
      if(s.m==='dzwignia'){d.k=this.mk('dzwignia_k');d.k.position.copy(loc(-.07,1.17,.12));d.k.rotation.set(0,s.r,0,'YXZ');d.l.push(d.k);const c=d.lp=new THREE.Mesh(new THREE.SphereGeometry(.055,14,10),new THREE.MeshBasicMaterial({color:new THREE.Color(...s.c)}));c.position.copy(loc(.12,1.36,.13));c.layers.set(0);this.w.scene.add(c);d.l.push(c)}
      if(s.fl)d.b.scale.setScalar(1.5);if(s.m==='punkt')d.b.position.x+=.5;if(s.ring){const r=d.rg=new THREE.Mesh(RG,new THREE.MeshBasicMaterial({color:new THREE.Color(.4,4,3.4),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));r.position.copy(s.p);r.position.y+=.08;r.scale.setScalar(s.ring);r.renderOrder=20;this.w.scene.add(r);d.l.push(r)}this.d.push(d)}this.late=0}
  show(s){const g=this.g,o=this.old||[-1,0,0,0,[],-1,-1,0,0,0,0,0],k=this.kind,c=this.d;this.huntShow(o,s);
    if(s[0]!==o[0]){if(s[0]>0&&s[0]<4&&this.sec.full){this.sec.s.z=s[0];g.save()}if(o[0]>=0){g.audio.chime?.(1);g.ui.banner(`Zadanie ${o[0]+1} z 4 zrobione`,this.title()||TASK[k].t);if(g.pm!=='sandbox')g.earn?.(25,'obj')}else{g.audio.trick?.(2,false);g.ui.banner('Mapa się budzi',this.title()||TASK[this.kind].t)}this.build()}
    else{const up=s[1]&~o[1];for(const d of c)if(up>>d.j&1){d.a=1;this.w.audio?.mech?.('in');if(k==='bieg')g.audio.beep?.(null,700+d.j*140);this.w.fx?.sparks(d.p.clone().setY(d.p.y+(d.hit?0:1.1)),V(0,1,0),10,3)}if(s[1]<o[1]||s[7]!==o[7]){g.audio.chime?.(0);g.ui.toast(k==='code'?'Zła kolejność, zacznij od nowa':TASK[k].late||'')}
    }
    if(!!s[9]!==!!o[9]&&s[5]<0)this.build();if(s[5]>=0&&o[5]<0){this.clear();this.start()}this.old=s.map(x=>Array.isArray(x)?x.slice():x)}
  // --- gracz przy urządzeniu ---
  near(){const p=this.g.pl;if(!this.live||!p.alive||p.veh)return null;let b=null,bd=2.1;for(const d of this.d){if(!d.h||['trop','bieg','nies'].includes(this.kind)&&!this.can2(this.kind,d)||this.kind==='end'&&this.cdE>this.w.time||this.on>>d.j&1||d.j===3&&this.kind==='fuse'&&this.on!==7)continue;const q=d.p.clone().sub(p.p),l=Math.hypot(q.x,q.z);if(l>bd||Math.abs(q.y)>1.6)continue;if(l>.7&&(q.x*p.fwd.x+q.z*p.fwd.z)/l<.35)continue;bd=l;b=d}return b}
  hint(){const d=this.near();return d?{t:d.h,k:1}:null}
  press(){const d=this.near();if(!d)return false;if(d.j===3&&this.kind==='code'){this.sec.tape(`Kolejność dźwigni: ${this.ord.map(i=>COL[i][0]).join(', ')}`);this.g.audio.uiTick?.();return true}this.do_(d.j);return true}
  shot(a,b){this.spark(a,b);if(!this.live||this.kind!=='shoot')return;for(const d of this.d){if(this.on>>d.j&1)continue;const v=b.clone().sub(a),l=v.length()||1,t=clamp(d.p.clone().sub(a).dot(v)/(l*l),0,1);if(d.p.distanceTo(a.clone().addScaledVector(v,t))<.30){this.on|=0;this.do_(d.j);return}}}
  // rzeczy trzeba znaleźć samemu: znacznik pojawia się dopiero z bliska, a z daleka tylko tam, gdzie liczy się czas albo ktoś już coś niesie
  marks(){const L=this.marks_(),k=this.kind,e=this.g.pl.eye;if(this.sg||k==='bieg'&&this.n||k==='nies'&&this.mine()>=0||k==='fuse'&&this.on===7)return L;return L.filter(d=>d.p.distanceTo(e)<9)}
  marks_(){if(this.sg)return this.huntMark();if(!this.live||this.kind==='end'&&this.cdE>this.w.time)return[];const k=this.kind;if(k==='trop'||k==='bieg'||k==='nies')return this.marks2(k);return this.d.filter(d=>!(this.on>>d.j&1)&&!(k==='fuse'&&(d.j===3)!==(this.on===7)))}
  text(){const k=this.kind,D=TASK[k];if(k==='end'&&this.cdE>this.w.time)return['Konsola stygnie',D.t,`${Math.ceil(this.cdE-this.w.time)} s`];return[`Zadanie ${this.i+1} z 4`,this.title()||D.t,k==='trop'||k==='bieg'||k==='nies'?this.text2(k):k==='hold'?Math.floor(this.n)+'%':k==='end'?'':`${[0,1,2,3,4].filter(i=>this.on>>i&1).length} z ${k==='shoot'?5:3}`]}
  hud(){let e=$('qst');if(!e){e=document.createElement('div');e.id='qst';e.innerHTML='<small></small><b></b><i></i>';$('evt').after(e)}const on=(this.live||this.sg)&&this.ok||this.ft>=0&&this.cd>0;if(e.hidden!==!on)e.hidden=!on;if(!on)return;const[a,b,c]=this.ft>=0?['Sekret odkryty',FIN[this.D.f][0],Math.ceil(this.cd)+' s']:this.sg?this.huntText():this.text(),t=this.t>0&&this.ft<0?` ${Math.ceil(this.t)} s`:'',q=a+b+c+t;if(q===this.hq)return;this.hq=q;e.children[0].textContent=a;e.children[1].textContent=b;e.children[2].textContent=c+(t&&c?',':'')+t;e.classList.toggle('hot',!!t||this.ft>=0||!!this.sg)}
  end(){this.clear();this.finEnd();for(const m of this.o){m.removeFromParent();m.material?.dispose?.()}this.o=[];if(this.ft>=0){this.g.ev.perm=null;this.g.ev.off=0;const K=this.tk||{};for(const[n,u]of[['z',SKYU.kZ],['h',SKYU.kH],['c',SKYU.kC],['s',U.uSunC]])if(K[n]?.b)u.value.copy(K[n].b);this.tk=null;for(const x of this.g.ai?.list||[])x.wet=1;this.w.fall=null}this.nm=null;this.bm=this.bd=0;this.cdE=0;this.by=-1;this.rk_=0;document.body.classList.remove('nuk');this.ft=-1;this.i=-1;this.old=null;this.cd=0;const e=$('qst');if(e)e.hidden=true}
  update(dt){const g=this.g,w=this.w;if(this.late)this.build();if(this.sg)this.host?this.huntUp(dt):this.sg.on&&(this.sg.t=Math.max(0,this.sg.t-dt));if(this.sg)this.huntDraw(dt);
    if(this.live){const k=this.kind,p=g.pl;
      if(this.t>0){this.t=Math.max(0,this.t-dt);if(this.t<=0&&this.host){this.on=0;this.n=0;this.push()}}
      for(const d of this.d){if(d.fl){d.b.visible=!(this.on>>d.j&1);d.b.position.y=d.p.y+.25+Math.sin(w.time*2.2+d.j)*.06;d.b.rotation.y+=dt*1.4;if(d.b.visible&&Math.random()<dt*6)w.fx?.add(V(d.p.x+rnd(-.1,.1),d.p.y+.4,d.p.z+rnd(-.1,.1)),V(rnd(-.2,.2),rnd(.3,.9),rnd(-.2,.2)),{ty:2,life:.7,s0:.03,s1:.01,c:[5,3.4,.5],drag:.3,sp:0})}
        else if(d.k){const on=this.on>>d.j&1;d.a=damp(d.a,on?1:0,on?3.4:5,dt);if(d.m==='zawor')d.k.rotation.z=d.a*7;else d.k.rotation.x=d.a*1.1}
        else if(d.hit){d.b.visible=!(this.on>>d.j&1);if(d.b.visible){const l=d.p.distanceTo(p.eye);if(l<22&&(d.bp=(d.bp||0)-dt)<=0){d.bp=1.3;g.audio.beep?.(d.p,1500);w.fx?.light?.(d.p.clone().add(V(Math.sin(d.r)*.3,0,Math.cos(d.r)*.3)),14,.25,5,0xff3020)}}}
        if(d.rg)d.rg.material.opacity=.22+.14*Math.sin(w.time*3)}
      if(k==='trop'||k==='bieg'||k==='nies')this.up2(k,dt);
      if(k!=='trop'&&!(k==='bieg'&&this.n)&&(this.pg=(this.pg||0)-dt)<=0){this.pg=.25;for(const d of this.marks_()){const l=d.p.distanceTo(p.eye);if(l<15){this.pg=1.1+l*.09;g.audio.beep?.(d.p,980);break}}}
      if(k==='hold'&&this.host&&this.d[0]){const c=this.d[0].p,L=[];if(p.alive)L.push(p.p);for(const x of g.ai.list)if(x.alive&&x.prof?.hu)L.push(x.p);const on=L.some(q=>flat(q,c)<5.5&&Math.abs(q.y-c.y)<3);if(on){this.n=Math.min(100,this.n+dt*4);if((this.hs=(this.hs||0)-dt)<=0){this.hs=1.2;this.push();g.audio.beep?.(c,880)}if(this.n>=100)this.next()}}}
    if(this.ft>=0){this.ft+=dt;this.finUp(dt);this['u_'+this.D.f]?.(dt,this.ft)}}
  // ================================================================ zakończenia
  // wygrywa strona, która uzbroiła bombę
  won(){const g=this.g,n=g.net,b=this.by;if(!n?.on||b<0||b===n.pid)return true;const p=n.prof(b);return!g.arena.ffa&&p?.team===(g.arena.you?.team??0)}
  add(m){this.w.scene.add(m);this.o.push(m);return m}
  start(){const g=this.g,f=this.D.f,s=this.sec.s;this.ft=Math.max(0,this.ft);g.ev.stop();g.ev.off=1;const[t,d]=FIN[f];g.ui.banner(t,d);g.audio.siren?.(g.pl.p.clone().add(V(0,10,0)));this.et=undefined;if(g.pm!=='sandbox'){const n=s.q?120:600;s.q=(s.q||0)+1;s.z=0;g.vault.add(n);g.save();g.ui.toast(`Sekret mapy ukończony, +${n} monet`);const O=g.vault.v.own,A_=id=>{if(!O.includes(id)){O.push(id);g.save();setTimeout(()=>g.ui.toast(`Nowe akcesorium: ${ACC[id].t}`),4200)}};if(f==='nuke')A_('a_gei');if(Object.values(g.set.sec).filter(x=>x?.q).length>=5)A_('a_run')}this['s_'+f]?.()}
  guard(k,r=9){const pl=this.g.pl;if(pl.alive)pl.kvk=k;this.w.later(.3,()=>{if(pl.alive&&pl.kvk===k)pl.kvk=null})}
  boom(p,t,k){if(!this.host)return;this.g.ev.blast(p,t,k)}
  hitMe(d,k){const pl=this.g.pl;if(!pl.alive||pl.veh)return;pl.kvk=k;pl.hurt(d,null,'boom',null);if(pl.alive)pl.kvk=null}
  water(hi,c=[.055,.080,.062]){const e=this.fl={},ev=this.g.ev;ev.w_flood(e);ev.obj.splice(ev.obj.indexOf(e.m),1);this.o.push(e.m);e.m.material.dispose();e.m.material=murk(c);e.hi=hi;e.T=0;e.t=1e9;return e}
  rise(dt,k=1){const e=this.fl;e.T+=dt*k;this.g.ev.r_flood(e,dt)}

  // --- tama: zasuwy puszczają, fala schodzi w dół, a woda zostaje do końca meczu ---
  s_dam(){this.cd=6;this.dw=null;this.J=this.D.gates||[18,33,48,60]}
  u_dam(dt,T){const w=this.w,g=this.g,B=w.map.b,pl=g.pl;
    if(T<6){this.cd=6-T;w.shake=Math.max(w.shake,.05+T*.02);if((this.sn=(this.sn||0)-dt)<=0){this.sn=1.6;g.audio.siren?.(V(41,8,10))}for(const x of this.J)if(Math.random()<dt*9)w.fx?.add(V(x+rnd(-1.6,1.6),4.4,9.4),V(rnd(-1,1),rnd(1,3),rnd(4,8)),{life:.9,s0:.12,s1:.5,c:[.85,.95,1],a:.5,g:9});return}
    if(!this.dw){this.cd=0;this.water(.72);w.audio?.explosion(V(40,4,8),'x');w.shake=1.2;for(const x of this.J){this.boom(V(x,F1+.8,10.4),'missile','dam')}
      const P=[[7.6,F1+2.3],[8.4,F1+2.1],[9.6,F1+1.25],[11.2,F1+.85],[13.2,F1+.62],[14.4,F1+.05],[15.4,F1-1.1],[16.2,F1-2.5],[17.0,.35],[19.5,.18]],nx=14,L=P.length;const G=new THREE.BufferGeometry(),p=[],u=[],ix=[];P.forEach(([z,y],i)=>{for(let j=0;j<=nx;j++){const q=j/nx*2-1,wd=2.5+i*.10;p.push(q*wd,y-Math.pow(Math.abs(q),3)*.35+Math.sin(j*2.1+i)*.10+Math.sin(j*.9+i*.6)*.09,z+Math.sin(j*1.7)*.12);u.push(j/nx,i/(L-1));if(i&&j){const a=i*(nx+1)+j;ix.push(a-nx-2,a-nx-1,a-1,a-1,a-nx-1,a)}}});G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);
      const lum=V(...U.uSunC.value.toArray()).multiplyScalar(.075).addScalar(.26),mk=ph=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uTime,uK:{value:0},uP:{value:ph},uL:{value:lum}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'uniform float uT,uK,uP;uniform vec3 uL;varying vec2 vU;void main(){float x=vU.x*6.+uP*3.,v=vU.y*4.;float a=vn(vec2(x*4.6,v*.9-uT*2.3+uP)),b=vn(vec2(x*1.5+4.,v*1.7-uT*2.9)),c=vn(vec2(x*11.,v*2.6-uT*3.6+9.));float n=a*.45+b*.30+c*.25+vU.y*.16;float f=smoothstep(.40,.74,n);vec3 k=mix(vec3(.030,.095,.095),mix(vec3(.20,.42,.44),vec3(.98,1.04,1.06),smoothstep(.52,.86,n)),f)*uL;float e=smoothstep(0.,.10+.10*b,vU.x)*smoothstep(1.,.90-.10*a,vU.x);gl_FragColor=vec4(k,(.72+.28*f)*e*smoothstep(uK,uK-.14,vU.y)*smoothstep(1.,.90,vU.y));}'});
      this.fm=[mk(0),mk(1.7)];for(const x of this.J)for(const i of[0,1]){const m=this.add(new THREE.Mesh(G,this.fm[i]));m.position.set(x,i?.22:0,i?.45:0);m.scale.x=i?.82:1;m.renderOrder=20+i;m.frustumCulled=false}
      const G2=new THREE.PlaneGeometry(B.x1-B.x0+20,15,40,20).rotateX(-Math.PI/2),q=G2.attributes.position;for(let i=0;i<q.count;i++){const z=q.getZ(i)/7.5,x=q.getX(i);q.setY(i,Math.max(0,(z>.15?1-Math.pow((z-.15)/.85,2):Math.pow(clamp((z+1)/1.15),1.7)))*(2.1+.4*Math.sin(x*.24)+.25*Math.sin(x*.7)))}G2.computeVertexNormals();const m=this.add(new THREE.Mesh(G2,waterMat([.12,.24,.25],{k:.88})));m.renderOrder=19;m.frustumCulled=false;this.dw={m,z:12,hit:new Set()};m.position.set((B.x0+B.x1)/2,-.3,12);w.moving=true}
    for(const m of this.fm)m.uniforms.uK.value=Math.min(1.3,m.uniforms.uK.value+dt*1.6);this.rise(dt,.62);const D=this.dw;
    if(D.z<B.z1+14){D.z+=dt*13;D.m.position.z=D.z;D.m.position.y=-.3-.5*clamp((D.z-B.z1)/12);w.moving=true;w.shake=Math.max(w.shake,clamp(.36-Math.abs(D.z-pl.p.z)*.015,0,.36));if(Math.random()<dt*70)w.fx?.add(V(rnd(B.x0,B.x1),rnd(1.2,2.4),D.z+rnd(2,4)),V(rnd(-1,1),rnd(1,4),rnd(4,9)),{life:rnd(.6,1.2),s0:.4,s1:rnd(1.2,2.2),c:[.92,1,1.02],a:.42,drag:.8,g:5});
      const hit=p=>p.y<1.9&&Math.abs(p.z-D.z-2)<3;if(pl.alive&&!pl.veh&&!D.hit.has('p')&&hit(pl.p)){D.hit.add('p');const inn=w.map.inside(pl.p.x,pl.p.z);pl.v.z+=inn?4:11;pl.v.y=Math.max(pl.v.y,inn?1:3.2);pl.gr=false;this.hitMe(inn?8:28,'dam')}
      for(const x of[...g.ai.list])if(x.alive&&!x.veh&&!x.net&&!D.hit.has(x.id)&&hit(x.p)&&!w.map.inside(x.p.x,x.p.z)){D.hit.add(x.id);x.hurt(55,{dir:V(0,.2,1),part:'torso',point:x.eye(),st:'dam',tur:1,boom:.5})}
      for(const v of g.veh?.list||[])if(!v.dead&&!v.gone&&!D.hit.has('v'+v.id)&&hit(v.p)){D.hit.add('v'+v.id);const m=v.d.m;v.body.wakeUp();v.body.applyImpulse({x:0,y:m*2,z:m*5},true)}
      for(const o of w.props)if(o.alive&&!o.o.lamp&&!o.o.fixed&&!o.o.obj&&o.y<1&&o.hp<400&&!D.hit.has(o)&&Math.abs(o.z-D.z)<1.6&&!w.map.inside(o.x,o.z)){D.hit.add(o);w.makeDyn(o);if(o.dyn){const m=o.body.mass();o.body.applyImpulse({x:rnd(-1,1)*m,y:m*2,z:m*6},true)}}}else if(D.m.visible)D.m.visible=false;
    // kaskady: bryza, mgła i napór wody
    for(const x of this.J){const l=Math.hypot(x-pl.p.x,16-pl.p.z);if(l<46){if(Math.random()<dt*20)w.fx?.add(V(x+rnd(-2.2,2.2),rnd(.2,.8),rnd(15.5,18)),V(rnd(-1.4,1.4),rnd(1,3.2),rnd(1,4)),{life:rnd(.6,1.3),s0:.3,s1:rnd(1,2),c:[.95,1.02,1.05],a:.30,drag:.9,g:2});if(Math.random()<dt*14)w.fx?.add(V(x+rnd(-1.8,1.8),rnd(1,3),rnd(14.6,16)),V(rnd(-.6,.6),rnd(-2,1),rnd(1,3)),{life:.5,s0:.05,s1:.1,c:[1,1.1,1.15],a:.7,g:9})}
      if(pl.alive&&!pl.veh&&Math.abs(pl.p.x-x)<2.3&&pl.p.z>7.5&&pl.p.z<18.5&&pl.p.y<F1+1.2){pl.v.z+=dt*(pl.p.z<14?34:22);if(pl.p.y>2.5&&(this.th=(this.th||0)-dt)<=0){this.th=.6;this.hitMe(4,'dam')}}}
    this.g.audio.weather?.(clamp(1.1-Math.min(...this.J.map(x=>Math.hypot(x-pl.p.x,14-pl.p.z)))/46,.12,1),'rain')}

  // --- przypływ: woda do pasa i burza bez końca ---
  s_tide(){this.cd=5;this.water(.80);this.g.ev.perm='rain';this.rn={f:6,L:[]}}
  u_tide(dt,T){this.cd=Math.max(0,5-T);if(T<5){this.w.shake=Math.max(this.w.shake,.04);return}this.rise(dt,.35);if(this.host)this.g.ev.r_rain(this.rn,dt)}

  // --- trzęsienie, po którym zostają ruiny: budynki padają jeden po drugim od środka mapy ---
  s_quake(){const w=this.w,m=w.map.mid;this.cd=6;this.H=(w.struct?.houses||[]).filter(h=>!h.raze&&h.x1-h.x0<26).sort((a,b)=>Math.hypot((a.x0+a.x1)/2-m[0],(a.z0+a.z1)/2-m[2])-Math.hypot((b.x0+b.x1)/2-m[0],(b.z0+b.z1)/2-m[2]));this.hn=9}
  u_quake(dt,T){const w=this.w,g=this.g;if(T<6){this.cd=6-T;w.shake=Math.max(w.shake,.06+T*.03);if((this.sn=(this.sn||0)-dt)<=0){this.sn=1.6;g.audio.siren?.(g.pl.p.clone().add(V(8,10,0)))}return}this.cd=0;const L=this.H.length;if(L||T<14)w.shake=Math.max(w.shake,.16+.1*Math.sin(T*3));
    if(T<30&&Math.random()<dt*8){const p=V(rnd(w.map.b.x0,w.map.b.x1),.2,rnd(w.map.b.z0,w.map.b.z1));w.fx?.add(p,V(rnd(-.6,.6),rnd(1,2.6),rnd(-.6,.6)),{life:rnd(2,4),s0:.6,s1:rnd(2.4,4.4),c:[.62,.56,.48],a:.4,drag:.5})}
    if(L&&T>this.hn){this.hn=T+(L>8?1.1:1.9);const h=this.H.shift();if(!h.raze){w.lastBy=null;w.struct.raze(h,[(h.x0+h.x1)/2,(h.z0+h.z1)/2]);g.audio.collapse?.(V((h.x0+h.x1)/2,2,(h.z0+h.z1)/2))}}}

  // niebo i słońce z domieszką barwy; pora dnia dalej biegnie pod spodem
  tint(u,n,c,k){const v=u.value,S=this.tk||={},o=S[n]||={};if(!o.w||!v.equals(o.w))o.b=v.clone();v.copy(o.b).lerp(c,k);o.w=v.clone()}
  sky(){const T=this.ft;if(T<0)return;const f=this.D.f;if(f==='blood'){const k=smooth(clamp(T/7)),p=.92+.08*Math.sin(T*.8);this.tint(SKYU.kZ,'z',_c.set(.085,.006,.012),k);this.tint(SKYU.kH,'h',_c.set(.66*p,.05,.035),k);this.tint(SKYU.kC,'c',_c.set(.55*p,.06,.05),k*.9);const s=this.tk.s?.b||U.uSunC.value,m=Math.max(s.x,s.y,s.z);this.tint(U.uSunC,'s',_c.set(m*.95,m*.16,m*.12),k)}
    else if(this.nm){const k=Math.exp(-(T-30)*.5);this.tint(SKYU.kH,'h',_c.set(1.5,.62,.22),.30+.6*k);this.tint(SKYU.kZ,'z',_c.set(.55,.20,.10),.22+.6*k)}}
  u_grav(){const z=this.w.zg;if(z?.on&&z.back)z.drop(1e6,1)}
  // --- krwawy księżyc: czerwone niebo, mrok i leczenie za zabójstwa ---
  s_blood(){this.g.rend.flash=Math.max(this.g.rend.flash,.4)}
  u_blood(dt,T){{const y=this.g.arena?.you?.kills||0,pl=this.g.pl;if(y>(this.yk??=y)&&pl.alive){pl.hp=Math.min(100,pl.hp+40*(y-this.yk));this.w.fx?.sparks(pl.eye.clone().add(pl.fwd),V(0,1,0),4,1)}this.yk=y}const k=smooth(clamp(T/7));const c=this.g.rend.cam.position;if(Math.random()<dt*16*k)this.w.fx?.add(V(c.x+rnd(-9,9),c.y+rnd(-1,4),c.z+rnd(-9,9)),V(rnd(-.3,.3),rnd(.1,.5),rnd(-.3,.3)),{ty:2,life:rnd(1.4,3),s0:rnd(.012,.03),s1:.005,c:[5,.5,.2],drag:.2,sp:0})}
  // --- brak grawitacji do końca meczu ---
  s_grav(){const g=this.g,w=this.w;if(w.zg?.on){w.zg.drop(1e6,1);return}w.grav=Math.min(.30,w.grav);w.rw.gravity={x:0,y:-9.81*1.35*.06,z:0};w.shake=1;g.rend.flash=Math.max(g.rend.flash,.35);let k=0;for(const p of w.props){if(k>50)break;if(!p.alive||p.o.lamp||p.o.fixed||p.o.obj)continue;const m=p.body.mass();if(m>260)continue;w.makeDyn(p);if(!p.dyn)continue;k++;p.body.applyImpulse({x:rnd(-.5,.5)*m,y:m*rnd(1,2),z:rnd(-.5,.5)*m},true)}for(const e of g.ai.list)if(e.alive&&!e.veh)e.hv=3}
  // --- burza bez końca ---
  s_storm(){this.g.ev.perm=this.w.map.air==='snow'||this.id==='lodowiec'?'snow':this.id==='lotnisko'?'rain':'sand';this.rn={f:6,L:[]}}
  u_storm(dt){if(this.host&&this.g.ev.perm==='rain')this.g.ev.r_rain(this.rn,dt)}
  // --- stopiony rdzeń: wybuch hali i strefa, w której nie da się żyć ---
  s_melt(){const c=this.D.core||[58.3,0,23.2];this.cr=V(...c);this.cd=10;const r=this.mr=this.add(new THREE.Mesh(RG,new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,7,1),transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false})));r.position.copy(this.cr);r.position.y=.12;r.scale.setScalar(11);r.renderOrder=20}
  u_melt(dt,T){const w=this.w,g=this.g,c=this.cr,pl=g.pl;if(T<10){this.cd=10-T;w.shake=Math.max(w.shake,.03+T*.016);if((this.sn=(this.sn||0)-dt)<=0){this.sn=1.5;g.audio.siren?.(c.clone().setY(6))}if(Math.random()<dt*T*3)w.fx?.add(V(c.x+rnd(-2,2),rnd(.5,3),c.z+rnd(-2,2)),V(rnd(-.6,.6),rnd(2,5),rnd(-.6,.6)),{ty:2,life:1,s0:.12,s1:.02,c:[2,8,1.4],drag:.4});return}
    if(!this.bd){this.bd=1;this.cd=0;this.boom(c.clone().setY(1.6),'cistern','melt');w.later(.35,()=>this.boom(c.clone().add(V(4,2,3)),'bunker','melt'));w.later(.6,()=>this.boom(c.clone().add(V(-4,2,-2)),'bunker','melt'));g.rend.flash=1;w.shake=1.4;const h=(w.struct?.houses||[]).find(h=>c.x>h.x0&&c.x<h.x1&&c.z>h.z0&&c.z<h.z1);if(h&&!h.raze)w.later(1,()=>{w.lastBy=null;w.struct.raze(h,[c.x,c.z])})}
    const R=11;this.mr.material.opacity=.4+.2*Math.sin(T*3);if(Math.random()<dt*30){const a=rnd(6.28),r=Math.sqrt(Math.random())*R;w.fx?.add(V(c.x+Math.cos(a)*r,rnd(.1,1),c.z+Math.sin(a)*r),V(rnd(-.4,.4),rnd(.4,1.6),rnd(-.4,.4)),{ty:Math.random()<.5?2:0,life:rnd(1.4,3),s0:rnd(.05,.4),s1:rnd(.05,1.4),c:Math.random()<.5?[1.4,6,.8]:[.20,.34,.12],a:.5,drag:.4,sp:0})}if(Math.random()<dt*12)w.fx?.add(V(c.x+rnd(-1.5,1.5),1,c.z+rnd(-1.5,1.5)),V(rnd(-.4,.4),rnd(3,6),rnd(-.4,.4)),{life:rnd(3,5),s0:1,s1:rnd(3,5),c:[.06,.09,.05],a:.55,drag:.3});
    if((this.th=(this.th||0)-dt)<=0){this.th=.5;w.fx?.light?.(c.clone().setY(2.4),60,.6,16,0x66ff44);if(flat(pl.p,c)<R&&pl.p.y<6)this.hitMe(9,'melt');for(const x of[...g.ai.list])if(x.alive&&!x.net&&!x.veh&&flat(x.p,c)<R)x.hurt(9,{dir:V(0,1,0),part:'torso',point:x.eye(),st:'melt',tur:1})}}
  // --- bomba atomowa: pół minuty odliczania, błysk, a potem grzyb widziany z daleka i koniec meczu ---
  s_nuke(){this.cd=30;const m=this.w.map.mid;this.c0=V(m[0],0,32);this.bp=0}
  u_nuke(dt,T){const w=this.w,g=this.g,c=this.c0,a=g.arena;if(T<30){this.cd=30-T;if((this.sn=(this.sn||0)-dt)<=0){this.sn=2.1;g.audio.siren?.(V(c.x+(this.sN=-(this.sN||1))*34,6,c.z))}if((this.bp-=dt)<=0){this.bp=T>25?.16:T>15?.45:.95;g.audio.beep?.(c.clone().setY(2),T>25?2400:1700);w.fx?.light?.(c.clone().add(V(-.1,2.4,-2.2)),50,.18,13,0xff2010)}if(T>26)w.shake=Math.max(w.shake,(T-26)*.08);if(Math.random()<dt*T*.6)w.fx?.add(V(c.x+rnd(-2.5,2.5),rnd(1,3.4),c.z+rnd(-1.4,1.4)),V(rnd(-.4,.4),rnd(.8,2),rnd(-.4,.4)),{life:1.4,s0:.15,s1:.8,c:[.9,.92,.95],a:.35,drag:.5});return}
    const t=T-30;if(!this.bm){this.bang()}
    // wszystko w miasteczku znika w pierwszych sekundach
    if(a){a.dead=9;if(t>6.4&&this.host&&!a.nuk&&!a.done)a.nuk=1}
    if(t<.75)g.rend.flash=1;const H=this.hs_;while(H.length&&t>H[0][1]){const h=H.shift()[0];if(!h.raze){w.lastBy=null;w.struct.raze(h,[c.x,c.z])}}
    if(this.host&&t<1.2)for(const x of[...g.ai.list])if(x.alive&&flat(x.p,c)<10+t*110)x.hurt(9999,{dir:x.p.clone().sub(c).setY(4).normalize(),part:'torso',point:x.eye(),st:'nuke',tur:1,boom:1,eject:1});
    if(g.pl.alive&&flat(g.pl.p,c)<14+t*110){const p=g.pl;if(p.veh)g.veh?.out?.(1);p.god=false;p.safe=0;p.kvk='nuke';p.hurt(9999,null,'boom',null)}
    this.cloud(dt,t);w.shake=0;w.moving=true}
  bang(){const g=this.g,w=this.w,c=this.c0;this.bm=1;this.cd=0;g.rend.flash=1;w.audio?.explosion(c,'x');w.audio?.explosion(c.clone().setY(8),'missile');w.later(1.3,()=>w.audio?.explosion(g.pl.p,'x'));this.hs_=(w.struct?.houses||[]).map(h=>[h,.10+Math.hypot((h.x0+h.x1)/2-c.x,(h.z0+h.z1)/2-c.z)/70]).sort((a,b)=>a[1]-b[1]);
    for(const p of w.panes)if(p.on)w.breakGlass(p,null,null,true);let k=0;for(const p of w.props){if(k>70||!p.alive||p.o.fixed||p.o.obj||p.o.lamp)continue;w.makeDyn(p);if(!p.dyn)continue;k++;const m=p.body.mass(),d=V(p.x-c.x,0,p.z-c.z).normalize();p.body.applyImpulse({x:d.x*m*22,y:m*9,z:d.z*m*22},true)}
    document.body.classList.add('nuk');const G=new THREE.IcosahedronGeometry(1,3),N=300;const im=this.nm=this.add(new THREE.InstancedMesh(G,new THREE.ShaderMaterial({uniforms:{uT:{value:0},uS:{value:U.uSun.value.clone()},uC:{value:V(...U.uSunC.value.toArray()).multiplyScalar(.13)}},vertexShader:NOISE+'attribute vec2 aH;uniform float uT;varying vec3 vN,vW;varying float vH,vD;float n3(vec3 p){return vn(p.xy*1.7+p.z*2.3)*.42+vn(p.yz*3.3+p.x*1.7)*.32+vn(p.zx*6.4+p.y*2.)*.26;}void main(){float n=n3(normal*1.6+aH.y*17.+uT*.12);vec3 q=position*(.72+.62*n);vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);vW=p.xyz;vN=normalize(mat3(instanceMatrix)*(normal+(n-.5)*.9));vH=aH.x;vD=n;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform float uT;uniform vec3 uS,uC;varying vec3 vN,vW;varying float vH,vD;void main(){vec3 n=normalize(vN);float l=max(0.,dot(n,uS)),ao=smoothstep(.12,.72,vD);float h=clamp(vH*exp(-uT*.21)*(1.62-vD*1.35)+.12*exp(-uT*.6),0.,1.);vec3 sm=mix(vec3(.060,.044,.038),vec3(.50,.40,.32),clamp(l*.85+.16*max(0.,n.y),0.,1.))*(.32+.80*ao)*uC;vec3 f=mix(vec3(.75,.05,.005),vec3(3.4,1.35,.22),smoothstep(.22,.70,h));f=mix(f,vec3(7.,5.8,4.2),smoothstep(.72,1.,h));vec3 c=mix(sm,f,smoothstep(.16,.62,h));float d=length(cameraPosition-vW);gl_FragColor=vec4(mix(c,vec3(.80,.62,.46),clamp(d/1500.,0.,.22)),1.);}'}),N));im.frustumCulled=false;const h=new Float32Array(N*2),R=rng(9);this.pf_=[];for(let i=0;i<N;i++){const k=i<150?0:i<215?1:2;this.pf_.push({k,a:R()*6.283,b:R()*6.283,r:R(),s:R(),v:R()});h[i*2]=k===0?1.05-.25*R():k===1?1.15:.55;h[i*2+1]=R()}G.setAttribute('aH',new THREE.InstancedBufferAttribute(h,2));
    const r=this.rg_=this.add(new THREE.Mesh(new THREE.RingGeometry(.86,1,90).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.6,2.1),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false})));r.position.copy(c).setY(1.2);r.renderOrder=21}
  cloud(dt,t){const c=this.c0,e=1-Math.exp(-t*.42),H=16+74*e,Rc=11+25*(1-Math.exp(-t*.55)),m=_m;for(let i=0;i<this.pf_.length;i++){const p=this.pf_[i];let x,y,z,s;if(p.k===0){const q=p.b-t*(1.5*Math.exp(-t*.18)),rr=(7+9*e)*(.45+.6*Math.sqrt(p.r));const R=Rc*(.35+.65*p.v**.5)+Math.cos(q)*rr;x=c.x+Math.cos(p.a)*R;z=c.z+Math.sin(p.a)*R;y=H+Math.sin(q)*rr*.72+(1-p.v)*5;s=(5.2+7.5*p.s)*(.55+.7*e)}else if(p.k===1){const u=(p.r+t*.10)%1,R=(3.6+2.6*p.s)*(1+1.4*(1-u)**5+.4*u);x=c.x+Math.cos(p.a+t*.3)*R;z=c.z+Math.sin(p.a+t*.3)*R;y=u*(H-4);s=(3.8+3.6*p.s)*(.7+.5*e)}else{const R=6+62*(1-Math.exp(-t*(.55+.25*p.s)))*(.55+.45*p.r);x=c.x+Math.cos(p.a)*R;z=c.z+Math.sin(p.a)*R;y=1+4*p.v*e;s=(3+5.5*p.s)*(.5+.8*e)}const g=Math.min(1,t*2.6+.02);m.makeScale(s*g,s*g*.86,s*g);m.setPosition(x,y*Math.min(1,.25+t*1.4),z);this.nm.setMatrixAt(i,m)}this.nm.instanceMatrix.needsUpdate=true;this.nm.material.uniforms.uT.value=t;const r=t*62;this.rg_.scale.setScalar(4+r);this.rg_.material.opacity=Math.max(0,.75-t*.26);}
  // kamera z oddali na wybuch
  view(cam){if(this.D?.f!=='nuke'||this.ft<30.55||!this.nm)return;const t=this.ft-30,c=this.c0,a=.72+t*.012,d=132+t*3;this.g.wp.root.visible=false;this.g.rend.hurt=0;const s=.5*Math.exp(-Math.max(0,t-1.7)*1.3)*(t>1.7?1:0);cam.position.set(c.x+Math.cos(a)*d+rnd(-s,s),15+t*.6+rnd(-s,s),c.z+Math.sin(a)*d);cam.up.set(0,1,0);cam.lookAt(c.x,34+Math.min(12,t*2.2),c.z);if(cam.fov!==58){cam.fov=58;cam.updateProjectionMatrix()}cam.updateMatrixWorld()}
  danger(p){return this.ft>=0&&(this.D.f==='melt'?flat(p,this.cr)<12.5:this.D.f==='quake'?this.H?.length>0&&this.ft<40&&this.w.map.inside(p.x,p.z):false)||this.zs.some(s=>s.k!=='gejzer'&&flat(p,s.p)<s.r+.8)||this.pz.some(q=>flat(p,q)<1.9&&Math.abs(q.y-p.y)<2)}
}
finals(Quest);tasks(Quest);
// mętna, płynąca woda z pianą i odbiciem nieba
const murk=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uC:{value:V(...c)},uH:SKYU.kH,uZ:SKYU.kZ,uL:{value:V(...U.uSunC.value.toArray()).multiplyScalar(.075).addScalar(.26)}},vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:NOISE+'uniform float uT;uniform vec3 uC,uH,uZ,uL;varying vec3 vP;float w(vec2 q){return vn(q*.55+vec2(0.,-uT*.5))*.5+vn(q*1.4+vec2(uT*.3,-uT*.9))*.3+vn(q*3.7+vec2(-uT*.5,-uT*1.4))*.2;}void main(){vec2 q=vP.xz;float n=w(q),a=w(q+vec2(.12,0.)),b=w(q+vec2(0.,.12));vec3 N=normalize(vec3((n-a)*2.6,1.,(n-b)*2.6)),v=normalize(cameraPosition-vP),r=reflect(-v,N);float f=.04+.96*pow(1.-max(0.,dot(N,v)),4.);vec3 s=mix(uH,uZ,smoothstep(0.,.55,r.y))*.62;float k=vn(vec2(q.x*.9,q.y*.35-uT*.55))*.6+vn(q*2.3+vec2(0.,-uT*1.2))*.4;float fo=smoothstep(.62,.80,k)*.55;vec3 c=mix(uC*(.7+.7*n)*uL*2.2,s,f*.72)+vec3(.72,.76,.74)*fo*uL*.55;gl_FragColor=vec4(c,mix(.86,.97,f));}'});
const F1=3.5,_c=V(),_m=new THREE.Matrix4();
