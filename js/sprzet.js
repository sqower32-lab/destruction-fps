// Nowe wyposażenie: hak z liną, młot do burzenia, barykada i tarcza balistyczna. Strzykawki, skrzynki i miny są w kit.js.
import * as THREE from 'three';
import {A} from './assets.js';
import {M,U} from './render.js';
import {GRP} from './config.js';
import {EQ} from './kit.js';
import {SIDE} from './arms.js';
import {clamp,damp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),_a=V(),_b=V(),_q=new THREE.Quaternion(),NOG=new THREE.BufferGeometry();
const LEN=34,ROPE=new THREE.CylinderGeometry(.0075,.0075,1,5,1,true),mat=new THREE.MeshStandardMaterial({color:0x33363a,roughness:.55,metalness:.6});
const X_=V(1,0,0);
class Rope{constructor(w){this.w=w;this.l=new THREE.Mesh(ROPE,mat);this.k=new THREE.Mesh(A.kit?.kotw||NOG,M.world);for(const m of[this.l,this.k]){m.layers.set(2);m.frustumCulled=false;w.scene.add(m)}}
  set(a,b){const d=_b.subVectors(b,a),L=d.length()||.01;d.multiplyScalar(1/L);this.l.position.copy(a).addScaledVector(d,(L-.10)/2);this.l.scale.set(1,Math.max(.01,L-.10),1);this.l.quaternion.setFromUnitVectors(UP,d);this.k.position.copy(b).addScaledVector(d,-.05);this.k.quaternion.setFromUnitVectors(X_,d)}
  off(){this.l.removeFromParent();this.k.removeFromParent()}}
export class Gear{
  constructor(g){this.g=g;this.w=g.w;g.w.spz=this;this.cd=0;this.r=null;this.p=new Map();this.tk=0}
  tell(...e){const N=this.g.net;if(N?.on&&N.ready)N.L.send(['GE',...e])}
  use(k){const wp=this.g.wp;if(k==='hak')this.fire();else if(k==='tarcza')this.toggle();void wp}
  // ================================================================ hak z liną
  // cb: w Battle Royale hak zużywa sztukę z plecaka zamiast odpoczywać
  fire(cb){const g=this.g,w=this.w,p=g.pl,wp=g.wp,no=t=>{g.ui.toast(t);w.audio?.uiTick?.(220)};if(p.hk){this.drop();return}if(p.veh||p.bt||p.zip||p.mant||p.dn)return;if(!cb&&wp.chg<=0)return no(`Hak zwija linę: ${Math.max(1,Math.ceil(this.cd))} s`);
    let h=null;for(let i=0;i<3;i++){h=w.ray(p.eye,p.fwd,LEN,GRP.qSolid);if(h?.data.t!=='glass')break;w.breakGlass(h.data.g,h.point,p.fwd);h=null}if(!h)return no('Za daleko na hak');if(h.t<2.6)return no('Za blisko na hak');if(['enemy','veh','heli'].includes(h.data.t)||h.data.barka)return no('Tu hak się nie zaczepi');
    const n=(h.normal||UP).clone(),A_=h.point.clone(),o={s:'fly',A:A_,n,t:0,T:null,top:null,L:h.t,v:9,st:0,ck:.3};
    // krawędź dachu albo parapetu tuż nad zaczepem: wtedy gracz sam się na nią wdrapie
    if(Math.abs(n.y)<.5){const q=w.ray(V(A_.x-n.x*.28,A_.y+1.75,A_.z-n.z*.28),V(0,-1,0),1.8,GRP.qSolid);if(q&&q.normal.y>.6&&q.t>.1)o.top=q.point.y;o.T=V(A_.x+n.x*.46,o.top!==null?o.top-1.0:A_.y-1.5,A_.z+n.z*.46)}else if(n.y>0)o.T=V(A_.x,A_.y+.06,A_.z);else o.T=V(A_.x,A_.y-1.95,A_.z);
    p.hk=o;if(cb)cb();else{wp.chg=0;this.cd=99}this.r?.off();this.r=new Rope(w);w.audio?.mech('sw');w.audio?.whip?.();this.tell('h',+A_.x.toFixed(2),+A_.y.toFixed(2),+A_.z.toFixed(2))}
  drop(why){const p=this.g.pl;if(!p.hk)return;p.hk=null;p.air=.12;this.cd=EQ.hak.cd;this.r?.off();this.r=null;this.tell('h');if(why)this.g.ui.toast(why)}
  hand(o=V()){const c=this.g.rend.cam,k=U.uVM.value||1;return o.set(-.160*k,-.066*k,-.53).applyQuaternion(c.quaternion).add(c.position)}
  // lot na linie: gracz jest wciągany do zaczepu, może strzelać, a skok puszcza linę
  me(p,dt){const h=p.hk,i=p.in,w=this.w;h.t+=dt;h.v=Math.min(22,h.v+dt*34);const d=_a.subVectors(h.T,p.p),L=d.length();if((h.ck-=dt)<=0){h.ck=.3;if(!w.ray(_b.copy(h.A).addScaledVector(h.n,.22),V(-h.n.x,-h.n.y,-h.n.z),.5,GRP.qSolid)){this.drop('Zaczep puścił');return}}
    const jp=i.hit('jump');
    if(h.s==='hang'){p.v.set(0,0,0);h.hg+=dt;const f=p.fwd;if(jp){p.v.set(h.n.x*3+f.x*3.5,6.4,h.n.z*3+f.z*3.5);this.drop()}else if(i.hit('crouch')||h.hg>8){i.uncrouch?.();this.drop()}}
    else{if(L>.02)d.multiplyScalar(1/L);const sp=Math.min(h.v,L*10+1.2);p.v.lerp(d.multiplyScalar(sp),1-Math.exp(-dt*(h.t<.25?9:16)));const mv={x:p.v.x*dt,y:p.v.y*dt,z:p.v.z*dt};p.kc.computeColliderMovement(p.col,mv,undefined,GRP.qMove,c=>c.handle!==p.col.handle&&!p.ally?.(c.handle)&&!p.open(c.handle));const m=p.kc.computedMovement();p.p.x+=m.x;p.p.y+=m.y;p.p.z+=m.z;const go=Math.hypot(m.x,m.y,m.z)/Math.max(dt,.001);h.st=go<1.6?h.st+dt:0;
      if(jp){p.v.multiplyScalar(.85);p.v.y=Math.max(p.v.y,0)+4.2;this.drop()}
      else if(L<.42||h.st>.22&&L<2.4){if(h.n.y>.5){p.v.set(p.v.x*.3,1.5,p.v.z*.3);this.drop()}else if(h.top!==null&&this.climb(p,h))return;else{h.s='hang';h.hg=0;w.audio?.mech('in');this.g.ui.toast(i.touch?'Skok odbija Cię od ściany, kucnięcie puszcza linę':`${i.keys.nm('Space')}: odbicie od ściany, ${i.keys.nm('KeyC')}: puszczasz linę`)}}
      else if(h.st>.45||h.t>4.5)this.drop()}
    p.cr=damp(p.cr,0,10,dt);p.setH(1.72);p.gr=false;p.bobA=damp(p.bobA,0,8,dt);p.sync();p.setCam(dt);if((h.sn=(h.sn||0)-dt)<=0&&h.s!=='hang'){h.sn=.07;w.audio?.step?.(null,'metal',.22)}}
  climb(p,h){const y=p.yaw;p.yaw=Math.atan2(h.n.x,h.n.z);const ok=p.mantle();p.yaw=y;if(ok)this.drop();else if(p.p.y>h.top-.3){p.v.set(-h.n.x*4,3.2,-h.n.z*4);this.drop();return true}return ok}
  // ================================================================ młot
  // dwa uderzenia w to samo miejsce robią przejście w cegle i drewnie, w betonie potrzeba trzech
  smash(){const g=this.g,w=this.w,pl=g.pl;w.fresh();pl.recTP-=.035;pl.tilt.v+=.5;w.noise?.(pl.p,12,'step',true);let hit=null;for(const[a,b]of[[0,0],[.16,0],[-.16,0],[0,-.28],[.3,0],[-.3,0]]){const d=V(a,b,-1).applyQuaternion(g.rend.cam.quaternion).normalize(),h=w.ray(pl.eye,d,2.35,GRP.qBullet);if(!h)continue;if(h.data.t==='enemy'){if(h.data.e.team===pl.team)continue;g.onHit(h.data.e.hurt(g.arena?.br?95:180,{part:'torso',dir:d,point:h.point,from:pl.p,melee:1,by:'player'}),false);w.fx?.blood(h.point,d);w.audio?.thud?.(h.point,0);return 1}if(!hit)hit={h,d}}
    // środek dziury jest już pusty, ale brzegi nadal nie puszczają: cios idzie w to, o co zaczepia ciało
    if(!hit){const f=V(0,0,-1).applyQuaternion(g.rend.cam.quaternion).setY(0).normalize();let bt=2.1;for(const s of[-.30,.30,0])for(const y of[.18,.55,1.0,1.55]){const h=w.ray(V(pl.p.x-f.z*s,pl.p.y+y,pl.p.z+f.x*s),f,bt,GRP.qBullet);if(h&&h.data.t!=='enemy'){hit={h,d:f};bt=h.t}}}
    if(!hit){w.audio?.swing?.();return}const{h,d}=hit,D=h.data;w.audio?.thud?.(h.point,1);w.shake=Math.max(w.shake,.16);if(D.t==='glass'){w.breakGlass(D.g,h.point,d);return 1}
    if(D.t==='p'){const p=D.p,l=p.loc(h.point),k={wood:1.9,drywall:2.6,brick:1.22,concrete:1.0,metal:.8}[p.m]||1,s=Math.sign(l[2])||1;if(p.door&&!p.door.broken&&Math.abs(p.door.to)<.2)w.useDoor(p.door,pl.p,true);
      // dziura sięga od kolan do głowy, żeby dało się przejść
      const v0=p.ax==='y'?null:pl.p.y-p.o[1],R=.66,all=[];const P=v0===null?[[l[0],l[1],.55]]:[[l[0],clamp(l[1],v0+.55,v0+1.30),R],[l[0],v0+.36,.54],[l[0],v0+1.56,.54]];for(const[u,v,r]of P){const o=p.hit(u,v,r,p.mat.hp*k*(p.tough||1),d,s,1);if(o.length)all.push(...o)}if(all.length)w.spawnCells(p,all,.55);else w.fx?.decal?.(h);w.audio?.debris(h.point,p.mat.snd,all.length?.8:.3);w.fx?.puff(h.point,h.normal,p.mat.dust,1.9);w.fx?.dust?.(h.point.clone(),p.mat.dust,4,.6)}
    else{w.impact(h,D.bar?420:150,d,{by:'player'});w.fx?.sparks?.(h.point.clone(),h.normal||UP,7,4)}return 1}
  // ================================================================ barykada
  // w przejściu szerokim najwyżej na 2,7 m stają deski, a na otwartym miejscu worki
  spot(){const g=this.g,w=this.w,p=g.pl,f=V(-Math.sin(p.yaw),0,-Math.cos(p.yaw)),X=Math.abs(f.x)>Math.abs(f.z),S=X?V(0,0,1):V(1,0,0),S2=S.clone().negate(),y=p.p.y;let b=null,bs=1e9;
    for(let d=.55;d<2.3;d+=.11){const x=p.p.x+f.x*d,z=p.p.z+f.z*d;if(w.ray(V(p.p.x,y+1.1,p.p.z),f,d+.02,GRP.qSolid))break;let L=0,R=0,ok=true;for(const h of[.45,1.1]){const o=V(x,y+h,z),a=w.ray(o,S2,1.9,GRP.qSolid),c=w.ray(o,S,1.9,GRP.qSolid);if(!a||!c||a.data.t==='enemy'||c.data.t==='enemy'){ok=false;break}L=Math.max(L,a.t);R=Math.max(R,c.t)}if(!ok||L+R>2.7||L+R<.45)continue;const s=L+R+Math.abs(d-1.1)*.22;if(s<bs){bs=s;b=[x,z,L,R]}}
    if(b){const[x,z,L,R]=b,o=V(x+S.x*(R-L)/2,y,z+S.z*(R-L)/2),fy=w.floorAt(o.x,y+.7,o.z,1.6);if(fy>y-.9){const u=w.ray(V(o.x,fy+.4,o.z),UP,2.4,GRP.qSolid);o.y=fy;o.w=+(L+R+.06).toFixed(2);o.h=+clamp(u?u.t+.36:2.05,1.0,2.35).toFixed(2);o.ry=X?(f.x>0?-Math.PI/2:Math.PI/2):f.z>0?Math.PI:0;return o}}
    const h=w.ray(V(p.p.x,y+.7,p.p.z),f,1.75,GRP.qSolid);if(h&&h.t<1.0)return null;const D=h?h.t-.25:1.35,o=V(p.p.x+f.x*D,y,p.p.z+f.z*D),fy=w.floorAt(o.x,y+.8,o.z,2.4);if(!(fy>y-1.3))return null;o.y=fy;o.w=0;o.h=0;o.ry=p.yaw;return o}
  // ================================================================ tarcza
  toggle(){const g=this.g,p=g.pl,wp=g.wp;if(p.tar){this.low();return}if(p.veh||p.bt||p.dn)return;if(wp.chg<=0){g.ui.toast('Tarcza pękła, nowa będzie po odrodzeniu');this.w.audio?.uiTick?.(220);return}if(wp.st!=='idle')return;p.tar={t:0};this.tb=wp.cur;if(!SIDE.has(wp.cur))wp.equip(wp.belt.find(k=>SIDE.has(k))||'pistol');this.w.audio?.mech('bolt');this.tell('t',1);if(!this.ti){this.ti=1;g.ui.toast(g.in.touch?'Tarcza zatrzymuje pociski z przodu':`Tarcza zatrzymuje pociski z przodu. ${g.in.keys.nm('KeyX')} ją chowa`)}}
  low(brk){const g=this.g,p=g.pl,wp=g.wp;if(!p.tar)return;p.tar=null;this.tell('t',0);if(brk){this.w.audio?.debris(p.p,'metal',1);g.ui.toast('Tarcza pękła');this.w.fx?.sparks?.(p.eye.clone().addScaledVector(p.fwd,.5),UP,16,5)}if(p.alive&&this.tb&&this.tb!==wp.cur&&SIDE.has(wp.cur)&&wp.belt.includes(this.tb))wp.equip(this.tb)}
  // ile obrażeń przechodzi przez tarczę
  block(p,d,from,kind){if(kind!=='gun'&&kind!=='boom'||this.g.wp.st==='reload')return d;const x=from.x-p.p.x,z=from.z-p.p.z,l=Math.hypot(x,z)||1,k=(-Math.sin(p.yaw)*x-Math.cos(p.yaw)*z)/l;if(k<.42)return d;const a=kind==='boom'?d*.8:d,wp=this.g.wp;wp.chg=Math.max(0,wp.chg-a*.22);this.w.audio?.shieldHit?.();p.tilt.v+=rnd(-1,1)*.6;p.recTP+=.006;this.tk=1;this.w.fx?.sparks?.(_a.copy(p.eye).addScaledVector(p.fwd,.7).setY(p.eye.y-.25).clone(),V(x/l,.4,z/l),4,3);if(wp.chg<=0){wp.chg=0;this.low(1)}return d-a}
  // ================================================================ co klatkę
  update(dt){const g=this.g,p=g.pl,wp=g.wp,w=this.w;this.tk=Math.max(0,this.tk-dt*5);
    if(p.hk){const h=p.hk;if(!p.alive||p.veh||p.bt||p.dn)this.drop();else{const o=this.hand();if(h.s==='fly'){h.f=(h.f||0)+dt*85;const k=Math.min(1,h.f/h.L);this.r?.set(o,_b.copy(o).lerp(h.A,k).clone());if(k>=1){h.s='pull';h.on=1;h.t=0;w.audio?.hook?.(h.A);w.fx?.sparks?.(h.A.clone(),h.n,8,3);w.fx?.puff?.(h.A,h.n,[.6,.58,.54],.6);if(p.gr)p.p.y+=.06;p.wr=p.wc=null;p.slide=0}}else this.r?.set(o,h.A)}}
    if(wp.eq==='hak'&&this.cd>0&&!p.hk){if(wp.chg>0)this.cd=0;else if((this.cd-=dt)<=0){this.cd=0;wp.chg=1;w.audio?.mech('in')}}
    if(p.tar){p.tar.t+=dt;if(!p.alive||p.veh||p.bt||p.zip||p.hk||p.dn||wp.eq!=='tarcza')this.low();else if(p.tar.t>.7&&!SIDE.has(wp.cur)&&wp.st!=='down'){this.tb=null;this.low()}}
    // koledzy: lina i tarcza w ich rękach
    for(const[id,q]of this.p){const e=q.b.e;if(!e?.alive||q.h&&(q.t+=dt)>9){this.clear1(id,q);continue}if(q.h){const o=_a.set(e.p.x,e.p.y+1.35,e.p.z);q.f=Math.min(1,(q.f||0)+dt*85/Math.max(1,o.distanceTo(q.h)));q.r.set(o.clone(),_b.copy(o).lerp(q.h,q.f).clone())}if(q.m){q.m.position.set(e.p.x+Math.cos(e.yaw)*.42,e.p.y+(e.an?.crouch?.0:.42),e.p.z-Math.sin(e.yaw)*.42);q.m.rotation.set(0,e.yaw-Math.PI/2,0);q.m.visible=e.s.root.visible}}}
  clear1(id,q){q.r?.off();q.m?.removeFromParent();q.r=q.m=q.h=null;this.p.delete(id)}
  clear(){this.r?.off();this.r=null;this.g.pl.hk=null;this.g.pl.tar=null;this.cd=0;for(const[id,q]of[...this.p])this.clear1(id,q)}
  ev(e,pid){const b=this.g.net.prof(pid),n=v=>Number.isFinite(v)?clamp(v,-900,900):0;if(!b||b===this.g.arena?.you)return;let q=this.p.get(pid);if(!q)this.p.set(pid,q={b,t:0});if(e[1]==='h'){q.r?.off();q.r=null;q.h=null;q.f=0;if(e.length>4){q.h=V(n(e[2]),n(e[3]),n(e[4]));q.t=0;q.r=new Rope(this.w)}}else if(e[1]==='t'){q.m?.removeFromParent();q.m=null;if(e[2]&&A.kit?.tarcza){q.m=new THREE.Mesh(A.kit.tarcza,M.world);q.m.layers.set(2);this.w.scene.add(q.m)}}}
}
void _q;
