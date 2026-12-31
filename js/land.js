// Teren wielkiej mapy: siatka wysokości co 2 m, wspólna dla obrazu, fizyki i nawigacji. Drogi, pola i piasek są malowane na dwóch mapach wag.
import * as THREE from 'three';
import {GRP,L,LAYERS} from './config.js';
import {A} from './assets.js';
import {U,patch,COVER} from './render.js';
import {fillBox} from './gi.js';
import {clamp,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const h2=(a,b,s)=>{const q=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return q-Math.floor(q)};
export const NOI=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h2(i,j,s)*(1-a)+h2(i+1,j,s)*a)*(1-b)+(h2(i,j+1,s)*(1-a)+h2(i+1,j+1,s)*a)*b};
export const FBM=(x,y,s=0,o=4)=>{let a=.5,t=0,n=0;for(let i=0;i<o;i++){t+=a*NOI(x,y,s+i*7);n+=a;a*=.5;x*=2.03;y*=2.03}return t/n};
// odległość od łamanej
export const pathD=(P,x,z)=>{let b=1e9;for(let i=0;i<P.length-1;i++){const[a,c]=P[i],[d,e]=P[i+1],l=(d-a)**2+(e-c)**2,t=l?clamp(((x-a)*(d-a)+(z-c)*(e-c))/l):0,q=Math.hypot(a+(d-a)*t-x,c+(e-c)*t-z);if(q<b)b=q}return b};
// --- tekstury terenu dociągane tylko dla tej mapy ---
const TN=['trawa','ziemia','sciolka','pole'];let TX=null;
export const landLoad=(size=1024)=>TX||=(async()=>{const S=Math.min(1024,size),mk=async k=>{const d=new Uint8Array(S*S*4*TN.length),cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true});for(let i=0;i<TN.length;i++){const im=new Image();im.src=`assets/br/${TN[i]}_${k}.jpg`;await im.decode();x.setTransform(1,0,0,-1,0,S);x.drawImage(im,0,0,S,S);d.set(x.getImageData(0,0,S,S).data,i*S*S*4)}
  const t=new THREE.DataArrayTexture(d,S,S,TN.length);t.format=THREE.RGBAFormat;t.colorSpace=k==='c'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=S>512?8:4;t.needsUpdate=true;return t};
  return{c:await mk('c'),n:await mk('n')}})().catch(e=>{TX=null;throw e});
// światło wyspy policzone na etapie budowania gry: trzy obrazki z sondami co 2 m
export async function landLight(gi){const im=[];for(const k of[0,1,2]){const i=new Image();i.src=`assets/br/lightb${k}.png`;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;im.push(d)}gi.bake(im)}
// --- materiał: osiem podłoży mieszanych według map wag, nachylenia i wysokości ---
export const landMat=(tx,s1,s2,B,snow)=>patch(new THREE.MeshStandardMaterial({roughness:1,metalness:0}),{key:'land',
  uniforms:{uA:U.uA,uN:U.uN,uBc:{value:tx.c},uBn:{value:tx.n},uS1:{value:s1},uS2:{value:s2},uGb:{value:new THREE.Vector4(B.x0,B.z0,1/(B.x1-B.x0),1/(B.z1-B.z0))},uSnow:{value:snow}},
  fpars:`varying vec3 vNg_;uniform highp sampler2DArray uA,uN,uBc,uBn;uniform sampler2D uS1,uS2;uniform vec4 uGb;uniform float uSnow;
vec4 nr_;vec3 lc_;
void lay_(highp sampler2DArray C,highp sampler2DArray N,vec2 uv,vec2 dx,vec2 dy,float i,vec3 t,float w){if(w<.004)return;vec4 k_=textureGrad(C,vec3(uv,i),dx,dy);vec3 c=k_.rgb*t;vec4 n=textureGrad(N,vec3(uv,i),dx,dy);if(k_.a<.996)n.b=k_.a;lc_=mix(lc_,c,w);nr_=mix(nr_,n,w);}
float hb_(float w,float n){return smoothstep(.30,.70,w+(n-.5)*.5*(1.-abs(w*2.-1.)));}
`,
  map:`{vec2 p_=vWP.xz,su=(p_-uGb.xy)*uGb.zw;vec3 a_=texture(uS1,su).rgb,b_=texture(uS2,su).rgb,g_=normalize(cross(dFdx(vWP),dFdy(vWP)));if(g_.y<0.)g_=-g_;
float m0=texture(uA,vec3(p_*.0131,0.)).g,m1=texture(uA,vec3(p_*.071+.3,4.)).g,nz=clamp(m1*2.2,0.,1.),sl=1.-abs(vNg_.y);
vec2 u0=p_/3.1,dx=dFdx(u0),dy=dFdy(u0);float far=smoothstep(18.,90.,length(vViewPosition));
// trawa w dwóch skalach, żeby z daleka nie było widać powtórzeń; suchsze i soczystsze plamy
vec3 gt=mix(vec3(1.05,1.0,.72),vec3(.80,.96,.70),smoothstep(.16,.42,m0))*mix(.86,1.16,smoothstep(.1,.5,m1));lc_=textureGrad(uBc,vec3(u0,0.),dx,dy).rgb;nr_=textureGrad(uBn,vec3(u0,0.),dx,dy);{vec2 u1=p_/13.7+.37;lc_=mix(lc_,textureGrad(uBc,vec3(u1,0.),dFdx(u1),dFdy(u1)).rgb*1.05,.35+.4*far);}lc_*=gt;
lay_(uBc,uBn,u0,dx,dy,2.,vec3(1.),hb_(b_.r,nz));
lay_(uBc,uBn,p_.yx/5.2,dFdx(p_.yx)/5.2,dFdy(p_.yx)/5.2,3.,mix(vec3(1.),vec3(1.12,1.06,.86),m1),hb_(b_.g,nz));
lay_(uA,uN,p_/4.3,dFdx(p_)/4.3,dFdy(p_)/4.3,${L.sand}.,vec3(1.02,.98,.90)*mix(.9,1.12,m1),hb_(a_.r,nz));
lay_(uBc,uBn,u0,dx,dy,1.,mix(vec3(.94),vec3(1.16),m1),hb_(a_.g,nz));
{float rk=smoothstep(.20,.34,sl+(nz-.5)*.10);vec2 ru=abs(vNg_.x)>abs(vNg_.z)?vWP.zy:vWP.xy;ru=mix(p_,ru,step(.42,sl))/5.4;vec2 d1=dFdx(p_)/5.4+vec2(0.,dFdx(vWP.y)/5.4),d2=dFdy(p_)/5.4+vec2(0.,dFdy(vWP.y)/5.4);if(rk>.004){vec3 rc=textureGrad(uA,vec3(ru,${L.rock}.),d1,d2).rgb,r2=textureGrad(uA,vec3(ru.yx*.23+.4,${L.rock}.),d1.yx*.23,d2.yx*.23).rgb;rc=mix(rc,r2*1.05,.40+.25*far);float ll=dot(rc,vec3(.3,.55,.15)),st=sin(vWP.y*1.35+m0*9.+vWP.x*.05)*.5+.5;
rc=mix(vec3(ll),rc,.30)*vec3(1.02,1.03,1.06)*mix(.80,1.26,st*.6+m1*.8)*mix(vec3(1.),vec3(.80,.90,.70),smoothstep(.30,.10,sl+m0*.12-.06));lc_=mix(lc_,rc,rk);{vec4 n_=textureGrad(uN,vec3(ru,${L.rock}.),d1,d2);float k_=textureGrad(uA,vec3(ru,${L.rock}.),d1,d2).a;if(k_<.996)n_.b=k_;nr_=mix(nr_,n_,rk);}}}
lay_(uA,uN,p_/5.,dFdx(p_)/5.,dFdy(p_)/5.,${L.snow}.,vec3(1.),smoothstep(uSnow,uSnow+5.,vWP.y+(nz-.5)*7.)*(1.-smoothstep(.34,.52,sl)));
lay_(uA,uN,p_/4.,dFdx(p_)/4.,dFdy(p_)/4.,${L.asphalt}.,vec3(1.75,1.72,1.70)*mix(.85,1.15,m1),smoothstep(.42,.58,a_.b+(nz-.5)*.10)*(1.-smoothstep(6.6,7.6,vWP.y)));   // nad tunelem droga nie wychodzi na skałę
diffuseColor.rgb=lc_;}`,
  rough:'float roughnessFactor=clamp(nr_.b,.2,1.);float metalnessFactor=0.;',
  fn:'{vec2 q_=nr_.xy*2.-1.;vec3 w_=normalize(normalize(vNg_)+vec3(q_.x,0.,q_.y)*.9);normal=normalize((viewMatrix*vec4(w_,0.)).xyz);}'+COVER,
  vpars:'varying vec3 vNg_;\n',vmain:'vNg_=normal;'});
export class Land{
  // o = {B, step, h(x,z), water, holes:[{x0,z0,x1,z1,y}]}; holes = korytarze pod górą: ziemia na poziomie 0, a nad nimi osobny płat skały
  constructor(w,o){this.w=w;w.land=this;const B=this.B=o.B,s=this.s=o.step||2,nx=this.nx=Math.round((B.x1-B.x0)/s)+1,nz=this.nz=Math.round((B.z1-B.z0)/s)+1,H=this.H=new Float32Array(nx*nz);for(let k=0;k<nz;k++)for(let i=0;i<nx;i++)H[i+k*nx]=o.h(B.x0+i*s,B.z0+k*s);
    this.top=H.slice();this.holes=o.holes||[];for(const q of this.holes)for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const x=B.x0+i*s,z=B.z0+k*s;if(x>q.x0-.1&&x<q.x1+.1&&z>q.z0-.1&&z<q.z1+.1){H[i+k*nx]=q.y||0;if(!q.open)this.top[i+k*nx]=Math.max(this.top[i+k*nx],(q.ceil||6.2)+.9)}}}
  // ta sama zasada podziału kwadratu na trójkąty co w siatce i w fizyce
  at(x,z,H=this.H){const s=this.s,B=this.B,fx=clamp((x-B.x0)/s,0,this.nx-1.001),fz=clamp((z-B.z0)/s,0,this.nz-1.001),i=fx|0,k=fz|0,u=fx-i,v=fz-k,p=i+k*this.nx,a=H[p],b=H[p+1],c=H[p+this.nx],d=H[p+this.nx+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
  slope(x,z){const e=1;return Math.hypot(this.at(x+e,z)-this.at(x-e,z),this.at(x,z+e)-this.at(x,z-e))/(2*e)}
  build(nav,o){const w=this.w,B=this.B,s=this.s,nx=this.nx,nz=this.nz,H=this.H,C=o.chunk||64,q=Math.round(C/s);nav.land=(x,z)=>this.at(x,z);
    const mat=this.mat=landMat(o.tx,this.s1=this.splat(o.paint1),this.s2=this.splat(o.paint2),B,o.snow??1e3),N=(i,k,G)=>{const g=(a,b)=>G[clamp(a,0,nx-1)+clamp(b,0,nz-1)*nx];return V((g(i-1,k)-g(i+1,k))/(2*s),1,(g(i,k-1)-g(i,k+1))/(2*s)).normalize()};
    this.group=new THREE.Group();const R=w.R,col=(P,I,lay)=>{const k=w.rw.createCollider(R.ColliderDesc.trimesh(P,I).setCollisionGroups(GRP.world).setFriction(.9));w.cols.set(k.handle,{t:'s',lay,land:1});return k};
    const patch_=(i0,k0,i1,k1,G,skip)=>{const W=i1-i0+1,D=k1-k0+1,P=new Float32Array(W*D*3),NN=new Int8Array(W*D*4),I=[];let lo=1e9,hi=-1e9;for(let k=0;k<D;k++)for(let i=0;i<W;i++){const y=G[i0+i+(k0+k)*nx],p=i+k*W,v=i0+i+(k0+k)*nx,n=N(i0+i,k0+k,G===H&&H[v]===this.top[v]?this.top:G);P[p*3]=B.x0+(i0+i)*s;P[p*3+1]=y;P[p*3+2]=B.z0+(k0+k)*s;NN[p*4]=n.x*127;NN[p*4+1]=n.y*127;NN[p*4+2]=n.z*127;if(y<lo)lo=y;if(y>hi)hi=y}
      for(let k=0;k<D-1;k++)for(let i=0;i<W-1;i++){if(skip?.(i0+i,k0+k))continue;const p=i+k*W;I.push(p,p+W,p+1,p+1,p+W,p+W+1)}if(!I.length)return;const ix=new Uint32Array(I);col(P,ix,'ground');const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(NN,4),3,0,true));g.setIndex(new THREE.BufferAttribute(W*D>65535?ix:new Uint16Array(ix),1));g.computeBoundingBox();g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.layers.set(1);m.matrixAutoUpdate=false;this.group.add(m)};
    for(let k=0;k<nz-1;k+=q)for(let i=0;i<nx-1;i+=q)patch_(i,k,Math.min(nx-1,i+q),Math.min(nz-1,k+q),H);
    // płaty góry nad tunelami i bunkrami, o jedno oczko szersze niż wycięcie, żeby zszyły się z resztą zbocza
    for(const h of this.holes)if(!h.open){const i0=Math.round((h.x0-B.x0)/s)-1,i1=Math.round((h.x1-B.x0)/s)+1,k0=Math.round((h.z0-B.z0)/s)-1,k1=Math.round((h.z1-B.z0)/s)+1,e=h.ends||'';patch_(e.includes('w')?i0+1:i0,e.includes('n')?k0+1:k0,e.includes('e')?i1-1:i1,e.includes('s')?k1-1:k1,this.top)}
    w.scene.add(this.group);
    // woksele: zbocza powyżej ziemi zasłaniają światło i wzrok botów
    for(let z=B.z0;z<B.z1;z+=.5)for(let x=B.x0;x<B.x1;x+=.5){const y=this.at(x+.25,z+.25);if(y>.3)fillBox(x+.01,0,z+.01,x+.49,Math.min(7,y),z+.49,1,o.alb??10)}
    for(const h of this.holes)if(!h.open)fillBox(h.x0-1,h.ceil||6.2,h.z0-1,h.x1+1,7,h.z1+1,1,10)}
  splat(f){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),B=this.B;x.fillStyle='#000';x.fillRect(0,0,1024,1024);x.setTransform(1024/(B.x1-B.x0),0,0,1024/(B.z1-B.z0),-B.x0*1024/(B.x1-B.x0),-B.z0*1024/(B.z1-B.z0));x.globalCompositeOperation='lighter';f(x);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    // odczyt wag po stronie procesora: rodzaj podłoża pod stopami i gęstość trawy
    const d=x.getImageData(0,0,1024,1024).data;t.read=(X,Z)=>{const i=clamp((X-B.x0)/(B.x1-B.x0)*1024|0,0,1023),k=clamp((Z-B.z0)/(B.z1-B.z0)*1024|0,0,1023),q=(i+k*1024)*4;return[d[q]/255,d[q+1]/255,d[q+2]/255]};return t}
  kind(x,z){const[a,b,c]=this.s1.read(x,z);return c>.5?'asphalt':a>.5?'sand':b>.5?'ground':'grass'}
  dispose(){this.s1.dispose();this.s2.dispose();this.mat.dispose()}
}
// --- rekwizyty wielkiej mapy: listy w kwadratach, więc co klatkę sprawdzane są tylko pobliskie ---
const _m=new THREE.Matrix4(),_sp=new THREE.Sphere(),_v=V();
export class BigProps{
  constructor(w,S=32){this.w=w;this.S=S;const B=w.map.b;this.nx=Math.ceil((B.x1-B.x0)/S)+1;this.nz=Math.ceil((B.z1-B.z0)/S)+1;this.B=B;this.c=Array.from({length:this.nx*this.nz},()=>[]);this.d=new Map();for(const p of w.props)this.put(p)}
  cell(p){const i=clamp((p.x-this.B.x0)/this.S|0,0,this.nx-1),k=clamp((p.z-this.B.z0)/this.S|0,0,this.nz-1);return i+k*this.nx}
  put(p){p.bc=this.cell(p);this.c[p.bc].push(p);p.si=-1;p.far=(p.o.far??1)*clamp(Math.hypot(...p.d.h)*62,34,420)}
  drop(p){const l=this.c[p.bc],i=l.indexOf(p);if(i>=0)l.splice(i,1)}
  // siatka cieni zawiera tylko rekwizyty z okna wokół gracza; bez punktu: wszystko, co duże, do dalekiej mapy cieni
  window(c,R,fr){const im=this.w.im;for(const t in im)im[t].sn=0;const put=p=>{if(!p.alive||p.aw)return;const o=im[p.type];p.si=o.sn++;o.sh.setMatrixAt(p.si,p.mx)};for(const p of this.w.props)p.si=-1;
    if(!c){for(const p of this.w.props){const h=p.d.h,r=Math.hypot(h[0],h[1],h[2]);if(r>1.4){if(fr){_sp.center.copy(p.ctr);_sp.radius=r+.5;if(!fr.intersectsSphere(_sp))continue}put(p)}}}else{const r=R*1.45+30;for(let k=0;k<this.nz;k++)for(let i=0;i<this.nx;i++){const x=this.B.x0+(i+.5)*this.S,z=this.B.z0+(k+.5)*this.S;if(Math.hypot(x-c.x,z-c.z)<r+this.S*.7)for(const p of this.c[i+k*this.nx])if(p.ctr.distanceToSquared(c)<r*r)put(p)}}
    for(const t in im){const o=im[t];o.sh.count=o.sn;o.sh.visible=o.sn>0;o.sh.instanceMatrix.needsUpdate=true}}
  set(p,o){if(p.bc===undefined)return this.put(p);if(p.si>=0&&!p.aw){o.sh.setMatrixAt(p.si,p.mx);o.sh.instanceMatrix.needsUpdate=true}const n=this.cell(p);if(n!==p.bc){this.drop(p);p.bc=n;this.c[n].push(p)}}
  cull(fr,e,dt,lod,unseen,cf){const w=this.w,im=w.im;let vis=0;for(const t in im){im[t].h_=0;im[t].l_=0}const S=this.S,zoom=w.zoom||1;
    for(let k=0;k<this.nz;k++)for(let i=0;i<this.nx;i++){const l=this.c[i+k*this.nx];if(!l.length)continue;_v.set(this.B.x0+(i+.5)*S,e.y,this.B.z0+(k+.5)*S);const D=Math.hypot(_v.x-e.x,_v.z-e.z)-S*.72;if(D>420)continue;_v.y=Math.min(6,e.y);_sp.center.copy(_v);_sp.radius=S*.72+9;if(!fr.intersectsSphere(_sp))continue;
      for(const p of l){if(!p.alive)continue;const o=im[p.type],d=p.ctr.distanceTo(e);if(d>p.far*zoom)continue;_sp.center.copy(p.ctr);_sp.radius=o.r;if(!fr.intersectsSphere(_sp)){p.seen=Math.max(p.seen,.3);continue}
        if(d<70&&e.y<6&&(p.i+cf)%(p.seen<=0?3:6)===0){const B=o.r>1.05;p.seen=unseen(p.ctr,o.r)&&!(B&&(d<8+o.r*2||w.seeBox(e,p.d.h,p.d.c,p.mx,p.seen<=0?6:4)))?p.seen-dt*(B?3:6):B?1.6:.6}else if(d>=70||e.y>=6)p.seen=1;if(p.seen<=0)continue;vis++;
        d<lod*(.55+o.r*.5)?o.hi.setMatrixAt(o.h_++,p.mx):o.lo.setMatrixAt(o.l_++,p.mx)}}
    for(const t in im){const o=im[t],h=o.h_,l=o.l_;o.hi.count=h;o.lo.count=l;o.hi.visible=h>0;o.lo.visible=l>0;if(h){o.hi.instanceMatrix.clearUpdateRanges();o.hi.instanceMatrix.addUpdateRange(0,h*16);o.hi.instanceMatrix.needsUpdate=true}if(l){o.lo.instanceMatrix.clearUpdateRanges();o.lo.instanceMatrix.addUpdateRange(0,l*16);o.lo.instanceMatrix.needsUpdate=true}}return vis}
}
// --- kolizje wielkiej mapy: czynne tylko w pobliżu gracza. Dalej strzały i wzrok liczą się po wokselach, a wysokość podłogi z siatki nawigacji ---
export class ColCells{
  constructor(w,R=76,S=24){this.w=w;this.R=R;this.S=S;const B=this.B=w.map.b;this.nx=Math.ceil((B.x1-B.x0)/S);this.nz=Math.ceil((B.z1-B.z0)/S);this.c=Array.from({length:this.nx*this.nz},()=>new Set());this.on=new Uint8Array(this.nx*this.nz).fill(1);this.q=[];this.at=new Map();this.p=V(1e9,0,0);
    for(const[h,d]of w.cols){const k=w.rw.getCollider(h);if(!k||d.land||d.t==='player'||d.t==='enemy'||d.t==='veh')continue;const e=k.halfExtents?.();if(!e||Math.max(e.x,e.z)>17)continue;this.add(k)}}
  add(k){const p=k.translation(),i=clamp((p.x-this.B.x0)/this.S|0,0,this.nx-1)+clamp((p.z-this.B.z0)/this.S|0,0,this.nz-1)*this.nx;this.c[i].add(k);this.at.set(k.handle,i);if(!this.on[i])k.setEnabled(false)}
  del(k){const i=this.at.get(k.handle);if(i!==undefined){this.c[i].delete(k);this.at.delete(k.handle)}}
  live(x,z){const i=(x-this.B.x0)/this.S|0,k=(z-this.B.z0)/this.S|0;return i<0||k<0||i>=this.nx||k>=this.nz||this.on[i+k*this.nx]===1}
  // jak daleko promień leci w strefie czynnych kolizji
  edge(o,d){let t=0;for(;t<400;t+=6)if(!this.live(o.x+d.x*t,o.z+d.z*t))return Math.max(0,t-6);return 400}
  // now = od razu, bez budżetu (start meczu i lądowanie)
  update(p,now){if(p.distanceToSquared(this.p)>16||now){this.p.copy(p);this.q=[];for(let k=0;k<this.nz;k++)for(let i=0;i<this.nx;i++){const x=this.B.x0+(i+.5)*this.S,z=this.B.z0+(k+.5)*this.S,d=Math.max(Math.abs(x-p.x),Math.abs(z-p.z))-this.S/2,q=i+k*this.nx,want=d<this.R?1:d<this.R+10?this.on[q]:0;if(want!==this.on[q])this.q.push([want?d:900-d,q,want])}this.q.sort((a,b)=>b[0]-a[0])}
    let n=now?1e9:260;if(this.q.length)this.w.qd=1;while(this.q.length&&n>0){const[,q,want]=this.q.pop();this.on[q]=want;for(const k of this.c[q]){if(k.isValid()&&k.isEnabled()!==!!want)k.setEnabled(!!want);n--}}}
}
