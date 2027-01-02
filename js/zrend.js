// Horda na ekranie: geometria i animacje zombie w pamięci karty graficznej. Każdy rodzaj to jedno rysowanie na całą grupę,
// a szkielet liczy karta z tekstury ruchów (klatki × kości), więc sto postaci kosztuje procesor tyle co kilka zwykłych.
import * as THREE from 'three';
import {patch,U,M} from './render.js';
import {b64} from './util.js';
import {img} from './assets.js';
export const Z={};
const NB=22,ORD=['cywil','pacjent','robol','zolnierz','biegacz','czolg','wybuch','krzyk','lekarz','pelzacz','wspinacz','pancerz','brutal','lowca','ohyda','krolowa','pluwacz','burzer'];
// rodzaje z własnym plikiem i własnymi teksturami
const OWN=['pluwacz','burzer'];
// miejsca cięcia: grupa wierzchołków -> staw, do którego zapada się odcięta część, i kość, która go niesie
const CUT=[null,['head',3],['armL',5],['armR',9],['shinL',13],['shinR',16]];
export const LAY=5,SHL=6;
export const zomLoad=tex=>Z.p||=(async()=>{
  const s=tex>512?'':'5',J=u=>fetch('assets/zom/'+u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()}),TL=new THREE.TextureLoader(),T=(n,srgb)=>TL.loadAsync(`assets/zom/zom_${n}${s}.jpg`).then(t=>{t.flipY=false;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t});
  const bt=async(s,srgb)=>{const b=new Blob([b64(s,Uint8Array)],{type:'image/jpeg'});let i;try{i=await createImageBitmap(b,tex>512?{}:{resizeWidth:512,resizeHeight:512,resizeQuality:'high'})}catch(e){i=await img(b)}const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=4;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t};
  const[g,a,col,nrm,orm,...own]=await Promise.all([J('zom.json'),J('anim.json'),T('col',1),T('nrm'),T('orm'),...OWN.map(k=>J(`z_${k}.json`).then(async d=>({...d,x:[await bt(d.col,1),await bt(d.nrm),await bt(d.orm)]})))]);OWN.forEach((k,i)=>g.types[k]=own[i]);
  const R=Z.rest=g.bones.map(b=>b.r),P=g.bones.map(b=>b.p),N=Z.id={};g.bones.forEach((b,i)=>N[b.n]=i);Z.clip=a.clips;Z.frames=a.frames;
  // kinematyka prosta raz przy wczytaniu: macierze kości dla każdej klatki, w tej samej postaci czyta je karta i procesor (kolizje trafień)
  const q=b64(a.q,Int16Array),h=b64(a.h,Float32Array),F=a.frames,O=Z.mat=new Float32Array(F*NB*12),qw=new Float32Array(NB*4),pw=new Float32Array(NB*3);
  for(let f=0;f<F;f++)for(let i=0;i<NB;i++){const o=(f*NB+i)*4,p=P[i];let x=q[o]/32767,y=q[o+1]/32767,z=q[o+2]/32767,w=q[o+3]/32767;const l=1/Math.hypot(x,y,z,w);x*=l;y*=l;z*=l;w*=l;let X,Y,Zz,W,px,py,pz;
    if(p<0){X=x;Y=y;Zz=z;W=w;px=h[f*3];py=h[f*3+1];pz=h[f*3+2]}else{const a_=qw[p*4],b=qw[p*4+1],c=qw[p*4+2],d=qw[p*4+3];X=d*x+a_*w+b*z-c*y;Y=d*y-a_*z+b*w+c*x;Zz=d*z+a_*y-b*x+c*w;W=d*w-a_*x-b*y-c*z;const vx=R[i][0]-R[p][0],vy=R[i][1]-R[p][1],vz=R[i][2]-R[p][2],tx=2*(b*vz-c*vy),ty=2*(c*vx-a_*vz),tz=2*(a_*vy-b*vx);px=pw[p*3]+vx+d*tx+b*tz-c*ty;py=pw[p*3+1]+vy+d*ty+c*tx-a_*tz;pz=pw[p*3+2]+vz+d*tz+a_*ty-b*tx}
    qw[i*4]=X;qw[i*4+1]=Y;qw[i*4+2]=Zz;qw[i*4+3]=W;pw[i*3]=px;pw[i*3+1]=py;pw[i*3+2]=pz;
    const m=(f*NB+i)*12,r=R[i],a0=1-2*(Y*Y+Zz*Zz),a1=2*(X*Y-Zz*W),a2=2*(X*Zz+Y*W),b0=2*(X*Y+Zz*W),b1=1-2*(X*X+Zz*Zz),b2=2*(Y*Zz-X*W),c0=2*(X*Zz-Y*W),c1=2*(Y*Zz+X*W),c2=1-2*(X*X+Y*Y);
    O[m]=a0;O[m+1]=a1;O[m+2]=a2;O[m+3]=px-(a0*r[0]+a1*r[1]+a2*r[2]);O[m+4]=b0;O[m+5]=b1;O[m+6]=b2;O[m+7]=py-(b0*r[0]+b1*r[1]+b2*r[2]);O[m+8]=c0;O[m+9]=c1;O[m+10]=c2;O[m+11]=pz-(c0*r[0]+c1*r[1]+c2*r[2])}
  const H=new Uint16Array(O.length);for(let i=0;i<O.length;i++)H[i]=THREE.DataUtils.toHalfFloat(O[i]);const vat=Z.vat=new THREE.DataTexture(H,NB*3,F,THREE.RGBAFormat,THREE.HalfFloatType);vat.minFilter=vat.magFilter=THREE.LinearFilter;vat.needsUpdate=true;
  const mk=m=>{const n=m.n,p=b64(m.p,Uint16Array),u=b64(m.u,Uint16Array),V=new Float32Array(n*3),nn=b64(m.q,Int8Array),k=m.sp/65535;for(let i=0;i<n*3;i++)V[i]=p[i]*k+m.mn[i%3];const G={position:new THREE.BufferAttribute(V,3),normal:new THREE.BufferAttribute(nn,3,true),uv:new THREE.BufferAttribute(u,2,true),bi:new THREE.BufferAttribute(b64(m.b,Uint8Array),4),bw:new THREE.BufferAttribute(b64(m.w,Uint8Array),4,true),bg:new THREE.BufferAttribute(b64(m.g,Uint8Array),1)};return{G,I:new THREE.BufferAttribute(b64(m.i,Uint16Array),1),t:m.t}};
  Z.types=ORD.filter(t=>g.types[t]);Z.T={};Z.types.forEach((t,i)=>{const d=g.types[t];Z.T[t]={i,sc:d.sc,hi:mk(d.hi),lo:mk(d.lo),x:d.x}});
  const piv=CUT.map(c=>c?new THREE.Vector4(...R[N[c[0]]],c[1]===3?N.neck:P[N[c[0]]]):new THREE.Vector4());
  const un={uVat:{value:vat},uPiv:{value:piv}},VP=`attribute vec4 bi,bw,iA,iC;attribute float bg;uniform highp sampler2D uVat;uniform vec4 uPiv[6];varying vec4 vIC;
vec4 vr_(float x,float f){return textureLod(uVat,vec2((x+.5)/${NB*3}.,(f+.5)/${F}.),0.);}
`,SK=`vec4 r0_=vec4(0.),r1_=vec4(0.),r2_=vec4(0.);vec3 zp_=position;{int g_=int(bg+.5);vec4 I_=bi,W_=bw;if(g_>0&&((int(iA.w+.5)>>(g_-1))&1)==1){vec4 q_=uPiv[g_];zp_=q_.xyz;I_=vec4(q_.w);W_=vec4(1.,0.,0.,0.);}
for(int k=0;k<4;k++){float w_=W_[k];if(w_<.004)continue;float b_=I_[k]*3.;vec4 a0=vr_(b_,iA.x),a1=vr_(b_+1.,iA.x),a2=vr_(b_+2.,iA.x);if(iA.z>.004){a0=mix(a0,vr_(b_,iA.y),iA.z);a1=mix(a1,vr_(b_+1.,iA.y),iA.z);a2=mix(a2,vr_(b_+2.,iA.y),iA.z);}r0_+=w_*a0;r1_+=w_*a1;r2_+=w_*a2;}}
`,skin=(m,bas)=>{const f=m.onBeforeCompile;m.onBeforeCompile=function(s,r){f?.call(m,s,r);Object.assign(s.uniforms,un);let v=s.vertexShader;if(!v.includes('vr_('))v=v.replace('#include <common>','#include <common>\n'+VP);
    if(!bas)v=v.replace('#include <beginnormal_vertex>',SK+'vec3 objectNormal=normalize(vec3(dot(r0_.xyz,normal),dot(r1_.xyz,normal),dot(r2_.xyz,normal)));vIC=iC;').replace('#include <begin_vertex>','vec3 transformed=vec3(dot(r0_,vec4(zp_,1.)),dot(r1_,vec4(zp_,1.)),dot(r2_,vec4(zp_,1.)));');else v=v.replace('#include <begin_vertex>',SK+'vec3 transformed=vec3(dot(r0_,vec4(zp_,1.)),dot(r1_,vec4(zp_,1.)),dot(r2_,vec4(zp_,1.)));');s.vertexShader=v;s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','{vec3 mn_=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mn_.z=sqrt(max(.05,1.-dot(mn_.xy,mn_.xy)));normal=normalize(tbn*mn_);}')};return m};
  // iC: barwa ubrania rgb i stan w alfie: do 1 oczy i worki świecą zwykle, powyżej 1 biel trafienia, poniżej zera szron
  const mz=(col,nrm,orm)=>{const m=skin(patch(new THREE.MeshStandardMaterial({map:col,normalMap:nrm,roughnessMap:orm,roughness:1,metalness:0,normalScale:new THREE.Vector2(1,1)}),{key:'zom',uniforms:{uOrm:{value:orm},uEx:U.uEx,uTime:U.uTime},vpars:VP,fpars:'varying vec4 vIC;uniform sampler2D uOrm;uniform float uEx,uTime;\n',
    fn:'vec3 zo_=texture2D(uOrm,vMapUv).rgb;AO_=zo_.r;float cl_=clamp(1.-texture2D(normalMap,vNormalMapUv).b,0.,.5)*2.;diffuseColor.rgb*=mix(vec3(1.),vIC.rgb,cl_);float fz_=clamp(-vIC.a,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.62,.80)*(.5+dot(diffuseColor.rgb,vec3(1.4))),fz_*.78);roughnessFactor=mix(roughnessFactor,.22,fz_);',
    end:'outgoingLight+=diffuseColor.rgb*zo_.b*(2.2+.5*sin(uTime*7.+vWP.x*3.+vWP.z*5.))*min(3.,2.6/uEx)*(1.-fz_)*step(-.5,vIC.a);outgoingLight+=vec3(1.,.82,.62)*max(0.,vIC.a-1.)*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.4)*1.6/uEx;',post:'gl_FragColor.a=.86;'}));
  m.customProgramCacheKey=()=>'zom';return m};M.zom=mz(col,nrm,orm);for(const t in Z.T)Z.T[t].mat=Z.T[t].x?mz(...Z.T[t].x):M.zom;M.zdepth=skin(new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}),1);M.zdepth.customProgramCacheKey=()=>'zdep';return Z})().catch(e=>{Z.p=null;throw e});
// punkt w układzie kości dla danej klatki, w układzie postaci (przód +x, góra +y)
export function bone(f,b,x,y,z,o){const m=(Math.round(f)*NB+b)*12,O=Z.mat;o.x=O[m]*x+O[m+1]*y+O[m+2]*z+O[m+3];o.y=O[m+4]*x+O[m+5]*y+O[m+6]*z+O[m+7];o.z=O[m+8]*x+O[m+9]*y+O[m+10]*z+O[m+11];return o}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_f=new THREE.Frustum(),_b=new THREE.Sphere();
class Batch{ // jedna grupa: rodzaj i poziom szczegółu
  constructor(sc,G,mat,layer,cap){const g=new THREE.BufferGeometry();for(const k in G.G)g.setAttribute(k,G.G[k]);g.setIndex(G.I);this.a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.c=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.a.setUsage(THREE.DynamicDrawUsage);this.c.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);g.setAttribute('iC',this.c);const m=this.m=new THREE.InstancedMesh(g,mat,cap);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.layers.set(layer);m.count=0;m.visible=false;m.matrixAutoUpdate=false;this.cap=cap;this.n=0;sc.add(m)}
  put(z,m){const n=this.n;if(n>=this.cap)return;this.n++;m.toArray(this.m.instanceMatrix.array,n*16);const a=this.a.array,c=this.c.array,k=n*4;a[k]=z.fa;a[k+1]=z.fb;a[k+2]=z.bl;a[k+3]=z.cut;c[k]=z.tint[0];c[k+1]=z.tint[1];c[k+2]=z.tint[2];c[k+3]=z.glow}
  end(){const m=this.m,n=this.n;m.count=n;m.visible=n>0;if(n)for(const[t,k]of[[m.instanceMatrix,16],[this.a,4],[this.c,4]]){t.clearUpdateRanges();t.addUpdateRange(0,n*k);t.needsUpdate=true}this.n=0}
  free(){this.m.removeFromParent();this.m.geometry.dispose();this.m.dispose()}
}
export class ZRend{
  constructor(w,rend,cap=72){this.w=w;this.r=rend;this.sc=rend.scene;this.cap=cap;this.B={};rend.cam.layers.enable(LAY);rend.zsh=s=>this.shadow(s);this.sh=0}
  get(t){return this.B[t]||=(()=>{const T=Z.T[t],b=T.i>11&&!T.x,c=b?8:T.x?Math.min(40,this.cap):this.cap;return{hi:new Batch(this.sc,T.hi,T.mat,LAY,c),lo:new Batch(this.sc,T.lo,T.mat,LAY,c),sh:new Batch(this.sc,T.lo,M.zdepth,SHL,c),sc:T.sc,b}})()}
  // zapis widocznych do buforów; cień rzuca też ten, kto stoi tuż poza kadrem
  frame(L,cam){_m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_m);const c=cam.position,q=this.w.q,k=(this.r.lodK||1)*(q.shadow>1024?1:.6)*(this.w.zoom||1),L1=(15*k)**2,LB=(40*k)**2,SD=(q.shadow>1024?38:24)**2;let tr=0,sh=0;
    for(const z of L){if(z.hid)continue;const B=this.get(z.model),s=B.sc*z.size,dx=z.p.x-c.x,dy=z.p.y-c.y,dz=z.p.z-c.z,d=dx*dx+dy*dy+dz*dz;_b.center.set(z.p.x,z.p.y+z.up+.95*s,z.p.z);_b.radius=1.35*s;const v=_f.intersectsSphere(_b),o=d<SD;if(!v&&!o)continue;
      _e.set(z.rx||0,z.yaw,z.rz||0,'YXZ');_q.setFromEuler(_e);_s.setScalar(s);_m.compose(_b.center.set(z.p.x,z.p.y+z.up,z.p.z),_q,_s);if(v){const h=d<(B.b?LB:L1);(h?B.hi:B.lo).put(z,_m);tr+=h?Z.T[z.model].hi.t:Z.T[z.model].lo.t}if(o){B.sh.put(z,_m);sh++}}
    for(const t in this.B){const B=this.B[t];B.hi.end();B.lo.end();B.sh.end()}this.tr=tr;this.sh=sh}
  shadow(sun){if(!this.sh)return;const s=this.sc,o=s.overrideMaterial;s.overrideMaterial=M.zdepth;sun.layers.mask=1<<SHL;this.r.r.render(s,sun);s.overrideMaterial=o}
  // jedna sztuka każdego rodzaju głęboko pod mapą, żeby geometria i shadery trafiły do karty pod ekranem ładowania
  warm(ts=Z.types){for(const t of ts){const B=this.get(t);for(const b of[B.hi,B.lo,B.sh]){b.m.count=1;b.m.visible=true;b.m.instanceMatrix.array.set(_m.makeTranslation(0,-60,0).elements)}}}
  end(){for(const t in this.B)for(const k of['hi','lo','sh'])this.B[t][k].free();this.B={};this.r.zsh=null;this.sh=0}
}
