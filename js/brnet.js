// Battle Royale we wspólnej grze. Gospodarz prowadzi boty, łupy, strefę, zrzuty, wydarzenia i samochody bez kierowcy, a każdy gracz swój ruch i zdrowie.
// Przedmioty mają numery i tylko gospodarz decyduje, komu przypadają, więc jednej rzeczy nie podniosą dwie osoby.
import * as THREE from 'three';
import {IT,GUNA} from './brloot.js';
import {Vest} from './brbots.js';
import {ORDER} from './weapons.js';
import {SQ} from './brteam.js';
import {FITS} from './career.js';
import {clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,num=(x,a,b)=>Number.isFinite(x)?clamp(x,a,b):0;
// opis przedmiotu w wiadomości: numer, rodzaj, miejsce, liczba sztuk i cechy
const enc=(i,by=-1)=>{const a=[i.nid||0,i.id,r2(i.p.x),r2(i.p.y),r2(i.p.z),i.n??1,i.k||0,i.r||0,i.l||0,i.mag??-1,Math.round(i.d??-1),by];if(i.h!==undefined)a.push(i.h);return a};
const dec=a=>{if(!Array.isArray(a)||typeof a[1]!=='string'||!(a[1]==='gun'?GUNA[a[6]]:a[1]==='vest'||a[1]==='pack'||a[1]==='nota'||IT[a[1]]))return null;const o={id:a[1],n:num(a[5],1,999)};if(a[1]==='gun'){o.k=a[6];o.r=num(a[7],0,4)|0}if(a[1]==='vest'||a[1]==='pack')o.l=num(a[8],1,4)|0;if(a[9]>=0)o.mag=num(a[9],0,200);if(a[10]>=0)o.d=num(a[10],0,200);if(a[1]==='nota')o.h=num(a[12],0,1)|0;return o};
const pos=a=>V(num(a[2],-60,600),num(a[3],-20,220),num(a[4],-60,600));
export class BrNet{
  constructor(R,N){this.R=R;this.N=N;this.g=R.g;this.w=R.w;this.L=N.L;this.adds=[];this.dels=[];this.gp=100;this.ex={};this.t1=0;this.cam={};this.on=0;this.cr=[]}
  get host(){return this.N.role==='host'}
  get guest(){return this.N.role==='guest'}
  send(...e){this.L.send(e)}
  // numer uczestnika, także strażników i ochrony konwoju dodanych w trakcie
  prof(i){return this.N.prof(i)||this.ex[i]||null}
  id(b){return b?b.me?this.N.pid:b.pid??-1:-1}
  own(v){return v.me||this.host&&!v.hu}
  // --- start: mapa i przedmioty są już te same z jednego ziarna ---
  begin(){const R=this.R;this.on=1;this.send('Bi',R.g.car.v.on);R.you.fit=R.g.car.v.on;if(this.host){const L=R.bots.filter(b=>!b.hu&&b.to);for(let i=0;i<L.length;i+=14)this.send('Bl',L.slice(i,i+14).map(b=>[b.pid,r1(b.to.x),r1(b.to.y),r1(b.to.z),r2(b.jt),r2(b.dur)]));this.send('BH',this.hash())}}
  hash(){let s=0;for(const c of this.R.loot.c)for(const i of c)s=(s+i.nid*31+Math.round(i.p.x)*7+Math.round(i.p.z)*13+(i.id.length+(i.n||1))*3)%1e9;return[this.R.loot.n,s,this.R.loot.chests.length,this.R.cars.list.length]}
  // --- łupy ---
  put(i,p,o){const a=enc({...i,p},this.N.pid);if(o.from)a[13]=[r1(o.from.x),r1(o.from.y),r1(o.from.z)];this.send('Bp',a);return{...i,p:p.clone(),yaw:0,nid:-1,cl:-1}}
  added(e,by){const a=enc(e,by);if(e.a){a[12]??=0;a[13]=[r1(e.a.x),r1(e.a.y),r1(e.a.z)]}this.adds.push(a)}
  gone(e){this.dels.push(e.nid)}
  flush(){for(let i=0;i<this.adds.length;i+=20)this.send('Ba',this.adds.slice(i,i+20));for(let i=0;i<this.dels.length;i+=150)this.send('Bd',this.dels.slice(i,i+150));this.adds.length=this.dels.length=0}
  take(i){const T=this.w.time;if(i.pend>T||i.nid<0)return false;i.pend=T+1.5;const f=IT[i.id],n=f&&!['gun','vest','pack','nota'].includes(i.id)?Math.min(i.n,Math.max(1,Math.floor(this.R.bag.free/f.w+1e-6))):i.n||1;this.send('Bt',i.nid,n);return true}
  // --- co chwilę ---
  update(dt){const R=this.R,g=this.g;if(!this.on)return;if(this.host)this.flush();const ph=R.phase;if(ph!==this.ph){this.ph=ph;this.send('Bs',ph)}
    if((this.t1-=dt)<=0){this.t1=1;if(this.host){const z=R.zone;this.send('By',r2(R.t),z.on?1:0,z.i,r2(z.t),this.mates())}else if(!g.pl.alive){const p=g.rend.cam.position;this.send('BW',Math.round(p.x),Math.round(p.z))}
      const v=g.pl.veh;if(v?.crew[0]==='player')this.car(v)}
    if(this.host)for(const p of Object.values(this.N.pf))if(p.hu&&p.e?.veh&&p.e.veh!==p.lv)p.lv=p.e.veh;for(const p of Object.values(this.N.pf))if(p.hu){if(p.e?.alive){p.p.copy(p.e.p);p.hp=p.e.hp;if(p.ph==='chute'&&!p.e.chute){p.e.chute=1;g.ch.add(p.e)}else if(p.ph!=='chute')p.e.chute=0}p.vest=p.ar>0?Object.assign(p.vs_??=new Vest(4),{d:p.ar*2}):null}}
  // stan botów z drużyn, w których są ludzie
  mates(){const o=[];for(const l of this.R.tm.T){if(!l?.some(b=>b.me||b.hu))continue;for(const b of l)if(!b.me&&!b.hu&&b.alive)o.push([b.pid,Math.ceil(b.dn?b.e?b.e.hp:b.dh:b.e?b.e.hp:b.hp),b.vest?b.vest.l:0,b.vest?Math.ceil(b.vest.d):0,Math.round(b.p.x),Math.round(b.p.z),b.gun?1:0])}return o}
  car(v){const s=[v.ni,Math.round(v.fuel),v.flat[0]+v.flat[1]*2+v.flat[2]*4+v.flat[3]*8,v.gl_?1:0],k=s.join();if(v.ns_===k)return;v.ns_=k;this.send('BV',...s)}
  // nowy samochód w trakcie meczu: konwój, prototyp
  made(v,k,x,z,yaw,o){this.send('Bv',v.ni,k,r2(x),r2(z),r2(yaw),o.c||0,Math.round(v.fuel),o.tag||0)}
  // bot spoza listy meczu: ochrona konwoju, strażnik bunkra
  extra(b,kind){b.pid=this.gp++;if(this.gp>250)this.gp=100;this.ex[b.pid]=b;this.N.pf[b.pid]=b;this.send('BN',b.pid,b.name,b.team,kind)}
  // --- powalenie, ratunek i eliminacje ---
  fell(v,by,w,head){if(this.own(v))this.send('Bf',this.id(v),this.id(by),w||0,head?1:0)}
  raised(v,by){if(this.own(v))this.send('Br',this.id(v),this.id(by))}
  ask(v,by){this.send('BR',this.id(v),this.id(by))}
  hold(v,by,on){this.send('Bh',this.id(v),this.id(by),on?1:0)}
  elim(v,k,w,head){if(this.host&&v.pid!==undefined)this.send('Bx',v.pid,this.id(k),w||0,head?1:0)}
  ping(q,by){if(by!==this.R.you)return;if(!q){this.send('Bm',0);return}this.send('Bm',q.k,r1(q.p.x),r1(q.p.y),r1(q.p.z),q.e?this.id(q.e.prof):q.i?.nid??-1,q.n||0,q.t)}
  chest(c){this.send('BC',c.i,c.k,r2(c.p.x),r2(c.p.y),r2(c.p.z),r2(c.yaw),c.t,c.lock>this.w.time?r1(c.lock-this.w.time):0)}
  // koniec: numer drużyny widziany przez gospodarza
  over(t){if(this.done)return;this.done=1;this.flush();this.send('Bz',t)}
  // --- odbiór ---
  on_(k,e,h,host){const R=this.R,N=this.N,g=this.g,L=R.loot,T=R.tm,P=i=>this.prof(i),x=this.prof(h);
    if(k==='Bi'){if(x&&FITS[e[1]]){x.fit=e[1];if(x.e)R.dress(x.e.s,x)}return}
    if(k==='Bs'){if(!x||!['wait','plane','exit','fall','chute','ground'].includes(e[1]))return;x.ph=e[1];x.pt=R.t;if(e[1]==='exit')R.plane&&!R.plane.gone&&R.plane.jumped();x.st=e[1]==='ground'?'ground':e[1]==='plane'||e[1]==='exit'||e[1]==='wait'?'plane':'air';return}
    if(k==='BW'){if(x)this.cam[h]={p:V(num(e[1],-60,600),2,num(e[2],-60,600)),t:this.w.time};return}
    if(k==='BV'){const v=g.veh.list.find(v=>v.ni===e[1]);if(!v||v===g.pl.veh)return;v.fuel=num(e[2],0,100);for(let i=0;i<4;i++)if(e[3]>>i&1)v.flat[i]=1;if(!e[4]&&v.gl_)R.cars.smash(v);return}
    if(k==='Bm'){if(!x||x.team!==0&&!this.host)return;if(!e[1]){T.pings=T.pings.filter(p=>p.by!==x||p.k==='foe');if(this.host)T.ords[x.team]=null;return}if(!['go','foe','item','car'].includes(e[1]))return;const p=V(num(e[2],-60,600),num(e[3],-20,220),num(e[4],-60,600));if(e[1]==='go'&&this.host)T.order(x,p);if(x.team!==0)return;const q={k:e[1],p,t:num(e[7],1,90),n:typeof e[6]==='string'?e[6].slice(0,40):''};if(q.k==='foe'){const f=P(e[5])?.e;if(f?.alive){q.e=f;q.p=f.p}else q.t=Math.min(q.t,3)}else if(q.k==='item'&&e[5]>0){q.i=L.by.get(e[5]);if(!q.i&&!q.n)return}T.mark(q,x);return}
    if(k==='Bf'){const v=P(e[1]);if(!v||!v.alive||v.dn||!(e[1]===h||host&&!v.hu))return;T.fall(v,P(e[2]),e[3]||'fall',!!e[4],1);if(v.e)v.e.dn=1;if(this.host||v.team===0)T.wipe(v.team);return}
    if(k==='Br'){const v=P(e[1]);if(v&&(e[1]===h||host&&!v.hu)&&!v.me)T.raise(v,P(e[2]),1);return}
    if(k==='BR'){const v=P(e[1]);if(v&&this.own(v)&&(P(e[2])===x||host))T.raise(v,P(e[2]));return}
    if(k==='Bh'){const v=P(e[1]);if(!v||v.dn!==1)return;const b=P(e[2]);v.hx=e[3]?this.w.time+8:0;v.hT=this.w.time;v.rv=e[3]?b:null;return}
    if(k==='Kl'||k==='Ku')return;
    if(k==='Bb'){R.bunk.net(e,x,host);return}
    if(k==='BE'){R.emo.net(x,e[1]);return}
    if(k==='Bw'){if(host)R.wt?.sync(num(e[1],0,30));return}
    if(k==='BJ'){R.tg.net(e,x,host);return}
    if(k==='BX'){R.tall.net(e,host);return}
    if(this.host){
      if(k==='Bt'){const i=L.by.get(e[1]);if(!i||i.gone||!x?.alive)return;const n=num(e[2],1,999)|0;if(i.n>n&&IT[i.id]){i.n-=n;L.dirty=1;this.send('Bc',i.nid,i.n);this.send('Bg',h,enc({...i,n}))}else{const a=enc(i);if(L.del(i))this.send('Bg',h,a)}}
      else if(k==='Bk'){const i=L.by.get(e[1]);if(i&&!i.gone&&i.id==='kanister')L.del(i)}
      else if(k==='Bp'){const a=e[1],o=dec(a);if(!o||!x)return;const q=pos(a),f=a[13];this.pby=h;L.add(o,q,f?{from:V(num(f[0],-60,600),num(f[1],-20,220),num(f[2],-60,600))}:{});this.pby=-1}
      else if(k==='BO'){const c=L.chests.find(c=>c.i===e[1]);if(c&&!c.open&&!c.gone&&x?.e&&Math.hypot(x.e.p.x-c.p.x,x.e.p.z-c.p.z)<6){if(c.lock>this.w.time)return;L.open(c)}}
      else if(k==='BH'){for(let i=0,l=L.c.flat();i<l.length;i+=24)this.send('BL',i?0:1,l.slice(i,i+24).map(i=>enc(i)))}
      else if(k==='BQ'){N.leave_(h)}
      return}
    if(!host)return;
    if(k==='By'){const d=num(e[1],0,4000)-R.t;if(Math.abs(d)>.3)R.t+=Math.abs(d)>2?d:d*.5;const z=R.zone;if(e[2]){if(!z.on)z.start();if(z.i!==e[3]||Math.abs(z.t-e[4])>.6){z.i=num(e[3],0,6)|0;z.t=num(e[4],0,200)}}for(const q of e[5]||[]){const b=P(q[0]);if(!b||b.hu)continue;if(b.dn)b.dh=num(q[1],0,100);else b.hp=num(q[1],0,100);b.vest=q[2]?Object.assign(b.vs_??=new Vest(4),{l:num(q[2],1,4)|0,d:num(q[3],0,200)}):null;if(!b.e&&b.st==='ground'){b.p.x=num(q[4],-60,600);b.p.z=num(q[5],-60,600);b.p.y=Math.max(0,this.w.land.at(b.p.x,b.p.z))}}}
    else if(k==='Bl'){for(const q of e[1]){const b=P(q[0]);if(!b)continue;b.to=V(num(q[1],-60,600),num(q[2],-20,90),num(q[3],-60,600));b.jt=num(q[4],0,60);b.dur=num(q[5],4,60)}}
    else if(k==='BH'){const a=this.hash();if(a.some((v,i)=>v!==e[1][i])){this.bad=1;this.send('BH')}}
    else if(k==='BL'){if(e[1])for(const c of L.c)for(const i of c.slice())L.del(i,1);for(const a of e[2]){const o=dec(a);if(o)L.add(o,pos(a),{nid:a[0],net:1})}}
    else if(k==='Ba'){for(const a of e[1]){const o=dec(a);if(!o||L.by.has(a[0]))continue;const f=a[13],q=L.add(o,pos(a),{nid:a[0],net:1,from:Array.isArray(f)?V(num(f[0],-60,600),num(f[1],-20,220),num(f[2],-60,600)):undefined});if(a[11]===N.pid)q.mine=this.w.time+4}}
    else if(k==='Bd'){for(const n of e[1]){const i=L.by.get(n);if(i)L.del(i,1)}}
    else if(k==='Bc'){const i=L.by.get(e[1]);if(i){i.n=num(e[2],1,999);i.pend=0;L.dirty=1}}
    else if(k==='Bg'){if(e[1]!==N.pid)return;const o=dec(e[2]);if(!o)return;const at=pos(e[2]);if(!g.pl.alive)L.add(o,at);else R.gain({...o,p:at,nid:e[2][0]},at)}
    else if(k==='Bo'){const c=L.chests.find(c=>c.i===e[1]);if(c&&!c.open){c.open=1;L.cd=1;if(c.p.distanceTo(g.pl.p)<30){g.audio.mech('bolt');g.audio.crate?.()}if(e[2]===N.pid){R.cnt.ch++;if(c.k==='g')R.cnt.mc++}}}
    else if(k==='BC'){const[,i,q,X,Y,Z,yaw,t,lock]=e;if(L.chests.some(c=>c.i===i))return;const c=L.chest(q,V(num(X,-60,600),num(Y,-20,90),num(Z,-60,600)),num(yaw,-9,9),num(t,1,4),{i,net:1});if(lock)c.lock=this.w.time+num(lock,0,20);R.drops.linked(c);if(q==='g')R.ev.linked(c)}
    else if(k==='BG'){const c=L.chests.find(c=>c.i===e[1]);if(c)R.drops.vanish(c)}
    else if(k==='Bx'){const v=P(e[1]);if(v&&!v.me&&v.alive){if(v.e){N.bye(v.e);v.e=null}R.elim(v,P(e[2]),e[3]||'fall',!!e[4],1)}}
    else if(k==='BN'){const b={name:String(e[2]).slice(0,30),team:num(e[3],200,210)|0,kind:'rifle',pid:e[1],gd:1,hp:100,alive:1,dmg:0,kills:0,ass:0,deaths:0,pts:0,vest:null,gun:null,p:V(),seen:new Set(),t:0,hu:0};if(!Number.isInteger(e[1])||e[1]<100||e[1]>250)return;const o=N.pf[e[1]];if(o?.e)N.bye(o.e);this.ex[e[1]]=b;N.pf[e[1]]=b}
    else if(k==='Bv'){const[,ni,q,X,Z,yaw,c,fuel,tag]=e;if(!g.veh.list.some(v=>v.ni===ni))R.cars.take_(ni,q,num(X,-60,600),num(Z,-60,600),num(yaw,-9,9),{c:c||undefined,fuel:num(fuel,0,100),tag})}
    else if(k==='BD')R.drops.netCall(e);else if(k==='BS'){const c=L.chests.find(c=>c.i===e[1]);if(c)R.drops.show(c,e[2],e[3])}
    else if(k==='Bj')R.drops.netConv(e);
    else if(k==='Be')R.ev.netStart(e);else if(k==='BM')R.ev.netFall(e);else if(k==='BT')R.ev.netMove(e);else if(k==='BK')R.ev.crack(num(e[1],0,R.cars.net.P.length-1)|0,num(e[2],0,1e9));else if(k==='Bu')R.ev.say(R.ev.arc.L[e[1]]?.[1]);
    else if(k==='Bz'){const t=e[1]<0?-1:N.tm(e[1]);R.close(t===0)}}
}
