// Nieważkość na mapach kosmicznych, co jakiś czas: gracz i boty latają na silniczkach skafandra, przedmioty unoszą się same, a pojazdy trzymają się ziemi.
// Między falami nieważkości działa osłabiona grawitacja. Opcję ustawia gospodarz meczu, a konsola generatora na Orbicie wyłącza ciążenie od ręki.
import * as THREE from 'three';
import {GRP} from './config.js';
import {clamp,damp,rnd,rng} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),_a=V(),_o=V(),GY=-.06,FIRST=40,EVERY=75,LAST=20;   // resztka ciążenia: gruz po minucie i tak osiada
export const ZGMAPS=new Set(['orbita','ksiezyc','mars']);
export const zgOf=(s,id)=>ZGMAPS.has(id)&&s.zg!==false;
export class ZeroG{
  constructor(g){this.g=g;const w=this.w=g.w;this.ok=ZGMAPS.has(w.map.id);w.zg=this;this.on=false;this.back=0;this.lift=0;this.top=w.map.id==='orbita'?17:15;this.said=0}
  get want(){const g=this.g,m=g.set.mode;return this.ok&&m!=='zom'&&m!=='br'&&m!=='duel'&&(g.net?.on&&g.net.cfg?!!g.net.cfg.zg:zgOf(g.set,this.w.map.id))}
  // na co dzień działa osłabiona grawitacja, a co jakiś czas wszystko na chwilę się unosi; rytm podaje gospodarz
  start(){this.said_=0;this.set(this.want)}
  set(on){const w=this.w;if(this.on===on)return;if(on){this.g0=w.grav;this.on=true;this.back=FIRST;this.soft=this.zt=this.wn=0;this.grav(true)}else{this.on=false;this.back=0;w.grav=this.g0;w.rw.gravity={x:0,y:-9.81*1.35*w.grav,z:0};this.ride(1)}this.me()}
  me(){const p=this.g.pl,f=this.on&&!this.back;if(p.zg===f)return;p.zg=f;if(f){p.kc.disableSnapToGround();p.gr=false;p.v.y=Math.max(p.v.y,.9)}else p.kc.enableSnapToGround(.3)}
  // grawitacja świata; pojazdy ważą tyle co zwykle, żeby dało się jeździć
  grav(full){const w=this.w,k=full?this.g0*(this.soft>0?.3:1):.04;w.grav=k;w.rw.gravity={x:0,y:full?-9.81*1.35*k:GY,z:0};this.ride(full?this.g0/k:9.81*1.35*this.g0/-GY)}
  ride(k){this.vk=k;for(const v of this.g.veh?.list||[])if(v.body&&!v.gone&&v.body.isValid()&&v.zk!==k){v.zk=k;v.body.setGravityScale(k,true)}}
  // lekkie sprzęty odrywają się od podłogi; te same u każdego gracza, bo losowanie jest stałe
  float(){const w=this.w,R=rng(77),n=w.q.parts>400?46:28;let k=0;for(const p of w.props){if(k>=n)break;if(!p.alive||p.o.lamp||p.o.fixed||p.o.obj||p.dyn&&p.zf)continue;const m=p.body.mass();if(m>150||Math.max(...p.d.h)>1)continue;if(R()<.35)continue;w.makeDyn(p);if(!p.dyn)continue;k++;p.zf=1;const q=(a,b)=>a+(b-a)*R();p.body.applyImpulse({x:q(-.35,.35)*m,y:q(.25,.75)*m,z:q(-.35,.35)*m},true);p.body.setAngvel?.({x:q(-.5,.5),y:q(-.5,.5),z:q(-.5,.5)},true);p.body.setLinearDamping?.(.08);p.body.setAngularDamping?.(.05)}}
  // nieważkość na T sekund: z rozkładu, z konsoli generatora albo od gospodarza
  drop(T,net){const g=this.g,t=g.in.touch;if(!this.on||!this.back)return false;if(!net&&g.net?.on)g.net.L.send(['gz',T]);this.back=this.soft=this.wn=0;this.zt=T;this.grav(false);this.me();this.float();for(const e of g.ai.list)if(e.alive&&!e.veh)e.hv=1.6;this.w.audio?.power?.(0,g.pl.p);g.ui.banner('Nieważkość',this.said_++<2?t?'Skok unosi, kucanie opuszcza, a skok przy ścianie odpycha':'Spacja w górę, C w dół, Shift przyspiesza, a Spacja przy ścianie odpycha':`Przez ${T} sekund wszystko się unosi`);return true}
  rise(){this.back=EVERY;this.soft=2.6;this.grav(true);this.me();this.w.audio?.power?.(1,this.g.pl.p);this.g.ui.toast('Grawitacja wraca, opadasz')}
  end(){this.set(false)}
  update(dt,play){if(!this.on)return;if(!play){if(this.g.state!=='pause')this.end();return}const N=this.g.net,gst=N?.on&&N.guest;
    if(this.back){const b=this.back-=dt;if(b<5&&!this.wn){this.wn=1;this.g.ui.toast('Za 5 sekund nieważkość')}if(b<=0&&(!gst||b<-6)){this.drop(LAST,gst);return}if(!this.back)this.back=-.001}else if((this.zt-=dt)<=0)this.rise();
    if(this.soft>0&&(this.soft-=dt)<=0){this.soft=0;this.grav(true)}
    if((this.ct=(this.ct||0)-dt)<=0){this.ct=.5;this.me();if(!(this.g.sec?.an>0)){const y=this.back?-9.81*1.35*this.g0*(this.soft>0?.3:1):GY;if(Math.abs(this.w.rw.gravity.y-y)>.01)this.grav(!!this.back)}this.ride(this.vk)}}
  // --- lot gracza ---
  fly(p,dt,f,r,mx,mz){const i=p.in,w=this.w,c=Math.cos(p.pitch),d=_a.set(f.x*c,Math.sin(p.pitch),f.z*c),up=(i.jumpHeld?1:0)-(i.hd.has('crouch')||i.k.ControlLeft?1:0),a=V().addScaledVector(d,mz).addScaledVector(r,mx).addScaledVector(UP,up),l=a.length(),jp=i.hit('jump');if(l>1)a.multiplyScalar(1/l);
    i.uncrouch?.();p.sprint=false;p.slide=0;p.gr=false;p.air=0;p.mant=null;
    const fast=i.sprint&&!p.aiming,sp=(p.aiming?3.6:fast?9.4:6.2)*(p.mob||1)*(p.boost||1);
    // z wciśniętym kierunkiem silniczki prowadzą, bez niego człowiek dryfuje; celowanie samo wyhamowuje
    if(l>.05){const k=1-Math.exp(-(fast?2.0:2.5)*dt);p.v.x+=(a.x*sp-p.v.x)*k;p.v.y+=(a.y*sp-p.v.y)*k;p.v.z+=(a.z*sp-p.v.z)*k;this.puff(p,a,dt,fast)}else p.v.multiplyScalar(Math.exp(-(p.aiming?2.6:.30)*dt));
    // odbicie od najbliższej ściany, podłogi albo sufitu
    p.zc=Math.max(0,(p.zc||0)-dt);if(jp&&!p.zc){const o=_o.set(p.p.x,p.p.y+p.h*.5,p.p.z);let n=null,b=1.05;for(const q of[V(0,-1,0),V(0,1,0),f,f.clone().negate(),r,r.clone().negate()]){const h=w.ray(o,q,1.05,GRP.qSolid);if(h&&h.data.t!=='glass'&&h.t<b){b=h.t;n=h.normal}}if(n){p.zc=.4;const u=p.v.dot(n);p.v.addScaledVector(n,5.4-Math.min(0,u)).addScaledVector(d,1.6);w.audio?.step(p.p,'metal',1);p.tilt.v+=1;w.noise?.(p.p,8,'step',true)}}
    const m=p.v.length();if(m>13)p.v.multiplyScalar(13/m);
    // granice: nad mapą i pod stacją silniczki same zawracają
    if(p.p.y>this.top)p.v.y-=(6+4*(p.p.y-this.top))*dt;if(p.p.y<-2.2){p.v.y+=(12-3*p.p.y)*dt;if(w.time-this.said>12){this.said=w.time;this.g.ui.toast('Silniczki wciągają Cię z powrotem')}}
    p.cr=damp(p.cr,1,7,dt);p.setH(1.78+(1.08-1.78)*p.cr);p.doors(_o.copy(p.v).setY(0).normalize(),Math.min(1,m/4));
    const mv={x:p.v.x*dt,y:p.v.y*dt,z:p.v.z*dt};p.kc.computeColliderMovement(p.col,mv,undefined,GRP.qMove,q=>q.handle!==p.col.handle&&!p.ally?.(q.handle)&&!p.open(q.handle));const M=p.kc.computedMovement();p.p.x+=M.x;p.p.y+=M.y;p.p.z+=M.z;
    let hit=0;for(const k of['x','y','z'])if(Math.abs(M[k]-mv[k])>.003&&Math.abs(p.v[k])>.05){hit=Math.max(hit,Math.abs(p.v[k]));p.v[k]*=-.22}if(hit>4){w.audio?.step(p.p,'metal',clamp(hit/9));p.land.v-=hit*.03}
    p.unstick(dt);p.sync();p.noise=0;p.bobA=damp(p.bobA,0,8,dt);p.zr=damp(p.zr||0,clamp((p.v.x*r.x+p.v.z*r.z)/8,-1,1)*.16+Math.sin(w.time*.55)*.022,2.2,dt);p.lean=damp(p.lean,i.lean||0,8,dt);p.setCam(dt)}
  puff(p,a,dt,fast){const w=this.w;if((this.pt=(this.pt||0)-dt)<=0){this.pt=fast?.13:.19;w.audio?.rcs?.(fast?1:.6);w.noise?.(p.p,fast?9:5,'step',true)}if(w.q.parts>200&&Math.random()<dt*26)w.fx?.add(V(p.p.x+rnd(-.16,.16)-a.x*.3,p.p.y+.55+rnd(-.1,.1)-a.y*.35,p.p.z+rnd(-.16,.16)-a.z*.3),V(-a.x*5+p.v.x*.5,-a.y*5+p.v.y*.5,-a.z*5+p.v.z*.5),{life:rnd(.22,.4),s0:.03,s1:rnd(.14,.26),c:[.82,.90,1],a:.26,drag:1.4,g:0})}
  // odrzut broni i wybuchy popychają
  kick(p,k){if(p.zg)p.v.addScaledVector(p.fwd,-k)}
  blast(pos,e){const p=this.g.pl;if(!p.zg||!p.alive||p.veh)return;const d=V(p.p.x-pos.x,p.p.y+.6-pos.y,p.p.z-pos.z),l=d.length(),R=e.r*1.7;if(l<R)p.v.addScaledVector(d.multiplyScalar(1/Math.max(l,.3)),9*(1-l/R))}
  // --- lot bota: trasa po podłodze jak zawsze, a wysokość nad nią zmienia się płynnie; przed drzwiami schodzi do przejścia ---
  bot(e,dt){const w=this.w,M=w.map;if((e.zq=(e.zq||0)-dt)<=0){e.zq=.13+rnd(.05);const inn=M.inside(e.p.x,e.p.z),c=(x,z)=>{const h=w.ray(_o.set(x,e.p.y+1.0,z),UP,9,GRP.qSolid);return(h?h.t+1:10)-1.95};let lim=Math.min(c(e.p.x,e.p.z),6.2),slow=0;
      for(const s of[.45,.95,1.5]){const x=e.p.x+e.v.x*s,z=e.p.z+e.v.z*s;if(M.inside(x,z)!==inn){lim=Math.min(lim,.10);if(e.hop>.45&&s<1)slow=1;break}if(s<1)lim=Math.min(lim,Math.max(.05,c(x,z)))}
      e.zl=Math.max(0,lim);e.zs=slow;if((e.zt=(e.zt||0)-.15)<=0){e.zt=rnd(1.6,4.5);e.zw=inn?rnd(.12,1.3):Math.random()<.3?rnd(.3,1):rnd(1.4,5.6)}}
    const t=Math.min(e.zw??.5,e.zl??.3);e.hv=damp(e.hv||0,clamp((t-e.hop)*2.1,e.zs?-6:-3.6,3),3.6,dt);e.hop=Math.max(0,e.hop+e.hv*dt);if(e.hop>(e.zl??9)+.12&&!e.zs)e.hop=Math.max(e.zl,e.hop-4*dt);if(e.zs){e.v.x*=Math.exp(-5*dt);e.v.z*=Math.exp(-5*dt)}
    if(e.on&&w.q.parts>400&&Math.random()<dt*5&&Math.hypot(e.v.x,e.v.z)>1)w.fx?.add(V(e.p.x+rnd(-.15,.15),e.p.y+e.hop+1.0,e.p.z+rnd(-.15,.15)),V(-e.v.x*.7,-1.6,-e.v.z*.7),{life:.35,s0:.04,s1:.24,c:[.82,.90,1],a:.24,drag:1.2,g:0})}
}
