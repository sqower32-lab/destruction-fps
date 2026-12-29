// Wydarzenia na mapie: trzęsienie ziemi, tornado, burze, brak prądu, ostrzał, zrzut, pożar i powódź.
// Każde jest zapowiadane, dotyczy obu drużyn tak samo i zmienia sposób poruszania się; żadne nie pojawia się w każdym meczu.
import * as THREE from 'three';
import {SKYU,U} from './render.js';
import {A,airLoad} from './assets.js';
import {ic} from './icons.js';
import {STREAKS} from './loadout.js';
import {waterMat,boxGeo} from './extras.js';
import {M} from './render.js';
import {L} from './config.js';
import {clamp,damp,rnd,lerp,pick,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),$=i=>document.getElementById(i),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// warn = sekundy od zapowiedzi do początku, run = czas trwania
export const EVENTS={
  quake:{t:'Trzęsienie ziemi',warn:4,run:9,sub:'Wyjdź z budynków i odsuń się od ścian'},tornado:{t:'Tornado',warn:5,run:32,sub:'Wciąga ludzi, pojazdy i lekkie ściany'},
  sand:{t:'Burza piaskowa',warn:5,run:38,sub:'Widać tylko na kilkanaście metrów'},snow:{t:'Zamieć',warn:5,run:38,sub:'Widać tylko na kilkanaście metrów'},rain:{t:'Burza z piorunami',warn:4,run:40,sub:'Pioruny biją w otwarte miejsca'},
  dark:{t:'Awaria zasilania',warn:2,run:30,sub:'Gasną światła i mapa w rogu'},shell:{t:'Ostrzał artyleryjski',warn:6,run:9,sub:'Uciekaj z czerwonego kręgu'},drop:{t:'Zrzut zaopatrzenia',warn:1,run:46,sub:'Kto pierwszy, ten dostaje nagrodę za serię'},
  zero:{t:'Awaria grawitacji',warn:4,run:15,sub:'Skacz pod sufit i uważaj na krawędzie'},dekom:{t:'Rozszczelnienie',warn:4,run:7,sub:'Odsuń się od okien, szyby pękają'},
  fire:{t:'Pożar',warn:4,run:30,sub:'Płomienie odcinają przejścia'},flood:{t:'Powódź',warn:5,run:32,sub:'Woda spowalnia, wejdź wyżej'},
  lawina:{t:'Lawina',warn:8,run:10,sub:'Schowaj się w budynku albo uciekaj na południe'},fala:{t:'Olbrzymie fale',warn:7,run:27,sub:'Wejdź do środka albo na wyższy pokład'},
  zbior:{t:'Zbiornik zaraz wybuchnie',rt:'Zbiornik płonie',warn:9,run:16,sub:'Uciekaj z czerwonego kręgu'},gaz:{t:'Wyciek gazu',rt:'Wybuch gazu',warn:8,run:9,sub:'Wyjdź z oznaczonego budynku'},
  alarm:{t:'Alarm w bazie',warn:3,run:28,sub:'Bramy się zamykają, zaraz ostrzał'},metro:{t:'Awaria metra',warn:3,run:34,sub:'Pociągi jadą jeden za drugim, zejdź z torów'}};
const F1_=3.5,MARKED=['fire','gaz','zbior','tornado','drop'];
export const ICO={quake:'quake',tornado:'tornado',sand:'cloud',snow:'cloud',rain:'storm',dark:'bolt',shell:'strike',drop:'supply',fire:'flame',flood:'wave',lawina:'cloud',fala:'wave',zbior:'flame',gaz:'flame',alarm:'siren',metro:'train',zero:'graw',dekom:'strike'};
// wagi wydarzeń dla map; meteoryty na Księżycu mają własny system
const DEF={quake:2,drop:3,shell:2,dark:1};
const MAPEV={kompleks:{quake:2,rain:2,dark:2,shell:2,drop:3,fire:1.5},kopalnia:{sand:3,tornado:2,quake:1.5,drop:3,shell:1},port:{rain:3,dark:2,flood:2,shell:1.5,drop:3,fire:1},osiedle:{snow:3,dark:1.5,quake:1.5,fire:1.5,drop:3,shell:1},ksiezyc:{quake:2,dark:2},kosmodrom:{sand:2,tornado:1.5,shell:2,drop:3,quake:1.5,fire:1},lotnisko:{rain:2,tornado:2,dark:2,drop:3,shell:1.5,fire:1}};
export const evOf=m=>({...(m.ev||MAPEV[m.id]||DEF)});
// wydarzenia do wyboru na Poligonie: wspólne dla wszystkich map i te, które ma tylko ta mapa
export const evAll=m=>[...new Set([...Object.keys(evOf(m)),...(m.space?[]:['quake','tornado','sand','snow','rain','dark','shell','drop','fire','flood'])])];
const GLSLN='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
export class Events{
  constructor(g){this.g=g;const w=this.w=g.w;this.cur=null;this.t=rnd(34,60);this.last='';this.obj=[];this.wk=0;this.fog0=SKYU.kF.value.clone();this.sun0=U.uSunC.value.clone();this.vis=99;$('evt').hidden=true}
  get on(){const g=this.g;return!!g.arena&&!g.arena.done&&!g.arena.md?.rounds&&!g.arena.only&&!g.set.noev&&!this.off&&!g.net?.on}
  add(m){this.w.scene.add(m);this.obj.push(m);return m}
  ring(p,r,c=[9,1.6,.7]){const m=this.add(new THREE.Mesh(RG,new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true})));m.position.set(p.x,p.y+.09,p.z);m.scale.setScalar(r);m.renderOrder=20;return m}
  // --- start wybranego albo losowego wydarzenia ---
  start(k){const g=this.g;if(this.cur)this.stop();if(!k&&this.nx){k=this.nx;this.nx=null}if(!k){const W=evOf(this.w.map);delete W[this.last];if(this.w.zg?.on)delete W.zero;let s=0;for(const q in W)s+=W[q];let x=rnd(s);k=Object.keys(W).find(q=>(x-=W[q])<0)||'drop'}const D=EVENTS[k];if(!D)return;this.last=k;const e=this.cur={k,D,st:'warn',t:D.warn,T:0};if(this['w_'+k]?.(e)===false){this.cur=null;this.t=6;return}g.ui.banner(D.t,D.sub);if(k!=='drop')g.audio.siren?.(g.pl.p.clone().add(V(rnd(-30,30),8,rnd(-30,30))));const c=$('evt');c.hidden=false;c.className='';$('evi').innerHTML=ic(ICO[k]);$('evn').textContent=D.t;return e}
  stop(){const e=this.cur;if(!e)return;this['e_'+e.k]?.(e);for(const m of this.obj){this.w.scene.remove(m);m.material?.dispose?.()}this.obj=[];this.cur=null;this.t=rnd(46,82);$('evt').hidden=true}
  end(){this.stop();this.weather(1,true);this.vis=99;this.g.ai&&(this.g.ai.vis=99);this.wk=0;this.g.audio.weather?.(0)}
  // gdzie to się dzieje: znacznik na ekranie i na minimapie
  spot(){const e=this.cur;return e&&MARKED.includes(e.k)&&e.p&&!this.g.arena?.md?.rounds?e.p:null}
  map(dot){const p=this.spot();if(p)dot(p,'#ff9a2e',0,6.4)}
  hud(){const e=$('evk'),g=this.g,p=this.spot();if(!p||!g.pl.alive||g.wp.scoped||g.dev?.ctl||g.pl.veh?.d.fly){if(this.hv)e.style.opacity=this.hv=0;return}const k=this.cur.k;if(this.hk!==k){this.hk=k;e.firstChild.innerHTML=ic(ICO[k])}const q=V(p.x,p.y+(this.cur.top||2)+2,p.z);if(!g.ui.proj(q,e,true)){this.hv=0;return}this.hv=1;const d=Math.round(flat(p,g.pl.p))+' m';if(this.hd!==d){this.hd=d;e.lastChild.textContent=d}e.style.opacity=.95}
  danger(p){if(this.g.fe?.danger(p)||this.g.sec?.q.danger(p))return true;const e=this.cur;return!!e&&!!this['d_'+e.k]?.(e,p)}
  update(dt,play){const g=this.g;if(!play){if(g.state!=='pause'&&(this.cur||this.wk>0))this.end();return}
    if(!this.cur){if(this.on&&(this.t-=dt)<=0)this.start()}
    const e=this.cur;if(e){e.t-=dt;if(e.st==='warn'){this['p_'+e.k]?.(e,dt);if(e.t<=0){e.st='run';e.t=e.D.run;if(e.D.rt)$('evn').textContent=e.D.rt;this['b_'+e.k]?.(e)}}else{e.T+=dt;this['r_'+e.k]?.(e,dt);if(e.t<=0)this.stop()}}
    if(this.cur){const c=this.cur;$('evb').style.setProperty('--v',(clamp(c.st==='warn'?1-c.t/c.D.warn:c.t/c.D.run)*100).toFixed(0)+'%');$('evt').classList.toggle('warn',c.st==='warn')}
    // pogoda narasta i cofa się płynnie
    if(this.cw_===0&&this.wk<.02)this.cw_=null;const pm=this.perm||this.base;if(pm&&this.cw_==null&&!(e&&!this.perm&&['sand','snow','rain'].includes(e.k)&&(e.st==='run'||e.t<2.5)))this.wt=pm;const st=this.cw_!=null?this.cw_:pm||e&&['sand','snow','rain'].includes(e.k)&&(e.st==='run'||e.t<2.5)?1:0,wk=this.wk;this.wk=damp(this.wk,st,st?.8:.6,dt);if(this.wk<.004)this.wk=0;const zp=this.zap>0;if(zp)this.zap=Math.max(0,this.zap-dt*(this.zap>.7?9:2.4));if(this.wk!==wk||this.dim!==this.dm0||zp){this.dm0=this.dim;this.weather(0)}this.air(dt)
    g.ai.vis=this.vis=e?.k==='dark'&&e.st==='run'?26:this.wk>.4&&this.wt!=='rain'?lerp(48,17,this.wk):this.wk>.4?30:99;if(this.base&&!this.perm&&!e)g.ai.vis=this.vis=Math.max(this.vis,this.wt==='rain'?55:42);else if(g.day?.fix==='mgla')g.ai.vis=this.vis=Math.min(this.vis,46);if(this.visC<99)g.ai.vis=Math.min(g.ai.vis,this.visC)}
  // obrażenia od żywiołu: bez autora, nie psują serii nikomu
  harm(p,r,d,k,o={}){const g=this.g,pl=g.pl;for(const x of[...g.ai.list])if(x.alive&&!x.veh&&Math.abs(x.p.y-p.y)<(o.h||2.4)&&flat(x.p,p)<r)x.hurt(d,{dir:x.p.clone().sub(p).setY(.2).normalize(),part:'torso',point:x.eye(),st:k,tur:1,boom:o.push||0});if(pl.alive&&!pl.veh&&Math.abs(pl.p.y-p.y)<(o.h||2.4)&&flat(pl.p,p)<r){pl.kvk=k;pl.hurt(d*.75,null,'boom',null);if(pl.alive)pl.kvk=null}}
  blast(p,t,k){const w=this.w,pl=this.g.pl;if(this.g.arena?.br&&this.g.net?.guest)return;w.vk=k;pl.kvk=pl.alive&&pl.p.distanceTo(p)<9?k:null;w.explode(p,t,{team:-1});w.vk=null;w.later(.2,()=>{if(pl.alive&&pl.kvk===k)pl.kvk=null})}
  // punkt pod gołym niebem w pobliżu walczących
  open(p,r=26){const n=this.w.nav;for(let i=0;i<26;i++){const a=rnd(6.283),d=rnd(3,r),c=n.cell(V(p.x+Math.cos(a)*d,0,p.z+Math.sin(a)*d));if(c<0)continue;const q=n.pos(c).clone();if(q.y<1.2&&!this.w.map.inside(q.x,q.z))return q}return null}
  crowd(){const g=this.g,z=g.arena?.md?.z;if(z&&Math.random()<.5)return pick(z).p.clone();const L=g.ai.list.filter(e=>e.alive);if(g.pl.alive&&Math.random()<.35||!L.length)return g.pl.p.clone();return pick(L).p.clone()}

  // ================================ stacja orbitalna: brak grawitacji i pękające szyby
  b_zero(e){this.g.vd?.zero(e.D.run)}
  e_zero(){this.g.vd?.calm()}
  w_dekom(e){const w=this.w,c=this.crowd(),L=w.panes.filter(p=>p.on&&p.out&&!p.lock).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z));if(!L.length)return false;e.L=[];for(let i=0;i<4&&L.length;i++)e.L.push(...L.splice(Math.random()*Math.min(9,L.length)|0,1))}
  p_dekom(e,dt){for(const p of e.L)if(Math.random()<dt*5)this.w.fx?.sparks(V(p.x+rnd(-.5,.5)*(p.ax==='x'?p.w:.1),p.y+rnd(-.5,.5)*p.h,p.z+rnd(-.5,.5)*(p.ax==='x'?.1:p.w)),UP,2,2);if((e.n=(e.n||0)-dt)<=0){e.n=.6;this.w.audio?.creak(V(e.L[0].x,e.L[0].y,e.L[0].z))}}
  b_dekom(e){e.L.forEach((p,i)=>this.w.later(i*1.1,()=>{if(p.on){this.w.lastBy=null;this.w.breakGlass(p,null,null)}}))}

  // ================================ trzęsienie ziemi
  w_quake(e){e.f=0}
  p_quake(e,dt){this.w.shake=Math.max(this.w.shake,.10+.12*(1-e.t/4))}
  b_quake(e){const w=this.w,S=w.struct,H=(w.houses||[]).length;this.g.audio.collapse?.(this.g.pl.p.clone().add(V(20,0,0)));e.n=0;e.house=H&&Math.random()<.3&&S.houses?.length?pick(S.houses):null;w.audio?.explosion(this.g.pl.p.clone().add(V(40,-6,30)),'x')}
  r_quake(e,dt){const w=this.w,g=this.g,k=Math.sin(Math.min(1,e.T/1.2)*1.57)*clamp(e.t/2),pl=g.pl;w.shake=Math.max(w.shake,.62*k);if(pl.alive&&pl.gr&&!pl.veh){pl.v.x+=rnd(-1,1)*16*dt*k;pl.v.z+=rnd(-1,1)*16*dt*k}for(const x of g.ai.list)x.sup=Math.max(x.sup||0,.5);
    if((e.f-=dt)<=0){e.f=.22;const L=w.panels;for(let i=0;i<2;i++){const p=L[Math.random()*L.length|0];if(!p||p.alive<=.45||p.floor||p.column||p.door||!p.group&&Math.random()<.3)continue;const u=rnd(.2,p.W-.2),v=rnd(p.H*.35,p.H),out=p.hit(u,v,rnd(.35,.8),3200,V(rnd(-1,1),-.2,rnd(-1,1)).normalize(),Math.random()<.5?1:-1,.5);if(out.length){w.spawnCells(p,out,.6);w.audio?.debris(V(p.cx,p.o[1]+1,p.cz),p.mat.snd,.4)}}
      for(let i=0;i<2;i++){const g_=w.panes[Math.random()*w.panes.length|0];if(g_?.on&&Math.random()<.5)w.breakGlass(g_,null,null,true)}
      for(let i=0;i<4;i++){const p=w.props[Math.random()*w.props.length|0];if(!p?.alive||p.o.lamp||p.o.fixed||p.o.obj)continue;if(!p.dyn&&p.y>.5||p.dyn||p.d.h[1]>.7){w.makeDyn(p);if(p.dyn){const m=p.body.mass();p.body.applyImpulse({x:rnd(-1,1)*m*1.6,y:m*1.2,z:rnd(-1,1)*m*1.6},true)}}}
      const q=g.pl.p;w.fx?.dust(V(q.x+rnd(-12,12),rnd(.1,3),q.z+rnd(-12,12)),[.62,.58,.52],3,1.2)}
    if(e.house&&e.T>3.4){const h=e.house;e.house=null;if(!h.raze)w.struct.raze(h,[(h.x0+h.x1)/2,(h.z0+h.z1)/2])}}

  // ================================ tornado
  w_tornado(e){const B=this.w.map.b,o=Math.random()<.5,s=Math.random()<.5?1:-1;e.p=o?V(s>0?B.x0+3:B.x1-3,0,rnd(B.z0+10,B.z1-10)):V(rnd(B.x0+10,B.x1-10),0,s>0?B.z0+3:B.z1-3);const m=V((B.x0+B.x1)/2+rnd(-14,14),0,(B.z0+B.z1)/2+rnd(-10,10));e.d=m.sub(e.p).setY(0).normalize();e.f=0;e.ph=rnd(6);const c=this.w.map.air==='dust'||evOf(this.w.map).sand?[.72,.55,.36]:[.50,.52,.55];e.c=c;
    const G=new THREE.CylinderGeometry(1,1,1,26,18,true).translate(0,.5,0),mk=(k,a)=>{const m=this.add(new THREE.Mesh(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0},uK:{value:0},uR:{value:k},uA:{value:a},uC:{value:V(...c)}},vertexShader:'uniform float uT,uR,uK;varying vec2 vU;varying float vY;void main(){float y=position.y,r=(.75+pow(y,1.7)*8.5+.35*sin(y*9.+uT*3.))*uR;vec2 s=vec2(sin(y*4.2-uT*1.7),cos(y*3.4-uT*1.3))*y*2.6;vec3 p=vec3(position.x*r+s.x,y*30.*uK,position.z*r+s.y);vU=uv;vY=y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:GLSLN+'uniform float uT,uA,uK;uniform vec3 uC;varying vec2 vU;varying float vY;void main(){vec2 q=vec2(vU.x*9.-uT*2.6+vY*5.,vY*7.-uT*1.1);float n=vn(vec2(mod(q.x,9.),q.y))*.6+vn(q*2.3)*.4;float a=(.30+.70*smoothstep(.25,.62,n))*uA*(1.-smoothstep(.80,1.,vY))*uK;gl_FragColor=vec4(uC*(.10+.62*n*n+.16*vY),a);}'})));m.frustumCulled=false;m.renderOrder=22;return m};e.m=[mk(.62,.92),mk(1,.80),mk(1.4,.30)];this.g.audio.weather?.(.5,'wind')}
  mv_tornado(e,k){for(const m of e.m){m.position.copy(e.p);m.material.uniforms.uT.value=this.w.time;m.material.uniforms.uK.value=k}}
  p_tornado(e){this.mv_tornado(e,.25+.5*(1-e.t/5))}
  d_tornado(e,p){return flat(p,e.p)<13}
  r_tornado(e,dt){const w=this.w,g=this.g,B=w.map.b,pl=g.pl,T=e.T;const a=Math.atan2(e.d.z,e.d.x)+Math.sin(T*.5+e.ph)*.5*dt;e.d.set(Math.cos(a),0,Math.sin(a));if(e.p.x<B.x0+4&&e.d.x<0||e.p.x>B.x1-4&&e.d.x>0)e.d.x*=-1;if(e.p.z<B.z0+4&&e.d.z<0||e.p.z>B.z1-4&&e.d.z>0)e.d.z*=-1;e.p.addScaledVector(e.d,dt*4.4);const k=Math.min(1,.75+T*.3)*clamp(e.t/2.5);this.mv_tornado(e,k);
    for(let i=0;i<3;i++){const b=rnd(6.283),r=rnd(1,4.5);w.fx?.add(V(e.p.x+Math.cos(b)*r,rnd(.1,1.2),e.p.z+Math.sin(b)*r),V(-Math.sin(b)*rnd(6,11),rnd(2,7),Math.cos(b)*rnd(6,11)),{life:rnd(.7,1.3),s0:rnd(.5,1),s1:rnd(2,3.6),c:e.c.map(v=>v*.6),a:.42,drag:.6})}
    const pull=(p,v,m)=>{const dx=e.p.x-p.x,dz=e.p.z-p.z,l=Math.hypot(dx,dz)||1;if(l>15)return l;const f=(1-l/15)**1.3*m*k*dt;v.x+=(dx/l*.9-dz/l*.8)*f;v.z+=(dz/l*.9+dx/l*.8)*f;return l};
    if(pl.alive&&!pl.veh){const l=pull(pl.p,pl.v,w.map.inside(pl.p.x,pl.p.z)?16:44);if(l<3.4){pl.v.y=Math.min(10,pl.v.y+46*dt);pl.gr=false;w.shake=Math.max(w.shake,.35)}w.shake=Math.max(w.shake,clamp(.5-l*.035,0,.4))}
    if((e.f-=dt)<=0){e.f=.16;this.harm(e.p,2.6,14,'tornado',{h:9,push:.8});for(const x of g.ai.list)if(x.alive&&!x.veh&&flat(x.p,e.p)<6&&!x.hop)x.hv=5.2;
      for(const p of w.props){if(!p.alive||p.o.lamp||p.o.fixed||p.o.obj||!p.body)continue;const t=p.body.translation(),l=Math.hypot(t.x-e.p.x,t.z-e.p.z);if(l>7.5)continue;if(!p.dyn&&p.body.mass()<900)w.makeDyn(p);if(!p.dyn)continue;const m=p.body.mass(),q=m*Math.min(1,420/m)*(1-l/8)*2.3,dx=(e.p.x-t.x)/(l||1),dz=(e.p.z-t.z)/(l||1);p.body.applyImpulse({x:(dx*.7-dz)*q,y:q*(t.y<7?1.35:.1),z:(dz*.7+dx)*q},true)}
      for(const v of g.veh.list){if(v.dead||v.gone)continue;const l=flat(v.p,e.p);if(l<6&&v.body){v.idle=0;const m=v.body.mass(),q=m*(1-l/6)*1.5;try{v.body.applyImpulse({x:-(v.p.z-e.p.z)/(l||1)*-q,y:q*.7,z:(v.p.x-e.p.x)/(l||1)*-q},true)}catch(x){}if(l<3)g.veh.hurt(v,34,{by:null,boom:1})}}
      // lekkie ściany, dachy i szyby po drodze
      let n=0;if(e.T-(e.pt||0)>.34)for(const p of w.panels){if(n>1)break;if(p.alive<=.3||p.column||Math.hypot(p.cx-e.p.x,p.cz-e.p.z)>4.6||Math.random()<.6)continue;e.pt=e.T;const hard=p.m==='concrete'?.2:p.m==='brick'?.38:1;if(Math.random()>hard)continue;n++;const out=p.hit(rnd(.2,p.W-.2),rnd(.2,p.H-.2),rnd(.6,1.1)*hard+.2,5200*hard,V(-(p.cz-e.p.z),.6,p.cx-e.p.x).normalize(),1,1.1);if(out.length)w.spawnCells(p,out,1)}
      for(const q of w.panes)if(q.on&&Math.hypot(q.x-e.p.x,q.z-e.p.z)<9&&Math.random()<.4)w.breakGlass(q,null,null,true)}}

  // ================================ pogoda: burza piaskowa, zamieć, burza z piorunami
  w_sand(){this.wt='sand'}
  w_snow(){this.wt='snow'}
  w_rain(e){this.wt='rain';e.f=rnd(3,5)}
  b_sand(){this.g.audio.weather?.(1,'wind')}b_snow(){this.g.audio.weather?.(.9,'wind')}b_rain(){this.g.audio.weather?.(.9,'rain')}
  e_sand(){this.g.audio.weather?.(0)}e_snow(){this.g.audio.weather?.(0)}e_rain(e){this.g.audio.weather?.(0);if(e.tr&&this.g.pw?.off<60)this.g.pw.back()}e_tornado(){this.g.audio.weather?.(0)}
  weather(x,force){this.weath(x,force);const z=this.zap>0?this.zap*this.zap*(this.w.map.night?3.4:1.4):0;if(z){const u=U.uSunC.value;u.x+=z*.8;u.y+=z*.95;u.z+=z*1.25}}
  weath(x,force){const k=this.wk,F=SKYU.kF.value,f=this.fog0,t=this.wt||'sand',c={sand:this.w.map.dust||[.86,.60,.34],snow:[.84,.88,.95],rain:[.34,.39,.46]}[t].map(v=>v*(1-.915*(this.w.map.nk??(this.w.map.night?1:0)))),d={sand:40,snow:34,rain:11}[t];if(force)this.dim=1;if(force||!k){F.copy(f);U.uSunC.value.copy(this.sun0).multiplyScalar(this.dim??1);if(this.pr){this.w.scene.remove(this.pr);this.pr=null}return}F.set(lerp(f.x,c[0],k),lerp(f.y,c[1],k),lerp(f.z,c[2],k),lerp(f.w,Math.max(d,f.w),k*k));U.uSunC.value.copy(this.sun0).multiplyScalar((1-(t==='rain'?.72:.55)*k)*(this.dim??1));
    // krople, płatki albo ziarna: linie zawinięte wokół kamery, jedno wywołanie rysowania
    if(!this.pr||this.pr.t!==t){if(this.pr)this.w.scene.remove(this.pr);const n=Math.round((t==='rain'?1500:1100)*clamp(this.w.q.parts/800,.35,1.2)),P=new Float32Array(n*6),K=new Float32Array(n*2);for(let i=0;i<n;i++){const a=[rnd(26),rnd(15),rnd(26)];P.set([...a,...a],i*6);K[i*2]=0;K[i*2+1]=rnd(.6,1.2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('k',new THREE.BufferAttribute(K,1));const v={sand:[15,-.9,4],snow:[8,-3.4,2.4],rain:[2.4,-19,.8]}[t],l={sand:.055,snow:.018,rain:.038}[t],c={sand:[1.3,.95,.56,.5],snow:[1.9,2,2.1,.85],rain:[.75,.85,1,.34]}[t];
      const m=this.pr=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uP:{value:V()},uV:{value:V(...v)},uL:{value:l},uC:{value:new THREE.Vector4(...c)},uK:{value:0}},vertexShader:'attribute float k;uniform float uT,uL;uniform vec3 uP,uV;varying float vA;void main(){vec3 s=vec3(26.,15.,26.),o=uP-s*.5;vec3 p=position+uV*uT*(1.+.25*sin(position.x*9.));p=o+mod(p-o,s);vA=smoothstep(.6,2.2,distance(p,uP));p-=uV*uL*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec4 uC;uniform float uK;varying float vA;void main(){gl_FragColor=vec4(uC.rgb,uC.a*vA*uK);}'}));m.frustumCulled=false;m.renderOrder=24;m.t=t;this.w.scene.add(m)}}
  air(dt){if(!this.pr)return;const c=this.w.rend.cam.position,inn=this.w.map.inside(c.x,c.z)&&c.y<6.4;this.ik=damp(this.ik??1,inn?0:1,6,dt);const u=this.pr.material.uniforms;u.uP.value.copy(c);u.uK.value=this.wk*this.ik;this.pr.visible=u.uK.value>.02;
    if(this.wt==='sand'&&!inn&&Math.random()<dt*22*this.wk)this.w.fx?.add(V(c.x-rnd(4,9),rnd(.2,3),c.z+rnd(-8,8)),V(rnd(11,17),rnd(-.2,.6),rnd(2,4)),{life:rnd(.6,1.1),s0:rnd(.8,1.6),s1:rnd(2,3.4),c:[.86,.62,.36],a:.16,drag:.1})}
  // na nocnej mapie jeden piorun trafia w transformator i dzielnica zostaje bez prądu
  trafo(e){const w=this.w,g=this.g,p=g.pw?.sub;if(!p||e.tr||e.T<(e.tt??=rnd(5,11)))return;e.tr=1;let a=V(p.x+rnd(-6,6),36,p.z+rnd(-6,6));const b0=V(p.x,3,p.z);for(let i=1;i<=9;i++){const b=V(lerp(a.x,b0.x,i/9)+(i<9?rnd(-1.6,1.6):0),36-i*3.67,lerp(a.z,b0.z,i/9)+(i<9?rnd(-1.6,1.6):0));w.fx?.line(a,b,.22,[8,10,15],.4);w.fx?.line(a,b,.7,[1.6,2.4,5.4],.3,{a:.5});a=b}w.fx?.sparks(b0,UP,60,11);w.fx?.light(b0,120,.5,26,0x9fd0ff);this.zap=1.6;w.audio?.explosion(b0,'x');g.pw.cut(Math.max(14,e.t+4),'Piorun trafił w rozdzielnię',g.in.touch?'Nie ma prądu, włącz latarkę':'Nie ma prądu, L włącza latarkę')}
  r_rain(e,dt){const w=this.w,g=this.g;this.trafo(e);if((e.f-=dt)<=0){e.f=rnd(3.4,6.5);const p=this.open(this.crowd(),24);g.rend.flash=Math.max(g.rend.flash,w.map.night?.05:.16);this.zap=1;w.audio?.explosion(g.pl.p.clone().add(V(rnd(-60,60),20,rnd(-60,60))),'x');if(p)(e.L=e.L||[]).push({p,t:1.7,r:this.ring(p,3.2,[1.5,3,9])})}
    for(const s of[...(e.L||[])]){s.t-=dt;s.r.material.opacity=.4+.4*Math.sin(w.time*22);if(s.t<=0){e.L.splice(e.L.indexOf(s),1);w.scene.remove(s.r);let a=V(s.p.x+rnd(-5,5),34,s.p.z+rnd(-5,5));for(let i=1;i<=8;i++){const b=V(lerp(a.x,s.p.x,i/8)+(i<8?rnd(-1.4,1.4):0),34-i*4.25+s.p.y,lerp(a.z,s.p.z,i/8)+(i<8?rnd(-1.4,1.4):0));w.fx?.line(a,b,.16,[7,9,14],.30);w.fx?.line(a,b,.5,[1.4,2.2,5],.22,{a:.5});a=b}g.rend.flash=Math.max(g.rend.flash,w.map.night?.12:.4);this.zap=1.3;this.blast(s.p.clone().add(V(0,.2,0)),'spark','bolt')}}}
  d_rain(e,p){return(e.L||[]).some(s=>flat(s.p,p)<4.4)}

  // ================================ awaria zasilania: światła gasną, mapa w rogu nie działa
  b_dark(e){if(this.g.pw){this.g.pw.cut(e.D.run+6,0,0,1);e.t=e.D.run+6;return}const w=this.w,D=w.dress,m=new THREE.Matrix4();e.l=[];for(const l of w.lamps)if(l.on){l.bo=1;l.on=false;const q=new THREE.Matrix4();if(D&&l.i!==undefined){D.tubes.getMatrixAt(l.i,q);D.tubes.setMatrixAt(l.i,m.makeScale(0,0,0))}e.l.push([l,q])}if(D)D.tubes.instanceMatrix.needsUpdate=true;for(const[l]of e.l)w.gi.dirty(l.x,l.y,l.z,7);w.audio?.zap(this.g.pl.eye);document.body.classList.add('nomap')}
  e_dark(e){if(this.g.pw){this.g.pw.back();return}const w=this.w,D=w.dress;for(const[l,q]of e.l||[])if(l.bo&&(!l.prop||l.prop.alive)){l.bo=0;l.on=true;if(D&&l.i!==undefined)D.tubes.setMatrixAt(l.i,q)}if(D&&e.l)D.tubes.instanceMatrix.needsUpdate=true;for(const[l]of e.l||[])w.gi.dirty(l.x,l.y,l.z,7);document.body.classList.remove('nomap')}

  // ================================ ostrzał artyleryjski wybranego kręgu
  w_shell(e){e.p=this.open(this.crowd(),16);if(!e.p)return false;e.r=11;e.m=[this.ring(e.p,e.r),this.ring(e.p,e.r*.66)];e.f=.2}
  p_shell(e){for(const m of e.m)m.material.opacity=.35+.35*Math.sin(this.w.time*8);if(e.t<1.6&&!e.wh){e.wh=1;this.w.audio?.whistle(e.p)}}
  d_shell(e,p){return flat(p,e.p)<e.r+2.5}
  r_shell(e,dt){for(const m of e.m)m.material.opacity=.6;if(e.t>1&&(e.f-=dt)<=0){e.f=rnd(.38,.7);const a=rnd(6.283),r=Math.sqrt(Math.random())*(e.r-1),x=e.p.x+Math.cos(a)*r,z=e.p.z+Math.sin(a)*r,w=this.w,h=w.ray(V(x,34,z),V(0,-1,0),40),y=h?h.point.y:0;w.fx?.line(V(x+3,y+26,z+2),V(x,y,z),.05,[6,3.4,1.2],.16);this.blast(V(x,y+.25,z),'shell','shell')}}

  // ================================ zrzut zaopatrzenia dla tego, kto pierwszy dobiegnie
  w_drop(e){airLoad();const p=this.open(V((this.w.map.b.x0+this.w.map.b.x1)/2,0,(this.w.map.b.z0+this.w.map.b.z1)/2),30);if(!p)return false;const st=this.g.arena?.st;if(!st)return false;e.p=p;const m=st.air('drop',['crate','chute']);if(m)m.visible=false;const a=rnd(6.283);st.plane('cargo',p,V(Math.cos(a),0,Math.sin(a)),1.6);e.s={p,y:p.y+23,m,t:46,land:0,r:rnd(6),sw:0,w:1.6,v:3,n:1};st.sup.push(e.s)}
  r_drop(e){if(e.s.t<=0)e.t=0}
  taken(who,me){const g=this.g,a=g.arena;if(me&&a){const l=a.sk.filter(s=>!a.held.includes(s.k)&&s.n<13),s=l.length?pick(l):null;if(s){a.held.push(s.k);a.held.sort((x,y)=>a.sk.find(s=>s.k===x).n-a.sk.find(s=>s.k===y).n);a.drawStreaks();g.ui.toast(`Zrzut: ${s.t} gotowe do użycia (T)`)}}else g.ui.toast(who.team===g.pl.team?`${who.name} zabrał zrzut`:'Wróg zabrał zrzut')}

  // ================================ pożar budynku
  w_fire(e){const w=this.w,n=w.nav,H=w.houses?.length?w.houses:(w.map.box||[]).map(b=>[...b,2]);if(!H.length)return false;const c=this.g.pl.p,far=h=>Math.max(h[0]-c.x,c.x-h[2],h[1]-c.z,c.z-h[3],0),L=H.filter(h=>h[4]<3&&(h[2]-h[0])*(h[3]-h[1])>40).sort((a,b)=>far(a)-far(b)),h=pick(L.length?L.slice(0,3):H),big=(h[2]-h[0])*(h[3]-h[1])>700;e.h=h;e.s=[];
    // duży budynek pali się tylko w jednej części, żeby dało się go obejść
    const[x0,z0,x1,z1]=e.r=big?(()=>{const x=clamp(c.x,h[0]+9,h[2]-9),z=clamp(c.z,h[1]+8,h[3]-8);return[x-9,z-8,x+9,z+8]})():h;for(let i=0;i<90&&e.s.length<18;i++){const l=h[4]>1&&Math.random()<.4?1:0,q=n.id(rnd(x0+.6,x1-.6),rnd(z0+.6,z1-.6),l);if(q>=0&&n.ok(q)){const p=n.pos(q).clone();if(e.s.every(o=>o.p.distanceTo(p)>1.7))e.s.push({p,t:rnd(0,7)})}}if(e.s.length<4)return false;e.f=0;e.p=V((x0+x1)/2,0,(z0+z1)/2);e.top=h[4]>1?6.9:3.7;
    // płomienie na dachu i w oknach widać z daleka, a budynek naprawdę świeci
    e.o=[];for(let i=0;i<10;i++)e.o.push({p:V(rnd(x0+.8,x1-.8),e.top,rnd(z0+.8,z1-.8)),t:rnd(2,9)});if(!big)for(let i=0;i<8;i++){const s=i%4,u=Math.random();e.o.push({w:1,p:s<2?V(rnd(x0+1,x1-1),1.5+(h[4]>1&&u<.5?F1_:0),s?z1+.25:z0-.25):V(s<3?x0-.25:x1+.25,1.5+(h[4]>1&&u<.5?F1_:0),rnd(z0+1,z1-1)),t:rnd(1,8)})}
    e.l=[V(lerp(x0,x1,.3),1.9,lerp(z0,z1,.35)),V(lerp(x0,x1,.72),1.9,lerp(z0,z1,.68)),V(e.p.x,e.top+1.2,e.p.z)].map(p=>({x:p.x,y:p.y,z:p.z,on:false,p:9,c:[2.6,1.02,.26]}));w.gi.ext.push(...e.l)}
  b_fire(e){for(const l of e.l){l.on=true;this.w.gi.dirty(l.x,Math.min(l.y,6),l.z,9)}}
  e_fire(e){const G=this.w.gi;G.ext=G.ext.filter(l=>!e.l.includes(l));for(const l of e.l)G.dirty(l.x,Math.min(l.y,6),l.z,9)}
  d_fire(e,p){return e.st==='run'&&e.s.some(s=>s.t<e.T&&flat(s.p,p)<1.7&&Math.abs(s.p.y-p.y)<2)}
  p_fire(e,dt){const r=e.r;if(Math.random()<dt*9)this.w.fx?.add(V(rnd(r[0],r[2]),e.top+.2,rnd(r[1],r[3])),V(rnd(.2,.8),rnd(1.2,2),rnd(-.3,.3)),{life:rnd(2,3.4),s0:.5,s1:rnd(1.8,3),c:[.12,.115,.11],a:.42,drag:.3})}
  r_fire(e,dt){const w=this.w,fade=clamp(e.t/3),on=e.s.filter(s=>s.t<e.T);for(const s of on){const k=clamp((e.T-s.t)*.6)*fade;if(Math.random()<dt*22*k)w.fx?.add(V(s.p.x+rnd(-.7,.7),s.p.y+rnd(.05,.5),s.p.z+rnd(-.7,.7)),V(rnd(-.25,.25),rnd(1.8,3.4),rnd(-.25,.25)),{ty:1,life:rnd(.45,.9),s0:rnd(.5,.95),s1:.12,c:[6.4,2.2,.46],a:.9,cool:1,drag:.4});if(Math.random()<dt*4*k)w.fx?.add(V(s.p.x+rnd(-.5,.5),s.p.y+1.4,s.p.z+rnd(-.5,.5)),V(rnd(-.4,.4),rnd(1,2),rnd(-.4,.4)),{life:rnd(1.6,2.8),s0:.5,s1:rnd(1.6,2.8),c:[.07,.065,.06],a:.42,drag:.5})}
    for(const s of e.o){if(s.t>e.T)continue;const k=clamp((e.T-s.t)*.5)*fade;if(Math.random()<dt*15*k)w.fx?.add(V(s.p.x+rnd(-.9,.9)*(s.w?.5:1),s.p.y+rnd(0,.4),s.p.z+rnd(-.9,.9)*(s.w?.5:1)),V(rnd(0,.7),rnd(2.4,4.6)*(s.w?.7:1),rnd(-.3,.3)),{ty:1,life:rnd(.6,1.15),s0:rnd(.8,1.5)*(s.w?.6:1),s1:.2,c:[7,2.4,.5],a:.9,cool:1,drag:.35});if(Math.random()<dt*2*k)w.fx?.add(V(s.p.x,s.p.y+1,s.p.z),V(rnd(-1.4,1.8),rnd(3,6),rnd(-1.2,1.2)),{ty:2,life:rnd(.8,1.8),s0:rnd(.03,.06),c:[9,3.4,.7],drag:.6,sp:0})}
    if(on.length&&Math.random()<dt*9*fade){const h=e.r;w.fx?.add(V(rnd(h[0],h[2]),e.top+rnd(.8,1.8),rnd(h[1],h[3])),V(rnd(.6,1.6),rnd(2.4,3.8),rnd(-.4,.4)),{life:rnd(4,6.5),s0:rnd(1,1.7),s1:rnd(4,6.6),c:[.05,.047,.045],a:.6,drag:.2})}
    if((e.cr=(e.cr||0)-dt)<=0&&on.length){e.cr=rnd(.25,.7);w.audio?.debris(pick(on).p,'wood',rnd(.12,.4))}
    if((e.f-=dt)<=0){e.f=.3;for(const s of on)this.harm(s.p,1.35,9,'fire',{h:1.8});if(on.length&&Math.random()<.8){const s=pick(on);w.fx?.light(V(s.p.x,s.p.y+1.2,s.p.z),rnd(40,70)*fade,.4,13);for(const p of w.panels)if(p.alive>.1&&(p.m==='wood'||p.m==='drywall')&&Math.hypot(p.cx-s.p.x,p.cz-s.p.z)<2.4){const o=p.hit(rnd(.2,p.W-.2),rnd(.2,p.H-.2),.4,900,V(rnd(-1,1),0,rnd(-1,1)).normalize(),1,.3);if(o.length)w.spawnCells(p,o,.3);break}for(const p of w.props)if(p.alive&&p.mat==='wood'&&Math.hypot(p.x-s.p.x,p.z-s.p.z)<1.6)w.hurtProp(p,60,null,null)}}}

  // ================================ powódź: woda podnosi się na parterze
  w_flood(e){const B=this.w.map.b,c=this.w.map.water||[.10,.20,.22];const m=e.m=this.add(new THREE.Mesh(new THREE.PlaneGeometry(B.x1-B.x0+60,B.z1-B.z0+60).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uC:{value:V(...c)},uS:{value:V(...U.uSunC.value.toArray()).multiplyScalar(.06)}},vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:GLSLN+'uniform float uT;uniform vec3 uC,uS;varying vec3 vP;void main(){vec2 q=vP.xz;float n=vn(q*1.3+uT*.7)*.5+vn(q*2.9-uT*1.1)*.3+vn(q*7.+uT*1.9)*.2;vec3 v=normalize(cameraPosition-vP);float f=pow(1.-max(0.,v.y),3.);gl_FragColor=vec4(uC*(.7+.6*n)+uS*smoothstep(.62,.8,n)+f*uS*2.2,mix(.62,.92,f));}'})));m.renderOrder=18;m.frustumCulled=false;m.position.set((B.x0+B.x1)/2,-.1,(B.z0+B.z1)/2);e.y=-.1}
  r_flood(e,dt){const pl=this.g.pl,y=Math.min(1,e.T/7)*Math.min(1,e.t/6);e.y=-.1+(e.hi||.95)*smooth(y);e.m.position.y=e.y+Math.sin(this.w.time*1.4)*.02;const d=p=>e.y-p.y;if(pl.alive&&!pl.veh&&d(pl.p)>.15){const k=Math.min(1,d(pl.p)*1.3),f=Math.exp(-3.6*k*dt);pl.v.x*=f;pl.v.z*=f;if(Math.random()<dt*16&&Math.hypot(pl.v.x,pl.v.z)>1.5)this.w.fx?.add(V(pl.p.x+rnd(-.3,.3),e.y+.05,pl.p.z+rnd(-.3,.3)),V(rnd(-1,1),rnd(1,2.4),rnd(-1,1)),{life:.4,s0:.05,s1:.14,c:[.8,.9,1],a:.6})}for(const x of this.g.ai.list)x.wet=x.alive&&d(x.p)>.2?.66:1}
  e_flood(){for(const x of this.g.ai.list)x.wet=1}
  // ================================ lawina: ściana śniegu schodzi z gór na północy
  w_lawina(e){const a=this.w.av;if(!a)return false;e.a=a;e.f=a.z0-8;const G=new THREE.IcosahedronGeometry(1,1),n=G.attributes.position.count,c=new Float32Array(n*3).fill(.72),q=G.attributes.position;for(let i=0;i<n;i++){const k=1+.16*Math.sin(q.getX(i)*5+q.getY(i)*7+q.getZ(i)*3);q.setXYZ(i,q.getX(i)*k,q.getY(i)*k,q.getZ(i)*k)}G.computeVertexNormals();G.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(L.snow),1));G.setAttribute('color',new THREE.BufferAttribute(c,3));e.b=[];for(let i=0;i<34;i++){const m=this.add(new THREE.Mesh(G,M.world));m.layers.set(2);m.visible=false;const r=rnd(.7,2.6);m.scale.set(r*rnd(.9,1.3),r*rnd(.6,.95),r);e.b.push({m,x:lerp(a.x0,a.x1,(i+rnd(.1,.9))/34),o:rnd(-7,1.5),r,w:rnd(1,3)})}}
  p_lawina(e,dt){const w=this.w,a=e.a;w.shake=Math.max(w.shake,.04+.14*(1-e.t/8));if((e.sn=(e.sn||0)-dt)<=0){e.sn=2.4;this.g.audio.siren?.(V((a.x0+a.x1)/2,8,a.z1))}if(Math.random()<dt*24)w.fx?.add(V(rnd(a.x0,a.x1),rnd(5,8),a.z0-rnd(0,4)),V(rnd(-1,1),rnd(-1,1),rnd(1,4)),{life:rnd(1.4,2.6),s0:.6,s1:rnd(2,3.6),c:[1,1.03,1.08],a:.4,drag:.6})}
  b_lawina(e){this.w.audio?.explosion(V((e.a.x0+e.a.x1)/2,4,e.a.z0),'x');for(const b of e.b)b.m.visible=true}
  d_lawina(e,p){const a=e.a;return p.x>a.x0-2&&p.x<a.x1+2&&p.z<a.z1+2&&p.y<2.6&&!this.w.map.inside(p.x,p.z)}
  r_lawina(e,dt){const w=this.w,g=this.g,a=e.a,pl=g.pl,T=Math.min(1,e.T/6.6);e.f=lerp(a.z0-8,a.z1,Math.pow(T,.82));const on=T<1,k=on?1:clamp(e.t/3);w.moving=true;for(const b of e.b){const z=Math.min(e.f+b.o,a.z1-rnd(0,.01)+b.o*.5);b.m.position.set(b.x+Math.sin(e.T*b.w)*.6,z<a.z0?Math.min(7,(a.z0-z)*.9)+b.r*.4:b.r*.42-(1-k)*b.r*1.3,z);if(on){b.m.rotation.x+=dt*9/b.r;b.m.rotation.z+=dt*b.w*.4}}
    if(on){w.shake=Math.max(w.shake,.34);for(let i=0;i<3;i++)if(Math.random()<dt*50)w.fx?.add(V(rnd(a.x0,a.x1),rnd(.3,2.8),e.f+rnd(-2,2)),V(rnd(-2,2),rnd(1,4),rnd(4,9)),{life:rnd(.9,1.8),s0:.7,s1:rnd(2.4,4.4),c:[1.02,1.05,1.1],a:.55,drag:1.2});
      if((e.h=(e.h||0)-dt)<=0){e.h=.12;const hit=p=>p.x>a.x0&&p.x<a.x1&&p.z>e.f-7&&p.z<e.f+1.4&&p.y<2.4&&!w.map.inside(p.x,p.z);for(const x of[...g.ai.list])if(x.alive&&!x.veh&&hit(x.p))x.hurt(48,{dir:V(0,.3,1).normalize(),part:'torso',point:x.eye(),st:'lawina',tur:1,boom:.7});if(pl.alive&&!pl.veh&&hit(pl.p)){pl.v.z+=5;pl.kvk='lawina';pl.hurt(26,null,'boom',null);if(pl.alive)pl.kvk=null}
        for(const v of g.veh?.list||[])if(!v.dead&&!v.gone&&hit(v.p)){const m=v.d.m;v.body.wakeUp();v.body.applyImpulse({x:0,y:m*1.2,z:m*3.2},true);g.veh.hurt(v,26,{boom:1,crash:1})}
        const P=w.panels;for(let i=0;i<5;i++){const p=P[Math.random()*P.length|0];if(p?.alive>.3&&p.ax==='x'&&p.o[1]<1&&!p.floor&&Math.abs(p.o[2]-e.f)<3&&p.o[0]>a.x0&&p.o[0]<a.x1){const out=p.hit(rnd(.2,p.W-.2),rnd(.2,p.H*.7),rnd(.5,1),2400,V(0,0,1),1,.8);if(out.length)w.spawnCells(p,out,.8)}}
        for(const o of w.props)if(o.alive&&!o.o.lamp&&!o.o.fixed&&!o.o.obj&&o.y<1&&Math.abs(o.z-e.f)<2&&o.x>a.x0&&o.x<a.x1&&o.hp<900&&!w.map.inside(o.x,o.z)){w.makeDyn(o);if(o.dyn){const m=o.body.mass();o.body.applyImpulse({x:rnd(-1,1)*m,y:m*2.4,z:m*7},true)}}}}}
  // ================================ olbrzymie fale: trzy grzbiety przechodzą przez pokład
  w_fala(e){this.w_flood(e);e.hi=.42;e.w=[];const B=this.w.map.b,G=new THREE.PlaneGeometry(17,B.z1-B.z0+46,22,24).rotateX(-Math.PI/2),q=G.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i)/8.5,z=q.getZ(i);q.setY(i,Math.max(0,(x>.15?1-Math.pow((x-.15)/.85,2)*1.0:Math.pow(clamp((x+1)/1.15),1.7)))*(2.7+.5*Math.sin(z*.21)+.3*Math.sin(z*.63)));q.setX(i,q.getX(i)+Math.sin(z*.13)*1.6)}G.computeVertexNormals();for(let i=0;i<3;i++){const m=this.add(new THREE.Mesh(G,waterMat([.10,.24,.27],{k:.86})));m.renderOrder=19;m.frustumCulled=false;m.position.set(B.x0-60,-.4,(B.z0+B.z1)/2);e.w.push({m,x:B.x0-26-i*2,t:1+i*8,hit:new Set()})}}
  p_fala(e){this.w.shake=Math.max(this.w.shake,.05)}
  d_fala(e,p){return p.y<2.2&&!this.w.map.inside(p.x,p.z)}
  r_fala(e,dt){this.r_flood(e,dt);const w=this.w,g=this.g,B=w.map.b,pl=g.pl;for(const q of e.w){if(e.T<q.t||q.x>B.x1+30)continue;if(!q.s){q.s=1;w.audio?.explosion(V(B.x0-10,2,pl.p.z),'x')}q.x+=dt*19;w.moving=true;q.m.position.x=q.x;w.shake=Math.max(w.shake,clamp(.34-Math.abs(q.x-pl.p.x)*.014,0,.34));if(Math.random()<dt*60)w.fx?.add(V(q.x+rnd(1,4),rnd(1.6,3),rnd(B.z0,B.z1)),V(rnd(4,9),rnd(1,4),rnd(-1,1)),{life:rnd(.6,1.3),s0:.4,s1:rnd(1.2,2.2),c:[.92,1,1.02],a:.4,drag:.8,g:5});
      const hit=p=>p.y<2.2&&Math.abs(p.x-q.x-2)<3&&!w.map.inside(p.x,p.z);if(pl.alive&&!pl.veh&&!q.hit.has('p')&&hit(pl.p)){q.hit.add('p');pl.v.x+=11;pl.v.y=Math.max(pl.v.y,3.4);pl.gr=false;pl.kvk='fala';pl.hurt(24,null,'boom',null);if(pl.alive)pl.kvk=null}
      for(const x of[...g.ai.list])if(x.alive&&!x.veh&&!q.hit.has(x.id)&&hit(x.p)){q.hit.add(x.id);x.hurt(30,{dir:V(1,.2,0),part:'torso',point:x.eye(),st:'fala',tur:1,boom:.5});if(x.alive){const c=w.nav.cell(V(x.p.x+2.4,x.p.y,x.p.z));if(c>=0){const t=w.nav.pos(c);if(w.nav.line(w.nav.cell(x.p),c))x.p.copy(t)}}}
      for(const v of g.veh?.list||[])if(!v.dead&&!v.gone&&!q.hit.has('v'+v.id)&&hit(v.p)){q.hit.add('v'+v.id);const m=v.d.m;v.body.wakeUp();v.body.applyImpulse({x:m*5,y:m*2,z:0},true)}
      for(const o of w.props)if(o.alive&&!o.o.lamp&&!o.o.fixed&&!o.o.obj&&o.y<1&&o.hp<400&&!q.hit.has(o)&&Math.abs(o.x-q.x)<1.6&&!w.map.inside(o.x,o.z)){q.hit.add(o);w.makeDyn(o);if(o.dyn){const m=o.body.mass();o.body.applyImpulse({x:m*6,y:m*2,z:0},true)}}}}
  e_fala(e){this.e_flood(e)}
  // ================================ zbiornik z paliwem w rafinerii
  w_zbior(e){const L=(this.g.fe?.list||[]).filter(o=>o.k==='tank'&&!o.dead);if(!L.length)return false;const c=this.crowd();L.sort((a,b)=>flat(V(...a.p),c)-flat(V(...b.p),c));e.o=L[Math.random()*Math.min(2,L.length)|0];e.p=V(...e.o.p);e.r=this.ring(e.p,14)}
  p_zbior(e,dt){const w=this.w,k=1-e.t/9;e.r.material.opacity=.4+.5*Math.abs(Math.sin(w.time*(3+k*7)));w.shake=Math.max(w.shake,k*.10);if((e.n=(e.n||0)-dt)<=0){e.n=Math.max(.15,.9-k*.75);w.audio?.beep(e.p,1500)}if(Math.random()<dt*(10+30*k)){const a=rnd(6.283),r=e.o.r;w.fx?.add(V(e.p.x+Math.cos(a)*r,rnd(1,8),e.p.z+Math.sin(a)*r),V(Math.cos(a)*5,rnd(0,2),Math.sin(a)*5),{life:rnd(.5,1),s0:.14,s1:rnd(.8,1.6),c:[.95,.95,.97],a:.45,drag:1.4})}}
  d_zbior(e,p){return flat(p,e.p)<(e.st==='warn'?15.5:e.o.r+3.4)}
  b_zbior(e){const w=this.w,o=e.o;e.r.visible=false;this.g.fe.burst(o);for(const[a,b,t]of[[0,2.4,'c4'],[2.6,1.2,'cistern'],[-2.4,1.4,'cistern']])this.blast(V(e.p.x+a,b,e.p.z+a*.7),t,'zbior');for(let i=0;i<40;i++){const a=rnd(6.283),v=rnd(4,15);w.fx?.add(V(e.p.x,rnd(1,6),e.p.z),V(Math.cos(a)*v,rnd(4,16),Math.sin(a)*v),{ty:1,life:rnd(.7,1.6),s0:rnd(1.2,2.8),s1:.4,c:[6,2.4,.6],drag:1.4,cool:1})}for(let i=0;i<16;i++)w.fx?.add(V(e.p.x+rnd(-3,3),rnd(3,9),e.p.z+rnd(-3,3)),V(rnd(-1,1),rnd(3,7),rnd(-1,1)),{life:rnd(4,7),s0:2,s1:rnd(6,10),c:[.07,.065,.06],a:.6,drag:.35})}
  r_zbior(e,dt){const w=this.w,r=e.o.r;for(let i=0;i<2;i++)if(Math.random()<dt*36){const a=rnd(6.283),q=Math.sqrt(Math.random())*(r+2);w.fx?.add(V(e.p.x+Math.cos(a)*q,rnd(.1,2.6),e.p.z+Math.sin(a)*q),V(rnd(-.4,.4),rnd(2,4.4),rnd(-.4,.4)),{ty:1,life:rnd(.4,.9),s0:rnd(.6,1.3),s1:.15,c:[5.6,2,.45],a:.9,cool:1,drag:.4})}if(Math.random()<dt*7)w.fx?.add(V(e.p.x+rnd(-2,2),3,e.p.z+rnd(-2,2)),V(rnd(-.4,.4),rnd(2,4),rnd(-.4,.4)),{life:rnd(2.4,4.4),s0:1,s1:rnd(3,5.4),c:[.07,.065,.06],a:.5,drag:.4});if((e.h=(e.h||0)-dt)<=0){e.h=.4;this.harm(e.p,r+2.6,9,'fire')}}
  // ================================ wyciek gazu w budynku
  w_gaz(e){const H=(this.w.struct?.houses||[]).filter(h=>!h.raze&&h.x1-h.x0<26);if(!H.length)return false;const h=e.h=pick(H);e.p=V((h.x0+h.x1)/2,1.4,(h.z0+h.z1)/2);e.R=Math.hypot(h.x1-h.x0,h.z1-h.z0)/2+1.5;e.r=this.ring(V(e.p.x,0,e.p.z),e.R,[2.6,6,1.2])}
  p_gaz(e,dt){const h=e.h;e.r.material.opacity=.5+.4*Math.sin(this.w.time*8);if((e.n=(e.n||0)-dt)<=0){e.n=1;this.w.audio?.beep(e.p,1100)}if(Math.random()<dt*34)this.w.fx?.add(V(rnd(h.x0,h.x1),rnd(.2,2.6),rnd(h.z0,h.z1)),V(rnd(-.6,.6),rnd(.1,.7),rnd(-.6,.6)),{life:rnd(1.4,2.8),s0:.5,s1:rnd(1.6,3),c:[.62,.78,.42],a:.26,drag:.7})}
  d_gaz(e,p){return e.st==='warn'&&flat(p,e.p)<e.R+1}
  b_gaz(e){const h=e.h,w=this.w;e.r.visible=false;this.blast(e.p,'cistern','gaz');this.blast(V(lerp(h.x0,h.x1,.25),1.6,lerp(h.z0,h.z1,.7)),'bunker','gaz');if(Math.random()<.45)w.later(.5,()=>{if(!h.raze)w.struct.raze(h,[e.p.x,e.p.z])});this.wfire=1}
  r_gaz(e,dt){const h=e.h;if(Math.random()<dt*22*clamp(e.t/4))this.w.fx?.add(V(rnd(h.x0,h.x1),rnd(.2,3),rnd(h.z0,h.z1)),V(rnd(-.3,.3),rnd(1.4,3),rnd(-.3,.3)),{ty:1,life:rnd(.4,.8),s0:rnd(.4,.9),s1:.1,c:[5.4,1.9,.42],a:.9,cool:1,drag:.4})}
  // ================================ alarm: bramy opadają, a po nim zaczyna się ostrzał
  p_alarm(e,dt){this.r_alarm(e,dt)}
  b_alarm(){this.g.fe?.shut(true)}
  r_alarm(e,dt){const w=this.w;if((e.n=(e.n||0)-dt)<=0){e.n=3.2;const m=w.map.mid;this.g.audio.siren?.(V(m[0],8,m[2]))}for(const i of w.alarmG||[])w.glowSet(i,Math.sin(w.time*7+i)>0?1:.06)}
  e_alarm(){this.g.fe?.shut(false);for(const i of this.w.alarmG||[])this.w.glowSet(i,.06);if(this.on){this.nx='shell';this.w.later?.(0,()=>{this.t=3})}}
  // ================================ metro bez hamulców
  b_metro(e){const t=this.g.fe?.train();if(t){t.rush=e.D.run;if(t.st==='wait')t.t=.2}}
}
const RG=new THREE.RingGeometry(.965,1,64).rotateX(-Math.PI/2);
