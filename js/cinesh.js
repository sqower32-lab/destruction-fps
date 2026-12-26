// Poziom Ultra, część w shaderach: mokra jezdnia z odbiciami, pęknięcia asfaltu, krople, światło latarni i reflektorów, brud na karoserii.
// Ten plik niczego nie importuje z gry, więc renderer może go dołączyć do swoich materiałów.
import * as THREE from 'three';
export const NC=16,NS=6;   // tyle stożków światła naraz liczy się w pikselach
export const CI={on:0};   // 1 = Ultra, 2 = Super Ultra
const v4=n=>({value:Array.from({length:n},()=>new THREE.Vector4())}),px=(...c)=>{const t=new THREE.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t};
export const BLACK=px(0,0,0,255);
export const CU={uRf:{value:BLACK},uRfM:{value:new THREE.Matrix4()},uRfK:{value:0},uRfY:{value:0},uTop:{value:px(255,255,255,255)},uTopM:{value:new THREE.Vector4(0,0,0,0)},uTopH:{value:new THREE.Vector2(0,1)},uRoad:{value:BLACK},uDirt:{value:BLACK},uRain:{value:0},uCN:{value:0},uCP:v4(NC),uCD:v4(NC),uCC:v4(NC),
  // które stożki widać w danym kafelku ekranu; piksel liczy tylko swoje
  uTl:{value:null},uTS:{value:new THREE.Vector2()},
  // cienie stożków (atlas 3 na 2), otoczenie do odbić w lakierze i szkle, wysokości cegieł i asfaltu
  uCSh:{value:null},uCM:{value:Array.from({length:NS},()=>new THREE.Matrix4())},uCS:v4(NC),uEnv:{value:null},uEnK:{value:0},uHt:{value:null}};
export const TX=24,TY=14;
{const t=new THREE.DataTexture(new Uint16Array(TX*TY).fill(65535),TX,TY,THREE.RedIntegerFormat,THREE.UnsignedShortType);t.internalFormat='R16UI';t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;CU.uTl.value=t}
export const TILE=`uniform highp usampler2D uTl;uniform vec2 uTS;uint tileAt(vec2 f,float k){return texelFetch(uTl,ivec2(min(f*uTS*k,vec2(${TX-1}.,${TY-1}.))),0).r;}
`;
// cień stożka: cztery próbki obrócone szumem, wygładza je TAA
export const CSHD=`uniform highp sampler2DShadow uCSh;uniform highp mat4 uCM[${NS}];uniform vec4 uCS[${NC}];
float coneSh(int i,vec3 p,float j){float t=uCS[i].x;if(t<0.)return 1.;vec4 q=uCM[int(t+.5)]*vec4(p,1.);if(q.w<=0.)return 1.;vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c.xy,vec2(.002)))||any(greaterThan(c.xy,vec2(.998))))return 1.;vec2 o=vec2(mod(t,3.),floor(t/3.+.001));float a=j*6.2832,s=0.;for(int k=0;k<4;k++){float b=a+float(k)*1.571;vec2 u=clamp(c.xy+vec2(cos(b),sin(b))*(.0011+.0011*float(k)),.002,.998);s+=texture(uCSh,vec3((o+u)/vec2(3.,2.),c.z-.0009));}return mix(1.,s*.25,uCS[i].y);}
`;
// stożki: pozycja i zasięg, kierunek i cosinus brzegu, barwa i cosinus środka
export const CONE=`uniform int uCN;uniform vec4 uCP[${NC}],uCD[${NC}],uCC[${NC}];
vec3 coneAt(int i,vec3 p,out vec3 l){vec3 q=uCP[i].xyz-p;float d=length(q);l=q/max(d,.001);float s=smoothstep(uCD[i].w,uCC[i].w,-dot(l,uCD[i].xyz));return uCC[i].rgb*s*smoothstep(uCP[i].w,uCP[i].w*.55,d)/(1.+d*d*.05);}`;
// mapa dachów widzianych z góry: gdzie pada deszcz, a gdzie jest sucho
export const TOPS=`uniform highp sampler2D uTop;uniform vec4 uTopM;uniform vec2 uTopH;
float topY(vec2 p){vec2 u=(p-uTopM.xy)*uTopM.zw;if(uTopM.z==0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return -.5;return uTopH.x-textureLod(uTop,u,0.).r*uTopH.y;}
float openAt(vec3 p){return step(topY(p.xz),p.y+.30);}`;
export const PARS=()=>`#define CINE
${CONE}
${TOPS}
${TILE}
${CI.on>1?'#define SUPER\n'+CSHD+'uniform samplerCube uEnv;uniform float uEnK;':''}
uniform float uRain;
float openSoft(vec3 p,float j){float a=j*6.2832,s=0.;for(int i=0;i<4;i++){float b=a+float(i)*1.571,r=.12+.16*float(i);s+=openAt(p+vec3(cos(b)*r,0.,sin(b)*r));}return s*.25;}
`;
export const WPARS=()=>`#define RFN ${CI.on>1?9:5}
${CI.on>1?POMP:''}uniform sampler2D uRf,uRoad;uniform mat4 uRfM;uniform float uRfK,uRfY,uTime;
vec2 hs2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
// kręgi po kroplach: pierścień rosnący w losowym miejscu komórki
vec2 rip1(vec2 p,float t){vec2 i=floor(p),r=hs2(i),f=fract(p)-.5-(r-.5)*.5;float q=fract(t+r.x*7.),l=length(f)+1e-4,R=q*.46;return f/l*sin((l-R)*46.)*smoothstep(.10,.0,abs(l-R))*(1.-q)*(1.-q);}
vec2 rip(vec2 p,float t){return rip1(p*2.1,t*1.1)+rip1(p*3.3+7.3,t*1.4)*.8+rip1(p*5.1+3.1,t*1.7)*.55;}
vec3 wetN_=vec3(0.,1.,0.);float pud_=0.;
`;
// powierzchnie świata: jak dotychczas makrozróżnicowanie i brud, a na wierzchu pęknięcia, łaty, wilgoć i kałuże
export const SURF=`{
#ifdef SUPER
AO_*=mix(1.,.42+.58*smoothstep(.0,.75,pomH_),pomK_);
#endif
vec3 g_=inverseTransformDirection(vNormalG_,viewMatrix);float mv=texture(uA,vec3(vWP.xz*.073+vWP.y*vec2(.061,.047),0.)).g;float m1=smoothstep(.06,.30,mv);diffuseColor.rgb*=mix(.86,1.20,m1);roughnessFactor=clamp(roughnessFactor*mix(1.10,.86,m1),.07,1.);
if(abs(g_.y)<.6){float h=mod(vWP.y+.004,3.5);float f=smoothstep(0.,.55,h+(m1-.5)*.35);diffuseColor.rgb*=mix(vec3(.62,.56,.49),vec3(1.),f);AO_*=mix(.74,1.,smoothstep(0.,.28,h))*mix(.86,1.,smoothstep(3.22,2.86,h));
 // zacieki i pas rozbryzgów na mokrych ścianach zewnętrznych
 if(uWet>0.){float o_=openAt(vWP+g_*.45);vec2 s_=vec2(dot(vWP.xz,vec2(g_.z,-g_.x)),vWP.y);float k_=texture(uRoad,vec2(s_.x*.23,s_.y*.021)).b;float w_=o_*uWet*max(smoothstep(.46,.68,k_)*.8,smoothstep(.7,.0,vWP.y-.2*k_)*step(vWP.y,1.2));diffuseColor.rgb*=mix(1.,.56,w_);roughnessFactor=mix(roughnessFactor,roughnessFactor*.5,w_);}}
if(g_.y>.8){int ly_=int(vLay+.5);float dv_=length(vViewPosition);vec4 rd=texture(uRoad,vWP.xz*.1);float as_=ly_==21?1.:0.;
 if(as_>.5){float ck=rd.r,pt=smoothstep(.3,.62,rd.g),tr=smoothstep(.72,.9,rd.g);diffuseColor.rgb*=mix(1.,.30,ck);diffuseColor.rgb*=mix(1.,.72,pt);diffuseColor.rgb*=mix(1.,.45,tr);roughnessFactor=mix(roughnessFactor,.42,tr);
  float e_=.0026;vec2 gr=vec2(texture(uRoad,vWP.xz*.1+vec2(e_,0.)).r-ck,texture(uRoad,vWP.xz*.1+vec2(0.,e_)).r-ck);vec3 q_=vec3(gr.x,0.,gr.y)*1.6*smoothstep(26.,8.,dv_);normal=normalize(normal+(viewMatrix*vec4(q_,0.)).xyz);AO_*=1.-ck*.5;}
 if(uWet>0.&&ly_!=22){float op=openSoft(vWP+vec3(0.,.06,0.),fract(52.98*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.0671,.00583)))));if(op>0.){
  float ph=rd.b*.62+texture(uRoad,vWP.zx*.027+.31).b*.62-rd.r*.03,pu=smoothstep(.555,.505,ph)*(ly_==14||ly_==20?.55:1.),fl_=smoothstep(.72,.53,ph);pud_=pu;wet_=uWet*op;
  diffuseColor.rgb*=mix(1.,mix(mix(.62,.42,fl_),.16,pu),wet_);float r0=roughnessFactor;roughnessFactor=mix(r0,mix(mix(clamp(r0*.55,.20,.5),.13,fl_*.6),.035,pu),wet_);
  vec3 up_=vNormalG_;normal=normalize(mix(normal,up_,wet_*mix(fl_*.45,.97,pu)));
  if(uRain>0.&&dv_<24.){vec2 rp=rip(vWP.xz,uTime)*uRain*smoothstep(24.,9.,dv_)*wet_*mix(.10,.42,pu);normal=normalize(normal+(viewMatrix*vec4(rp.x,0.,rp.y,0.)).xyz);}
  wetN_=inverseTransformDirection(normal,viewMatrix);wet_*=.35+.65*pu;}}}}`;
// odbicie sceny w mokrej płaszczyźnie: rozmazane pionowo na szorstkim asfalcie, ostre i pofalowane w kałużach
export const REFL=`if(uRfK>0.&&wet_>.01&&abs(vWP.y-uRfY)<.32){vec4 q_=uRfM*vec4(vWP.x,uRfY,vWP.z,1.);vec2 u_=q_.xy/q_.w*.5+.5;float dv_=length(vViewPosition),nv_=clamp(dot(normalize(vViewPosition),normalize(mix(vNormalG_,normal,.35))),0.,1.);
 vec2 of_=wetN_.xz*mix(.055,.075,pud_)*min(1.,9./dv_+.18);u_+=vec2(dot(of_,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(of_,vec2(viewMatrix[0][2],viewMatrix[2][2])))*vec2(-1.,1.);
 float rg_=roughnessFactor,j_=fract(52.98*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.0671,.00583)))),lo_=mix(clamp(rg_*8.,.8,3.6),0.,pud_),sp_=mix(.05+rg_*.30,.004,pud_);vec3 r_=vec3(0.);float ws_=0.;
 for(int i=0;i<RFN;i++){float t_=(float(i)+j_)/float(RFN)-.5,w_=1.-abs(t_)*.9;r_+=textureLod(uRf,u_+vec2(t_*sp_*.07,t_*sp_),lo_).rgb*w_;ws_+=w_;}r_/=ws_;
 float f_=mix(.045+.80*pow(1.-nv_,4.),.07+.93*pow(1.-nv_,3.2),pud_)*mix(min(1.,wet_*2.4),1.,pud_)*uRfK;outgoingLight=outgoingLight*(1.-f_*.85)+r_*f_;}`;
// blacha samochodu: wyblakły lakier, rdza od krawędzi i od dołu, rysy do podkładu, błoto przy progach i krople deszczu
export const CARP=`uniform sampler2D uDirt;varying vec3 vCP,vCN;`;
export const CARV={vpars:'varying vec3 vCP,vCN;\n',vmain:'vCP=position;vCN=normal;'};
export const CARF=`{vec3 w_=pow(abs(vCN),vec3(6.));w_/=dot(w_,vec3(1.));vec3 p_=vCP*.42;vec3 a_=texture2D(uDirt,p_.zy).rgb*w_.x+texture2D(uDirt,p_.xy+.37).rgb*w_.z+texture2D(uDirt,p_.xz+.61).rgb*w_.y;int ly_=int(vLay+.5);float up_=clamp(vCN.y,0.,1.),lw_=smoothstep(.85,.18,vCP.y);
 float bo_=ly_==10?1.:0.;if(bo_>.5){float ru_=smoothstep(.50,.84,a_.r*(.55+.85*lw_)+lw_*.16),sc_=smoothstep(.12,.55,a_.g)*(1.-ru_);
  diffuseColor.rgb*=mix(1.12,.80,smoothstep(.3,.9,a_.b));vec3 rc_=texture(uA,vec3(p_.xz*2.6+p_.y*2.1,11.)).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,rc_*vec3(.85,.62,.50),ru_*.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.30,.31),sc_*.75);
  float mu_=smoothstep(.38,.95,lw_*1.05+a_.b*.42-.30);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.070,.052),mu_*.72);
  roughnessFactor=mix(mix(.24,.40,a_.b),.88,max(ru_,mu_*.8));roughnessFactor=mix(roughnessFactor,.36,sc_*.6);metalnessFactor=mix(.28,0.,max(ru_,mu_));metalnessFactor=mix(metalnessFactor,.85,sc_*.6);
  if(uWet>0.&&up_>.05){float o_=openAt(vWP+vec3(0.,.25,0.));vec2 c_=vCP.xz*34.,i_=floor(c_);vec2 h_=fract(sin(vec2(dot(i_,vec2(12.98,78.2)),dot(i_,vec2(39.3,11.1))))*43758.5),d_=fract(c_)-.5-(h_-.5)*.5;float r_=.12+.26*h_.x,l_=length(d_);float k_=smoothstep(r_,r_*.7,l_)*step(.35,h_.y)*o_*smoothstep(9.,3.,length(vViewPosition))*(1.-ru_);normal=normalize(normal+(viewMatrix*vec4(d_.x,0.,d_.y,0.)).xyz*k_*2.2);roughnessFactor=mix(roughnessFactor*mix(1.,.62,o_*(1.-ru_*.6)),.06,k_);}}
 else if(diffuseColor.r<.05&&diffuseColor.b<.06&&vCP.y>.75){roughnessFactor=.07;}
 else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.062,.048),smoothstep(.55,1.05,lw_+a_.b*.35)*.5);}`;
// światło stożków na zwykłych materiałach; pod dachem nie świeci, bo latarnie i reflektory stoją na dworze
export const LIGHT=`
if(uCN>0){uint mk_=tileAt(gl_FragCoord.xy,1.);if(mk_!=0u){vec3 gN_=inverseTransformDirection(normalize(vNormalG_),viewMatrix);float op_=openAt(vWP+gN_*.4);if(op_>0.)for(int i=0;i<${NC};i++){if(i>=uCN)break;if((mk_>>uint(i)&1u)==0u)continue;vec3 l_;vec3 c_=coneAt(i,vWP,l_);if(c_.r+c_.g+c_.b<.006)continue;IncidentLight cL;cL.direction=normalize((viewMatrix*vec4(l_,0.)).xyz);cL.color=c_;cL.visible=true;
#ifdef SUPER
cL.color*=coneSh(i,vWP+gN_*(.025+.0018*length(vViewPosition)),fract(52.98*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.0671,.00583)))));
#endif
RE_Direct(cL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}}
#ifdef SUPER
// otoczenie: neony i okna odbite w lakierze, szkle, mokrym murze i w broni
if(uEnK>0.&&material.roughness<.62){vec3 wN2=inverseTransformDirection(geometryNormal,viewMatrix),wV2=inverseTransformDirection(geometryViewDir,viewMatrix);float o2=openAt(vWP+wN2*.4);if(o2>0.)radiance+=textureLod(uEnv,reflect(-wV2,wN2),material.roughness*6.5).rgb*uEnK*AO_*(1.-smoothstep(.40,.62,material.roughness));}
#endif`;

// Głębia w cegłach, asfalcie, tynku i deskach: promień schodzi po mapie wysokości, zanim pobierze kolor (tylko Super Ultra i tylko z bliska)
export const POMP=`uniform highp sampler2DArray uHt;float pomH_=1.,pomK_=0.;
const float HS_[26]=float[26](2.,10.,0.,1.,3.,4.,-1.,7.,11.,9.,-1.,-1.,6.,-1.,-1.,-1.,-1.,-1.,-1.,-1.,-1.,5.,-1.,8.,-1.,-1.);
const float HD_[12]=float[12](.017,.020,.012,.009,.009,.020,.006,.008,.040,.022,.024,.010);
vec2 pom(vec2 uv,int ly,vec3 n){float k=ly<26?HS_[ly]:-1.;if(k<0.)return uv;float ds=length(vViewPosition),fd=smoothstep(12.,6.,ds);if(fd<=0.)return uv;
 vec3 e=-vViewPosition,q0=dFdx(e),q1=dFdy(e);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0);float det=dot(q0,a);if(abs(det)<1e-12)return uv;vec3 T=(a*s0.x+b*s1.x)/det,B=(a*s0.y+b*s1.y)/det,v=normalize(vViewPosition);float nv=dot(v,n);if(nv<.05)return uv;nv=max(nv,.20);
 vec3 P=-(v-n*dot(v,n))/nv*HD_[int(k)]*fd;vec2 D=vec2(dot(T,P),dot(B,P));float lo=max(0.,log2(512.*max(length(s0),length(s1)))-.5);if(lo>5.)return uv;float N=floor(mix(18.,7.,nv)),j=fract(52.98*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.0671,.00583)))),st=1./N,z=-j*st*.6,h=1.,pz=z,ph=1.;vec2 u=uv;
 for(int i=0;i<19;i++){z+=st;u=uv+D*max(z,0.);h=1.-textureLod(uHt,vec3(u,k),lo).r;if(z>=h||z>=1.)break;pz=z;ph=h;}float c=clamp((ph-pz)/max(ph-pz+z-h,1e-4),0.,1.),f=mix(pz,z,c);pomH_=1.-f;pomK_=fd;return uv+D*max(f,0.);}
`;
