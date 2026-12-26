// Zdjęcie przeciwnika do karty po śmierci: sama postać, z twarzą do obiektywu, na przezroczystym tle.
import * as THREE from 'three';
import {ID} from './skel.js';
const S=176,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);let rt=null,cam=null,px=null;
export function photo(g,e,cv){const s=e?.s,R=g.rend,r=R.r;if(!s?.hi||!s.root.parent)return false;
  rt??=new THREE.WebGLRenderTarget(S,S,{type:THREE.HalfFloatType,samples:4});cam??=new THREE.PerspectiveCamera(25,1,.05,30);px??=new Uint16Array(S*S*4);
  const L=[s.hi,s.su].filter(Boolean),old=[...L,s.lo,s.gun].map(m=>[m,m.layers.mask,m.visible]),h=_h;s.root.updateMatrixWorld(true);s.sk.tk=-1;const P=n=>V().setFromMatrixPosition(s.bones[ID[n]].matrixWorld);h.copy(P('head'));
  // przód postaci z linii barków, bo tułów bywa skręcony względem nóg
  const side=P('armR').sub(P('armL')).setY(0).normalize(),f=V(side.z,0,-side.x);cam.position.copy(h).addScaledVector(f,1.55).addScaledVector(side,.62);cam.position.y+=.05;cam.lookAt(h.x,h.y-.10,h.z);cam.updateMatrixWorld();cam.layers.set(9);
  const a=r.getClearAlpha(),c=r.getClearColor(_c),ac=r.autoClear,cur=r.getRenderTarget();try{for(const[m]of old){m.visible=L.includes(m);m.layers.set(L.includes(m)?9:8)}r.setClearColor(0,0);r.autoClear=true;r.setRenderTarget(rt);r.render(R.scene,cam);r.readRenderTargetPixels(rt,0,0,S,S,px)}finally{for(const[m,k,v]of old){m.layers.mask=k;m.visible=v}r.setClearColor(c,a);r.autoClear=ac;r.setRenderTarget(cur)}
  let mx=0,am=0;const F=THREE.DataUtils.fromHalfFloat,n=S*S,x=cv.getContext('2d');cv.width=cv.height=S;const im=x.createImageData(S,S),D=im.data,buf=new Float32Array(n*4);let sum=0,k=0;for(let i=0;i<n*4;i++)buf[i]=F(px[i]);for(let i=0;i<n;i++)am=Math.max(am,Math.min(1,buf[i*4+3]));if(am<.02)return false;for(let i=0;i<n;i++)if(buf[i*4+3]>.15*am){sum+=buf[i*4]*.3+buf[i*4+1]*.55+buf[i*4+2]*.15;k++}if(k<200)return false;mx=.11/Math.max(.01,sum/k);
  for(let y=0;y<S;y++)for(let i=0;i<S;i++){const p=((S-1-y)*S+i)*4,q=(y*S+i)*4,al=Math.min(1,Math.max(0,buf[p+3]/am*5));for(let j=0;j<3;j++){const v=buf[p+j]*mx*1.25;D[q+j]=255*Math.pow(Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)),1/2.2)}D[q+3]=255*al}
  x.putImageData(im,0,0);return true}
const _h=V(),_c=new THREE.Color();
