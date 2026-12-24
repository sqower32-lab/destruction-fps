// Prąd na nocnej mapie: latarnie, okna, neony i świetlówki gasną razem. Światło pośrednie ma dwa gotowe stany (z prądem i bez),
// więc przełączenie jest natychmiastowe i może migotać. Do tego smugi światła pod latarniami i neony.
import * as THREE from 'three';
import {U,SKYU} from './render.js';
import {clamp,damp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_c=new THREE.Color();
// stożek o wysokości 1 skierowany w dół osi -y, promień 1 u podstawy
export const coneGeo=(top=.06)=>{const g=new THREE.CylinderGeometry(top,1,1,28,1,true);g.translate(0,-.5,0);return g};
export const coneMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uK:{value:1},uT:U.uTime},
  vertexShader:'varying vec3 vN,vP,vC;varying float vH;void main(){vH=-position.y;vC=instanceColor;vec4 p=instanceMatrix*vec4(position,1.);vP=(modelMatrix*p).xyz;mat3 m=mat3(instanceMatrix);vN=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
  fragmentShader:'uniform float uK,uT;varying vec3 vN,vP,vC;varying float vH;void main(){vec3 d=cameraPosition-vP;float l=length(d);float e=abs(dot(normalize(vN),d/l));float n=.8+.2*sin(vP.x*1.9+vP.y*2.3+uT*.35+sin(vP.z*1.7)*1.4);gl_FragColor=vec4(vC*uK*pow(e,2.2)*pow(1.-vH,1.5)*n*smoothstep(.3,2.2,l),1.);}'});
export class Power{
  constructor(g){this.g=g;const w=this.w=g.w;w.power=this;this.on=true;this.off=0;this.fl=[];this.S=null;this.near=[];this.hz=SKYU.kH.value.clone();
    const L=this.L=(w.street||[]).filter(l=>l.H);this.cones=new THREE.InstancedMesh(coneGeo(.05),coneMat(),Math.max(1,L.length));this.cones.count=L.length;this.cones.frustumCulled=false;this.cones.layers.set(0);this.cones.renderOrder=22;L.forEach((l,i)=>{l.ci=i;this.cones.setMatrixAt(i,_m.compose(V(l.x,l.y,l.z),_q.identity(),V(l.R,l.H,l.R)));this.cones.setColorAt(i,_c.setRGB(l.c[0]*.085,l.c[1]*.085,l.c[2]*.085))});w.scene.add(this.cones);
    for(const l of w.street||[])l.kill=()=>{if(l.ci!==undefined){this.cones.setMatrixAt(l.ci,_m.makeScale(0,0,0));this.cones.instanceMatrix.needsUpdate=true}if(l.g!==undefined){w.glows[l.g].off=1;w.glowSet(l.g,0)}};
    this.signs();w.gi.log=[];const T=w.trafo||[];for(const p of T)p.onBreak=()=>{if(this.gone)return;const q=V(p.x,2.2,p.z);w.fx?.sparks(q,UP,40,9);w.fx?.light(q,90,.4,18,0x9fd0ff);this.cut(38,"Transformer destroyed","The district has no power")};
    this.sub=T.length?V((T[0].x+T[T.length-1].x)/2,0,(T[0].z+T[T.length-1].z)/2):null}
  // neony: litery z poświatą na przezroczystej płaszczyźnie
  signs(){this.sg=[];for(const s of this.w.signs||[]){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*s.h/s.w);const x=c.getContext('2d'),h=c.height;x.textAlign='center';x.textBaseline='middle';let f=h*.74;x.font=`800 ${f}px "Big Shoulders","Arial Narrow",sans-serif`;f*=Math.min(1,480/x.measureText(s.t).width);x.font=`800 ${f}px "Big Shoulders","Arial Narrow",sans-serif`;x.lineJoin='round';x.shadowColor='#fff';x.shadowBlur=h*.13;x.fillStyle='rgba(255,255,255,.30)';x.fillText(s.t,256,h*.54);x.shadowBlur=0;x.fillStyle='rgba(255,255,255,.34)';x.fillText(s.t,256,h*.54);x.strokeStyle='#fff';x.lineWidth=h*.035;x.strokeText(s.t,256,h*.54);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(...s.c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.FrontSide}));m.position.set(s.x,s.y,s.z);m.rotation.y=s.ry;m.layers.set(0);m.renderOrder=21;this.w.scene.add(m);this.sg.push({s,m,fl:Math.random()<.4?rnd(9):-1})}}
  // drugi stan światła: ta sama mapa bez lamp, liczony raz przy budowie mapy
  *bake(){const G=this.w.gi;G.mute=1;for(const f of G.full(2))yield f*.5;const cp=()=>({E:G.E.slice(),a:G.a.slice(),b:G.b.slice()});this.S=[null,cp()];G.mute=0;for(const f of G.full(2))yield .5+f*.5;G.log=[]}
  // przełączenie: stan nieaktywny czeka w kopii, a miejsca zmienione w międzyczasie liczą się od nowa
  swap(on){if(on===this.lit||!this.S)return;const G=this.w.gi,a=on?1:0,b=on?0:1;this.S[a]={E:G.E.slice(),a:G.a.slice(),b:G.b.slice()};const s=this.S[b];if(!s)return;G.E.set(s.E);G.a.set(s.a);G.b.set(s.b);G.mute=on?0:1;const L=G.log;G.log=[];this.lit=on;for(const q of L)G.dirty(...q);if(!on)this.keep=L;else if(this.keep){for(const q of this.keep)G.dirty(...q);this.keep=null}G.log=L;G.t0.needsUpdate=G.t1.needsUpdate=true}
  show(on){if(this.vis===on)return;this.vis=on;const w=this.w;this.swap(on);this.cones.visible=on;if(w.dress)w.dress.tubes.visible=on;for(const s of this.sg)s.m.visible=on;if(w.gl){(w.glows||[]).forEach((g,i)=>{const k=g.off||!on?0:1;w.gl.setColorAt(i,_c.setRGB(g.c[0]*k,g.c[1]*k,g.c[2]*k))});w.gl.instanceColor.needsUpdate=true}SKYU.kH.value.copy(this.hz).multiplyScalar(on?1:.42)}
  start(){this.lit=true;this.vis=true}
  // wyłączenie na t sekund: krótkie migotanie, potem ciemność
  cut(t,a,b,quiet){this.off=Math.max(this.off,t);if(!this.on)return;this.on=false;this.fl=[[.0,0],[.07,1],[.16,0],[.22,1],[.42,0],[.46,1],[.60,0]];this.ft=0;const g=this.g;g.audio.power?.(0,g.pl.p);if(!quiet)g.ui.banner(a||"Power failure",b||(g.in.touch?"Turn on your flashlight":"L turns on the flashlight"));document.body.classList.add('nomap')}
  back(){if(this.on)return;this.on=true;this.off=0;this.fl=[[.0,1],[.06,0],[.30,1],[.36,0],[.55,1]];this.ft=0;this.g.audio.power?.(1,this.g.pl.p);this.g.ui.toast("The power is back");document.body.classList.remove('nomap')}
  end(){this.fl=[];this.on=true;this.off=0;this.show(true);document.body.classList.remove('nomap')}
  update(dt,play){if(this.fl.length){this.ft+=dt;while(this.fl.length&&this.ft>=this.fl[0][0])this.show(!!this.fl.shift()[1])}
    if(!this.on&&play&&(this.off-=dt)<=0)this.back();
    // jedna litera neonu czasem przygasa
    if(this.vis)for(const s of this.sg)if(s.fl>=0){s.fl-=dt;if(s.fl<.35)s.m.material.color.setRGB(...s.s.c).multiplyScalar(Math.random()<.5?.25:1);if(s.fl<=0){s.fl=rnd(4,11);s.m.material.color.setRGB(...s.s.c)}}
    // najbliższe latarnie odbijają się w mokrym asfalcie
    if((this.nt=(this.nt||0)-dt)<=0){this.nt=.25;const c=this.w.rend.cam.position;this.near=(this.w.street||[]).filter(l=>l.on).map(l=>[Math.hypot(l.x-c.x,l.z-c.z),l]).sort((a,b)=>a[0]-b[0]).slice(0,6)}
    const n=this.vis&&this.w.map.wet?this.near.length:0;U.uLN.value=n;for(let i=0;i<n;i++){const[d,l]=this.near[i],k=clamp((46-d)/14)*l.p*.55;U.uLP.value[i].set(l.x,l.y,l.z,1);U.uLC.value[i].set(l.c[0]*k,l.c[1]*k,l.c[2]*k,0)}}
}
