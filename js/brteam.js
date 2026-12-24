// Drużyny w Battle Royale: składy, powalenie i ratowanie, towarzysze gracza, znaczniki na ekranie i mapie, wspólny HUD.
import * as THREE from 'three';
import {WEAPONS,GRP} from './config.js';
import {CHEST,RAR,VEST,itemT,itemR} from './brloot.js';
import {CARS} from './brcars.js';
import {ic} from './icons.js';
import {Mode} from './modes.js';
import {clamp,damp,lerp,rnd,pick,esc,smooth,angDiff} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),$=i=>document.getElementById(i),_v=V();
// rozmiar drużyny: liczba graczy w meczu i nazwa
export const SQ={1:{n:50,t:'Solo',d:'50 graczy, każdy za siebie'},2:{n:50,t:'Duo',d:'25 drużyn po 2 osoby'},3:{n:48,t:'Trio',d:'16 drużyn po 3 osoby'},4:{n:48,t:'Czwórki',d:'12 drużyn po 4 osoby'},5:{n:50,t:'Piątki',d:'10 drużyn po 5 osób'}};
export const sqOf=s=>SQ[s?.brt]?+s.brt:1;
export const TCOL=['#ffd21f','#58c4ff','#86e07c','#ff9d57','#d6a2ff'];
const BLEED=[60,45,30],REV=5.2,HP1=30,SIDES=['północ','północny wschód','wschód','południowy wschód','południe','południowy zachód','zachód','północny zachód'];
export const sideOf=(a,b)=>SIDES[Math.round(((Math.atan2(b.x-a.x,-(b.z-a.z))/Math.PI*4)+8))%8];
const ICN={go:'<path d="M12 21l-7-9a7 7 0 1 1 14 0z"/><circle cx="12" cy="9.500" r="2.600" fill="#0c2632"/>',foe:'<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',item:'<path d="M4 8l8-5 8 5v9l-8 5-8-5z"/>',car:'<path d="M3 16v-4l3-5h12l3 5v4h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0z"/>',mate:'<path d="M12 20L4 6h16z"/>',down:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'};
const svg=k=>`<svg viewBox="0 0 24 24">${ICN[k]}</svg>`;
export class Team{
  constructor(R,s){this.R=R;this.g=R.g;this.w=R.w;this.s=s;this.T=[];for(const p of[R.you,...R.bots])(this.T[p.team]??=[]).push(p);this.me=this.T[0];this.me.forEach((p,i)=>{p.ti=i;p.col=TCOL[i]});this.pings=[];this.ord=null;this.c={};this.sayT=6;this.itT=14;this.ck=0;
    const e=this.e=document.createElement('div');e.id='brt';$('left').append(e);const m=this.m=document.createElement('div');m.id='brm';$('hud').prepend(m);this.mk=[];e.hidden=!this.on;R.marks.push({draw:(x,ln,big)=>this.draw(x,ln,big)})}
  end(){this.e.remove();this.m.remove();document.body.classList.remove('brdn');this.spec?.unspec?.()}
  get on(){return this.s>1}
  p(b){return b.me?this.g.pl.p:b.e?.alive?b.e.p:b.p}
  up(t){return this.T[t]?.filter(b=>b.alive&&!b.dn)||[]}
  left(){let n=0;for(const l of this.T)if(l?.some(b=>b.alive))n++;return n}
  // prowadzący: w drużynie gracza żywy człowiek, w pozostałych pierwszy, który stoi
  lead(b){const l=this.T[b.team];if(!l)return b;let f=null;for(const x of l)if(x.alive&&!x.dn){if(x.me||x.hu)return x;f=f||x}return f||b}
  // najbliższy ranny kolega, którym nikt się jeszcze nie zajął
  fallen(b,r=70){if(!this.on||b.dn)return null;let o=null,bd=r;for(const x of this.T[b.team])if(x!==b&&x.alive&&x.dn&&!(x.rv&&x.rv!==b&&x.rv.rvd===x&&x.rv.alive&&!x.rv.dn)){const d=D2(this.p(x),this.p(b));if(d<bd){bd=d;o=x}}return o}
  // --- powalenie: zamiast śmierci, dopóki ktoś z drużyny stoi na nogach ---
  can(v){return this.on&&v.alive&&!v.gd&&!v.dn&&this.T[v.team].some(b=>b!==v&&b.alive&&!b.dn)}
  fall(v,by,w,head){if(!this.can(v))return false;const R=this.R;v.dn=1;v.dh=100;v.dnN=(v.dnN||0)+1;v.dnBy=by&&by!==v?by:null;v.dnW=w;v.rv=v.rvd=null;v.foe=null;v.gk=null;v.path=null;v.item=v.box=null;v.bt=0;if(v.car)R.cars.out(v);v.pas=null;for(const x of this.T[v.team])if(x.rvd===v)x.rvd=null;if(by&&by!==v){by.kn=(by.kn||0)+1;by.pts+=50}
    R.addFeed(by===v?null:by,v,head,'powalenie',R.whow(w));if(by?.me){this.g.ui.toast('Powalony: '+v.name);R.log('boom','Powalony '+v.name)}else if(v.team===0&&!v.me){R.log('hands',`${v.name} ranny`);this.say(v,'jestem ranny, pomocy!',1);this.g.audio.chime(0)}R.nt?.fell?.(v,by,w,head);return true}
  // pełna postać bota zostaje na ziemi
  fallE(e,o){const v=e.prof,R=this.R,k=R.nm(o.by);if(e.dn||!v)return false;if(!this.fall(v,k,R.wof(e,o,k),o.part==='head'))return false;e.dn=1;e.hp=100;e.max=100;e.vest=null;e.path=null;e.leap=null;e.busy=0;e.throwT=0;e.see=false;e.ride=null;if(e.veh)this.g.veh.drop(e.veh,e);e.s.gun.visible=false;e.s.act=null;e.safe=this.w.time+.25;this.w.audio?.voice(e.eye(),'pain');return true}
  fallMe(k,src){const R=this.R,pl=this.g.pl,by=R.nm(src),w=k==='zone'?'zone':k==='boom'?'boom':src?.fist?'fist':src?.kind||'fall';if(!this.can(R.you))return false;R.stop();R.ui.toggle(false);R.map=0;if(pl.veh)this.g.veh.exit();if(!this.fall(R.you,by&&!by.me?by:null,w))return false;pl.dn=1;pl.hp=100;pl.aiming=false;pl.slide=0;pl.mant=null;pl.safe=this.w.time+.5;R.back=R.sel;const H=this.g.wp.hands;this.g.wp.st='idle';H.set(true);H.mode='down';document.body.classList.add('brdn');this.g.audio.chime(0);this.g.ui.banner('Jesteś ranny',this.g.in.touch?'Doczołgaj się do drużyny':'Doczołgaj się do kogoś z drużyny');return true}
  // podniesiony przez kolegę
  raise(v,by){if(!v.dn||!v.alive)return;v.dn=0;v.rv=null;v.dnBy=null;v.hp=HP1;v.gk=null;if(by){by.res=(by.res||0)+1;by.pts+=75}if(v.me){const pl=this.g.pl,R=this.R,H=this.g.wp.hands;pl.dn=0;pl.hp=HP1;pl.mob=1.03;pl.lastHurt=-9;pl.safe=this.w.time+1;H.mode='idle';this.g.in.uncrouch();document.body.classList.remove('brdn');const b=R.back;R.sel=-2;R.guns[b]?R.arm(b):R.bare();this.g.ui.banner('Znowu na nogach',by?`${by.name} Cię podnosi`:'');this.g.audio.chime(1)}
    else if(v.e){const e=v.e;e.dn=0;e.hp=HP1;e.max=100;e.vest=v.vest;e.s.gun.visible=!!v.gun;e.s.ph=0;e.aw=1.2;e.think=.2;e.safe=this.w.time+1}if(by?.me){this.R.log('hands','Uratowany '+v.name);this.g.ui.toast(`${v.name} wraca do gry`);this.g.audio.chime(1)}else if(v.team===0&&!v.me)this.say(v,'dzięki, wracam do gry');this.R.nt?.raised?.(v,by)}
  // cała drużyna leży: ranni odpadają razem z ostatnim
  wipe(t){const l=this.T[t];if(!l||this.up(t).length)return;const R=this.R;for(const v of l)if(v.alive&&v.dn)this.kill(v,v.dnBy,v.dnW);const n=this.left()+1;for(const v of l){if(v.gd)continue;if(!v.place)v.place=n}if(this.on&&t){const k=l.map(v=>v.kb).find(b=>b?.me);if(k)this.g.ui.toast('Drużyna przeciwnika rozbita')}}
  // ostateczna śmierć rannego
  kill(v,by,w){if(!v.alive)return;const R=this.R;if(v.me){const pl=this.g.pl;if(!pl.alive)return;pl.killer=by?.e||null;this.kby=by;this.kw=w;pl.hp=0;pl.alive=false;pl.deadT=0;pl.onDie(w==='zone'?'zone':'bleed')}else if(v.e?.alive){v.e.dn=2;v.e.die({by:by?.me?'player':by?.e||null,prof:by,part:'torso',dir:V(0,-1,0),st:w==='zone'?'zone':undefined,vk:w})}else R.elim(v,by,w)}
  // ranny kolega na wyciągnięcie ręki
  near(){if(!this.on)return null;const pl=this.g.pl;let o=null,bd=2.1;for(const v of this.me)if(!v.me&&v.alive&&v.dn){const d=this.p(v).distanceTo(pl.p);if(d<bd){bd=d;o=v}}return o}
  // --- wykrwawianie i leżące boty ---
  update(dt){const R=this.R,g=this.g,pl=g.pl;if(!this.on){for(const p of this.pings)p.t-=dt;this.pings=this.pings.filter(p=>p.t>0&&!p.i?.gone&&!(p.e&&!p.e.alive));this.frame();return}const near=v=>this.T[v.team].find(b=>b.alive&&!b.dn&&b.rvd===v&&b.gk==='rev'&&b.bt>0);
    for(const l of this.T){if(!l)continue;for(const v of l){if(!v.alive||!v.dn||v.hu)continue;const r=v.me?near(v):near(v)||R.use?.rev===v;if(r){v.held=1;continue}v.held=0;const d=100/BLEED[Math.min(2,v.dnN-1)]*dt;if(v.me){pl.hp-=d;if(pl.hp<=0)this.kill(v,v.dnBy,v.dnW)}else if(v.e){v.e.hp-=d;if(v.e.hp<=0)this.kill(v,v.dnBy,v.dnW)}else if((v.dh-=d)<=0)this.kill(v,v.dnBy,v.dnW)}}
    if(pl.dn&&pl.alive){pl.mob=.27;pl.hurtFx=Math.max(pl.hurtFx,.30+.10*Math.sin(R.t*3.2))}
    if((this.ck-=dt)<=0){this.ck=.35;this.mates()}for(const p of this.pings)p.t-=dt;this.pings=this.pings.filter(p=>p.t>0&&!p.i?.gone&&!(p.e&&!p.e.alive));if(this.ord&&((this.ord.t-=dt)<=0||D2(this.ord.p,pl.p)>90||pl.dn))this.ord=null;
    this.frame(dt)}
  // --- towarzysze: samochód, meldunki o wrogach, wskazywanie łupów ---
  mates(){const R=this.R,g=this.g,pl=g.pl,L=this.me.filter(b=>!b.me&&!b.hu&&b.alive&&!b.dn);this.sayT-=.35;this.itT-=.35;const v=pl.veh;
    for(const b of L){const e=b.e;if(!e?.alive)continue;
      if(v&&!v.dead&&pl.alive){if(!e.veh&&e.ride!==v&&!e.see&&v.crew.some(c=>!c)&&D2(e.p,v.p)<48){e.ride=v;e.rideT=16;e.path=null;e.think=0;b.gk=null;b.bt=0;e.busy=0}}else if(e.veh?.d.civ&&!b.car)g.veh.drop(e.veh,e);else if(e.ride&&!v)e.ride=null;
      if(e.see&&e.tg&&e.tg!==pl&&e.tg.bot&&!e.tg.dn){const f=e.tg.bot;if(!this.pings.some(p=>p.e===f)){this.mark({k:'foe',p:f.p,e:f,t:4.5},b);if(this.sayT<0){this.sayT=9;const d=Math.round(f.p.distanceTo(pl.p)/5)*5;this.say(b,`${pick(['widzę wroga','wróg','kontakt'])}, ${sideOf(pl.p,f.p)}, ${d} m`)}}}
      // broń, której sam nie potrzebuje, a przyda się graczowi
      if(this.itT<0&&pl.alive&&!pl.dn&&R.phase==='ground'&&R.guns.some(x=>!x)){for(const i of R.loot.near(e.p,7))if(i.id==='gun'&&i.k!=='pistol'&&!R.why(i)&&!R.ai.val(b,i)&&!this.pings.some(p=>p.i===i)){this.itT=26;this.mark({k:'item',p:i.p,i,t:22},b);this.say(b,`tu leży ${WEAPONS[i.k].kind.toLowerCase()}`);break}}}}
  say(b,t,now){if(b.me)return;this.g.ui.sub(`${b.name}: ${t}`);if(now||Math.random()<.7)this.w.audio?.voice?.(this.p(b).clone().setY(this.p(b).y+1.6),'talk')}
  // --- lot za prowadzącym ---
  air(b,dt){const R=this.R,k=b.ti||1,g=(k&1?1:-1)*(3+((k+1)>>1)*2.4),L=this.lead(b),ph=R.phase;
    if(b.st==='plane'){if(ph==='fall'||ph==='chute'||ph==='ground'){b.jd=(b.jd??.35*k)-dt;if(b.jd<=0){b.st='air';b.at=R.t;b.p.copy(R.plane.pos(R.t));b.a0=b.p.clone();b.to=V(1,0,0);b.vy=-6}}return}
    const p=this.g.pl.p,y=this.g.pl.yaw,ox=Math.cos(y)*g+Math.sin(y)*2.5*k,oz=-Math.sin(y)*g+Math.cos(y)*2.5*k,f=this.w.nav;if(ph!=='ground'){b.vy=damp(b.vy,clamp((p.y+2+k*1.4-b.p.y)*1.2+this.g.pl.v.y,-46,-3),2,dt);b.p.x=damp(b.p.x,p.x+ox,1.3,dt);b.p.z=damp(b.p.z,p.z+oz,1.3,dt);b.open=ph==='chute'&&R.ct>.25*k}else{if(!b.lz){let q=-1;for(let i=0;i<14&&q<0;i++){const a=rnd(6.283),r=rnd(3.5,8),c=f.cell(V(p.x+Math.cos(a)*r,p.y,p.z+Math.sin(a)*r));if(c>=0&&this.w.reach.has(c)&&Math.abs(f.pos(c,_v).y-p.y)<2.5)q=c}b.lz=q>=0?f.pos(q).clone():p.clone()}b.open=true;b.vy=damp(b.vy,b.p.y-b.lz.y>30?-16:-6.5,3,dt);b.p.x=damp(b.p.x,b.lz.x,1.6,dt);b.p.z=damp(b.p.z,b.lz.z,1.6,dt)}
    b.p.y+=b.vy*dt;b.to.copy(b.p).add(_v.set(this.g.pl.v.x,0,this.g.pl.v.z));b.a0.copy(b.p);if(b.lz&&b.p.y<=b.lz.y+.05){b.st='ground';b.p.copy(b.lz);b.t0=this.w.time;b.gk=null;b.to=b.lz}}
  // --- znaczniki ---
  mark(q,by){q.by=by;q.col=by.col||TCOL[0];if(q.k==='go'||q.k==='item'||q.k==='car')this.pings=this.pings.filter(p=>!(p.by===by&&p.k!=='foe'));else if(q.e)this.pings=this.pings.filter(p=>p.e!==q.e);this.pings.push(q);if(this.pings.length>14)this.pings.shift();if(by.me||by.hu)this.g.audio.uiTick(q.k==='foe'?1250:920);this.R.nt?.ping?.(q,by)}
  // co jest na celowniku: wróg, przedmiot, skrzynia, samochód albo miejsce
  aim(){const R=this.R,g=this.g,pl=g.pl,w=this.w,me=R.you;if(!pl.alive||R.phase==='plane'||R.phase==='exit')return;const h=w.ray(pl.eye,pl.fwd,420,GRP.qBullet);let e=h?.data.t==='enemy'&&h.data.e.team!==0?h.data.e:null;if(!e){let bs=.9985;for(const x of g.ai.list){if(!x.alive||x.team===0||x.prof?.gd)continue;const c=_v.copy(x.eye()).sub(pl.eye),l=c.length(),d=c.multiplyScalar(1/l).dot(pl.fwd)+Math.min(.004,.05/l);if(d>bs&&w.clear(pl.eye,x.eye())){bs=d;e=x}}}
    if(e){this.mark({k:'foe',p:e.p,e,t:7},me);for(const b of this.me)if(b.e?.alive&&!b.me&&!b.dn&&!b.e.see){b.e.know=e.p.clone();b.e.lost=1;b.e.tg=e.T;b.e.think=Math.min(b.e.think,.2)}return}if(!h)return;
    const at=h.point.clone(),I=R.loot.near(at,1.3).sort((a,b)=>a.p.distanceTo(at)-b.p.distanceTo(at))[0],c=R.loot.chestNear(at,1.3);if(I||c){this.mark({k:'item',p:I?I.p:c.p,i:I,t:40,n:I?itemT(I):CHEST[c.k].t},me);return}if(h.data.t==='veh'&&h.data.v.d.civ){this.mark({k:'car',p:h.data.v.p,t:30,n:CARS[h.data.v.k]?.t||'Auto'},me);return}this.go(at)}
  clear(){const me=this.R.you;this.pings=this.pings.filter(p=>p.by!==me||p.k==='foe');this.ord=null;this.R.nt?.ping?.(null,me)}
  go(p){const me=this.R.you;this.mark({k:'go',p:p.clone(),t:75},me);this.ord={p:p.clone(),t:60};for(const b of this.me)if(!b.me&&b.gk!=='rev'){b.gk=null;b.bt=0;if(b.e)b.e.think=Math.min(b.e.think,.3)}}
  // --- mapa ---
  draw(x,ln,big){for(const b of this.me){if(b.me||!b.alive||b.st==='plane')continue;const p=this.p(b);x.fillStyle=b.dn?'#ff6a55':b.col;x.strokeStyle='#0c2632';x.lineWidth=ln(2);x.beginPath();x.arc(p.x,p.z,ln(big?8:6.5),0,7);x.fill();x.stroke();if(big||b.dn){x.fillStyle='#0c2632';x.font=`800 ${ln(big?13:11)}px "Big Shoulders",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(b.dn?'+':b.ti+1,p.x,p.z)}}
    for(const q of this.pings){if(q.k==='go'&&q.by.me){const p=this.g.pl.p;x.strokeStyle=q.col;x.lineWidth=ln(1.8);x.setLineDash([ln(6),ln(6)]);x.beginPath();x.moveTo(p.x,p.z);x.lineTo(q.p.x,q.p.z);x.stroke();x.setLineDash([])}x.fillStyle=q.k==='foe'?'#ff5a45':q.col;x.strokeStyle='#0c2632';x.lineWidth=ln(2);const s=ln(big?10:7);x.beginPath();x.moveTo(q.p.x,q.p.z-s);x.lineTo(q.p.x+s,q.p.z);x.lineTo(q.p.x,q.p.z+s);x.lineTo(q.p.x-s,q.p.z);x.closePath();x.fill();x.stroke()}}
  // --- HUD: lista drużyny i znaczniki w świecie ---
  frame(){const R=this.R,g=this.g,pl=g.pl,L=this.me.filter(b=>!b.me),st=b=>!b.alive?'x':b.dn?'d':b.e?.veh||b.vh?'c':'',hp=b=>!b.alive?0:b.dn?Math.max(0,b.e?b.e.hp:b.dh):b.e?.alive?b.e.hp:b.hp,s=L.map(b=>b.name+st(b)+Math.ceil(hp(b)/2)+'v'+(b.vest?Math.ceil(b.vest.d/5)+b.vest.l*100:0)+(b.held?1:0)).join();if(s!==this.c.l){this.c.l=s;this.e.innerHTML=L.map(b=>`<div class="${st(b)}" style="--c:${b.col}"><b>${b.ti+1}</b><span>${esc(b.name)}</span><small>${!b.alive?'nie żyje':b.dn?b.held?'ratowany':'ranny':st(b)?'w aucie':''}</small><i style="--v:${clamp(hp(b)/100)*100}%"></i>${b.alive&&!b.dn&&b.vest?`<u style="--v:${clamp(b.vest.d/b.vest.max)*100}%"></u>`:''}</div>`).join('')}
    const M=[];if(R.phase!=='plane'&&R.phase!=='exit')for(const b of L){if(!b.alive||b.st==='plane'||b===this.spec?.sp?.prof)continue;const p=this.p(b);M.push([b.dn?'down':'mate',b.dn?'#ff6a55':b.col,_a.set(p.x,p.y+(b.dn?.95:2.25),p.z).clone(),b.name])}for(const q of this.pings)M.push([q.k,q.k==='foe'?'#ff5a45':q.col,_a.set(q.p.x,q.p.y+(q.k==='foe'?2.1:q.k==='car'?2:.55),q.p.z).clone(),q.k==='foe'?'':q.n||(q.i?itemT(q.i):'')]);
    const vis=!R.ui.on&&!R.map&&(!R.fin);while(this.mk.length<M.length){const e=document.createElement('div');e.innerHTML='<i></i><span></span>';e.sig='';this.m.append(e);this.mk.push(e)}
    this.mk.forEach((e,i)=>{const q=M[i];if(!q||!vis){if(e.style.opacity!=='0')e.style.opacity=0;return}const d=Math.round(q[2].distanceTo(pl.eye)),near=q[0]==='mate'&&d<7,sig=q[0]+q[1];if(e.sig!==sig){e.sig=sig;e.className='tm '+q[0];e.style.setProperty('--c',q[1]);e.firstChild.innerHTML=svg(q[0])}const t=near?'':(q[3]&&(d<60||q[0]!=='mate')?q[3]+' ':'')+d+' m';if(e.t!==t){e.t=t;e.lastChild.textContent=t}g.ui.proj(q[2],e,q[0]!=='foe'&&q[0]!=='mate')})}
  // --- po śmierci gracza: oglądanie drużyny ---
  watch(dt){if(!this.spec){const T=this,S=this.spec=Object.create(Mode.prototype),R=this.R;S.g=this.g;S.w=this.w;S.a={get done(){return R.fin},dead:0};S.watch=()=>this.me.filter(b=>!b.me&&b.e?.alive).map(b=>b.e);S.focus=()=>{const b=this.me.find(b=>!b.me&&b.alive);return b?this.p(b).clone():this.g.pl.p.clone()};S.label=(g,L)=>{const e=S.sp?.alive?S.sp:null,b=this.me.find(b=>!b.me&&b.alive),n=(e?.name||b?.name||'')+L.length+(g.set.spv?1:0);if(S.sn===n&&!$('spec').hidden)return;S.sn=n;$('spec').hidden=false;const K=k=>g.in.touch?'':`<kbd>${g.in.keys.nm(k)}</kbd>`;$('spec').innerHTML=`<span>Oglądasz: <b>${esc(e?.name||b?.name||'')}</b></span><small>${L.length>1?K('Mouse0')+(g.in.touch?'Strzał: inny gracz. ':'inny gracz '):''}${K('Space')}${g.in.touch?'Skok: ':''}widok ${g.set.spv?'z oczu':'zza pleców'} ${K('KeyF')}${g.in.touch?'Użyj: ':''}zakończ mecz</small>`}}
    this.spec.spec(dt);if(this.g.pl.deadT>2.6&&this.g.in.hit('bash')){this.g.in.now.delete('bash');this.R.finish(false)}}
}
const _a=V();
// czołganie się rannego: w stronę swoich albo dalej od strzelca
export function crawl(e,dt){const w=e.w,n=w.nav,b=e.prof,R=e.m.g.arena,T=R.tm;e.stT=(e.stT||0)+dt;e.dirT=(e.dirT||0)-dt;const res=b.rv&&b.rv.alive&&D2(T.p(b.rv),e.p)<5||b.held;if(e.dirT<=0){e.dirT=rnd(1.2,2.2);let t=null,bd=70;for(const x of T.T[b.team])if(x!==b&&x.alive&&!x.dn){const d=D2(T.p(x),e.p);if(d<bd){bd=d;t=T.p(x)}}if(!t&&e.know)t=V(e.p.x*2-e.know.x,e.p.y,e.p.z*2-e.know.z);e.ct=t&&bd>2.2&&!res?t.clone():null;e.still_=Math.random()<.25}
  let sp=0;if(e.ct&&!e.still_&&!res&&e.stT>1){const dx=e.ct.x-e.p.x,dz=e.ct.z-e.p.z,l=Math.hypot(dx,dz)||1;sp=.72;const nx=e.p.x+dx/l*sp*dt,nz=e.p.z+dz/l*sp*dt,ok=[0,1].some(k=>{const q=n.id(nx,nz,k);return n.ok(q)&&Math.abs(n.h[q]-e.p.y)<.6});if(ok){e.p.x=nx;e.p.z=nz}else{sp=0;e.ct=null}e.yaw+=angDiff(e.yaw,Math.atan2(-dz,dx))*Math.min(1,2.4*dt)}e.v.set(0,0,0);
  const f=w.floorAt(e.p.x,e.p.y+.5,e.p.z,9,1);e.p.y=f<e.p.y-.05?Math.max(f,e.p.y-7*dt):damp(e.p.y,n.hAt(e.p.x,e.p.z,e.p.y),14,dt);e.hop=0;e.crouch=true;const dist=e.p.distanceTo(e.m.pl.p),LD=w.q.lod*(w.rend.lodK||1);e.s.root.position.copy(e.p);e.s.root.rotation.y=e.yaw;e.an={speed:sp,down:1};e.s.update(Math.min(dt,.1),e.an,dist>LD*1.6);e.s.lod(dist,LD);e.s.gun.visible=false;e.body.setNextKinematicTranslation({x:e.p.x,y:e.p.y,z:e.p.z});e.boxes(dist<45)}
