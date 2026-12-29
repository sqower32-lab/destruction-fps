// Pora dnia: rano, dzień, zachód, noc albo płynna zmiana w trakcie meczu. Światło pośrednie jest policzone raz, dla pogody mapy,
// a pora dnia mnoży w nim tylko to, co dało niebo i słońce. Dzięki temu zmiana nic nie kosztuje, a lampy w domach świecą dalej tak samo.
import * as THREE from 'three';
import {U,SKYU} from './render.js';
import {DAY} from './gi.js';
import {coneGeo,coneMat} from './power.js';
import {clamp,lerp,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i);
export const TOD={zmiana:'Zmienna',rano:'Rano',mgla:'Mglisty poranek',dzien:'Dzień',burza:'Burza',zlota:'Złota godzina',zachod:'Zachód',noc:'Noc'};
// do wyboru są cztery; mgła, burza, złota godzina i zachód przychodzą same w zmiennej
export const PORY=['zmiana','rano','dzien','noc'];
// pory spoza koła dnia: stoją w miejscu przez cały mecz
const FIX={mgla:1,burza:1,zlota:1};
// na Księżycu nie ma pogody, a Zajezdnia jest nocą z założenia
export const todOk=m=>!m.room&&!m.night&&!m.space&&!m.suit&&!m.zom;
// areny nie mają latarni, więc noc z poziomu Ultra zamienia się tam w zachód
export const todOf=(s,m)=>!todOk(m)?null:m.hid&&s.tod0&&s.tod==='noc'?'zachod':TOD[s.tod]?s.tod:'zmiana';
// dodatkowe latarnie: x, z, obrót wysięgnika, wysokość podłoża
const LAT={kompleks:[[21.5,-1.75,2.36],[20.75,29.75,0],[47.75,14.75,1.57],[33.5,-1,0.79],[-10,14.75,0],[33.5,34.25,0]],kopalnia:[[18.25,19.75,1.57],[18.25,52,-1.57,1.5],[43,19,2.36],[46,43.75,2.36],[70,43.75,1.57],[61,26.5,0],[29.5,35.5,0.79],[78.25,28,0],[82.75,61,-1.57]],osiedle:[[49.75,19,0],[59.5,40,0.79],[22.75,21.25,0]],kosmodrom:[[28.25,68,-1.57],[35,22.25,0],[63.5,38.75,1.57],[89.75,32,-3.14],[106.25,70.25,-1.57],[107,44.75,-2.35],[20,38,-2.35],[113,15.5,0],[77.75,71,1.57],[44,62.75,-3.14]],lotnisko:[[63.5,65.75,-0.79],[106.25,29,-1.57],[25.25,71,1.57],[117.5,74,0],[23,51.5,-0.79],[89,74,0.79],[60.5,47.75,-1.57],[45.5,73.25,1.57],[41.75,26.75,-2.35]],baza:[[23,68.75,1.57],[44.75,55.25,-3.14],[69.5,64.25,-0.79],[96.5,25.25,-1.57],[116.75,35,0],[119.75,71.75,-3.14],[99.5,42.5,-3.14],[29,47.75,0],[52.25,71.75,1.57],[84.5,69.5,2.36]],metro:[[68.75,36.5,-0.79],[26,35,-2.35],[99.5,64.25,1.57],[118.25,74,1.57],[110,39.5,-3.14],[35,72.5,1.57]],rafineria:[[22.25,68,-3.14],[46.25,68,1.57],[71.75,26,-1.57],[80,68,0],[93.5,38,0],[23.75,21.5,2.36],[110.75,22.25,-3.14],[22.25,47.75,1.57],[113.75,41,0.79],[54.5,29,0.79]],lodowiec:[[114.5,22.25,-1.57],[67.25,72.5,2.36],[51.5,20,-1.57],[20,52.25,0],[110,41,1.57],[77,22.25,-1.57],[83.75,64.25,1.57],[52.25,68.75,0],[124.25,68.75,1.57]],platforma:[[53,48.5,-0.79],[86.75,22.25,-1.57],[53,25.25,0.79],[68.75,63.5,2.36],[70.25,31.25,-3.14],[97.25,55.25,0.79],[110,14.75,-2.35]],dzungla:[[22.25,30.5,-3.14],[22.25,62,-0.79],[47,61.25,-2.35],[47.75,23,1.57],[71.75,28.25,-1.57],[74,52.25,-3.14],[92.75,68,1.57],[95,34.25,0],[111.5,53,1.57]]};
const SODA=[1,.70,.38];
// w dzień nie świecą, więc liczą się osobno: gospodarz i goście mają te same latarnie niezależnie od wybranej pory
export function nightLamps(w,id,ROADS,PL){
  const P=(x,y,z,r)=>w.addProp('streetlamp',x,y,z,r);
  for(const[x,z,r,y=0]of LAT[id]||[])P(x,y,z,r);
  if(ROADS){const B=PL.filter(p=>p.k!=='gora'&&p.k!=='las').map(p=>p.r),has=w.props.filter(p=>p.type==='streetlamp').map(p=>[p.x,p.z]),free=(x,z)=>!w.houses.some(h=>x>h[0]-1&&x<h[2]+1&&z>h[1]-1&&z<h[3]+1)&&!w.props.some(p=>Math.abs(p.x-x)<1.7&&Math.abs(p.z-z)<1.7)&&!ROADS.some(([wd,,p])=>p.some((a,i)=>i&&seg(p[i-1],a,x,z)<wd/2+.7));let s=1;
    for(const[wd,k,p]of ROADS)if(k==='a')for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,d]=p[i],L=Math.hypot(c-a,d-b),ux=(c-a)/L,uz=(d-b)/L;for(let t=12;t<L-6;t+=25){s=-s;const x=a+ux*t-uz*s*(wd/2+1.3),z=b+uz*t+ux*s*(wd/2+1.3);if(!B.some(r=>x>r[0]-14&&x<r[2]+14&&z>r[1]-14&&z<r[3]+14)||!free(x,z)||has.some(q=>Math.hypot(q[0]-x,q[1]-z)<17))continue;const y=w.land.at(x,z);if(y<-.05||w.land.slope(x,z)>.3)continue;has.push([x,z]);P(x,y-.04,z,Math.atan2(-ux*s,-uz*s)+Math.PI/2)}}}
  w.nl=[];for(const p of w.props)if(p.type==='streetlamp'&&!p.onBreak&&!p.o.lamp){const r=2*Math.atan2(p.q.y,p.q.w),x=p.x+Math.cos(r)*1.25,z=p.z-Math.sin(r)*1.25,l={x,y:p.y+4.86,z,r,on:true,p:w.map.br?7:5.2,prop:p};l.g=(w.glows=w.glows||[]).push({x,y:p.y+4.93,z,sx:.52,sy:.05,sz:.17,c:SODA.map(v=>v*9),k:0,ry:r})-1;p.onBreak=()=>{l.on=false;w.gi?.dirty(l.x,l.y,l.z,9);w.day?.lampOut(l);w.fx?.sparks(V(l.x,l.y,l.z),V(0,-1,0),14)};w.nl.push(l)}}
const seg=(a,b,x,z)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)};

// --- wygląd pór dnia ---
const mul=(a,b)=>a.map((v,i)=>v*b[i]),amb=e=>[0,1,2].map(i=>e.lo[i]*.5+e.hi[i]*.3+e.col[i]*.05+.012);
const ENV0={lo:[.62,.66,.74],hi:[.52,.62,.80],col:[5.6,4.35,2.95],sun:[-.60,.50,.62]},SK0={kH:[.80,.68,.54],kZ:[.20,.31,.47],kG:[1.1,.80,.48],kC:[1.35,1.1,.85],kD:[.62,.58,.56],kS:[.46,.42,.39],kP:[.46,.8,1,0],kF:[.60,.55,.49,1],kV:.9};
function looks(D){const e={...ENV0,...D.env},k={...SK0,...D.sky},P=k.kP,F=k.kF,az=Math.atan2(e.sun[2],e.sun[0]),sy=e.sun[1]/Math.hypot(...e.sun),eve=k.kH[0]/k.kH[2]>1.35&&sy<.42,S=(da,s)=>{const c=Math.sqrt(1-s*s);return[Math.cos(az+da)*c,s,Math.sin(az+da)*c]};
  const own={sun:S(0,sy),col:e.col,lo:e.lo,hi:e.hi,kH:k.kH,kZ:k.kZ,kG:k.kG,kC:k.kC,kD:k.kD,kS:k.kS,kP:P,kF:F,kV:k.kV,ex:D.ex?.k||1,n:0},cl=[P[0],P[1]];
  // mapy o zachodzie dostają osobny dzień
  const day=eve?{...own,sun:S(-.5,.62),col:[6.3,5.7,4.7],lo:[.66,.70,.74],hi:[.42,.58,.86],kH:[.78,.84,.90],kZ:[.12,.28,.62],kG:[1.0,.88,.64],kC:[1.32,1.26,1.18],kD:[.70,.74,.80],kS:k.kS.map(v=>Math.min(.6,Math.max(v*2.4,.34))),kP:[...cl,1,0],kF:[.68,.74,.82,F[3]*.6],kV:.2,ex:1}:{...own,sun:S(0,Math.max(sy,.42))},ds=day.kS;
  return{dzien:day,
    zachod:eve?own:{...own,sun:S(.62,.17),col:[4.9,2.35,1.10],lo:[.58,.40,.38],hi:[.20,.24,.44],kH:[.96,.44,.26],kZ:[.06,.10,.29],kG:[1.3,.56,.24],kC:[1.05,.56,.44],kD:[.33,.25,.34],kS:mul(ds,[.44,.33,.40]),kP:[...cl,.7,.4],kF:[.52,.33,.33,F[3]*1.1]},
    rano:{...own,sun:S(-.85,.24),col:[4.2,2.75,1.85],lo:[.56,.49,.52],hi:[.23,.32,.52],kH:[.97,.62,.48],kZ:[.15,.21,.44],kG:[1.15,.70,.44],kC:[1.15,.82,.72],kD:[.50,.45,.54],kS:mul(ds,[.62,.58,.66]),kP:[...cl,.8,.2],kF:[.60,.55,.57,F[3]*1.4+.2],kV:Math.min(k.kV,.36),ex:1},
    // złota godzina: niskie, ciepłe słońce, długie cienie i smugi światła w powietrzu
    zlota:{...own,sun:S(eve?-.25:.42,.30),col:[5.9,3.75,2.0],lo:[.64,.54,.47],hi:[.30,.38,.58],kH:[.96,.66,.42],kZ:[.13,.23,.50],kG:[1.45,.86,.42],kC:[1.35,.92,.62],kD:[.48,.38,.40],kS:mul(ds,[.72,.56,.48]),kP:[...cl,1,0],kF:[.68,.53,.40,F[3]*1.1+.1],kV:Math.max(k.kV,.62),ex:1},
    // mglisty poranek: blade słońce, daleki plan znika, a przy ziemi leżą płaty mgły (kL: gęstość, wysokość)
    mgla:{...own,sun:S(-.85,.30),col:[2.1,1.80,1.50],lo:[.55,.57,.59],hi:[.42,.48,.55],kH:[.70,.72,.74],kZ:[.38,.45,.54],kG:[.75,.62,.48],kC:[.84,.84,.84],kD:[.56,.59,.63],kS:mul(ds,[1.05,1.08,1.12]),kP:[P[0]-.10,.9,.35,0],kF:[.62,.655,.69,Math.min(9,F[3]*1.8+4.4)],kV:.5,ex:1,kL:[.050,1.5]},
    // burza: ołowiane niebo, prawie bez cieni
    burza:{...own,sun:S(-.35,.60),col:[1.15,1.22,1.32],lo:[.34,.38,.43],hi:[.22,.26,.31],kH:[.215,.245,.285],kZ:[.105,.125,.155],kG:[.05,.055,.065],kC:[.23,.26,.30],kD:[.075,.088,.11],kS:mul(ds,[.36,.40,.47]),kP:[.10,.98,.0,0],kF:[.22,.25,.30,Math.min(6,F[3]*1.2+1.6)],kV:.10,ex:.78},
    noc:{...own,sun:S(2.5,.56),col:[.25,.34,.54],lo:[.034,.039,.062],hi:[.014,.021,.044],kH:[.058,.066,.100],kZ:[.005,.009,.025],kG:[.11,.14,.21],kC:[.060,.068,.096],kD:[.016,.019,.030],kS:mul(ds,[.030,.034,.050]),kP:[P[0]+.06,P[1]*.85,.9,1.5],kF:[.026,.033,.053,F[3]*1.1],kV:k.kV*.7,ex:.60,n:1}}}
// koło dnia: pora i chwila, w której wypada
const RING=[[0,'rano'],[.03,'rano'],[.07,'mgla'],[.10,'mgla'],[.15,'dzien'],[.30,'dzien'],[.335,'burza'],[.39,'burza'],[.425,'dzien'],[.49,'zlota'],[.55,'zachod'],[.655,'noc'],[.90,'noc'],[1,'rano']],AT={rano:.02,dzien:.28,zachod:.55,noc:.78,mgla:.03,burza:.30,zlota:.49};
// burza na danej mapie: na śnieżnych zamieć, na pustyni piach, a gdzie indziej ulewa
const SNOWY=new Set(['osiedle','lodowiec']),wea=m=>m.air==='snow'||SNOWY.has(m.id)?'snow':m.dust?'sand':'rain';
export class Day{
  constructor(g,D){this.g=g;const w=this.w=g.w;w.day=this;this.D=D;this.ok=todOk(D);this.t=0;this.u0=0;this.kk='';this.n=-1;this.sd=V();this.lim=0;this.say=0;const e={...ENV0,...D.env};this.base=amb(e);if(this.ok)this.L=looks(D);
    const L=w.nl||[];this.cn=null;if(L.length){const c=this.cn=new THREE.InstancedMesh(coneGeo(.05),coneMat(),L.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),cl=new THREE.Color();L.forEach((l,i)=>{l.ci=i;c.setMatrixAt(i,m.compose(V(l.x,l.y,l.z),q,V(3.1,4.7,3.1)));c.setColorAt(i,cl.setRGB(SODA[0]*.10,SODA[1]*.10,SODA[2]*.10))});c.frustumCulled=false;c.layers.set(0);c.renderOrder=22;c.visible=false;w.scene.add(c)}
    this.lit=-1;DAY.c=[1,1,1];DAY.n=[0,0,0];U.uDayC.value.set(1,1,1);U.uNLc.value.set(0,0,0)}
  lampOut(l){if(this.cn){this.cn.setMatrixAt(l.ci,new THREE.Matrix4().makeScale(0,0,0));this.cn.instanceMatrix.needsUpdate=true}this.w.glowSet?.(l.g,0)}
  // długość całej doby: zwykły mecz osiem minut, wyspa ponad dwadzieścia, żeby noc wypadła na końcówkę
  get len(){return this.w.map.br?1320:480}
  get key(){return this.g.net?.on&&this.g.net.cfg?.td?this.g.net.cfg.td:todOf(this.g.set,this.D)}
  get u(){if(this.cu!=null)return this.cu;const k=this.key;return k==='zmiana'?(this.u0+this.t/this.len)%1:AT[k]??AT.dzien}
  // początek meczu: na wyspie zawsze rano, na małych mapach losowo, a we wspólnej grze tak, jak u gospodarza
  start(){this.t=0;const c=this.g.net?.on?this.g.net.cfg:null;this.zt=6;{const f=this.fix,b=f==='burza'?wea(this.w.map):null;if(this.g.ev)this.g.ev.base=b;this.g.cov?.reset(b==='rain'?1:f==='mgla'?.45:0,b==='snow'?.9:0,b==='sand'?.8:0)}this.u0=this.w.map.br?.11:c?c.tu||0:this.g.hf0?.u0??Math.random();this.said=this.key==='zmiana'?this.etap:this.name;if(this.said==='burza'&&!this.fix&&this.g.ev)this.g.ev.base=wea(this.w.map);this.set(true)}
  // pora stała spoza koła dnia; efekt Chaosu z własną porą na chwilę ją wyłącza
  get fix(){const k=this.key;return this.ok&&FIX[k]&&this.cu==null?k:null}
  get name(){const u=this.u;return u<.13||u>.93?'rano':u<.47?'dzien':u<.625?'zachod':'noc'}
  // etap zmiennej pory: mgła nad ranem i burza w środku dnia
  get etap(){const u=this.u;return u>.045&&u<.125?'mgla':u>.325&&u<.40?'burza':this.name}
  sync(u){if(this.key!=='zmiana'||!Number.isFinite(u))return;const d=((u-this.u)%1+1.5)%1-.5;if(Math.abs(d)>.004)this.u0=(this.u0+d+1)%1}
  mix(u){let i=1;while(RING[i][0]<u&&i<RING.length-1)i++;const[a,ka]=RING[i-1],[b,kb]=RING[i],A=this.L[ka],B=this.L[kb],t=clamp((u-a)/(b-a)),s=smooth(t),o={};for(const k of['col','lo','hi','kH','kZ','kG','kC','kD','kS','kP','kF'])o[k]=A[k].map((v,j)=>lerp(v,B[k][j],s));for(const k of['kV','ex','n'])o[k]=lerp(A[k],B[k],s);if(A.kL||B.kL)o.kL=[lerp(A.kL?.[0]||0,B.kL?.[0]||0,s),(A.kL||B.kL)[1]];
    // słońce zachodzi, a dopiero potem wschodzi księżyc: kierunek cieni zmienia się, gdy nic nie świeci
    if(A.n!==B.n){const h=t<.5,q=h?t*2:(t-.5)*2,X=h?A:B,f=h?(1-q)**1.5:q**1.5;o.col=X.col.map(v=>v*f);o.sun=[X.sun[0],h?lerp(X.sun[1],.05,q):lerp(X.sun[1]*.7,X.sun[1],q),X.sun[2]];if(!h)o.kP[2]*=q;else o.kP[2]*=1-q*.6;o.kG=o.kG.map(v=>v*(h?1-q*.45:.35+.65*q))}else o.sun=A.sun.map((v,j)=>lerp(v,B.sun[j],s));return o}
  set(force){if(!this.ok)return;const g=this.g,w=this.w,r=g.rend,u=this.u,k=u.toFixed(4)+(this.fix||'');if(!force&&k===this.kk)return;this.kk=k;const o=this.o=this.fix?{...this.L[this.fix]}:this.mix(u),ev=g.ev;{const q=o.kL;SKYU.kL.value.set(q?q[0]:0,q?q[1]:1,w.map.sh?0:0,0)}for(const n of['kH','kZ','kG','kC','kD','kS','kP'])SKYU[n].value.set(...o[n]);SKYU.kV.value=o.kV;
    // mgłę i słońce dzieli z pogodą, burzą i strefą
    ev?.fog0.set(...o.kF);ev?.sun0.set(...o.col);if(ev?.wk>0)ev.weather(0);else{SKYU.kF.value.set(...o.kF);U.uSunC.value.set(...o.col).multiplyScalar(ev?.dim??1)}g.arena?.zone?.kF0?.set(...o.kF);
    const a=amb(o),c=a.map((v,i)=>v/this.base[i]);DAY.c=c;U.uDayC.value.set(...c);const nk=this.n=o.n;w.map.nk=nk;w.map.night=nk>.55?1:0;this.exk=o.ex;
    // latarnie zapalają się o zmierzchu
    const lk=g.tor?.black||g.arena?.ev?.black?0:clamp((nk-.12)/.3);if(Math.abs(lk-this.lit)>.01||force){this.lit=lk;const s=SODA.map(v=>v*lk*1.7);DAY.n=s;U.uNLc.value.set(...s);if(this.cn){this.cn.visible=lk>.02;this.cn.material.uniforms.uK.value=lk*lk}for(const l of w.nl||[])if(l.on)w.glowSet(l.g,lk)}
    const d=_d.set(...o.sun).normalize(),q=r.q.shadow>1500?0:r.q.shadow>1000?1:2,th=[.0035,.007,.022][q]*(w.map.br?2:1),an=force?9:d.angleTo(this.sd);if(an>th){this.sd.copy(d);this.fa=(this.fa||0)+an;const far=force||this.fa>(q>1?.12:.05);if(far)this.fa=0;r.turnSun(d,far)}}
  update(dt,play){if(!this.ok)return;if(play){this.t+=dt;const n=this.key==='zmiana'&&this.cu==null?this.etap:this.said;if(n!==this.said){const od=this.said;this.said=n;const b=wea(this.w.map);if(this.g.ev)this.g.ev.base=n==='burza'?b:null;this.g.ui.toast(od==='burza'?'Przejaśnia się':od==='mgla'?'Mgła opada':{mgla:'Podnosi się mgła',burza:b==='snow'?'Nadciąga zamieć':b==='sand'?'Nadciąga burza piaskowa':'Nadciąga burza',rano:'Świta',dzien:'Robi się jasno',zachod:'Zachodzi słońce',noc:'Zapada noc'}[n])}}else if(this.tl>0){this.tl-=dt;this.u0=(this.u0+dt/7)%1;if(this.tl<=0){this.u0=.28;this.set(true)}}
    const b=!!(this.g.tor?.black||this.g.arena?.ev?.black);if(b!==this.bk){this.bk=b;this.kk=''}if((this.lim-=dt)<=0){this.lim=play?.1:.03;this.set()}}
  // wybór w menu widać od razu na tle
  pick(show){if(!this.ok)return;this.t=0;this.u0=.28;this.tl=show&&this.key==='zmiana'?7:0;this.set(true)}
}
const _d=V();
