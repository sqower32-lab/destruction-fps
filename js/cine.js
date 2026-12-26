// Poziom grafiki Ultra: noc, deszcz, mokre ulice z odbiciami, stożki światła latarni i reflektorów, miasto dookoła mapy.
// Wszystko tutaj jest tylko obrazem. Nic nie zmienia fizyki, botów ani wspólnej gry, więc każdy może mieć inny poziom.
import * as THREE from 'three';
import {U,SKYU,M} from './render.js';
import {NC,CI,BLACK,CONE,TOPS} from './cinesh.js';
import {City,CITY} from './city.js';
import {clamp,damp,rng} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_a=V(),_b=V(),_u=V(),_f=V(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_c=new THREE.Color(),_p4=new THREE.Vector4(),_q4=new THREE.Vector4(),_pl=new THREE.Plane(),UP=V(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const T={};let TP=null;
// tekstury poziomu Ultra dociągają się dopiero, gdy ktoś go włączy
export const cineLoad=()=>TP||=Promise.all(['road','dirt'].map(n=>new THREE.TextureLoader().loadAsync(`assets/ultra/${n}.jpg`).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;T[n]=t}))).catch(e=>{TP=null;console.warn('ultra',e)});
// śnieg zamiast deszczu i mapy bez pogody
const SNOW=new Set(['osiedle','lodowiec']);
export const cineOf=(D)=>D.br||D.space||D.suit?'lite':'full';
const LAMP={streetlamp:{r:9.5,o:.86,i:.99,k:15},lampa_p:{r:7,o:.42,i:.95,k:5,y:.1},maszt:{r:13,o:.80,i:.98,k:16}};
export class Cine{
  constructor(g,D){this.g=g;const w=this.w=g.w,r=this.r=g.rend;w.cine_=this;this.D=D;this.full=cineOf(D)==='full';this.snow=SNOW.has(w.map.id)?1:0;this.lit=[];this.t=0;this.top=1;this.topT=0;this.pw=1;r.cine=this;this.fk=1;
    if(T.road){U.uRoad.value=T.road;U.uDirt.value=T.dirt}
    U.uWet.value=this.full?1:w.map.wet?1:0;U.uRain.value=this.full&&!this.snow?1:0;U.uCN.value=0;U.uRfK.value=0;U.uTopM.value.set(0,0,0,0);
    this.rf=this.rf2=null;this.vc=new THREE.PerspectiveCamera();this.vc.matrixAutoUpdate=false;
    this.fogM=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;uniform sampler2D tC;uniform highp sampler2D tD;uniform mat4 inv;uniform vec3 cp,cG;uniform vec4 kF,cK;void main(){float z=texture2D(tD,vUv).r;vec4 p=inv*vec4(vUv*2.-1.,z*2.-1.,1.);vec3 P=p.xyz/p.w-cp;float d=length(P);vec3 D=P/d;float hz=exp(-max(0.,D.y)*5.),sky=step(.99999,z),f=1.-exp(-max(0.,d-5.)*.001*kF.w*cK.x);vec3 c=min(texture2D(tC,vUv).rgb,vec3(14.));gl_FragColor=vec4(mix(c,kF.rgb*(.5+.35*max(0.,D.y+.3))+cG*hz,mix(min(f,.97),hz*cK.y,sky)),1.);}',
      uniforms:{tC:{value:null},tD:{value:null},inv:{value:new THREE.Matrix4()},cp:{value:V()},kF:SKYU.kF,cK:r.mCo.uniforms.cK,cG:r.mCo.uniforms.cG},depthTest:false,depthWrite:false});
    if(this.full){this.topMap();this.rain();this.splash()}
    if(w.city_){this.city=w.city_;this.city.g.visible=true}
    r.cam.layers.enable(6);this.lamps();this.cars();this.size(r.W,r.H)}
  size(W,H){for(const k of['rf','rf2'])this[k]?.dispose();if(!this.full)return;const w=Math.max(8,W>>1),h=Math.max(8,H>>1),dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.rf=this.r.rt(w,h,{depthBuffer:true,depthTexture:dt});this.rf2=this.r.rt(w,h,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.fogM.uniforms.tC.value=this.rf.texture;this.fogM.uniforms.tD.value=dt}
  // zmiana poziomu w trakcie gry: efekty znikają od razu, reszta mapy zostaje
  drop(){const s=this.r.scene;for(const o of[this.rn,this.sp,this.cg])if(o){s.remove(o);o.geometry.dispose();o.material.dispose()}if(this.city)this.city.g.visible=false;U.uWet.value=this.w.map.wet?1:0;if(this.w.power)this.w.power.cones.visible=true;this.free(1);const d=this.w.day;if(d)d.lit=-1,d.kk=''}
  free(k){const r=this.r;if(r.cine===this)r.cine=null;for(const k of['rf','rf2','tp'])this[k]?.dispose();U.uRf.value=BLACK;U.uRfK.value=0;U.uCN.value=0;U.uRain.value=0;if(!k)this.city?.free()}
  // --- mapa dachów: kamera nad mapą patrzy w dół, zapisana głębia mówi, dokąd dolatuje kropla ---
  topMap(){const b=this.w.map.b,p=14,x0=b.x0-p,z0=b.z0-p,W=b.x1-b.x0+p*2,H=b.z1-b.z0+p*2,S=1024,hi=70;const dt=new THREE.DepthTexture(S,S,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;this.tp=new THREE.WebGLRenderTarget(S,S,{depthTexture:dt,depthBuffer:true,generateMipmaps:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
    const c=this.tc=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,.5,hi+4);c.position.set(x0+W/2,hi+.5,z0+H/2);c.up.set(0,0,-1);c.lookAt(x0+W/2,0,z0+H/2);c.updateMatrixWorld();c.layers.mask=10;this.tb=[x0,z0+H,1/W,-1/H,hi,hi+3.5]}
  topDraw(){const r=this.r,s=r.scene,o=s.overrideMaterial;s.overrideMaterial=M.depth;r.r.setRenderTarget(this.tp);r.r.render(s,this.tc);s.overrideMaterial=o;r.r.setRenderTarget(null);const b=this.tb;U.uTop.value=this.tp.depthTexture;U.uTopM.value.set(b[0],b[1],b[2],b[3]);U.uTopH.value.set(b[4],b[5]);this.top=0;this.topT=this.t}
  // --- deszcz: smugi zawinięte wokół kamery, każda oświetlona stożkami, przez które leci ---
  rain(){const n=this.nr=this.snow?5200:9000,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const R=rng(91),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=R();g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
    const m=this.rn=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor,defines:this.snow?{SNOW:1}:{},
      uniforms:{uT:U.uTime,uCN:U.uCN,uCP:U.uCP,uCD:U.uCD,uCC:U.uCC,uTop:U.uTop,uTopM:U.uTopM,uTopH:U.uTopH,uFN:U.uFN,uFP:U.uFP,uFD:U.uFD,uFC:U.uFC,uAm:{value:V(.02,.024,.032)},uPx:{value:.001}},
      vertexShader:`attribute vec4 a;uniform float uT,uPx;uniform vec3 uAm;uniform int uFN;uniform vec4 uFP[4],uFD[4],uFC[4];varying vec3 vC;varying vec2 vQ;
${CONE}
${TOPS}
      void main(){vec3 s=vec3(30.,17.,30.),o=cameraPosition-s*vec3(.5,.42,.5);
      #ifdef SNOW
      vec3 v=vec3(.55+.3*sin(a.w*40.),-1.15-.5*a.w,.35);vec3 p=a.xyz*s+v*uT+vec3(sin(uT*.9+a.w*50.),0.,cos(uT*.7+a.w*70.))*.25;
      #else
      vec3 v=vec3(1.5,-15.-5.*a.w,.7);vec3 p=a.xyz*s+v*uT;
      #endif
      p=o+mod(p-o,s);vec3 e=p-cameraPosition;float d=length(e),w=smoothstep(1.1,3.2,d)*smoothstep(15.,10.,d);
      if(p.y<topY(p.xz)+.02||w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 c=uAm;for(int i=0;i<${NC};i++){if(i>=uCN)break;vec3 l;vec3 k=coneAt(i,p,l);c+=k*(.10+.42*pow(max(dot(l,e/d),0.),6.));}
      for(int i=0;i<4;i++){if(i>=uFN)break;vec3 q=p-uFP[i].xyz;float l=length(q);c+=uFC[i].rgb*smoothstep(uFD[i].w,uFC[i].w,dot(q/l,uFD[i].xyz))/(1.+l*l*.03)*.05;}
      #ifdef SNOW
      vec3 rt=normalize(cross(e,vec3(0.,1.,0.))),uq=cross(rt,e/d);float r=max(.010+.010*a.w,uPx*d*.9);vec4 g=viewMatrix*vec4(p+(rt*position.x+uq*(position.y*2.-1.))*r,1.);c*=3.2*min(1.,(.010+.010*a.w)/r*(.010+.010*a.w)/r+.12);
      #else
      vec3 dr=normalize(v),rt=normalize(cross(e,dr));float r=max(.0030,uPx*d*.55),L=.34+.30*a.w;vec4 g=viewMatrix*vec4(p-dr*L*position.y+rt*position.x*r,1.);c*=min(1.,.0030/r+.10)*2.6;
      #endif
      vC=c*w;vQ=vec2(position.x,position.y);gl_Position=projectionMatrix*g;}`,
      fragmentShader:`varying vec3 vC;varying vec2 vQ;void main(){
      #ifdef SNOW
      float k=smoothstep(1.,.2,length(vec2(vQ.x,vQ.y*2.-1.)));
      #else
      float k=(1.-vQ.x*vQ.x)*smoothstep(0.,.25,vQ.y)*smoothstep(1.,.35,vQ.y);
      #endif
      if(k<.04)discard;gl_FragColor=vec4(vC*k,.86);}`}));m.frustumCulled=false;m.layers.set(0);m.renderOrder=24;this.r.scene.add(m)}
  // --- rozbryzgi: krótkie korony tam, gdzie kropla trafia w ziemię, dach albo maskę auta ---
  splash(){if(this.snow)return;const n=2600,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const R=rng(17),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=R();g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
    const m=this.sp=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uT:U.uTime,uCN:U.uCN,uCP:U.uCP,uCD:U.uCD,uCC:U.uCC,uTop:U.uTop,uTopM:U.uTopM,uTopH:U.uTopH,uFN:U.uFN,uFP:U.uFP,uFD:U.uFD,uFC:U.uFC,uAm:this.rn.material.uniforms.uAm},
      vertexShader:`attribute vec4 a;uniform float uT;uniform vec3 uAm;uniform int uFN;uniform vec4 uFP[4],uFD[4],uFC[4];varying vec3 vC;varying vec3 vQ;
${CONE}
${TOPS}
      void main(){float r=2.6+1.6*a.z,k=uT*r+a.w*9.,q=fract(k),id=floor(k);vec2 h=fract(sin(vec2(id*12.9+a.x*78.,id*37.7+a.y*41.))*4375.5);vec2 s=vec2(22.),o=cameraPosition.xz-s*.5,x=o+mod(h*s-o,s);float y=max(topY(x),0.);vec3 p=vec3(x.x,y+.01,x.y),e=p-cameraPosition;float d=length(e);if(p.y>cameraPosition.y+.5||d>11.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 c=uAm;for(int i=0;i<${NC};i++){if(i>=uCN)break;vec3 l;c+=coneAt(i,p,l)*.16;}for(int i=0;i<4;i++){if(i>=uFN)break;vec3 z=p-uFP[i].xyz;float l=length(z);c+=uFC[i].rgb*smoothstep(uFD[i].w,uFC[i].w,dot(z/l,uFD[i].xyz))/(1.+l*l*.03)*.04;}
      vec3 rt=normalize(cross(e,vec3(0.,1.,0.)));float w=.008+.030*q,H=.034*(.4+a.z)*sin(min(1.,.15+q*1.2)*3.1416);vC=c*(1.-q)*smoothstep(11.,6.,d)*1.5;vQ=vec3(position.xy,q);gl_Position=projectionMatrix*viewMatrix*vec4(p+rt*position.x*w+vec3(0.,position.y*H,0.),1.);}`,
      fragmentShader:'varying vec3 vC,vQ;void main(){float x=abs(vQ.x),y=vQ.y,k=smoothstep(.9,.0,length(vec2(x*1.1,(y-.35)*1.7)));k*=k*.8;gl_FragColor=vec4(vC*k,1.);}'}));m.frustumCulled=false;m.layers.set(0);m.renderOrder=23;this.r.scene.add(m)}
  // --- źródła światła: latarnie mapy, a niżej reflektory aut ---
  lamps(){const w=this.w,soda=[1,.66,.32];for(const l of[...(w.street||[]),...(w.nl||[])]){const t=LAMP[l.k]||LAMP.streetlamp,c=l.c||soda;this.lit.push({p:V(l.x,l.y-(t.y||.02),l.z),d:V(0,-1,0),r:t.r,o:t.o,i:t.i,c,k:t.k,on:()=>l.on?this.pw*(w.nl?.includes(l)?clamp((w.map.nk||0)*1.6-.3):1):0})}
    if(w.power)w.power.cones.visible=false}
  // zaparkowane auta z zapalonymi światłami: reflektory, tylne lampy i smuga w deszczu
  cars(){const w=this.w,L=this.pc=[];let i=0;for(const p of w.props)if(/^(car|car_b|bus)$/.test(p.type)){const R=rng(Math.round(p.home?.x*13+p.home?.z*7)||i*17+3);i++;if(R()<.30)continue;L.push({p,bus:p.type==='bus',b:R()<.75?1:0,h:R()<.10?1:0})}
    const n=L.length*4;if(!n)return;const m=this.cg=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),n);m.frustumCulled=false;m.layers.set(0);for(let i=0;i<n;i++)m.setColorAt(i,_c.setRGB(0,0,0));this.r.scene.add(m);
    L.forEach((c,i)=>{c.i=i;for(const s of[-1,1]){const e={p:V(),d:V(1,0,0),r:26,o:.86,i:.975,c:[1,.95,.84],k:26,car:c,s};c['l'+s]=e;c.e=c.e||e}this.lit.push({p:V(),d:V(1,0,0),r:24,o:.925,i:.988,c:[1,.95,.84],k:24,car:c,on:()=>c.p.alive&&!c.dead?this.nk:0})});this.carUp(1)}
  carUp(force){const m=this.cg;if(!m)return;let ch=0;for(const c of this.pc){const p=c.p,k=p.alive&&this.nk>.05?1:0;if(!force&&c.k===k&&c.x===p.x&&c.z===p.z&&c.y===p.y)continue;c.k=k;c.x=p.x;c.y=p.y;c.z=p.z;ch=1;const X=c.bus?4.52:2.10,Z=c.bus?.86:.66,Y=c.bus?.72:.70;[[1,-1],[1,1],[-1,-1],[-1,1]].forEach(([s,z],j)=>{_a.set(X*s,Y+(s<0?.06:0),Z*z).applyQuaternion(p.q);m.setMatrixAt(c.i*4+j,k?_m.compose(_b.set(p.x,p.y,p.z).add(_a),p.q,_u.set(.05,s>0?.15:.12,s>0?.30:.34)):ZERO);m.setColorAt(c.i*4+j,s>0?_c.setRGB(13,12.3,10.6):_c.setRGB(5.2,.16,.08))})}
    for(const l of this.lit)if(l.car){const p=l.car.p;l.d.set(1,-.055,0).normalize().applyQuaternion(p.q);l.p.set((l.car.bus?4.62:2.2),.70,0).applyQuaternion(p.q);l.p.x+=p.x;l.p.y+=p.y;l.p.z+=p.z}
    if(ch){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
  // najbliższe stożki, z płynnym wygaszaniem ostatnich, żeby nic nie mrugało przy ruchu kamery
  pick(c){c.getWorldDirection(_f);_u.setFromMatrixPosition(c.matrixWorld);const S=[];for(const l of this.lit){const k=l.on();if(k<=.01)continue;_a.copy(l.p).addScaledVector(l.d,l.r*.4).sub(_u);const d=_a.length();if(d>95)continue;S.push([d*(1.32-.58*clamp((_a.dot(_f)/(d+.01)+.15)/.8)),l,k])}S.sort((a,b)=>a[0]-b[0]);const lim=S.length>NC?S[NC][0]:95,n=Math.min(NC,S.length);for(let i=0;i<n;i++){const[d,l,k]=S[i],f=clamp((lim-d)/7)*k*l.k;U.uCP.value[i].set(l.p.x,l.p.y,l.p.z,l.r);U.uCD.value[i].set(l.d.x,l.d.y,l.d.z,l.o);U.uCC.value[i].set(l.c[0]*f,l.c[1]*f,l.c[2]*f,l.i)}U.uCN.value=n}
  update(dt){this.t+=dt;const w=this.w,g=this.g,D=w.day;this.nk=w.map.nk??(w.map.night?1:0);const on=w.power?w.power.vis===false?0:1:g.tor?.black?0:1;this.pw=on;if(D?.cn)D.cn.visible=false;if(w.power)w.power.cones.visible=false;
    if(this.full&&!this.snow&&(this.wt=(this.wt??1)-dt)<=0){this.wt=2.5;const pl=g.state==='play';if(pl&&!(g.ev?.wk>.02)&&g.ev?.cur?.k!=='rain')g.audio.weather?.(w.map.inside(this.r.cam.position.x,this.r.cam.position.z)&&this.r.cam.position.y<6.4?.22:.5,'rain');else if(!pl&&this.wp_)g.audio.weather?.(0);this.wp_=pl}
    this.ck=damp(this.ck??1,on,5,dt);this.carUp();this.city?.update(dt,this.nk,this.ck)}
  // klatka: światła, dachy, potem scena widziana spod jezdni
  pre(c,dt){const r=this.r,R=r.r,nk=this.nk??1,O=r.mCo.uniforms;this.update(dt);if(this.full){if(this.top&&this.t-this.topT>.45||!U.uTopM.value.z)this.topDraw()}this.pick(c);
    const ev=(this.g.ev?.wk||0);O.cK.value.set((this.full?1.9+2.2*nk:1.2)/Math.max(1,SKYU.kF.value.w*.7),this.city?.85*nk:.4*nk,1.18,0);O.cG.value.set(.060,.046,.058).multiplyScalar(nk*(this.city?.2+.8*this.ck:.35));r.mVL.uniforms.uVK.value.set(.0115,.0026,.0020,0);
    if(this.rn){const u=this.rn.material.uniforms,a=.013+.10*(1-nk);u.uAm.value.set(a,a*1.08,a*1.3);u.uPx.value=2*Math.tan(c.fov*Math.PI/360)/r.H;this.rn.visible=this.sp?this.sp.visible=true:true}
    U.uRfK.value=0;const eye=_b.setFromMatrixPosition(c.matrixWorld),Y=U.uRfY.value=0;if(!this.rf||eye.y<Y+.12||eye.y>45||this.off)return;
    // odbita kamera jak w lustrze: ta sama projekcja, ale przycięta do płaszczyzny jezdni
    const v=this.vc;c.getWorldDirection(_f);_u.set(0,1,0).applyQuaternion(c.getWorldQuaternion(_q));v.position.set(eye.x,2*Y-eye.y,eye.z);v.up.set(_u.x,-_u.y,_u.z);_a.copy(v.position).add(_f.setY(-_f.y));v.lookAt(_a);v.updateMatrix();v.matrixWorld.copy(v.matrix);v.matrixWorldInverse.copy(v.matrixWorld).invert();v.matrixWorldAutoUpdate=false;v.projectionMatrix.copy(c.projectionMatrix);v.layers.mask=c.layers.mask&~64;v.near=c.near;v.far=c.far;
    U.uRfM.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse);
    _pl.set(UP,-(Y-.02)).applyMatrix4(v.matrixWorldInverse);const n=_pl.normal,P=v.projectionMatrix.elements;_p4.set(n.x,n.y,n.z,_pl.constant);_q4.set((Math.sign(n.x)+P[8])/P[0],(Math.sign(n.y)+P[9])/P[5],-1,(1+P[10])/P[14]);_p4.multiplyScalar(2/_p4.dot(_q4));P[2]=_p4.x;P[6]=_p4.y;P[10]=_p4.z+1;P[14]=_p4.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const hid=[];for(const o of c.children)if(o.visible){o.visible=false;hid.push(o)}for(const o of[this.rn,this.sp])if(o?.visible){o.visible=false;hid.push(o)}
    U.uRf.value=BLACK;const we=U.uWet.value;U.uWet.value=0;R.setRenderTarget(this.rf);R.render(r.scene,v);U.uWet.value=we;for(const o of hid)o.visible=true;const u=this.fogM.uniforms;u.inv.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse).invert();u.cp.value.copy(v.position);r.q2(this.fogM,this.rf2);U.uRf.value=this.rf2.texture;U.uRfK.value=1}
}
