// Granat trzymany w ręce: tor lotu, odbicia i miejsce, w którym wybuchnie. Liczone tak samo jak prawdziwy rzut, więc znacznik nie kłamie.
import * as THREE from 'three';
import {U} from './render.js';
import {clamp} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),N=110,R=.045,GRPN=((2<<16)|(1|16|32))>>>0,Z=V(0,0,1),_d=V(),_o=V(),DN=V(0,-1,0);
const COL={frag:[1,.46,.10],flash:[.82,.94,1],smk:[.70,.78,.82],kan:[1,.36,.18]},RAD={frag:4.8,smk:3.7};
const BL={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,side:THREE.DoubleSide};
export class Arc{
  constructor(w,cam){this.w=w;this.pts=[];this.hit=0;this.end=V();this.nor=V(0,1,0);const g=this.g=new THREE.BufferGeometry(),n=N*2,S=new Float32Array(n*2),I=[];for(let i=0;i<N;i++){S.set([-1,i,1,i],i*4);if(i<N-1){const k=i*2;I.push(k,k+1,k+3,k,k+3,k+2)}}
    for(const k of['position','nx'])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('len',new THREE.BufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage));g.setAttribute('s',new THREE.BufferAttribute(S,2));g.setIndex(I);
    const u=this.u={uC:{value:V()},uT:U.uTime,uEx:U.uEx,uH:{value:0},uA:{value:0},uPx:{value:new THREE.Vector2()}};
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({...BL,uniforms:u,vertexShader:'attribute vec3 nx;attribute vec2 s;attribute float len;uniform vec2 uPx;varying float vL,vI,vS;void main(){mat4 m=projectionMatrix*viewMatrix;vec4 a=m*vec4(position,1.),b=m*vec4(nx,1.);vec2 d=b.xy/max(b.w,.01)-a.xy/max(a.w,.01);d.x*=uPx.y/uPx.x;d/=max(length(d),1e-5);a.xy+=vec2(-d.y*uPx.x/uPx.y,d.x)*s.x*4.2*uPx.y*max(a.w,.05)*(1.+1.2/max(a.w,.8));vL=len;vI=s.y;vS=s.x;gl_Position=a;}',
      fragmentShader:'uniform vec3 uC;uniform float uT,uEx,uH,uA;varying float vL,vI,vS;void main(){float d=fract(vL*1.6-uT*1.3),k=smoothstep(.0,.08,d)*smoothstep(.62,.54,d)*smoothstep(1.,.62,abs(vS))*smoothstep(.35,1.6,vL);k*=vI>uH?.50:1.;gl_FragColor=vec4(mix(uC*1.7,vec3(.012,.02,.026),smoothstep(.42,.62,abs(vS)))/uEx,k*uA);}'}));
    this.r=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({...BL,uniforms:{...u,uR:{value:1}},vertexShader:'varying vec2 q;uniform float uR;void main(){q=position.xy*uR;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 uC;uniform float uT,uEx,uA,uR;varying vec2 q;void main(){float r=length(q),w=fwidth(r)*1.4,p=.24+.03*sin(uT*6.);float k=smoothstep(w+.03,.02,abs(r-p))+smoothstep(.07+w,.05,r),e=smoothstep(w+.075,.05,abs(r-p))+smoothstep(.12+w,.09,r);if(uR>1.){float a=abs(r-uR+.09);k=max(k,smoothstep(w+.03,.012,a)*.8);e=max(e,smoothstep(w+.08,.045,a)*.6+.06*step(r,uR-.09));}k=min(k,1.);e=min(e,1.);gl_FragColor=vec4(mix(vec3(.012,.02,.026),uC*1.7,k)/uEx,max(k,e*.7)*uA);}'}));
    for(const o of[this.m,this.r]){o.frustumCulled=false;o.renderOrder=26;o.layers.set(0);o.visible=false}
    // linia wisi pod kamerą, ale shader i tak liczy ją w świecie; dzięki temu nie ma jej w odbiciach na Ultra
    cam.add(this.m);this.w.scene.add(this.r)}
  // lot, odbicie i toczenie aż do końca zapalnika
  sim(p0,v0,k,fuse){const w=this.w,G=w.rw.gravity.y,dt=1/36,p=p0.clone(),v=v0.clone(),P=this.pts;P.length=0;P.push(p.clone());let roll=null;this.hit=-1;this.nor.set(0,1,0);const n=Math.min(N-1,Math.ceil(fuse/dt));
    for(let i=0;i<n;i++){if(roll){v.addScaledVector(roll,-v.dot(roll));v.multiplyScalar(Math.exp(-.52*dt));if(v.lengthSq()<.02)break;const l=v.length()*dt,h=w.ray(p,_d.copy(v).normalize(),l+R,GRPN);if(h){const c=v.dot(h.normal);v.addScaledVector(h.normal,-c*1.19);v.multiplyScalar(.75)}else p.addScaledVector(v,dt);if(i%2===0){const f=w.ray(_o.copy(p).setY(p.y+.1),DN,.1+R+.09,GRPN);if(!f)roll=null;else{p.y=f.point.y+R;roll=f.normal.y>.5?f.normal:roll}}}
      else{v.y+=G*dt;v.multiplyScalar(1/(1+.12*dt));const l=v.length()*dt,h=w.ray(p,_d.copy(v).normalize(),l+R,GRPN);if(h){p.copy(h.point).addScaledVector(h.normal,R);if(this.hit<0){this.hit=P.length;this.nor.copy(h.normal)}if(k==='kan'){P.push(p.clone());break}const c=v.dot(h.normal);v.addScaledVector(h.normal,-c);/* tarcie zabiera tyle prędkości, ile wynika z siły uderzenia (zmierzone na prawdziwych rzutach) */v.multiplyScalar(clamp(.71-.125*Math.max(0,-c-5.8),.12,.71));if(h.normal.y>.55&&-c*.19<.75)roll=h.normal;else v.addScaledVector(h.normal,-c*.19)}else p.addScaledVector(v,dt)}
      P.push(p.clone())}
    if(this.hit<0)this.hit=P.length;this.end.copy(p);this.roll=roll;return P}
  show(p,v,k,fuse,a){const P=this.sim(p,v,k,fuse),g=this.g.attributes,n=P.length,r=this.w.rend;let l=0;for(let i=0;i<N;i++){const q=P[Math.min(i,n-1)],b=P[Math.min(i+1,n-1)],c=i&&i<n?l+=q.distanceTo(P[i-1]):l,e=b===q&&n>1?_o.copy(q).multiplyScalar(2).sub(P[n-2]):b;for(const j of[i*2,i*2+1]){g.position.setXYZ(j,q.x,q.y,q.z);g.nx.setXYZ(j,e.x,e.y,e.z);g.len.setX(j,c)}}
    g.position.needsUpdate=g.nx.needsUpdate=g.len.needsUpdate=true;this.g.setDrawRange(0,Math.max(0,n-1)*6);this.u.uC.value.set(...COL[k]||COL.frag);this.u.uH.value=this.hit;this.u.uA.value=clamp(a);this.u.uPx.value.set(1/r.W,1/r.H);
    // znacznik leży tam, gdzie granat skończy; na ścianie tylko wtedy, gdy kanister uderza prosto w nią
    const f=this.w.ray(_o.copy(this.end).setY(this.end.y+.15),DN,1.2,GRPN),wall=k==='kan'&&this.nor.y<.5,no=wall?this.nor:f?f.normal:_d.set(0,1,0),R_=wall||!f?0:RAD[k]||0,s=Math.max(.4,R_);this.r.material.uniforms.uR.value=s;this.r.scale.setScalar(s);this.r.position.copy(wall||!f?this.end:f.point).addScaledVector(no,.03);this.r.quaternion.setFromUnitVectors(Z,no);this.m.visible=this.r.visible=a>.01}
  hide(){this.m.visible=this.r.visible=false}
}
