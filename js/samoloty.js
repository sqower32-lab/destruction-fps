// Samoloty desantowe: rozkład lotów liczony z czasu meczu (u wszystkich graczy taki sam), kabina, po której można chodzić, skok przez rampę, spadochrony botów i zestrzeliwanie.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {GRP} from './config.js';
import {clamp,damp,rnd,pick,angDiff,lerp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const SP=24,APP=9,GAP=5.4,N=8,TAIL=13,ALT=58,CAP=14,FL=.37,HP=2300;
const SEAT=[];for(const x of[2.4,1.3,.2,-.9,-2.0,-3.1,-4.2])for(const z of[-.62,.62])SEAT.push([x,z]);
export class Wing{
  // D = {form:[4 loty w szyku], paths:[loty pojedyncze]}, lot = [x,z,dx,dz,sekundy otwartej rampy]
  constructor(g,D,md){const w=this.w=g.w;this.g=g;this.md=md;this.sky=1;w.fleet=this;this.T=0;this.on=1;const P=l=>l.map(([x,z,dx,dz,s])=>{const k=Math.hypot(dx,dz)||1;return{x,z,dx:dx/k,dz:dz/k,w:s,yaw:Math.atan2(-dz,dx)}});this.F=P(D.form);this.P=P(D.paths);this.b=[];const R=w.R;
    for(let i=0;i<N;i++){const body=w.rw.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-80,-90,0)),b={i,body,seats:new Set(),hp:HP,sunk:-1e9,sA:-1,x:-300,y:-90,z:0,vis:false,yaw:0,pt:0,rl:0,cs:[]};for(const[c,h]of[[[-.6,1.5,0],[8.2,1.35,1.5]],[[.8,2.2,0],[1.5,.22,10.5]],[[-8.6,3.0,0],[1.1,1.6,.25]]]){const k=w.rw.createCollider(R.ColliderDesc.cuboid(...h).setTranslation(...c).setCollisionGroups(GRP.world),body);w.cols.set(k.handle,{t:'s',lay:'metal',barka:b});b.cs.push(k)}
      const G=b.g=new THREE.Group(),add=(q,x,y,z)=>{const m=new THREE.Mesh(q,M.world);m.layers.set(2);m.position.set(x,y,z);G.add(m);return m};b.out=add(A.air.cargo.geo.body,-1,-1.4,0);b.pr=[1,-1].map(z=>add(A.air.cargo.geo.prop,2.72,.95,4.2*z));b.in=add(A.br.ladownia,0,0,0);b.in.visible=G.visible=false;b.lamp=new THREE.Mesh(LG,new THREE.MeshBasicMaterial());b.lamp.position.set(-6.30,2.30,1.20);G.add(b.lamp);w.scene.add(G);this.b.push(b)}
    for(const b of this.b)this.move(b,0)}
  get waves(){return this.on}
  // lot numer s: pierwsze cztery samoloty lecą razem, potem co kilka sekund nadlatuje następny z innego kierunku
  plan(i,T){if(i<4&&T<APP+TAIL)return{A:APP,p:this.F[i]};const s0=(i-4+N)%N,s=s0+N*Math.max(0,Math.ceil((T-TAIL-APP-(s0+1)*GAP)/(N*GAP)));return{A:APP+(s+1)*GAP,p:this.P[s%this.P.length]}}
  at(i,T){const{A:a,p}=this.plan(i,T),k=T-a;return{A:a,p,t:-k,k,x:p.x+p.dx*SP*k,z:p.z+p.dz*SP*k,vis:k>-APP-.2&&k<TAIL,u:k>0&&k<p.w?1:0}}
  down(b){return b.sA===b.st?.A}
  // miejsce w samolocie, który zaraz doleci nad dolinę
  seat(who){const me=who==='player',hu=me||who?.hu;let b=null,bs=-1e9;for(const q of this.b){const p=this.at(q.i,this.T);if(q.sA===p.A||q.seats.size>=CAP)continue;if(this.T<3){if(q.i>3)continue;const s=(hu?(q.i===1?50:0):-q.seats.size*5-(q.i===1?5:0))+rnd(1);if(s>bs){bs=s;b=q}continue}if(p.t<2.0||p.t>8.8)continue;const s=-p.t-q.seats.size*.1;if(s>bs){bs=s;b=q}}if(!b)return null;let k=-1;const o=hu?[8,9,6,7,10,11]:[...SEAT.keys()].sort(()=>Math.random()-.5);for(const j of o)if(!b.seats.has(j)){k=j;break}if(k<0)k=SEAT.findIndex((_,j)=>!b.seats.has(j));if(k<0)return null;b.seats.add(k);const[x,z]=SEAT[k];return{p:V(b.x,ALT,b.z),boat:b,x,z}}
  free(){if(this.T<3)return true;return this.b.some(q=>{const p=this.at(q.i,this.T);return q.sA!==p.A&&q.seats.size<CAP&&p.t>2.2&&p.t<8.8})}
  eta(){let t=99;for(const q of this.b){const p=this.at(q.i,this.T);if(q.sA===p.A)continue;t=Math.min(t,p.t>2.2?Math.max(0,p.t-8.8):p.t+GAP*N-8.8)}return t}
  loc(b,x,y,z,o=V()){return o.set(x,y,z).applyEuler(_e.set(0,b.yaw,b.pt,'YXZ')).add(_o.set(b.x,b.y,b.z))}
  board(e,c){const b=c.boat,q={b,x:c.x,z:c.z,A:this.at(b.i,this.T).A,vx:0,vz:0};this.move(b,0);if(e==='player'){const p=this.g.pl;p.bt=q;p.sky=0;p.chute=0;p.yaw=b.yaw+Math.PI/2;p.pitch=-.04;p.safe=this.w.time+30;this.put(p,q);p.sync();this.told=0}else{e.bt=q;e.yaw=b.yaw;e.safe=this.w.time+30;e.path=null;e.chute=0;q.L=null}}
  put(p,q){this.loc(q.b,q.x,FL+(q.x<-6.3?-(-6.3-q.x)*.36:0),q.z,p.p)}
  // --- gracz w kabinie ---
  me(p,dt,f,r,mx,mz){const q=p.bt,b=q.b,w=this.w,i=p.in,s=b.st,c=Math.cos(b.yaw),n=Math.sin(b.yaw),wx=(f.x*mz+r.x*mx)*3.4,wz=(f.z*mz+r.z*mx)*3.4,go=s.u>0&&!this.down(b)||this.down(b),hit=i.hit('jump');if(s.A!==q.A){this.leave(p,q);return}
    if(go&&!this.told){this.told=1;this.g.audio.chime(1);if(!this.down(b))this.g.ui.banner('Rampa otwarta',i.touch?'Dotknij skoku i sam wybierz, gdzie wylądujesz':'Spacja: skok. Sam wybierz, gdzie wylądujesz')}
    q.vx=damp(q.vx,q.j?-7.5:wx*c-wz*n,9,dt);q.vz=damp(q.vz,q.j?-q.z*4:wx*n+wz*c,9,dt);q.x=clamp(q.x+q.vx*dt,go?-9.8:-6.1,3.0);q.z=clamp(q.z+q.vz*dt,-.95,.95);if(go&&(hit||s.k>s.p.w-1.1||this.down(b)&&w.time-b.dT>1.4))q.j=1;
    p.cr=damp(p.cr,0,14,dt);p.setH(lerp(1.78,1.08,p.cr));this.put(p,q);p.v.set(s.p.dx*SP,0,s.p.dz*SP);p.gr=true;p.air=0;p.sprint=false;p.slide=0;p.mant=null;p.surf='metal';const v=Math.hypot(q.vx,q.vz);p.bob+=v*dt*1.9;p.bobA=damp(p.bobA,clamp(v/5),8,dt);if((q.st=(q.st||0)+v*dt)>1.5){q.st=0;w.audio?.step(p.p,'metal',.6)}w.shake=Math.max(w.shake,.05+.03*Math.sin(this.T*3.1)+(this.down(b)?.3:0));
    if(q.x<-9.4)this.leave(p,q);else{p.sync();p.setCam(dt)}}
  leave(p,q){const b=q.b,s=b.st;this.loc(b,-10.4,-.9,q.z*.3,p.p);p.bt=null;p.v.set(b.vx*.55,1.2,b.vz*.55);p.gr=false;p.air=.2;p.sky=1;p.skT=0;p.safe=this.w.time+2.4;p.sync();p.setCam(.016);this.g.audio.whistle?.(p.p);this.g.ui.toast(p.in.touch?'Skok: spadochron':'Spacja: spadochron');void s}
  // po skoku: pilnuje granic mapy i otwiera spadochron, zanim będzie za późno
  fall(p,dt){const w=this.w,B=w.map.b;if(!p.alive||p.bt){p.sky=0;return}p.skT+=dt;if(p.skT>.3&&(p.gr||p.veh)){p.sky=0;p.chute=0;return}const m=4.5;for(const[k,a,c]of[['x',B.x0+m,B.x1-m],['z',B.z0+m,B.z1-m]]){if(p.p[k]<a){p.p[k]=a;p.v[k]=Math.max(0,p.v[k]);p.sync()}else if(p.p[k]>c){p.p[k]=c;p.v[k]=Math.min(0,p.v[k]);p.sync()}}
    const h=p.p.y-w.floorAt(p.p.x,p.p.y+.3,p.p.z,90);if(!p.chute&&h<19&&h>2.5&&p.v.y<-6){p.chute=1;p.onChute?.(1)}if(p.chute)p.safe=Math.max(p.safe,h>16?w.time+.3:0);else w.shake=Math.max(w.shake,.06)}
  // --- bot: czeka w kabinie, skacze nad swoim celem i leci na spadochronie tam, gdzie chce wylądować ---
  bot(e,dt){const q=e.bt,b=q.b,w=this.w,s=b.st,g=this.g,pl=g.pl;if(!q.f){const mine=pl.bt?.b===b;if(!q.L){q.L=this.md.land(e);const a=(q.L.x-s.p.x)*s.p.dx+(q.L.z-s.p.z)*s.p.dz;q.jt=clamp(a/SP-rnd(.1,1.3),rnd(.1,.7),s.p.w-rnd(.1,.6))}
      this.put(e,q);e.v.set(b.vx,0,b.vz);e.yaw=b.yaw+Math.PI+Math.sin(w.time*.8+e.id)*.12;e.aw=1.2;e.hop=0;e.fall=0;e.still=0;e.s.root.visible=mine;const go=s.A!==q.A||s.k>=q.jt||this.down(b)&&w.time-b.dT>q.x*.12+.9;if(go){if(this.down(b)&&s.k<-1.5){e.s.root.visible=true;e.safe=0;e.hurt(9999,{dir:V(0,-1,0),part:'torso',boom:1,by:null,point:e.p.clone(),vk:null});return}q.f=.001;this.loc(b,-10.2,-.9,rnd(-.4,.4),e.p);e.v.set(b.vx*.6,0,b.vz*.6);e.s.root.visible=true;e.safe=w.time+30}}
    else{q.f+=dt;if(q.f>.8&&!e.chute){e.chute=1;g.ch.add(e)}const L=q.L,dx=L.x-e.p.x,dz=L.z-e.p.z,d=Math.hypot(dx,dz)||1,h=e.p.y-L.y,vy=e.chute?-clamp(h/Math.max(1.2,d/9),4.2,8.2):-(3+q.f*14),vh=Math.min(9.5,d*1.3);e.v.x=damp(e.v.x,dx/d*vh,1.6,dt);e.v.z=damp(e.v.z,dz/d*vh,1.6,dt);e.v.y=damp(e.v.y,vy,5,dt);e.p.addScaledVector(e.v,dt);const t=e.zone?.p||L;e.yaw+=angDiff(e.yaw,Math.atan2(-(t.z-e.p.z),t.x-e.p.x))*Math.min(1,dt*3);if(h<9&&h>2)e.safe=Math.min(e.safe||0,w.time);
      if(e.p.y<=L.y+.04){e.p.set(d<1.2?L.x:e.p.x,L.y,d<1.2?L.z:e.p.z);if(d>=1.2){const c=w.nav.cell(e.p);if(c>=0)e.p.copy(w.nav.pos(c))}e.bt=null;e.chute=0;e.v.set(0,0,0);e.s.land=1;e.safe=w.time+1.3;e.set('engage');e.think=0;e.path=null;return}}
    e.s.root.position.copy(e.p);e.s.root.rotation.set(0,e.yaw,0);const dp=e.p.distanceTo(pl.p);e.an={speed:0,dir:0,crouch:false,aim:q.f?.4:0,pitch:q.f?-.4:0,air:!!q.f};if(e.s.root.visible){e.s.update(dt,e.an);e.s.lod(dp,w.q.lod*(w.rend.lodK||1))}e.body.setNextKinematicTranslation({x:e.p.x,y:e.p.y,z:e.p.z});e.boxes(!!q.f&&dp<110)}
  // --- ruch ---
  move(b,dt){const w=this.w,p=this.at(b.i,this.T),old=b.st;if(old&&old.A!==p.A){b.seats.clear();b.hp=HP;b.pt=b.rl=0;b.dy=0}b.st=p;const dead=b.sA===p.A,own=this.g.pl.bt?.b===b;let vis=p.vis&&(this.on||p.k>-3);if(dead){const u=this.T-b.sunk;b.dy=-(u*u*1.5);b.pt=-Math.min(.5,u*.12);b.rl=Math.min(.7,u*.22)*(b.i%2?1:-1);if(ALT+b.dy<2){if(!b.cr){b.cr=1;this.crash(b)}vis=false}}
    const x=p.x,z=p.z,y=vis?ALT+(b.dy||0)+Math.sin(this.T*1.1+b.i)*.12:-90,jump=Math.hypot(x-b.x,z-b.z)>4||Math.abs(y-b.y)>9;b.vx=vis?p.p.dx*SP:0;b.vz=vis?p.p.dz*SP:0;b.x=x;b.y=y;b.z=z;b.yaw=p.p.yaw;b.vis=vis;const G=b.g;G.visible=vis;if(vis){G.position.set(x,y,z);G.rotation.set(b.rl,b.yaw,b.pt,'YXZ');b.in.visible=b.lamp.visible=own;b.out.visible=!own;b.pr.forEach((m,i)=>{m.visible=!own;m.rotation.x=this.T*(i?-34:34)});if(own)b.lamp.material.color.setRGB(...(p.u?[.4,6,1]:[7,.5,.2]))}
    if(b.own!==own){b.own=own;for(const c of b.cs)c.setEnabled(!own)}_q.setFromEuler(_e.set(0,b.yaw,0));if(jump||!dt){b.body.setTranslation({x,y,z},true);b.body.setRotation(_q,true)}else{b.body.setNextKinematicTranslation({x,y,z});b.body.setNextKinematicRotation(_q)}
    if(vis&&dead&&Math.random()<dt*46){const o=this.loc(b,rnd(-1,2),1.5,rnd(-4,4));w.fx?.add(o,V(rnd(-1,1),rnd(0,1.5),rnd(-1,1)),{life:rnd(1.6,3),s0:.7,s1:rnd(2.4,4.4),c:[.06,.06,.065],a:.6,drag:.4});if(Math.random()<.5)w.fx?.add(o,V(),{ty:4,life:.25,s0:rnd(1.4,2.6),c:[7,3,.8],drag:0,sp:0})}}
  crash(b){const w=this.w,B=w.map.b,p=V(b.x,Math.max(0,w.land?.at(b.x,b.z)||0)+.5,b.z);w.fx?.explosion(p,{r:9});w.audio?.explosion(p,'wreck');if(b.x>B.x0&&b.x<B.x1&&b.z>B.z0&&b.z<B.z1&&!this.g.net?.guest)w.explode(p,'shell','world');for(let i=0;i<26;i++)w.bits?.one(V(p.x+rnd(-3,3),p.y+.6,p.z+rnd(-3,3)),'metal',V(rnd(-9,9),rnd(4,12),rnd(-9,9)),rnd(.08,.26));for(let i=0;i<14;i++)w.fx?.add(V(p.x+rnd(-3,3),p.y,p.z+rnd(-3,3)),V(rnd(-.4,.4),rnd(1.4,3),rnd(-.4,.4)),{life:rnd(4,7),s0:1.2,s1:rnd(4,7),c:[.07,.07,.07],a:.55,drag:.3})}
  update(dt){this.T+=dt;const w=this.w,g=this.g;for(const b of this.b)this.move(b,dt);if(g.pl.sky)this.fall(g.pl,dt);
    // koledzy z sieci: czasza nad każdym, kto spada wysoko nad ziemią
    if(g.net?.on)for(const e of g.ai.list)if(e.net&&e.alive){const h=e.p.y-(w.land?.at(e.p.x,e.p.z)||0),inn=this.b.some(b=>b.vis&&Math.hypot(b.x-e.p.x,b.z-e.p.z)<11&&Math.abs(b.y-e.p.y)<4);e.s.root.visible=!inn||g.pl.bt&&e.p.distanceTo(g.pl.p)<14;if(h>9&&!inn&&!e.chute){e.chute=1;g.ch.add(e)}else if(h<1&&e.chute)e.chute=0}
    // obłoczki wybuchów wokół samolotów, dopóki działka mają obsadę
    if((this.fk=(this.fk||0)-dt)<=0){this.fk=rnd(.16,.5);const L=this.b.filter(b=>b.vis&&!this.down(b)&&b.st.k>-6&&b.st.k<8),n=g.veh.list.filter(v=>v.d.aa&&v.drv&&!v.dead).length;if(L.length&&n&&Math.random()<.35+n*.15){const b=pick(L),p=this.loc(b,rnd(-14,16),rnd(-7,8),pick([-1,1])*rnd(5,16));w.fx?.add(p,V(),{ty:4,life:.12,s0:rnd(1.6,2.6),c:[7,4.4,2],drag:0,sp:0});for(let i=0;i<4;i++)w.fx?.add(p,V(rnd(-1,1),rnd(-.6,.8),rnd(-1,1)),{life:rnd(2.2,4),s0:.6,s1:rnd(1.8,3.2),c:[.09,.09,.095],a:.62,drag:.8});const d=p.distanceTo(g.rend.cam.position);if(d<95)w.audio?.explosion(p,'grenade');if(g.pl.bt?.b===b)w.shake=Math.max(w.shake,.35)}}}
  // --- zestrzeliwanie ---
  hit(b){return b.vis&&!this.down(b)}
  // cel dla działka przeciwlotniczego
  aim(v){let r=null,bd=150;for(const b of this.b){if(!this.hit(b)||b.st.k<-6||b.st.k>9)continue;const d=Math.hypot(b.x-v.p.x,b.y-v.p.y,b.z-v.p.z),el=(b.y-v.p.y)/Math.max(1,Math.hypot(b.x-v.p.x,b.z-v.p.z));if(d<bd&&el<3.2){bd=d;r=b}}if(!r)return null;return{p:V(r.x,r.y+.3,r.z),v:V(r.vx,0,r.vz),alive:true,d:bd}}
  shot(b,dmg,by){if(this.g.net?.guest||!this.hit(b))return;b.hp-=dmg*(by==='player'?2.1:.62);if(Math.random()<.3){const o=this.loc(b,rnd(-3,3),rnd(.6,2.4),rnd(-3,3));this.w.fx?.sparks?.(o,UP,3,2.5)}if(b.hp<=0)this.sink(b,by)}
  boom(p,e,by){if(this.g.net?.guest)return;for(const b of this.b){if(!this.hit(b))continue;const d=Math.hypot(p.x-b.x,p.y-b.y-1,p.z-b.z);if(d<e.r+4){b.hp-=e.dmg*3*(1-d/(e.r+4));if(b.hp<=0)this.sink(b,by)}}}
  sink(b,by){if(this.down(b)||!b.st)return;b.sunk=this.T;b.sA=b.st.A;b.hp=0;b.cr=0;b.dT=this.w.time;const w=this.w,g=this.g,c=this.loc(b,1,2,pick([-1,1])*4);w.fx?.explosion(c,{r:6});w.audio?.explosion(c,'wreck');for(let i=0;i<12;i++)w.bits?.one(c.clone(),'metal',V(rnd(-5,5),rnd(1,6),rnd(-5,5)),rnd(.06,.2));if(g.pl.bt?.b===b){this.told=1;g.ui.banner('Samolot trafiony!','Skaczesz, ląduj, gdzie się da')}this.onSink?.(b,by)}
  off(){for(const b of this.b){this.w.scene.remove(b.g)}}
}
const LG=new THREE.BoxGeometry(.08,.16,.34),_e=new THREE.Euler(),_q=new THREE.Quaternion(),_o=V();
