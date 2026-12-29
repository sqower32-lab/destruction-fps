// Poziom grafiki Ultra: noc, deszcz, mokre ulice z odbiciami, stożki światła latarni i reflektorów, miasto dookoła mapy.
// Wszystko tutaj jest tylko obrazem. Nic nie zmienia fizyki, botów ani wspólnej gry, więc każdy może mieć inny poziom.
import * as THREE from 'three';
import {U,SKYU,M} from './render.js';
import {NC,NS,CI,BLACK,CONE,TOPS,TX,TY} from './cinesh.js';
import {City,CITY} from './city.js';
import {clamp,damp,rng,lerp,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_a=V(),_b=V(),_u=V(),_f=V(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_c=new THREE.Color(),_p4=new THREE.Vector4(),_q4=new THREE.Vector4(),_pl=new THREE.Plane(),UP=V(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0);
const T={};let TP=null,DC=null;
// tekstury poziomu Ultra dociągają się dopiero, gdy ktoś go włączy
export const cineLoad=()=>TP||=Promise.all(['road','dirt'].map(n=>new THREE.TextureLoader().loadAsync(`assets/ultra/${n}.jpg`).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;T[n]=t})).concat(new THREE.ImageLoader().loadAsync('assets/ultra/height.jpg').then(im=>{const N=512,c=document.createElement('canvas');c.width=N*4;c.height=N*3;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const o=new Uint8Array(N*N*12);for(let k=0;k<12;k++){const d=x.getImageData((k%4)*N,(k>>2)*N,N,N).data;for(let y=0;y<N;y++)for(let i=0;i<N;i++)o[k*N*N+y*N+i]=d[((N-1-y)*N+i)*4]}const t=new THREE.DataArrayTexture(o,N,N,12);t.format=THREE.RedFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;T.ht=t}))).catch(e=>{TP=null;console.warn('ultra',e)});
// śnieg zamiast deszczu i mapy bez pogody
const SNOW=new Set(['osiedle','lodowiec']);
export const cineOf=(D)=>D.br||D.space||D.suit||D.high||D.dry?'lite':D.land?'sea':'full';
const LAMP={streetlamp:{r:9.5,o:.86,i:.99,k:15},lampa_p:{r:7,o:.42,i:.95,k:5,y:.1},maszt:{r:13,o:.80,i:.98,k:16}};
export class Cine{
  constructor(g,D){this.g=g;const w=this.w=g.w,r=this.r=g.rend;w.cine_=this;this.D=D;this.full=cineOf(D)==='full';this.sea=cineOf(D)==='sea';this.snow=SNOW.has(w.map.id)?1:0;this.lit=[];this.t=0;this.top=1;this.topT=0;this.pw=1;r.cine=this;this.fk=1;
    this.lv=CI.on;if(T.ht)U.uHt.value=T.ht;if(T.road){U.uRoad.value=T.road;U.uDirt.value=T.dirt}
    U.uWet.value=this.full?1:w.map.wet?1:0;U.uRain.value=this.full&&!this.snow?1:0;U.uCN.value=0;U.uRfK.value=0;U.uTopM.value.set(0,0,0,0);
    DC||=new THREE.WebGLCubeRenderTarget(4,{type:THREE.HalfFloatType});U.uEnv.value=DC.texture;U.uEnK.value=0;for(const v of U.uCS.value)v.set(-1,0,0,0);if(CI.on>1)this.super_();
    this.rf=this.rf2=null;this.vc=new THREE.PerspectiveCamera();this.vc.matrixAutoUpdate=false;
    this.fogM=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;uniform sampler2D tC;uniform highp sampler2D tD;uniform mat4 inv;uniform vec3 cp,cG;uniform vec4 kF,cK;void main(){float z=texture2D(tD,vUv).r;vec4 p=inv*vec4(vUv*2.-1.,z*2.-1.,1.);vec3 P=p.xyz/p.w-cp;float d=length(P);vec3 D=P/d;float hz=exp(-max(0.,D.y)*5.),sky=step(.99999,z),f=1.-exp(-max(0.,d-5.)*.001*kF.w*cK.x);vec3 c=min(texture2D(tC,vUv).rgb,vec3(14.));gl_FragColor=vec4(mix(c,kF.rgb*(.5+.35*max(0.,D.y+.3))+cG*hz,mix(min(f,.97),hz*cK.y,sky)),1.);}',
      uniforms:{tC:{value:null},tD:{value:null},inv:{value:new THREE.Matrix4()},cp:{value:V()},kF:SKYU.kF,cK:r.mCo.uniforms.cK,cG:r.mCo.uniforms.cG},depthTest:false,depthWrite:false});
    if(this.full){this.topMap();this.rain();this.splash()}
    if(w.city_){this.city=w.city_;this.city.g.visible=true}
    r.cam.layers.enable(6);this.lamps();this.cars();this.neons();this.size(r.W,r.H)}
  size(W,H){for(const k of['rf','rf2'])this[k]?.dispose();if(!this.full&&!this.sea)return;const kr=CI.on>1?.75:.5,w=Math.max(8,W*kr|0),h=Math.max(8,H*kr|0),dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.rf=this.r.rt(w,h,{depthBuffer:true,depthTexture:dt});this.rf2=this.r.rt(w,h,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.fogM.uniforms.tC.value=this.rf.texture;this.fogM.uniforms.tD.value=dt}
  // zmiana poziomu w trakcie gry: efekty znikają od razu, reszta mapy zostaje
  drop(){const s=this.r.scene;for(const o of[this.rn,this.sp,this.cg])if(o){s.remove(o);o.geometry.dispose();o.material.dispose()}if(this.city)this.city.g.visible=false;U.uWet.value=this.w.map.wet?1:0;if(this.w.power)this.w.power.cones.visible=true;this.free(1);const d=this.w.day;if(d)d.lit=-1,d.kk=''}
  free(k){const r=this.r;if(r.cine===this)r.cine=null;for(const k of['rf','rf2','tp','csh'])this[k]?.dispose();this.cc?.renderTarget.dispose();U.uEnv.value=DC.texture;U.uEnK.value=0;U.uRf.value=BLACK;U.uRfK.value=0;U.uCN.value=0;U.uRain.value=0;if(!k)this.city?.free()}
  // --- Super Ultra: atlas cieni sześciu najbliższych stożków i sześcian otoczenia do odbić w lakierze, szkle i mokrym murze ---
  super_(){const S=this.cs=1024,dt=new THREE.DepthTexture(S*3,S*2,THREE.UnsignedIntType);dt.compareFunction=THREE.LessEqualCompare;dt.minFilter=dt.magFilter=THREE.LinearFilter;const t=this.csh=new THREE.WebGLRenderTarget(S*3,S*2,{depthTexture:dt,depthBuffer:true,generateMipmaps:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),R=this.r.r;R.setRenderTarget(t);R.clear();R.setRenderTarget(null);t.scissorTest=true;U.uCSh.value=dt;this.tl=Array.from({length:NS},()=>({l:null,t:-1,k:0}));this.sc=new THREE.PerspectiveCamera(70,1,.3,20);this.sc.layers.mask=30;
    const c=this.cc=new THREE.CubeCamera(.4,300,new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}));c.coordinateSystem=R.coordinateSystem;c.updateCoordinateSystem();for(const k of c.children)k.layers.mask=2|128;this.ef=0;this.r.scene.children.find(o=>o.renderOrder===10)?.layers.enable(7);this.w.gl?.layers.enable(7)}
  // które światło ma cień: najbliższe sześć; co klatkę odświeżają się dwa kafelki, najpierw te bez cienia, potem najbardziej przeterminowane
  shadows(dt){const S=this.sel,T_=this.tl,n=U.uCN.value,V_=U.uCS.value,want=[];for(let i=0;i<n;i++){V_[i].set(-1,0,0,0);const l=S[i][1];if(want.length<NS&&l.o>.6)want.push([l,i])}for(const t of T_)if(t.l&&!want.some(w=>w[0]===t.l)){t.l=null;t.t=-1;t.k=0}
    for(const[l,i]of want){let t=T_.find(q=>q.l===l);if(!t){t=T_.find(q=>!q.l);if(!t)continue;t.l=l;t.t=-1;t.k=0}t.r=i}
    const E=this.load;for(let q=0;q<(E?1:2)&&!(E>1&&this.fr&1);q++){let b=null,bs=0;for(const t of T_)if(t.l){const s=t.t<0?1e6:(this.fr-t.t)*(t.r<2?3:1);if(s>bs){bs=s;b=t}}if(b&&bs>1)this.shTile(b,T_.indexOf(b))}
    for(const t of T_)if(t.l&&t.t>=0){t.k=Math.min(1,t.k+dt*5);V_[t.r].set(T_.indexOf(t),t.k,0,0)}}
  shTile(t,i){const l=t.l,c=this.sc,r=this.r,R=r.r,s=r.scene,S=this.cs,rt=this.csh,x=(i%3)*S,y=(i/3|0)*S;c.fov=Math.min(150,Math.acos(l.o)*2*180/Math.PI+3);c.far=l.r+.5;c.near=.3;c.updateProjectionMatrix();c.position.copy(l.p);c.up.set(0,Math.abs(l.d.y)>.95?0:1,Math.abs(l.d.y)>.95?1:0);c.lookAt(_a.copy(l.p).add(l.d));c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();rt.viewport.set(x,y,S,S);rt.scissor.set(x,y,S,S);const o=s.overrideMaterial,H=this.near(l);s.overrideMaterial=M.depth;R.setRenderTarget(rt);R.render(s,c);s.overrideMaterial=o;for(const m of H)m.visible=true;U.uCM.value[i].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);t.t=this.fr}
  // jak bardzo procesor nie nadąża: 0 = pełna jakość, 1 i 2 = odbicia, cienie lamp i otoczenie odświeżają się rzadziej
  get load(){const r=this.r;return Math.max(r.eco||0,r.crowd>44?1:0)}
  // w kafelku cienia jednej lampy rysują się tylko te rodzaje rzeczy, które stoją w jej zasięgu
  near(l){const w=this.w,T=w.time,k=l.nk_;if(!k||T-k.t>1.5){const S=new Set(),r=(l.r+2)**2;for(const p of w.props)if(p.alive&&!S.has(p.type)&&(p.ctr||p).x!==undefined){const c=p.ctr||p;if((c.x-l.p.x)**2+(c.z-l.p.z)**2<r)S.add(p.type)}l.nk_={t:T+Math.random()*.4,S}}const S=l.nk_.S,H=[],off=m=>{if(m?.visible){m.visible=false;H.push(m)}};for(const t in w.im)if(!S.has(t)){const o=w.im[t];off(o.hi);off(o.lo);off(o.sh);off(o.dy)}for(const k in w.debris.im)for(const m of w.debris.im[k])off(m);return H}
  env(eye){const c=this.cc,R=this.r.r,inn=this.w.map.inside(eye.x,eye.z)&&eye.y<6.4;this.ek=damp(this.ek??0,inn||this.ef<6?0:1,4,1/60);if(this.fr%(this.load?4:2)||inn&&this.ef>=6){U.uEnK.value=this.ek*.9;return}c.position.set(eye.x,Math.max(eye.y,1.4),eye.z);c.updateMatrixWorld(true);U.uEnv.value=DC.texture;U.uEnK.value=0;const rk=U.uRfK.value,we=U.uWet.value;U.uRfK.value=0;U.uWet.value=0;U.uTS.value.set(TX/128,TY/128);U.uTl.value.image.data.fill(65535);U.uTl.value.needsUpdate=true;const f=this.ef++%6;R.setRenderTarget(c.renderTarget,f);R.render(this.r.scene,c.children[f]);U.uWet.value=we;U.uRfK.value=rk;U.uEnv.value=c.renderTarget.texture;U.uEnK.value=this.ek*.9}
  // --- mapa dachów: kamera nad mapą patrzy w dół, zapisana głębia mówi, dokąd dolatuje kropla ---
  topMap(){const b=this.w.map.b,p=14,x0=b.x0-p,z0=b.z0-p,W=b.x1-b.x0+p*2,H=b.z1-b.z0+p*2,S=1024,hi=70;const dt=new THREE.DepthTexture(S,S,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;this.tp=new THREE.WebGLRenderTarget(S,S,{depthTexture:dt,depthBuffer:true,generateMipmaps:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
    const c=this.tc=new THREE.OrthographicCamera(-W/2,W/2,H/2,-H/2,.5,hi+4);c.position.set(x0+W/2,hi+.5,z0+H/2);c.up.set(0,0,-1);c.lookAt(x0+W/2,0,z0+H/2);c.updateMatrixWorld();c.layers.mask=10;this.tb=[x0,z0+H,1/W,-1/H,hi,hi+3.5]}
  topDraw(){const r=this.r,s=r.scene,o=s.overrideMaterial;s.overrideMaterial=M.depth;r.r.setRenderTarget(this.tp);r.r.render(s,this.tc);s.overrideMaterial=o;r.r.setRenderTarget(null);const b=this.tb;U.uTop.value=this.tp.depthTexture;U.uTopM.value.set(b[0],b[1],b[2],b[3]);U.uTopH.value.set(b[4],b[5]);this.top=0;this.topT=this.t}
  // --- deszcz: smugi zawinięte wokół kamery, każda oświetlona stożkami, przez które leci ---
  rain(){const n=this.nr=(this.snow?5200:9000)*(this.lv>1?1.5:1)|0,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const R=rng(91),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=R();g.setAttribute('a',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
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
  // neony naprawdę świecą: barwna poświata na murze, na mokrej ziemi i na postaciach obok
  neons(){const add=(x,y,z,ry,c,k,on)=>{const m=Math.max(...c),nx=Math.sin(ry),nz=Math.cos(ry);this.lit.push({p:V(x+nx*.55,y,z+nz*.55),d:V(nx*.55,-.83,nz*.55).normalize(),r:12,o:.10,i:.86,c:c.map(v=>v/m),k:k*.30/Math.max(.24,(c[0]*.21+c[1]*.72+c[2]*.07)/m),on})};const pw=this.w.power;
    for(const s of this.w.signs||[])add(s.x,s.y,s.z,s.ry,s.c,15,()=>pw&&!pw.vis?0:1);if(this.lv>1)for(const s of this.city?.neon||[])add(...s,13,()=>this.nk*this.ck)}
  // zaparkowane auta z zapalonymi światłami: reflektory, tylne lampy i smuga w deszczu
  cars(){const w=this.w,L=this.pc=[];let i=0;for(const p of w.props)if(/^(car|car_b|furgon|furgon_b|bus|bus_z)$/.test(p.type)){const R=rng(Math.round(p.home?.x*13+p.home?.z*7)||i*17+3);i++;if(R()<.30)continue;L.push({p,bus:p.type.startsWith('bus'),b:R()<.75?1:0,h:R()<.10?1:0})}
    const n=L.length*4;if(!n)return;const m=this.cg=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),n);m.frustumCulled=false;m.layers.set(0);for(let i=0;i<n;i++)m.setColorAt(i,_c.setRGB(0,0,0));this.r.scene.add(m);
    L.forEach((c,i)=>{c.i=i;for(const s of[-1,1]){const e={p:V(),d:V(1,0,0),r:26,o:.86,i:.975,c:[1,.95,.84],k:26,car:c,s};c['l'+s]=e;c.e=c.e||e}this.lit.push({p:V(),d:V(1,0,0),r:24,o:.925,i:.988,c:[1,.95,.84],k:24,car:c,on:()=>c.p.alive&&!c.dead?this.nk:0})});this.carUp(1)}
  carUp(force){const m=this.cg;if(!m)return;let ch=0;for(const c of this.pc){const p=c.p,k=p.alive&&this.nk>.05?1:0;if(!force&&c.k===k&&c.x===p.x&&c.z===p.z&&c.y===p.y)continue;c.k=k;c.x=p.x;c.y=p.y;c.z=p.z;ch=1;const X=c.bus?4.52:2.10,Z=c.bus?.86:.66,Y=c.bus?.72:.70;[[1,-1],[1,1],[-1,-1],[-1,1]].forEach(([s,z],j)=>{_a.set(X*s,Y+(s<0?.06:0),Z*z).applyQuaternion(p.q);m.setMatrixAt(c.i*4+j,k?_m.compose(_b.set(p.x,p.y,p.z).add(_a),p.q,_u.set(.05,s>0?.15:.12,s>0?.30:.34)):ZERO);m.setColorAt(c.i*4+j,s>0?_c.setRGB(13,12.3,10.6):_c.setRGB(5.2,.16,.08))})}
    for(const l of this.lit)if(l.car){const p=l.car.p;l.d.set(1,-.055,0).normalize().applyQuaternion(p.q);l.p.set((l.car.bus?4.62:2.2),.70,0).applyQuaternion(p.q);l.p.x+=p.x;l.p.y+=p.y;l.p.z+=p.z}
    if(ch){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
  // najbliższe stożki, z płynnym wygaszaniem ostatnich, żeby nic nie mrugało przy ruchu kamery
  pick(c){c.getWorldDirection(_f);_u.setFromMatrixPosition(c.matrixWorld);const S=[];for(const l of this.lit){const k=l.on();if(k<=.01)continue;_a.copy(l.p).addScaledVector(l.d,l.r*.4).sub(_u);const d=_a.length();if(d>95)continue;S.push([d*(1.32-.58*clamp((_a.dot(_f)/(d+.01)+.15)/.8)),l,k])}S.sort((a,b)=>a[0]-b[0]);const mx=this.lv>1?NC:12,lim=S.length>mx?S[mx][0]:95,n=Math.min(mx,S.length);for(let i=0;i<n;i++){const[d,l,k]=S[i],f=clamp((lim-d)/7)*k*l.k;U.uCP.value[i].set(l.p.x,l.p.y,l.p.z,l.r);U.uCD.value[i].set(l.d.x,l.d.y,l.d.z,l.o);U.uCC.value[i].set(l.c[0]*f,l.c[1]*f,l.c[2]*f,l.i)}U.uCN.value=n;this.sel=S}
  // które stożki dotykają którego kafelka ekranu; w odbiciu ta sama siatka liczona z kamery pod jezdnią
  tiles(c,W,H){const t=U.uTl.value,A=t.image.data,n=U.uCN.value,P=c.projectionMatrix.elements;A.fill(0);U.uTS.value.set(TX/W,TY/H);for(let i=0;i<n;i++){const p=U.uCP.value[i],d=U.uCD.value[i],r=p.w,R=r*Math.max(.5,Math.sqrt(Math.max(.25,1.25-d.w)));_a.set(p.x+d.x*r*.5,p.y+d.y*r*.5,p.z+d.z*r*.5).applyMatrix4(c.matrixWorldInverse);const z=-_a.z;if(z<-R)continue;let x0=0,x1=TX-1,y0=0,y1=TY-1;if(z>R*1.02){const q=Math.sqrt(z*z-R*R),ex=R/q*1.25,X=_a.x/z,Y=_a.y/z,f=(v,s,m)=>(v*s*.5+.5)*m;x0=Math.max(0,Math.floor(f(X-ex,P[0],TX)));x1=Math.min(TX-1,Math.floor(f(X+ex,P[0],TX)));y0=Math.max(0,Math.floor(f(Y-ex,P[5],TY)));y1=Math.min(TY-1,Math.floor(f(Y+ex,P[5],TY)))}for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)A[y*TX+x]|=1<<i}t.needsUpdate=true}
  update(dt){this.t+=dt;const w=this.w,g=this.g,D=w.day;this.nk=w.map.nk??(w.map.night?1:0);const on=w.power?w.power.vis===false?0:1:g.tor?.black?0:1;this.pw=on;if(D?.cn)D.cn.visible=false;if(w.power)w.power.cones.visible=false;
    if(this.full&&!this.snow&&(this.wt=(this.wt??1)-dt)<=0){this.wt=2.5;const pl=g.state==='play';if(pl&&!(g.ev?.wk>.02)&&g.ev?.cur?.k!=='rain')g.audio.weather?.(w.map.inside(this.r.cam.position.x,this.r.cam.position.z)&&this.r.cam.position.y<6.4?.22:.5,'rain');else if(!pl&&this.wp_)g.audio.weather?.(0);this.wp_=pl}
    this.ck=damp(this.ck??1,on,5,dt);this.carUp();this.city?.update(dt,this.nk,this.ck)}
  // morza nie widać: kamera na lądzie patrzy w głąb albo stoi w bazie za grzbietem, więc odbicie można pominąć
  dry(c,eye){c.getWorldDirection(_f);const h=Math.hypot(_f.x,_f.z)||1;return eye.x>38&&_f.x/h>.72||eye.x>116&&eye.y<7||eye.x>56&&eye.y<1.2}
  // klatka: światła, dachy, potem scena widziana spod jezdni
  pre(c,dt){const r=this.r,R=r.r,nk=this.nk??1,O=r.mCo.uniforms;this.update(dt);if(this.full){if(this.top&&this.t-this.topT>.45||!U.uTopM.value.z)this.topDraw()}this.pick(c);
    /* zwykła mgła mapy jest tu przytłumiona, ale burza piaskowa, zamieć i strefa muszą zasłonić widok tak samo jak na niższej grafice */const fw=SKYU.kF.value.w,sw=smooth(clamp((fw-4)/10));O.cK.value.set(lerp((this.full?1.9+2.2*nk:1.2)/Math.max(1,fw*.7),1.5,sw),this.city?.85*nk:.4*nk,1.18,sw);O.cG.value.set(.060,.046,.058).multiplyScalar(nk*(this.city?.2+.8*this.ck:.35));r.mVL.uniforms.uVK.value.set(.0115,.0026,.0020,.0008);
    if(this.rn){const u=this.rn.material.uniforms,a=.013+.10*(1-nk);u.uAm.value.set(a,a*1.08,a*1.3);u.uPx.value=2*Math.tan(c.fov*Math.PI/360)/r.H;this.rn.visible=this.sp?this.sp.visible=true:true}
    this.fr=(this.fr||0)+1;if(this.csh)this.shadows(dt);const eye=_b.setFromMatrixPosition(c.matrixWorld),Y=U.uRfY.value=this.sea?this.w.sea?.o.y??0:0;if(this.cc){const h=[];for(const o of[...c.children,this.rn,this.sp,...Object.values(this.w.debris.im).flat()])if(o?.visible){o.visible=false;h.push(o)}this.env(eye);for(const o of h)o.visible=true}const S2=r.q.cine>1,done=()=>this.tiles(c,r.W,r.H);if(!this.rf||eye.y<Y+.12||eye.y>45||this.off||this.sea&&this.dry(c,eye)){U.uRfK.value=0;done();return}
    // odbicie na Ultra odświeża się co drugą klatkę, chyba że kamera szybko się obraca; na Super Ultra w każdej
    c.getWorldQuaternion(_q);if((!S2||this.load)&&this.fr&1&&U.uRfK.value&&this.q0&&this.q0.angleTo(_q)<(this.load>1?.09:.035)&&this.p0.distanceToSquared(eye)<.09){done();return}(this.q0||=new THREE.Quaternion()).copy(_q);(this.p0||=V()).copy(eye);U.uRfK.value=0;
    // odbita kamera jak w lustrze: ta sama projekcja, ale przycięta do płaszczyzny jezdni
    const v=this.vc;c.getWorldDirection(_f);_u.set(0,1,0).applyQuaternion(c.getWorldQuaternion(_q));v.position.set(eye.x,2*Y-eye.y,eye.z);v.up.set(_u.x,-_u.y,_u.z);_a.copy(v.position).add(_f.setY(-_f.y));v.lookAt(_a);v.updateMatrix();v.matrixWorld.copy(v.matrix);v.matrixWorldInverse.copy(v.matrixWorld).invert();v.matrixWorldAutoUpdate=false;v.projectionMatrix.copy(c.projectionMatrix);v.layers.mask=c.layers.mask&~64;v.near=c.near;v.far=c.far;
    U.uRfM.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse);
    _pl.set(UP,-(Y-.02)).applyMatrix4(v.matrixWorldInverse);const n=_pl.normal,P=v.projectionMatrix.elements;_p4.set(n.x,n.y,n.z,_pl.constant);_q4.set((Math.sign(n.x)+P[8])/P[0],(Math.sign(n.y)+P[9])/P[5],-1,(1+P[10])/P[14]);_p4.multiplyScalar(2/_p4.dot(_q4));P[2]=_p4.x;P[6]=_p4.y;P[10]=_p4.z+1;P[14]=_p4.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const hid=[];for(const o of c.children)if(o.visible){o.visible=false;hid.push(o)}for(const o of[this.rn,this.sp,...this.sea?[this.w.sea?.m,this.w.sea?.wk,this.w.dress?.wo,this.w.smoke?.f]:[]])if(o?.visible){o.visible=false;hid.push(o)}
    U.uRf.value=BLACK;this.tiles(v,this.rf.width,this.rf.height);const we=U.uWet.value;U.uWet.value=0;R.setRenderTarget(this.rf);R.render(r.scene,v);U.uWet.value=we;for(const o of hid)o.visible=true;const u=this.fogM.uniforms;u.inv.value.multiplyMatrices(v.projectionMatrix,v.matrixWorldInverse).invert();u.cp.value.copy(v.position);r.q2(this.fogM,this.rf2);U.uRf.value=this.rf2.texture;U.uRfK.value=1;done()}
}
