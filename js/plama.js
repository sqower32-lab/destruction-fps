// Kałuże kwasu na podłodze: jedna siatka na wszystkie, kształt i bąble liczy karta graficzna.
import * as THREE from 'three';
import {U} from './render.js';
const N=12,_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),UP=new THREE.Vector3(0,1,0);
export class Plamy{
  constructor(scene){const g=new THREE.PlaneGeometry(2,2);this.a=new Float32Array(N*2);g.setAttribute('aD',this.at=new THREE.InstancedBufferAttribute(this.a,2).setUsage(THREE.DynamicDrawUsage));
    this.m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uT:U.uTime,uEx:U.uEx},
      vertexShader:'attribute vec2 aD;varying vec2 q,vD;void main(){q=position.xy;vD=aD;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float uT,uEx;varying vec2 q,vD;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        void main(){float s=vD.y,a=atan(q.y,q.x),r=length(q),e=.80+.09*sin(a*3.+s)+.06*sin(a*5.-s*2.3)+.04*sin(a*9.+s*4.),d=e-r;if(d<0.)discard;
          // bąble: siatka kółek, każde rośnie i pęka we własnym rytmie
          vec2 c=q*4.5+s,i=floor(c),f=fract(c)-.5;float n=h2(i),t=fract(uT*(.5+n*.6)+n*7.),b=length(f-(vec2(h2(i+3.),h2(i+9.))-.5)*.4),R=.30*t*step(.35,n),w=smoothstep(.07,.0,abs(b-R))*(1.-t)*step(.02,R);
          float rim=smoothstep(.13,.02,d),v=.5+.5*sin(q.x*7.+s+uT*.8+sin(q.y*6.-uT*.6)*1.6);vec3 col=mix(vec3(.10,.26,.02),vec3(.30,.62,.05),v*.7)+vec3(.45,.85,.12)*rim*.7+vec3(.75,1.,.35)*w;
          gl_FragColor=vec4(col*.85/uEx,smoothstep(0.,.05,d)*.88*vD.x);}`}),N);
    const m=this.m;m.count=0;m.frustumCulled=false;m.renderOrder=6;m.layers.set(0);scene.add(m)}
  // L: strefy {p, r, t, T, no}; plama rozlewa się w ćwierć sekundy i wsiąka w ostatniej
  draw(L){let n=0;for(const z of L){if(z.dry||n>=N)continue;const age=z.T-z.t,k=Math.min(1,age*4),g=.35+.65*(1-(1-k)**3);_q.setFromUnitVectors(Z,z.no||UP);_s.setScalar(z.r*1.2*g);this.m.setMatrixAt(n,_m.compose(z.p,_q,_s));this.a[n*2]=Math.min(1,z.t);this.a[n*2+1]=(z.p.x*3.7+z.p.z*5.3)%6.28;n++}
    /* przez pierwsze klatki pusta siatka jest widoczna, żeby shader zbudował się przed pierwszym pluciem */this.hot=(this.hot||0)+1;this.m.count=n;this.m.visible=n>0||this.hot<4;if(n)this.m.instanceMatrix.needsUpdate=this.at.needsUpdate=true}
  end(){this.m.removeFromParent();this.m.geometry.dispose();this.m.material.dispose()}
}
