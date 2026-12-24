// Boty Battle Royale. Daleko od gracza bot jest tylko punktem na mapie: idzie, zbiera prawdziwe łupy, leczy się i walczy w uproszczeniu.
// Gdy znajdzie się w pobliżu, zamienia się w pełną postać z tym samym zdrowiem, pancerzem i bronią, a potem z powrotem.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {WEAPONS} from './config.js';
import {KIND} from './ai.js';
import {Soldier} from './soldier.js';
import {clearLine} from './gi.js';
import {GUNA,IT,VEST,PACK,itemR} from './brloot.js';
import {LEN} from './brzone.js';
import {clamp,damp,rnd,pick,lerp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const VAL={pistol:1,revolver:1.5,shotgun:2.8,smg:3,sniper:3.1,lmg:3.7,dmr:3.8,rifle:4,coil:4.4},DPS={fist:7,pistol:12,revolver:13,smg:17,shotgun:16,rifle:18,dmr:16,sniper:14,lmg:17,coil:21},RNG={fist:2.2,pistol:26,revolver:30,smg:30,shotgun:13,rifle:58,dmr:75,sniper:95,lmg:55,coil:70};
export const RIN=132,ROUT=165;
// kamizelka: zatrzymuje część obrażeń i zużywa się; głowy nie chroni
export class Vest{constructor(l,d=VEST[l].p){this.l=l;this.d=d}get max(){return VEST[this.l].p}soak(d,head){if(head||this.d<=0)return d;const a=Math.min(this.d,d*VEST[this.l].a);this.d-=a;return d-a}}
// rzadka siatka co 8 m do planowania dalekich marszów
export class Graph{
  constructor(w){const n=w.nav,B=w.map.b,S=this.S=8,N=this.N=Math.round((B.x1-B.x0)/S);this.B=B;this.rep=[];this.f=new Float32Array(N*N);for(let k=0;k<N;k++)for(let i=0;i<N;i++){const cx=B.x0+(i+.5)*S,cz=B.z0+(k+.5)*S;let b=-1,bd=1e9,c=0,wet=0;for(let z=-3.5;z<4;z+=1)for(let x=-3.5;x<4;x+=1){const q=n.id(cx+x,cz+z,0);if(q<0||!n.ok(q)||!w.reach.has(q))continue;c++;if(n.h[q]<-.35)wet++;const d=x*x+z*z+(n.h[q]<-.35?40:0);if(d<bd){bd=d;b=q}}this.rep.push(b>=0?n.pos(b).clone():null);this.f[i+k*N]=b<0?0:clamp(c/64)*(wet>c*.5?.35:1)}
    this.g=new Float32Array(N*N);this.fr=new Int32Array(N*N);this.st=new Uint32Array(N*N);this.run=0}
  id(p){const i=clamp((p.x-this.B.x0)/this.S|0,0,this.N-1),k=clamp((p.z-this.B.z0)/this.S|0,0,this.N-1);return i+k*this.N}
  near(p){let q=this.id(p);if(this.rep[q])return q;let b=-1,bd=1e9;for(let i=0;i<this.rep.length;i++){const r=this.rep[i];if(!r)continue;const d=D2(r,p);if(d<bd){bd=d;b=i}}return b}
  path(a,b){const N=this.N,s=this.near(a),e=this.near(b);if(s===e)return[b.clone()];const run=++this.run,g=this.g,fr=this.fr,st=this.st,O=[s],F=new Map([[s,0]]),done=new Set();g[s]=0;st[s]=run;fr[s]=-1;const ex=e%N,ez=e/N|0,h=q=>Math.hypot(q%N-ex,(q/N|0)-ez);let ok=0;
    for(let it=0;O.length&&it<2600;it++){let bi=0;for(let i=1;i<O.length;i++)if(F.get(O[i])<F.get(O[bi]))bi=i;const q=O[bi];O[bi]=O.at(-1);O.pop();if(q===e){ok=1;break}if(done.has(q))continue;done.add(q);const x=q%N,z=q/N|0,hq=this.rep[q].y;for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=N||Z>=N)continue;const m=X+Z*N;if(!this.rep[m]||done.has(m)||this.f[m]<.12)continue;const v=g[q]+(dx&&dz?1.414:1)*(1+(1-this.f[m])*2.2+Math.abs(this.rep[m].y-hq)*.35);if(st[m]!==run||v<g[m]){st[m]=run;g[m]=v;fr[m]=q;F.set(m,v+h(m));O.push(m)}}}
    if(!ok)return null;const o=[];for(let q=e;q>=0;q=fr[q])o.push(this.rep[q].clone());o.reverse();o.shift();if(o.length)o[o.length-1]=b.clone();else o.push(b.clone());return o}
}
export class BrBots{
  constructor(R){this.R=R;this.g=R.g;this.w=R.w;this.graph=new Graph(this.w);this.fr=0;this.ct=0;this.sh=0;this.fg=0;this.show=[];this.tempo=1}
  get list(){return this.R.bots}
  // --- skok z samolotu: każdy wybiera budynek w zasięgu trasy ---
  plan(route){const H=this.w.houses,dir=V(route.b.x-route.a.x,0,route.b.z-route.a.z).normalize();for(const b of this.list){let best=null,bs=-1e9;for(let i=0;i<16;i++){const h=pick(H),x=(h[0]+h[2])/2,z=(h[1]+h[3])/2,t=clamp((x-route.a.x)*dir.x+(z-route.a.z)*dir.z,20,route.len-20),d=Math.hypot(route.a.x+dir.x*t-x,route.a.z+dir.z*t-z);if(d>215)continue;const s=(h.tier||1)*rnd(1.2)-d*.006-(h.pop||0)*2.1+rnd(1.6);if(s>bs){bs=s;best={h,x,z,t,d}}}
        if(!best){const h=H[0];best={h,x:(h[0]+h[2])/2,z:(h[1]+h[3])/2,t:route.len*.5,d:100}}best.h.pop=(best.h.pop||0)+1;const h=best.h,sd=Math.random()*4|0,m=4.5,P=sd===0?V(best.x+rnd(-5,5),0,h[1]-m):sd===1?V(best.x+rnd(-5,5),0,h[3]+m):sd===2?V(h[0]-m,0,best.z+rnd(-4,4)):V(h[2]+m,0,best.z+rnd(-4,4)),r=this.graph.near(P),q=this.w.nav.cell(P);b.to=q>=0&&this.w.reach.has(q)?this.w.nav.pos(q).clone():this.graph.rep[r].clone();b.house=h;b.jt=clamp((best.t-rnd(10,40))/route.v,1.4,route.T-.6);b.st='plane';b.p.set(route.a.x,route.y,route.a.z);b.dur=rnd(15,20)+best.d*.03}}
  kit(b){return(b.gun?VAL[b.gun.k]:0)+(b.vest?b.vest.l:0)+Math.min(2,b.med)*.5}
  // tempo starć między botami: mecz ma trwać tyle, ile zamykanie się strefy, więc nadmiar walk gaśnie, a niedobór rośnie
  pace(){const R=this.R,t=R.t-R.plane.T-20,k=clamp(t/(LEN+10)),want=3+47*Math.pow(1-k,1.35),n=R.alive();this.tempo=t<0?.35:clamp(1+(n-want)*.16,.05,2.4)}
  // --- przydatność łupu ---
  val(b,i){if(i.id==='gun'){if(!VAL[i.k])return 0;const c=b.gun?VAL[b.gun.k]+b.gun.r*.45:0,n=VAL[i.k]+i.r*.45;return n>c+.3?(b.gun?5:15)+n-c:0}if(i.id==='vest'){const c=b.vest?b.vest.l+b.vest.d/VEST[b.vest.l].p*.5:0;return i.l+.5>c+.4?4+i.l:0}if(i.id==='pack')return i.l>b.pack?2+i.l*.5:0;const I=IT[i.id];if(I.g==='am')return b.gun&&GUNA[b.gun.k]===i.id&&b.am<IT[i.id].pk[1]*2.5?5:0;if(I.g==='med')return b.med<3+b.pack?3:0;if(I.g==='arm')return b.pl<2+b.pack?2.6:0;if(I.g==='gr')return b.nade<2?1.2:0;return 0}
  grab(b,i){if(!this.R.loot.del(i))return;this.R.nt?.took?.(i.nid);const L=this.R.loot,at=V(i.p.x+rnd(-.4,.4),i.p.y,i.p.z+rnd(-.4,.4));if(i.id==='gun'){if(b.gun)L.add({id:'gun',k:b.gun.k,r:b.gun.r,n:1,mag:Math.ceil(WEAPONS[b.gun.k].mag*.5)},at);b.gun={k:i.k,r:i.r};b.am=Math.max(b.am,WEAPONS[i.k].mag);if(b.e)this.arm(b.e,b)}else if(i.id==='vest'){if(b.vest)L.add({id:'vest',l:b.vest.l,d:b.vest.d,n:1},at);b.vest=new Vest(i.l,i.d);if(b.e)b.e.vest=b.vest}else if(i.id==='pack')b.pack=i.l;else{const g=IT[i.id].g;if(g==='am')b.am+=i.n;else if(g==='med')b.med+=i.id==='bandaz'?Math.ceil(i.n/2):IT[i.id].r;else if(g==='arm')b.pl+=i.id==='naprawa'?4:i.n;else if(g==='gr')b.nade+=i.n}}
  // co wypada z poległego
  drop(b){const o=[];if(b.gun){o.push({id:'gun',k:b.gun.k,r:b.gun.r,n:1,mag:Math.max(1,Math.round(WEAPONS[b.gun.k].mag*rnd(.2,1)))});const a=GUNA[b.gun.k];if(b.am>0)o.push({id:a,n:Math.min(IT[a].pk[1]*2,Math.max(1,Math.round(b.am*rnd(.5,1))))})}if(b.vest&&b.vest.d>5)o.push({id:'vest',l:b.vest.l,d:Math.round(b.vest.d),n:1});if(b.pack&&Math.random()<.7)o.push({id:'pack',l:b.pack,n:1});if(b.med>0)o.push(b.med>2&&Math.random()<.5?{id:'apt_s',n:1}:{id:'bandaz',n:Math.min(5,b.med+1)});if(b.pl>0)o.push({id:'plyta',n:Math.min(3,b.pl)});if(b.nade>0)o.push({id:'frag',n:1});return o}
  // --- decyzje wspólne dla obu postaci bota ---
  urgent(b){const z=this.R.zone;if(!z.on)return false;const c=z.next,d=Math.hypot(b.p.x-c.x,b.p.z-c.z)-c.r;if(z.out(b.p))return true;return d>0&&(z.move||z.left<d/4.4+14)}
  goal(b){const R=this.R,z=R.zone,L=R.loot,p=b.p;b.item=b.box=null;
    if(this.urgent(b)){const c=z.next;for(let i=0;i<14;i++){const a=Math.atan2(p.z-c.z,p.x-c.x)+rnd(-.9,.9)*(1+i*.12),r=c.r*rnd(.25,.82),q=V(c.x+Math.cos(a)*r,0,c.z+Math.sin(a)*r),n=this.graph.id(q);if(this.graph.rep[n])return this.to(b,this.graph.rep[n],'zone')}}
    if(b.hp<72&&b.med>0)return this.act(b,'heal',b.hp<40?4.6:3.2);if(b.vest&&b.vest.d<b.vest.max*.55&&b.pl>0)return this.act(b,'plate',2.1);
    // łupy w zasięgu wzroku, potem skrzynie
    const inz=q=>!z.on||Math.hypot(q.x-z.next.x,q.z-z.next.z)<z.next.r+(z.left>40&&!z.move?70:0);let bi=null,bs=0;for(const i of L.near(p,b.gun?20:30)){if(b.no?.has(i.nid)||!inz(i.p))continue;const v=this.val(b,i);if(!v)continue;const s=v/(3+D2(i.p,p)+Math.abs(i.p.y-p.y)*4);if(s>bs){bs=s;bi=i}}
    if(bi){b.item=bi;return this.to(b,bi.p,'item')}const c=L.chestNear(p,b.gun?14:24);if(c&&!b.no?.has(c)&&inz(c.p)){b.box=c;return this.to(b,V(c.p.x+Math.sin(c.yaw)*.9,c.p.y,c.p.z+Math.cos(c.yaw)*.9),'box')}
    const kit=this.kit(b);if(kit>=3&&this.R.drops){const h=this.R.drops.lure(b);if(h&&inz(h)){const n=this.w.nav,q=n.cell(V(h.x+rnd(-3,3),h.y,h.z+rnd(-3,3)));if(q>=0&&this.w.reach.has(q))return this.to(b,n.pos(q).clone(),'roam')}}
    if(kit<5.5||Math.random()<.5){let h=null,hs=1e9;for(const q of this.w.houses){if(b.seen.has(q))continue;const x=(q[0]+q[2])/2,y=(q[1]+q[3])/2;if(!inz({x,z:y}))continue;const s=Math.hypot(x-p.x,y-p.z)*rnd(.7,1.3)-(q.tier||1)*7+(q.looted||0)*16;if(s<hs){hs=s;h=q}}if(h){b.seen.add(h);h.looted=(h.looted||0)+1;const n=this.w.nav;for(let i=0;i<20;i++){const q=n.id(rnd(h[0]+.8,h[2]-.8),rnd(h[1]+.8,h[3]-.8),0);if(q>=0&&n.ok(q)&&this.w.reach.has(q))return this.to(b,n.pos(q).clone(),'house')}}}
    // auto pod ręką: czasem przejazd do innego miejsca na wyspie
    if(kit>=4&&Math.random()<.3){const q=pick(this.w.places),t=V((q.r[0]+q.r[2])/2,0,(q.r[1]+q.r[3])/2);if(inz(t)&&D2(t,p)>120&&this.R.cars?.want(b,t)){const n=this.graph.rep[this.graph.near(t)];if(n)return this.to(b,n,'roam')}}
    // dobrze wyposażony: przesuwa się w stronę kolejnego kręgu i czatuje
    const c2=z.on?z.next:{x:p.x,z:p.z,r:60};for(let i=0;i<10;i++){const a=rnd(6.283),r=Math.min(c2.r*.8,110)*Math.sqrt(Math.random()),n=this.graph.id(V((z.on?c2.x:p.x)+Math.cos(a)*r,0,(z.on?c2.z:p.z)+Math.sin(a)*r));if(this.graph.rep[n])return this.to(b,this.graph.rep[n],'roam')}return this.act(b,'wait',3)}
  to(b,p,k){if(k!=='item'&&k!=='box'&&k!=='car'&&!b.car){const v=this.R.cars?.want(b,p);if(v&&Math.random()<.8){const s=this.R.cars.vh.loc(v,-.2,.2,-(v.hw+.8)),q=this.w.nav.cell(s);if(q>=0){b.ride=v;v.res=b;b.dst=p.clone();b.kd=k;return this.to(b,this.w.nav.pos(q).clone(),'car')}}}b.gk=k;b.tg=p.clone();b.path=D2(b.p,p)>11?this.graph.path(b.p,p):[p.clone()];if(!b.path){b.path=null;(b.no=b.no||new Set()).add(b.item?.nid??b.box);b.item=b.box=null;return this.act(b,'wait',.6)}b.gt=0;b.lim=6+D2(b.p,p)/2.6}
  act(b,k,t){b.gk=k;b.tg=null;b.path=null;b.bt=t}
  // skończona czynność
  fin(b){const k=b.gk;if(k==='heal'){b.med--;b.hp=Math.min(100,b.hp+45);if(b.e)b.e.hp=b.hp}else if(k==='plate'){b.pl--;b.vest.d=Math.min(b.vest.max,b.vest.d+50)}else if(k==='pick'&&b.item){const i=b.item;b.item=null;if(!i.gone&&D2(i.p,b.p)<3)this.grab(b,i)}else if(k==='open'&&b.box){const c=b.box;b.box=null;if(!c.open){this.R.loot.open(c);this.R.nt?.opened?.(c.i)}}b.gk=null}
  arrive(b){if(b.gk==='car'){if(!this.R.cars.board(b))b.gk=null}else if(b.gk==='item'&&b.item)this.act(b,'pick',.55);else if(b.gk==='box'&&b.box)this.act(b,'open',.9);else if(b.gk==='roam')this.act(b,'wait',rnd(3,9));else b.gk=null}
  // --- daleka symulacja ---
  far(b,dt){if(b.car){this.R.cars.far(b,dt);return}const p=b.p;if(b.reg>0){b.reg-=dt}
    if(b.foe&&!b.gun){b.foe=null;b.gk=null}if(b.foe){const f=b.foe,d=f.alive?D2(p,f.p):1e9;b.ft-=dt;if(!f.alive||b.ft<=0||d>90||f.e){b.foe=null;b.gk=b.gk==='heal'?null:b.gk}else{const k=b.gun?.k||'fist';if(d>RNG[k]*.8&&b.hp>45){const s=Math.min(d,4.4*dt);p.x+=(f.p.x-p.x)/d*s;p.z+=(f.p.z-p.z)/d*s}const fx=clamp(1.25-d/RNG[k],0,1),dm=DPS[k]*(1+(b.gun?.r||0)*.05)*fx*rnd(.1,1.25)*dt*.5*this.tempo;if(dm>0){const h=Math.random()<.10*dt;let x=h?dm*3+16*this.tempo:dm;if(f.vest)x=f.vest.soak(x,h);f.hp-=x;f.lh=b;if(b.gun&&Math.random()<dt*.75)this.bang(b);if(f.hp<=0){this.R.elim(f,b,b.gun?.k||'fist',h);b.foe=null;b.gk=null;b.loot=f.p.clone();return}}if(b.hp<34&&b.med>0&&Math.random()<dt*.5){b.foe=null;b.cool=7;const c=this.graph.rep[this.graph.near(V(p.x+(p.x-f.p.x)/d*34,0,p.z+(p.z-f.p.z)/d*34))];if(c)this.to(b,c,'flee')}return}}
    if(b.bt>0){b.bt-=dt;if(b.bt<=0)this.fin(b);return}
    if(!b.gk){this.goal(b);return}
    if(this.urgent(b)&&b.gk!=='zone'&&b.gk!=='car'||b.gk==='car'&&(!b.ride||b.ride.dead||b.ride.crew[0])||b.item?.gone||b.box?.open&&b.gk==='box'){this.goal(b);return}
    if(b.path){b.gt+=dt;let s=(b.gk==='house'||b.gk==='item'?4.6:5.3)*dt;while(s>0&&b.path.length){const q=b.path[0],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<=s){p.copy(q);b.path.shift();s-=l}else{p.x+=dx/l*s;p.z+=dz/l*s;p.y=damp(p.y,q.y,2,dt);s=0}}if(!b.path.length)this.arrive(b);else if(b.gt>b.lim*1.6){b.gk=null}}else b.gk=null}
  // odległa strzelanina słyszalna dla gracza
  bang(b){if(this.sh>0)return;const d=b.p.distanceTo(this.g.pl.p);if(d>340||d<60)return;this.sh=rnd(.09,.35);this.w.audio?.shot(WEAPONS[b.gun.k==='smg'?'pistol':b.gun.k],V(b.p.x,b.p.y+1.4,b.p.z))}
  // kto kogo widzi wśród dalekich botów
  scan(){const L=this.list.filter(b=>b.alive&&b.st==='ground'&&!b.e&&!b.car);for(let i=0;i<L.length;i++){const a=L[i];if(a.foe||a.cool>0)continue;for(let k=0;k<L.length;k++){const b=L[k];if(a===b||a.team===b.team)continue;const d=D2(a.p,b.p);if(d>58||Math.abs(a.p.y-b.p.y)>9)continue;if(!a.gun)continue;if(d>6&&!clearLine(V(a.p.x,a.p.y+1.5,a.p.z),V(b.p.x,b.p.y+1.4,b.p.z)))continue;if(Math.random()<clamp(1.15-d/60,.08,.9)*Math.min(1,this.tempo)*(this.kit(a)<4&&d>14?.25:1)){a.foe=b;a.ft=rnd(6,15);a.bt=0;if(!b.foe&&b.gun&&Math.random()<.85){b.foe=a;b.ft=rnd(6,15);b.bt=0}break}}}}
  // --- przejście między postaciami ---
  up(b){const n=this.w.nav;let q=n.cell(b.p);if(q<0){const r=this.graph.rep[this.graph.near(b.p)];if(!r||D2(r,b.p)>12)return;b.p.copy(r);q=n.cell(b.p);if(q<0)return}const p=n.pos(q),k=b.gun?(KIND[b.gun.k]?b.gun.k:'dmr'):'pistol',e=this.g.ai.spawn(k,[p.x,p.y,p.z],{team:b.team,name:b.name,prof:b});b.e=e;e.hp=b.hp;e.max=100;e.gren=b.nade>0?1:0;e.flash=0;e.vest=b.vest;this.arm(e,b);e.aw=1.2;e.lost=20;e.think=rnd(.1,.5);e.set('engage');e.tg=this.g.ai.foes(e)[0]||this.g.pl;b.foe=null;b.path=null;b.gk=null;b.bt=0;if(b.t0>this.w.time-3){e.safe=this.w.time+.6}if(b.car)this.R.cars.swap(b,true)}
  arm(e,b){const k=b.gun?(KIND[b.gun.k]?b.gun.k:'dmr'):null;e.fist=!k;const m=b.gun?.k==='coil'?'coil':k||'pistol';e.kind=m==='coil'?'dmr':m;e.k={...KIND[k||'pistol'],armor:1,hp:100};if(!k)Object.assign(e.k,{pref:[0,1.3],burst:[1,1],rpm:88,speed:4.7,mag:999,spread:0});else{e.k.dmg*=1+b.gun.r*.03;e.k.speed=Math.max(3.9,e.k.speed)}e.mag=e.k.mag;e.far=k?clamp(RNG[b.gun.k]*1.35,34,100):6;e.s.arm(m);e.s.gun.visible=!!k;e.burst=0}
  down(b){const e=b.e;b.p.copy(e.p);b.hp=e.hp;if(b.car)this.R.cars.swap(b,false);b.e=null;b.gk=b.car?'drive':null;b.path=null;b.bt=0;this.strip(e)}
  // zdejmuje pełną postać z mapy bez śladu
  strip(e){const w=this.w;e.alive=false;w.rw.removeRigidBody(e.body);for(const c of[e.cH,e.cT,e.cL])w.cols.delete(c.handle);e.s.remove(w);const L=this.g.ai.list,i=L.indexOf(e);if(i>=0)L.splice(i,1)}
  // --- pełna postać: czego chce, gdy nie walczy ---
  want(e){const b=e.prof;b.p.copy(e.p);b.hp=e.hp;if(b.bt>0||b.car)return null;if(!b.gk||b.item?.gone||b.gk==='box'&&b.box?.open||b.gk==='car'&&(!b.ride||b.ride.dead||b.ride.crew[0])||b.gk!=='zone'&&this.urgent(b)||(b.wt=(b.wt||0)+1)>24){b.wt=0;this.goal(b)}if(b.bt>0||!b.tg)return null;if(D2(e.p,b.tg)<1.15&&Math.abs(e.p.y-b.tg.y)<1.6){this.arrive(b);return null}
    // punkt pośredni na trasie, do którego sięga dokładna nawigacja
    let t=b.tg;if(b.path){while(b.path.length>1&&D2(e.p,b.path[0])<7)b.path.shift();if(D2(e.p,b.tg)>26){let i=0;while(i<b.path.length-1&&D2(e.p,b.path[i+1])<30)i++;t=b.path[i]}}const c=this.w.nav.cell(t);if(c<0){if(b.gk==='item'||b.gk==='box'){(b.no=b.no||new Set()).add(b.item?.nid??b.box)}b.gk=null;return null}if(b.lt&&D2(b.lt,e.p)<.5&&(b.ls=(b.ls||0)+1)>5){b.ls=0;(b.no=b.no||new Set()).add(b.item?.nid??b.box);b.gk=null}else if(!b.lt||D2(b.lt,e.p)>=.5){b.ls=0;b.lt=e.p.clone()}return{p:this.w.nav.pos(c).clone(),t:D2(e.p,t)>18?2.2:.9}}
  // czynność w miejscu: leczenie, płyta, podnoszenie; widoczny wróg ją przerywa
  task(e,dt){const b=e.prof;if(b.bt>0){if((e.see||e.lost<.6)&&b.gk!=='heal'){b.bt=0;b.gk=null;e.busy=0;return false}e.busy=1;e.busyAt=b.item?.p||b.box?.p||null;return true}if(e.busy){e.busy=0;e.busyAt=null}
    if(!e.see&&e.lost>3&&(b.hp=e.hp)<58&&b.med>0&&!this.urgent(b)){this.act(b,'heal',3.2);return true}return false}
  // bot bez broni woli szukać łupu, a uciekający przed burzą nie wdaje się w dalekie strzelaniny
  calm(e){const b=e.prof,d=e.know?e.p.distanceTo(e.know):99;return e.fist?!!b.item||d>2.2||!e.see:this.kit(b)<4&&d>18&&e.hp>55?true:d>22&&this.urgent(b)&&this.R.zone.out(b.p)}
  // --- główna pętla ---
  update(dt){const g=this.g,R=this.R,pl=g.pl;this.fr++;this.sh-=dt;const near=R.humans();
    for(const b of this.list){if(!b.alive||b.hu)continue;
      if(b.st==='plane'){if(R.t>=b.jt){b.st='air';b.at=R.t;const q=R.plane.pos(b.jt);b.p.copy(q);b.a0=q.clone();b.team0=1}continue}
      if(b.st==='air'){const k=clamp((R.t-b.at)/b.dur),fall=.40,y0=b.a0.y;const h=k<fall?lerp(y0,52,Math.pow(k/fall,1.25)):lerp(52,b.to.y,(k-fall)/(1-fall)),m=smoothK(k);b.p.set(lerp(b.a0.x,b.to.x,m),h,lerp(b.a0.z,b.to.z,m));b.open=k>=fall;if(k>=1){b.st='ground';b.p.copy(b.to);b.t0=this.w.time;b.seen.add(b.house);b.gk=null}continue}
      if(b.e){if(b.bt>0){b.bt-=dt;if(b.bt<=0){this.fin(b);b.e.busy=0;b.e.busyAt=null}}b.p.copy(b.e.p);b.hp=b.e.hp;continue}
      b.cool=Math.max(0,(b.cool||0)-dt);b.ac=(b.ac||0)+dt;if((b.i+this.fr)%7===0){this.far(b,b.ac);b.ac=0}}
    if((this.ct-=dt)<=0){this.ct=.45;this.pace();this.scan();const z=[];for(const b of this.list){if(!b.alive||b.st!=='ground')continue;let d=1e9;for(const h of near)d=Math.min(d,D2(b.p,h.p)/(h.zoom?1.7:1)+Math.max(0,h.p.y-40)*.8);b.d=d-(b.car?14:0);if(b.e){if(d>ROUT)this.down(b)}else if(d<RIN)z.push(b)}z.sort((a,b)=>a.d-b.d);let n=this.list.filter(b=>b.e).length;for(const b of z){if(n>=20)break;this.up(b);if(b.e)n++}}
    // burza rani też boty, a dalekie mogą w niej zginąć
    if((this.zt=(this.zt||0)+dt)>1){const t=this.zt;this.zt=0;for(const b of this.list){if(!b.alive||b.st!=='ground'||!R.zone.out(b.p))continue;const d=R.zone.dmg*t;if(b.e){b.e.hp-=d;if(b.e.hp<=0&&b.e.alive){b.e.hp=1;b.e.hurt(5,{dir:V(0,-1,0),part:'torso',dot:1,crew:1,st:'zone',by:null})}}else{b.hp-=d;if(b.hp<=0)R.elim(b,null,'zone')}}}
    this.sky(dt)}
  // spadochrony botów na niebie
  sky(dt){const g=this.g,s=this.w.scene,L=this.list.filter(b=>b.st==='air'&&b.alive);if(!L.length&&!this.cm)return;if(!A.air)return;if(!this.cm){this.cm=new THREE.InstancedMesh(A.air.drop.geo.chute,M.worldI,60);this.cm.layers.set(2);this.cm.frustumCulled=false;const G=new THREE.CapsuleGeometry(.24,1.1,3,8),n=G.attributes.position.count;G.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(17),1));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.22),3));this.bm=new THREE.InstancedMesh(G,M.worldI,60);this.bm.layers.set(2);this.bm.frustumCulled=false;s.add(this.cm,this.bm);this.sol=[]}
    if(!L.length){s.remove(this.cm,this.bm);this.cm.dispose();this.bm.dispose();this.cm=null;for(const q of this.sol)q.s.remove(this.w);this.sol=[];return}
    const e=g.rend.cam.position,cl=L.slice().sort((a,b)=>a.p.distanceToSquared(e)-b.p.distanceToSquared(e)).filter(b=>b.p.distanceTo(e)<120).slice(0,7);for(const q of[...this.sol])if(!cl.includes(q.b)){q.s.remove(this.w);this.sol.splice(this.sol.indexOf(q),1)}for(const b of cl)if(!this.sol.some(q=>q.b===b)){const q={b,s:new Soldier(s,'pistol',1)};q.s.gun.visible=false;this.sol.push(q)}
    let c=0,m=0;for(const b of L){const yaw=Math.atan2(-(b.to.z-b.a0.z),b.to.x-b.a0.x);b.ok=damp(b.ok||0,b.open?1:0,4,dt);if(b.ok>.03){const k=b.ok;this.cm.setMatrixAt(c++,_m.compose(_p.set(b.p.x,b.p.y+3.1,b.p.z),_q.setFromAxisAngle(UP,yaw),_s.set(1.15*k,1.05*k,1.15*k)))}const q=this.sol.find(q=>q.b===b);if(q){q.s.root.position.copy(b.p);q.s.root.rotation.set(0,yaw,b.open?0:-1.15);q.s.update(dt,{air:1,speed:0,aim:0});q.s.gun.visible=false}else this.bm.setMatrixAt(m++,_m.compose(_p.set(b.p.x,b.p.y+.9,b.p.z),_q.setFromAxisAngle(b.open?UP:ZA,b.open?yaw:1.2),_s.set(1,1,1)))}this.cm.count=c;this.bm.count=m;this.cm.visible=c>0;this.bm.visible=m>0;this.cm.instanceMatrix.needsUpdate=this.bm.instanceMatrix.needsUpdate=true}
  end(){const s=this.w.scene;if(this.cm){s.remove(this.cm,this.bm);this.cm=null}for(const q of this.sol||[])q.s.remove(this.w);this.sol=[];for(const h of this.w.houses){h.pop=h.looted=0}}
}
const smoothK=k=>k<.12?k*k*4:Math.min(1,.0576+(k-.12)*1.071),_m=new THREE.Matrix4(),_p=V(),_s=V(),_q=new THREE.Quaternion(),UP=V(0,1,0),ZA=V(0,0,1);
