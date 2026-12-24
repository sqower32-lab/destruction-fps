// Strefa Battle Royale: burza elektromagnetyczna zamyka się etapami. Kręgi losowane są z góry z jednego ziarna, więc każdy gracz widzi te same.
import * as THREE from 'three';
import {SKYU,U} from './render.js';
import {rng,clamp,lerp,damp,smooth,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// [czekanie, zamykanie, promień po zamknięciu, obrażenia na sekundę]
export const STAGE=[[70,50,178,1],[55,42,112,2],[45,36,66,3.5],[35,32,34,6],[25,28,13,10],[15,26,0,16]];
export const LEN=STAGE.reduce((a,s)=>a+s[0]+s[1],0);
export class Zone{
  // ok(x,z) mówi, czy środek kręgu wypada na lądzie
  constructor(g,seed,ok){this.g=g;const R=rng(seed),B=g.w.map.b;this.c=[{x:(B.x0+B.x1)/2,z:(B.z0+B.z1)/2,r:372}];for(const s of STAGE){const p=this.c.at(-1);let b=null;for(let i=0;i<90;i++){const a=R()*6.283,d=Math.sqrt(R())*Math.max(0,p.r-s[2])*(p.r>300?.42:.92),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;if(!b)b={x,z,r:s[2]};if(ok(x,z)&&x>70&&z>70&&x<442&&z<442){b={x,z,r:s[2]};break}}this.c.push(b)}
    this.i=0;this.t=0;this.on=false;this.x=this.c[0].x;this.z=this.c[0].z;this.r=this.c[0].r;this.k=0;this.warn=0;this.hz=0;this.make()}
  get move(){return this.on&&this.i<STAGE.length&&this.t>STAGE[this.i][0]}
  get next(){return this.c[Math.min(this.i+1,this.c.length-1)]}
  get left(){if(!this.on||this.i>=STAGE.length)return 0;const s=STAGE[this.i];return this.move?s[0]+s[1]-this.t:s[0]-this.t}
  get dmg(){return STAGE[Math.min(this.i,STAGE.length-1)][3]}
  start(t=0){this.on=true;this.i=0;this.t=0;this.skip(t)}
  skip(t){while(this.i<STAGE.length&&t>0){const s=STAGE[this.i],l=s[0]+s[1]-this.t;if(t<l){this.t+=t;return}t-=l;this.i++;this.t=0}}
  out(p){return this.on&&Math.hypot(p.x-this.x,p.z-this.z)>this.r}
  // jak głęboko poza bezpiecznym polem
  depth(p){return this.on?Math.hypot(p.x-this.x,p.z-this.z)-this.r:-99}
  make(){const g=new THREE.CylinderGeometry(1,1,1,128,1,true).translate(0,.5,0),m=this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uTime,uR:{value:1},uK:{value:0}},
      vertexShader:'varying vec3 vP;varying vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;q=uv;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform float uT,uR,uK;varying vec3 vP;varying vec2 q;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){float a=q.x*6.2832*uR,y=vP.y,d=length(cameraPosition-vP);vec2 p=vec2(a*.11,y*.09);float w=vn(p+vec2(uT*.35,-uT*.22))*.6+vn(p*2.7-vec2(uT*.5,uT*.3))*.4,n=vn(vec2(a*.32,y*.16-uT*1.4)+w*2.2);float arc=pow(1.-abs(n*2.-1.),26.);float f2=vn(vec2(a*.06+uT*.8,uT*3.));arc*=smoothstep(.45,.8,f2);float up=1.-smoothstep(18.,96.,y),lo=smoothstep(14.,0.,y);
vec3 c=mix(vec3(.10,.045,.30),vec3(.30,.20,.85),w*w);float al=(.34+.42*w+.22*lo)*up;c+=vec3(2.6,2.4,5.6)*arc;al=max(al,arc*up);al*=mix(.35,1.,smoothstep(1.,14.,d))*uK;gl_FragColor=vec4(c*(.55+.5*lo),clamp(al,0.,.92));}`}));m.frustumCulled=false;m.renderOrder=24;m.layers.set(0);m.visible=false;this.g.w.scene.add(m);
    this.kF0=SKYU.kF.value.clone()}
  // zwraca zdarzenie: 'warn' zapowiedź, 'move' początek zamykania, 'stage' nowy krąg
  update(dt){let ev=null;if(this.on&&this.i<STAGE.length){const s=STAGE[this.i],was=this.move;this.t+=dt;if(!was&&!this.warn&&s[0]-this.t<15){this.warn=1;ev='warn'}if(!was&&this.move)ev='move';const a=this.c[this.i],b=this.c[this.i+1],k=clamp((this.t-s[0])/s[1]);this.x=lerp(a.x,b.x,k);this.z=lerp(a.z,b.z,k);this.r=lerp(a.r,b.r,k);if(this.t>=s[0]+s[1]){this.i++;this.t=0;this.warn=0;ev='stage'}}
    this.k=damp(this.k,this.on?1:0,1.2,dt);const m=this.m;m.visible=this.k>.01&&this.r>.05;m.position.set(this.x,-6,this.z);m.scale.set(Math.max(.1,this.r),130,Math.max(.1,this.r));m.material.uniforms.uR.value=this.r;m.material.uniforms.uK.value=this.k;return ev}
  // w burzy powietrze gęstnieje i fioletowieje; d = głębokość kamery za ścianą
  haze(dt,d,extra){const w=d>0?clamp(.35+d*.05):0;this.hz=damp(this.hz,w,3.2,dt);const f=SKYU.kF.value,a=this.kF0,e=extra||[0,0,0,0,0],k=this.hz;f.set(lerp(lerp(a.x,e[0],e[4]),.24,k),lerp(lerp(a.y,e[1],e[4]),.22,k),lerp(lerp(a.z,e[2],e[4]),.42,k),lerp(lerp(a.w,e[3],e[4]),9.5,k))}
  end(){SKYU.kF.value.copy(this.kF0);this.g.w.scene.remove(this.m);this.m.geometry.dispose();this.m.material.dispose()}
}
