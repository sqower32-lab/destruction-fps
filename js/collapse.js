// Zapadanie: każda płyta stropu i dachu zna swoje podpory (ściany, słupy, belki, sąsiednie płyty).
// Gdy zostaje mniej niż połowa podparcia, płyta trzeszczy, a potem spada razem z meblami i ścianami nad nią.
import * as THREE from 'three';
import {clamp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TH=.56;
export const TOPPLE=new Set(['rack','rack_p','bookshelf','wardrobe','server','counter','zlew','radiator','fence','ebox','pipe']);
export class Structure{
  constructor(w,statics){this.w=w;w.struct=this;this.stat=statics;this.queue=[];this.wait=0;this.count=0;
    const F=this.floors=w.panels.filter(p=>p.floor),W=w.panels.filter(p=>!p.floor&&!p.group);
    for(const f of F){f.x0=f.o[0];f.x1=f.o[0]+f.W;f.z0=f.o[2];f.z1=f.o[2]+f.H;f.bot=f.o[1]-f.T/2;f.top=f.o[1]+f.T/2;f.sup=[];f.nb=[];f.up=[];f.down=[];f.st=0}
    const seg=(p)=>p.ax==='x'?[p.o[0],p.o[0]+p.W,p.o[2],p.o[2]]:[p.o[0],p.o[0],p.o[2],p.o[2]+p.W],over=(f,s,e=.2)=>{const a=Math.min(f.x1+e,s[1])-Math.max(f.x0-e,s[0]),b=Math.min(f.z1+e,s[3])-Math.max(f.z0-e,s[2]);return a<-1e-6||b<-1e-6?0:Math.max(a,b,.01)};
    for(const p of W){const s=seg(p),y0=p.o[1],y1=y0+p.H;p.below=[];p.above=[];for(const f of F){const l=over(f,s);if(!l)continue;if(Math.abs(y1-f.bot)<.12){f.sup.push({p,w:p.column?1.5:l*(p.H<3?.5:1),r:p.ax==='x'?[Math.max(0,f.x0-s[0]),Math.min(p.W,f.x1-s[0])]:[Math.max(0,f.z0-s[2]),Math.min(p.W,f.z1-s[2])]});p.above.push(f);f.down.push(p)}if(Math.abs(y0-f.top)<.12){p.below.push(f);f.up.push(p)}}}
    // ściana piętra bez stropu pod sobą stoi na ścianie parteru
    for(const p of W)if(p.o[1]>1&&!p.below.length&&!statics.length){p.under=W.filter(q=>q!==p&&q.ax===p.ax&&Math.abs(q.o[1]+q.H-p.o[1])<.06&&Math.abs((p.ax==='x'?q.o[2]-p.o[2]:q.o[0]-p.o[0]))<.1&&(p.ax==='x'?q.o[0]<p.o[0]+p.W-.05&&q.o[0]+q.W>p.o[0]+.05:q.o[2]<p.o[2]+p.W-.05&&q.o[2]+q.W>p.o[2]+.05));for(const q of p.under)(q.over=q.over||[]).push(p)}
    // belki i wieniec obwodowy są niezniszczalne: trzymają szkielet budynku
    for(const f of F)for(const s of statics)if(Math.abs(s[4]-f.bot)<.4)f.st+=over(f,s)*(s[5]||1);
    // w Zombie na piętrach stoją automaty i radiostacja, więc stropy nie zapadają się całymi płytami
    const zo=!!w.map?.zom;if(zo)for(const f of F)f.st+=99;
    for(const f of F)for(const g of F)if(f!==g&&Math.abs(f.o[1]-g.o[1])<.3){const dx=Math.min(f.x1,g.x1)-Math.max(f.x0,g.x0),dz=Math.min(f.z1,g.z1)-Math.max(f.z0,g.z0);if(dx>-.02&&dz>-.02&&Math.max(dx,dz)>.4)f.nb.push({p:g,w:Math.max(dx,dz)*.14})}
    // domy: bryły pełnej wysokości na parterze niosą resztę; gdy zostanie ich za mało, wali się cały budynek
    this.houses=(w.houses||[]).filter(h=>!h[5]&&!zo).map(h=>this.mkHouse(h));
    for(const f of F)f.S0=this.load(f)||1}
  // spis brył jednego domu
  mkHouse([x0,z0,x1,z1,n]){const w=this.w;const e=.35,inn=p=>{const s=p.floor?[(p.x0+p.x1)/2,(p.z0+p.z1)/2]:p.ax==='x'?[p.o[0]+p.W/2,p.o[2]]:[p.o[0],p.o[2]+p.W/2];return s[0]>x0-e&&s[0]<x1+e&&s[1]>z0-e&&s[1]<z1+e},all=w.panels.filter(p=>!p.group&&inn(p)),h={x0,z0,x1,z1,n,all,low:all.filter(p=>!p.floor&&p.o[1]<.5&&p.H>3).map(p=>({p,w:p.column?1.5:p.outer?p.W:p.W*.4,r:[0,p.W]})),fl:all.filter(p=>p.floor)};for(const p of all)p.house=h;h.S0=h.low.reduce((a,q)=>a+q.w,0)||1;return h}
  // nośność ściany liczona lokalnie: tylko fragment pod tą płytą; mocno podziurawiony nie niesie nic
  // liczy się tylko mur ciągły od podłogi do stropu, a nadproże niesie tyle, ile ściany po jego bokach: resztki wiszące u sufitu nie trzymają nic
  carry(a){const p=a.p;if(p.alive<=0)return 0;if(p.H<3&&!p.anc.b){const s=l=>l?.length?Math.max(0,...l.filter(q=>q.H>=3).map(q=>this.stem(q,0,q.W))):-1,L=s(p.pl),R=s(p.pr),k=L<0&&R<0?1:L<0?R:R<0?L:Math.min(L,R)*.7+Math.max(L,R)*.3;return k*clamp((p.alive-.3)/.6,0,1)}return this.stem(p,a.r[0],a.r[1])}
  stem(p,r0,r1){if(p.alive<=0||p.baseOk===0)return 0;if(p.alive>=.999||!p.cells)return 1;if(p.column||r1-r0<.3){r0=0;r1=p.W}const n=Math.max(2,Math.round((r1-r0)/.4));let ok=0;for(let i=0;i<n;i++){const u=r0+(i+.5)*(r1-r0)/n;let k=0;for(let j=0;j<8;j++)if(p.solidAt(clamp(u,.02,p.W-.02),p.H*(j+.5)/8))k++;if(k>=7)ok++}return ok/n}
  load(f){let s=f.st;for(const a of f.sup)s+=a.w*this.carry(a);for(const a of f.nb)s+=a.w*(a.p.fallen||a.p.alive<.35?0:a.p.alive);return s}
  // czy komórka ściany naprawdę ma o co się oprzeć
  base(p){if(p.under?.length){let n=0;for(let i=0;i<5;i++)if(this.held(p,(i+.5)*p.W/5))n++;return n/5}if(!p.below?.length)return 1;let n=0;for(let i=0;i<5;i++)if(this.at(p.below,p.tf((i+.5)*p.W/5,0,0)))n++;return n/5}
  held(p,u){const k=p.ax==='x'?0:2,x=p.o[k]+u;return p.under.some(q=>{const v=x-q.o[k];return v>-.1&&v<q.W+.1&&q.alive>0&&q.solidAt(clamp(v,.04,q.W-.04),q.H-.06)})}
  at(l,q){let any=0;for(const f of l){const u=q[0]-f.x0,v=q[2]-f.z0;if(u<-.15||v<-.15||u>f.W+.15||v>f.H+.15)continue;any=1;if(f.solidAt(clamp(u,.05,f.W-.05),clamp(v,.05,f.H-.05)))return true}return!any}
  anchored(p,c){if(p.doom)return false;if(p.floor)return c.anc&&!p.fallen&&this.edge(p,c);const a=p.anc;if(c.el&&a.l||c.er&&a.r)return true;if(c.eb&&a.b&&(p.under?.length?this.held(p,c.u):!p.below?.length||this.at(p.below,p.tf(c.u,0,0))))return true;if(c.et&&a.t&&(p.H<3||p.baseOk!==0)&&(!p.above?.length||this.at(p.above,p.tf(c.u,p.H,0))))return true;return false}
  // krawędź płyty trzyma się tylko tam, gdzie jest sąsiednia płyta, belka albo ściana
  edge(f,c){if(f.alive>.97)return true;const e=.12;for(const[on,u,v]of[[c.el,-e,c.v],[c.er,f.W+e,c.v],[c.eb,c.u,-e],[c.et,c.u,f.H+e]]){if(!on)continue;const x=f.x0+u,z=f.z0+v;for(const a of f.nb){const n=a.p;if(!n.fallen&&n.alive>.45&&x>n.x0-.02&&x<n.x1+.02&&z>n.z0-.02&&z<n.z1+.02&&n.solidAt(clamp(x-n.x0,.02,n.W-.02),clamp(z-n.z0,.02,n.H-.02)))return true}
      for(const s of this.stat)if(Math.abs(s[4]-f.bot)<.4&&x>s[0]-.3&&x<s[1]+.3&&z>s[2]-.3&&z<s[3]+.3)return true;for(const a of f.sup){const p=a.p;if(p.alive<=0)continue;const w=p.ax==='x'?x-p.o[0]:z-p.o[2],d=p.ax==='x'?z-p.o[2]:x-p.o[0];if(Math.abs(d)<.35&&w>-.2&&w<p.W+.2&&p.solidAt(clamp(w,.03,p.W-.03),p.H-.06))return true}}return false}
  // po zmianie panelu: sprawdź płyty, które podpierał
  changed(p){if(p.floor){if(!p.fallen&&p.alive<.42)this.plan(p,.05);for(const n of p.nb){this.check(n.p);if(p.al0!==p.alive&&n.p.cells&&n.p.alive<1&&!n.p.fallen)this.w.touched.add(n.p)}p.al0=p.alive;for(const q of p.up)this.wall(q);for(const q of p.down)if(q.cells&&q.alive>0&&q.alive<1)this.w.touched.add(q)}else{for(const f of p.above||[])this.check(f);for(const q of p.over||[])this.wall(q);if(p.house&&!p.house.raze&&p.o[1]<.5)this.assess(p.house)}}
  assess(h){if(h.sky)return;let s=0,cx=0,cz=0,l=0;const H=[0,0,0,0],mx=(h.x0+h.x1)/2,mz=(h.z0+h.z1)/2;for(const q of h.low){const k=this.carry(q),m=q.p.ax==='x'?[q.p.o[0]+q.p.W/2,q.p.o[2]]:[q.p.o[0],q.p.o[2]+q.p.W/2];s+=q.w*k;H[m[0]<mx?0:1]+=q.w*k;H[m[1]<mz?2:3]+=q.w*k;if(k<.5){const c=q.p.ax==='x'?[q.p.o[0]+q.p.W/2,q.p.o[2]]:[q.p.o[0],q.p.o[2]+q.p.W/2];cx+=c[0]*q.w;cz+=c[1]*q.w;l+=q.w}}h.k=s/h.S0;h.H0||=[0,1,2,3].map(i=>h.low.reduce((a,q)=>{const m=q.p.ax==='x'?[q.p.o[0]+q.p.W/2,q.p.o[2]]:[q.p.o[0],q.p.o[2]+q.p.W/2];return a+((i<2?(m[0]<mx)===(i===0):(m[1]<mz)===(i===2))?q.w:0)},0)||1);h.side=Math.min(...H.map((v,i)=>v/h.H0[i]));
    // za mało ścian w sumie albo jedna połowa budynku bez oparcia
    if(h.k<.5||h.side<.24)this.raze(h,l?[cx/l,cz/l]:[(h.x0+h.x1)/2,(h.z0+h.z1)/2])}
  // zawalenie całego domu: trzask i pył jako ostrzeżenie, potem fala od najsłabszej strony; parter pęka, stropy, ściany piętra i dach lecą w dół
  raze(h,[cx,cz]){h.raze=1;const w=this.w,by=w.lastBy;if(by==='player')w.onRazed?.(w.lastK);const d=(x,z)=>Math.hypot(x-cx,z-cz),mid=p=>p.floor?[(p.x0+p.x1)/2,(p.z0+p.z1)/2]:p.ax==='x'?[p.o[0]+p.W/2,p.o[2]]:[p.o[0],p.o[2]+p.W/2],C=V((h.x0+h.x1)/2,2.5,(h.z0+h.z1)/2),near=C.distanceTo(w.warm||C);w.audio?.creak(C);w.later(.45,()=>w.audio?.creak(C));if(near<34)w.onRaze?.(near<Math.hypot(h.x1-h.x0,h.z1-h.z0)/2+1);w.noise?.(C,60,'boom');
    for(let i=0;i<10;i++)w.later(i*.09,()=>{w.shake=Math.max(w.shake,clamp(.35-near/90));const x=rnd(h.x0,h.x1),z=Math.random()<.5?h.z0:h.z1;w.fx?.dust(V(x,rnd(2.6,3.5),z),[.62,.6,.56],2,.8)});
    const T=1.15,ev=[],at=(t,f)=>ev.push([t,f]),smash=(p,t,r,k)=>at(t,()=>{if(p.alive<=0||p.doom)return;w.lastBy=by;p.doom=1;p.fracture();const n=Math.max(1,Math.round(p.W/1.6*k));for(let i=0;i<n;i++){const o=p.hit((i+rnd(.3,.7))*p.W/n,p.H*rnd(.2,.8),r,900,V(rnd(-.4,.4),-1,rnd(-.4,.4)),1,.5);if(o.length)w.spawnCells(p,o,.5)}w.touched.add(p)});
    let end=0;for(const p of h.all){const[x,z]=mid(p),k=T+d(x,z)*.045,y=p.o[1];end=Math.max(end,k);if(p.floor)at(k+(y>5?.26:.05)+rnd(0,.08),()=>{w.lastBy=by;if(!p.fallen){p.plan=1;this.fall(p)}});else y<.5?smash(p,k+rnd(0,.06),.9,1):smash(p,k+(y<4.6?.13:.28)+rnd(0,.05),.45,.5)}
    // zdarzenia rozłożone tak, żeby w jednej klatce pękały najwyżej dwa elementy
    ev.sort((a,b)=>a[0]-b[0]);let lt=0;for(const e of ev){lt=Math.max(e[0],lt+.0095);w.later(lt,e[1])}end=Math.max(end,lt-.3);
    // meble i drzwi idą pod gruz, beczki zostawiamy w spokoju, żeby seria wybuchów nie przyszła znikąd
    const inn=(x,z,e=.3)=>x>h.x0-e&&x<h.x1+e&&z>h.z0-e&&z<h.z1+e;
    for(const q of w.doors)if(!q.broken&&inn(q.x+(q.ax==='x'?q.w/2:0),q.z+(q.ax==='z'?q.w/2:0)))w.later(T+d(q.x,q.z)*.045+.1,()=>{if(q.broken)return;const o=q.p.hit(q.p.W/2,q.p.H/2,4,9999,V(0,-1,0),1,.4);if(o.length)w.spawnCells(q.p,o,.4)});
    for(const p of w.props)if(p.alive&&!p.o.ghost&&!p.d.explosive){const t=p.body.translation();if(inn(t.x,t.z,-.1)&&t.y<8)w.later(T+d(t.x,t.z)*.045+rnd(.5,.75),()=>{if(p.alive&&!p.o.ghost)w.hurtProp(p,p.o.lamp?999:1500*rnd(.3,1),null,V(0,-1,0))})}
    for(const l of w.lamps)if(!l.prop?.alive&&l.on!==false&&inn(l.x,l.z))w.later(T,()=>w.lampOff(l));
    // schody w środku i przy ścianie też się walą, razem z podestem na dach
    const by_=(x0,z0,x1,z1)=>{const x=(x0+x1)/2,z=(z0+z1)/2;return x>h.x0-1.8&&x<h.x1+1.8&&z>h.z0-1.8&&z<h.z1+1.8};
    for(const s of w.stairs||[])if(!s.off&&by_(s.x0,s.z0,s.x1,s.z1)){s.off=1;const t=T+d((s.x0+s.x1)/2,(s.z0+s.z1)/2)*.045+.25;s.st.forEach((q,i)=>w.later(t+(s.st.length-i)*.022,()=>w.dropSolid(q)));w.later(t+.5,()=>{w.nav.flat(s.x0,s.z0,s.x1,s.z1);const c=V((s.x0+s.x1)/2,1.2,(s.z0+s.z1)/2);w.audio?.debris(c,'concrete',1);w.fx?.dust(c,[.62,.6,.56],8,1.6);w.gi?.dirty(c.x,1.5,c.z,6)})}
    for(const s of w.trim||[])if(!s.off&&by_(s.b[0],s.b[2],s.b[3],s.b[5]))w.later(T+.15+Math.random()*.4,()=>w.dropSolid(s));for(const[i,g]of(w.glows||[]).entries())if(!g.off&&!g.keep&&by_(g.x,g.z,g.x,g.z)){g.off=1;w.later(T+.3,()=>w.glowSet(i,0))}
    for(const s of w.posts||[])if(!s.off&&by_(s.b[0],s.b[2],s.b[3],s.b[5]))w.later(T+.6,()=>{w.dropSolid(s);w.nav.flat(s.b[0],s.b[2],s.b[3],s.b[5]);w.fx?.dust(V((s.b[0]+s.b[3])/2,1.5,(s.b[2]+s.b[5])/2),[.62,.6,.56],8,1.8)});
    this.heap(h,end+.35);
    w.later(T+.5,()=>{w.lastBy=by;w.audio?.collapse(C);w.shake=Math.max(w.shake,clamp(1.1-near/40));w.fx?.dust(V(C.x,1,C.z),[.62,.58,.53],16,3.2)});for(let i=0;i<14;i++)w.later(T+.5+i*.09,()=>{const a=rnd(6.283);w.fx?.dust(V(C.x+Math.cos(a)*(h.x1-h.x0)*.55,rnd(.4,1.4),C.z+Math.sin(a)*(h.z1-h.z0)*.55),[.6,.57,.52],3,2.8)});
    w.later(T+1.1,()=>{for(const g of w.panes)if(g.on&&inn(g.x,g.z,.4))w.breakGlass(g,null,null,true)});w.later(end+1.6,()=>{for(const p of h.all)if(p.cells&&p.alive>0)w.touched.add(p)})}
  // gruzowisko: stosy brył z materiałów budynku wyłaniają się z pyłu, gdy opadną stropy
  heap(h,t){const w=this.w,hi=w.q.rubble,n=Math.round(clamp((h.x1-h.x0)*(h.z1-h.z0)/144,.5,2)*(hi>900?760:hi>400?460:260)),W=h.all.filter(p=>!p.floor&&p.outer),m0=W[0]?.mat.chunk,mt=m0==='metal'?['metal','concrete','metal']:m0==='brick'?['brick','concrete','brick','wood']:['concrete','concrete','brick','wood'],P=[];
    const X=h.x1-h.x0,Z=h.z1-h.z0,N=Math.round(clamp(X*Z/22,4,12));for(let i=0;i<N;i++)P.push([rnd(h.x0+.8,h.x1-.8),rnd(h.z0+.8,h.z1-.8),rnd(1.5,2.9),rnd(.55,1.05)]);for(let i=0;i<N;i++){const e=Math.random()*4|0,u=Math.random();P.push([e<2?h.x0+u*X:e===2?h.x0:h.x1,e<2?(e?h.z0:h.z1):h.z0+u*Z,rnd(.9,1.7),rnd(.3,.6)])}
    const G={},Q=new THREE.Quaternion(),M4=new THREE.Matrix4(),free=(x,z)=>!w.statBox?.some(b=>x>b[0]&&x<b[3]&&z>b[2]&&z<b[5]);
    for(let i=0;i<n;i++){const[px,pz,r,H]=P[i%P.length],a=rnd(6.283),k=Math.sqrt(Math.random()),x=px+Math.cos(a)*r*k,z=pz+Math.sin(a)*r*k;const top=H*(1-k)**.8,m=mt[Math.random()*mt.length|0],g=m+(Math.random()*3|0),s=m==='wood'?V(rnd(.08,.14),rnd(.7,1.7),rnd(.05,.1)):m==='brick'?(Math.random()<.45?V(.25,.12,.12).multiplyScalar(rnd(.9,1.2)):V(rnd(.3,.8),rnd(.25,.5),rnd(.2,.27))):m==='metal'?V(rnd(.4,1.2),rnd(.3,.9),.05):V(rnd(.3,1.1),rnd(.25,.75),rnd(.15,.32));if(!free(x,z))continue;
      m==='wood'?Q.setFromEuler(new THREE.Euler(rnd(1.2,1.9),rnd(6.283),rnd(-.3,.3))):Q.setFromEuler(new THREE.Euler(rnd(-.7,.7),rnd(6.283),rnd(-.7,.7)));(G[g]=G[g]||[]).push(M4.compose(V(x,rnd(.02,.7)*top+.03,z),Q,s).clone())}
    const R=new THREE.Group(),A_=w.debris.im;for(const g in G){const m=g.slice(0,-1),o=A_[m]?.[+g.slice(-1)];if(!o)continue;const I=new THREE.InstancedMesh(o.geometry,o.material,G[g].length);G[g].forEach((e,i)=>I.setMatrixAt(i,e));I.computeBoundingSphere();I.layers.set(2);R.add(I)}
    R.position.y=-1.1;R.visible=false;w.scene.add(R);const st=18;for(let i=0;i<=st;i++)w.later(t+i*.045,()=>{R.visible=true;R.position.y=-1.1*(1-i/st)**2;R.updateMatrixWorld(true);if(i===st){for(const c of R.children)c.layers.set(1);w.rend.shDirty=true}});h.R=R}
  wall(q){if(q.alive<=0)return;const b=this.base(q);q.baseOk=b>.2?1:0;if(q.o[1]>1&&(b<.75||q.cells&&q.alive<1)){q.fracture();this.w.touched.add(q)}}
  check(f){if(f.fallen||f.plan)return;if(this.load(f)/f.S0<TH)this.plan(f,rnd(.35,.75))}
  plan(f,t){if(f.plan||f.fallen)return;f.plan=1;this.queue.push({f,t});const w=this.w,c=V((f.x0+f.x1)/2,f.bot-.1,(f.z0+f.z1)/2);w.audio?.creak(c);for(let i=0;i<4;i++)w.fx?.dust(V(rnd(f.x0,f.x1),f.bot-.05,rnd(f.z0,f.z1)),[.62,.6,.56],2,.5)}
  update(dt){this.wait-=dt;for(const q of this.queue)q.t-=dt;if(this.wait>0)return;const i=this.queue.findIndex(q=>q.t<=0);if(i<0)return;const q=this.queue.splice(i,1)[0];this.wait=.09;this.fall(q.f)}
  fall(f){const w=this.w;if(f.fallen)return;f.fallen=1;this.count++;w.stats.collapsed=(w.stats.collapsed||0)+1;f.fracture();w.touched.add(f);const c=V((f.x0+f.x1)/2,f.o[1],(f.z0+f.z1)/2);w.audio?.collapse(c);w.fx?.dust(V(c.x,f.bot-.3,c.z),[.6,.57,.53],10,1.5);w.shake=Math.max(w.shake,clamp(.9-c.distanceTo(w.warm||c)/22));w.noise?.(c,40,'boom');w.onCollapse?.(c);
    for(const l of w.lamps)if(l.prop?.alive&&this.inside(f,l.x,l.z)&&Math.abs(l.y-f.bot)<.4)w.lampOff(l);
    // spadająca płyta miażdży górę ścian działowych pod sobą, żeby nie zawisła na resztkach
    for(const p of f.down){if(p.column||p.alive<=0||p.door)continue;if(p.outer)continue;const a=p.ax==='x'?Math.max(0,f.x0-p.o[0]):Math.max(0,f.z0-p.o[2]),b=p.ax==='x'?Math.min(p.W,f.x1-p.o[0]):Math.min(p.W,f.z1-p.o[2]);for(let u=a+.3;u<b;u+=.9){const o=p.hit(u,p.H-.15,rnd(.55,.95),2000,V(0,-1,0),1,.4);if(o.length)w.spawnCells(p,o,.35)}}
    this.release(f.x0,f.z0,f.x1,f.z1,f.top)}
  inside(f,x,z,e=.05){return x>f.x0-e&&x<f.x1+e&&z>f.z0-e&&z<f.z1+e}
  // wszystko, co leżało na płycie, traci oparcie
  release(x0,z0,x1,z1,y){const w=this.w,inn=(x,h,z,e=.25)=>x>x0-e&&x<x1+e&&z>z0-e&&z<z1+e&&h>y-.2&&h<y+2.6;for(const p of w.props){if(!p.alive||p.o.lamp)continue;const t=p.body.translation();if(!inn(t.x,t.y,t.z))continue;if(p.o.ghost){const h=w.floorAt(p.x,y-.4,p.z,9);p.body.setTranslation({x:p.x,y:h,z:p.z},false);p.y=h;w.setProp(p);const k=w.pickups?.find(k=>k.p===p);if(k)k.y=h;continue}w.makeDyn(p);p.body.wakeUp();p.awake=true}
    for(const d of w.doors)if(!d.broken&&inn(d.x+(d.ax==='x'?d.w/2:0),d.y+.1,d.z+(d.ax==='z'?d.w/2:0),.05)){const o=d.p.hit(d.p.W/2,d.p.H/2,4,9999,V(0,-1,0),1,.4);if(o.length)w.spawnCells(d.p,o,.4)}
    w.debris.dropAt(inn);w.bits.dropAt(inn);w.rubble.dropAt(inn);w.dress?.dropAt(inn);for(const e of w.ai?.list||[])if(!e.alive&&e.s.rag?.off&&inn(e.s.hp.x,e.s.hp.y,e.s.hp.z))e.s.root.visible=false}
  // uderzenie spadającej płyty rani tych, którzy stoją pod nią
  crush(s,v){const w=this.w,t=s.body.translation(),r=.55+Math.sqrt(s.cells.length)*.2;if(s.cells.length<5||v<3.2)return;const by=w.lastBy,k=clamp(v/9,.4,1)*Math.min(170,34+s.cells.length*9);for(const e of[...w.ai?.list||[]])if(e.alive&&Math.hypot(e.p.x-t.x,e.p.z-t.z)<r&&t.y>e.p.y-.3&&t.y<e.p.y+2.5)e.hurt(k,{dir:V(0,-1,0),part:'torso',from:null,by,crush:1,st:by==='player'?w.lastSt:null});const p=w.ai?.pl;if(p?.alive&&Math.hypot(p.p.x-t.x,p.p.z-t.z)<r&&t.y>p.p.y-.3&&t.y<p.p.y+2.4)p.hurt(k*.42,t,'crush',by==='player'?null:by)}
}
