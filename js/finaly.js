// Finały sekretów. Uruchomienie ostatniej konsoli nagle zmienia mecz w polowanie: kto ją włączył, musi przetrwać pół minuty,
// jego drużyna go osłania, a wszyscy pozostali na niego idą. Dopiero potem mapa robi swoje, na każdej coś innego.
import * as THREE from 'three';
import {A} from './assets.js';
import {M,SKYU,U} from './render.js';
import {clamp,rnd,lerp,smooth,damp,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),r1=v=>+v.toFixed(1),UP=V(0,1,0),_c=V();
const RG=new THREE.RingGeometry(.94,1,64).rotateX(-Math.PI/2),WL=new THREE.CylinderGeometry(1,1,3,40,1,true).translate(0,1.5,0);
const add=(c,o)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
// k: stoj = zostań w kręgu (r1 = krąg maleje), kula = krąg wędruje, dwa = na zmianę między dwoma miejscami, nies = dostarcz na drugi koniec, biegaj = nie daj się złapać
export const HUNT={
  zapora:{k:'stoj',r:7,n:'Śluza się otwiera',o:'Zostań przy sterowaniu, aż śluza ruszy'},
  atom:{k:'biegaj',n:'Kod nadany z góry',o:'Masz przy sobie nadajnik. Przeżyj, a bomba spadnie'},
  kompleks:{k:'dwa',r:3.2,n:'Rozruch rdzenia',o:'Biegaj między dwoma stykami, gdy zmieniają kolor'},
  kopalnia:{k:'kula',r:4.6,n:'Lont się pali',o:'Idź za iskrą, bo bez Ciebie zgaśnie'},
  metro:{k:'biegaj',n:'Klucz motorniczego',o:'Klucz jest u Ciebie. Nie oddaj go nikomu'},
  budowa:{k:'stoj',r:9,r1:4,n:'Żuraw bez hamulca',o:'Trzymaj sterowanie. Krąg robi się coraz mniejszy'},
  port:{k:'nies',r:4,n:'Lewy ładunek',o:'Zanieś plombę do drugiego dźwigu'},
  platforma:{k:'dwa',r:3.2,n:'Gorące zawory',o:'Odkręcaj na zmianę dwa zawory'},
  zatoka:{k:'kula',r:5,n:'Światło latarni',o:'Trzymaj się w snopie światła'},
  uzdro:{k:'stoj',r:6,n:'Źródło bulgocze',o:'Pilnuj pompy, aż źródło wybije'},
  osiedle:{k:'kula',r:4.6,n:'Gaz idzie rurami',o:'Idź razem z gazem wzdłuż rury'},
  noc:{k:'biegaj',n:'Ostatni bezpiecznik',o:'Bezpiecznik jest u Ciebie. Miasto czeka, aż zgaśnie'},
  klasztor:{k:'kula',r:5,sp:1.15,n:'Procesja',o:'Idź powoli w procesji i nie wychodź z kręgu'},
  browar:{k:'dwa',r:3.2,n:'Ciśnienie w kadzi',o:'Dokręcaj na zmianę dwie kadzie'},
  dzungla:{k:'nies',r:4,n:'Skradziony posążek',o:'Odnieś posążek na ołtarz'},
  ksiezyc:{k:'stoj',r:8,n:'Antena namierza rój',o:'Zostań przy antenie, aż namierzy cel'},
  kosmodrom:{k:'dwa',r:3.2,n:'Dwa klucze',o:'Przekręcaj klucze na zmianę'},
  orbita:{k:'stoj',r:8,r1:3.5,n:'Odłączanie modułu',o:'Pole ochronne się kurczy. Zostań w środku'},
  mars:{k:'nies',r:4,n:'Filtr do kopuły',o:'Donieś filtr do drugiej śluzy'},
  lotnisko:{k:'biegaj',n:'Halo, wieża',o:'Prowadzisz samolot przez radio. Przeżyj, a wyląduje'},
  baza:{k:'stoj',r:6,n:'Znacznik laserowy',o:'Podświetlaj cel dla własnej artylerii'},
  rafineria:{k:'kula',r:4.6,n:'Iskra w rurociągu',o:'Prowadź iskrę do zbiorników'},
  medyna:{k:'nies',r:4,n:'Dzban z piaskiem',o:'Zanieś dzban na drugi koniec miasta'},
  lodowiec:{k:'stoj',r:8,r1:3.5,n:'Dogasa ogień',o:'Ciepło ucieka. Zostań przy ogniu'},
  reaktor:{k:'dwa',r:3.2,n:'Pręty sterujące',o:'Wysuwaj na zmianę dwa pręty'}};
// nazwa i opis tego, co dzieje się po udanym polowaniu
export const FINN={
  prad:['Wyładowania','Uciekaj z niebieskich kręgów, zaraz uderzy prąd'],metan:['Metan wycieka','Strzał może wywołać wybuch'],dzwig:['Żurawie lecą','Uważaj na linię czerwonych kręgów'],
  kont:['Deszcz kontenerów','Kontenery lecą tam, gdzie jest tłok'],pozar:['Platforma płonie','Ognia przybywa, szukaj wolnego przejścia'],gejzer:['Źródło wybiło','Gejzer wyrzuci Cię wysoko w górę'],
  gazo:['Gazociąg wybucha','Co chwilę wylatuje w powietrze inny dom'],mrok:['Miasto bez światła','Prąd już nie wróci. Włącz latarkę'],dzwon:['Dzwon umarłych','Każde uderzenie powala i zdradza wrogów na mapie'],
  piwo:['Kadź pękła','Piwo po kolana, a w głowie się kręci'],zarod:['Zarodniki','Gdy zrobi się zielono, wejdź pod dach'],meteor:['Rój meteorytów','Nie zatrzymuj się na otwartym'],
  wir:['Stacja wiruje','Co chwilę wszystkich ciągnie na jedną stronę'],pyl:['Burza magnetyczna','Pył i pioruny aż do końca meczu'],samolot:['Awaryjne lądowanie','Samolot spada na płytę lotniska'],
  salwa:['Własna artyleria','Salwa spada co kilkanaście sekund'],lancuch:['Reakcja łańcuchowa','Zbiorniki wybuchają jeden po drugim'],mroz:['Wielki mróz','Na dworze zamarzasz. Grzej się w budynkach']};
const LIM=80,HOLD=30;
export function finals(Quest){Object.assign(Quest.prototype,{
  // ================================================================ polowanie
  opId(){return this.by??-1},
  // kto uruchomił konsolę: {p, me, team, name}
  op(){const g=this.g,n=g.net,b=this.by;if(!n?.on||b<0||b===n.pid){const p=g.pl;return p.alive?{p:p.p,me:1,team:p.team,e:p,name:g.set.nick||'Ty'}:null}const q=n.prof(b),e=q?.e;return e?.alive?{p:e.p,me:0,team:q.team,e,name:q.name}:null},
  // drugie miejsce: jak najdalej od konsoli albo tuż obok, zależnie od zadania
  far_(near){const E=this.E.p,L=[...this.O,...this.W,...this.F].map(s=>s.p).filter(p=>Math.abs(p.y-E.y)<4&&flat(p,E)>9);L.sort((a,b)=>flat(a,E)-flat(b,E));return(near?L.find(p=>flat(p,E)>11):L[Math.min(L.length-1,Math.floor(L.length*.8))])||E},
  hunt0(by){const H=HUNT[this.id];if(!H)return false;this.by=by;const E=this.E.p;this.sg={t:HOLD,a:0,j:0,r:H.r||0,p:E.clone(),q:0,no:0};if(H.k==='kula'){const L=this.w.nav.path(E,this.far_());this.sg.L=L?.length>1?L:null}return true},
  // stan polowania dla kolegów
  sgs(){const S=this.sg;return[r1(S.t),r1(S.p.x),r1(S.p.y),r1(S.p.z),r1(S.r||0),S.on?1:0]},
  hin(s){const a=s[9],n=this.w.time+clamp(+s[10]||0,0,60);this.cdE=s[10]>0?n:0;this.rk_=s[11]|0;if(!Array.isArray(a)){this.sg=null;return}const S=this.sg||={a:0,p:V()};S.t=clamp(+a[0]||0,0,60);S.p.set(+a[1]||0,+a[2]||0,+a[3]||0);S.r=clamp(+a[4]||0,0,20);S.on=a[5]?1:0},
  huntUp(dt){const S=this.sg,H=HUNT[this.id],E=this.E.p;if(!S)return;S.a+=dt;const o=this.op();
    if(!o){if((S.no+=dt)>.35)this.huntEnd(0);return}S.no=0;let on=true;const d=p=>flat(p,o.p)+Math.max(0,Math.abs(p.y-o.p.y)-2)*3;
    if(H.k==='stoj'){S.r=H.r1?lerp(H.r1,H.r,S.t/HOLD):H.r;on=d(S.p)<S.r}
    else if(H.k==='dwa'){this.B_??=this.far_(1);S.p.copy(S.j%2?this.B_:E);on=d(S.p)<H.r;const lim=HOLD-(S.j+1)*5;if(S.t<=lim&&S.j<5){S.j++;S.p.copy(S.j%2?this.B_:E)}}
    else if(H.k==='kula'){const L=S.L,v=(H.sp||1.7)*dt;if(L){let i=S.j;const q=L[i];if(q){const l=flat(q,S.p);if(l<=v+.05){S.p.copy(q);S.j=Math.min(L.length-1,i+1)}else if(d(S.p)<H.r){S.p.x+=(q.x-S.p.x)/l*v;S.p.z+=(q.z-S.p.z)/l*v;S.p.y=damp(S.p.y,q.y,6,dt)}}}on=d(S.p)<H.r}
    else if(H.k==='nies'){this.B_??=this.far_();S.p.copy(this.B_);S.r=H.r;if(S.t<=1.2&&d(S.p)>H.r){S.t=1.2;on=false}}
    if(on)S.t-=dt;S.on=on?1:0;if(S.t<=0){this.huntEnd(1);return}if(S.a>LIM){this.huntEnd(0,1);return}if((this.sp_=(this.sp_||0)-dt)<=0){this.sp_=.5;this.push()}},
  huntEnd(ok,late){const g=this.g,a=g.arena;this.sg=null;this.rk_=ok?1:late?3:2;const n=Math.max(3,Math.round((a?.goal||50)*.06)),y=this.by,pr=g.net?.on&&y>=0?g.net.prof(y):a?.you,tm=pr?.team??0;
    if(a&&!a.ffa&&a.team.length===2&&tm<2){const w=ok?tm:1-tm;if(a.md?.tix)a.team[1-w]=Math.max(1,a.team[1-w]-n*2);else a.team[w]=Math.max(a.team[w],Math.min(a.goal-1,a.team[w]+n));g.net?.on&&g.net.score()}if(pr)pr.pts=(pr.pts||0)+(ok?500:0);
    if(ok){this.ft=this.D.f==='nuke'?24:0;this.push(1)}else{this.cdE=g.w.time+12;this.push()}},
  // boty: swoi idą osłaniać, wrogowie polują
  hunt(e){const S=this.sg;if(!S)return null;const o=this.op();if(!o||e.p===o.p||e===o.e)return null;const n=this.w.nav,mate=e.team===o.team;if(!mate)return flat(e.p,o.p)>2?{p:o.p,t:.9,look:o.p}:null;if(e.see&&Math.random()<.7)return null;const a=e.id*2.4+Math.floor(S.a/6),r=3.5+e.id%4*1.4,q=n.cell(V(o.p.x+Math.cos(a)*r,o.p.y,o.p.z+Math.sin(a)*r));return q>=0?{p:n.pos(q),t:1.4}:null},
  hot(x){const o=this.sg&&this.op();return!!o&&(x===o.e||x.bot===o.e)},
  // co widać: krąg, słup światła i komunikaty dla każdej strony
  huntShow(o,s){const g=this.g,H=HUNT[this.id],p=this.op();if(s[9]&&!o[9]){const me=p?.me,mt=p&&!g.arena?.ffa&&p.team===g.pl.team;g.ui.banner(me?H.n:mt?'Osłaniajcie: '+(p?.name||''):'Polowanie: '+(p?.name||''),me?H.o:mt?'Pół minuty. Wszyscy wrogowie idą na niego':'Zabij go, zanim minie pół minuty');g.audio.alarm?.();g.audio.siren?.(this.E.p.clone().setY(this.E.p.y+8));if(me){g.pl.armor=75;g.pl.hp=100;setTimeout(()=>g.ui.toast('Dostajesz kevlar. Wszyscy widzą Cię na mapie'),2600)}this.gfx()}
    if(!s[9]&&o[9]){this.gfxOff();if(s[5]<0){g.ui.banner(s[11]===3?'Czas minął':'Polowanie skończone','Konsolę można uruchomić jeszcze raz');g.audio.chime?.(0)}else{g.audio.trick?.(3,false);if(p?.me)g.earn?.(60,'obj')}}},
  gfx(){if(this.zr)return;const m=this.zr=new THREE.Mesh(RG,add([2.6,1.9,.2],.8)),w=this.zw=new THREE.Mesh(WL,add([.5,.36,.04],.16)),b=this.zb=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,40,8,1,true).translate(0,20,0),add([2.6,.5,.2],.30));for(const x of[m,w,b]){x.renderOrder=22;x.frustumCulled=false;this.w.scene.add(x)}},
  gfxOff(){for(const k of['zr','zw','zb'])if(this[k]){this[k].removeFromParent();this[k].material.dispose();this[k]=null}},
  huntDraw(dt){const S=this.sg;if(!S||!this.zr)return;const H=HUNT[this.id],o=this.op(),z=H.k!=='biegaj',r=S.r||H.r||4,c=S.on?[.4,2.8,1]:[3,1.2,.2];(this.zp??=S.p.clone()).lerp(S.p,Math.min(1,dt*(this.zp.distanceTo(S.p)>6?60:8)));this.zr.visible=this.zw.visible=z;if(z){this.zr.position.copy(this.zp).setY(this.zp.y+.10);this.zr.scale.setScalar(r);this.zw.position.copy(this.zp);this.zw.scale.set(r,1,r);this.zr.material.color.setRGB(...c);this.zw.material.color.setRGB(...c.map(v=>v*.2));this.zr.material.opacity=.6+.25*Math.sin(this.w.time*6)}
    const me=o?.me;this.zb.visible=!!o&&!me;if(o){this.zb.position.copy(o.p);const mt=!this.g.arena?.ffa&&o.team===this.g.pl.team;this.zb.material.color.setRGB(...(mt?[.3,1.4,3]:[3,.5,.2]));if(H.k==='nies'||H.k==='biegaj')if(Math.random()<dt*14)this.w.fx?.add(V(o.p.x+rnd(-.3,.3),o.p.y+rnd(.6,1.7),o.p.z+rnd(-.3,.3)),V(0,rnd(.4,1.2),0),{ty:2,life:.6,s0:.04,s1:.01,c:[5,3.2,.5],drag:.4,sp:0})}
    if(H.k==='kula'&&Math.random()<dt*40)this.w.fx?.sparks(V(this.zp.x,this.zp.y+.25,this.zp.z),UP,2,3)},
  huntMark(){const S=this.sg,o=this.op();if(!S||!o)return[];const z=HUNT[this.id].k!=='biegaj';return o.me?z?[{p:S.p,m:'cel',k0:1}]:[]:[{p:o.p,m:'cel'}]},
  huntText(){const S=this.sg,H=HUNT[this.id],o=this.op(),me=o?.me,mt=o&&!this.g.arena?.ffa&&o.team===this.g.pl.team;return[me?'Polują na Ciebie':mt?'Osłaniaj: '+o.name:o?'Zabij: '+o.name:'Polowanie',me?S.on?H.n:H.o:H.n,Math.ceil(Math.max(0,S.t))+' s']},
  huntMap(dot){const o=this.sg&&this.op();if(o&&!o.me)dot(o.p,!this.g.arena?.ffa&&o.team===this.g.pl.team?'#5bb8ff':'#ff5a45',0,5+1.6*Math.sin(this.w.time*7));if(this.rv>0)for(const e of this.g.ai.list)if(e.alive&&e.team!==this.g.pl.team)dot(e.p,'#ff5a45',0,3.6)},
  // ================================================================ zapowiedziane uderzenia
  // miejsce losuje gospodarz, a krąg i efekt widzą wszyscy
  strike(p,T,k,type,r=3){if(!p||!this.host)return;const m=['Q','z',[r1(p.x),r1(p.y),r1(p.z),r1(T),k,type,r1(r)]];if(this.g.net?.on)this.g.net.L.send(m);this.strike_(m[2])},
  strike_([x,y,z,T,k,type,r]){const p=V(+x||0,+y||0,+z||0),c={prad:[1,3,9],gejzer:[1.2,4,5]}[k]||[9,1.6,.7],m=this.add(new THREE.Mesh(RG,add(c,.6)));m.position.copy(p).setY(p.y+.09);m.scale.setScalar(clamp(+r||3,.5,14));m.renderOrder=20;const s={p,t:clamp(+T||1,.1,9),T:clamp(+T||1,.1,9),k:String(k),type,r:clamp(+r||3,.5,14),m};if(k==='kont'&&A.props?.props?.crate){const b=s.b=this.add(new THREE.Mesh(A.props.props.crate.geo||A.props.props.crate.lodGeo,M.world));b.layers.set(2);b.scale.set(3.4,2.2,2.2)}this.zs.push(s)},
  strikes(dt){const w=this.w,g=this.g,pl=g.pl;for(const s of[...this.zs]){s.t-=dt;s.m.material.opacity=.35+.4*Math.abs(Math.sin(w.time*11));if(s.b){const k=clamp(s.t/Math.min(1.3,s.T));s.b.visible=s.t<1.3;s.b.position.set(s.p.x,s.p.y+1+k*k*42,s.p.z);s.b.rotation.set(k*2,k*5,0)}
      if((s.k==='meteor'||s.k==='salwa')&&s.t<1.1)for(let i=0;i<3;i++)w.fx?.add(V(s.p.x+s.t*(s.k==='salwa'?26:13)+rnd(-.3,.3),s.p.y+s.t*44+rnd(-.5,.5),s.p.z+s.t*8),V(0,rnd(0,2),0),{ty:i?0:4,life:rnd(.3,.9),s0:s.k==='salwa'?.25:.5,s1:1.2,c:i?[.35,.30,.27]:[9,4.2,1.2],a:.6,drag:1});
      if(s.t>0)continue;this.zs.splice(this.zs.indexOf(s),1);for(const m of[s.m,s.b])if(m){m.removeFromParent();this.o.splice(this.o.indexOf(m),1)}s.m.material.dispose();const near=flat(s.p,pl.p);
      if(s.k==='gejzer'){w.audio?.hiss?.(s.p);this.jet(s);continue}if(s.k==='pozar'){this.burnAt(s.p);continue}
      if(s.k==='prad'){for(let i=0;i<5;i++){const a=rnd(6.283),q=V(s.p.x+Math.cos(a)*s.r*.8,s.p.y+rnd(2.4,4),s.p.z+Math.sin(a)*s.r*.8);w.fx?.line?.(q,V(s.p.x+rnd(-.8,.8),s.p.y+.1,s.p.z+rnd(-.8,.8)),.05,[2,5,12],.22)}w.audio?.zap?.(s.p);w.fx?.light?.(s.p.clone().setY(s.p.y+1.6),40,.3,12,0x66aaff);this.each(s.p,s.r,(me,e)=>me?this.hitMe(46,'prad'):e.hurt(60,{dir:V(.01,1,0),part:'torso',point:e.eye(),tur:1,st:'prad'}));continue}
      if(s.type==='pal'){this.burnAt(s.p);this.boom(s.p.clone().setY(s.p.y+.4),'cistern',s.k);continue}this.boom(s.p.clone().setY(s.p.y+.25),s.type,s.k);if(near<30)w.shake=Math.max(w.shake,clamp(1.1-near/28))}},
  // każdy odpowiada za siebie, a gospodarz także za boty
  each(p,r,f,h=2.6){const pl=this.g.pl;if(pl.alive&&!pl.veh&&flat(pl.p,p)<r&&Math.abs(pl.p.y-p.y)<h)f(1,pl);if(this.host)for(const e of[...this.g.ai.list])if(e.alive&&!e.net&&!e.veh&&flat(e.p,p)<r&&Math.abs(e.p.y-p.y)<h)f(0,e)},
  mob(){const g=this.g;return g.ev.open(g.ev.crowd(),16)||g.ev.open(g.pl.p,24)},
  jet(s){this.jt.push({p:s.p,t:1.1,r:s.r,hit:new Set()})},
  burnAt(p){const L=this.pz;if(L.length>=16||L.some(q=>flat(q,p)<2.6&&Math.abs(q.y-p.y)<2))return;L.push(p.clone())},
  finUp(dt){const w=this.w,g=this.g,pl=g.pl;this.strikes(dt);if(this.rv>0)this.rv-=dt;
    for(const j of[...this.jt]){j.t-=dt;if(j.t<=0){this.jt.splice(this.jt.indexOf(j),1);continue}for(let i=0;i<3;i++)w.fx?.add(V(j.p.x+rnd(-.4,.4),j.p.y+rnd(0,1),j.p.z+rnd(-.4,.4)),V(rnd(-.8,.8),rnd(9,15),rnd(-.8,.8)),{life:rnd(.6,1.2),s0:.25,s1:rnd(.9,1.7),c:[.86,.92,.96],a:.45,g:6,drag:.4});this.each(j.p,j.r,(me,e)=>{if(j.hit.has(e))return;j.hit.add(e);if(me){pl.v.y=12.5;pl.gr=false}else{e.hv=8.5}},3)}
    const Z=this.pz;if(Z.length){for(const p of Z)if(p.distanceTo(pl.eye)<46){if(Math.random()<dt*26)w.fx?.add(V(p.x+rnd(-1,1),p.y+rnd(.05,.4),p.z+rnd(-1,1)),V(rnd(-.3,.3),rnd(1.8,3.6),rnd(-.3,.3)),{ty:1,life:rnd(.5,1),s0:rnd(.5,1),s1:.15,c:[6.6,2.3,.46],a:.9,cool:1,drag:.4});if(Math.random()<dt*3)w.fx?.add(V(p.x,p.y+1.6,p.z),V(rnd(-.4,.4),rnd(1.4,2.6),rnd(-.4,.4)),{life:rnd(2,3.4),s0:.6,s1:rnd(2,3.4),c:[.07,.065,.06],a:.4,drag:.4})}if((this.pT=(this.pT||0)-dt)<=0){this.pT=.5;for(const p of Z)this.each(p,1.5,(me,e)=>me?this.hitMe(7,'pozar'):e.hurt(9,{dir:V(.01,0,.01),part:'torso',point:e.eye(),tur:1,dot:1}),1.8)}}},
  // co ile sekund coś się dzieje; pierwszy raz po chwili ciszy
  every(T,dt,s,f){if(!this.host)return;if((this.et=(this.et??3.5)-dt)<=0){this.et=s;f()}},
  s_prad(){},u_prad(dt,T){this.every(T,dt,2.3,()=>{const p=this.g.ev.crowd();this.strike(p,1.15,'prad','',2.5)});if(Math.random()<dt*.5)this.g.rend.flash=Math.max(this.g.rend.flash,.05)},
  s_metan(){},u_metan(dt,T){this.every(T,dt,9,()=>this.strike(this.mob(),1.8,'metan','shell',3.2));if(Math.random()<dt*7){const p=this.g.pl.p;this.w.fx?.add(V(p.x+rnd(-7,7),p.y+rnd(.2,2.2),p.z+rnd(-7,7)),V(rnd(-.2,.2),rnd(.05,.3),rnd(-.2,.2)),{life:rnd(2,4),s0:.5,s1:rnd(1.4,2.6),c:[.40,.46,.22],a:.10,drag:.4})}},
  spark(a,b){if(this.ft<0||this.D.f!=='metan'||Math.random()>.12)return;const w=this.w;w.later(.05,()=>w.explode(b.clone().lerp(a,.02),'mini','player'))},
  s_dzwig(){},u_dzwig(dt,T){this.every(T,dt,12,()=>{const B=this.w.map.b,c=this.g.ev.crowd(),a=rnd(6.283),x=Math.cos(a),z=Math.sin(a),s=V(c.x-x*20,0,c.z-z*20);this.g.audio.creak?.(c);for(let i=0;i<9;i++){const p=V(s.x+x*i*5,0,s.z+z*i*5);if(p.x<B.x0+1||p.x>B.x1-1||p.z<B.z0+1||p.z>B.z1-1)continue;const h=this.w.ray(V(p.x,30,p.z),V(0,-1,0),40);p.y=h?h.point.y:0;this.strike(p,2.3+i*.09,'dzwig','shell',2.8)}})},
  s_kont(){},u_kont(dt,T){this.every(T,dt,3.4,()=>this.strike(this.mob(),2.2,'kont','wreck',3.1))},
  s_pozar(){},u_pozar(dt,T){this.every(T,dt,this.pz.length>9?9:4.5,()=>this.strike(this.mob(),2,'pozar','',1.7))},
  s_gejzer(){},u_gejzer(dt,T){this.every(T,dt,2.6,()=>this.strike(this.mob(),1.5,'gejzer','',1.9))},
  s_gazo(){this.HL=(this.w.struct?.houses||[]).filter(h=>!h.raze).sort(()=>Math.random()-.5)},u_gazo(dt,T){this.every(T,dt,13,()=>{const h=this.HL.pop();if(!h){this.strike(this.mob(),2,'gazo','cistern',5);return}const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2;for(let i=0;i<4;i++)this.strike(V(lerp(h.x0,h.x1,.25+.5*(i&1)),.1,lerp(h.z0,h.z1,.25+.5*(i>>1))),3.2+i*.35,'gazo','bunker',3.4);this.g.audio.hiss?.(V(cx,1,cz))})},
  s_mrok(){this.g.pw?.cut?.(1e5,...FINN.mrok);this.dk=0},u_mrok(dt,T){this.dk=Math.min(1,(this.dk||0)+dt*.5)},
  s_dzwon(){},u_dzwon(dt,T){this.every(T,dt,13,()=>{const m=['Q','z',[0,0,0,.1,'bim','',1]];if(this.g.net?.on)this.g.net.L.send(m);this.bim()})},
  bim(){const g=this.g,a=g.audio,w=this.w;this.rv=4.5;if(a.on)a.cue('dzwon',1,4.2,(r,o)=>{for(const[f,k,d]of[[196,.5,4],[247,.22,3],[392,.2,2.6],[523,.12,1.8],[98,.4,4]])r.t(o,{f,d,g:k});r.n(o,{type:'bandpass',f:1800,q:2,d:.09,g:.3})},a.src(null),{rate:1,g:1.2});w.shake=Math.max(w.shake,.5);g.rend.flash=Math.max(g.rend.flash,.06);const p=g.pl;if(p.alive&&!p.veh&&p.gr){p.v.x+=rnd(-4,4);p.v.z+=rnd(-4,4);p.v.y=3.4;p.gr=false}if(this.host)for(const e of g.ai.list)if(e.alive&&!e.net&&!e.veh)e.hv=3.2},
  s_piwo(){this.water(.62,[.17,.085,.012])},u_piwo(dt,T){this.rise(dt,.8);const p=this.g.pl,k=smooth(clamp((T-3)/6))*(p.p.y<(this.fl?.y??0)+.1?1:.35);if(p.alive&&!p.veh){p.yaw+=Math.sin(T*.83)*.0055*k*dt*60*.35;p.pitch+=Math.cos(T*.61)*.0035*k*dt*60*.35}if(Math.random()<dt*22){const q=p.p;this.w.fx?.add(V(q.x+rnd(-8,8),(this.fl?.y??0)+.05,q.z+rnd(-8,8)),V(0,rnd(.3,.8),0),{life:rnd(.6,1.4),s0:.05,s1:.16,c:[1,.94,.80],a:.7,drag:1})}},
  s_zarod(){},u_zarod(dt,T){const c=(T+18)%34,on=c>20,wr=c>15&&c<=20,w=this.w,g=this.g,p=g.pl;this.gk=damp(this.gk||0,on?1:wr?.35:0,1.2,dt);if(wr&&!this.gw){this.gw=1;g.ui.toast('Zarodniki nadlatują. Wejdź pod dach');g.audio.uiTick?.(300)}if(c<2)this.gw=0;for(let i=0;i<2;i++)if(Math.random()<dt*36*this.gk){const x=p.p.x+rnd(-12,12),z=p.p.z+rnd(-12,12);if(!w.map.inside(x,z))w.fx?.add(V(x,p.p.y+rnd(.2,3),z),V(.5,rnd(-.1,.2),.2),{life:rnd(1.5,3),s0:.8,s1:rnd(2,3.6),c:[.30,.52,.12],a:.24,drag:.3})}if(on&&(this.gt=(this.gt||0)-dt)<=0){this.gt=.6;const wet=q=>!w.map.inside(q.x,q.z)&&!w.ray(V(q.x,q.y+1.7,q.z),UP,7);if(p.alive&&!p.veh&&wet(p.p))this.hitMe(5,'zarod');if(this.host)for(const e of[...g.ai.list])if(e.alive&&!e.net&&!e.veh&&e.hp>35&&wet(e.p))e.hurt(4,{dir:V(.01,0,.01),part:'torso',point:e.eye(),tur:1,dot:1})}},
  s_meteor(){},u_meteor(dt,T){this.every(T,dt,2.7,()=>this.strike(this.mob(),2.4,'meteor','meteor',5))},
  s_wir(){this.s_grav?.()},u_wir(dt,T){this.u_grav?.();const c=T%15,a=Math.floor(T/15)*2.1,k=c>10?Math.sin((c-10)/5*Math.PI):0,g=this.g,p=g.pl;if(c>9&&c<9+dt*1.5){g.ui.toast('Trzymaj się, stacja przyspiesza');g.audio.creak?.(p.p)}if(k<=0)return;this.w.shake=Math.max(this.w.shake,.10*k);if(p.alive&&!p.veh){p.v.x+=Math.cos(a)*15*k*dt;p.v.z+=Math.sin(a)*15*k*dt}if(this.host)for(const e of g.ai.list)if(e.alive&&!e.net&&!e.veh){const n=this.w.nav,x=e.p.x+Math.cos(a)*2*k*dt,z=e.p.z+Math.sin(a)*2*k*dt,q=n.cell(V(x,e.p.y,z));if(q>=0&&flat(n.pos(q),{x,z})<.4){e.p.x=x;e.p.z=z}}},
  s_pyl(){this.g.ev.perm='sand'},u_pyl(dt,T){this.every(T,dt,4.6,()=>this.strike(this.mob(),1.5,'prad','',3))},
  s_samolot(){const m=this.w.map.mid,a=rnd(6.283);this.sa=a;this.g.ev.perm='rain';this.rn={f:6,L:[]};if(!this.host)return;const c=V(m[0],0,m[2]);for(let i=0;i<9;i++){const p=V(c.x+Math.cos(a)*(i-4)*6.5,0,c.z+Math.sin(a)*(i-4)*6.5),h=this.w.ray(V(p.x,34,p.z),V(0,-1,0),44);p.y=h?h.point.y:0;this.strike(p,6.4+i*.16,'samolot',i%3===1?'pal':'bunker',5)}},
  u_samolot(dt,T){const g=this.g,m=this.w.map.mid,a=this.sa??0;if(!this.pn&&T<5){const q=g.arena?.st?.air?.('cargo',['body']);if(q){this.pn=q;q.scale.setScalar(1.15);this.o.push(q)}g.audio.flyby?.(V(m[0],20,m[2]),5,1)}if(this.pn&&T<7.6){const k=clamp(T/6.6),d=lerp(-190,14,k);this.pn.position.set(m[0]+Math.cos(a)*d,lerp(58,1.5,smooth(k)),m[2]+Math.sin(a)*d);this.pn.rotation.set(rnd(-.02,.02),-a,-.16+.1*k,'YXZ');for(let i=0;i<2;i++)this.w.fx?.add(this.pn.position.clone().add(V(rnd(-2,2),rnd(-1,1),rnd(-2,2))),V(rnd(-1,1),rnd(0,2),rnd(-1,1)),{ty:i?0:1,life:rnd(.6,1.6),s0:1,s1:3,c:i?[.08,.07,.07]:[7,2.6,.5],a:.7,drag:.4})}else if(this.pn&&!this.pe){this.pe=1;this.pn.position.y=1;this.w.shake=1.4}if(this.host)g.ev.r_rain(this.rn,dt);this.every(T,dt,8,()=>{if(T>12)this.strike(this.mob(),2,'pozar','',1.7)})},
  s_salwa(){},u_salwa(dt,T){this.every(T,dt,15,()=>{const c=this.g.ev.crowd();this.g.audio.siren?.(c.clone().setY(9));for(let i=0;i<8;i++){const p=this.g.ev.open(c,13);if(p)this.strike(p,2.8+i*.32,'salwa','shell',3.6)}})},
  s_lancuch(){this.et=2},u_lancuch(dt,T){this.every(T,dt,T<20?4:10,()=>{const p=this.mob();if(p)this.strike(p,2.6,'lancuch','pal',5.5)})},
  s_mroz(){this.g.ev.perm='snow';this.cz=0},u_mroz(dt,T){const g=this.g,p=g.pl,w=this.w,out=p.alive&&!p.veh&&!w.map.inside(p.p.x,p.p.z)&&!this.pz.some(q=>flat(q,p.p)<4);this.cz=clamp((this.cz||0)+(out?dt/14:-dt/4));if(p.alive){p.v.x*=1-this.cz*.9*dt;p.v.z*=1-this.cz*.9*dt}if(this.cz>=1&&(this.ct=(this.ct||0)-dt)<=0){this.ct=1;if(p.hp>25)this.hitMe(6,'mroz');g.ui.toast('Zamarzasz. Wejdź do budynku')}if(this.cz>.4&&Math.random()<dt*5)w.fx?.add(p.eye.clone().addScaledVector(p.fwd,.35).setY(p.eye.y-.12),p.fwd.clone().multiplyScalar(.7).setY(.15),{life:1.1,s0:.04,s1:.32,c:[.9,.94,1],a:.22,drag:1.6});if(this.host)for(const e of g.ai.list)if(!e.net)e.wet=e.alive&&!w.map.inside(e.p.x,e.p.z)?.85:1},
  finEnd(){this.sg=null;this.gfxOff();this.zp=null;this.B_=null;this.zs=[];this.jt=[];this.pz=[];this.rv=0;this.et=undefined;this.pn=null;this.pe=0;this.cz=0;this.res=0;if(this.dk){this.dk=0;const w=this.g.pw;if(w?.t>100)w.t=.1}}})}
