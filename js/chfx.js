// Filtry obrazu dla Chaosu: jeden dodatkowy przebieg na gotowej klatce, włączany tylko wtedy, gdy któryś efekt go potrzebuje.
import * as THREE from 'three';
import {U} from './render.js';
const K=['vhs','pix','bw','inv','toon','therm','nv','fish','mir','retro','glit','grain','uw','heat','neon'];
const FS=`uniform sampler2D tC;uniform vec2 px;uniform float uT;${K.map(k=>`uniform float ${k};`).join('')}varying vec2 vU;
float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}vec3 g(vec2 u){return texture2D(tC,clamp(u,vec2(.001),vec2(.999))).rgb;}
void main(){vec2 u=vU,a=vec2(px.y/px.x,1.);
if(mir>.5)u.x=1.-u.x;
if(fish>0.){vec2 q=u*2.-1.;q.x*=a.x;float r=length(q),m=length(vec2(a.x,1.));float t=mix(r,tan(r/m*1.15)/tan(1.15)*m,fish);q*=t/max(r,1e-4);q.x/=a.x;u=q*.5+.5;}
if(uw>0.)u+=uw*vec2(sin(u.y*17.+uT*2.1)*.0050+sin(u.y*41.-uT*3.)*.0016,sin(u.x*13.+uT*1.7)*.0045);
if(heat>0.){float w=smoothstep(.95,.15,u.y);u.x+=heat*w*(sin(u.y*90.-uT*7.)*.0014+sin(u.y*37.-uT*4.3)*.0024);u.y+=heat*w*sin(u.x*52.+uT*5.)*.0012;}
if(pix>0.||retro>0.){float n=retro>0.?150.:92.;vec2 s=vec2(floor(n*a.x),n);u=(floor(u*s)+.5)/s;}
float gl=0.;if(glit>0.){float t=floor(uT*7.),b=floor(u.y*(8.+h1(t)*22.));gl=step(.80,h1(b+t*3.7))*step(.35,h1(t*1.3));u.x+=gl*(h1(b*2.1+t)-.5)*.11;}
if(vhs>0.){float l=floor(u.y*240.),t=floor(uT*24.);u.x+=(h1(l+t*.7)-.5)*.0022;float w=fract(u.y*.9+uT*.11);u.x+=smoothstep(.96,1.,w)*.03*(h1(t+l)-.2);}
vec3 c;float sp=vhs*.0030+glit*(.0022+gl*.016)+uw*.0014;
if(sp>0.)c=vec3(g(u+vec2(sp,0.)).r,g(u).g,g(u-vec2(sp,0.)).b);else c=g(u);
if(toon>0.||neon>0.){float e=0.;vec2 d=px*1.25;float l=lu(g(u-vec2(d.x,0.))),r=lu(g(u+vec2(d.x,0.))),t=lu(g(u+vec2(0.,d.y))),b=lu(g(u-vec2(0.,d.y)));e=length(vec2(r-l,t-b));
 if(toon>0.){vec3 s=(g(u+px*2.)+g(u-px*2.)+g(u+vec2(px.x,-px.y)*2.)+g(u+vec2(-px.x,px.y)*2.)+c*2.)/6.;float L=max(lu(s),.001),q=(floor(L*5.)+smoothstep(.38,.62,fract(L*5.)))/5.;s*=mix(1.,q/L,.75);float m=lu(s);s=mix(vec3(m),s,1.5);c=s*(1.-smoothstep(.10,.26,e)*.92);}
 if(neon>0.){vec3 h=.5+.5*cos(6.283*(vec3(0.,.33,.67)+u.x*.6+u.y*.5+uT*.07));c=mix(c,c*c*.75+h*smoothstep(.05,.30,e)*1.15,neon);}}
if(therm>0.){float l=pow(lu(c),.72);vec3 t=l<.25?mix(vec3(.02,.0,.14),vec3(.35,.0,.55),l*4.):l<.5?mix(vec3(.35,.0,.55),vec3(.90,.12,.25),(l-.25)*4.):l<.75?mix(vec3(.90,.12,.25),vec3(1.,.62,.05),(l-.5)*4.):mix(vec3(1.,.62,.05),vec3(1.,1.,.82),(l-.75)*4.);c=t;}
if(nv>0.){float l=pow(lu(c),.62)*1.35+(h2(u*713.+fract(uT)*31.)-.5)*.13;vec2 q=(vU-.5)*vec2(a.x,1.);l*=smoothstep(.98,.42,length(q));c=vec3(.10,1.,.28)*l;}
if(retro>0.){vec2 p=floor(vU*vec2(floor(150.*a.x),150.));float o=mod(p.x+p.y*2.,4.)/4.-.375;vec3 q=floor(clamp(pow(c,vec3(.9))+o*.11,0.,1.)*4.+.5)/4.;c=q;}
if(bw>0.){float l=lu(c);c=vec3(smoothstep(.02,.95,l));}
if(inv>0.)c=1.-c;
if(uw>0.){c=mix(c,c*vec3(.35,.85,1.05)+vec3(0.,.03,.05),uw*.85);c+=vec3(.05,.12,.12)*pow(max(0.,sin(vU.x*9.+uT*.7+sin(vU.x*23.-uT))),6.)*smoothstep(.2,1.,vU.y)*uw;}
if(heat>0.)c*=mix(vec3(1.),vec3(1.06,.99,.90),heat);
if(vhs>0.){float l=lu(c);c=mix(vec3(l),c,.78);c*=.90+.10*sin(vU.y/px.y*2.1);c+=(h2(vU*vec2(420.,240.)+floor(uT*24.))-.5)*.10;c=c*vec3(1.04,.98,.94)+vec3(.02,.01,.03);}
if(grain>0.){float n=h2(floor(vU/px/1.6)+floor(uT*24.)*7.3)-.5;c+=n*.16*(1.-lu(c)*.5);c*=.94+.06*h1(floor(uT*12.));}
gl_FragColor=vec4(c,1.);}`;
export class Post{
  constructor(rend){this.r=rend;this.on=false;rend.post=this;this.v={}}
  set(F){this.on=false;for(const k of K){this.v[k]=F?.[k]||0;if(this.v[k])this.on=true}}
  draw(R){const w=R.cw,h=R.ch;if(!this.m){this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tC:{value:null},px:{value:new THREE.Vector2()},uT:U.uTime,...Object.fromEntries(K.map(k=>[k,{value:0}]))},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FS})}
    if(!this.t||this.t.width!==w||this.t.height!==h){this.t?.dispose();this.t=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter})}
    const u=this.m.uniforms;for(const k of K)u[k].value=this.v[k];u.px.value.set(1/w,1/h);u.tC.value=this.t.texture;R.q2(R.mFx,this.t);R.q2(this.m,null)}
  end(){this.on=false;this.t?.dispose();this.t=null;this.m?.dispose();this.m=null}
}
