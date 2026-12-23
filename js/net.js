// Gra z kolegą. Zakładający mecz (gospodarz) prowadzi boty, wynik i czas. Każdy gracz sam odpowiada za swój ruch, celność i zdrowie:
// strzelec liczy trafienie u siebie, a obrażenia odejmuje sobie ten, kto oberwał. Druga strona widzi kukłę (Puppet) odtwarzaną z migawek.
// Ściany mają u wszystkich te same fragmenty, więc zniszczenia to lista numerów fragmentów, które wypadły.
import * as THREE from 'three';
import {Enemy,KIND} from './ai.js';
import {NAMES,ffaOf} from './arena.js';
import {ORDER} from './weapons.js';
import {A} from './assets.js';
import {WEAPONS,EXPLOSIONS,GRP} from './config.js';
import {MATCH,ONLY} from './modes.js';
import {MAPS} from './maps.js';
import {Link,NETV} from './room.js';
import {clamp,lerp,rnd,pick,angDiff,TAU} from './util.js';
import {VNet} from './vnet.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):0;
export const NMODE=['team','dom','ffa','duel','conq','bomb','tags','obr','snip','pist'],MAXH=10;
const solo=m=>m==='ffa'||m==='duel';   // każdy gra na siebie
const VH=['team','dom','ffa','conq','tags','obr'];   // tryby, w których mogą jeździć pojazdy
export const hasVeh=(m,map)=>VH.includes(m)&&!!MAPS[map]?.veh?.length;
const F={cr:1,aim:2,sl:4,air:8,tor:16,rel:32,veh:64},S1=50,TICK=50;
// --- zapis dwójkowy w tekście ---
const pack=(n,f)=>{const u=new Uint8Array(n),d=new DataView(u.buffer);let o=0;const w={u8:x=>d.setUint8(o++,x&255),i8:x=>d.setInt8(o++,clamp(Math.round(x),-127,127)),u16:x=>{d.setUint16(o,x&65535);o+=2},i16:x=>{d.setInt16(o,clamp(Math.round(x),-32767,32767));o+=2},v:p=>{w.i16(p.x*S1);w.i16(p.y*S1);w.i16(p.z*S1)}};f(w);let s='';for(let i=0;i<o;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
const open=s=>{let b='';try{b=atob(s)}catch(e){}const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const d=new DataView(u.buffer);let o=0;const r={get left(){return u.length-o},u8:()=>d.getUint8(o++),i8:()=>d.getInt8(o++),u16:()=>{o+=2;return d.getUint16(o-2)},i16:()=>{o+=2;return d.getInt16(o-2)},v:()=>V(r.i16()/S1,r.i16()/S1,r.i16()/S1)};return r};
const ang=a=>((a%TAU+TAU)%TAU)/TAU;

// --- cudza postać: pozycja, poza i strzały z migawek, trafienia odsyłane do właściciela ---
class Puppet extends Enemy{
  constructor(N,pr,p,life){super(N.g.ai,KIND[pr.kind]?pr.kind:'rifle',[p.x,p.y,p.z],{team:pr.team,name:pr.name,prof:pr});this.N=N;this.net=1;this.life=life;this.hp=this.max=100;this.gren=this.flash=0;this.buf=[];this.pend=0;this.state='engage';this.aw=1.2;this.gun=null;this.arm(pr.kind);this.T.hurt=(d,from,kind,src,head)=>N.harm(this,d,{by:src,head,boom:kind==='boom'?1:0})}
  arm(k){if(this.gun===k||!A.wpn[k])return;this.gun=k;A.gun(k);this.s.arm(k);this.kind=k}
  hurt(d,o){if(!this.alive||o.crush||o.eject||this.veh&&!o.crew)return false;const N=this.N,me=o.by==='player'||!o.by&&!!o.boom&&!N.rx_&&!N.host;if(!o.by&&N.host&&o.boom){N.harm(this,d,o);return false}if(!me&&!(this.N.host&&o.by?.prof))return false;const bo=this.N.g.arena?.md?.bo;if(me){this.lo=o;this.N.g.damaged(this,d,o);if(bo&&!o.dot&&!o.boom&&!o.melee)bo.mark(this,d)}const a=angDiff(this.yaw,Math.atan2(o.dir.z,-o.dir.x));if(!this.veh)this.s.hit(Math.abs(a)<.9?'hit_f':Math.abs(a)>2.3?'hit_b':a>0?'hit_l':'hit_r');this.N.harm(this,d,{crew:o.crew,vk:o.vk,by:me?'player':o.by,head:o.part==='head',boom:o.boom,melee:o.melee,heavy:o.heavy,wb:o.wb,dir:o.dir,dot:o.dot});return false}
  push(t,x){const b=this.buf,l=b[b.length-1];if(l&&t<=l.t)return;if(l&&Math.hypot(x.p.x-l.p.x,x.p.y-l.p.y,x.p.z-l.p.z)>4.5)b.length=0;b.push({t,...x});while(b.length>24)b.shift()}
  // stan sprzed chwili, między dwiema migawkami; gdy migawki się spóźniają, krótko dalej w tę samą stronę
  sample(t){const b=this.buf;if(!b.length)return null;while(b.length>2&&b[1].t<=t)b.shift();const a=b[0],c=b[1];if(!c)return{...a,k:0};const k=clamp((t-a.t)/(c.t-a.t),0,1+120/Math.max(30,c.t-a.t)),q=k>1?1:k;return{p:V().lerpVectors(a.p,c.p,k),yaw:a.yaw+angDiff(a.yaw,c.yaw)*q,pit:lerp(a.pit,c.pit,q),fl:q>.5?c.fl:a.fl}}
  update(dt){if(!this.alive){super.update(dt);return}if(this.veh){const v=this.veh;this.p.copy(v.p);this.p.y+=.25;this.v.copy(v.vel);this.yaw=v.gy;this.buf.length=0;this.s.root.position.copy(this.p);return}const w=this.w,m=this.m,q=this.sample(this.N.when(this.prof.w));this.stT=(this.stT||0)+dt;if(q){const vx=(q.p.x-this.p.x)/dt,vz=(q.p.z-this.p.z)/dt,k=1-Math.exp(-14*dt);if(Math.hypot(vx,vz)<30){this.v.x+=(vx-this.v.x)*k;this.v.z+=(vz-this.v.z)*k}this.p.copy(q.p);this.yaw=q.yaw;this.aimPitch=q.pit;this.fl=q.fl}
    const f=this.fl||0,v=Math.hypot(this.v.x,this.v.z),mdir=v>.3?angDiff(this.yaw,Math.atan2(-this.v.z,this.v.x)):0,dist=this.p.distanceTo(m.pl.p);if(f&F.rel&&!this.rl){this.rl=1;this.s.play('reload',1.2)}else if(!(f&F.rel))this.rl=0;this.torch=!!(f&F.tor);
    this.s.root.position.copy(this.p);this.s.root.rotation.y=this.yaw;this.adt=(this.adt||0)+dt;const skip=dist>14&&!this.on&&!this.s.rag&&(this.an_=(this.an_??this.id)+1)%3,sdt=this.adt;if(!skip)this.adt=0;this.an={speed:v,dir:mdir,crouch:!!(f&F.cr),aim:f&F.aim?1:0,pitch:this.aimPitch,air:!!(f&F.air),slide:!!(f&F.sl),work:false};const LD=w.q.lod*(w.rend.lodK||1);if(!skip)this.s.update(Math.min(sdt,.15),this.an,dist>LD*1.6);this.s.lod(dist,LD);
    this.body.setNextKinematicTranslation({x:this.p.x,y:this.p.y,z:this.p.z});this.boxes(dist<45);this.step=(this.step||0)+v*dt;if(this.step>(v>2.4?1.7:1.3)&&v>.5&&!(f&F.air)){this.step=0;if(dist<20)w.audio?.step(this.p,w.floorType?.(this.p.x,this.p.z,this.p.y)||'concrete',v>2.4?1:.55,false)}}
  drop(){if(!this.alive)return;if(this.veh)this.N.g.veh.leave(this.veh,this);this.alive=false;const w=this.w;w.rw.removeRigidBody(this.body);for(const c of[this.cH,this.cT,this.cL])w.cols.delete(c.handle);this.s.remove(w);const L=this.m.list,i=L.indexOf(this);if(i>=0)L.splice(i,1);if(this.prof.e===this)this.prof.e=null}
}

export class Net{
  constructor(g){this.g=g;this.L=new Link();this.on=false;this.ready=false;this.role=null;this.hostOf=null;this.join=null;this.guests=new Set();this.mid=0;this.V=new VNet(this,pack,open);this.reset();
    this.L.onEv=(q,e)=>{try{this.ev(q,e)}catch(x){console.error(x)}};this.L.onSnap=(q,s)=>{if(this.on&&this.ready)try{this.snap(q,s)}catch(x){console.error(x)}};this.L.onList=()=>this.people();this.L.onGone=id=>this.gone(id);this.L.want=id=>this.guests.has(id)||this.hostOf===id||this.L.need.has(id);
    const s=g.set;s.nick=String(s.nick||'').trim().slice(0,14)||pick(NAMES);this.L.pr={v:NETV,n:s.nick};this.L.open();setInterval(()=>this.tick(),TICK)}
  awake(on){if(!on){this.wk?.terminate();this.wk=null;return}if(this.wk)return;try{const u=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),30)']));this.wk=new Worker(u);URL.revokeObjectURL(u);this.wt_=0;this.wk.onmessage=()=>{if(!document.hidden)return;const t=performance.now(),d=t-(this.wt_||t);this.wt_=t;const g=this.g;if(this.on&&this.ready&&g.state==='play')try{for(let l=Math.min(d,200)/1000;l>.001;l-=.05)g.step(Math.min(l,.05))}catch(x){console.error(x)}if(t-(this.tk||0)>=45)this.tick();this.L.rtc?.tick()};this.wk.onerror=()=>this.wk=null}catch(e){this.wk=null}}
  reset(){this.V.reset();this.dirty=new Set();this.kn=new Map();this.box=[];this.shots=[];this.life=0;this.wasAlive=false;this.zs=null;this.fin=0;this.gone_={};this.boomP=null;this.warn=0}
  get host(){return this.on&&this.role==='host'}
  get guest(){return this.on&&this.role==='guest'}
  get lobby(){return!!this.hostOf||this.hosting}
  // drużyny: każdy widzi swoją jako niebieską, a numer gracza w „każdy na każdego” to numer jego drużyny
  tm(t){const T=this.myT;return t===T?0:t===0?T:t}
  gt(t){return this.on?this.tm(t):t}
  prof(pid){return pid===this.pid?this.g.arena?.you:this.pf?.[pid]}
  ent(pid){if(pid===this.pid)return'player';const p=this.pf?.[pid];return p?p.e||p.le||null:null}
  idOf(x){return x==='player'?this.pid:x?.prof?.pid??-1}
  // zegar odtwarzania: płynie równo z klatkami, a do celu dochodzi powoli, więc nic nie szarpie, gdy opóźnienie łącza się waha
  when(w){const q=this.L.peers.get(w||this.hostId);if(!q)return 0;const n=this.g.ft||performance.now();if(q.wf===n)return q.rt;const go=n-(q.off||0)-clamp(95+(q.jit||30)*1.5,110,320),el=n-(q.wf??-1e9);q.wf=n;if(!(el<500)||Math.abs(go-q.rt-el)>220)q.rt=go;else{q.rt+=el;q.rt+=(go-q.rt)*Math.min(1,el/450)}return q.rt}

  // ================= lobby =================
  // ustawienia meczu, które gospodarz pokazuje innym
  offer(){const s=this.g.set,m=NMODE.includes(s.nmode)?s.nmode:'team',ffa=solo(m),map=MAPS[s.map]&&!MAPS[s.map].hid?s.map:'kompleks';let b=(m==='bomb'?[0,2,5,6]:[0,5,10,15]).includes(s.nbots)?s.nbots:5;const vs=!!s.nvs&&m!=='obr',hc=this.guests.size+1,hn=vs?Math.ceil(hc/2):hc;if(b>10&&!MAPS[map].big)b=10;if(m==='obr')b=hc>4?18:12;else if(m==='bomb'){const w=Math.min(6,hn);if(b&&b<w)b=[2,5,6].find(x=>x>=w)}else if(b===5&&!ffa&&hn>=10)b=10;if(m==='duel'&&b)b=5;if(!ffa&&!vs&&!b)b=5;if((m==='dom'||m==='conq')&&!b&&!vs)b=5;const G=this.goals(m,b);return{m,map,b,vs,hn,vh:hasVeh(m,map)&&s.nveh!==0?1:0,goal:G.includes(s.ngoal)?s.ngoal:G[b?1:0],df:s.diff}}
  goals(m,b){return m==='bomb'?[10]:m==='obr'?[5,10,15]:m==='duel'?b?[15,30,50]:[5,10,20]:m==='dom'||m==='conq'?[50,100,200]:b?[25,50,100]:[10,20,30]}
  open(){this.g.ui.show('net');this.people()}
  async create(){this.quitJoin();const R=this.L.rtc;if(R&&!(R.isHost&&R.code)){if(R.busy)return;R.busy=1;this.view?.();try{await R.host()}catch(e){R.busy=0;this.note='Nie udało się połączyć z serwerem, który przedstawia graczy. Spróbuj jeszcze raz';this.view?.();return}R.busy=0}this.hosting=true;this.say()}
  // dołączenie kodem z linku (tylko poza claude.ai)
  async byCode(c){const R=this.L.rtc;if(!R||R.busy)return;if(this.hosting)this.unhost();this.quitJoin();R.busy=2;this.note=null;this.L.old=0;this.view?.();try{await R.join(c);for(let i=0;i<100&&![...this.L.peers.values()].some(q=>q.d?.g);i++)await new Promise(r=>setTimeout(r,100));const h=[...this.L.peers.values()].find(q=>q.d?.g);if(!h)throw Error('nokod');R.busy=0;this.joinTo(h.id)}catch(e){R.busy=0;R.close();this.note=this.L.old?'Kolega ma inną wersję gry. Odświeżcie oboje stronę i spróbujcie jeszcze raz':e.message==='nokod'?'Nie ma już meczu z tym kodem. Poproś kolegę o nowy link':'Nie udało się połączyć. Sprawdź kod i spróbuj jeszcze raz';this.view?.()}}
  say(){this.no=[];if(!this.hosting)this.L.put({g:null});else this.L.put({g:{...this.offer(),st:this.on?'play':'lobby'}});this.people()}
  joinTo(id){if(this.hosting)this.unhost();this.hostOf=id;this.L.put({j:{h:id,t:Date.now()%1e6}});this.people()}
  quitJoin(){if(!this.hostOf)return;this.hostOf=null;this.L.put({j:null});this.people()}
  unhost(){this.hosting=false;this.guests.clear();this.L.put({g:null});this.people()}
  exit(){this.unhost();this.quitJoin();this.L.need.clear();const R=this.L.rtc;if(R?.code)setTimeout(()=>this.lobby||R.busy||R.close(),200)}
  nick(v){v=String(v||'').replace(/\s+/g,' ').trim().slice(0,14);if(!v)return;this.g.set.nick=v;this.g.save();this.L.put({n:v})}
  nameOf(id){return String(this.L.peers.get(id)?.d?.n||'Gracz').slice(0,14)}
  // kto jest na stronie: zapisani do mnie, zaproszenia i reszta
  people(){const P=[...this.L.peers.values()].filter(q=>q.d);const J=P.filter(q=>this.hosting&&q.d.j?.h===this.L.me).map(q=>q.id),in_=[...this.guests].filter(id=>J.includes(id));for(const id of J)if(in_.length<MAXH-1&&!in_.includes(id))in_.push(id);const nw=in_.length!==this.guests.size;this.guests=new Set(in_);const no=J.filter(id=>!in_.includes(id));if(this.hosting&&this.L.pr.g&&(String(no)!==String(this.no||[])||nw&&!this.on)){this.no=no;const g_={...this.offer(),st:this.on?'play':'lobby'};if(no.length)g_.no=no;this.L.put({g:g_})}
    if(this.hostOf&&!this.on&&this.L.peers.get(this.hostOf)?.d?.g?.no?.includes?.(this.L.me)){this.note=`Mecz jest pełny, gra już ${MAXH} osób`;this.quitJoin();return}if(this.hostOf&&!this.on&&this.L.st==='on'&&!this.L.peers.get(this.hostOf)?.d?.g){const was=this.hostOf;setTimeout(()=>{if(this.hostOf===was&&!this.on&&!this.L.peers.get(was)?.d?.g){this.quitJoin();this.g.ui.toast?.('Gospodarz zamknął mecz')}},1500)}
    if(this.host&&this.ready)for(const p of this.cfg.P.slice(1))if(p[3]&&!this.guests.has(p[3]))this.gone(p[3]);if(this.host&&this.ready)for(const id of this.guests)if(!this.L.need.has(id)&&!this.late)this.addLate(id);this.view?.()}

  // ================= start =================
  // gospodarz układa skład: ludzie, a resztę miejsc zajmują boty
  roster(o){const ffa=solo(o.m),H=[this.L.me,...this.guests],N_=NAMES.slice().sort(()=>Math.random()-.5),used=new Set(H.map(h=>h===this.L.me?this.g.set.nick:this.nameOf(h))),O=ONLY[o.m],K=O?[O[0],O[0],O.at(-1)]:['rifle','smg','rifle','smg','shotgun'],P=H.map((h,i)=>[h===this.L.me?this.g.set.nick:this.nameOf(h),ffa?i:o.vs?i%2:0,O?O[0]:'rifle',h]);const name=()=>{let n;do n=N_.pop()||'Bot';while(used.has(n));return n};
    if(ffa){const T=o.m==='duel'?o.b?10:P.length+P.length%2:o.b?ffaOf(o.b):P.length;while(P.length<T)P.push([name(),P.length,K[P.length%K.length],0])}else if(o.m==='obr'){for(let i=0;i<o.b;i++)P.push([name(),1,K[i%K.length],0])}else{const c=[0,0];for(const p of P)c[p[1]]++;const n=Math.max(o.b,...c);for(const t of[0,1])if(o.b)for(let i=0;c[t]<n;i++,c[t]++)P.push([name(),t,K[i%K.length],0])}return P}
  async startHost(){const g=this.g;if(g.busy||!this.guests.size)return;const o=this.offer(),P=this.roster(o),ffa=solo(o.m),n=ffa?(o.b||5):Math.max(1,P.filter(p=>p[1]===0).length,P.filter(p=>p[1]===1).length);
    // czas meczu: jak w grze solo, a w pojedynku bez botów 45 s na punkt, najwyżej kwadrans
    const time=o.m==='obr'?3600:o.m==='dom'?o.goal*2.2+90:o.m==='conq'?o.goal*2.6+240:o.b?o.goal*(ffa?11:7.2*Math.sqrt(5/n))+60:Math.min(900,o.goal*45+60);
    this.L.need=new Set(this.guests);for(const id of this.guests)this.L.add(id);this.role='host';this.rd=new Set();const cfg={...o,mid:++this.mid,n,time:Math.round(time/30)*30,P};this.begin(cfg);this.L.send(['go',cfg]);this.say();await this.play()}
  begin(cfg){this.awake(1);this.reset();this.cfg=cfg;this.on=true;this.ready=false;this.st_=null;this.pid=cfg.P.findIndex(p=>p[3]===this.L.me);this.myT=cfg.P[this.pid][1];this.pf={};this.hostId=cfg.P[0][3];
    // ustawienia gracza wracają po meczu, więc zapis ich nie nadpisze
    const s=this.g.set;this.bak??={mode:s.mode,map:s.map,diff:s.diff,size:s.size,goal:s.goal,novh:s.novh,noev:s.noev,nogr:s.nogr,replay:s.replay};this.g.bak=this.bak;Object.assign(s,{mode:cfg.m,map:cfg.map,diff:cfg.df,novh:!cfg.vh||!hasVeh(cfg.m,cfg.map),noev:true,nogr:false,replay:false});this.g.dirty=true}
  play(){return this.g.start().catch(e=>{window.fail(e);throw e})}
  valid(c){return c&&NMODE.includes(c.m)&&MAPS[c.map]&&Array.isArray(c.P)&&c.P.length<=64&&c.P.every(p=>Array.isArray(p)&&Number.isInteger(p[1])&&KIND[p[2]])&&c.P.some(p=>p[3]===this.L.me)}
  async follow(q,c){if(!this.valid(c))return;c.P.forEach(p=>p[0]=String(p[0]).slice(0,14));c.goal=num(c.goal,1,500);c.time=num(c.time,30,3600);c.n=num(c.n,1,30);if(!['easy','normal','hard'].includes(c.df))c.df='normal';const g=this.g;for(let i=0;i<300&&g.busy;i++)await new Promise(r=>setTimeout(r,200));if(this.hostOf!==q.id)return;if(g.state==='play'||g.state==='pause')g.toMenu(1);this.role='guest';this.L.need=new Set(c.P.map(p=>p[3]).filter(x=>x&&x!==this.L.me));for(const id of this.L.need)this.L.add(id);this.begin(c);await this.play()}
  // mapa gotowa: gospodarz czeka na pozostałych, goście na sygnał
  async barrier(){const g=this.g,t0=performance.now();$('busyt').textContent=this.role==='host'?'Czekam, aż kolega wczyta mapę':'Czekam na gospodarza';$('bbar').style.width='100%';const mid=this.cfg.mid;
    if(this.role==='host'){while(this.on&&this.cfg.mid===mid&&[...this.L.need].some(id=>!this.rd.has(id))&&performance.now()-t0<90000){const N_=this.L.need.size;if(N_>1)$('busyt').textContent=`Czekam na graczy: ${[...this.L.need].filter(id=>this.rd.has(id)).length} z ${N_} gotowych`;await new Promise(r=>setTimeout(r,60))}if(!this.on)return false;{let n=0;for(const id of[...this.L.need])if(!this.rd.has(id)){this.kick(id);n=1}if(n)this.L.send(['go',{...this.cfg,late:1}])}if(!this.L.need.size){this.g.ui.toast('Kolega nie zdążył dołączyć');return false}this.st_=this.places();this.L.send(['st',mid,this.st_])}
    else{let n=0;while(this.on&&this.cfg.mid===mid&&!this.st_&&performance.now()-t0<120000){if(performance.now()-t0>=n*3000){n++;this.L.send(['rd',mid])}await new Promise(r=>setTimeout(r,30))}if(!this.on||!this.st_)return false}
    const w=g.w;w.net=this;w.props.forEach((p,i)=>p.ni=i);g.dev.list.length=0;return true}
  // pierwsze miejsca: drużyna razem, przeciwnicy na drugim końcu mapy
  places(){const g=this.g,w=g.w,n=w.nav,c=this.cfg,L=w.spawns.concat(w.reinf,w.map.sp||[]).map(p=>n.cell(V(...p))).filter(q=>q>=0).map(q=>n.pos(q));if(!L.length||c.m==='dom'||c.m==='conq'||c.m==='duel'||c.m==='bomb')return[];const a=pick(L),B=L.slice().sort((x,y)=>y.distanceTo(a)-x.distanceTo(a)),O=[],used=[];c.P.forEach((p,i)=>{if(!p[3])return;let base=c.m==='ffa'?L.slice().sort((x,y)=>Math.min(99,...used.map(u=>u.distanceTo(y)))-Math.min(99,...used.map(u=>u.distanceTo(x))))[0]:p[1]?B[0]:a;const C=n.near(n.cell(base),8,140).map(q=>n.pos(q)).filter(q=>used.every(u=>u.distanceTo(q)>1.6)&&Math.abs(q.y-base.y)<.6);base=C.length?pick(C):base;used.push(base);O[i]=[base.x,base.y,base.z].map(v=>+v.toFixed(2))});return O.map(x=>x||0)}
  first(){const q=this.st_?.[this.pid];return Array.isArray(q)&&q.length===3?V(...q.map(v=>num(v,-400,400))):undefined}
  // uczestnicy widziani z mojej strony; wołane przez arenę
  profs(a){const c=this.cfg;a.you.pid=this.pid;this.pf={};c.P.forEach((p,i)=>{if(i===this.pid)return;this.pf[i]=this.mk(p,i)});return Object.values(this.pf)}
  mk(p,i){return{pid:i,name:p[0],team:this.tm(p[1]),kind:p[2],w:p[3]||0,hu:p[3]?1:0,kills:0,ass:0,deaths:0,pts:0,t:(i%12)*.12,e:null}}
  run(){this.ready=true;if(this.host){this.score();this.people()}}
  // ktoś dołącza w trakcie: zajmuje miejsce bota albo dostaje nowe, a potem całą historię zniszczeń
  addLate(id){const c=this.cfg,a=this.g.arena;if(!a||a.done)return;this.late=1;const ffa=solo(c.m),hu=c.P.filter(p=>p[3]).length,t=c.vs?hu%2:0;let i=c.P.findIndex(p=>!p[3]&&(ffa||p[1]===t));if(i<0){i=c.P.length;c.P.push([this.nameOf(id),ffa?i:t,ONLY[c.m]?.[0]||'rifle',id]);const b=this.mk(c.P[i],i);this.pf[i]=b;a.bots.push(b)}else{c.P[i][0]=this.nameOf(id);c.P[i][3]=id;const b=this.pf[i];a.md?.quit?.(b);this.bye(b.e);b.e=null;b.name=c.P[i][0];b.w=id;b.hu=1;b.dead=undefined;b.le=null;b.kills=b.ass=b.deaths=b.pts=0;b.ob=0;if(!a.bots.includes(b))a.bots.push(b)}
    this.L.add(id);this.L.need.add(id);this.rd.delete(id);this.L.send(['go',{...c,late:1}]);this.g.ui.toast(`${this.nameOf(id)} dołącza do meczu`);this.late=0}
  bye(e){if(!e)return;if(e.drop){e.drop();return}if(e.alive){e.alive=false;const w=e.w;w.rw.removeRigidBody(e.body);for(const c of[e.cH,e.cT,e.cL])w.cols.delete(c.handle)}e.s.remove(e.w);const L=this.g.ai.list,i=L.indexOf(e);if(i>=0)L.splice(i,1)}
  // cały stan mapy dla spóźnionego: ubytki ścian, meble, szyby, drzwi
  full(){const w=this.g.w,off=[];for(const p of w.panels)if(p.cells){const l=p.cells.filter(c=>!c.on).map(c=>c.i);if(l.length)off.push([p.id,l])}this.sendCells(off);const so=w.frail.n.filter(a=>a.off).map(a=>a.i);for(let i=0;i<so.length;i+=150)this.L.send(['q',so.slice(i,i+150)]);w.frail.tw.forEach((t,i)=>t.off&&this.L.send(['w',i,+t.an.toFixed(3)]));const pr=w.props.filter(p=>!p.alive).map(p=>p.ni),gl=w.panes.filter(g=>!g.on).map(g=>g.i);for(let i=0;i<pr.length;i+=120)this.L.send(['p',pr.slice(i,i+120)]);for(let i=0;i<gl.length;i+=120)this.L.send(['g',gl.slice(i,i+120)]);w.doors.forEach((d,i)=>{if(!d.broken&&d.to)this.L.send(['d',i,+d.to.toFixed(2)])});this.V.full()}

  // ================= co 50 ms =================
  tick(){this.tk=performance.now();const L=this.L;if(L.st==='off')return;const g=this.g;if(this.on&&this.ready&&g.arena){const x=[Math.round((g.ft||performance.now())*10)/10,this.mine()];if(this.host)x.push(this.bots(),this.shot_(),this.zones());else x.push('',this.shot_(),0);x.push(this.V.out_());this.cells();if(this.host&&(this.sc=(this.sc||0)+1)%20===0){this.score();for(const id of this.guests)if(!this.L.need.has(id)&&!this.late)this.addLate(id)}L.flush({s:x});this.watch()}else L.flush(L.pr.s?{s:null}:{})}
  // --- moja postać ---
  mine(){const g=this.g,p=g.pl,wp=g.wp;if(p.alive&&!this.wasAlive)this.life=(this.life+1)%250;this.wasAlive=p.alive;let f=0;if(p.cr>.5&&p.slide<=0)f|=F.cr;if(!p.sprint)f|=F.aim;if(p.slide>0)f|=F.sl;if(!p.gr)f|=F.air;if(g.tor?.on)f|=F.tor;if(wp.st==='reload')f|=F.rel;if(p.veh)f|=F.veh;return pack(20,w=>{w.v(p.p);w.u16(ang(p.yaw+Math.PI/2)*65536);w.i8((p.pitch+p.recP)*80);w.u8(f);w.u8(p.alive?Math.max(1,p.hp):0);w.u8(Math.max(0,ORDER.indexOf(wp.cur)));w.u8(this.life);w.u16(g.arena.you.pts/5);w.u8(p.armor||0)})}
  bots(){const L=this.g.ai.list.filter(e=>e.alive&&!e.net&&e.prof);return pack(L.length*12,w=>{for(const e of L){const a=e.an||{};let f=0;if(a.crouch)f|=F.cr;if(a.aim)f|=F.aim;if(a.slide)f|=F.sl;if(a.air)f|=F.air;if(e.torch)f|=F.tor;if(e.s.act?.n==='reload')f|=F.rel;w.u8(e.prof.pid);w.i16(e.p.x*S1);w.i16((e.p.y+e.hop)*S1);w.i16(e.p.z*S1);w.u8(ang(e.yaw)*256);w.i8(e.aimPitch*80);w.u8(f);w.u8(clamp(Math.ceil(e.hp/e.max*100),1,100));w.u8(e.nl||(e.nl=e.prof.nl=((e.prof.nl||0)%250)+1))}})}
  shot(by,end){if(!this.ready)return;const i=this.idOf(by);if(i>=0&&this.shots.length<30)this.shots.push([i,end])}
  shot_(){const l=this.shots;if(!l.length)return'';const s=pack(l.length*7,w=>{for(const[i,e]of l){w.u8(i);w.v(e)}});l.length=0;return s}
  // dodatkowy bot do pary, gdy ludzi jest nieparzysta liczba
  extra(){const c=this.cfg,a=this.g.arena,i=c.P.length,N_=NAMES.filter(n=>!c.P.some(p=>p[0]===n));c.P.push([pick(N_),i,'rifle',0]);const b=this.mk(c.P[i],i);b.ob=0;this.pf[i]=b;a.bots.push(b);this.L.send(['go',{...c,late:1}]);return b}
  zones(){const md=this.g.arena.md;if(md?.zs_)return md.n?md.zs_():0;if(md?.duel)return['d',md.n,{buy:0,live:1,post:2}[md.ph],Math.round(Math.max(0,md.t)*10)];const z=md?.z;return z?z.map(z=>[Math.round(z.v*100),z.own]):0}
  zone(i){if(!this.guest||!this.zs||typeof this.zs[0]==='string')return null;const z=this.zs[i];if(!z)return null;const sw=this.myT===1;return[(sw?-1:1)*num(z[0],-100,100)/100,z[1]===0||z[1]===1?sw?1-z[1]:z[1]:-1]}
  // --- cudze migawki ---
  snap(q,s){const c=this.cfg,g=this.g,t=s[0],h=c.P.findIndex(p=>p[3]===q.id);if(h<0||!g.arena)return;
    if(typeof s[1]==='string'){const r=open(s[1]);if(r.left>=16){const p=r.v(),yaw=r.u16()/65536*TAU,pit=r.i8()/80,fl=r.u8(),hp=r.u8(),gun=ORDER[r.u8()]||'rifle',life=r.u8(),pts=r.u16()*5,pr=this.pf[h];if(pr){pr.pts=pts;if(hp>0){const e=this.keep(pr,p,life);if(e){e.hp=hp;e.arm(gun);if(e.veh)this.V.check(e,fl&F.veh);if(!e.veh)e.push(t,{p,yaw,pit,fl})}}else if(pr.e?.alive&&(pr.dt=(pr.dt||0)+1)>20)this.bye(pr.e);if(hp>0)pr.dt=0}}}
    if(this.guest&&q.id===this.hostId){if(typeof s[2]==='string'){const r=open(s[2]),seen=new Set();while(r.left>=12){const i=r.u8(),p=r.v(),yaw=r.u8()/256*TAU,pit=r.i8()/80,fl=r.u8(),hp=r.u8(),life=r.u8(),pr=this.pf[i];if(!pr||pr.hu)continue;seen.add(i);const e=this.keep(pr,p,life);if(e){e.hp=hp;e.push(t,{p,yaw,pit,fl})}}for(const pr of Object.values(this.pf))if(!pr.hu&&pr.e?.alive&&!seen.has(pr.pid)){if((pr.dt=(pr.dt||0)+1)>24)this.bye(pr.e)}else pr.dt=0}if(Array.isArray(s[4]))this.zs=s[4]}
    if(typeof s[5]==='string'&&s[5])this.V.in_(q,s[5],t);
    if(typeof s[3]==='string'&&s[3]){const r=open(s[3]);while(r.left>=7){const i=r.u8(),e=r.v();if(i===h||q.id===this.hostId&&!c.P[i]?.[3])this.flash(this.pf[i]?.e,e)}}}
  // kukła dla tego życia; nowe życie to nowa postać
  keep(pr,p,life){let e=pr.e;if(e?.alive&&e.life===life)return e;if(!e?.alive&&pr.dead===life&&performance.now()-(pr.dT||0)<1500)return null;if(e?.alive)this.bye(e);e=new Puppet(this,pr,p,life);this.g.arena?.md?.bo?.look(e);this.g.ai.list.push(e);pr.e=pr.le=e;return e}
  // błysk, huk i smuga cudzego strzału
  flash(e,end){if(!e?.alive)return;if(e.veh){this.V.flash(e,end);return}const w=this.g.w,k=e.gun||e.kind,fp=e.fpv?.on?e.fpv:null,mz=fp?fp.muzzle():e.s.muzzle(V()),d=end.clone().sub(mz),l=d.length()||1;d.multiplyScalar(1/l);e.shotT=w.time;e.s.recoil(k==='shotgun'||k==='sniper'?1.5:.62);if(l>400)return;if(fp)fp.shot();else w.fx?.muzzle(mz,d,k==='shotgun'?1.4:.95,false);w.audio?.shot(WEAPONS[k==='smg'&&!e.prof.hu?'pistol':k]||WEAPONS.rifle,mz);w.fx?.tracer(mz,end,1);const me=this.g.pl,cp=me.eye.clone().sub(mz),tt=cp.dot(d);if(e.team!==me.team&&tt>0&&tt<l+2&&cp.addScaledVector(d,-tt).length()<1.4)w.audio?.whiz(me.eye.clone().addScaledVector(d,-.5));
    if(end.distanceTo(me.eye)<32){const h=w.ray(end.clone().addScaledVector(d,-.3),d,.7,GRP.qSolid);if(h&&h.data.t!=='glass'){const mat=h.data.t==='p'?h.data.p.mat.snd:h.data.t==='prop'?h.data.o.mat:'stone';w.fx?.impact(h,mat,d);if(end.distanceTo(me.eye)<12)w.audio?.hitMat(h.point,mat)}}}

  // ================= zdarzenia =================
  // obrażenia dla cudzej postaci: liczy je jej właściciel
  harm(e,d,o){if(!e.alive||e.prof.team===undefined)return;const by=this.idOf(o.by);if(by<0&&!this.host)return;if(e.prof.hu&&o.boom)d*=.55;if(o.by?.net===undefined&&o.by?.alive&&this.g.arena?.md?.bo?.has('wampir'))o.by.hp=Math.min(o.by.max,o.by.hp+Math.min(d,60)*.5);const b=o.dir||V(1,0,0);this.L.send(['h',e.prof.pid,Math.round(d*10)/10,by,(o.head?1:0)|(o.boom?2:0)|(o.melee?4:0)|(o.heavy?8:0)|(o.wb?16:0)|(o.dot?32:0)|(o.crew?64:0),Math.round(b.x*100),Math.round(b.z*100),o.boom?+(+o.boom).toFixed(2):0,...(o.vk||o.by?.veh||o.by==='player'&&this.g.pl.veh?[o.vk||(o.by==='player'?this.g.pl:o.by).veh?.k||0]:[])])}
  // czyjaś śmierć: rozsyła ją właściciel postaci
  death(pid,o){if(!this.ready)return;const by=this.idOf(o.by),d=o.dir||V(1,0,0);this.L.send(['k',pid,by,(o.part==='head'?1:0)|(o.boom?2:0)|(o.melee?4:0)|(o.crush?8:0)|(o.heavy?16:0),Math.round(d.x*100),Math.round(d.z*100),o.boom?+(+o.boom).toFixed(2):0,typeof o.vk==='string'?o.vk:0,pid===this.pid?this.life:this.pf[pid]?.nl||0])}
  killed(e,o){if(this.ready&&!e.net)this.death(e.prof.pid,o)}
  died(kind){const p=this.g.pl,h=this.lh||{};this.death(this.pid,{by:p.killer,part:h.head?'head':'torso',boom:kind==='boom'?.8:0,melee:h.melee,crush:kind==='crush'||kind==='fall',dir:h.dir,vk:p.kvk||h.vk});this.lh=null}
  assist(q,d,v){if(q.hu)this.L.send(['as',q.pid,Math.round(d),v.name])}
  score(){const a=this.g.arena;if(!a)return;const r=[a.you,...a.bots].map(x=>[x.pid,x.kills,x.ass,x.deaths,x.pts,x.ob||0,x.str||0]);this.L.send(['S',Math.round(a.time*10)/10,a.team[0],a.team[1],r])}
  end(){this.score();this.L.send(['e'])}
  ev(q,e){if(!Array.isArray(e))return;const k=e[0],g=this.g;
    if(k==='go'){if(q.id===this.hostOf&&!(this.on&&this.cfg?.mid===e[1]?.mid&&this.role==='guest'))this.follow(q,e[1]);else if(this.guest&&q.id===this.hostId&&Array.isArray(e[1]?.P)){const i=e[1].P.findIndex(p=>p?.[3]===this.L.me);if(i>=0&&i!==this.pid)this.follow(q,e[1]);else if(i>=0)this.update(e[1].P)}return}
    if(k==='rd'){if(this.role==='host'&&this.on&&e[1]===this.cfg.mid){this.rd.add(q.id);const T_=performance.now();if(this.ready&&T_-(q.rdT||-1e9)>2500){q.rdT=T_;this.L.send(['st',this.cfg.mid,this.places()]);this.full();this.score();const md=g.arena?.md;if(md?.duel&&md.n)this.L.send(md.pack(1));md?.full?.()}}return}
    if(k==='st'){if(this.role==='guest'&&this.on&&q.id===this.hostId&&e[1]===this.cfg.mid&&!this.st_)this.st_=Array.isArray(e[2])?e[2]:[];return}
    if(k==='bye'){if(q.id===this.hostOf||q.id===this.hostId)this.lost('Gospodarz zakończył mecz');return}
    if(!this.on||!this.cfg)return;if(!this.ready){if(this.st_&&this.box.length<4000)this.box.push([q,e]);return}
    const h=this.cfg.P.findIndex(p=>p[3]===q.id);if(h<0||!g.arena)return;const w=g.w,mineBy=b=>b===h||q.id===this.hostId;if(k.length===2&&k[0]==='v'){this.V.ev(h,q,e);return}if(/^[BT][A-Za-z]$/.test(k)){g.arena.md?.net?.(k,e,h,q.id===this.hostId);return}
    if(k==='h')this.hit(h,e,mineBy);else if(k==='k')this.kill(h,e);else if(k==='c')this.cellsIn(e[1]);else if(k==='p')this.rx(()=>{for(const i of e[1]){const p=w.props[i];if(!p?.alive||p.ni!==i)continue;if(p.o.lamp){p.o.lamp.on=true;w.lampOff(p.o.lamp)}else w.breakProp(p,this.boomP)}});else if(k==='g')this.rx(()=>{for(const i of e[1]){const p=w.panes[i];if(p?.on)w.breakGlass(p,null,null,e[1].length>8)}});
    else if(k==='q')this.rx(()=>w.frail.sync(e[1].filter(Number.isInteger)));else if(k==='w')this.rx(()=>{const t=w.frail.tw[e[1]];if(t)w.frail.topple(t,num(e[2],-9,9),this.ent(h)||null,1)});
    else if(k==='d')this.rx(()=>{const d=w.doors[e[1]];if(!d||d.broken)return;const o=Math.abs(d.to)>.2;d.to=num(e[2],-2,2);w.audio?.door(V(d.x,d.y+1,d.z),d.mat,o);w.doorVox(d)});
    else if(k==='b'&&EXPLOSIONS[e[1]]&&mineBy(e[5])){const p=V(num(e[2],-600,600),num(e[3],-60,300),num(e[4],-600,600));this.boomP=p;this.boomT=w.time;this.nadeOff(p);if(e[1]==='shell')g.veh?.shellOff(p);if(e[1]==='c4'&&g.arena.mode==='bomb'&&this.guest&&g.pl.alive){const E=EXPLOSIONS.c4,d=g.pl.eye.distanceTo(p);if(d<E.r)g.pl.hurt(E.dmg*(1-d/E.r)*1.5*(w.sees(p,g.pl.eye)?1:.28),null,'boom',null)}this.rx(()=>w.explode(p,e[1],this.ent(e[5])||null))}
    else if(k==='n'&&(e[1]==='flash'||e[1]==='smk')&&mineBy(e[5])){const p=V(num(e[2],-600,600),num(e[3],-60,300),num(e[4],-600,600));this.nadeOff(p);g.gr[e[1]](p,this.ent(e[5])||null)}
    else if(k==='t'&&['frag','rocket','gl'].includes(e[1])&&mineBy(e[8])){const by=this.ent(e[8]);if(by&&by!=='player')this.rx(()=>{g.wp.projectile(V(...e.slice(2,5).map(v=>num(v,-600,600))),V(...e.slice(5,8).map(v=>num(v,-200,200))),e[1],{by,gh:1,nk:e[9]||undefined,fuse:99});if(by.veh)g.wp.nades[g.wp.nades.length-1].ign=by.veh})}
    else if(k==='m'&&q.id===this.hostId){const p=w.props[e[1]];if(p?.alive&&p.dyn&&e.length===9){const v=e.slice(2).map(x=>num(x,-600,600));p.body.setTranslation({x:v[0],y:v[1],z:v[2]},false);p.body.setRotation({x:v[3],y:v[4],z:v[5],w:v[6]},false);p.body.setLinvel({x:0,y:0,z:0},false);p.x=v[0];p.y=v[1];p.z=v[2];w.setProp(p);w.rend.shSoon=true}}
    else if(q.id===this.hostId){if(k==='S')this.scoreIn(e);else if(k==='D'){const md=g.arena.md;if(md?.duel&&!(e[4]&&md.n))md.round(e,i=>this.prof(i))}else if(k==='DS'){if(g.arena.md?.duel)g.arena.md.won(e,i=>this.prof(i))}else if(k==='e'){this.fin=1}else if(k==='as'){if(e[1]===this.pid)g.tricks.assist(num(e[2],1,200),String(e[3]).slice(0,14))}}}
  hit(h,e,ok){const[,pid,d0,by,fl,dx,dz,bp,vk_]=e,vk=typeof vk_==='string'&&/^[a-z]{2,8}$/.test(vk_)?vk_:undefined,g=this.g,d=num(d0,0,400),src=by<0?null:this.ent(by);if(by>=0?!ok(by)||!src:!ok(-1)||h)return;const dir=V(dx/100||.01,.05,dz/100).normalize(),from=src?src==='player'?g.pl.p:src.p:g.pl.p.clone().addScaledVector(dir,-3);
    if(pid===this.pid){if(this.prof(by)?.team===0&&by!==this.pid)return;this.lh={head:fl&1,melee:fl&4,dir,vk};if(g.pl.veh){if(fl&64)g.veh.meHit(g.pl.veh,d,src,from);return}g.pl.kvk=vk||null;g.pl.hurt(d,from,fl&2?'boom':fl&32?'dot':'gun',src,!!(fl&1));if(fl&2&&g.pl.alive){g.pl.v.addScaledVector(dir,5*num(bp,0,1.2));g.pl.v.y+=2*num(bp,0,1.2);g.pl.gr=false}return}
    if(!this.host)return;const t=this.pf[pid],x=t?.e;if(!x?.alive||x.net||t.team===this.prof(by)?.team)return;if(x.veh){if(fl&64)g.veh.crewHit(x.veh,d,fl&1?'head':'torso',{by:src,si:x.seat,raw:1,dir,from,boom:fl&2?num(bp,.1,1.2):0,vk});return}x.hurt(d,{by:src,part:fl&1?'head':'torso',dir,from,boom:fl&2?num(bp,.1,1.2):0,melee:fl&4?1:0,heavy:!!(fl&8),wb:fl&16?1:0,point:x.eye(),dot:1,vk});if(!(fl&34)&&g.arena.md?.bo?.has('lod'))x.cold=1.5}
  kill(h,e){const[,pid,by,fl,dx,dz,bp,vk,lf]=e,g=this.g,a=g.arena,pr=this.pf[pid];if(!pr||!(pid===h||this.cfg.P[h][3]===this.hostId&&!pr.hu))return;const cur=pr.e,old=lf>0&&!!cur?.alive&&cur.life!==lf,x=old?null:cur,b=by>=0?this.ent(by):null,me=b==='player',dir=V(dx/100||.01,.1,dz/100).normalize(),L=me&&x?.lo||{},o={...L,by:b,part:fl&1?'head':'torso',dir,boom:fl&2?num(bp,.1,1.2)||.5:0,melee:fl&4?1:0,crush:fl&8?1:0,heavy:!!(fl&16),vk:typeof vk==='string'&&/^[a-z]{2,8}$/.test(vk)?vk:undefined,from:null};
    if(me){g.ui.hit(true,!!(fl&1));g.audio.hit(true,!!(fl&1))}if(x?.alive){if(x.veh)g.veh.toss(x);pr.dead=x.life;x.hp=0;x.die(o)}else a.killed({prof:pr,p:(pr.le?.p||g.pl.p).clone(),dl:null,s:{},net:1},o);pr.e=old?cur:null;if(lf>0)pr.dead=lf;pr.dT=performance.now()}
  scoreIn(e){const a=this.g.arena;if(!a||a.done)return;a.time=num(e[1],0,4000);const s=[num(e[2],0,999),num(e[3],0,999)];if(!a.ffa)a.team=this.myT?[s[1],s[0]]:s;for(const r of e[4]||[]){const p=this.prof(r[0]);if(!p)continue;p.kills=num(r[1],0,999);p.ass=num(r[2],0,999);p.deaths=Math.max(p.me?p.deaths:0,num(r[3],0,999));if(!p.me){p.pts=num(r[4],0,1e5);p.str=num(r[6],0,999)}p.ob=num(r[5],0,999)}}
  update(P){for(const id of[...this.L.need])if(!P.some(p=>p?.[3]===id))this.L.need.delete(id);P.forEach((p,i)=>{if(i===this.pid||!Array.isArray(p)||!KIND[p[2]])return;const c=this.cfg.P[i],b=this.pf[i];p[0]=String(p[0]).slice(0,14);if(!b){this.cfg.P[i]=p;const n=this.pf[i]=this.mk(p,i);this.g.arena?.bots.push(n);return}if(c[3]!==p[3]){this.bye(b.e);b.e=null;b.dead=undefined;b.name=p[0];b.w=p[3]||0;b.hu=p[3]?1:0;this.cfg.P[i]=p;const a=this.g.arena;if(a&&!this.cfg.b){if(!p[3])a.bots=a.bots.filter(x=>x!==b);else if(!a.bots.includes(b))a.bots.push(b)}}});for(const p of this.cfg.P)if(p[3]&&p[3]!==this.L.me&&!this.L.need.has(p[3]))this.L.add(p[3])}
  // zaległe zdarzenia z czasu wczytywania
  drain(){const b=this.box;this.box=[];for(const[q,e]of b)this.ev(q,e)}

  // ================= zniszczenia =================
  rx(f){const o=this.rx_;this.rx_=1;try{f()}finally{this.rx_=o}}
  changed(p){this.dirty.add(p)}
  prop(p){if(!this.rx_&&this.ready&&p.ni!==undefined)this.L.send(['p',[p.ni]])}
  pane(g){if(!this.rx_&&this.ready)(this.gl??=(setTimeout(()=>{const l=this.gl;this.gl=null;if(l&&this.on)for(let i=0;i<l.length;i+=150)this.L.send(['g',l.slice(i,i+150)])},40),[])).push(g.i)}
  sol(i){if(!this.rx_&&this.ready)(this.sl??=(setTimeout(()=>{const l=this.sl;this.sl=null;if(l&&this.on)this.L.send(['q',l])},40),[])).push(i)}
  tower(i,an){if(!this.rx_&&this.ready)this.L.send(['w',i,+an.toFixed(3)])}
  door(d){if(!this.rx_&&this.ready)this.L.send(['d',this.g.w.doors.indexOf(d),+d.to.toFixed(2)])}
  boom(p,type,by){if(this.rx_||!this.ready)return;if(type==='mini'&&this.host&&by!=='player'&&!Object.values(this.pf).some(x=>x.hu&&x.e&&x.e.p.distanceTo(p)<16))return;const r=v=>+v.toFixed(2);this.L.send(['b',type,r(p.x),r(p.y),r(p.z),this.idOf(by)<0?this.host?0:this.pid:this.idOf(by)])}
  nade(p,v,type,by,nk){if(this.rx_||!this.ready)return;const i=this.idOf(by);if(i<0)return;const r=v=>+v.toFixed(2);this.L.send(['t',type,r(p.x),r(p.y),r(p.z),r(v.x),r(v.y),r(v.z),i,nk||0])}
  pop(k,p,by){if(!this.ready)return;const r=v=>+v.toFixed(2);this.L.send(['n',k,r(p.x),r(p.y),r(p.z),Math.max(0,this.idOf(by))])}
  nadeOff(p){const wp=this.g.wp;let b=null,bd=7;for(const n of wp.nades)if(n.gh){const d=n.m.position.distanceTo(p);if(d<bd){bd=d;b=n}}if(b)b.end=1}
  // mebel, który się potoczył i stanął: gospodarz podaje miejsce
  rest(p){if(!this.host||!this.ready||p.ni===undefined)return;const t=p.body.translation(),r=p.body.rotation(),o=p.np||p.home;if(Math.hypot(t.x-o.x,t.y-o.y,t.z-o.z)<.15)return;p.np=V(t.x,t.y,t.z);this.L.send(['m',p.ni,...[t.x,t.y,t.z].map(v=>+v.toFixed(2)),...[r.x,r.y,r.z,r.w].map(v=>+v.toFixed(3))])}
  known(p){let k=this.kn.get(p.id);if(!k)this.kn.set(p.id,k=new Uint8Array(p.cells.length));return k}
  // co 100 ms: ubytki, o których druga strona jeszcze nie wie. Walący się dom każdy liczy sam, a resztę wyrównujemy po opadnięciu gruzu
  cells(){if(!this.dirty.size||(this.ct=(this.ct||0)+1)%2)return;const T=this.g.w.time,o=[];let b=0;for(const p of this.dirty){if(!p.cells){this.dirty.delete(p);continue}if(p.house?.raze){p.house.rzT??=T;if(T-p.house.rzT<4.5)continue}const k=this.known(p),l=[];for(const c of p.cells)if(!c.on&&!k[c.i]){k[c.i]=1;l.push(c.i)}this.dirty.delete(p);if(l.length){o.push([p.id,l]);b+=4+Math.min(l.length*2,p.cells.length/8);if(b>4000)break}}if(o.length)this.sendCells(o)}
  sendCells(o){let q=[],b=0;const w=this.g.w,go=()=>{if(!q.length)return;this.L.send(['c',pack(b,w_=>{for(const[id,l,n]of q){w_.u16(id);const bits=l.length*2>Math.ceil(n/8);w_.u16(bits?n|32768:l.length);if(bits){const u=new Uint8Array(Math.ceil(n/8));for(const i of l)u[i>>3]|=1<<(i&7);u.forEach(w_.u8)}else l.forEach(w_.u16)}})]);q=[];b=0};for(const[id,l]of o){const n=w.panels[id].cells.length,z=4+Math.min(l.length*2,Math.ceil(n/8));if(b+z>1300)go();q.push([id,l,n]);b+=z}go()}
  cellsIn(s){const w=this.g.w,r=open(s),bp=this.boomP&&w.time-this.boomT<.6?this.boomP:null;this.rx(()=>{while(r.left>=4){const p=w.panels[r.u16()],n=r.u16(),l=[];if(n&32768){const N=n&32767;for(let i=0;i<N;i+=8){const b=r.u8();for(let j=0;j<8;j++)if(b&1<<j)l.push(i+j)}}else for(let i=0;i<n;i++)l.push(r.u16());if(!p)continue;p.fracture();const k=this.known(p),out=[];for(const i of l){const c=p.cells[i];if(!c)continue;k[i]=1;if(c.on){c.on=false;c.dir=null;c.pow=.6;out.push(c)}}if(out.length){p.removed(out);const near=bp&&Math.hypot(p.cx-bp.x,p.cz-bp.z)<9;w.spawnCells(p,out,near?1:.5,near?bp:undefined);if(out.length<8&&!near){const c=p.world(out[0].u,out[0].v,0);if(c.distanceTo(this.g.pl.eye)<14)w.audio?.debris(c,p.mat.snd,.3)}}}})}

  // ================= rozłączenia i koniec =================
  watch(){const now=performance.now(),c=this.cfg;if(!c||this.g.arena?.done)return;if(this.guest){if(this.L.peers.get(this.hostId)?.d?.g)this.ng=0;else if((this.ng=(this.ng||0)+1)>40){this.lost('Gospodarz zakończył mecz');return}}for(const p of c.P){const id=p[3];if(!id||id===this.L.me)continue;const q=this.L.peers.get(id);if(!q)continue;const s=now-(q.rx||now);if(!q.rx)continue;if(this.guest&&id===this.hostId||this.host){if(s>2500&&!q.w){q.w=1;this.g.ui.toast(`Czekam na połączenie: ${this.nameOf(id)}`)}else if(s<800)q.w=0;if(s>20000){if(this.host)this.gone(id);else this.lost('Połączenie z gospodarzem przerwane');return}}}}
  kick(id){this.L.need.delete(id);const c=this.cfg;if(!c)return;const i=c.P.findIndex(p=>p[3]===id);if(i<0)return;c.P[i][3]=0;const b=this.pf?.[i];if(b){this.bye(b.e);b.e=null;b.hu=0;b.w=0;b.t=1.5}}
  gone(id){if(this.on){if(this.role==='guest'&&id===this.hostId){this.lost('Gospodarz wyszedł z gry');return}const c=this.cfg,i=c.P.findIndex(p=>p[3]===id);if(i>0&&this.role==='host'){const n=c.P[i][0];if(this.ready)this.g.arena?.md?.quit?.(this.pf[i]);this.kick(id);if(this.ready){const a=this.g.arena;if(a&&!a.done){if(!c.b){a.bots=a.bots.filter(b=>b.pid!==i)}this.L.send(['go',{...c,late:1}]);this.g.ui.toast(c.b?`${n} wyszedł, zastępuje go bot`:`${n} wyszedł z gry`);if(!c.b&&!c.P.some((p,j)=>j&&p[3])){this.fin=1;a.time=0;if(a.md?.duel)a.md.over=1}}}}}if(id===this.hostOf&&!this.on)this.quitJoin()}
  lost(t){const g=this.g,on=this.on;this.quitJoin();this.stop();if(!on)return;if(g.busy){this.msg=t;return}if(g.state==='play'||g.state==='pause')g.toMenu(1);g.ui.show('net');this.note=t;this.people()}
  // koniec meczu: łącze zostaje, żeby można było zagrać jeszcze raz
  stop(){this.awake(0);if(!this.on)return;this.on=false;this.ready=false;if(this.g.w)this.g.w.net=null;const s=this.g.set;if(this.bak){Object.assign(s,this.bak);this.bak=this.g.bak=null}if(this.hosting)this.say()}
  // wyjście w trakcie meczu
  quit(){if(!this.on)return;const h=this.role==='host';if(h)this.L.send(['bye']);this.L.flush({s:null});this.stop();if(h){const n=this.L.need;this.unhost();setTimeout(()=>{if(!this.on&&this.L.need===n)this.L.need=new Set()},3000)}else{this.quitJoin();this.L.need=new Set()}}
}
