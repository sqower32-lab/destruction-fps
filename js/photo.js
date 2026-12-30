// Portret zabójcy do karty po śmierci: ostra postać z bronią, ze skórkami, które naprawdę nosi, na przezroczystym tle.
import * as THREE from 'three';
import {A} from './assets.js';
import {M,U} from './render.js';
import {Soldier} from './soldier.js';
import {ID} from './skel.js';
import {FITS,fitOf,hatOf,hatRdy} from './career.js';
import {SKINS} from './skins.js';
import {CHARMS} from './charms.js';
const S=720,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);let c3=null,rt=null,o8=null,cam=null,sc2=null,c2=null,mt=null,no=0;
// boty też mają swoje skórki; wynikają z imienia, więc u wszystkich graczy są takie same
const FK=Object.keys(FITS).filter(k=>FITS[k].c),SK=Object.keys(SKINS).filter(k=>k!=='none'),CK=Object.keys(CHARMS);
export const botLook=n=>{let h=7;for(const c of String(n))h=(h*31+c.charCodeAt(0))>>>0;return{fit:h%100<45?FK[(h>>>7)%FK.length]:null,gun:(h>>>3)%100<60?SK[(h>>>11)%SK.length]:null,charm:(h>>>5)%100<55?CK[(h>>>13)%CK.length]:null,lv:1+Math.round(Math.pow((h>>>9)%1000/1000,1.7)*46)}};
// poziom konta na tablicy wyników: własny, kolegi z sieci albo wynikający z imienia bota
export const lvOf=(g,x)=>{if(x.me)return g.car?.at().n||1;if(x.hu){const N=g.net,d=N?.L.peers.get(N.cfg?.P[x.pid]?.[3])?.d;return d?.lv>0?Math.min(200,d.lv|0):'–'}return botLook(x.name).lv};
const post=()=>{mt=new THREE.ShaderMaterial({uniforms:{t:{value:rt.texture},rim:{value:new THREE.Vector3()},px:{value:1/S}},vertexShader:'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D t;uniform vec3 rim;uniform float px;varying vec2 v;float ex;
  vec3 tm(vec2 p){vec4 a=texture2D(t,p);vec3 c=a.rgb*ex;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
  void main(){vec4 m=textureLod(t,vec2(.5),12.);ex=.15*max(m.a,.02)/max(dot(m.rgb,vec3(.3,.55,.15)),1e-4);float a=texture2D(t,v).a;vec3 c=tm(v),b=(tm(v+vec2(px,0.))+tm(v-vec2(px,0.))+tm(v+vec2(0.,px))+tm(v-vec2(0.,px)))*.25;c+=(c-b)*.55;
  float l=dot(c,vec3(.33));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.35);
  float e1=clamp(a-textureLod(t,v+vec2(.020,-.016),3.4).a,0.,1.),e2=clamp(a-textureLod(t,v+vec2(-.024,-.010),3.6).a,0.,1.);c+=rim*e1*.85+vec3(.62,.78,.86)*e2*.42;gl_FragColor=vec4(clamp(c,0.,1.),a);}`,depthTest:false,depthWrite:false,toneMapped:false});sc2=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mt);q.frustumCulled=false;sc2.add(q);c2=new THREE.Camera()};
const RD=new Set();
export function photo(g,e,cv,lk={},fail,again){const o=e?.s,R=g.rend,r=R.r;if(!o?.hi||!o.root.parent)return false;
  if(!rt){rt=new THREE.WebGLRenderTarget(S,S,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});o8=new THREE.WebGLRenderTarget(S,S,{depthBuffer:false});cam=new THREE.PerspectiveCamera(18.8,1,.05,30);cam.layers.set(9);post()}
  // osobna postać do zdjęcia: ta sama broń i sylwetka co u zabójcy, ale w spokojnej pozie, z twarzą do obiektywu i ze słońcem z boku
  const tm=o.team>1?1:o.team|0,kd=o.kind,q=A.wpn[kd]?.geo,hm=o.hi.material,s=new Soldier(R.scene,kd,tm,o.sp?undefined:o.look),G=s.gun,mid=g.w.map.mid||[0,0,0],sd=U.uSun?.value,ya=sd?Math.atan2(sd.x,sd.z)-.75:0;s.root.position.set(mid[0],60,mid[2]);s.root.rotation.y=0;
  try{s.shape(lk.fit?FITS[lk.fit]?.post:o.shp);const F=lk.fit&&!s.sp?fitOf(lk.fit,tm):!s.sp&&o.hi.material;if(F)s.hi.material=F;const ht=lk.fit&&!s.sp?hatOf(lk.fit):null;if(ht)s.bones[ID.head].add(new THREE.Mesh(ht,M.world));
    if(q?.body){const mg=M.skinned(kd,lk.gun||'none');G.geometry=q.body;G.material=mg;for(const n of['mag','bolt','trig','sight'])if(q[n]&&!(n==='mag'&&['shotgun','db','revolver'].includes(kd)))G.add(new THREE.Mesh(q[n],mg))}
    for(let i=0;i<26;i++)s.update(1/30,{speed:0,aim:0,pitch:0});s.root.updateMatrixWorld(true);G.updateMatrixWorld(true);const P=n=>V().setFromMatrixPosition(s.bones[ID[n]].matrixWorld),h=_h.copy(P('head')),side=P('armR').sub(P('armL')).setY(0).normalize(),f=V(side.z,0,-side.x);
    // obrót całej postaci tak, żeby światło padało na nią z przodu i z boku
    const now=Math.atan2(f.x,f.z);s.root.rotation.y+=ya-now;s.update(1/60,{speed:0,aim:0,pitch:0});s.root.updateMatrixWorld(true);G.updateMatrixWorld(true);s.sk.tk=-1;h.copy(P('head'));side.copy(P('armR').sub(P('armL')).setY(0).normalize());f.set(side.z,0,-side.x);
    cam.position.copy(h).addScaledVector(f,2.10).addScaledVector(side,.52);cam.position.y-=.02;cam.lookAt(h.x+f.x*.12,h.y-.11,h.z+f.z*.12);cam.updateMatrixWorld();s.lo.visible=false;s.hi.visible=true;for(const m of[s.hi,s.su,G].filter(Boolean))m.traverse(x=>x.layers.set(9));s.bones[ID.head].traverse(x=>{if(x.isMesh)x.layers.set(9)});
    const a=r.getClearAlpha(),c=r.getClearColor(_c),ac=r.autoClear,cur=r.getRenderTarget();try{r.setClearColor(0,0);r.autoClear=true;r.setRenderTarget(rt);r.render(R.scene,cam);mt.uniforms.rim.value.set(...(tm?[1,.42,.30]:[.36,.66,1]));r.setRenderTarget(o8);r.render(sc2,c2)}finally{r.setClearColor(c,a);r.autoClear=ac;r.setRenderTarget(cur)}
  }finally{s.remove(g.w)}
  const n=++no,key=[kd,lk.gun,lk.fit].join(),D=new Uint8ClampedArray(S*S*4);const rd=r.readRenderTargetPixelsAsync(o8,0,0,S,S,new Uint8Array(D.buffer)),gl=r.getContext();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);rd.then(()=>{if(n!==no)return;let k=0;for(let i=3;i<D.length;i+=64)if(D[i]>40)k++;if(k<900){fail?.();return}const w=Math.min(S,Math.round((cv.clientWidth||S/2)*Math.max(1.5,devicePixelRatio||1)));c3||=document.createElement('canvas');c3.width=c3.height=S;c3.getContext('2d').putImageData(new ImageData(D,S,S),0,0);cv.width=cv.height=w;const x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c3,0,0,w,w);cv.classList.add('on');/* skórka albo model dociągnęły się po zdjęciu: drugie ujęcie */if(!again&&!RD.has(key)){RD.add(key);const k0={hi:{material:hm},look:o.look,shp:o.shp,sp:o.sp,team:o.team,kind:kd,root:{parent:1}};Promise.all([A.gun(kd),q?.body&&M.skinned(kd,lk.gun||'none').rdy,lk.fit&&hatRdy(lk.fit)]).then(()=>{if(n===no)photo(g,{s:k0},cv,lk,fail,1)})}}).catch(()=>fail?.());return true}
const _h=V(),_c=new THREE.Color();
