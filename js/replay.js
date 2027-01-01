// Powtórka najlepszej akcji: gra stale pamięta ostatnie sekundy, a po meczu odtwarza serię zabójstw, która dała najwięcej punktów.
// Zapisywane są pozy postaci, kamera gracza, broń w rękach, strzały i dźwięki. Zniszczenia mapy nie cofają się w czasie.
import {WEAPONS} from './config.js';
import * as THREE from 'three';
import {Soldier} from './soldier.js';
import {topAt} from './przeskok.js';
import {FITS} from './career.js';
import {U} from './render.js';
import {clamp,angDiff,lerp,esc} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i);
const HZ=30,KEEP=14,GAP=5,PRE=2.4,POST=1.1,LONG=9.5,N=12;
const FX=['muzzle','tracer','line','blood','explosion','sparks'],SND=['shot','explosion','hit'],GUNS=new Set(Object.keys(WEAPONS).filter(k=>k!=='bazooka'&&k!=='launcher'));
const cl=x=>x?.isVector3?x.clone():x;
export class Replay{
  constructor(g){this.g=g;this.clear();for(const n of SND){const a=g.audio,f=a[n].bind(a);a[n]=(...q)=>{this.note('a',n,q);return f(...q)}}
    const sk=()=>{if(this.play&&performance.now()-this.at>700)this.stop()};$('rpx').addEventListener('click',sk);addEventListener('keydown',e=>{if(['Space','Enter','Escape'].includes(e.code)&&this.play){e.preventDefault();sk()}})}
  clear(){if(this.play){for(const s of this.gh.values())s.remove(this.g.w);this.gh.clear();$('rep').hidden=true;$('scope').hidden=true;document.body.classList.remove('rep','scoped')}this.fr=[];this.ev=[];this.ks=new Map();this.info=new Map();this.best=null;this.acc=0;this.play=false;this.dp=0}
  // efekty nowej mapy: zapis tylko wywołań z zewnątrz, bez tych, które efekt robi sam w środku
  world(w){this.clear();const x=w.fx;for(const n of FX){const f=x[n].bind(x);x[n]=(...q)=>{this.note('f',n,q);this.dp++;try{return f(...q)}finally{this.dp--}}}}
  note(o,n,q){if(this.dp||this.play||!this.on)return;this.ev.push({t:this.g.w.time,o,n,a:q.map(cl)})}
  get on(){const g=this.g;return!!g.arena&&g.state==='play'&&g.set.replay!==false}
  // --- zapis ---
  rec(dt){if(!this.on)return;const g=this.g,w=g.w,T=w.time;for(const c of this.ks.values())if(c.due&&T>=c.due){c.due=0;this.keep(c)}if((this.acc+=dt)<1/HZ)return;this.acc=Math.min(this.acc-1/HZ,1/HZ);
    const pl=g.pl,L=g.ai.list,id=[0],A=new Float32Array((L.length+1)*N),c=g.rend.cam,p=c.position,q=c.quaternion,yf=pl.yaw+Math.PI/2,sp=Math.hypot(pl.v.x,pl.v.z);
    A.set([pl.p.x,pl.p.y,pl.p.z,yf,sp,sp>.3?angDiff(yf,Math.atan2(-pl.v.z,pl.v.x)):0,pl.cr>.5?1:0,pl.sprint?0:1,pl.pitch,pl.gr?0:1,pl.mant?3:pl.slide>0?1:pl.pr>.5?2:0,pl.alive?pl.veh?2:1:0],0);let k=1;
    for(const e of L){if(e.s.gone)continue;if(!this.info.has(e.id))this.info.set(e.id,{kind:e.kind,team:e.s.team,look:e.s.look,name:e.name});const a=e.an||{};id.push(e.id);A.set([e.p.x,e.p.y+(e.hop||0),e.p.z,e.yaw,a.speed||0,a.dir||0,a.crouch?1:0,a.aim||0,a.pitch||0,a.air?1:0,a.vlt?3:a.slide?1:a.prone?2:0,e.alive?e.veh?2:1:0],k++*N)}
    const vh=[],kd=[g.wp.cur];for(const e of L)if(!e.s.gone)kd.push(e.kind);for(const v of g.veh.list)if(!v.gone)vh.push(v,...v.root.position.toArray(),...v.root.quaternion.toArray());
    this.fr.push({t:T,id,A,kd,vh,cam:[p.x,p.y,p.z,q.x,q.y,q.z,q.w,c.fov],sc:g.wp.scoped?g.wp.d.scope:0,uv:U.uVM.value,vm:pl.alive&&!pl.veh?this.tree():null,cur:g.wp.cur});
    const old=T-KEEP;while(this.fr.length&&this.fr[0].t<old)this.fr.shift();let i=0;while(i<this.ev.length&&this.ev[i].t<old)i++;if(i)this.ev.splice(0,i)}
  // broń i dłonie gracza: przekształcenia wszystkich węzłów pod kamerą
  tree(){const n=[];this.g.wp.root.traverse(o=>n.push(o));const M=new Float32Array(n.length*8);n.forEach((o,i)=>{const p=o.position,q=o.quaternion;M.set([p.x,p.y,p.z,q.x,q.y,q.z,q.w,o.visible?1:0],i*8)});return{n,M}}
  // --- ocena: seria zabójstw jednej osoby z przerwami do 5 sekund ---
  kill(by,e,pts,tags,o){if(!this.on||o.tur||o.st||o.vk||o.wreck||o.ram||this.g.w.xw?.st)return;const me=by==='player',pr=me?this.g.arena.you:by?.prof;if(!pr||me&&this.g.pl.veh||by?.veh)return;const T=this.g.w.time;let c=this.ks.get(pr);if(!c||T-c.tl>GAP){c={pr,me,pts:0,ks:[]};this.ks.set(pr,c)}c.by=me?0:by.id;c.ks.push({t:T,by:me?0:by.id,pts,tags,name:e.prof.name,id:e.id,head:o.part==='head',boom:!!o.boom});c.pts+=pts;c.tl=T;c.due=T+POST}
  keep(c){if(this.best&&c.pts<=this.best.pts)return;const t0=Math.max(c.ks[0].t-PRE,c.tl-LONG),t1=c.tl+POST+.1,fr=this.fr.filter(f=>f.t>=t0&&f.t<=t1),b0=c.ks[0].by;while(fr.length&&!this.live(fr[0],b0))fr.shift();if(fr.length<20)return;this.best={pts:c.pts,pr:c.pr,me:c.me,by:c.by,ks:c.ks.map(k=>({...k})),fr,ev:this.ev.filter(e=>e.t>=fr[0].t&&e.t<=t1)}}
  live(f,id){const i=f.id.indexOf(id);return i>=0&&f.A[i*N+11]===1}
  // bohater ma swój numer do najbliższego zabójstwa; po odrodzeniu bot dostaje nowy
  who(T){const b=this.best;if(b.me)return 0;return(b.ks.find(k=>k.t>=T-.4)||b.ks[b.ks.length-1]).by}
  // --- odtwarzanie ---
  start(done){for(const c of this.ks.values())if(c.due){c.due=0;this.keep(c)}const b=this.best,g=this.g;if(!b||g.set.replay===false)return false;this.play=true;this.done=done;this.at=performance.now();this.T=b.fr[0].t;this.i=0;this.ei=0;this.ki=0;this.gh=new Map();this.rate=1;this.sum=0;this.keepT=this.tree();this.cp=null;this.fpOn=0;this.sc=0;this.pri=new Set(b.ks.flatMap(k=>[k.by,k.id]));if(!b.me)this.own();
    
    g.state='replay';g.in.active=false;g.in.reset();g.in.unlock();g.ai.clear();g.audio.beat(0);g.slow=1;document.body.classList.remove('scoped','spec','mis','inveh');document.body.classList.add('rep');g.ui.show(null);$('rep').hidden=false;$('rpn').textContent=b.me?'Ty':b.pr.name;$('rep').className=b.me?'me':b.pr.team===0?'al':'en';$('rpk').innerHTML='';$('rps').textContent='';g.wp.root.visible=false;g.rend.fr=0;g.rend.hurt=0;this.apply(0);return true}
  stop(){if(!this.play)return;this.play=false;const g=this.g;for(const s of this.gh.values())s.remove(g.w);this.gh.clear();g.eyes.end();this.put(this.keepT);g.wp.root.visible=false;$('scope').hidden=true;$('rep').hidden=true;document.body.classList.remove('rep','scoped');g.rend.fr=0;const d=this.done;this.done=null;this.best=null;this.fr=[];this.ev=[];d?.()}
  put(m){const M=m.M;m.n.forEach((o,i)=>{const j=i*8;o.position.set(M[j],M[j+1],M[j+2]);o.quaternion.set(M[j+3],M[j+4],M[j+5],M[j+6]);o.visible=!!M[j+7]})}
  mix(a,b,f){const M=a.M,W=b&&b.n.length===a.n.length&&b.n[a.n.length-1]===a.n[a.n.length-1]?b.M:M;a.n.forEach((o,i)=>{const j=i*8;o.position.set(lerp(M[j],W[j],f),lerp(M[j+1],W[j+1],f),lerp(M[j+2],W[j+2],f));_q.set(M[j+3],M[j+4],M[j+5],M[j+6]);o.quaternion.copy(_q);if(W!==M)o.quaternion.slerp(_r.set(W[j+3],W[j+4],W[j+5],W[j+6]),f);o.visible=!!M[j+7]})}
  update(dt){const b=this.best,F=b.fr;let r=1;for(const k of b.ks)if(this.T>k.t-.10&&this.T<k.t+.34)r=.34;this.rate+=(r-this.rate)*Math.min(1,dt*14);this.T+=dt*this.rate;while(this.i<F.length-2&&F[this.i+1].t<=this.T)this.i++;if(this.T>=F[F.length-1].t){this.stop();return}this.apply(dt*this.rate)}
  apply(dt){const g=this.g,w=g.w,b=this.best,F=b.fr,f=F[this.i],h=F[this.i+1],k=clamp((this.T-f.t)/Math.max(.001,h.t-f.t)),c=g.rend.cam,S=new Set(),by=this.by=this.who(this.T),star=f.id.indexOf(by),sx=star<0?f.cam[0]:f.A[star*N],sz=star<0?f.cam[2]:f.A[star*N+2];
    f.id.forEach((id,i)=>{const o=i*N,A=f.A,st=A[o+11];if(id===0&&b.me)return;let s=this.gh.get(id);if(s?.dead&&st===1){s.remove(w);this.gh.delete(id);s=null}/* ten sam gracz wrócił po odrodzeniu */if(!s){if(st!==1||Math.hypot(A[o]-sx,A[o+2]-sz)>75||this.gh.size>=34&&!this.pri.has(id))return;const q=id===0?{kind:GUNS.has(f.cur)?f.cur:'rifle',team:g.pl.team===1?1:0,look:FITS[this.g?.car?.v.on]?.post||'face'}:this.info.get(id);if(!q)return;s=new Soldier(w.scene,q.kind,q.team,q.look);s.gy=A[o+1];s.setGround(p=>{const y=s.root.rotation.y,c=Math.cos(y),n=Math.sin(y),R=s.root.position;return w.nav.hAt(R.x+p.x*c+p.z*n,R.z-p.x*n+p.z*c,s.gy)-s.gy});this.gh.set(id,s)}S.add(id);{const q=f.kd[i];if(!s.dead&&s.kind!==q&&GUNS.has(q))s.arm(q)}
      const j=h.id.indexOf(id)*N,B=j<0?A:h.A,m=j<0?o:j;if(!s.dead){s.gy=lerp(A[o+1],B[m+1],k);s.root.position.set(lerp(A[o],B[m],k),s.gy,lerp(A[o+2],B[m+2],k));s.root.rotation.y=A[o+3]+angDiff(A[o+3],B[m+3])*k;s.root.visible=s.gun.visible=st!==2}
      if(!st&&!s.dead){const q=b.ks.find(q=>q.id===id);s.die(w,q?.head?'death_head':s.spd>3?'death_run':'death_back')}s.update(dt,{speed:A[o+4],dir:A[o+5],crouch:A[o+6]>0,aim:A[o+7],pitch:A[o+8],air:A[o+9]>0,slide:A[o+10]===1,prone:A[o+10]===2,vlt:A[o+10]===3?(s.vT||=topAt(w,s.root.position,s.root.rotation.y)):(s.vT=0)});s.lod(Math.hypot(s.root.position.x-c.position.x,s.root.position.z-c.position.z),w.q.lod)});
    for(const[id,s]of this.gh)if(!S.has(id)){s.remove(w);this.gh.delete(id)}
    for(let i=0;i<f.vh.length;i+=8){const v=f.vh[i],n=h.vh[i]===v?h.vh:f.vh;if(!v.root.parent)continue;v.root.position.set(lerp(f.vh[i+1],n[i+1],k),lerp(f.vh[i+2],n[i+2],k),lerp(f.vh[i+3],n[i+3],k));v.root.quaternion.set(f.vh[i+4],f.vh[i+5],f.vh[i+6],f.vh[i+7]).slerp(_r.set(n[i+4],n[i+5],n[i+6],n[i+7]),k);v.root.visible=true}
    // strzały, błyski, wybuchy i dźwięki o tej samej porze co w meczu
    while(this.ei<b.ev.length&&b.ev[this.ei].t<=this.T){const e=b.ev[this.ei++];if(e.n==='hit'&&!b.me)continue;if(e.me&&this.fpOn&&(e.n==='muzzle'||e.n==='tracer')){if(e.n==='muzzle')g.eyes.shot();else w.fx.tracer(g.eyes.muzzle(),...e.a.slice(1).map(cl));continue}try{(e.o==='f'?w.fx:g.audio)[e.n](...e.a.map(cl))}catch(x){}}
    if(b.me){const C=f.cam,D=h.cam;c.position.set(lerp(C[0],D[0],k),lerp(C[1],D[1],k),lerp(C[2],D[2],k));c.quaternion.set(C[3],C[4],C[5],C[6]).slerp(_r.set(D[3],D[4],D[5],D[6]),k);const v=lerp(C[7],D[7],k);if(Math.abs(c.fov-v)>.02){c.fov=v;c.updateProjectionMatrix()}U.uVM.value=f.uv;if(f.vm)this.mix(f.vm,h.vm,k);g.wp.root.visible=!!f.vm&&!f.sc;if(this.sc!==f.sc){this.sc=f.sc;$('scope').hidden=!f.sc;$('scope').classList.toggle('x3',f.sc===3);document.body.classList.toggle('scoped',!!f.sc)}}
    else if(!this.eyes(dt,f,h,k,star)){this.fpOn=0;if(g.eyes.on)g.eyes.on=0;g.wp.root.visible=false;if(this.sc){this.sc=0;$('scope').hidden=true;document.body.classList.remove('scoped')}this.chase(dt)}c.updateMatrixWorld();c.getWorldDirection(g.pl.fwd);g.pl.eye.copy(c.position);
    // lista zabójstw i licznik punktów
    while(this.ki<b.ks.length&&b.ks[this.ki].t<=this.T){const q=b.ks[this.ki++];this.sum+=q.pts;const li=document.createElement('li');li.innerHTML=`<b>${esc(q.name)}</b>${q.tags.map(x=>`<span>${esc(x)}</span>`).join('')}`;$('rpk').append(li);$('rps').textContent='+'+this.sum;$('rps').classList.remove('on');void $('rps').offsetWidth;$('rps').classList.add('on');g.audio.medal?.(Math.min(6,this.ki))}
    $('rpb').style.setProperty('--v',(clamp((this.T-F[0].t)/(F[F.length-1].t-F[0].t))*100).toFixed(1)+'%')}
  // które strzały w zapisie są bohatera: błysk i smuga zaczynają się przy nim
  own(){const b=this.best;this.sh=[];let i=0;for(const e of b.ev){if(e.n!=='muzzle'&&e.n!=='tracer')continue;while(i<b.fr.length-1&&b.fr[i+1].t<=e.t)i++;const f=b.fr[i],j=f.id.indexOf(this.who(e.t))*N,q=e.a[0];e.me=j>=0&&q?.isVector3&&Math.hypot(q.x-f.A[j],q.z-f.A[j+2])<1.25&&Math.abs(q.y-f.A[j+1]-1.3)<1?1:0;if(e.me&&e.n==='muzzle')this.sh.push(e.t)}}
  eyes(dt,f,h,k,i){const s=this.gh.get(this.by),A=f.A,o=i*N,q=this.info.get(this.by);if(i<0||!s||s.dead||A[o+11]!==1||!q)return false;const j=h.id.indexOf(this.by)*N,B=j<0?A:h.A,m=j<0?o:j,T=this.T,nx=this.sh.find(t=>t>T-.45),R=s.root.position;
    if(!this.g.eyes.frame(dt,{id:this.by,who:this.best.me?'player':this.best.pr,kind:f.kd[i]||q.kind,x:R.x,y:R.y,z:R.z,yaw:s.root.rotation.y-Math.PI/2,pt:lerp(A[o+8],B[m+8],k),v:A[o+4],a:A[o+3]+A[o+5],air:A[o+9]>0,slide:A[o+10]===1,cr:s.cr,sl:s.sl,pn:s.pn,near:nx!==undefined&&nx-T<.5}))return false;
    this.fpOn=1;this.lastBy=this.by;this.cp=null;s.root.visible=s.gun.visible=false;const w=this.g.wp,z=w.scoped?w.d.scope:0;if(this.sc!==z){this.sc=z;$('scope').hidden=!z;$('scope').classList.toggle('x3',z===3);document.body.classList.toggle('scoped',!!z)}return true}
  // kamera zza ramienia zostaje na chwilę, gdy bohater ginie albo wsiada do pojazdu
  chase(dt){const g=this.g,c=g.rend.cam,s=this.gh.get(this.by)||this.gh.get(this.lastBy);if(!s){if(!this.cp)c.position.set(...this.best.fr[0].cam.slice(0,3));return}const R=s.root.position,yaw=s.root.rotation.y-Math.PI/2;if(this.cy===undefined||!this.cp)this.cy=yaw;this.cy+=angDiff(this.cy,yaw)*Math.min(1,dt*5);const pt=-.13+clamp(s.pit,-.6,.6)*.5,at=V(R.x,R.y+1.62-.5*s.cr-.5*(s.pn||0),R.z),f=V(-Math.sin(this.cy)*Math.cos(pt),Math.sin(pt),-Math.cos(this.cy)*Math.cos(pt)),bk=f.clone().negate(),h=g.w.ray(at,bk,2.9),d=Math.max(.5,h?Math.min(2.6,h.t-.25):2.6),r=V(Math.cos(this.cy),0,-Math.sin(this.cy)),to=at.addScaledVector(bk,d).addScaledVector(r,d>1.3?.62:.2);to.y+=.16;if(!this.cp||this.cp.distanceTo(to)>5)this.cp=to.clone();else this.cp.lerp(to,Math.min(1,dt*10));c.position.copy(this.cp);c.rotation.set(pt,this.cy,0,'YXZ');const v=g.fov;if(Math.abs(c.fov-v)>.05){c.fov=v;c.updateProjectionMatrix()}}
}
const _q=new THREE.Quaternion(),_r=new THREE.Quaternion();
