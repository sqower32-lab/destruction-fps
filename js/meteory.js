// Seria za 20: deszcz rozżarzonych meteorytów. Przez 14 sekund spadają na wrogów i przebijają dachy, a ostatni, olbrzymi, burzy dom.
// Wybuchy liczy ten, kto wezwał serię (jak przy nalocie), a koledzy z sieci dostają sam widok spadającej skały („SK”, 'm').
import * as THREE from 'three';
import {clamp,rnd,lerp,smooth} from './util.js';
import {U,SKYU} from './render.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const N=`float hs(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
let R=null;
// skała z pęknięciami pełnymi lawy i stożek ognia za nią; powstają raz
const res=()=>{if(R)return R;const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,h=(x,y,z)=>Math.sin(x*2.7+y*1.9)*.10+Math.sin(z*3.3-x*2.1)*.09+Math.sin(y*5.1+z*4.3)*.05;for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),k=1+h(v.x,v.y,v.z);p.setXYZ(i,v.x*k,v.y*k*.92,v.z*k)}g.computeVertexNormals();
  const rock=new THREE.ShaderMaterial({uniforms:{T:{value:0}},vertexShader:'varying vec3 q,n;void main(){q=position;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float T;varying vec3 q,n;${N}void main(){float a=abs(ns(q*3.1)*2.-1.),b=abs(ns(q*6.7+4.)*2.-1.),c=smoothstep(.20,.0,a)+.5*smoothstep(.14,.0,b),f=max(0.,-n.y);vec3 r=vec3(.055,.045,.04)*(.6+.9*ns(q*9.))*(.5+.8*max(0.,n.y));gl_FragColor=vec4(r+vec3(9.,2.6,.45)*c*(.8+.3*sin(T*9.+q.x*5.))+vec3(5.,1.5,.25)*pow(f,2.)*.55,1.);}`});
  const fire=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:rock.uniforms,vertexShader:'varying vec3 q;varying float e;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*vec3(normal.x,0.,normal.z));e=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}',fragmentShader:`uniform float T;varying vec3 q;varying float e;${N}void main(){float h=q.y,s=ns(vec3(q.xz*3.,h*7.-T*9.)),a=pow(clamp(1.-h,0.,1.),1.6)*smoothstep(.05,.9,e)*(.35+1.0*s)*(h<.0?.55:1.);gl_FragColor=vec4(mix(vec3(1.3,.22,.03),vec3(6.,2.7,.9),a)*a,1.);}`});
  return R={rock,fire,g,cone:new THREE.LatheGeometry([[.02,-.075],[.55,-.066],[.86,-.045],[1,-.01],[.98,.04],[.84,.13],[.62,.30],[.40,.52],[.18,.78],[.02,1]].map(p=>new THREE.Vector2(...p)),14),ring:new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2)}};
const RUN=14,FALL=1.35,VEL=58;
export const rainStreak=S=>class extends S{
  rn=null;mt=[];sy=0;sa=0;vel=new Map();hot=new Map();
  busy(){return this.rn?'deszcz':super.busy()}
  use(k){if(k!=='deszcz')return super.use(k);const g=this.g,w=g.w;this.rn={T:0,f:2.2,i:0,k0:this.a.you.kills,b:w.map.b};this.warm_();this.red_();g.ui.banner('Deszcz meteorytów','Schowaj się i patrz');g.audio.alarm?.();g.audio.say?.('Deszcz meteorytów');for(let i=0;i<3;i++)w.later(i*.95,()=>g.audio.siren(g.pl.p));this.tell('s')}
  // materiały kompilują się, zanim spadnie pierwszy meteoryt
  warm_(){const g=this.g,q=res(),o=new THREE.Group();for(const[a,b]of[[q.g,q.rock],[q.cone,q.fire]]){const m=new THREE.Mesh(a,b);m.layers.set(2);m.frustumCulled=false;o.add(m)}o.scale.setScalar(.001);o.position.copy(g.rend.cam.position).addScaledVector(g.pl.fwd,3);g.w.scene.add(o);g.w.later(.4,()=>g.w.scene.remove(o))}
  // cel: zwykle wróg z małym błędem, czasem okolica; nigdy blisko gracza i kolegów, a ten sam wróg dopiero po chwili, żeby zdążył uciec
  goal(big){const g=this.g,w=g.w,B=this.rn.b,tm=this.rn.T,A=this.foes(),F=A.filter(e=>(e.safe||0)<w.time+FALL&&!(this.hot.get(e)>tm-(this.rn.many?.8:1.5))),ok=(p,r)=>!(g.pl.alive&&flat(p,g.pl.p)<r+4)&&!g.ai.list.some(e=>e.alive&&e.team===g.pl.team&&!this.a.ffa&&flat(e.p,p)<r);
    if(big){let b=null,s=-1;for(const e of F){const n=F.filter(q=>flat(q.p,e.p)<12).length;if(n>s&&ok(e.p,11)){s=n;b=e.p}}if(b)return b.clone()}
    for(let i=0;i<10;i++){const e=F.length&&Math.random()<.92?F[Math.random()*F.length|0]:null,r=e?1.3:0,n=!e&&A.length&&Math.random()<.75?A[Math.random()*A.length|0].p:null,p=n?V(n.x+rnd(-9,9),0,n.z+rnd(-9,9)):e?V(e.p.x+(this.vel.get(e)?.x||0)*FALL*.8+rnd(-r,r),0,e.p.z+(this.vel.get(e)?.z||0)*FALL*.8+rnd(-r,r)):V(rnd(B.x0+4,B.x1-4),0,rnd(B.z0+4,B.z1-4));if(p.x>B.x0+1&&p.x<B.x1-1&&p.z>B.z0+1&&p.z<B.z1-1&&ok(p,6)){if(e)this.hot.set(e,tm);return p}}return null}
  drop1(p,k,big){const w=this.g.w,h=w.ray(V(p.x,60,p.z),V(0,-1,0),75),y=h?Math.max(0,h.point.y):0,d=V(rnd(-.5,.5),-1,rnd(-.5,.5)).normalize();this.rock(V(p.x,y,p.z),d,k,big,1);this.tell('m',...[p.x,y,p.z,d.x,d.z,k].map(v=>+v.toFixed(2)),big?1:0)}
  rock(p,d,k,big,me){const w=this.g.w,q=res(),m=new THREE.Mesh(q.g,q.rock),f=new THREE.Mesh(q.cone,q.fire),r=new THREE.Mesh(q.ring,new THREE.MeshBasicMaterial({color:new THREE.Color(4,.7,.15),transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));for(const x of[m,f,r]){x.layers.set(2);w.scene.add(x)}m.scale.setScalar(k);m.rotation.set(rnd(6),rnd(6),rnd(6));f.scale.set(k*1.35,k*15,k*1.35);f.quaternion.setFromUnitVectors(UP,d.clone().negate());f.renderOrder=20;r.scale.setScalar(4.2*k);r.position.set(p.x,p.y+.08,p.z);
    const o={p,d,k,big,me,m,f,r,t:FALL+(big?.8:0),s:rnd(-4,4)};this.mt.push(o);this.set_(o);if(big||this.mt.length%3===1)w.audio?.whistle(p)}
  set_(o){const q=o.m.position.copy(o.p).addScaledVector(o.d,-Math.max(0,o.t)*VEL);o.f.position.copy(q).addScaledVector(o.d,o.k*.8)}
  rocks(dt){if(!this.mt.length)return;const g=this.g,w=g.w;R.rock.uniforms.T.value=w.time;for(const o of[...this.mt]){o.t-=dt;this.set_(o);o.m.rotation.x+=o.s*dt;o.m.rotation.z+=dt*2;o.r.material.opacity=.45+.4*Math.sin(w.time*22);if(o.t>0){if(Math.random()<dt*34)w.fx?.add(o.m.position.clone(),V(rnd(-2,2),rnd(1,4),rnd(-2,2)),{life:rnd(1.1,2.1),s0:.6*o.k,s1:2.2*o.k,c:[.16,.13,.12],a:.6,drag:1});continue}
      this.gone_(o);this.mt.splice(this.mt.indexOf(o),1);this.land_(o)}}
  gone_(o){for(const m of[o.m,o.f,o.r])this.g.w.scene.remove(m);o.r.material.dispose()}
  land_(o){const g=this.g,w=g.w,p=o.p,D=p.distanceTo(g.pl.p),k=o.k;w.shake=Math.max(w.shake,clamp((o.big?1.5:.8)-D*(o.big?.016:.022),0,1));if(o.big)g.rend.flash=Math.max(g.rend.flash||0,clamp(.7-D*.008));
    for(let i=0;i<(o.big?2:1);i++)w.fx?.add(V(p.x,p.y+.3,p.z),V(),{ty:6,life:.4+i*.15,s0:.4,s1:(6+i*5)*k,c:[2.4,1,.35],a:.34,drag:0,sp:0});for(let i=0;i<12*k;i++)w.fx?.add(V(p.x,p.y+.4,p.z),V(rnd(-8,8),rnd(4,12),rnd(-8,8)),{ty:2,life:rnd(.5,1.2),s0:.10,s1:.02,c:[9,3.2,.6],drag:.6});for(let i=0;i<8;i++)w.bits.one(V(p.x+rnd(-.8,.8),p.y+rnd(.1,.6),p.z+rnd(-.8,.8)),'concrete',V(rnd(-8,8),rnd(4,12),rnd(-8,8)),rnd(.05,.2));
    {const f=w.ray(V(p.x,p.y+1,p.z),V(0,-1,0),4);if(f)w.fx?.decal({point:f.point,normal:UP,data:null},8,2.6*k,1)}
    // olbrzym burzy najbliższy dom u każdego gracza tak samo
    if(o.big)w.later(.12,()=>{let b=null,m=9;for(const h of w.struct?.houses||[]){if(h.raze)continue;const l=Math.hypot(Math.max(h.x0-p.x,0,p.x-h.x1),Math.max(h.z0-p.z,0,p.z-h.z1));if(l<m){m=l;b=h}}if(b&&!this.a.done){w.lastBy=null;w.struct.raze(b,[p.x,p.z])}});
    if(!o.me||this.a.done)return;const c=o.big?'cistern':k>1.15?'missile':'shell';this.bang(V(p.x,p.y+.5,p.z),c,'deszcz');
    // przebija dach i wybucha też na niższych piętrach
    if(p.y>2.4)w.later(.13,()=>!this.a.done&&this.bang(V(p.x,Math.max(.7,p.y-3),p.z),'gl','deszcz'));if(p.y>5)w.later(.25,()=>!this.a.done&&this.bang(V(p.x,.7,p.z),'gl','deszcz'))}
  // niebo czerwienieje i gaśnie na czas deszczu, tylko w chwili rysowania klatki
  red_(){this.sy=RUN+5;this.sa=0}
  sky(){const k=smooth(clamp(this.sa/2))*smooth(clamp(this.sy/2.2));if(k<.004)return null;const K=[SKYU.kH,SKYU.kZ,SKYU.kG,SKYU.kC,SKYU.kS,SKYU.kF,U.uSunC,U.uDayC].map(u=>[u.value,u.value.clone()]);K.forEach(([v],i)=>{const c=i===1?[.42,.20,.17]:i<5?[.80,.36,.24]:i===5?[.85,.45,.32]:i===6?[.62,.40,.30]:[.82,.66,.60];v.x*=lerp(1,c[0],k);v.y*=lerp(1,c[1],k);v.z*=lerp(1,c[2],k)});return()=>{for(const[v,o]of K)v.copy(o)}}
  update(dt){super.update(dt);if(this.sy>0){this.sy-=dt;this.sa+=dt}const r=this.rn;if(r){const g=this.g;r.T+=dt;r.many=this.foes().length>5;
      // prędkość wrogów z ich ruchu: tak samo dla botów i dla kolegów z sieci
      if((r.s=(r.s||0)+dt)>.3){for(const e of this.foes()){const o=this.vel.get(e);this.vel.set(e,{p:e.p.clone(),x:o?clamp((e.p.x-o.p.x)/r.s,-14,14):0,z:o?clamp((e.p.z-o.p.z)/r.s,-14,14):0})}r.s=0}
      if((r.f-=dt)<=0&&r.T<RUN&&!this.a.done){r.i++;r.f=rnd(.24,.40);const k=r.i%3===0?rnd(1.25,1.6):rnd(.65,1.05),p=this.goal();if(p)this.drop1(p,k,0)}
      if(r.T>=RUN&&!r.z){r.z=1;const p=this.goal(1)||this.goal();if(p&&!this.a.done)this.drop1(p,3.1,1)}
      if(r.T>RUN+4.6||this.a.done){const n=this.a.you.kills-r.k0;this.rn=null;this.vel.clear();this.hot.clear();if(!this.a.done)g.ui.toast(`Koniec deszczu, Twoje zabójstwa w tym czasie: ${n}`)}}this.rocks(dt)}
  net(e,pid){if(e[1]==='s'||e[1]==='m'){const b=this.g.net?.prof(pid),n=(i,a,z)=>clamp(+e[i]||0,a,z);if(!b||b===this.a.you)return;if(e[1]==='s'){const own=!this.a.ffa&&b.team===this.g.pl.team;this.warm_();this.red_();this.g.ui.banner(own?'Deszcz meteorytów':'Wrogi deszcz meteorytów',own?`Wezwał go ${b.name}`:'Uciekaj z czerwonych kręgów');this.g.audio.alarm?.()}else if(this.mt.length<40){const d=V(n(5,-1,1),0,n(6,-1,1));d.y=-Math.sqrt(Math.max(.2,1-d.x*d.x-d.z*d.z));this.rock(V(n(2,-600,600),n(3,-5,80),n(4,-600,600)),d.normalize(),n(7,.4,3.2),e[8]===1?1:0,0)}return}super.net(e,pid)}
  end(){for(const o of this.mt)this.gone_(o);this.mt=[];this.vel.clear();this.hot.clear();this.rn=null;this.sy=0;super.end()}
};
