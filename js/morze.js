// Morze przy plaży: barwa zależy od głębokości, a przy brzegu fale łamią się i zostawiają pianę. Głębokość czyta z terenu, więc leje też napełniają się wodą.
import * as THREE from 'three';
import {U,SKYU} from './render.js';
import {CI} from './cinesh.js';
import {clamp} from './util.js';
const N='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
// barwa nieba w danym kierunku, do odbić w wodzie i w mokrym piasku; na Ultra dochodzi prawdziwe odbicie sceny
export const SKYR='uniform vec3 kH,kZ,kG;vec3 skyR(vec3 v,vec3 s){float y=max(v.y,0.),g=max(dot(v,s),0.);return mix(kH,kZ,pow(y,.45))*.92+kG*(pow(g,6.)*.55+pow(g,60.)*1.1);}',skyU=()=>({kH:SKYU.kH,kZ:SKYU.kZ,kG:SKYU.kG}),RFD='uniform sampler2D uRf;uniform mat4 uRfM;uniform float uRfK;';
// ta sama fala dla obrazu i dla barek
export const swell=(x,z,t)=>{const k=clamp((-x-14)/70);return k*k*(Math.sin(x*.16+t*1.05)*.13+Math.sin(z*.13-t*.8+x*.05)*.10)};
export class Sea{
  constructor(w,o){this.w=w;this.o=o;const L=w.land,B=L.B;this.W=2*Math.min(60,B.x1-B.x0);this.D=2*(B.z1-B.z0);this.d=new Uint16Array(this.W*this.D);this.t=new THREE.DataTexture(this.d,this.W,this.D,THREE.RedFormat,THREE.HalfFloatType);this.t.minFilter=this.t.magFilter=THREE.LinearFilter;this.t.wrapS=this.t.wrapT=THREE.ClampToEdgeWrapping;this.t.unpackAlignment=2;this.fill(0,0,this.W-1,this.D-1);
    const X0=-1000,X1=B.x0+60,Z=1100,g=new THREE.PlaneGeometry(1,1,110,70).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getZ(i)*2;p.setXYZ(i,X1+(X0-X1)*Math.pow(1-u,2.6),0,(B.z0+B.z1)/2+Math.sign(v)*Math.pow(Math.abs(v),2.0)*Z)}g.computeBoundingSphere();
    this.m=new THREE.Mesh(g,this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uDy:U.uDayC,uHt:{value:this.t},uB:{value:new THREE.Vector4(B.x0,B.z0,2/this.W,2/this.D)},uSn:U.uSunC,uC:{value:new THREE.Vector3(...o.c)},uSd:U.uSun,uRf:U.uRf,uRfM:U.uRfM,uRfK:U.uRfK,...skyU()},
      vertexShader:N+'uniform float uT;varying vec3 vP;varying float vK;void main(){vec3 p=position;float k=clamp((-p.x-14.)/70.,0.,1.);k*=k;float h=k*(sin(p.x*.16+uT*1.05)*.13+sin(p.z*.13-uT*.8+p.x*.05)*.10)+smoothstep(-140.,-420.,p.x)*sin(p.x*.05+p.z*.031+uT*.7)*.35;vK=h;p.y='+o.y.toFixed(3)+'+h;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:N+SKYR+RFD+`uniform float uT;uniform sampler2D uHt;uniform vec4 uB;uniform vec3 uSn,uC,uDy,uSd;varying vec3 vP;varying float vK;
vec2 rp(vec2 q,float f,float s,vec2 w){vec2 p=q*f+w*uT;float e=.35,a=vn(p);return vec2(vn(p+vec2(e,0.))-a,vn(p+vec2(0.,e))-a)*s;}
void main(){vec2 q=vP.xz,su=(q-uB.xy)*uB.zw;float land=texture2D(uHt,su).r,dp=vP.y-land;dp=mix(dp,8.,smoothstep(0.,-26.,q.x))-smoothstep(33.,45.,q.x)*1.3;if(dp<-.02)discard;
float d=length(cameraPosition-vP),nf=1./(1.+d*.022),calm=smoothstep(.0,.9,dp);vec3 v=(cameraPosition-vP)/d;
// drobne fale: trzy skale szumu, z daleka tylko najdłuższa
vec2 g=rp(q*vec2(1.,.62),.42,1.5,vec2(-.34,.07))*mix(.55,1.,calm)+rp(q*vec2(1.,.7),1.25,.95,vec2(-.75,-.22))*nf+rp(q,3.7,.60,vec2(-1.1,.9))*nf*nf;g*=mix(.42,.92,calm);
vec3 nr=normalize(vec3(-g.x,1.,-g.y));vec2 r2=vec2(q.x*.80-q.y*.60,q.x*.60+q.y*.80);float n=vn(r2*.62+vec2(-uT*.42,uT*.12))*.5+vn(r2.yx*1.9+vec2(uT*.6,-uT*.35))*.32+vn(r2*5.3-uT*.5)*.18;
float nv=max(.02,dot(nr,v)),fr=.025+.975*pow(1.-nv,5.);fr=mix(fr,min(fr,.62),smoothstep(60.,400.,d)*.5);vec3 rd=reflect(-v,nr);rd.y=abs(rd.y)+.02;vec3 rf=skyR(normalize(rd),uSd);
if(uRfK>0.){vec4 p=uRfM*vec4(vP.x,'+Y_+',vP.z,1.);vec2 u=p.xy/p.w*.5+.5,of=vec2(dot(g,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(g,vec2(viewMatrix[0][2],viewMatrix[2][2])))*min(1.,14./d+.10);u+=of*vec2(.075,.13);float ed=smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x)*smoothstep(0.,.05,u.y)*smoothstep(1.,.95,u.y);rf=mix(rf,textureLod(uRf,clamp(u,.002,.998),1.1).rgb,uRfK*ed*.92);}
// woda: płytka przepuszcza barwę piasku, głęboka ciemnieje, grzbiety fal świecą zielenią
vec3 sh=vec3(.150,.150,.118),md=uC*2.1+vec3(.010,.022,.018),dc=uC*.80,col=mix(mix(sh,md,smoothstep(.05,.75,dp)),dc,smoothstep(.7,3.2,dp));col*=.72+.6*n;col+=vec3(.012,.050,.044)*smoothstep(.02,.22,vK)*max(0.,dot(-v,uSd)+.7);col*=uDy;
col=mix(col,rf,fr);
// słońce na wodzie: smuga i iskry
vec3 hv=normalize(uSd+v);float nh=max(0.,dot(nr,hv));col+=uSn*(pow(nh,180.)*.55*(.25+.75*nf)+pow(nh,26.)*.012);{vec2 c=floor(q*3.2),r=vec2(h1(c),h1(c+7.3));float tw=pow(max(0.,sin(uT*(2.+4.*r.x)+r.y*40.)),24.);col+=uSn*tw*step(.72,r.x)*pow(nh,14.)*.35*nf;}
// grzywacze: pasy piany sunące do brzegu
vec2 o_=vec2(q.x*.80-q.y*.60,q.x*.60+q.y*.80);o_+=vec2(vn(o_*.31+3.),vn(o_*.31+9.))*2.6;float w1=vn(vec2(q.y*.075+1.7,q.x*.022))*3.4+vn(o_*.27)*1.1,ph=fract((q.x*.115+w1*.22)-uT*.075),cr=smoothstep(.86,.97,ph)*smoothstep(1.,.975,ph),tail=smoothstep(.45,.97,ph)*.38,b=vn(o_*1.9+vec2(-uT*.7,-uT*.30))*.6+vn(o_.yx*4.3+vec2(uT*.4,-uT*.6))*.4,lace=smoothstep(.34,.60,vn(o_*4.9+vec2(-uT*.5,uT*.2))*.5+vn(o_.yx*11.3-uT*.35)*.22+b*.28);
float surf=smoothstep(2.1,.9,dp)*smoothstep(.04,.30,dp),fo=(cr*1.25*(.45+.55*lace)+tail*smoothstep(.44,.70,n)*lace)*surf*smoothstep(.26,.60,vn(vec2(q.y*.06+uT*.03,q.x*.03+vn(o_*.2))));
float ed=dp-.055-.05*sin(uT*.62+q.y*.10+w1);float sk=1.-smoothstep(30.,36.,q.x);fo=max(fo,smoothstep(.09,.0,abs(ed))*smoothstep(.30,.62,n+.12)*(.30+.70*lace)*mix(.35,1.,sk));fo=max(fo,smoothstep(.16,.02,dp)*smoothstep(.46,.70,b)*.40*lace*sk);
fo=max(fo,smoothstep(.70,.80,vn(q*vec2(.10,.045)+vec2(-uT*.10,0.)))*smoothstep(.52,.72,n)*.42*smoothstep(-8.,-60.,q.x));fo*=mix(1.,smoothstep(.26,.58,vn(o_*15.)*.6+vn(o_.yx*29.)*.4),nf*.75);fo=clamp(fo,0.,1.);
col=mix(col,(vec3(.62,.66,.67)*(.6+.5*n))*uDy+uSn*.045*max(0.,uSd.y+.2),fo);float al=mix(smoothstep(-.01,.62,dp)*.88+.06,1.,max(fr,smoothstep(50.,140.,d)));al=max(al,fo*.92);
float e=smoothstep(160.,900.,d);gl_FragColor=vec4(mix(col,kH*.90,e*.92),max(al,e));}`.replace("'+Y_+'",o.y.toFixed(3))}));this.m.renderOrder=17;this.m.frustumCulled=false;this.m.layers.set(0);w.scene.add(this.m);
    // ślad za barkami i kręgi piany: jedna instancja na barkę
    const wg=new THREE.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2);this.n=o.n||12;this.wk=new THREE.InstancedMesh(wg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uDy:U.uDayC},vertexShader:'varying vec2 vU;varying float vK;varying vec3 vP;void main(){vU=uv;vK=instanceColor.r;vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:N+'uniform float uT;uniform vec3 uDy;varying vec2 vU;varying float vK;varying vec3 vP;void main(){float x=vU.x,y=abs(vU.y-.5)*2.;if(x>.205&&x<.872&&y<.44)discard;float n=vn(vP.xz*2.1)*.6+vn(vP.xz*5.7+uT*.6)*.4,w=mix(.98,.20,smoothstep(0.,1.,x));float in_=smoothstep(w,w*.72,y),ar=smoothstep(.16,.02,abs(y-w*.84));float f=in_*smoothstep(.40,.72,n+x*.16)*.8+ar*smoothstep(.30,.60,n);f*=smoothstep(0.,.45,x)*vK;if(f<.01)discard;gl_FragColor=vec4(vec3(.86,.90,.90)*uDy*(.6+.5*n),min(.9,f));}'}),this.n);this.wk.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(this.n*3),3);this.wk.renderOrder=18;this.wk.frustumCulled=false;this.wk.layers.set(0);w.scene.add(this.wk);const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<this.n;i++)this.wk.setMatrixAt(i,z)}
  fill(a,b,c,e){const L=this.w.land,B=L.B;for(let k=b;k<=e;k++)for(let i=a;i<=c;i++)this.d[i+k*this.W]=THREE.DataUtils.toHalfFloat(L.at(B.x0+(i+.5)/2,B.z0+(k+.5)/2));this.t.needsUpdate=true}
  // lej zalewany wodą
  dug(x,z,R){const B=this.w.land.B,f=(v,o,n)=>clamp(Math.round((v-o)*2),0,n-1);if(x-R>B.x0+this.W/2)return;this.fill(f(x-R-1,B.x0,this.W),f(z-R-1,B.z0,this.D),f(x+R+1,B.x0,this.W),f(z+R+1,B.z0,this.D))}
  wake(i,x,z,k,s=1){_m.makeScale(15*s,1,7.2*s).setPosition(x-5.6*s,this.o.y+.03,z);this.wk.setMatrixAt(i,_m);this.wk.instanceColor.setX(i,k);this.wk.instanceMatrix.needsUpdate=this.wk.instanceColor.needsUpdate=true}
}
const _m=new THREE.Matrix4();
