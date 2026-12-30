// Tryb Chaos: co kilkanaście sekund gospodarz losuje efekt, który zmienia zasady. Losuje tylko gospodarz, a reszta dostaje numer, ziarno i czas.
import * as THREE from 'three';
import {CX,DEF,REG,MSG,CATS,RAR,clash} from './cx.js';
import './cha.js';import './chb.js';import './chc.js';import './chd.js';import './che.js';import './chf.js';import './chg.js';import './chh.js';import './chi.js';
import {ID} from './skel.js';
import {KIND} from './ai.js';
import {A} from './assets.js';
import {M,U,SKYU} from './render.js';
import {GRP,L as LAY} from './config.js';
import {Batch} from './world.js';
import {wear} from './career.js';
import {ic} from './icons.js';
import {Post} from './chfx.js';
import {Vote} from './chvote.js';
import {ChaosHud} from './chui.js';
import {fitsMode,KILLS} from './chadd.js';
import {clamp,damp,lerp,smooth,rnd,pick,rng} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),r2=v=>+v.toFixed(2),I4=new THREE.Matrix4(),UP=V(0,1,0);
const num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):a;
// ustawienia gospodarza; zapisują się razem z resztą ustawień gry
export const CFG0={iv:15,dur:1,max:3,lv:4,rep:12,cat:{},off:[],w:{},solo:[],ban:{},vote:0,man:0,tie:0};
export const cfgOf=s=>{const c=s.cx&&typeof s.cx==='object'?s.cx:{};return s.cx={...CFG0,...c,cat:{...c.cat},w:{...c.w},ban:{...c.ban},off:[...(c.off||[])],solo:[...(c.solo||[])]}};
const FM={},AURA={},auraMat=(c,o,thru)=>AURA[c+'|'+o+thru]||=new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:!thru,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
export const glow=(c,o=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
const GREEN=()=>GREEN.m||=M.outfit([[.045,.105,.030],[.030,.065,.022],[.060,.030,.022]],1);

// funkcja, a nie stała: modes.js woła ją, zanim ten plik skończy się wczytywać
export function chaosClass(Mode){return class Chaos extends Mode{
  constructor(a,add=0){super(a,add);const g=this.g;this.add=add;this.m=a.mode||(a.zom?'zom':'br');this.nt=add?g.net?.on?g.net:null:a.nt;this.ks=!add||KILLS.has(this.m);this.cfg=cfgOf(g.set);this.X=[];this.hist=[];this.log=[];this.seq=0;this.t=this.iv=Math.min(12,this.cfg.iv);this.lvk=1;this.str=0;this.locked={};this.T=null;this.lift={};this.stt=new Map();this.pool=[];this.fast=0;this.G0=this.w.grav;this.go=1;
    a.you.pid??=this.nt?.pid??0;a.bots.forEach((b,i)=>b.pid??=i+1);for(const q of[a.you,...a.bots])this.base(q);
    this.post=new Post(g.rend);this.vote=new Vote(this);this.hud_=new ChaosHud(this);g.ev&&(g.ev.off=1,g.ev.quiet=1,g.ev.gst=!this.host);g.cxm=this;if(add)g.cax=this;if(this.host)g.live.hold('match',1);
    const me=this;g.ai.hk=(e,d,o)=>me.hurtBot(e,d,o);g.pl.cv=(d,f,k,s,h)=>me.hurtMe(d,f,k,s,h);this.calc();document.body.classList.add('chaos');if(add&&(a.md||a.zom))document.body.classList.add('cxlow')}
  get host(){return!this.nt?.guest}
  // efekty wchodzą tylko wtedy, gdy ktoś je wybierze
  get man(){return this.host?!!this.cfg.man:this.nt.cfg.cx===3}
  get vot(){return!!this.cfg.vote&&!this.cfg.man}
  // losowanie czeka: początek meczu, przygotowanie do rundy, lot samolotem
  get idle(){const a=this.a;return a.time<4||this.add&&!!(a.md?.frozen||a.br&&a.phase!=='ground')}
  get solo(){return!this.nt}
  base(q){if(q.bt===undefined)q.bt=q.team}
  end(){this.closed=1;this.g.live.hold('match',0);for(const x of[...this.X])this.stop(x,1);this.vote.end();this.hud_.end();const g=this.g;Object.assign(CX,DEF);CX.inp=null;g.ai.hk=null;g.ai.vis=99;g.pl.cv=null;this.calc(1);this.post.end();g.rend.post=null;if(g.ev){g.ev.off=0;g.ev.quiet=0;g.ev.gst=0;g.ev.visC=99;g.ev.cw_=null}if(g.day)g.day.cu=null;g.pl.sc=1;g.pl.slowK=1;g.pl.tall=0;g.pl.big=1;g.pl.gk=1;if(!this.add)g.pl.noreg=0;g.cxm=g.cax=null;this.splats&&(this.w.scene.remove(this.splats),this.splats.dispose());document.body.classList.remove('chaos','cxlow');super.end()}
  // ---------------------------------------------------------------- kto gra
  abs(q){return this.nt?this.nt.cfg.P[q.pid]?.[1]??9:q.bt}
  prof(pid){const a=this.a;return a.you.pid===pid?a.you:a.bots.find(b=>b.pid===pid)}
  // żywy uczestnik: {me,e,p,v,prof,pid}
  *L(){const p=this.g.pl;if(p.alive)yield{me:1,e:p,p:p.p,v:p.v,prof:this.a.you,pid:this.a.you.pid};for(const e of this.g.ai.list)if(e.alive&&e.prof)yield{me:0,e,p:e.p,v:e.v,prof:e.prof,pid:e.prof.pid}}
  list(f){const o=[];for(const x of this.L())if(!x.prof.mob&&(!f||f(x)))o.push(x);return o}
  ent(pid){for(const x of this.L())if(x.pid===pid)return x;return null}
  mine(pid){return pid===this.a.you.pid}
  // za kogo odpowiada ten komputer: ja za siebie, gospodarz także za boty
  own(x){return x.me||this.host&&!x.e.net}
  // ---------------------------------------------------------------- losowanie
  can(E,force){if(this.add&&!fitsMode(E,this.m))return false;if(E.map&&!E.map(this))return false;if(this.nt&&E.solo1)return false;if(force)return true;const c=this.cfg;if(this.g.live.locked(E))return false;return E.lv<=c.lv&&c.cat[E.c]!==0&&!c.off.includes(E.id)&&!(this.locked[E.id]>performance.now())&&!this.hist.slice(-Math.max(0,c.rep)).includes(E.id)}
  fits(E){const c=this.cfg;return!this.X.some(x=>clash(x.E,E)||c.solo.includes(E.id)||c.solo.includes(x.id))}
  weight(E,vote){const b=vote&&E.ra===4?3:RAR[E.ra][1];return b*(this.cfg.w[E.id]??1)*(E.lv>=3?1+.12*this.str:1)}
  draw(n=1,vote){const L=[...REG.values()].filter(E=>this.can(E)&&this.fits(E)&&this.weight(E,vote)>0),o=[];while(o.length<n&&L.length){let s=0;for(const E of L)s+=this.weight(E,vote);let q=rnd(s),i=L.findIndex(E=>(q-=this.weight(E,vote))<0);o.push(L.splice(i<0?L.length-1:i,1)[0])}return o}
  sched(dt){if(!this.go||this.idle)return;const c=this.cfg;if(c.man||this.vote.k==='man'&&this.vote.on){this.vote.hand(dt);return}
    if(this.vote.on){this.t=this.vote.t;return}
    if(this.vote.extra(dt))return;
    if((this.t-=dt)>0){if(this.vot&&this.t<=Math.min(c.iv-1,this.g.live.cfg.vt)&&!this.vote.done)this.vote.open();return}
    this.vote.done=0;this.next()}
  next(){const c=this.cfg;if(this.X.length>=c.max){const o=this.X.filter(x=>!x.now).sort((a,b)=>a.t-b.t)[0];if(o&&this.X.length>=c.max)this.stop(o)}
    const n=c.lv>=5&&Math.random()<.35?2:1;let k=0;for(let i=0;i<n;i++)for(const E of this.draw(3)){if(this.X.length>=c.max)break;if(this.fire(E.id)){k++;break}}
    // seria mocnych efektów skraca przerwy, najwyżej o jedną trzecią
    const hard=this.X.some(x=>x.a<1&&x.E.lv>=3);if(k)this.str=hard?Math.min(5,this.str+1):Math.max(0,this.str-1);this.wait(c.iv*(1-.065*this.str))}
  wait(t){this.t=this.iv=Math.max(6,t);this.net_(['Ct',r2(this.t),this.str])}
  net_(m){if(this.nt?.host)this.nt.L.send(m)}
  // uruchomienie efektu; wymuszony wypiera te, z którymi się kłóci
  fire(id,o={}){const E=REG.get(id);if(this.closed||!this.host||!E||!this.can(E,1))return false;for(const x of[...this.X])if(x.id===id||clash(x.E,E)||this.cfg.solo.includes(id))this.stop(x);
    let d=0;try{d=E.roll?E.roll(this):0}catch(e){console.error('chaos',id,e);return false}if(d===false||d===null)return false;while(this.X.length>=Math.max(1,this.cfg.max)){const q=this.X.slice().sort((a,b)=>a.t-b.t)[0];this.stop(q)}
    const T=E.now?5:clamp(E.T*(o.fix?1:this.cfg.dur),8,120),x={n:++this.seq,id,T,t:T,seed:Math.random()*1e9|0,d,by:o.by||0};this.begin(x);this.net_(['Cs',x.n,id,T,T,x.seed,d,x.by]);return true}
  begin(x,late){x.E=REG.get(x.id);if(!x.E)return;x.now=x.E.now;x.r=rng(x.seed);x.o=[];x.b=[];x.f=[];x.s={};x.a=late?x.T-x.t:0;x.k=0;this.X.push(x);this.hist.push(x.id);if(this.hist.length>40)this.hist.shift();this.hud_.show(x,late);this.try_(x,'on');this.calc();this.reteam();this.note(x,1)}
  stop(x,quiet){const i=this.X.indexOf(x);if(i<0)return;if(this.host&&!quiet&&!this.a.done&&x.E.end_&&!x.s.en){x.s.en=1;try{x.E.end_(this,x)}catch(e){console.error('chaos end',x.id,e)}}this.X.splice(i,1);try{x.E.off?.(this,x)}catch(e){console.error('chaos off',x.id,e)}for(const f of x.f)try{f()}catch(e){console.error(e)}for(const m of x.o){m.removeFromParent();m.userData.own2?m.geometry.dispose():m.userData.own&&(m.geometry?.dispose(),!m.material?.keep&&m.material?.dispose?.())}while(x.b.length)this.unbox(x,x.b[0]);x.o=[];if(!quiet||this.g.arena){this.calc();this.reteam()}if(!quiet){this.hud_.gone(x);this.note(x,0);this.net_(['Ce',x.n])}}
  // efekt sam zgłasza, że już po wszystkim
  done(x){if(this.host&&this.X.includes(x)&&!this.closed)this.stop(x)}
  // błąd jednego efektu kończy tylko ten efekt
  try_(x,k,...q){const f=x.E[k];if(!f)return;try{return f.call(x.E,this,x,...q)}catch(e){console.error('chaos',x.id,k,e);(this.bad??={})[x.id]=k+': '+(e.stack||e).toString().slice(0,300);if(k!=='off')this.stop(x)}}
  each(k,...q){for(const x of[...this.X])if(x.E[k])this.try_(x,k,...q)}
  note(x,on){if(this.host){this.log.push([Date.now(),on?1:0,x.id,x.by||0]);if(this.log.length>60)this.log.shift()}}
  // ---------------------------------------------------------------- parametry: zawsze od zera
  calc(clear){const P={...DEF},g=this.g,safe=g.set.cxs,X=clear?[]:this.X;P.inp=null;const F={},I=[];this.snd={};let cls=[];
    let wt=null;for(const x of X){const E=x.E;if(safe&&E.saf)continue;if(E.w)wt=E.w;const p=typeof E.p==='function'?E.p(this,x):E.p;for(const k in p)P[k]=DEF[k]===1?P[k]*p[k]:p[k];const f=typeof E.fx==='function'?E.fx(this,x):E.fx;for(const k in f)F[k]=f[k];if(E.inp)I.push(x);if(E.cls)cls.push(E.cls)}
    // skok liczony razem z grawitacją: najwyżej około dziewięciu metrów w górę
    {const G=15.6*Math.max(.05,Math.abs(P.grav*P.pg)*this.G0),v=5.7*P.jump,h=v*v/2/G;if(h>9)P.jump*=Math.sqrt(9/h);if(h>4)P.nofall=1}
    P.speed=clamp(P.speed,.4,2);if(I.length){const C=this;P.inp=i=>{for(const x of I)C.try_(x,'inp',i)}}const pr=CX.prop;Object.assign(CX,P);CX.mel0=P.mel;CX.me=1;this.meIn=1;
    const w=this.w,G=this.G0*P.grav;if(w.grav!==G){w.grav=G;w.rw.gravity={x:0,y:-9.81*1.35*G,z:0}}if(pr!==P.prop)this.props();if(g.ev){if(wt){g.ev.wt=wt[0];g.ev.cw_=wt[1]}else if(g.ev.cw_!=null)g.ev.cw_=0}
    this.fx=F;this.post.set(F);const on=new Set(cls);for(const c of[...document.body.classList])if(c.startsWith('cx-')&&!/^cx-(hp|cr)\d/.test(c)&&!on.has(c))document.body.classList.remove(c);for(const c of on)document.body.classList.add(c);
    this.lvk++;this.gunT=0;if(clear){if(g.pl.alive)this.unforce();return}this.guns()}
  cxOf(){const o={};for(const k in DEF)if(CX[k]!==DEF[k])o[k]=CX[k];return o}
  props(){const w=this.w,k=CX.prop;for(const p of w.props)if(p.alive&&!p.o.lamp&&!p.o.fixed&&!p.o.obj&&p.type!=='streetlamp'&&!p.tri){p.cs=k===1?0:k;w.setProp(p);
      // bryła zderzeń rośnie i maleje razem z meblem, a podstawa zostaje na podłodze
      for(const c of p.cols||[]){const b=c.h0??=(()=>{const h=c.halfExtents?.();if(!h)return 0;const a=c.translation(),b=p.body.translation(),r=p.body.rotation(),t=V(a.x-b.x,a.y-b.y,a.z-b.z).applyQuaternion(new THREE.Quaternion(r.x,r.y,r.z,r.w).invert());return[h.x,h.y,h.z,t.x,t.y,t.z]})();if(!b)continue;c.setHalfExtents({x:b[0]*k,y:b[1]*k,z:b[2]*k});c.setTranslationWrtParent({x:b[3]*k,y:b[4]*k,z:b[5]*k})}}w.rend.shDirty=true}
  // ---------------------------------------------------------------- drużyny: T = numery bezwzględne dla wszystkich, a każdy swoją widzi jako 0
  reteam(){let T=null;for(const x of this.X)if(x.tm)T=x.tm;if(this.add&&!T&&!this.T)return;const Y=this.a.you,q=T?.[Y.pid]??this.abs(Y);for(const p of this.a.bots){this.base(p);let t=p.bt;if(T){const a=T[p.pid]??this.abs(p);t=a===q?0:a===0?q||50:a}if(p.team!==t||p.e&&p.e.team!==t){p.team=t;if(p.e)this.paint(p.e,t)}}if(!!T!==!!this.T){this.T=T;for(const e of this.g.ai.list)if(e.alive&&!e.net){e.think=0;e.see=false}}this.T=T}
  paint(e,t){e.team=t;const s=e.s;if(s.dropped)return;s.team=t?1:0;if(e.prof?.mob)return;if(s.wr)wear(s,...s.wr);else s.shape(s.want)}
  // ustawienie nowych drużyn przez efekt: tablica [pid] = numer
  teams(x,T){x.tm=T}
  profs(){return[this.a.you,...this.a.bots.filter(q=>!q.mob)]}
  view(T,q){return T[q.pid]===this.abs(q)?'Niebiescy':'Czerwoni'}
  // ---------------------------------------------------------------- wygląd postaci
  rs(pid,s=1){return rng((pid+1)*7919+s)()}
  sizeOf(pid,mob){let k=CX.size*(mob?.size||1);for(const x of this.X)if(x.E.each_)k*=x.E.each_(this,x,pid);return clamp(k,.4,3)}
  look(e){const s=e.s;if(s.dropped||s.rag)return;const b=s.bones,mb=e.prof?.mob,z=this.sizeOf(e.prof.pid,mb),hk=CX.head,lg=CX.leg,ft=CX.foot;e.sz=z;e.lift=(lg-1)*.80*z;s.root.scale.setScalar(z);b[ID.head].scale.setScalar(hk);for(const k of['handL','handR'])b[ID[k]]?.scale.setScalar(CX.hand);for(const k of['thighL','thighR'])b[ID[k]].scale.y=lg;for(const k of['footL','footR'])b[ID[k]].scale.set(ft,ft/lg,ft);s.gun.scale.setScalar(CX.gun);
    const th=CX.bul<1?.6:1;e.cH.setRadius(.135*z*(hk>1?.75*hk+.25:hk)*th);e.cT.setRadius(.235*z*th);e.cT.setHalfHeight(.20*z);e.cL.setRadius(.17*z);e.cL.setHalfHeight(.30*z);
    const hid=this.X.some(x=>x.E.hid&&(x.E.hid===1||x.E.hid(this,x,e)));if(s.hid!==hid){s.hid=hid;s.mask(s.ly??2);if(s.hat)s.hat.visible=!hid}
    if(mb&&!e.mb){e.mb=1;if(mb.k==='zom'||mb.k==='inf'){s.shape(0);s.fit='zom';s.hi.material=s.lo.material=GREEN()}if(mb.fist){e.fist=1;s.gun.visible=false}if(mb.k==='boss')e.k={...e.k,dmg:e.k.dmg*1.2,burst:[10,20],speed:2.6}}
    const fx=this.X.find(x=>x.E.fit),f=fx?.E.fit(this,fx,e.prof.pid);if(f&&!s.sp){if(e.wr0===undefined)e.wr0=s.wr?s.wr.slice():null;wear(s,f,2)}else if(e.wr0!==undefined){const o=e.wr0;delete e.wr0;if(o)wear(s,...o);else{wear(s,'las');this.paint(e,e.team)}}
    this.max(e);e.lk=this.lvk;e.gT=undefined}
  // limit zdrowia
  max(e){const h=CX.hp;if(h&&!e.prof.mob){e.m0??=e.max;e.max=h;e.hp=Math.min(e.hp,h)}else if(e.m0){const o=e.m0;e.hp=e.hp/e.max*o;e.max=o;e.m0=0}}
  // poświata: czytelna z daleka, z thru także przez ściany
  aura(e,c,o=.5,thru=0){const s=e.s;if(!c){if(e.au){e.au.removeFromParent();e.au=null}return}const m=auraMat(c,o,thru);if(e.au){e.au.material=m;return}const a=e.au=new THREE.SkinnedMesh(s.lo.geometry,m);a.bind(s.sk,I4);a.frustumCulled=false;a.layers.set(0);a.renderOrder=thru?30:21;s.root.add(a)}
  // złudzenia: ta sama postać narysowana jeszcze raz obok
  ghosts(e,l){const s=e.s;if(!l){if(e.gh){for(const[a,b]of e.gh){a.removeFromParent();b.removeFromParent()}e.gh=null}return}if(!e.gh)e.gh=l.map(()=>{const a=new THREE.SkinnedMesh(s.lo.geometry,s.lo.material);a.bindMode='detached';a.bind(s.sk,I4);a.frustumCulled=false;a.layers.set(2);const b=new THREE.Mesh(s.gun.geometry,s.gun.material);b.matrixAutoUpdate=false;b.layers.set(2);b.frustumCulled=false;this.w.scene.add(a,b);return[a,b]});
    l.forEach((o,i)=>{const[a,b]=e.gh[i],v=s.root.visible&&s.ly!==5;a.visible=b.visible=v;if(!v)return;a.geometry=s.lo.geometry;a.material=s.hi.material;a.position.set(o.x,0,o.z);b.matrix.makeTranslation(o.x,0,o.z).multiply(s.gun.matrixWorld)})}
  // ---------------------------------------------------------------- broń narzucona przez efekt
  force(l){const wp=this.g.wp;l=l.filter(k=>wp.cfg[k]);if(!l.length)return;if(this.fb&&String(this.fb)===String(l)&&wp.belt===this.fb)return;this.fb=l;for(const k of l)A.gun(k);wp.belt=l;this.g.ui.slots(l,wp.cfg);for(const k of l){wp.inv[k].mag=wp.cfg[k].mag;wp.inv[k].res=wp.cfg[k].reserve}if(!l.includes(wp.cur)){if(wp.st==='throw'||wp.st==='charge'){wp.st='idle';wp.hld=wp.thC=0}wp.equip(l[0],true)}}
  unforce(){const wp=this.g.wp;if(!this.fb)return;this.fb=null;wp.belt=wp.belt0;this.g.ui.slots(wp.belt,wp.cfg);if(!wp.belt.includes(wp.cur)){if(wp.st==='throw'||wp.st==='charge'){wp.st='idle';wp.hld=wp.thC=0}wp.equip(wp.belt[0],true)}wp.refill()}
  armBot(e,k){if(e.gk===k||e.prof.mob)return;e.kd??=[e.kind,e.k];e.gk=k;if(!A.wpn[k]||!KIND[k])return;e.kind=k;e.k={...KIND[k]};e.s.arm(k);e.s.gun.scale.setScalar(CX.gun);e.mag=e.k.mag;e.far=e.k.far;e.burst=0}
  disarm(e){if(!e.kd)return;const[k,q]=e.kd;e.kd=null;e.gk=null;e.kind=k;e.k=q;e.s.arm(k);e.mag=q.mag;e.far=q.far}
  guns(){if(this.closed)return;const G=this.X.find(x=>x.E.gun),K=this.X.filter(x=>x.E.kn);
    for(const x of this.L()){if(!this.own(x)||x.prof.mob)continue;const l=G?.E.gun(this,G,x),k=!!CX.mel0||K.some(q=>q.E.kn(this,q,x));if(x.me){CX.mel=k?1:0;l?this.force(l):this.fb&&this.unforce()}else{l?this.armBot(x.e,l[0]):x.e.kd&&this.disarm(x.e);if(!!x.e.kf!==k){x.e.kf=k;x.e.fist=k?1:0;x.e.s.knife(k?'n_kiel':null);x.e.s.gun.scale.setScalar(k?1:CX.gun)}}}}
  // ---------------------------------------------------------------- obrażenia
  hurtMe(d,from,kind,src,head){const me={me:1,e:this.g.pl,p:this.g.pl.p,prof:this.a.you,pid:this.a.you.pid};if(kind==='fall'&&CX.nofall)return 0;if(CX.peace&&src&&src!=='player')return 0;if(CX.zone&&src&&src!=='player'&&src.prof&&this.inZ(src.prof.pid)!==this.inZ(me.pid))return 0;d*=this.meIn;for(const x of[...this.X])if(x.E.in_){const q=this.try_(x,'in_',me,d,kind,src);if(q!==undefined)d=q}return d}
  hurtBot(e,d,o){const by=o.by,p=by==='player'?this.a.you:by?.prof;if(CX.peace&&by)return 0;if(CX.zone&&p&&this.inZ(p.pid)!==this.inZ(e.prof.pid))return 0;d*=e.xT||1;const t={me:0,e,p:e.p,prof:e.prof,pid:e.prof.pid};for(const x of[...this.X])if(x.E.in_){const q=this.try_(x,'in_',t,d,o.boom?'boom':o.dot?'dot':'gun',by);if(q!==undefined)d=q}return d}
  // trafienie: by i v to 'player' albo postać
  dealt(by,v,d,dot){if(dot||!by||by===v)return;this.each('hit',by,v,d)}
  netHit(x,src,d){if(this.host)this.each('hit',src,x,d)}
  impact(end,by,dir,far){if(this.X.length)this.each('imp',end,by,dir,far)}
  blasted(p,e,by){if(this.X.length)this.each('blasted',p,e,by)}
  spawn(team,p){let s=0;for(const x of this.X)if(x.E.sp)s+=x.E.sp(this,x,team,p)||0;return s}
  // podpalenie, spowolnienie, porażenie
  st(v,k,t,by){let s=this.stt.get(v);if(!s)this.stt.set(v,s={burn:0,cold:0,zap:0,c:0});s[k]=Math.max(s[k],t);if(k==='burn')s.by=by}
  status(dt){const fx=this.w.fx,pl=this.g.pl;for(const[v,s]of this.stt){const me=v==='player',e=me?pl:v;if(!e.alive){this.stt.delete(v);continue}s.burn-=dt;s.cold-=dt;s.zap-=dt;const p=e.p;
      if(s.burn>0){if(Math.random()<dt*(me?10:24))fx?.fire(me?pl.eye.clone().addScaledVector(pl.fwd,.5).add(V(rnd(-.4,.4),-.55,rnd(-.4,.4))):V(p.x+rnd(-.2,.2),p.y+rnd(.4,1.5),p.z+rnd(-.2,.2)));if((s.c-=dt)<=0){s.c=.4;if(me)pl.hurt(4.5,null,'dot',s.by);else if(!e.net)e.hurt(4.5,{dir:V(.01,0,.01),part:'torso',by:s.by,dot:1})}}
      if(s.cold>0&&Math.random()<dt*16)fx?.add(V(p.x+rnd(-.3,.3),p.y+rnd(.2,1.6),p.z+rnd(-.3,.3)),V(0,rnd(-.3,.1),0),{ty:4,life:rnd(.3,.6),s0:rnd(.015,.03),c:[1.6,3.4,5],drag:1,sp:0});if(s.burn<=0&&s.cold<=0&&s.zap<=0)this.stt.delete(v)}}
  // ---------------------------------------------------------------- co pół sekundy i co klatkę
  slow_(){const o=new Map();for(const x of this.L()){let s=1,d=1,t=1;for(const q of this.X){const E=q.E;if(E.spd)s*=E.spd(this,q,x)??1;if(E.out)d*=E.out(this,q,x)??1;if(E.tkn)t*=E.tkn(this,q,x)??1}const f=this.stt.get(x.me?'player':x.e);if(f?.cold>0)s*=.5;if(f?.zap>0)s*=.7;if(x.me){x.e.slowK=s;CX.me=d;this.meIn=t}else{x.e.xS=s;x.e.xD=d;x.e.xT=t}if(CX.hp){if(x.me)x.e.hp=Math.min(x.e.hp,CX.hp);else this.max(x.e)}}}
  looks(dt){const G=this.g.ai.list,ax=this.X.find(x=>x.E.aura),cl=this.X.find(x=>x.E.clone);for(const e of G){if(!e.prof)continue;if(!e.alive||e.s.gone){if(e.au)this.aura(e,null);if(e.gh)this.ghosts(e,null);continue}if(e.lk!==this.lvk)this.look(e);const a=ax?.E.aura(this,ax,e)||(e.prof.mk&&this.X.some(x=>x.E.mk_)?[[2.6,1.9,.2],.55,1]:null);if(a)this.aura(e,...a);else if(e.au)this.aura(e,null);if(e.au){const G=(e.s.nr&&e.s.hi.visible?e.s.hi:e.s.lo).geometry;if(e.au.geometry!==G)e.au.geometry=G;e.au.visible=e.s.ly!==5}if(cl)this.ghosts(e,cl.E.clone(this,cl,e));else if(e.gh)this.ghosts(e,null)}
    const p=this.g.pl,wp=this.g.wp,lg=CX.leg,z=this.sizeOf(this.a.you.pid),sc=Math.min(1,z)*(lg<1?.74:1);if(p.sc!==sc){p.sc=sc;p.setH(1.78);p.sync()}p.big=z;
    let tall=Math.max(0,z-1)*1.62+Math.max(0,lg-1)*.80;if(tall>0&&(this.tlT=(this.tlT||0)-dt)<=0){this.tlT=.12;const h=this.w.ray(V(p.p.x,p.p.y+p.h-.15,p.p.z),UP,tall+.3,GRP.qSolid);this.tlM=h?Math.max(0,h.t-.25):9}if(tall>0)tall=Math.min(tall,this.tlM??9)*(1-.6*p.cr);p.tall=damp(p.tall||0,tall,8,dt);if(p.tall<.004)p.tall=0;
    const k=CX.gun===1?1:CX.gun>1?1.35:.62;wp.gun.scale.setScalar(lerp(k,1,clamp(wp.ads||0)));{const q=wp.R?.m;const hk=CX.hand>1?1.42:1;for(const m of[wp.R,wp.L])if(m?.b){m.b[1].scale.setScalar(hk)}}}
  phys(dt){const p=this.g.pl;if(!p.alive){this.wasA=0;return}if(!this.wasA){this.wasA=1;this.gunT=0;this.each('spawn')}if(CX.pg<0){if(p.gr&&!p.veh&&!p.mant){p.gr=false;p.air=.2;p.v.y=2.6;p.p.y+=.03}p.v.y=Math.min(p.v.y,4.2)}if(CX.stam){p.stam=1;p.stX=0}if(CX.shk)this.w.shake=Math.max(this.w.shake,CX.shk);
    // nad dachami i poza mapą nikt nie zostaje
    if(p.p.y>this.top){p.p.y=this.top;p.v.y=Math.min(0,p.v.y)}}
  get top(){return this.add&&(this.a.br||this.m==='des')?1e9:(this.w.map.sky?.top||16)+26}
  // broń w rękach kolegów i botów widać też u gości
  update(dt){const g=this.g;if(this.a.done){if(this.X.length)for(const x of[...this.X])this.stop(x);this.hud_.frame(dt);return}
    if(this.host)this.sched(dt);else{this.t=Math.max(0,this.t-dt);if(this.vote.on)this.vote.t=Math.max(0,this.vote.t-dt)}this.vote.tick(dt);
    for(const x of[...this.X]){x.t-=dt;x.a+=dt;const E=x.E;if(E.ev_){const k=Math.floor(x.a/E.ev_);if(k!==x.k){x.k=k;if(typeof E.p==='function')this.calc();this.try_(x,'step',k)}}if(E.up)this.try_(x,'up',dt);if(x.t<=0&&(this.host||x.t<-2)&&this.X.includes(x))this.stop(x)}
    this.phys(dt);this.time(dt);this.looks(dt);this.status(dt);if((this.sT=(this.sT||0)-dt)<=0){this.sT=.2;this.slow_()}if((this.gunT-=dt)<=0){this.gunT=.25;this.guns()}
    if(g.ev)g.ev.visC=CX.vis;this.sound(dt);this.hud_.frame(dt)}
  sound(dt){this.each('snd',dt)}
  // ---------------------------------------------------------------- zabójstwa i punkty
  killed(v,k,p,o){if(v.mob){this.mobDown(v,k);return}if(this.ks&&this.host&&k&&k!==v&&!k.mob&&(k.team!==v.team))this.point(k,CX.pts);this.each('kill',v,k&&k!==v?k:null,p,o);if(k?.me&&CX.xp>1){this.g.lev?.add(this.g.wp.cur,100*(CX.xp-1));this.a.you.pts+=100*(CX.xp-1)}}
  point(k,n){const q=this.T?.[k.pid],t=q===0||q===1?q:k.bt;if(t===0||t===1){this.a.team[t]+=n;for(const x of this.X)x.E.pt?.(this,x,k,t,n)}}
  point_(t,n){this.a.team[t]+=n}
  // nagroda od efektu: punkty dla drużyny i gracza, komunikat u wszystkich
  gain(pid,n,key='gain'){const q=this.prof(pid);if(!q||!this.host)return;this.point(q,n);q.pts+=n*50;this.say(key,q.name,n,pid);this.nt?.score()}
  gainT(t,n,key='gainT'){if(!this.host||t<0)return;this.a.team[t]+=n;this.say(key,this.nt?this.nt.cfg.P[this.nt.pid][1]===t?t:t:t,n);this.nt?.score()}
  // t w komunikacie jest liczone od strony gospodarza
  viewT(t){const N=this.nt;if(!N||N.host)return t;const h=N.cfg.P[0][1];return t===0?N.tm(h):N.tm(1-h)}
  say(k,...q){this.msg(k,q);this.net_(['Cm',k,q])}
  msg(k,q){const f=MSG[k];if(!f)return;const t=f(this,...q);if(!t)return;Array.isArray(t)?this.g.ui.banner(t[0],t[1]||''):this.g.ui.toast(t)}
  // ---------------------------------------------------------------- miejsca na mapie
  pts(n=1,far=5){const N=this.w.nav,S=this.a.sp||[this.g.pl.p],o=[];for(let i=0;i<n*14&&o.length<n;i++){const q=N.cell(pick(S));if(q<0)continue;const p=this.around(N.pos(q),8)?.clone();if(!p||o.some(k=>flat(k,p)<far&&Math.abs(k.y-p.y)<2))continue;o.push(p)}return o}
  pt(far){return this.pts(1,far)[0]||this.a.spot(0)}
  open(r=8){const N=this.w.nav;let b=null,bs=-1;for(let i=0;i<10;i++){const p=this.pt();if(!p)continue;const q=N.cell(p),L=N.near(q,r*2,900),s=L.length*(this.w.map.inside(p.x,p.z)?.6:1);if(s>bs){bs=s;b=N.pos(L[0]).clone()}}return b}
  out(p,r=30){return this.g.ev?.open(p||this.g.ev.crowd(),r)}
  xyz(p){return[r2(p.x),r2(p.y),r2(p.z)]}
  // ---------------------------------------------------------------- teleport
  poof(p,c=[.7,4.2,5]){const fx=this.w.fx;for(let i=0;i<14;i++){const a=i/14*6.283;fx?.add(V(p.x+Math.cos(a)*.5,p.y+rnd(.1,1.7),p.z+Math.sin(a)*.5),V(Math.cos(a)*1.4,rnd(.2,1.6),Math.sin(a)*1.4),{ty:4,life:rnd(.25,.6),s0:rnd(.03,.08),c,drag:2,sp:0})}if(p.distanceTo(this.g.pl.p)<20)this.w.audio?.pop?.(p)}
  // up = zrzut ze spadochronem z tej wysokości
  tp(x,p,up=0,yaw){if(!p||!x)return;if(!x.me&&x.e.net){if(this.host)this.nt.L.send(['Cp',x.pid,...this.xyz(p),up,yaw??null]);return}this.poof(x.p);const T=this.w.time;if(x.me){const q=this.g.pl;if(q.veh)return;q.p.set(p.x,p.y+.06,p.z);q.v.set(0,0,0);q.mant=null;q.slide=0;q.wr=q.wc=null;q.bt=q.zip=q.hk=null;q.air=0;if(yaw!=null)q.yaw=yaw;q.safeP=q.p.clone();q.safe=Math.max(q.safe||0,T+.7);if(up){q.p.y+=up;q.chute=1;q.gr=false;q.v.y=-3;this.a.st.canopy(q)}q.sync();this.g.rend.flash=Math.max(this.g.rend.flash,.10);this.w.audio?.gear?.(1.2)}
    else{const e=x.e;e.p.set(p.x,p.y,p.z);e.path=null;e.leap=null;e.zip=null;e.fall=0;e.hop=0;e.hv=0;e.anc=null;e.think=.1;e.see=false;e.v.set(0,0,0);e.safe=T+.7;if(up){e.p.y+=up;e.chute=1;e.fall=5;this.a.st.canopy(e)}e.body.setTranslation({x:e.p.x,y:e.p.y,z:e.p.z},true)}this.poof(p)}
  // ---------------------------------------------------------------- przedmioty efektu
  mesh_(x,geo,mat,p,ly=2){const m=new THREE.Mesh(geo,mat);m.layers.set(ly);if(p)m.position.copy(p);this.w.scene.add(m);x.o.push(m);return m}
  box(x,h,p,lay='metal'){const w=this.w,R=w.R,b=w.rw.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z)),q={t:'s',lay,cx:1},c=w.addCol([[0,0,0],h],q,b,GRP.world);x.b.push(q);q.col=c;q.body=b;q.d=V();q.p=p.clone();return q}
  unbox(x,q){const i=x.b.indexOf(q);if(i<0)return;x.b.splice(i,1);this.w.rmCol(q.col);this.w.rw.removeRigidBody(q.body)}
  move(q,p,yaw){q.d.subVectors(p,q.p);q.p.copy(p);q.body.setNextKinematicTranslation({x:p.x,y:p.y,z:p.z});if(yaw!==undefined){const h=yaw/2;q.body.setNextKinematicRotation({x:0,y:Math.sin(h),z:0,w:Math.cos(h)})}}
  // platforma niesie tego, kto na niej stoi: w poziomie robi to silnik fizyki, tu tylko w górę i w dół
  carry(q,h){const p=this.g.pl;if(!p.alive||p.veh)return;const y=p.p.y-(q.p.y+h[1]);if(Math.abs(p.p.x-q.p.x)<h[0]+.25&&Math.abs(p.p.z-q.p.z)<h[2]+.25&&y>-.3&&y<.32&&p.v.y<1.5){p.p.y=Math.max(p.p.y,q.p.y+h[1]+.01);if(q.d.y<0)p.p.y+=q.d.y;p.gr=true;p.air=0;p.v.y=Math.max(p.v.y,-1);p.sync()}}
  // ruchoma ściana spycha stojących przed nią
  shove(q,h){for(const x of this.L()){if(!this.own(x)||x.e.veh)continue;const dx=x.p.x-q.p.x,dz=x.p.z-q.p.z,ox=h[0]+.34-Math.abs(dx),oz=h[2]+.34-Math.abs(dz);if(ox<=0||oz<=0||x.p.y>q.p.y+h[1]||x.p.y<q.p.y-h[1]-.6)continue;const kx=ox<oz?Math.sign(dx)*ox:0,kz=ox<oz?0:Math.sign(dz)*oz;if(x.me){if(x.e.fits(x.p.x+kx,x.p.y+.05,x.p.z+kz,1)){x.p.x+=kx;x.p.z+=kz;x.e.sync()}}else{x.p.x+=kx;x.p.z+=kz;x.e.repath=1}}}
  // bryła z teksturą świata: h = połowy wymiarów
  solid(x,h,p,lay='metal',t=[1,1,1]){const b=new Batch();b.box(-h[0],-h[1],-h[2],h[0],h[1],h[2],LAY[lay],t);const m=b.mesh(M.world);m.matrixAutoUpdate=true;m.renderOrder=0;m.position.copy(p);m.layers.set(2);m.userData.own2=1;this.w.scene.add(m);x.o.push(m);return m}
  flatM(c,lit,ds){const k=c+'|'+(lit||0)+(ds||0);if(!FM[k])FM[k]=new THREE.MeshBasicMaterial({color:new THREE.Color(...(lit?c:c)),side:ds?THREE.DoubleSide:THREE.FrontSide}),FM[k].keep=1;return FM[k]}
  color(m,c){m.material.color.setRGB(...c)}
  ico(n){return ic(n)}
  // krąg teleportu: leżący na podłodze, a z v=1 także stojąca obręcz
  pad(x,p,c,v){const o={p:p.clone(),l:[]};o.l.push(this.ring_(x,p,1.05,c,.9,.16),this.ring_(x,p,.7,c,.4,.7));if(v){const m=this.mesh_(x,new THREE.TorusGeometry(1.05,.07,8,36),glow(c,.95),V(p.x,p.y+1.15,p.z),0);m.userData.own=1;m.renderOrder=21;o.l.push(m);o.v=m}o.off=()=>{for(const m of o.l)m.visible=false;o.dead=1};return o}
  // kto wejdzie w krąg, ten się przenosi; to(q,i) podaje miejsce, a null oznacza, że krąg sam coś zrobił
  pads(x,dt,to){const T=this.w.time;x.s.cd??={};(x.s.o||[]).forEach(o=>{if(o.v)o.v.rotation.y+=dt*1.4});if((x.s.pt=(x.s.pt||0)-dt)>0)return;x.s.pt=.08;for(const q of[...this.L()]){if(!this.own(q)||q.e.veh)continue;const i=(x.s.o||[]).findIndex(o=>!o.dead&&flat(o.p,q.p)<1.05&&Math.abs(o.p.y-q.p.y)<1.3);if(i<0){if(x.s.cd[q.pid]<T)delete x.s.cd[q.pid];continue}if(x.s.cd[q.pid]>T){x.s.cd[q.pid]=T+(q.me?.35:1.2);continue}x.s.cd[q.pid]=T+(q.me?1.2:6);const p=to(q,i);if(p)this.tp(q,p)}}
  // obrażenia od czegoś, co spadło: każdy komputer liczy swoje postacie
  harm(p,r,d,k){const pl=this.g.pl;if(this.host)for(const e of[...this.g.ai.list])if(e.alive&&!e.net&&!e.veh&&Math.abs(e.p.y-p.y)<2.2&&flat(e.p,p)<r)e.hurt(d,{dir:e.p.clone().sub(p).setY(.2).normalize(),part:'torso',point:e.eye(),boom:.4,tur:1});if(pl.alive&&!pl.veh&&Math.abs(pl.p.y-p.y)<2.2&&flat(pl.p,p)<r)pl.hurt(d*.7,null,k||'boom',null)}
  prop(x,type,p,s=1){const d=A.props.props[type],m=this.mesh_(x,d.lodGeo||d.geo,M.world,p);if(d.geo&&!d.lodGeo)m.geometry=d.geo;if(typeof s==='number')m.scale.setScalar(s);else m.scale.set(...s);return m}
  ring_(x,p,r,c=[2.4,1.8,.2],o=.7,w=.14){const m=this.ring(p,r,w,c,o);this.ms.splice(this.ms.indexOf(m),1);m.userData.own=1;x.o.push(m);return m}
  tag(x,h,p,cls='gold',up=1.6){const o=this.mark(h);x.f.push(()=>{o.on=0;o.e.remove();const i=this.mk.indexOf(o);if(i>=0)this.mk.splice(i,1)});o.at=(q=p)=>q?this.put(o,q,up,cls):o.on=0;if(p)o.at();return o}
  // plama farby na ścianie
  splat(p,n,c,s){if(!this.splats){const m=this.splats=new THREE.InstancedMesh(new THREE.CircleGeometry(1,9),new THREE.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-3}),220);m.count=0;m.frustumCulled=false;m.layers.set(0);this.w.scene.add(m);this.spI=0}const m=this.splats,i=this.spI++%220;m.setMatrixAt(i,new THREE.Matrix4().compose(p.clone().addScaledVector(n,.012),new THREE.Quaternion().setFromUnitVectors(V(0,0,1),n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),rnd(6))),V(s,s*rnd(.7,1.2),1)));m.setColorAt(i,new THREE.Color(...c));m.count=Math.min(220,this.spI);m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  boom_(p,type='shell',k='shell'){if(this.host)this.g.ev.blast(p,type,k)}
  // zapowiedź i wybuch: krąg widzą wszyscy, wybucha u gospodarza
  strike(x,p,T,r,type,k,c=[9,1.6,.7]){const m=this.ring_(x,p,r,c,.7);(x.st??=[]).push({p:p.clone(),t:T,T,m,type,k,r})}
  strikes(x,dt){for(const s of[...(x.st||[])]){s.t-=dt;s.m.material.opacity=.4+.4*Math.sin(this.w.time*20);if(s.type==='meteor'||s.k==='meteor'){const f=clamp(s.t/s.T);if(s.t<1.1)for(let i=0;i<3;i++)this.w.fx?.add(V(s.p.x+s.t*14+rnd(-.3,.3),s.p.y+s.t*40+rnd(-.5,.5),s.p.z+s.t*9),V(0,rnd(0,2),0),{ty:i?0:4,life:rnd(.3,.9),s0:.5,s1:1.3,c:i?[.35,.30,.27]:[9,4.2,1.2],a:.6,drag:1})}if(s.t<=0){x.st.splice(x.st.indexOf(s),1);s.m.visible=false;this.boom_(s.p.clone().add(V(0,.25,0)),s.type,s.k);this.g.w.shake=Math.max(this.g.w.shake,clamp(1.2-flat(s.p,this.g.pl.p)/22))}}}
  near(p,r,f){let b=null,bs=r;for(const x of this.L()){const d=flat(x.p,p);if(d<bs&&Math.abs(x.p.y-p.y)<2.2&&(!f||f(x))){bs=d;b=x}}return b}
  // ---------------------------------------------------------------- strefa pojedynku: kto w środku, ten nie wyjdzie, a reszta nie wejdzie
  inZ(pid){return!!CX.zone&&CX.zone.S.has(pid)}
  zone(x,p,r,pids){x.z={p,r,S:new Set(pids)};x.zm=this.ring_(x,p,r,[.4,2.4,5],.9,.22);const W=this.mesh_(x,new THREE.CylinderGeometry(r,r,3.4,48,1,true),glow([.10,.55,1.2],.20),V(p.x,p.y+1.7,p.z),0);W.renderOrder=22;W.userData.own=1}
  zoned(x,dt){const z=x.z;if(!z)return;for(const q of this.L()){if(!this.own(q)||Math.abs(q.p.y-z.p.y)>3.4)continue;const d=flat(q.p,z.p)||.01,i=z.S.has(q.pid),k=q.p;if(i&&d>z.r-.45||!i&&d<z.r+.45){const t=i?z.r-.46:z.r+.46,nx=z.p.x+(k.x-z.p.x)/d*t,nz=z.p.z+(k.z-z.p.z)/d*t;if(q.me&&!q.e.fits(nx,k.y+.05,nz,1))continue;k.x=nx;k.z=nz;if(!q.me&&i)q.e.path=null;if(q.me)q.e.sync()}}}
  // ---------------------------------------------------------------- stwory: horda i olbrzym
  mobs(x,l){if(!this.host)return;const a=this.a,N=this.nt,o=[];for(const m of l){let q=this.pool.find(q=>!q.e?.alive&&!q.used);if(!q){if(N){if(N.cfg.P.length>=60)break;const i=N.cfg.P.length;N.cfg.P.push([m.n,9,m.kind,0]);q=N.mk(N.cfg.P[i],i);N.pf[i]=q}else q={pid:900+this.pool.length,name:m.n,team:9,kills:0,ass:0,deaths:0,pts:0,e:null};this.pool.push(q)}q.used=1;q.name=m.n;q.kind=m.kind;q.bt=9;q.team=9;q.mob={k:m.k,size:m.size||1,fist:m.fist||0,hp:m.hp,gain:m.gain||0,sp:m.sp||1};if(!a.bots.includes(q))a.bots.push(q);o.push(q);if(N)N.cfg.P[q.pid]=[m.n,9,m.kind,0]}
    x.m=o;if(N)N.L.send(['go',{...N.cfg,late:1}]);x.d={...(x.d||{}),m:o.map(q=>[q.pid,q.mob])};this.cast(x,'mobs',x.d.m);const S=l[0].at;o.forEach((q,i)=>{const p=S?this.around(S[i%S.length],3)?.clone()||S[i%S.length]:this.pt(),e=this.g.ai.spawn(q.kind,[p.x,p.y,p.z],{team:9,name:q.name,prof:q});e.max=e.hp=q.mob.hp;e.pace=1.55*q.mob.sp;e.gren=e.flash=0;e.aw=1.2;e.lost=20;e.set('engage');e.tg=this.g.ai.foes(e)[0]||this.g.pl;q.e=e;this.poof(p,[1,4,.6])});x.f.push(()=>this.mobsOff(o))}
  mobsOff(l){const N=this.nt;for(const q of l){const e=q.e;q.used=0;if(e?.alive){this.poof(e.p,[1,4,.6]);if(N)N.bye(e);else{e.alive=false;const w=this.w;w.rw.removeRigidBody(e.body);for(const c of[e.cH,e.cT,e.cL])w.cols.delete(c.handle);e.s.remove(w);const L=this.g.ai.list,i=L.indexOf(e);if(i>=0)L.splice(i,1)}}q.e=null;const i=this.a.bots.indexOf(q);if(i>=0)this.a.bots.splice(i,1)}}
  mobDown(v,k){if(k&&this.host&&v.mob.gain)this.gain(k.pid,v.mob.gain,v.mob.k==='boss'?'boss':'gain');v.e=null}
  // boty wracają do gry tylko wtedy, gdy pozwala na to efekt
  may(b){return!b.mob&&!this.held(b)}
  held(q){for(const x of this.X)if(x.E.p?.life&&q.deaths>(x.s.d?.[q.pid]??q.deaths))return true;return false}
  back(){return!this.held(this.a.you)}
  // ---------------------------------------------------------------- co robią boty
  want(e){for(const x of this.X)if(x.E.want){const w=this.try_(x,'want',e);if(w)return w}return null}
  hold(e){for(const x of this.X)if(x.E.hold){const w=x.E.hold(this,x,e);if(w)return w}return null}
  chase(e,K){return!this.X.some(x=>x.E.want&&x.E.prio)}
  frozen=false;
  map(x,dot,k,S){for(const q of this.X)q.E.map_?.(this,q,dot);if(this.X.some(q=>q.E.mk_))for(const q of this.L())if(q.prof.mk)dot(q.p,'#ffd21f',0,6)}
  // ---------------------------------------------------------------- sieć
  // zdarzenie efektu: gospodarz wykonuje je u siebie i u wszystkich; gość prosi gospodarza
  cast(x,k,d){if(!this.host){this.nt.L.send(['Cq',x.n,k,d]);return}this.net_(['Cv',x.n,k,d]);this.got_(x,k,d)}
  cast_(x,k,d){if(this.host)this.cast(x,k,d);else{this.nt.L.send(['Cq',x.n,k,d]);this.try_(x,'net',k,d)}}
  got_(x,k,d){if(k==='mobs'){x.d={...(x.d||{}),m:d};for(const[pid,m]of d||[]){const q=this.nt?this.nt.pf[pid]:this.prof(pid);if(q){q.mob=m;q.bt=9;q.team=9;if(q.e){q.e.lk=0;q.e.team=9}}}return}this.try_(x,'net',k,d)}
  net(k,e,h,host){const X=n=>this.X.find(x=>x.n===n);if(k==='Cq'){if(!this.host)return;const x=X(e[1]);if(x&&typeof e[2]==='string'&&x.E.req)this.try_(x,'req',h,e[2],e[3]);return}if(k==='CV'){if(this.host)this.vote.guest(h,e[1]|0);return}if(!host||this.host)return;
    if(k==='Cs'){const id=String(e[2]);if(!REG.has(id)||X(e[1]))return;for(const x of[...this.X])if(x.id===id)this.stop(x);this.begin({n:e[1],id,T:num(e[3],5,120),t:num(e[4],0,120),seed:e[5]|0,d:e[6],by:e[7]||0},e[4]<e[3]-1)}
    else if(k==='Ce'){const x=X(e[1]);if(x)this.stop(x)}else if(k==='Ct'){this.t=this.iv=num(e[1],0,60);this.str=e[2]|0}else if(k==='Cm')this.msg(String(e[1]),Array.isArray(e[2])?e[2]:[])
    else if(k==='Cv'){const x=X(e[1]);if(x)this.got_(x,String(e[2]),e[3])}else if(k==='Cp'){if(this.mine(e[1]))this.tp({me:1,e:this.g.pl,p:this.g.pl.p,pid:e[1],prof:this.a.you},V(num(e[2],-600,600),num(e[3],-60,300),num(e[4],-600,600)),num(e[5],0,60),e[6])}
    else if(k==='Cw')this.vote.net(e);else if(k==='Cl'){if(e[1]==='p')this.hud_.goal(e[2],e[3],e[4]);else this.hud_.live(e.slice(1))}}
  // spóźniony dostaje wszystko, co właśnie trwa
  full(){for(const x of this.X)this.net_(['Cs',x.n,x.id,x.T,r2(x.t),x.seed,x.d,x.by]);this.net_(['Ct',r2(this.t),this.str]);for(const x of this.X)x.E.full?.(this,x)}
  join(b){this.base(b);this.reteam()}
  quit(b){this.each('quit',b)}
  // ---------------------------------------------------------------- niebo i mgła: tylko na czas rysowania klatki
  sky(){const L=this.X.filter(x=>x.E.sky&&!(this.g.set.cxs&&x.E.saf));if(!L.length)return null;const K=[],Q=new Set,sv=u=>{if(!Q.has(u)){Q.add(u);K.push([u,u.value.clone?.()??u.value])}return u.value},ALL=[SKYU.kH,SKYU.kZ,SKYU.kG,SKYU.kC,SKYU.kD,SKYU.kS,U.uSunC,U.uDayC],mul=(a,b,c)=>{for(const u of ALL){const v=sv(u);v.x*=a;v.y*=b;v.z*=c}const f=sv(SKYU.kF);f.x*=a;f.y*=b;f.z*=c};
    const S={dim:f=>mul(f,f,f),tint:(c,k)=>mul(lerp(1,c[0],k),lerp(1,c[1],k),lerp(1,c[2],k)),fog:(c,d,k)=>{const f=sv(SKYU.kF);if(c){f.x=lerp(f.x,c[0],k);f.y=lerp(f.y,c[1],k);f.z=lerp(f.z,c[2],k)}f.w=lerp(f.w,Math.max(d,f.w),k*k)}};
    for(const x of L)x.E.sky(S,clamp(x.a/1.6)*clamp(x.t/1.4),x.a,x);return()=>{for(const[u,v]of K)u.value.copy?u.value.copy(v):u.value=v}}
  // pora dnia narzucona przez efekt dochodzi i wraca w dwie i pół sekundy
  time(dt){const d=this.g.day;if(!d?.ok)return;const x=this.X.find(x=>x.E.day!=null);if(x){this.du??=d.u;const k=smooth(clamp(x.a/2.5)*clamp(x.t/2)),a=this.du,b=x.E.day,q=((b-a)%1+1.5)%1-.5;d.cu=((a+q*k)%1+1)%1}else if(d.cu!=null){d.cu=null;this.du=null}}
}}
