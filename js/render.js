// Renderer: materiały świata, cienie słońca, okluzja, smugi światła, bloom, DOF, motion blur, FXAA, skalowanie rozdzielczości.
import {CX} from './cx.js';
import * as THREE from 'three';
import {METAL,QUALITY,L as LAY} from './config.js';
import {A,WTEX,LAZY} from './assets.js';
import {SUN,SUNCOL,B,ENV} from './gi.js';
import {clamp,damp} from './util.js';
import {skinU,SKP,SKF,SKV,SKM,KNV,KNM,PX1,patTex,paint,paintParts,cutLook,KW} from './skins.js';
import {CI,CU,PARS,TILE,CSHD,WPARS,REFL,CARP,CARV,CARF,CONE,NC,SURF as SURF_C,LIGHT as LIGHT_C} from './cinesh.js';
export const U={uGI0:{value:null},uGI1:{value:null},uGIo:{value:new THREE.Vector3()},uGIs:{value:new THREE.Vector3()},uSh:{value:null},uShM:{value:new THREE.Matrix4()},uShT:{value:1/2048},uSh2:{value:null},uShM2:{value:new THREE.Matrix4()},uSh2K:{value:0},uGIk:{value:1},uDayC:{value:new THREE.Vector3(1,1,1)},uNLc:{value:new THREE.Vector3()},uSun:{value:SUN.clone()},uSunC:{value:new THREE.Vector3(...SUNCOL)},uTime:{value:0},uA:{value:null},uN:{value:null},uMet:{value:METAL},uVM:{value:1},uFr:{value:0},uEx:{value:1.3},uPk:{value:0},
  // latarki (pozycja i zasięg, kierunek i brzeg stożka, barwa i środek stożka), odbite światło latarki, mokra nawierzchnia, najbliższe latarnie
  uFN:{value:0},uFP:{value:Array.from({length:4},()=>new THREE.Vector4())},uFD:{value:Array.from({length:4},()=>new THREE.Vector4())},uFC:{value:Array.from({length:4},()=>new THREE.Vector4())},uFB:{value:new THREE.Vector4()},uWet:{value:0},uCov:{value:new THREE.Vector4()},uLN:{value:0},uLP:{value:Array.from({length:6},()=>new THREE.Vector4())},uLC:{value:Array.from({length:6},()=>new THREE.Vector4())}};
const COMMON=`
uniform highp sampler3D uGI0,uGI1; uniform vec3 uGIo,uGIs,uSun,uSunC,uDayC,uNLc; uniform highp sampler2DShadow uSh; uniform highp mat4 uShM; uniform float uShT; uniform highp sampler2DShadow uSh2; uniform highp mat4 uShM2; uniform float uSh2K,uGIk;
vec3 giE(vec3 p,vec3 n){vec3 c=(p-uGIo)*uGIs;vec4 a=texture(uGI0,c),b=texture(uGI1,c);vec3 d=b.xyz*2.-1.;return (a.rgb*a.rgb*4.*mix(vec3(1.),uDayC,b.w)+uNLc*(a.w*a.w*4.))*max(.22,1.+1.55*dot(d,n))+vec3(.018,.019,.021);}
// wielka mapa: dokładne cienie jadą z graczem, a dalej działa jedna mapa cieni całej wyspy
float farSh(vec3 p){if(uSh2K<.5)return 1.;vec3 c=(uShM2*vec4(p,1.)).xyz*.5+.5;if(c.z>1.||any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.;c.z-=.0012;return texture(uSh2,c);}
float shEdge(float r,vec2 u,vec3 p){if(uSh2K<.5)return r;vec2 e=abs(u-.5)*2.;float k=smoothstep(.86,.99,max(e.x,e.y));return k>0.?mix(r,farSh(p),k):r;}
float sunSh(vec3 p,vec3 n){float nl=dot(n,uSun);vec3 q=p+n*(.035+.05*(1.-clamp(nl,0.,1.)));vec4 s=uShM*vec4(q,1.);vec3 c=s.xyz/s.w*.5+.5;if(c.z>1.||any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return farSh(q);c.z-=.0006;float t=uShT*1.1;
 return shEdge((texture(uSh,c)*2.+texture(uSh,c+vec3(t,t*.4,0.))+texture(uSh,c+vec3(-t*.4,t,0.))+texture(uSh,c+vec3(-t,-t*.4,0.))+texture(uSh,c+vec3(t*.4,-t,0.)))/6.,c.xy,q);}
`;
const SOFT=`uniform float uFr;
float sunSoft(vec3 p,vec3 n){float nl=dot(n,uSun);vec3 q=p+n*(.035+.06*(1.-clamp(nl,0.,1.)));vec4 s=uShM*vec4(q,1.);vec3 c=s.xyz/s.w*.5+.5;if(c.z>1.||any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return farSh(q);c.z-=.0007;
 float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.06711056,.00583715))));vec2 d=vec2(cos(a),sin(a))*max(uShT*1.5,.0009),e=vec2(-d.y,d.x);
 return shEdge((texture(uSh,vec3(c.xy+d,c.z))+texture(uSh,vec3(c.xy-d*.75,c.z))+texture(uSh,vec3(c.xy+e*.5,c.z))+texture(uSh,vec3(c.xy-e*.28,c.z)))*.25,c.xy,q);}
`;
export {COMMON};Object.assign(U,CU);
// światło wystrzałów i wybuchów przez większość czasu nie świeci: wtedy żaden piksel go nie liczy
{const C=THREE.ShaderChunk,k='lights_fragment_begin',a='RE_Direct( directLight',s=C[k];if(s.includes(a))C[k]=s.replace(a,'if(directLight.visible)'+a)}
const VPARS=`varying vec3 vWP;\n`, VMAIN=`
{vec4 wp_=vec4(transformed,1.);
#ifdef USE_BATCHING
wp_=batchingMatrix*wp_;
#endif
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
vWP=(modelMatrix*wp_).xyz;}`;
const TORCH='uniform int uFN,uLN;uniform vec4 uFP[4],uFD[4],uFC[4],uFB,uLP[6],uLC[6];uniform float uWet;uniform vec4 uCov;\n';
const LIGHT=`
{vec3 gN=inverseTransformDirection(normalize(vNormalG_),viewMatrix),wN=inverseTransformDirection(geometryNormal,viewMatrix),wV=inverseTransformDirection(geometryViewDir,viewMatrix);
IncidentLight sL;sL.direction=normalize((viewMatrix*vec4(uSun,0.)).xyz);float nl_=dot(wN,uSun);sL.color=nl_>0.&&dot(gN,uSun)>-.05?uSunC*sunSoft(vWP,gN):vec3(0.);sL.visible=true;
if(sL.color.r>0.)RE_Direct(sL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
irradiance+=giE(vWP+gN*.42*uGIk,wN)*3.1416*AO_;
vec3 rf=reflect(-wV,wN);radiance+=giE(vWP+gN*.5*uGIk+rf*mix(1.6,.3,material.roughness),rf)*AO_*mix(1.35,.95,material.roughness);
if(uFN>0){for(int i=NT_;i<4;i++){if(i>=uFN)break;vec3 q_=uFP[i].xyz-vWP;float d_=length(q_);q_/=d_;float a_=-dot(q_,uFD[i].xyz);if(a_<=uFD[i].w||d_>uFP[i].w)continue;float s_=smoothstep(uFD[i].w,uFC[i].w,a_);IncidentLight fL;fL.direction=normalize((viewMatrix*vec4(q_,0.)).xyz);fL.color=uFC[i].rgb*(s_*s_*.86+s_*.14)*smoothstep(uFP[i].w,uFP[i].w*.72,d_)*smoothstep(.08,.30,d_)/(1.+d_*d_*.021);fL.visible=true;RE_Direct(fL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
vec3 b_=uFB.xyz-vWP;float e_=dot(b_,b_);irradiance+=vec3(1.,.96,.88)*uFB.w*(.45+.55*max(0.,dot(wN,b_*inversesqrt(e_+.01))))/(1.+e_*.42)*AO_;}
if(wet_>.02&&uLN>0){for(int i=0;i<6;i++){if(i>=uLN)break;vec3 q_=uLP[i].xyz-vWP;float d2_=dot(q_,q_);vec3 l_=normalize((viewMatrix*vec4(q_*inversesqrt(d2_),0.)).xyz);float nl=clamp(dot(geometryNormal,l_),0.,1.);if(nl>0.)reflectedLight.directSpecular+=uLC[i].rgb*wet_*nl*40./(8.+d2_)*BRDF_GGX(l_,geometryViewDir,geometryNormal,material);}}}`;
// Wspólne wstrzyknięcie oświetlenia do MeshStandardMaterial; kawałki podane jako funkcje zależą od poziomu grafiki
const ev=v=>typeof v==='function'?v():v||'',ALL=[];
export function patch(m,o={}){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U); if(o.uniforms)Object.assign(s.uniforms,o.uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VPARS+(o.vpars||'')).replace('#include <project_vertex>','#include <project_vertex>\n'+(o.pv||VMAIN)+(o.vmain||''));
    let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+VPARS+COMMON+SOFT+TORCH+`const int NT_=${o.vpars?.includes('uVM')?1:0};\n`+(CI.on?PARS():'')+ev(o.fpars)).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nvec3 vNormalG_=normal;\nfloat AO_=1.,wet_=0.;'+ev(o.fn)).replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n'+LIGHT+(CI.on?LIGHT_C:''));const en=ev(o.end);
    if(o.map)f=f.replace('#include <map_fragment>',ev(o.map));
    if(o.rough)f=f.replace('#include <roughnessmap_fragment>',o.rough).replace('#include <metalnessmap_fragment>','');
    if(en)f=f.replace('#include <opaque_fragment>',en+'\n#include <opaque_fragment>');if(o.post)f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\n'+o.post);
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>(o.key||'std')+(CI.on?'+'+CI.on:'');ALL.push(new WeakRef(m));return m;
}
export const worldMat=(p={},key='world',extra={})=>patch(new THREE.MeshStandardMaterial({vertexColors:true,...p}),{key,
  uniforms:{uA:U.uA,uN:U.uN,uMet:U.uMet,...extra.uniforms},vpars:'attribute float lay;flat varying float vLay;varying vec2 vUvw;\n'+(extra.vpars||''),pv:extra.pv,vmain:'vLay=lay;vUvw=uv;'+(extra.vmain||''),
  fpars:()=>`flat varying float vLay;varying vec2 vUvw;uniform highp sampler2DArray uA,uN;uniform float uMet[${METAL.length}];
  ${ev(extra.fpars)}vec3 pN(vec3 n,vec3 e,vec2 uv,vec2 m){vec3 q0=dFdx(e),q1=dFdy(e);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B)),s=d==0.?0.:inversesqrt(d);return normalize(T*s*m.x+B*s*m.y+n*sqrt(max(.05,1.-dot(m,m))));}`,
  map:()=>`vec3 uvl=vec3(${extra.pom&&CI.on>1?'pom(vUvw,int(vLay+.5),normalize(vNormal))':'vUvw'},vLay);vec4 ca_=texture(uA,uvl,-.85);diffuseColor.rgb*=ca_.rgb;vec4 nr_=texture(uN,uvl,-.7);if(ca_.a<.996)nr_.b=ca_.a;`,rough:`float roughnessFactor=clamp(nr_.b,.08,1.);float metalnessFactor=uMet[int(vLay+.5)]*(1.-smoothstep(.62,.85,nr_.b));`,
  fn:()=>'normal=pN(normal,-vViewPosition,vUvw,nr_.xy*2.-1.);'+ev(extra.fn),end:extra.end,post:extra.post});
// pojazd: opalenie, poświata drużyny i znacznik w kanale alfa, dzięki któremu własny pojazd nie rozmywa się w ruchu
// lakier cywilnych aut (znacznik w przezroczystości koloru wierzchołka): niebo odbite z samych barw nieba, bez żadnej dodatkowej tekstury otoczenia.
// Koło przy dużej prędkości traci szprychy: felga ma wtedy jedną barwę i płaski kształt. Oba efekty włącza parametr, więc program shadera jest wspólny
const SKYR=`vec3 skyR(vec3 r,vec3 w){float o=texture(uGI1,(w+vec3(0.,.6,0.)-uGIo)*uGIs).a,l=.05+.03*sin(r.x*9.+w.x*.05)+.02*sin(r.z*23.+w.z*.05);vec3 c=mix(kH,kZ,sqrt(clamp(r.y,0.,1.)))+kG*pow(max(dot(r,uSun),0.),24.)*.5;return mix(kH*.10,c,smoothstep(l-.01,l+.035,r.y))*smoothstep(.05,.5,o);}\n`;
const SKYN=()=>({kH:SKYU.kH,kZ:SKYU.kZ,kG:SKYU.kG,uPk:U.uPk});
export const vehMat=(un)=>{const u=un?{...un,uWb:{value:0}}:{...SKYN(),uGl:{value:0},uWb:{value:0},uWr:{value:1},uWx:{value:new THREE.Vector3(0,0,1)},uBurn:{value:0},uRim:{value:new THREE.Vector3()},uOwn:{value:1},uEx:U.uEx},m=tint2(worldMat({},'veh',{uniforms:u,vpars:CARV.vpars,vmain:CARV.vmain,fpars:()=>'uniform float uBurn,uOwn,uEx,uPk,uGl,uWb,uWr;uniform vec3 uRim,uWx,kH,kZ,kG;\n'+SKYR+(CI.on?CARP:'varying vec3 vCP,vCN;\n'),fn:()=>(CI.on?CARF:'')+`diffuseColor.rgb*=mix(vec3(1.),vec3(.07,.06,.055),uBurn);roughnessFactor=mix(roughnessFactor,1.,uBurn*.8);
float pm_=0.;
#ifdef USE_COLOR_ALPHA
pm_=uPk*uGl*step(vColor.a,.9)*(1.-uBurn);
#endif
if(pm_>0.){roughnessFactor=mix(roughnessFactor,.26,pm_);{float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=max(vec3(0.),mix(diffuseColor.rgb,mix(vec3(l_),diffuseColor.rgb,1.18)*.80,pm_));}normal=normalize(mix(normal,vNormalG_,pm_*.7));}
if(uWb>0.){float r_=length(vCP.xy)/uWr,k_=uWb*smoothstep(.74,.68,r_);if(k_>0.){vec3 a_=normalize((viewMatrix*vec4(uWx,0.)).xyz);if(dot(a_,vViewPosition)<0.)a_=-a_;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15+.04*sin(r_*31.)+.10*smoothstep(.60,.66,r_)),k_);normal=normalize(mix(normal,a_,k_*.92));roughnessFactor=mix(roughnessFactor,.5,k_);}}`,end:'if(pm_>0.){vec3 v_=normalize(vViewPosition),n_=normalize(vNormalG_);float f_=.045+.70*pow(1.-clamp(dot(n_,v_),0.,1.),5.);outgoingLight=mix(outgoingLight,skyR(inverseTransformDirection(reflect(-v_,n_),viewMatrix),vWP),f_*pm_);}outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6)*mix(.05,.5,smoothstep(3.,24.,length(vViewPosition)))*min(1.,1.5/uEx);',post:'gl_FragColor.a=uOwn;'}));m.un=u;m.uw=u;return m};
// Odcień wierzchołków zapisany jest z zakresem 0..2
const tint2=m=>{m.color.setScalar(2);return m};
// niebo: horyzont, zenit, blask słońca, chmury jasne i ciemne, sylwety na horyzoncie; kP = próg chmur, krycie, tarcza słońca, gwiazdy; kF = mgła i jej gęstość
export const SKYU={kE:{value:new THREE.Vector4()},kR:{value:0},kV:{value:.9},kH:{value:new THREE.Vector3()},kZ:{value:new THREE.Vector3()},kG:{value:new THREE.Vector3()},kC:{value:new THREE.Vector3()},kD:{value:new THREE.Vector3()},kS:{value:new THREE.Vector3()},kP:{value:new THREE.Vector4()},kF:{value:new THREE.Vector4()},kL:{value:new THREE.Vector4()}};
const SKY0={kE:[0,1,0,0],kR:0,kV:.9,kH:[.80,.68,.54],kZ:[.20,.31,.47],kG:[1.1,.80,.48],kC:[1.35,1.1,.85],kD:[.62,.58,.56],kS:[.46,.42,.39],kP:[.46,.8,1,0],kF:[.60,.55,.49,1],kL:[0,1,0,0]};
export const M={};
// makrozróżnicowanie, brud przy podłodze i zacienienie styku ściany z podłogą oraz sufitem
const SURF=`{vec3 g_=inverseTransformDirection(vNormalG_,viewMatrix);float mv=texture(uA,vec3(vWP.xz*.073+vWP.y*vec2(.061,.047),0.)).g;float m1=smoothstep(.06,.30,mv);diffuseColor.rgb*=mix(.90,1.20,m1);roughnessFactor=clamp(roughnessFactor*mix(1.10,.86,m1),.07,1.);
if(abs(g_.y)<.6){float h=mod(vWP.y+.004,3.5);float f=smoothstep(0.,.55,h+(m1-.5)*.35);diffuseColor.rgb*=mix(vec3(.62,.56,.49),vec3(1.),f);AO_*=mix(.74,1.,smoothstep(0.,.28,h))*mix(.86,1.,smoothstep(3.22,2.86,h));}
// mokra nawierzchnia pod gołym niebem: wilgoć wszędzie, kałuże w plamach
if(uWet>0.&&g_.y>.8){float sv_=texture(uGI1,(vWP+vec3(0.,.6,0.)-uGIo)*uGIs).a;float pn=texture(uA,vec3(vWP.xz*.019+.37,0.)).g*.6+texture(uA,vec3(vWP.zx*.047,0.)).g*.4,pu=smoothstep(.175,.145,pn);wet_=uWet*smoothstep(.22,.55,sv_);diffuseColor.rgb*=mix(1.,mix(.40,.24,pu),wet_);roughnessFactor=mix(roughnessFactor,mix(roughnessFactor*.62,.09,pu),wet_);normal=normalize(mix(normal,vNormalG_,wet_*pu*.92));wet_*=.35+.65*pu;}}`;
// śnieg i pył na wszystkim, co leży pod gołym niebem: najpierw w zagłębieniach, potem coraz szerzej; uCov.x = śnieg, uCov.y = pył
export const COVER=`if(uCov.x+uCov.y>0.){vec3 u_=inverseTransformDirection(vNormalG_,viewMatrix);if(u_.y>.18){float o_=smoothstep(.20,.55,texture(uGI1,(vWP+vec3(0.,.6,0.)-uGIo)*uGIs).a);if(o_>0.){
float a_=clamp(texture(uA,vec3(vWP.xz*.043+.21,0.)).g*2.4,0.,1.),b_=clamp(texture(uA,vec3(vWP.zx*.31,0.)).g*2.2,0.,1.),n_=a_*.6+b_*.4,fl_=smoothstep(.18,.75,u_.y);
if(uCov.x>0.){float t_=.98-uCov.x*.92,c_=smoothstep(t_,t_+.24,n_*.78+.22*fl_)*fl_*o_;if(c_>0.){vec2 v_=vWP.xz/2.7;vec3 k_=vec3(.52+.10*b_);vec2 m_=vec2(0.);if(uCov.z>.5){k_=texture(uA,vec3(v_,${LAY.snow}.)).rgb;m_=texture(uN,vec3(v_,${LAY.snow}.)).xy*2.-1.;}diffuseColor.rgb=mix(diffuseColor.rgb,k_*mix(vec3(.66,.71,.80),vec3(.90,.92,.96),a_),c_*.97);roughnessFactor=mix(roughnessFactor,.72,c_);metalnessFactor*=1.-c_;normal=normalize(mix(normal,normalize(vNormalG_+(viewMatrix*vec4(m_.x,0.,m_.y,0.)).xyz*.55),c_*.9));wet_*=1.-c_;}}
if(uCov.y>0.){float t_=1.04-uCov.y*.90,c_=smoothstep(t_,t_+.40,n_*.80+.20*fl_)*fl_*o_*.88;if(c_>0.){vec2 v_=vWP.xz/3.3;vec3 k_=vec3(.42,.33,.22)*(.85+.3*b_);vec2 m_=vec2(0.);if(uCov.w>.5){k_=texture(uA,vec3(v_,${LAY.sand}.)).rgb;m_=texture(uN,vec3(v_,${LAY.sand}.)).xy*2.-1.;}diffuseColor.rgb=mix(diffuseColor.rgb,k_*mix(vec3(.62,.58,.52),vec3(.86,.82,.74),a_),c_);roughnessFactor=mix(roughnessFactor,.95,c_);metalnessFactor*=1.-c_*.9;normal=normalize(mix(normal,normalize(vNormalG_+(viewMatrix*vec4(m_.x,0.,m_.y,0.)).xyz*.6),c_*.8));wet_*=1.-c_;}}}}}`;
// niebo odbite w kałużach na niższych poziomach grafiki; Ultra ma własne odbicia sceny
const PUD=`if(wet_>.25){vec3 v_=normalize(vViewPosition);float f_=(.03+.58*pow(1.-clamp(dot(normal,v_),0.,1.),4.))*smoothstep(.25,.9,wet_)*smoothstep(.40,.12,roughnessFactor);if(f_>.004)outgoingLight=mix(outgoingLight,skyR(inverseTransformDirection(reflect(-v_,normal),viewMatrix),vWP)*.82,f_);}`;
export function initMaterials(){
  U.uA.value=A.arr.c;U.uN.value=A.arr.n;
  const WX={uniforms:SKYN(),fn:()=>(CI.on?SURF_C:SURF)+COVER,pom:1,fpars:()=>CI.on?WPARS():'uniform vec3 kH,kZ,kG;\n'+SKYR,end:()=>CI.on?REFL:PUD};M.world=tint2(worldMat({},'world',WX));M.car=tint2(worldMat({},'car',{vpars:CARV.vpars,vmain:CARV.vmain,fpars:()=>CI.on?CARP:'',fn:()=>(CI.on?CARF:SURF)+COVER})); M.worldDS=tint2(worldMat({side:THREE.DoubleSide},'worldDS'));
  M.chunk=tint2(worldMat({},'chunk'));M.worldI=tint2(worldMat({},'world',WX));   // osobny materiał dla instancji, żeby three nie przełączało parametrów programu w każdej klatce
  const chr=(n,key,p={},o={})=>patch(new THREE.MeshStandardMaterial({map:A.tex[n+'_col'],normalMap:A.tex[n+'_nrm'],roughnessMap:A.tex[n+'_orm'],metalnessMap:A.tex[n+'_orm'],metalness:1,roughness:1,normalScale:new THREE.Vector2(1,-1),...p}),{key,post:'gl_FragColor.a=.86;',...o});
  // kolor A: sojusznicy (kamuflaż), kolor B: wrogowie (ciemny strój); reszta map wspólna
  const TM=[{map:A.tex.soldier_col},{map:A.tex.soldier_colb,color:new THREE.Color(1.35,1.33,1.30)}];M.soldier=TM.map(p=>chr('soldier','chr',p));
  // poświata krawędzi ułatwia odróżnienie sojuszników (niebieska) od wrogów (czerwona)
  M.team=[[.05,.28,.75],[.85,.10,.04]].map((c,i)=>chr('soldier','chrR',TM[i],{uniforms:{uRim:{value:new THREE.Vector3(...c)},uEx:U.uEx},fpars:'uniform vec3 uRim;uniform float uEx;\n',end:'float rd_=length(vViewPosition);outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4)*mix(.07,.55,smoothstep(3.,20.,rd_))*min(1.,1.5/uEx);'}));
  // postacie z osobnymi teksturami; lekkie zabarwienie mówi, czyja to drużyna. dead = bez poświaty krawędzi
  const PM={};M.postac=(k,i,dead)=>PM[k+i+(dead?1:0)]||=chr('o_'+k,dead?'chr':'chrR',{color:new THREE.Color(...[[.84,.96,1.12],[1.16,.93,.82]][i])},dead?{}:{uniforms:{uRim:{value:new THREE.Vector3(...[[.05,.28,.75],[.85,.10,.04]][i])},uEx:U.uEx},fpars:'uniform vec3 uRim;uniform float uEx;\n',end:'float rd_=length(vViewPosition);outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4)*mix(.07,.55,smoothstep(3.,20.,rd_))*min(1.,1.5/uEx);'});
  // strój z trzech kolorów: maska tkaniny to różnica między mundurami obu drużyn, a jasność i plamy pochodzą z oryginału
  M.outfit=(c,i,F)=>{if(F?.pt)return M.outfitP(F,i);const m=chr('soldier','chrF',{map:A.tex.soldier_col},{uniforms:{uB:{value:A.tex.soldier_colb},uC:{value:c.map(v=>new THREE.Vector3(...v))},uRim:{value:new THREE.Vector3(...[[.05,.28,.75],[.85,.10,.04]][i])},uEx:U.uEx},fpars:'uniform sampler2D uB;uniform vec3 uC[3],uRim;uniform float uEx;\n',
    fn:'{vec3 a_=diffuseColor.rgb,b_=texture2D(uB,vMapUv).rgb;float l_=dot(a_,vec3(.3,.55,.15)),m_=smoothstep(.012,.034,length(a_-b_)),w_=a_.r-a_.g,q_=smoothstep(.015,.17,l_);vec3 o_=mix(uC[0],uC[1],q_);o_=mix(o_,uC[2]*(.45+q_*1.1),smoothstep(.004,.022,w_-.10*l_));o_*=.62+.62*smoothstep(.0,.16,l_);o_=mix(vec3(dot(o_,vec3(.3,.59,.11))),o_,.80);if(a_.b>a_.r*1.25)o_=a_;diffuseColor.rgb=mix(a_,o_,m_);}',
    end:'float rd_=length(vViewPosition);outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4)*mix(.05,.55,smoothstep(3.,20.,rd_))*min(1.,1.5/uEx);'});return m};
  // strój ze wzorem: ta sama maska tkaniny, a na niej kafelek ze skinów nałożony z trzech stron; gear = kolor kamizelki i oporządzenia, g = świecenie czwartej barwy
  M.outfitP=(F,i)=>{const g=F.gear?new THREE.Color(F.gear):null,uP={value:PX1};const m=chr('soldier','chrP',{map:A.tex.soldier_col},{uniforms:{uB:{value:A.tex.soldier_colb},uPt:uP,uC4:{value:F.c4.map(h=>new THREE.Color(h))},uGe:{value:new THREE.Vector4(...(g?[g.r,g.g,g.b]:[0,0,0]),g?1:0)},uFs:{value:new THREE.Vector2(F.s||5,F.g||0)},uTime:U.uTime,uRim:{value:new THREE.Vector3(...[[.05,.28,.75],[.85,.10,.04]][i])},uEx:U.uEx},vpars:'varying vec3 vOP,vON;\n',vmain:'vOP=position;vON=normal;',fpars:'uniform sampler2D uB,uPt;uniform vec3 uC4[4],uRim;uniform vec4 uGe;uniform vec2 uFs;uniform float uEx,uTime;varying vec3 vOP,vON;\n',
    fn:`{vec3 a_=diffuseColor.rgb,b_=texture2D(uB,vMapUv).rgb;float l_=dot(a_,vec3(.3,.55,.15)),m_=smoothstep(.012,.034,length(a_-b_));vec3 w_=pow(abs(vON),vec3(14.));w_/=dot(w_,vec3(1.));vec3 p_=vOP*uFs.x;vec3 q_=texture2D(uPt,vec2(p_.z,-p_.y)).rgb*w_.x+texture2D(uPt,vec2(p_.x,-p_.y)+.37).rgb*w_.z+texture2D(uPt,p_.xz+.61).rgb*w_.y;vec3 o_=mix(uC4[0],uC4[1],q_.r);o_=mix(o_,uC4[2],q_.g);o_=mix(o_,uC4[3],q_.b);float s_=.50+.72*smoothstep(.0,.13,l_);o_*=s_;
float sk_=smoothstep(.10,.16,l_)*smoothstep(1.35,1.6,a_.r/max(a_.b,.004));vec3 k_=mix(a_,uGe.rgb*(.35+4.2*l_),uGe.w*(1.-sk_)*.85);diffuseColor.rgb=mix(k_,o_,m_);roughnessFactor=mix(roughnessFactor,.86,m_);metalnessFactor*=1.-m_;totalEmissiveRadiance+=uC4[3]*q_.b*m_*uFs.y*(.55+.45*sin(uTime*1.8+vOP.y*5.))*min(1.,1.6/uEx);}`,
    end:'float rd_=length(vViewPosition);outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4)*mix(.05,.55,smoothstep(3.,20.,rd_))*min(1.,1.5/uEx);'});m.ready=patTex(F.pt).then(t=>{if(t)uP.value=t});return m};
  // skafandry: tkanina przemalowana na biel albo pomarańcz, fałdy i brud zostają z oryginału
  const WH_='{float l_=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=uSuit*(.26+.74*smoothstep(.004,.13,l_));metalnessFactor*=.35;roughnessFactor=max(roughnessFactor,.55);}',SU=[[.74,.76,.79],[.80,.27,.07]];
  M.space=TM.map((p,i)=>chr('soldier','chrS',p,{uniforms:{uSuit:{value:new THREE.Vector3(...SU[i])}},fpars:'uniform vec3 uSuit;\n',fn:WH_}));
  M.spaceT=[[.05,.28,.75],[.85,.10,.04]].map((c,i)=>chr('soldier','chrRS',TM[i],{uniforms:{uSuit:{value:new THREE.Vector3(...SU[i])},uRim:{value:new THREE.Vector3(...c)},uEx:U.uEx},fpars:'uniform vec3 uRim,uSuit;uniform float uEx;\n',fn:WH_,end:'float rd_=length(vViewPosition);outgoingLight+=uRim*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4)*mix(.05,.45,smoothstep(3.,20.,rd_))*min(1.,1.5/uEx);'}));
  M.suit=tint2(worldMat({},'suit',{fn:'if(diffuseColor.r>diffuseColor.b*3.&&vLay>24.5){roughnessFactor=.10;metalnessFactor=.95;}'}));
  // broń gracza: osobny FOV i ściśnięta głębia, żeby lufa nie wchodziła w ściany
  const VM='gl_Position.xy*=uVM;gl_Position.z=(gl_Position.z/gl_Position.w*.06-.94)*gl_Position.w;';
  // broń i dłonie gracza mają wspólny zestaw parametrów skina z podglądem w menu (vm = widok z oczu, show = na postaci)
  M.vm={};M.gun={};M.show={};M.paint={};for(const w of WTEX){const u=M.paint[w]=skinU(KW),o={uniforms:{...u,uTime:U.uTime,uEx:U.uEx},fpars:SKP,fn:SKF};M.vm[w]=chr(w,'vm',{},{...o,vpars:SKV+'uniform float uVM;\n',pv:VMAIN+VM,vmain:SKM});M.show[w]=chr(w,'show',{},{...o,vpars:SKV,vmain:SKM});const lz=LAZY.includes(w),g3=chr(lz?w+'3':w,'chr');/* pierwsze użycie dociąga tekstury broni z cudzych rąk */lz?Object.defineProperty(M.gun,w,{get(){A.gun3(w);return g3},enumerable:true}):M.gun[w]=g3}
  // broń w rękach kolegi z jego skinem; jeden materiał na parę broń i skin
  const SG=new Map();M.skinned=(w,id)=>{const k=w+'|'+id;let m=SG.get(k);if(!m){const u=skinU();m=chr(w,'show',{},{uniforms:{...u,uTime:U.uTime,uEx:U.uEx},fpars:SKP,fn:SKF,vpars:SKV,vmain:SKM});{const[a,b]=cutLook(id);m.rdy=b?Promise.all([paint(u,w,a),paintParts(u,[m],w,b)]):paint(u,w,a)}SG.set(k,m)}return m};
  // nóż: polerowana stal z gęstym szlifem, skin tylko na częściach oznaczonych w modelu; kn = widok z oczu, knife() = nóż na postaci i na ziemi
  {const F='float br_=fract(sin(floor(vOP.x*1500.)*12.9898)*43758.5)*.10*(1.-smoothstep(.2,.9,fwidth(vOP.x)*1500.));if(metalnessFactor>.5){roughnessFactor=clamp(roughnessFactor*.42+.06+br_,.10,.6);metalnessFactor=1.;}'+SKF.replace('texture(uMk,vMapUv).rgb','vec3(vKm,0.,.5)'),mk=(u,vm)=>tint2(worldMat({},vm?'kn':'knS',{uniforms:{...u,uTime:U.uTime,uEx:U.uEx},vpars:KNV+(vm?'uniform float uVM;\n':''),pv:vm?VMAIN+VM:undefined,vmain:KNM,fpars:'varying float vKm;'+SKP,fn:F})),G=new Map();
    M.kn=mk(M.paint.kn=skinU(KW),1);M.knife=id=>{id=id||'none';let m=G.get(id);if(!m){const u=skinU();m=mk(u);m.rdy=paint(u,'kn',id);G.set(id,m)}return m}}
  // breloczki i moduł licznika wiszą na broni, więc liczą się tak jak ona
  M.charm=tint2(worldMat({},'charm',{vpars:'uniform float uVM;\n',pv:VMAIN+VM,fn:'roughnessFactor=clamp(roughnessFactor*.62,.10,1.);metalnessFactor*=.92;'}));
  // legendarne breloczki: warstwa +64 świeci i pulsuje, +128 kręci się wokół osi
  {const X=vm=>tint2(worldMat({},vm?'chX':'chW',{uniforms:{uTime:U.uTime,uEx:U.uEx},vpars:'varying float vGl;uniform float uTime;\n'+(vm?'uniform float uVM;\n':''),pv:'if(lay>127.5){float a_=uTime*1.5,c_=cos(a_),s_=sin(a_);transformed.xz=mat2(c_,-s_,s_,c_)*transformed.xz;mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;}\n'+VMAIN+(vm?VM:''),vmain:'{float g_=mod(lay,128.);vGl=step(63.5,g_);vLay=mod(g_,64.);}',fpars:'varying float vGl;uniform float uTime,uEx;\n',fn:'roughnessFactor=clamp(roughnessFactor*.62,.10,1.);metalnessFactor*=.92;',end:'if(vGl>.5)outgoingLight=diffuseColor.rgb*(1.25+.55*sin(uTime*2.3+vWP.y*30.))*min(1.,1.7/uEx)*1.5;'}));M.charmX=X(1);M.charmW=X(0)}
  // szyby samochodów: ciemniejsze, z niebem odbitym mocniej pod kątem
  M.cglass=patch(new THREE.MeshStandardMaterial({color:0x1d2624,roughness:.12,metalness:0,transparent:true,opacity:.46,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true}),{key:'cglass',uniforms:SKYN(),fpars:'uniform float uPk;uniform vec3 kH,kZ,kG;\n'+SKYR,end:'if(uPk>0.){vec3 v_=normalize(vViewPosition),n_=normalize(vNormalG_);float f_=(.05+.80*pow(1.-clamp(dot(n_,v_),0.,1.),4.5))*uPk;outgoingLight=mix(outgoingLight,skyR(inverseTransformDirection(reflect(-v_,n_),viewMatrix),vWP),f_);diffuseColor.a=mix(diffuseColor.a,1.,f_);}'});
  M.pglass=patch(new THREE.MeshStandardMaterial({color:0x26343a,roughness:.12,metalness:0,transparent:true,opacity:.30,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true}),{key:'pglass',uniforms:SKYN(),fpars:'uniform float uPk;uniform vec3 kH,kZ,kG;\n'+SKYR,end:'if(uPk>0.){vec3 v_=normalize(vViewPosition),n_=normalize(vNormalG_);float f_=(.05+.80*pow(1.-clamp(dot(n_,v_),0.,1.),4.5))*uPk;outgoingLight=mix(outgoingLight,skyR(inverseTransformDirection(reflect(-v_,n_),viewMatrix),vWP),f_);diffuseColor.a=mix(diffuseColor.a,1.,f_);}'});
  M.glass=patch(new THREE.MeshStandardMaterial({color:0x6f8f8a,roughness:.12,metalness:.0,transparent:true,opacity:.30,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true}),{key:'glass',vpars:'varying vec2 vG;\n',vmain:'vG=vWP.xy+vWP.zy;',fpars:'varying vec2 vG;\n',end:'{float d_=sin(vG.x*3.1+sin(vG.y*2.3)*1.7)*sin(vG.y*4.7+vG.x)*.5+.5;diffuseColor.a=mix(.16,.42,d_*d_)+pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.35;outgoingLight+=diffuseColor.rgb*.02;}'});
  M.depth=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide});
}
// Jeden materiał na zwykłych bryłach, instancjach i postaciach kazałby three co klatkę wybierać program od nowa (dziesiątki KB śmieci i czas procesora).
// Każdy rodzaj obiektu dostaje więc własny wariant materiału: te same ustawienia, osobny program.
let VID=1e6;const kind=(m,o,g)=>{const a=g.attributes,c=a.color;return(o.isInstancedMesh?o.instanceColor?3:1:o.isSkinnedMesh?4:o.isBatchedMesh?8:0)+(m.vertexColors===true&&c&&c.itemSize===4?16:0)+(a.tangent&&m.normalMap?32:0)};
const variant=(m,k)=>{if(m.vk_===undefined){m.vk_=k;m.vs_=null}if(m.vk_===k)return m;const L=m.vs_||(m.vs_=[]);let v=L[k];if(!v){v=L[k]=Object.create(m);Object.defineProperty(v,'id',{value:VID++});v._listeners=undefined;m.addEventListener('dispose',()=>{for(const x of m.vs_||[])x?.dispose();m.vs_=null})}return v};
// Spis wszystkiego, co trafiło do pamięci karty. Przy budowaniu mapy od nowa idzie do zwolnienia, a to, co nadal potrzebne, three wysyła ponownie samo;
// bez tego po każdym meczu zostawało kilkadziesiąt siatek i tekstur po starym świecie
const LIVE=new Set();for(const[C,ok]of[[THREE.BufferGeometry],[THREE.InstancedMesh],[THREE.Texture,t=>t.isCanvasTexture]]){const P=C.prototype,a=P.addEventListener,d=P.dispose;P.addEventListener=function(k,f){if(k==='dispose'&&(!ok||ok(this)))LIVE.add(this);return a.call(this,k,f)};P.dispose=function(){LIVE.delete(this);return d.call(this)}}
export const sweepGPU=()=>{const l=[...LIVE];LIVE.clear();for(const x of l)x.dispose()};
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3();
const FS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(f,u)=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:'varying vec2 vUv;\n'+f,uniforms:u,depthTest:false,depthWrite:false});
export class Renderer{
  constructor(canvas,q){
    this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:true});this.r.toneMapping=THREE.NoToneMapping;this.r.outputColorSpace=THREE.LinearSRGBColorSpace;this.r.autoClear=true;this.r.info.autoReset=false;this.r.debug.checkShaderErrors=!!window.__SHDBG;{const r=this.r,f=r.renderBufferDirect;r.renderBufferDirect=(c,s,g,m,o,h)=>f(c,s,g,m.isShaderMaterial?m:variant(m,kind(m,o,g)),o,h)}
    this.scene=new THREE.Scene();this.scene.matrixWorldAutoUpdate=false;this.cam=new THREE.PerspectiveCamera(72,1,.05,220);this.cam.layers.enable(1);this.cam.layers.enable(2);this.scene.add(this.cam);
    this.q=QUALITY[q];U.uPk.value=q==='low'?0:1;CI.on=this.q.cine||0;this.cine=null;this.dyn=1;this.fxs={mb:1,dof:1};this.focus=0;this.focusD=8;this.hurt=0;this.flash=0;this.prevVP=new THREE.Matrix4();this.curVP=new THREE.Matrix4();this.fr=0;this.shDirty=true;this.ft=16;
    this.tri=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)).setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2)));this.tri.frustumCulled=false;this.fs=new THREE.Scene();this.fs.add(this.tri);this.oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    // słońce: jedna mapa cieni obejmująca cały teren. Nieruchome bryły mają własną kopię mapy, rysowaną tylko po zmianach,
    // a co klatkę dochodzą do niej same ruchome. Warstwy: 0 tylko widok, 1 widok i cień stały, 3 cień stały, 2 widok i cień ruchomy, 4 cień ruchomy, 5 nic
    this.sun=new THREE.OrthographicCamera(-43,43,27,-31,1,130);
    this.lights=[0,1].map(()=>{const l=new THREE.PointLight(0xffb066,0,14,1.8);l.position.set(0,-50,0);l.layers.enableAll();this.scene.add(l);return l});   // widoczne też dla kamery cieni: inaczej liczba świateł skacze i three co klatkę wybiera programy od nowa
    const sk=new THREE.Mesh(new THREE.SphereGeometry(200,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uSun:U.uSun,uTime:U.uTime,kH:SKYU.kH,kZ:SKYU.kZ,kG:SKYU.kG,kC:SKYU.kC,kD:SKYU.kD,kS:SKYU.kS,kP:SKYU.kP,kE:SKYU.kE,kR:SKYU.kR},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:`varying vec3 d;uniform vec3 uSun,kH,kZ,kG,kC,kD,kS;uniform vec4 kP,kE;uniform float uTime,kR;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
      vec3 earth(vec3 v,vec3 c){float ca=dot(v,kE.xyz);vec3 q=(v-kE.xyz*ca)/kE.w;float r=length(q);if(ca<0.||r>1.6)return c;c+=vec3(.10,.26,.70)*exp(-max(0.,r-1.)*13.)*step(1.,r)*max(dot(q,uSun)+.35,0.);float z=sqrt(max(0.,1.-r*r));vec3 n_=normalize(q-kE.xyz*z);float l=max(dot(n_,uSun),0.);vec3 m=n_*1.7+vec3(3.,5.,1.);float a=fb(m.xy*1.25+m.z*.8),cl=smoothstep(.50,.74,fb(vec2(m.x*1.6+m.z,m.y*3.4)+uTime*.0015));vec3 e=mix(vec3(.012,.060,.20),mix(vec3(.07,.15,.05),vec3(.34,.26,.13),smoothstep(.50,.62,fb(m.zy*3.))),smoothstep(.50,.55,a));e=mix(e,vec3(.80),smoothstep(.80,.92,abs(n_.y)));e=mix(e,vec3(.92),cl*.88);e=e*(l*2.6+.004)+vec3(.16,.42,1.1)*pow(1.-z,2.6)*l*1.5;return mix(c,e,smoothstep(1.,.985,r));}
      // widok z orbity: Ziemia wypełnia dół nieba, z nocną stroną, światłami miast i gwiazdami dookoła
      vec3 orbit(vec3 v){vec3 c=vec3(.0010,.0015,.0028);float ca=dot(v,kE.xyz);vec3 q=(v-kE.xyz*ca)/kE.w;float r=ca>0.?length(q):9.;
        if(r>.99){vec3 a=abs(v);vec2 u=a.y>a.x&&a.y>a.z?v.xz/a.y:a.x>a.z?v.yz/a.x+9.:v.xy/a.z+21.;for(int i=0;i<2;i++){vec2 p=u*(i==0?118.:235.);float s=h(floor(p)+float(i)*7.),k=i==0?.978:.965;c+=mix(vec3(1.,.82,.66),vec3(.7,.85,1.2),h(floor(p)+3.))*step(k,s)*(s-k)/(1.-k)*(i==0?3.2:1.1)*smoothstep(.36,.05,length(fract(p)-.5));}
          float mw=dot(v,normalize(vec3(.35,.72,-.60)));c+=vec3(.030,.034,.045)*exp(-mw*mw*22.)*(.3+1.5*fb(v.xz*5.+v.y*3.));float g=max(dot(v,uSun),0.);c+=vec3(1.,.95,.88)*(pow(g,900.)*3.+pow(g,60.)*.10)+vec3(34.,32.,29.)*smoothstep(.9994,.9998,g);
          if(ca>0.)c+=vec3(.10,.26,.70)*exp(-max(0.,r-1.)*30.)*smoothstep(0.,.3,ca)*max(dot(q,uSun)+.35,0.)*1.1;if(r>1.)return c;}
        float z=sqrt(1.-r*r);vec3 n_=normalize(q-kE.xyz*z),a1=normalize(cross(kE.xyz,vec3(0.,0.,1.))),a2=cross(kE.xyz,a1);vec2 s=vec2(dot(q,a1),dot(q,a2))*asin(r)/max(r,.001)*1.5+vec2(4.3,7.1);float l=dot(n_,uSun),day=smoothstep(-.10,.22,l)*max(l+.10,0.);
        float ld=fb(s*2.7)+.09*(n(s*31.)-.5)+.05*(n(s*83.)-.5),m=smoothstep(.505,.52,ld),wp=fb(s*2.3+11.),cl=smoothstep(.46,.86,fb(s*5.2+vec2(wp*4.2,-wp*2.4)+uTime*.0016)*.80+.34*fb(s*23.+wp*9.));
        vec3 e=mix(mix(vec3(.006,.026,.085),vec3(.012,.075,.12),smoothstep(.46,.505,ld)),mix(vec3(.030,.062,.024),vec3(.20,.145,.080),smoothstep(.40,.66,n(s*5.3+2.)*.7+.4*n(s*19.)))*(.72+.5*n(s*57.)),m);
        float gl=pow(max(dot(reflect(-uSun,n_),-v),0.),22.);e+=vec3(.9,.8,.6)*gl*(1.-m)*.5;e=mix(e,vec3(.62,.66,.72)*(.80+.35*n(s*41.)),cl*.94)*day*1.3;
        e+=vec3(1.,.58,.22)*m*(1.-cl)*smoothstep(.10,-.12,l)*smoothstep(.52,.74,n(s*11.+5.))*smoothstep(.66,.95,n(s*96.))*1.5;
        e+=vec3(.12,.34,.95)*pow(1.-z,2.4)*max(l+.22,0.)*.80+vec3(.65,.24,.07)*smoothstep(.20,.0,abs(l-.02))*.035;return mix(c,e,smoothstep(1.,.997,r));}
      void main(){vec3 v=normalize(d);if(kR>1.5){gl_FragColor=vec4(orbit(v),1.);return;}float y=max(v.y,0.),g=max(dot(v,uSun),0.);vec3 c=mix(kH,kZ,pow(y,.45));c+=kG*(pow(g,6.)*.55+pow(g,90.)*1.3)+kG*28.*kP.z*smoothstep(.9995,.9998,g);if(kP.w>0.&&y>.02){vec2 q=v.xz/(y+.35)*70.;float s=h(floor(q));c+=vec3(.8,.9,1.1)*kP.w*(s-.99)*60.*step(.99,s)*smoothstep(.26,.04,length(fract(q)-.5))*smoothstep(.05,.35,y);if(kE.w>0.){vec2 q2=(v.xz/(y+.35)+3.)*131.;float s2=h(floor(q2)+9.);c+=mix(vec3(1.,.82,.66),vec3(.7,.85,1.2),h(floor(q2)))*kP.w*(s2-.982)*26.*step(.982,s2)*smoothstep(.34,.05,length(fract(q2)-.5));float mw=dot(v,normalize(vec3(.55,.42,-.72)));c+=vec3(.030,.034,.045)*exp(-mw*mw*26.)*(.4+1.2*fb(v.xz*5.+v.y*3.));}}
      if(kE.w>0.)c=earth(v,c);
      vec2 p=v.xz/(y+.14);float k=fb(p*.9+uTime*.004),k2=fb(p*.9+uSun.xz*.12+uTime*.004);float m=smoothstep(kP.x,kP.x+.32,k);vec3 cl=mix(kD,kC,clamp((k-k2)*5.+.45,0.,1.));c=mix(c,cl,m*kP.y*smoothstep(0.,.16,y));
      if(kR>.5){vec2 a=normalize(v.xz);float H=.010+.055*n(a*3.1+7.)+.018*n(a*11.+3.)+.005*n(a*37.),s=n(a*11.+3.)-n(a*11.+3.+uSun.xz*.35);c=mix(c,kS*clamp(.55+s*2.2+.5*n(a*60.+v.y*50.)-.25,kR>1.1?.55:.06,1.4),step(v.y,H));if(v.y<0.)c=kS*.5;gl_FragColor=vec4(c,1.);return;}
      if(kR<-.5){if(v.y<0.)c=kH*.92;gl_FragColor=vec4(c,1.);return;}   // otwarte morze: bez sylwet na horyzoncie
      float ang=atan(v.x,v.z),b=0.;for(int i=0;i<2;i++){float fi=float(i),s=26.+fi*17.,id=floor(ang*s/3.1416+fi*3.7),w=h(vec2(id,fi+2.));float H=.018+.055*w*w+.012*fi;b=max(b,step(v.y,H)*(.55+.45*fi));}c=mix(c,kS,b*.75);if(v.y<0.)c=mix(kS,kH,.25)*.8;
      gl_FragColor=vec4(c,1.);}`}));sk.frustumCulled=false;sk.renderOrder=10;this.scene.add(sk);this.base=new Set(this.scene.children);
    this.build();
  }
  // dopasowanie do mapy: kadr cieni obejmuje jej narożniki widziane od strony słońca
  setMap(sky={}){const k={...SKY0,...sky};for(const n in SKYU)n==='kR'||n==='kV'?SKYU[n].value=k[n]:SKYU[n].value.set(...k[n]);{const e=SKYU.kE.value,l=Math.hypot(e.x,e.y,e.z)||1;e.x/=l;e.y/=l;e.z/=l}U.uSunC.value.set(...SUNCOL);this.skyTop=sky.top;this.fitSun(SUN);U.uGIk.value=B.gs>1?1.6:1;this.cam.far=B.far||(CI.on?430:220);if(this.un)this.un.far.value=this.cam.far;this.cam.updateProjectionMatrix();
    this.winR=B.sw||0;U.uSh2K.value=0;if(!this.sh2){const t=this.sh2=this.mkSh(4);U.uSh2.value=t.depthTexture}if(!this.winR){this.fj=null;if(this.sh2.width>4){this.sh2.dispose();this.sh3?.dispose();this.sh3=null;this.sh2=this.mkSh(4);U.uSh2.value=this.sh2.depthTexture}return}
    // daleka mapa cieni: cała wyspa narysowana raz, potem tylko po dużych zmianach
    const n=this.q.shadow>1024?2048:1024;if(this.sh2.width!==n){this.sh2.dispose();this.sh2=this.mkSh(n);U.uSh2.value=this.sh2.depthTexture;this.sh3?.dispose();this.sh3=null}this.setFar()}
  setFar(){const s=this.sun;this.sunF=s.clone();this.sunF.matrixWorldInverse.copy(s.matrixWorldInverse);this.sunF.matrixWorldAutoUpdate=false;(this.axM||=new THREE.Matrix4()).extractRotation(s.matrixWorld);(this.axQ||=new THREE.Quaternion()).copy(s.quaternion);(this.mF||=new THREE.Matrix4()).copy(U.uShM.value);this.farDirty=true;this.winC=null}
  // kierunek słońca albo księżyca; w ciągu meczu może się powoli zmieniać
  turnSun(d,far){if(!this.winR){this.fitSun(d);return}if(far){this.fitSun(d);this.setFar();return}this.sd.copy(d);U.uSun.value.copy(d);this.axM.lookAt(d,_v1.set(0,0,0),_v2.set(0,1,0));this.axQ.setFromRotationMatrix(this.axM);this.winC=null}
  fitSun(d){(this.sd||=new THREE.Vector3()).copy(d);U.uSun.value.copy(d);const s=this.sun,c=new THREE.Vector3((B.x0+B.x1)/2,1,(B.z0+B.z1)/2),T=this.top=this.skyTop||7.6,D=Math.max(80,Math.hypot(B.x1-B.x0,B.z1-B.z0)*.62+T);s.position.copy(c).addScaledVector(d,D);s.lookAt(c);s.updateMatrixWorld();s.matrixWorldInverse.copy(s.matrixWorld).invert();const b=new THREE.Box3();for(const x of[B.x0,B.x1])for(const z of[B.z0,B.z1])for(const y of[0,T])b.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(s.matrixWorldInverse));s.left=b.min.x;s.right=b.max.x;s.bottom=b.min.y;s.top=b.max.y;s.near=Math.max(.5,-b.max.z-2);s.far=-b.min.z+2;s.updateProjectionMatrix();U.uShM.value.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse);this.shDirty=true}
  mkSh(S){const dt=new THREE.DepthTexture(S,S,THREE.UnsignedIntType);dt.compareFunction=THREE.LessEqualCompare;dt.minFilter=dt.magFilter=THREE.LinearFilter;const t=new THREE.WebGLRenderTarget(S,S,{depthTexture:dt,depthBuffer:true,generateMipmaps:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),r=this.r;r.setRenderTarget(t);r.clear();r.setRenderTarget(null);return t}   // wyczyszczona od razu, bo nieużyta mapa głębi ma dla WebGL zły rodzaj próbnika
  // okno dokładnych cieni wokół gracza, przesuwane co kilkanaście metrów o pełne teksele, żeby krawędzie nie drgały
  shWin(p){const s=this.sun,R=this.winR,S=this.q.shadow,D=B.sd||260,X=_v1.setFromMatrixColumn(this.axM,0),Y=_v2.setFromMatrixColumn(this.axM,1),t=2*R/S,a=Math.round(p.dot(X)/t)*t-p.dot(X),b=Math.round(p.dot(Y)/t)*t-p.dot(Y);s.position.copy(p).addScaledVector(X,a).addScaledVector(Y,b).addScaledVector(this.sd,D);s.quaternion.copy(this.axQ);s.scale.set(1,1,1);s.updateMatrixWorld();s.matrixWorldInverse.copy(s.matrixWorld).invert();s.left=-R;s.right=R;s.top=R;s.bottom=-R;s.near=1;s.far=D*2;s.updateProjectionMatrix();U.uShM.value.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse);(this.winC=this.winC||new THREE.Vector3()).copy(p);this.onWin?.(p,R);this.shDirty=true}
  farShadow(){const s=this.scene,r=this.r,o=s.overrideMaterial;this.farDirty=false;this.fj=null;this.onWin?.(null);s.overrideMaterial=M.depth;this.sunF.layers.mask=10;r.setRenderTarget(this.sh2);r.render(s,this.sunF);s.overrideMaterial=o;U.uShM2.value.copy(this.mF);U.uSh2K.value=1;this.winC=null}
  // w trakcie meczu ta sama mapa powstaje kafelek po kafelku obok starej i podmienia się dopiero gotowa: cała naraz to ponad tysiąc rysowań w jednej klatce
  farStep(){const N=5,r=this.r,s=this.scene;if(this.farDirty){this.farDirty=false;const c=this.sunF.clone();c.matrixWorldInverse.copy(this.sunF.matrixWorldInverse);c.matrixWorldAutoUpdate=false;c.layers.mask=10;this.sh3||=this.mkSh(this.sh2.width);this.fj={i:0,c,m:this.mF.clone(),l:c.left,b:c.bottom,w:(c.right-c.left)/N,h:(c.top-c.bottom)/N};r.setRenderTarget(this.sh3);r.clear()}
    const J=this.fj,c=J.c,t=this.sh3,o=s.overrideMaterial,x=J.i%N,y=J.i/N|0,S=t.width,q=k=>Math.round(k*S/N);{const a=q(x),b=q(x+1),d=q(y),e=q(y+1),W=J.w*N/S,H=J.h*N/S;c.left=J.l+a*W;c.right=J.l+b*W;c.bottom=J.b+d*H;c.top=J.b+e*H;c.updateProjectionMatrix();t.viewport.set(a,d,b-a,e-d)}
    this.onWin?.(null,0,(this.fF||=new THREE.Frustum()).setFromProjectionMatrix((this.fM||=new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)));s.overrideMaterial=M.depth;r.autoClear=false;r.setRenderTarget(t);r.render(s,c);r.autoClear=true;s.overrideMaterial=o;t.viewport.set(0,0,S,S);if(this.winC)this.onWin?.(this.winC,this.winR);
    if(++J.i>=N*N){this.sh3=this.sh2;this.sh2=t;U.uSh2.value=t.depthTexture;U.uShM2.value.copy(J.m);this.fj=null}}
  rt(w,h,o={}){return new THREE.WebGLRenderTarget(Math.max(4,w|0),Math.max(4,h|0),{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false,...o})}
  setQuality(k){const on=QUALITY[k].cine||0;if(on!==CI.on){CI.on=on;for(const r of ALL){const m=r.deref();if(m)m.needsUpdate=true}if(!on){U.uCN.value=0;U.uRfK.value=0}}this.cap=undefined;this.wait=0;this.upT=-99;this.q=QUALITY[k];U.uPk.value=k==='low'?0:1;this.build()}
  build(){
    const q=this.q;const S=q.shadow,mk=()=>{const dt=new THREE.DepthTexture(S,S,THREE.UnsignedIntType);dt.compareFunction=THREE.LessEqualCompare;dt.minFilter=dt.magFilter=THREE.LinearFilter;return new THREE.WebGLRenderTarget(S,S,{depthTexture:dt,depthBuffer:true,generateMipmaps:false,format:THREE.RedFormat,type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter})};this.shRT?.dispose();this.shS?.dispose();this.shRT=mk();this.shS=mk();this.shNew=true;U.uSh.value=this.shRT.depthTexture;U.uShT.value=1/S;
    this.lights[1].visible=q.lights>1;this.shDirty=true;
    const inv={value:new THREE.Matrix4()},cp={value:new THREE.Vector3()},px={value:new THREE.Vector2()};this.un={inv,cp,px,tD:{value:null},tC:{value:null},near:{value:.05},far:{value:this.cam.far},uFr:{value:0}};
    const DEP=`uniform highp sampler2D tD;uniform float near,far;uniform mat4 inv;uniform vec3 cp;float ld(float z){z=z*2.-1.;return 2.*near*far/(far+near-z*(far-near));}vec3 wpos(vec2 u,float z){vec4 p=inv*vec4(u*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}float ign(vec2 p,float f){return fract(52.9829189*fract(dot(p+f*5.588,vec2(.06711056,.00583715))));}`;this.DEP=DEP;
    // AO + smugi światła przez mapę cieni (połowa rozdzielczości)
    this.mAO=pass(`${COMMON}${DEP}uniform vec2 px;uniform float uFr;
      void main(){float z=texture2D(tD,vUv).r;vec3 P=wpos(vUv,z);float d=ld(z);float j=ign(gl_FragCoord.xy,uFr);float ao=1.;
      #if AO>0
      if(d<45.&&z>.62){vec3 X=wpos(vUv+vec2(px.x,0.),texture2D(tD,vUv+vec2(px.x,0.)).r)-P,X2=P-wpos(vUv-vec2(px.x,0.),texture2D(tD,vUv-vec2(px.x,0.)).r),Y=wpos(vUv+vec2(0.,px.y),texture2D(tD,vUv+vec2(0.,px.y)).r)-P,Y2=P-wpos(vUv-vec2(0.,px.y),texture2D(tD,vUv-vec2(0.,px.y)).r);if(dot(X2,X2)<dot(X,X))X=X2;if(dot(Y2,Y2)<dot(Y,Y))Y=Y2;vec3 N=normalize(cross(X,Y));if(dot(N,cp-P)<0.)N=-N;
      float R=.55,sc=clamp(R/d*.9,0.,.16),o=0.;for(int i=0;i<AON;i++){float a=(float(i)+j)*2.39996,r=sqrt((float(i)+.5)/float(AON));vec2 u=vUv+vec2(cos(a),sin(a)*px.y/px.x)*r*sc;vec3 v=wpos(u,texture2D(tD,u).r)-P;float l=length(v)+1e-4;o+=max(0.,dot(N,v/l)-.12)*smoothstep(R*1.6,R*.25,l);}ao=clamp(1.-o/float(AON)*2.3,0.,1.);}
      #endif
      float vo=0.;
      #if VOL>0
      vec3 D=P-cp;float L=min(length(D),42.);D=normalize(D);float st=L/float(VOLN),t=st*j;for(int i=0;i<VOLN;i++){vec3 q=cp+D*t;vec4 s=uShM*vec4(q,1.);vec3 c=s.xyz*.5+.5;float v=texture(uSh,vec3(c.xy,c.z-.001));float dn=.6+.4*sin(q.x*.9+q.y*1.7+sin(q.z*1.1)*1.5);vo+=v*dn;t+=st;}
      float g=dot(D,uSun);vo=vo*st*.0036*(.35+1.5*pow(max(g,0.),5.)+.5*max(g,0.));
      #endif
      gl_FragColor=vec4(ao,vo,d*.01,1.);}`,{...this.un,uGI0:U.uGI0,uGI1:U.uGI1,uGIo:U.uGIo,uGIs:U.uGIs,uSun:U.uSun,uSunC:U.uSunC,uSh:U.uSh,uShM:U.uShM,uShT:U.uShT,uSh2:U.uSh2,uShM2:U.uShM2,uSh2K:U.uSh2K,uGIk:U.uGIk,uDayC:U.uDayC,uNLc:U.uNLc});this.mAO.defines={AO:q.ao,AON:q.ao>1?14:8,VOL:q.vol,VOLN:q.vol>1?22:12};
    this.mVL=q.cine?pass(`${DEP}${CONE}${TILE}${q.cine>1?'#define SUPER\n'+CSHD:''}uniform int uFN;uniform vec4 uFP[4],uFD[4],uFC[4];uniform vec4 uVK;uniform float uTime,uFr;
      float dens(vec3 p){return .72+.28*sin(p.x*.9+uTime*.21+sin(p.z*1.3+uTime*.13)*1.4)*sin(p.y*1.7-uTime*.35+p.z*.7);}
      vec3 beam(vec3 d,float L,float j,vec4 P,vec4 D,vec4 C,float K,int id){vec3 q=cp-P.xyz;float c2=D.w*D.w,dv=dot(d,D.xyz),qv=dot(q,D.xyz),a=dv*dv-c2,b=dv*qv-c2*dot(d,q),c=qv*qv-c2*dot(q,q),h=b*b-a*c,t0=0.,t1=L;
        if(abs(a)<1e-5)return vec3(0.);if(h>0.){h=sqrt(h);float s0=(-b-h)/a,s1=(-b+h)/a;if(s0>s1){float s=s0;s0=s1;s1=s;}if(a<0.){t0=max(t0,s0);t1=min(t1,s1);if(qv+dv*(t0+t1)*.5<0.)return vec3(0.);}else if(dv>0.)t0=max(t0,s1);else t1=min(t1,s0);}else if(a<0.||qv<0.)return vec3(0.);
        float tm=-dot(d,q),e=dot(q,q)-tm*tm,R=P.w;if(e>R*R)return vec3(0.);e=sqrt(R*R-e);t0=max(t0,tm-e);t1=min(t1,tm+e);if(t1<=t0)return vec3(0.);
        float s=0.,st=(t1-t0)/VN;for(float i=0.;i<VN;i++){vec3 p=q+d*(t0+st*(i+j));float l=length(p);vec3 n=p/max(l,.001);float f=smoothstep(D.w,mix(D.w,C.w,.8),dot(n,D.xyz))/(1.+l*l*K)*smoothstep(R,R*.35,l)*smoothstep(.02,.35,l);
#ifdef SUPER
        if(id>=0&&f>.0004)f*=coneSh(id,p+P.xyz,j);
#endif
        s+=f*dens(p+P.xyz)*(.5+1.9*pow(max(-dot(n,d),0.),4.));}return C.rgb*s*st;}
      void main(){float z=texture2D(tD,vUv).r;vec3 D=wpos(vUv,z)-cp;float L=z<.62?0.:min(length(D),90.);D=normalize(D);float j=ign(gl_FragCoord.xy,uFr);vec3 s=vec3(0.);uint mk=tileAt(gl_FragCoord.xy,2.);if(mk!=0u)for(int i=0;i<${NC};i++){if(i>=uCN)break;if((mk>>uint(i)&1u)==0u||uCD[i].w<.3)continue;s+=beam(D,L,j,uCP[i],uCD[i],uCC[i],.05,i)*(uCD[i].w>.9?uVK.z:uVK.x);}for(int i=0;i<4;i++){if(i>=uFN)break;s+=beam(D,L,j,uFP[i],uFD[i],uFC[i],.021,-1)*(i==0?uVK.y:uVK.x*.6);}gl_FragColor=vec4(s,1.);}`,{...this.un,uCN:U.uCN,uCP:U.uCP,uCD:U.uCD,uCC:U.uCC,uTl:U.uTl,uTS:U.uTS,uCSh:U.uCSh,uCM:U.uCM,uCS:U.uCS,uFN:U.uFN,uFP:U.uFP,uFD:U.uFD,uFC:U.uFC,uTime:U.uTime,uVK:{value:new THREE.Vector4(.05,.02,0,0)}}):null;if(this.mVL)this.mVL.defines={VN:q.cine>1?'12.':'8.'};
    this.mBl=pass(`uniform sampler2D tC;uniform vec2 dir;void main(){vec4 c=texture2D(tC,vUv);vec2 s=c.rg*.28;float w=.28;for(int i=1;i<4;i++)for(int k=-1;k<2;k+=2){vec4 a=texture2D(tC,vUv+dir*float(i*k)*1.35);float g=.18/float(i)*smoothstep(.06,.0,abs(a.b-c.b)/(c.b+.01)*.4);s+=a.rg*g;w+=g;}gl_FragColor=vec4(s/w,c.b,1.);}`,{tC:{value:null},dir:{value:new THREE.Vector2()}});
    this.mDn=pass(`uniform sampler2D tC;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);c+=texture2D(tC,vUv+px*vec2(-1.,-1.)).rgb;c+=texture2D(tC,vUv+px*vec2(1.,-1.)).rgb;c+=texture2D(tC,vUv+px*vec2(-1.,1.)).rgb;c+=texture2D(tC,vUv+px).rgb;c*=.25;c=min(c,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*1.6,l);}gl_FragColor=vec4(c,1.);}`,{tC:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
    this.mUp=pass(`uniform sampler2D tC,tB;uniform vec2 px;void main(){vec3 c=texture2D(tC,vUv).rgb*4.;for(int i=-1;i<2;i+=2)for(int k=-1;k<2;k+=2)c+=texture2D(tC,vUv+px*vec2(float(i),float(k))).rgb*2.;gl_FragColor=vec4(texture2D(tB,vUv).rgb+c/12.,1.);}`,{tC:{value:null},tB:{value:null},px:{value:new THREE.Vector2()}});
    this.mCo=pass(`${DEP}uniform sampler2D tC,tAO,tB,tH;
      #if CINE>0
      uniform sampler2D tVL,tSt;uniform vec4 cK;uniform vec3 cG;
      vec3 acesF(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      #endif
      uniform mat4 pvp,cvp;uniform vec3 uSunC;uniform vec4 kF,kL;uniform float kV,uFr,mb,foc,focD,hurt,flash,uT,expo;uniform vec2 px;
      vec3 aces(vec3 x){x*=.92;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){float z=texture2D(tD,vUv).r;float d=ld(z);vec3 P=wpos(vUv,z);float j=ign(gl_FragCoord.xy,uFr);vec3 c;
      #if MB>0
      float own=texture2D(tC,vUv).a;vec2 v=vec2(0.);if(z>.62&&own>.75){vec4 q=pvp*vec4(P,1.),q0=cvp*vec4(P,1.);v=(q0.xy/q0.w-q.xy/q.w)*.5*mb;float l=length(v);v*=min(1.,.035/max(l,1e-5));}
      c=texture2D(tC,vUv).rgb;if(dot(v,v)>2e-6){float w=1.;for(int i=0;i<5;i++){vec2 u=vUv-v*((float(i)+j)/5.-.5);if(texture2D(tD,u).r>.62){c+=texture2D(tC,u).rgb;w+=1.;}}c/=w;}
      #else
      c=texture2D(tC,vUv).rgb;
      #endif
      #if DOF>0
      // broń ma ścieśnioną głębię, więc odległość odtwarzam osobno: tył przy oku się rozmywa, celownik zostaje ostry
      float coc=0.;if(foc>.01){coc=z>.62?clamp(abs(d-focD)/max(focD,2.)-.35,0.,1.)*.55*foc:smoothstep(.20,.075,.1/(2.0005-z/.03))*.90*foc;coc*=smoothstep(.02,.09,length((vUv-.5)*vec2(px.y/px.x,1.)));if(coc>.01){vec3 s=vec3(0.);float w=0.;for(int i=0;i<9;i++){float a=(float(i)+j)*2.39996,r=sqrt((float(i)+.5)/9.)*coc*.011;vec2 u=vUv+vec2(cos(a)*px.y/px.x*0.+cos(a),sin(a)*px.x/px.y*0.+sin(a)*px.y/px.x)*r;s+=texture2D(tC,u).rgb;w+=1.;}c=mix(c,s/w,min(1.,coc*3.));}}
      #endif
      #if AOV>0
      vec3 a=texture2D(tAO,vUv).rgb;if(z>.62)c*=mix(1.,a.r,.9);
      #endif
      // mgła zależna od odległości i wysokości
      #if CINE>0
      if(z>.62){vec3 D=normalize(P-cp);float hz=exp(-max(0.,D.y)*5.),sky=step(.99999,z),f=1.-exp(-max(0.,d-5.+2.6*cK.w)*.001*kF.w*cK.x*exp(-max(0.,P.y-2.)*.012));c=mix(c,kF.rgb*(.5+.35*max(0.,D.y+.3))*(1.+.3*cK.w)+cG*hz,mix(min(f,.985),max(hz*cK.y,.96*cK.w),sky));}c+=texture2D(tVL,vUv).rgb;
      #if CINE>1
      // poziome smugi na najjaśniejszych światłach, jak w obiektywie filmowym
      {vec3 s=vec3(0.);for(int i=-6;i<7;i++){float t=float(i)+j-.5;s+=texture2D(tSt,vUv+vec2(t*.017,0.)).rgb*exp(-t*t*.055);}c+=s*vec3(.30,.55,1.)*.010;}
      #endif
      #else
      if(z>.62){float sw=smoothstep(2.,12.,kF.w),f=1.-exp(-max(0.,d-6.*(1.-.6*sw))*.0015*kF.w*exp(-max(0.,P.y-1.)*mix(.05,.012,sw)));vec3 D=normalize(P-cp);c=mix(c,kF.rgb*(.45+.35*max(0.,D.y+.3))*(1.+.35*sw),min(f,mix(.7,.985,sw))*(z>.99999?sw*.96:1.)*mix(FOGK,1.,sw));}
      #endif
      // mgła przy ziemi: całka gęstości malejącej z wysokością, w płatach, które wolno płyną
      if(kL.x>0.&&z>.62){vec3 R=P-cp;float L=min(length(R),150.);vec3 D=normalize(R);float y0=cp.y-kL.z,y1=y0+D.y*L,H=kL.y,dy=y1-y0,s=abs(dy)>.03?H*(exp(-max(y0,0.)/H)-exp(-max(y1,0.)/H))/dy*L:exp(-max(y0,0.)/H)*L;vec2 q=cp.xz+D.xz*min(L,26.);float n=.72+.28*sin(q.x*.13+uT*.07)*sin(q.y*.11-uT*.05+q.x*.05),g_=1.-exp(-max(0.,s-1.2)*kL.x*n);c=mix(c,kF.rgb*(.62+.30*max(0.,D.y+.3)),min(g_,.93));}
      #if AOV>0
      c+=a.g*uSunC*(kF.w>0.?kV:0.);
      #endif
      #if BLOOM>0
      c+=texture2D(tB,vUv).rgb*.055;
      #endif
      #if CINE>0
      // filmowe kolory: krzywa ACES, chłodne cienie, ciepłe światła, mocniejszy kontrast i winieta
      c=acesF(c*expo*cK.z);c=pow(c,vec3(1./2.2));{float l=dot(c,vec3(.3,.59,.11));c=mix(c,c*c*(3.-2.*c),.34);c=max(mix(vec3(l),c,1.10),0.);c*=mix(vec3(.80,.985,1.20),vec3(1.),smoothstep(.0,.42,l));c+=vec3(-.004,.002,.013)*(1.-smoothstep(.0,.30,l));c*=mix(vec3(1.),vec3(1.085,1.0,.865),smoothstep(.40,.92,l));}
      vec2 q=vUv-.5;float vg=dot(q,q);c*=1.-smoothstep(.20,.82,length(q*vec2(1.12,1.)))*.62;
      #else
      float lu=dot(c,vec3(.2126,.7152,.0722));c=aces(c*expo);
      c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.17),0.);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);c*=mix(vec3(.965,1.0,1.045),vec3(1.03,1.0,.955),smoothstep(.15,.75,lu));
      vec2 q=vUv-.5;float vg=dot(q,q);c*=1.-vg*.62;
      #endif
      c=mix(c,vec3(.42,.02,.015),clamp(hurt*(vg*2.4-.15),0.,.75));c=mix(c,vec3(dot(c,vec3(.33))),clamp(hurt*.5,0.,.6));c+=flash;float oa=texture2D(tC,vUv).a;gl_FragColor=vec4(c,oa>.95?1.:oa>.75?.86:.5);}`,
      {...this.un,tC:{value:null},tAO:{value:null},tB:{value:null},tH:{value:null},pvp:{value:new THREE.Matrix4()},cvp:{value:new THREE.Matrix4()},uSunC:U.uSunC,kF:SKYU.kF,kL:SKYU.kL,kV:SKYU.kV,mb:{value:0},foc:{value:0},focD:{value:8},hurt:{value:0},flash:{value:0},uT:U.uTime,expo:{value:1.28},tVL:{value:null},tSt:{value:null},cK:{value:new THREE.Vector4(1,.5,1.1,0)},cG:{value:new THREE.Vector3()}});
    this.mCo.defines={MB:1,DOF:q.dof,AOV:q.ao||q.vol?1:0,BLOOM:q.bloom,FOGK:'1.',CINE:q.cine||0};
    // TAA: reprojekcja historii po głębi, przycinanie do sąsiedztwa, filtr Catmull-Rom
    this.mTa=pass(`${DEP}uniform sampler2D tC,tH;uniform mat4 pvp,cvp;uniform vec2 px,hp,jt;uniform float rst;
      vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rg(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
      vec3 hist(vec2 u){vec2 s=1./hp,p=u*s,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,t0=(c-1.)*hp,t3=(c+2.)*hp,t12=(c+w2/w12)*hp;
        vec4 r=vec4(texture2D(tH,vec2(t12.x,t0.y)).rgb,1.)*(w12.x*w0.y)+vec4(texture2D(tH,vec2(t0.x,t12.y)).rgb,1.)*(w0.x*w12.y)+vec4(texture2D(tH,t12).rgb,1.)*(w12.x*w12.y)+vec4(texture2D(tH,vec2(t3.x,t12.y)).rgb,1.)*(w3.x*w12.y)+vec4(texture2D(tH,vec2(t12.x,t3.y)).rgb,1.)*(w12.x*w3.y);return max(r.rgb/r.a,0.);}
      void main(){vec2 su=vUv-jt*px,tc=(floor(su/px)+.5)*px,ds=(su-tc)/px;vec4 c0=texture2D(tC,tc);vec3 bl=texture2D(tC,su).rgb,c=c0.rgb,k=yc(c),m=k,q=k*k;float z=texture2D(tD,tc).r,oa=c0.a,wt=exp(-dot(ds,ds)*2.6);vec2 b=vec2(0.);bool mo=oa>.75&&oa<.95;
        for(int i=0;i<TN;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):i==3?vec2(0.,-1.):i==4?vec2(1.,1.):i==5?vec2(-1.,1.):i==6?vec2(1.,-1.):vec2(-1.,-1.);vec4 s_=texture2D(tC,tc+o*px);vec3 v=yc(s_.rgb);if(s_.a>.75&&s_.a<.95)mo=true;m+=v;q+=v*v;if(i<4){float e=texture2D(tD,tc+o*px).r;if(e<z){z=e;b=o*px;}}}
        float n=float(TN+1);m/=n;vec3 sd=sqrt(max(q/n-m*m,0.));vec2 u=vUv;bool vm=z<.62||oa<.75;if(vm)mo=false;if(!vm){vec3 P=wpos(tc+b,z);vec4 A=cvp*vec4(P,1.),B=pvp*vec4(P,1.);u+=(B.xy/B.w-A.xy/A.w)*.5;}
        if(vm)k=yc(bl);float a=vm?.24:.13*wt;float mv=length((u-vUv)/hp);a=mix(a,.20,clamp(mv*.03,0.,1.));if(rst>.5||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){gl_FragColor=vec4(bl,1.);return;}
        vec3 h=yc(hist(u)),r=sd*1.15+.003,d=(h-m)/r;float l=max(abs(d.x),max(abs(d.y),abs(d.z)));if(l>1.)h=m+(h-m)/l;/* odrzucona historia: gładki obraz z bieżącej klatki zamiast schodków */float w_=mo?.24+.56*smoothstep(1.,2.2,l):vm?0.:.38*smoothstep(1.6,5.,l);if(w_>a){k=yc(bl);a=w_;}gl_FragColor=vec4(rg(mix(h,k,a)),1.);}`,{...this.un,tC:{value:null},tH:{value:null},pvp:{value:new THREE.Matrix4()},cvp:{value:new THREE.Matrix4()},rst:{value:1},px:this.un.px,hp:{value:new THREE.Vector2()},jt:{value:new THREE.Vector2()}});this.mTa.defines={TN:q.taa>1?8:4};
    // wyostrzanie zależne od kontrastu + ziarno filmowe już w rozdzielczości ekranu
    this.mFx=pass(`uniform sampler2D tC;uniform vec2 px;uniform float sh,uFr,gr;void main(){vec3 e=texture2D(tC,vUv).rgb,b=texture2D(tC,vUv+vec2(0.,px.y)).rgb,d=texture2D(tC,vUv-vec2(px.x,0.)).rgb,f=texture2D(tC,vUv+vec2(px.x,0.)).rgb,h=texture2D(tC,vUv-vec2(0.,px.y)).rgb;vec3 mn=min(e,min(min(b,d),min(f,h))),mx=max(e,max(max(b,d),max(f,h)));vec3 A=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.));float w=-min(A.g,min(A.r+.1,A.b+.1))*sh;vec3 c=(e+(b+d+f+h)*w)/(1.+4.*w);
      float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*7.13,vec2(.06711056,.00583715))));c=clamp(c,0.,1.);gl_FragColor=vec4(c+(g-.5)*(gr>.03?gr*(1.-.6*dot(c,vec3(.33))):.020),1.);}`,{tC:{value:null},px:{value:new THREE.Vector2()},sh:{value:.17},gr:{value:q.cine?.042:0},uFr:this.un.uFr});
    this.size(true);
  }
  size(force){
    const c=this.r.domElement;if(!this.ro){this.box=[c.clientWidth||innerWidth,c.clientHeight||innerHeight];this.ro=new ResizeObserver(()=>{this.box=[c.clientWidth||innerWidth,c.clientHeight||innerHeight]});this.ro.observe(c)}const[w,h]=this.box,q=this.q,pr=Math.min(devicePixelRatio||1,q.maxPR)*q.scale*q.rs*this.dyn;if(!force&&this.w===w&&this.h===h&&Math.abs(this.pr-pr)<.02)return;this.w=w;this.h=h;this.pr=pr;
    this.r.setPixelRatio(1);this.r.setSize(Math.round(w*Math.min(devicePixelRatio||1,q.maxPR)*q.scale),Math.round(h*Math.min(devicePixelRatio||1,q.maxPR)*q.scale),false);
    const W=Math.max(64,Math.round(w*pr)),H=Math.max(64,Math.round(h*pr));this.W=W;this.H=H;for(const k of['main','ao','ao2','ldr','h0','h1','vl'])this[k]?.dispose();const cw=this.r.domElement.width,ch=this.r.domElement.height;this.cw=cw;this.ch=ch;this.h0=this.rt(cw,ch);this.h1=this.rt(cw,ch);this.rst=1;this.bl?.forEach(b=>b.dispose());
    const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);this.main=this.rt(W,H,{depthBuffer:true,depthTexture:dt});this.un.tD.value=dt;this.ao=this.rt(W/2,H/2);this.ao2=this.rt(W/2,H/2);this.ldr=this.rt(W,H,{type:THREE.UnsignedByteType});this.bl=[];let x=W/2,y=H/2;for(let i=0;i<5;i++){this.bl.push(this.rt(x,y));x/=2;y/=2}this.bu=this.bl.slice(0,4).map(b=>this.rt(b.width,b.height));this.bl.push(...this.bu);
    if(q.cine)this.vl=this.rt(W/2,H/2);this.cine?.size(W,H);this.un.px.value.set(1/W,1/H);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  }
  // Dynamiczna rozdzielczość: utrzymuje płynność podczas dużych zniszczeń
  // Gdy klatki trwają za długo, najpierw ustala winnego. Procesor zajęty przez większość klatki: mniejsza rozdzielczość nic nie da,
  // więc rosną oszczędności na postaciach i cieniach (eco 0-2). W pozostałych przypadkach maleje rozdzielczość.
  tune(dt,on){this.ft=damp(this.ft,dt*1000,1.2,dt);const big=this.crowd>30;if(!on)this.eco=0;this.lodK=(big?.8:1)*(1-.22*(this.eco||0));this.shE=Math.max(this.q.shadowEvery,big&&this.q.taa<3&&this.q.shadow<4096?2:1)+(this.eco||0);
    // Każda zmiana rozdzielczości to szarpnięcie, więc w górę idziemy ostrożnie: nie w lunecie, bo tam jest lżej, i nie wyżej niż poziom,
    // przy którym karta ostatnio nie nadążała. Po każdej nieudanej próbie następna czeka dwa razy dłużej.
    this.tt=(this.tt||0)+dt;if(this.calm)this.calmT=this.tt;const rest=this.tt-(this.calmT??-9)>2.5;
    if(!on)return;this.at=(this.at||0)+dt;if(this.at<1)return;this.at=0;const o=this.dyn,slow=this.ft>(this.q.cine?18.4:21),cpu=this.cpu>this.ft*.62;if(slow){if(!cpu||this.ft>40){if(this.tt-(this.upT??-99)<20)this.wait=Math.min(300,(this.wait||30)*2);this.cap=this.dyn-.05;this.capT=this.tt+(this.wait||30)}if(cpu&&(this.eco||0)<2)this.eco=(this.eco||0)+1;else if(!cpu||this.ft>40)this.dyn=clamp(this.dyn-(this.ft>33?.2:.1),.5,1);this.up=0}else if(rest&&this.ft<17.8&&(this.up=(this.up||0)+1)>4){if(this.dyn<1&&(this.dyn+.1<=(this.cap??1)+1e-6||this.tt>(this.capT||0))){this.dyn=clamp(this.dyn+.1,.5,1);this.upT=this.tt;this.up=0}else if(this.eco&&this.up>10){this.eco--;this.up=0}}if(o!==this.dyn)this.size()}
  // wszystkie programy pod ekranem ładowania: scena, cienie każdego rodzaju brył i przebiegi obrazu; potem jedna klatka ściśnięta do kilku pikseli, żeby sterownik miał też gotowe tekstury i bufory
  async warm(ex=[]){const r=this.r,s=this.scene,c=this.cam,X=new THREE.Group(),Y=new THREE.Group(),g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),
      h=g.clone().setAttribute('color',new THREE.BufferAttribute(new Float32Array(12),4)),add=(m,k)=>{const n=k&15,G=k&16?h:g,o=n===4?new THREE.SkinnedMesh(G,m):n===8?new THREE.BatchedMesh(1,3,3,m):n?new THREE.InstancedMesh(G,m,1):new THREE.Mesh(G,m);if(n===3)o.setColorAt(0,new THREE.Color());if(n===8){o.addGeometry(G);o.addInstance(0)}X.add(o)};
    for(const k of[0,1,3,4,8,24])add(variant(M.depth,k),k);if(M.zdepth){add(M.zdepth,1);add(M.zom,1)}const vh=this.vh_||=vehMat();for(const[m,...L]of[[M.world,0,1,16,24],[M.chunk,3,17],[vh,0,16],...ex])for(const k of L)add(variant(m,k),k);for(const m of[this.mVL,this.mAO,this.mBl,this.mDn,this.mUp,this.mCo,this.mTa,this.mFx])if(m)Y.add(new THREE.Mesh(this.tri.geometry,m));
    r.setRenderTarget(this.main);const par=r.getContext().getExtension('KHR_parallel_shader_compile'),go=(a,t)=>par?r.compileAsync(a,c,t):r.compile(a,c,t);
    await Promise.race([Promise.all([go(s,null),go(X,s),go(Y,this.fs)]),new Promise(f=>setTimeout(f,9000))]);
    const V=[],t=this.main,sh=this.shS,vp=[t.viewport.clone(),sh.viewport.clone()],om=s.overrideMaterial,lm=c.layers.mask,sm=this.sun.layers.mask;s.traverse(o=>{if(!o.isLight&&(!o.visible||o.frustumCulled)){V.push(o,o.visible,o.frustumCulled);o.visible=true;o.frustumCulled=false}});
    try{for(const q of[this.shS,this.shRT]){r.setRenderTarget(q);r.clear()}c.layers.mask=-1;s.updateMatrixWorld();t.viewport.set(0,0,4,4);sh.viewport.set(0,0,4,4);r.setRenderTarget(t);r.render(s,c);s.overrideMaterial=M.depth;this.sun.layers.mask=30;r.setRenderTarget(sh);r.render(s,this.sun)}
    finally{t.viewport.copy(vp[0]);sh.viewport.copy(vp[1]);this.shDirty=true;s.overrideMaterial=om;c.layers.mask=lm;this.sun.layers.mask=sm;for(let i=0;i<V.length;i+=3){V[i].visible=V[i+1];V[i].frustumCulled=V[i+2]}r.setRenderTarget(null);X.traverse(o=>o.dispose?.());g.dispose();h.dispose()}}
  // programy pojedynczych brył z wyprzedzeniem: [siatka, materiał]
  async prep(L){const X=new THREE.Group();for(const[g,m]of L)if(g&&m)X.add(new THREE.Mesh(g,m));this.r.setRenderTarget(this.main);try{const r=this.r;if(r.getContext().getExtension('KHR_parallel_shader_compile'))await Promise.race([r.compileAsync(X,this.cam,this.scene),new Promise(f=>setTimeout(f,6000))]);else r.compile(X,this.cam,this.scene)}catch(e){}this.r.setRenderTarget(null)}
  q2(m,t){this.tri.material=m;this.r.setRenderTarget(t);this.r.render(this.fs,this.oc)}
  // all = przerysuj też nieruchome bryły; potem kopia głębi i na nią ruchome
  shadow(all){const s=this.scene,r=this.r,p=r.properties,gl=r.getContext(),S=this.q.shadow,o=s.overrideMaterial;s.overrideMaterial=M.depth;
    if(all){if(this.cine)this.cine.top=1;this.sun.layers.mask=10;r.setRenderTarget(this.shS);r.render(s,this.sun);this.shDirty=false}
    if(this.shNew){r.setRenderTarget(this.shRT);r.clear();this.shNew=false}
    r.setRenderTarget(this.shRT);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,p.get(this.shS).__webglFramebuffer);gl.blitFramebuffer(0,0,S,S,0,0,S,S,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,p.get(this.shRT).__webglFramebuffer);
    this.sun.layers.mask=20;r.autoClear=false;r.render(s,this.sun);this.zsh?.(this.sun);r.autoClear=true;s.overrideMaterial=o}
  render(dt,moving){
    this.size();this.fr++;U.tick=(U.tick||0)+1;const r=this.r,q=this.q,c=this.cam,u=this.un;r.info.reset();U.uTime.value+=dt;
    this.scene.updateMatrixWorld();c.updateMatrixWorld();if(this.winR){const p=_v3.setFromMatrixPosition(c.matrixWorld);p.y=Math.min(p.y,60);if(this.farDirty&&this.fr!==2&&U.uSh2K.value<.5)this.farShadow();if(!this.winC||p.distanceTo(this.winC)>this.winR*.2){this.shWin(p);this.shadow(true);this.shT=U.tick;this.shSoon=this.shMove=false}}const ago=U.tick-(this.shT||-99);if(this.shNew||this.fr<3&&this.shDirty||this.shDirty&&ago>=q.shFull*(1+(this.eco||0)+(this.crowd>24?1:0))||(this.shSoon||this.shMove)&&ago>=10){this.shadow(true);this.shT=U.tick;this.shSoon=this.shMove=false}else{if(moving&&this.fr%(this.shE||q.shadowEvery)===0)this.shadow(false);if(this.winR&&(this.farDirty||this.fj)&&U.uSh2K.value>.5&&this.fr>3)this.farStep()}
    this.vp=this.vp||new THREE.Matrix4();this.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    // drgania podpikselowe (Halton 2,3) dla TAA
    const J=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=i/b|0}return r},ji=this.fr%16+1,P=c.projectionMatrix.elements,p8=P[8],p9=P[9],jx=J(ji,2)-.5,jy=J(ji,3)-.5;P[8]+=jx*2/this.W;P[9]+=jy*2/this.H;this.mTa.uniforms.jt.value.set(jx,jy);U.uFr.value=this.fr%64;
    this.curVP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);u.inv.value.copy(this.curVP).invert();u.cp.value.setFromMatrixPosition(c.matrixWorld);u.uFr.value=this.fr%64;
    const cn=q.cine&&this.cine;if(cn)cn.pre(c,dt);r.setRenderTarget(this.main);r.render(this.scene,c);P[8]=p8;P[9]=p9;if(cn)this.q2(this.mVL,this.vl);
    if(q.ao||q.vol){this.q2(this.mAO,this.ao);const b=this.mBl.uniforms;b.tC.value=this.ao.texture;b.dir.value.set(1/this.ao.width,0);this.q2(this.mBl,this.ao2);b.tC.value=this.ao2.texture;b.dir.value.set(0,1/this.ao.height);this.q2(this.mBl,this.ao)}
    if(q.bloom){const d=this.mDn.uniforms,p=this.mUp.uniforms;let s=this.main;const nb=q.taa>1?5:4;for(let i=0;i<nb;i++){const t=this.bl[i];d.tC.value=s.texture;d.px.value.set(.5/s.width,.5/s.height).multiplyScalar(i?2:1);d.th.value=i?0:q.cine?2.3:1.7;this.q2(this.mDn,t);s=t}for(let i=nb-2;i>=0;i--){p.tC.value=s.texture;p.tB.value=this.bl[i].texture;p.px.value.set(1/s.width,1/s.height);this.q2(this.mUp,this.bu[i]);s=this.bu[i]}this.mCo.uniforms.tB.value=s.texture}
    const o=this.mCo.uniforms;if(q.cine){o.tVL.value=this.vl.texture;o.tSt.value=this.bl[2].texture}o.tC.value=this.main.texture;o.tAO.value=this.ao.texture;if(this.fr<3){this.prevVP.copy(this.vp);this.rst=1}o.pvp.value.copy(this.prevVP);o.cvp.value.copy(this.vp);o.mb.value=(this.fxs.mb+CX.mb)*clamp(.016/Math.max(dt,.004),.3,1.2)*.30;o.foc.value=this.fxs.dof*this.focus;o.focD.value=this.focusD;o.hurt.value=this.hurt;o.expo.value=this.expo||1.28;U.uEx.value=o.expo.value/(this.rimK||1);o.flash.value=this.flash;
    this.q2(this.mCo,this.ldr);const T=this.mTa.uniforms;T.tC.value=this.ldr.texture;T.tH.value=this.h0.texture;T.pvp.value.copy(this.prevVP);T.cvp.value.copy(this.vp);T.rst.value=this.rst;T.hp.value.set(1/this.cw,1/this.ch);this.q2(this.mTa,this.h1);this.rst=0;this.mFx.uniforms.tC.value=this.h1.texture;[this.h0,this.h1]=[this.h1,this.h0];this.mFx.uniforms.px.value.set(1/this.cw,1/this.ch);if(this.post?.on)this.post.draw(this);else this.q2(this.mFx,null);this.prevVP.copy(this.vp);
  }
}
