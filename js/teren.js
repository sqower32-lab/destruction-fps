// Teren mapy Przypływ: gęsta siatka co pół metra z plażą, wydmami i okopami. Wybuchy wybijają w nim prawdziwe leje: zmienia się obraz, fizyka, siatka botów i światło.
import * as THREE from 'three';
import {GRP,L} from './config.js';
import {U,patch} from './render.js';
import {Land,NOI} from './land.js';
import {fillBox,vox,vIdx} from './gi.js';
import {clamp} from './util.js';
import {CI} from './cinesh.js';
import {SKYR,RFD,skyU} from './morze.js';
const TA=10;   // numer barwy wokseli należących do terenu, żeby lej nie kasował ścian
const mat=(tx,s1,B,o={})=>patch(new THREE.MeshStandardMaterial({roughness:1,metalness:0}),{key:'dunes',uniforms:{uA:U.uA,uN:U.uN,uBc:{value:tx.c},uBn:{value:tx.n},uS1:{value:s1},uGb:{value:new THREE.Vector4(B.x0,B.z0,1/(B.x1-B.x0),1/(B.z1-B.z0))},uTd:U.uTime,uSw:{value:o.snow||0},uGr:{value:new THREE.Vector3(...(o.grass||[1,1,1]))},uSa:{value:new THREE.Vector3(...(o.sand||[1,1,1]))},...skyU()},
  fpars:()=>SKYR+(CI.on?RFD:'')+`varying vec3 vNg_;varying float vB_;float wtS_=0.;vec3 wnS_=vec3(0.,1.,0.);uniform highp sampler2DArray uA,uN,uBc,uBn;uniform sampler2D uS1;uniform vec4 uGb;uniform float uTd,uSw;uniform vec3 uGr,uSa;
vec4 nr_;vec3 lc_;
void lay_(highp sampler2DArray C,highp sampler2DArray N,vec2 uv,vec2 dx,vec2 dy,float i,vec3 t,float w){if(w<.004)return;vec4 k_=textureGrad(C,vec3(uv,i),dx,dy);vec3 c=k_.rgb*t;vec4 n=textureGrad(N,vec3(uv,i),dx,dy);if(k_.a<.996)n.b=k_.a;lc_=mix(lc_,c,w);nr_=mix(nr_,n,w);}
float hb_(float w,float n){return smoothstep(.30,.70,w+(n-.5)*.6*(1.-abs(w*2.-1.)));}
`,
  map:`{vec2 p_=vWP.xz,su=clamp((p_-uGb.xy)*uGb.zw,.002,.998);vec3 a_=texture(uS1,su).rgb;
float m0=texture(uA,vec3(p_*.0131,0.)).g,m1=texture(uA,vec3(p_*.071+.3,4.)).g,nz=clamp(m1*2.2,0.,1.),sl=1.-abs(vNg_.y),far=smoothstep(18.,90.,length(vViewPosition));
vec2 u0=p_/3.1,dx=dFdx(u0),dy=dFdy(u0);
vec3 gt=mix(vec3(1.18,1.06,.70),vec3(.86,.94,.62),smoothstep(.16,.42,m0))*mix(.80,1.16,smoothstep(.1,.5,m1));lc_=textureGrad(uBc,vec3(u0,0.),dx,dy).rgb;nr_=textureGrad(uBn,vec3(u0,0.),dx,dy);{vec2 u1=p_/13.7+.37;lc_=mix(lc_,textureGrad(uBc,vec3(u1,0.),dFdx(u1),dFdy(u1)).rgb*1.05,.35+.4*far);}lc_*=gt*uGr;
lay_(uBc,uBn,u0,dx,dy,1.,mix(vec3(.92,.86,.76),vec3(1.22,1.10,.92),m1),hb_(a_.g,nz));
{float s_=hb_(a_.r,nz);if(s_>.004){vec2 q=p_/4.3,q2=p_.yx/11.7+.21;vec3 c=mix(textureGrad(uA,vec3(q,${L.sand}.),dFdx(q),dFdy(q)).rgb,textureGrad(uA,vec3(q2,${L.sand}.),dFdx(q2),dFdy(q2)).rgb,.34+.36*far)*vec3(1.03,1.05,1.07)*mix(.88,1.16,m1)*mix(.90,1.08,smoothstep(.15,.45,m0))*uSa;lc_=mix(lc_,c,s_);{vec4 n_=textureGrad(uN,vec3(q,${L.sand}.),dFdx(q),dFdy(q));float k_=textureGrad(uA,vec3(q,${L.sand}.),dFdx(q),dFdy(q)).a;if(k_<.996)n_.b=k_;nr_=mix(nr_,n_,s_);}
nr_.y+=s_*(1.-far)*.075*sin(p_.x*8.5+sin(p_.y*.9+m0*9.)*1.6+m1*5.);}}
lay_(uA,uN,p_/4.,dFdx(p_)/4.,dFdy(p_)/4.,${L.asphalt}.,vec3(1.72,1.56,1.30)*mix(.85,1.15,m1),smoothstep(.38,.60,a_.b+(nz-.5)*.22));
{float rk=smoothstep(.15,.33,sl+(nz-.5)*.10)*(1.-.75*a_.r*(1.-smoothstep(.25,.45,sl)));if(rk>.004){vec2 ru=(abs(vNg_.x)>abs(vNg_.z)?vWP.zy:vWP.xy)/3.4;vec2 d1=dFdx(p_)/3.4+vec2(0.,dFdx(vWP.y)/3.4),d2=dFdy(p_)/3.4+vec2(0.,dFdy(vWP.y)/3.4);float st=sin(vWP.y*5.2+m0*9.+vWP.x*.2)*.5+.5;lay_(uBc,uBn,ru,d1,d2,1.,mix(vec3(.96,.84,.66),vec3(1.34,1.18,.92),st*.5+m1*.7),rk);}}
if(uSw>0.){float sn=uSw*smoothstep(-.42,.10,vWP.y+(nz-.5)*.5)*(1.-smoothstep(.20,.42,sl))*(1.-.62*smoothstep(.30,.75,a_.g+(nz-.5)*.5))*(1.-.82*smoothstep(.4,.7,a_.b));lay_(uA,uN,p_/5.,dFdx(p_)/5.,dFdy(p_)/5.,${L.snow}.,vec3(.72,.77,.86)*mix(.84,1.10,m1),sn);}
float bn=smoothstep(.12,.80,vB_+(nz-.5)*.45*step(.02,vB_));lc_*=mix(vec3(1.),vec3(.36,.31,.27)*mix(.8,1.3,m1),bn);nr_.b=mix(nr_.b,.97,bn);
float wt=smoothstep(.10,-.50,vWP.y+(m0-.3)*.6+(m1-.25)*.18)*a_.r;lc_*=mix(vec3(1.),vec3(.50,.50,.52),wt);nr_.b=mix(nr_.b,.24,wt*.85);nr_.xy=mix(nr_.xy,vec2(.5),wt*.45);
wtS_=wt*mix(.45,1.,smoothstep(.10,.34,texture(uA,vec3(p_.yx*.021+.4,4.)).g+m1*.35))*(1.-.6*bn);
diffuseColor.rgb=lc_;}`,
  rough:'float roughnessFactor=clamp(nr_.b,.16,1.);float metalnessFactor=0.;',
  fn:'{vec2 q_=nr_.xy*2.-1.;vec3 w_=normalize(normalize(vNg_)+vec3(q_.x,0.,q_.y)*.9);normal=normalize((viewMatrix*vec4(w_,0.)).xyz);wnS_=w_;}',
  // mokry piasek jak lustro: niebo, a na Ultra także barki i ludzie
  end:()=>`if(wtS_>.02){vec3 v_=normalize(cameraPosition-vWP),n_=normalize(mix(vec3(0.,1.,0.),wnS_,.16));float f_=(.035+.965*pow(1.-max(dot(n_,v_),0.),4.2))*wtS_*.95;vec3 r_=reflect(-v_,n_);r_.y=abs(r_.y);vec3 s_=skyR(r_,uSun);${CI.on?'if(uRfK>0.){vec4 p_=uRfM*vec4(vWP,1.);vec2 u_=p_.xy/p_.w*.5+.5+(n_.xz*vec2(.10,.0)).xy;s_=mix(s_,textureLod(uRf,clamp(u_,.002,.998),1.8).rgb,uRfK*.9*step(0.,u_.x)*step(u_.x,1.)*step(0.,u_.y)*step(u_.y,1.));}':''}outgoingLight=mix(outgoingLight,s_,f_);}`,
  vpars:'attribute float aB;varying vec3 vNg_;varying float vB_;\n',vmain:'vNg_=normal;vB_=aB;'});
export class Dunes extends Land{
  // o = {B, h(x,z), holes, hard:[prostokąty bez lejów], pre:[[x,z,r]…] leje sprzed bitwy, far}
  constructor(w,o){super(w,{B:o.B,step:.5,h:o.h,holes:(o.holes||[]).map(q=>({...q,open:1}))});this.o=o;this.top=this.H;this.H0=this.H.slice();this.burn=new Uint8Array(this.H.length);this.hard=o.hard||[];this.dT=new Set();for(const[x,z,r]of o.pre||[])this.bowl(x,z,r,r*.27,.5,1)}
  // samo wgłębienie w tablicy wysokości; zwraca zmieniony prostokąt
  bowl(x,z,R,D,b=1,pre=0){const s=this.s,B=this.B,nx=this.nx,H=this.H,H0=this.H0,q=R*1.45,i0=Math.max(1,Math.ceil((x-q-B.x0)/s)),i1=Math.min(nx-2,Math.floor((x+q-B.x0)/s)),k0=Math.max(1,Math.ceil((z-q-B.z0)/s)),k1=Math.min(this.nz-2,Math.floor((z+q-B.z0)/s));let ch=0;
    for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const X=B.x0+i*s,Z=B.z0+k*s,p=i+k*nx,a=Math.atan2(Z-z,X-x),u=Math.hypot(X-x,Z-z)/(R*(1+.16*(NOI(Math.cos(a)*1.7+x*3,Math.sin(a)*1.7+z*3)-.5)));if(u>1.4||this.hard.some(r=>X>r[0]&&X<r[2]&&Z>r[1]&&Z<r[3]))continue;
      const d=u<1?-D*Math.pow(1-u*u,1.25):D*.24*(1-((u-1.2)/.2)**2),y=Math.max(-1.62,clamp(H[p]+d,H0[p]-1.5,H0[p]+.34));if(Math.abs(y-H[p])>.004){H[p]=y;ch=1}this.burn[p]=Math.max(this.burn[p],b*235*clamp(1.35-u))}
    return ch?[i0,k0,i1,k1]:null}
  nrm(i,k,o,p){const H=this.H,nx=this.nx,nz=this.nz,s=this.s,g=(a,b)=>H[clamp(a,0,nx-1)+clamp(b,0,nz-1)*nx],x=(g(i-1,k)-g(i+1,k))/(2*s),z=(g(i,k-1)-g(i,k+1))/(2*s),l=127/Math.hypot(x,1,z);o[p]=x*l;o[p+1]=l;o[p+2]=z*l}
  build(nav,o){const w=this.w,B=this.B,s=this.s,nx=this.nx,nz=this.nz;this.nav=nav;nav.land=(x,z)=>this.at(x,z);const m=this.mat=mat(o.tx,this.s1=this.paint(o.paint),B,o);this.group=new THREE.Group();this.CH=[];
    const geo=(P,N,A,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N,4),3,0,true));g.setAttribute('aB',new THREE.BufferAttribute(A,1,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));g.computeBoundingBox();g.computeBoundingSphere();const q=new THREE.Mesh(g,m);q.layers.set(1);q.matrixAutoUpdate=false;this.group.add(q);return q};
    const C=48;for(let k0=0;k0<nz-1;k0+=C)for(let i0=0;i0<nx-1;i0+=C){const W=Math.min(nx-1,i0+C)-i0+1,D=Math.min(nz-1,k0+C)-k0+1,c={i0,k0,W,D,P:new Float32Array(W*D*3),N:new Int8Array(W*D*4),A:new Uint8Array(W*D)},I=[];this.put(c,0,0,W-1,D-1);for(let k=0;k<D-1;k++)for(let i=0;i<W-1;i++){const p=i+k*W;I.push(p,p+W,p+1,p+1,p+W,p+W+1)}c.m=geo(c.P,c.N,c.A,I);c.m.geometry.boundingSphere.radius+=1.5;this.CH.push(c)}
    // otoczenie poza mapą: rzadka siatka co 4 m, wsunięta pod krawędź gęstej
    {const F=o.far||{x0:-60,x1:B.x1+120,z0:-120,z1:B.z1+120},S=4,W=Math.round((F.x1-F.x0)/S)+1,D=Math.round((F.z1-F.z0)/S)+1,P=new Float32Array(W*D*3),N=new Int8Array(W*D*4),I=[],h=this.o.h,inn=(x,z,e)=>x>B.x0+e&&x<B.x1-e&&z>B.z0+e&&z<B.z1-e;for(let k=0;k<D;k++)for(let i=0;i<W;i++){const x=F.x0+i*S,z=F.z0+k*S,p=i+k*W,a=(h(x-2,z)-h(x+2,z))/4,b=(h(x,z-2)-h(x,z+2))/4,l=127/Math.hypot(a,1,b);P[p*3]=x;P[p*3+1]=h(x,z)-(inn(x,z,.1)?.9:0);P[p*3+2]=z;N[p*4]=a*l;N[p*4+1]=l;N[p*4+2]=b*l}
      for(let k=0;k<D-1;k++)for(let i=0;i<W-1;i++){const x=F.x0+i*S,z=F.z0+k*S;if(inn(x,z,3.9)&&inn(x+S,z+S,3.9))continue;const p=i+k*W;I.push(p,p+W,p+1,p+1,p+W,p+W+1)}geo(P,N,new Uint8Array(W*D),I)}
    w.scene.add(this.group);
    // kolizja w kwadratach po 16 m: po wybuchu odbudowuje się tylko jeden albo dwa
    this.TS=32;this.TX=Math.ceil((nx-1)/this.TS);this.TZ=Math.ceil((nz-1)/this.TS);this.tl=[];for(let k=0;k<this.TZ;k++)for(let i=0;i<this.TX;i++)this.tile(i+k*this.TX);
    // zbocza powyżej zera zasłaniają światło i wzrok botów
    for(let z=B.z0;z<B.z1;z+=.5)for(let x=B.x0;x<B.x1;x+=.5){const y=this.at(x+.25,z+.25);if(y>.3)fillBox(x+.01,0,z+.01,x+.49,Math.min(7,y),z+.49,1,TA)}}
  put(c,a0,b0,a1,b1){const nx=this.nx,s=this.s,B=this.B;for(let k=b0;k<=b1;k++)for(let i=a0;i<=a1;i++){const p=i+k*c.W,I=c.i0+i,K=c.k0+k,q=I+K*nx;c.P[p*3]=B.x0+I*s;c.P[p*3+1]=this.H[q];c.P[p*3+2]=B.z0+K*s;this.nrm(I,K,c.N,p*4);c.A[p]=this.burn[q]}}
  tile(t){const w=this.w,S=this.TS,s=this.s,B=this.B,nx=this.nx,i0=t%this.TX*S,k0=(t/this.TX|0)*S,W=Math.min(nx-1,i0+S)-i0+1,D=Math.min(this.nz-1,k0+S)-k0+1,P=new Float32Array(W*D*3),I=new Uint32Array((W-1)*(D-1)*6);let n=0;for(let k=0;k<D;k++)for(let i=0;i<W;i++){const p=(i+k*W)*3;P[p]=B.x0+(i0+i)*s;P[p+1]=this.H[i0+i+(k0+k)*nx];P[p+2]=B.z0+(k0+k)*s}
    for(let k=0;k<D-1;k++)for(let i=0;i<W-1;i++){const p=i+k*W;I.set([p,p+W,p+1,p+1,p+W,p+W+1],n);n+=6}const k=w.rw.createCollider(w.R.ColliderDesc.trimesh(P,I).setCollisionGroups(GRP.world).setFriction(.9));w.cols.set(k.handle,{t:'s',lay:'ground',land:1});if(this.tl[t])w.rmCol(this.tl[t]);this.tl[t]=k}
  paint(f){const B=this.B,k=1024/(B.x1-B.x0),W=1024,D=Math.round((B.z1-B.z0)*k),c=document.createElement('canvas');c.width=W;c.height=D;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,W,D);x.setTransform(k,0,0,k,-B.x0*k,-B.z0*k);f(x);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;const d=x.getImageData(0,0,W,D).data;t.read=(X,Z)=>{const q=(clamp((X-B.x0)*k|0,0,W-1)+clamp((Z-B.z0)*k|0,0,D-1)*W)*4;return[d[q]/255,d[q+1]/255,d[q+2]/255]};return t}
  kind(x,z){const[a,b,c]=this.s1.read(x,z);return c>.5?'asphalt':a>.45?'sand':b>.45?'ground':'grass'}
  // --- wybuch ---
  dig(p,e){const B=this.B;if(p.x<B.x0+1.5||p.x>B.x1-1.5||p.z<B.z0+1.5||p.z>B.z1-1.5)return;const R=Math.min(4.6,e.sr*1.62),y0=this.at(p.x,p.z);if(R<1.2||p.y-y0>.35+R*.42||p.y<y0-1.6)return;const wet=y0<-.62;this.crater(p.x,p.z,R*(wet?.8:1),R*(wet?.16:.29));return y0}
  crater(x,z,R,D){const old=this.H.slice(),r=this.bowl(x,z,R,D);(this.log||=[]).push([+x.toFixed(1),+z.toFixed(1),+R.toFixed(2),+D.toFixed(2)]);if(!r)return;const[i0,k0,i1,k1]=r,nx=this.nx,n=this.nav,w=this.w,H=this.H,N=n.N,s=this.s,B=this.B;
    for(const c of this.CH){const a0=Math.max(0,i0-1-c.i0),b0=Math.max(0,k0-1-c.k0),a1=Math.min(c.W-1,i1+1-c.i0),b1=Math.min(c.D-1,k1+1-c.k0);if(a0>a1||b0>b1)continue;this.put(c,a0,b0,a1,b1);const g=c.m.geometry;g.attributes.position.needsUpdate=true;g.attributes.normal.data.needsUpdate=true;g.attributes.aB.needsUpdate=true}
    const S=this.TS;for(let k=Math.floor((k0-1)/S);k<=Math.floor((k1+1)/S);k++)for(let i=Math.floor((i0-1)/S);i<=Math.floor((i1+1)/S);i++)if(i>=0&&k>=0&&i<this.TX&&k<this.TZ)this.dT.add(i+k*this.TX);
    // siatka botów ma te same oczka co teren
    let hi=0;for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const q=i+k*nx,a=old[q],b=H[q];if(a===b)continue;if(Math.abs(n.h[q]-a)<.07)n.h[q]=b;const j0=Math.max(0,Math.round(Math.min(a,b)/.35)),j1=Math.round(Math.max(a,b)/.35);if(a>.3||b>.3)for(let j=j0;j<j1;j++){const v=vIdx(B.x0+i*s,j*.35+.1,B.z0+k*s);if(v<0)continue;if(b<a&&vox.data[v]&&vox.alb[v]===TA){vox.data[v]=0;hi=1}else if(b>a&&!vox.data[v]){vox.data[v]=1;vox.alb[v]=TA;hi=1}}}n.ver++;
    if(hi)w.gi?.dirty(x,Math.max(.6,this.at(x,z)),z,5);w.dress?.mow?.(x,z,R*1.15);
    // rzeczy ustawione na stałe osiadają razem z gruntem
    for(const q of w.props)if(q.alive&&!q.dyn&&!q.o.lamp&&!q.o.lift&&Math.hypot(q.x-x,q.z-z)<R*1.3){const y1=this.at(q.x,q.z),was=this.at(q.x,q.z,old);if(y1<was-.05&&Math.abs(q.y-was)<.35){const t=q.body.translation();q.y+=y1-was;q.body.setTranslation({x:t.x,y:t.y+y1-was,z:t.z},false);w.setProp(q)}}
    w.wakeNear(x,this.at(x,z)-1,z,R+1.5);w.rend.shDirty=true;this.onDig?.(x,z,R)}
  // przebudowa kolizji z budżetem: najbliższe gracza najpierw
  update(){if(!this.dT.size)return;const p=this.w.warm,c=t=>{const S=this.TS*this.s,x=this.B.x0+(t%this.TX+.5)*S,z=this.B.z0+((t/this.TX|0)+.5)*S;return p?(x-p.x)**2+(z-p.z)**2:0},l=[...this.dT].sort((a,b)=>c(a)-c(b)).slice(0,2);for(const t of l){this.tile(t);this.dT.delete(t)}}
  dispose(){this.s1.dispose();this.mat.dispose()}
}
