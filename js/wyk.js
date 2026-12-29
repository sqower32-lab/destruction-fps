// Wykończenia broni w częściach: każdą część (korpus, lufa, łoże, chwyt, kolba, magazynek, zamek, dodatki) można pomalować osobno.
// Model korpusu dzieli się na bryły, z których go zbudowano, więc granice części wypadają dokładnie tam, gdzie w modelu.
import * as THREE from 'three';
import {A} from './assets.js';
import {SKINS} from './skins.js';
export const PN=['Korpus','Lufa','Łoże','Chwyt','Kolba','Magazynek','Zamek','Dodatki'];
// reguły na bryłę: [część, środek x od, do, środek y od, do]; pierwsza pasująca wygrywa, reszta to korpus. xm = bryła sięgająca dalej niż to miejsce jest lufą
const RULE={rifle:[[4,-1,-.13],[3,-.13,-.05,-.2,-.04],[1,.45,1],[2,.17,.45,-1,.036]],shotgun:[[4,-1,-.115],[2,.14,.6,-.05,.003],[1,.14,1,.003,.1]],smg:[[4,-1,-.13],[3,-.08,-.02,-.2,-.045],[1,.17,1]],pistol:[],launcher:[[4,-1,-.1],[3,-.13,-.06,-.2,-.05],[2,.19,.26,-.2,-.01],[1,.12,1]],
  sniper:[[4,-1,-.11],[3,-.11,-.05,-.2,-.04],[1,.2,1,0,.05],[2,.12,.6,-.1,0]],lmg:[[4,-1,-.17],[3,-.14,-.07,-.2,-.05],[1,.46,1,-.01,.1],[2,.19,.6]],bazooka:[[4,-1,-.37],[3,-.09,-.01,-.2,-.06],[2,.12,.2,-.2,-.02],[1,.3,1],[2,-.12,.05,-.02,.03]],dmr:[[4,-1,-.12],[3,-.12,-.05,-.2,-.04],[1,.48,1],[2,.2,.48]],
  revolver:[[3,-.1,-.045,-.2,-.01],[1,.08,1]],coil:[[4,-1,-.34],[3,-.13,-.05,-.2,-.05],[1,.13,1]],ks:[[4,-1,-.12],[3,-.12,-.05,-.2,-.04],[1,.3,1],[2,.12,.3]],bp:[[4,-1,-.29],[3,-.02,.07,-.2,-.045],[2,.12,.17,-.2,-.045],[1,.2,1]],kt:[[4,-1,-.12],[3,-.13,-.05,-.2,-.05],[1,.34,1],[2,.05,.3,0,.03]],
  zb:[[4,-1,-.12],[3,-.13,-.05,-.2,-.05],[1,.4,1],[2,.17,.4,-.06,-.01]],pm:[[4,-1,-.12],[3,-.1,-.03,-.2,-.045],[1,.3,1],[2,.15,.3]],mk:[[4,-1,-.1],[3,-.06,0,-.2,-.03],[2,.06,.1,-.2,-.03],[1,.09,1]],pp:[[4,-1,-.14],[3,-.13,-.05,-.2,-.045],[2,.11,.24,0,.06],[1,.2,1]],mp:[[2,.06,.1,-.2,-.02],[1,.11,1]],sc:[[1,.11,1]],de:[[1,.02,.2,.01,.1]],
  sd:[[4,-1,-.13],[3,-.12,-.05,-.2,-.05],[2,.11,.31],[1,.31,1]],db:[[4,-1,-.07]],sl:[[4,-1,-.15],[4,-.1,0,-.05,0],[1,.14,1]],sw:[[4,-1,-.19],[3,-.14,-.08,-.2,-.05],[2,.3,.6,-.1,-.02],[1,.3,1]],km:[[4,-1,-.19],[3,-.14,-.08,-.2,-.05],[2,.2,.52,-.06,-.002],[2,.28,.4,.04,.1],[1,.2,1]]};
const XM={lmg:.6,dmr:.52,pm:.325,pp:.28,sd:.38,bazooka:.33},NODE={mag:5,bolt:6,sight:7,trig:0};
// które części ma dana broń, żeby nie pokazywać kolby w pistolecie
export const partsIn=k=>[0,...new Set(RULE[k]?.map(r=>r[0])||[])].sort().concat(['revolver','db','shotgun','launcher','bazooka'].includes(k)?[6]:[5,6],k==='bazooka'||k==='launcher'?[]:[7]);
// numer części w każdym wierzchołku; liczy się raz na model
export function tag(k){const q=A.wpn[k];if(!q)return false;if(!q.tLow&&q.geo.low&&!SK_.has(k)){q.tLow=1;mark(k,q.geo.low,1)}if(!q.geo.body||q.tagged)return!!(q.tagged||q.tLow);mark(k,q.geo.body);for(const e in NODE)if(q.geo[e]&&NODE[e])q.geo[e].setAttribute('aPt',new THREE.BufferAttribute(new Uint8Array(q.geo[e].attributes.position.count).fill(NODE[e]),1));q.tagged=1;return true}
const SK_=new Set(['att','arms']);
function mark(k,G,low){const P=G.attributes.position,n=P.count,I=G.index.array,id=new Map(),W=new Int32Array(n);let m=0;
  for(let i=0;i<n;i++){const h=Math.round(P.getX(i)*5e3)*4096*4096+Math.round(P.getY(i)*5e3+2048)*4096+Math.round(P.getZ(i)*5e3+2048);let w=id.get(h);if(w===undefined)id.set(h,w=m++);W[i]=w}
  const U=new Int32Array(m);for(let i=0;i<m;i++)U[i]=i;const f=a=>{while(U[a]!==a){U[a]=U[U[a]];a=U[a]}return a};for(let i=0;i<I.length;i+=3){const a=f(W[I[i]]);U[f(W[I[i+1]])]=a;U[f(W[I[i+2]])]=a}
  const B=new Map();for(let i=0;i<n;i++){const r=f(W[i]);let b=B.get(r);if(!b)B.set(r,b=[9,-9,9,-9]);const x=P.getX(i),y=P.getY(i);if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(y<b[2])b[2]=y;if(y>b[3])b[3]=y}
  for(const b of B.values()){const x=(b[0]+b[1])/2,y=(b[2]+b[3])/2;let p=(RULE[k]||[]).find(([,a,c,d=-1,e=1])=>x>=a&&x<=c&&y>=d&&y<=e)?.[0]||0;if(p===2&&XM[k]&&b[1]>XM[k])p=1;if(low&&!p){if(y<-.075&&x>.015)p=5;else if(y>.055)p=7}b.p=p}
  const T=new Uint8Array(n);for(let i=0;i<n;i++)T[i]=B.get(f(W[i])).p;G.setAttribute('aPt',new THREE.BufferAttribute(T,1))}
// c = barwy, k = rodzaj wzoru, r = szorstkość, m = metal, w = przetarcia na krawędziach
const F=(t,c,k,r,m,w=.35,o)=>({t,c,k,r,m,w,...o});
export const FIN={
  czern:F('Matowa czerń',['#15171a'],0,.84,0,.3),grafit:F('Grafit',['#3d434a'],0,.5,.55,.5),metal:F('Metalik',['#a9b0b8'],0,.27,1,0,{p:300}),szczot:F('Stal szczotkowana',['#b7bcc1'],1,.36,1,0,{p:300}),
  piasek:F('Piaskowe',['#b99a68'],0,.78,0,.55),oliwka:F('Zieleń wojskowa',['#434c32'],0,.8,0,.5),szary:F('Szary',['#7d848a'],0,.7,0,.5),bialy:F('Białe',['#dfe3e2'],0,.62,0,.6),
  les:F('Kamuflaż leśny',['#3a4628','#5c4e30','#1d2417'],2,.8,0,.4,{p:300}),pust:F('Kamuflaż pustynny',['#c4a673','#93744a','#dcc79a'],2,.8,0,.4,{p:300}),zima:F('Kamuflaż zimowy',['#dde3e5','#9fadb3','#6c7b83'],2,.75,0,.4,{p:300}),miasto:F('Kamuflaż miejski',['#8b9297','#4b5258','#23272b'],2,.72,0,.4,{p:300}),
  geo:F('Geometryczne',['#1b3a44','#2d6270','#e0a51f'],3,.42,.25,.3,{p:500}),geo2:F('Mozaika trójkątów',['#24262a','#5b6067','#b9372a'],3,.42,.25,.3,{p:500}),zuzyte:F('Zużyte',['#3b4348','#5a4433','#8d8f90'],4,.62,.25,1,{p:500}),
  czerw:F('Czerwony lakier',['#a51d17'],0,.24,.35,.2,{p:400}),pomar:F('Pomarańczowy lakier',['#d9631a'],0,.26,.3,.2,{p:400}),nieb:F('Niebieski lakier',['#1d4f9c'],0,.24,.4,.2,{p:400}),turk:F('Turkusowy lakier',['#14837f'],0,.26,.35,.2,{p:400}),fiol:F('Fioletowy lakier',['#5a2a8c'],0,.24,.4,.2,{p:400}),
  braz:F('Stary mosiądz',['#a8773a','#6b4a24','#d9ac62'],5,.34,1,.0,{p:900}),orzech:F('Orzech',['#6a3f22','#3b2012','#8d5a33'],6,.44,0,.1,{p:900}),hart:F('Stal hartowana',['#c79a4a','#5a2f8c','#2f6fb8'],7,.22,1,0,{full:1})};
// barwy skina: „~nazwa”. Ma je każdy, komu ten skin wypadł, i może nimi malować części dowolnej broni. Świecące skiny dają żyły światła.
const KP={camo:2,digi:2,tiger:2,splash:2,topo:2,snow:2,rust:4,crack:4,damast:5,waves:5},SF=new Map();
export const skFin=f=>{f=String(f);if(f[0]!=='~')return null;if(SF.has(f))return SF.get(f);const i=f.slice(1),s=Object.hasOwn(SKINS,i)?SKINS[i]:null;let q=null;if(s&&s.r>=0){const lum=h=>{const n=parseInt(h.slice(1),16);return(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11},C=s.c.length>3?s.c:[s.c[0],s.c[0],s.c[0],s.c[0]],gl=s.g>1||s.fx>=3,a=v=>(v[0]+v[1]+v[2])/3;q=gl?{t:s.t,c:[C[0],C[1],lum(C[2])>40?C[2]:C[3]],k:8,r:Math.max(.2,a(s.r4)),m:a(s.m),w:Math.min(3,Math.max(.8,s.g)),sk:i,ra:s.r}:{t:s.t,c:[C[0],C[1],C[2]],k:KP[s.pt]||3,r:a(s.r4),m:a(s.m),w:.2,sk:i,ra:s.r}}SF.set(f,q);return q};
export const fin=f=>Object.hasOwn(FIN,f)?FIN[f]:skFin(f),isFin=f=>!!fin(f);
// które barwy gracz ma: proste za darmo, farby za monety, barwy skina razem ze skinem
export const hasFin=(g,f)=>{const q=fin(f);return!q||f==='none'?true:q.sk?g.vault.has(q.sk):q.full?true:!q.p||!!g.set.ws?.fin?.includes(f)};
// farby, których ktoś używał, zanim trzeba było je kupować, zostają jego
export function oldFin(set){const w=set.ws;if(!w||Array.isArray(w.fin))return;const L=new Set(),ad=s=>pcArr(s).forEach(f=>FIN[f]?.p&&L.add(f));for(const c of set.cls||[])for(const k in c.att||{})ad(c.att[k]?.pc);for(const k in w.sets||{})for(const q of Array.isArray(w.sets[k])?w.sets[k]:[])ad(q.a?.pc);w.fin=[...L]}
// zapis: osiem pól po przecinku, puste = fabryczne
export const pcArr=s=>{const a=String(s||'').split(',');return PN.map((_,i)=>isFin(a[i])?a[i]:'')},fixPc=s=>{const a=pcArr(s);return a.some(Boolean)?a.join():''};
export const css=f=>{const q=fin(f);if(!q)return'repeating-linear-gradient(135deg,rgba(168,191,197,.30) 0 5px,rgba(168,191,197,.10) 5px 10px)';const[a,b=a,c=b]=q.c;return q.k===1?`repeating-linear-gradient(0deg,${a} 0 2px,#8d9297 2px 3px)`:q.k===7?`linear-gradient(90deg,${a},${b} 45%,${c} 75%,#9fb4bd)`:q.k===0?q.m>.5?`linear-gradient(125deg,#e9edf0,${a} 38%,#5d646b 62%,${a})`:a:q.k===8?`linear-gradient(118deg,transparent 0 30%,${c} 33% 36%,transparent 39% 62%,${c} 65% 67%,transparent 70%),linear-gradient(28deg,transparent 0 47%,${c} 50% 52%,transparent 55%),linear-gradient(140deg,${a},${b})`:q.k===3?`conic-gradient(from 45deg at 50% 50%,${a} 0 25%,${b} 0 50%,${a} 0 75%,${c} 0)`:`radial-gradient(circle at 26% 34%,${b} 0 24%,transparent 25%),radial-gradient(circle at 74% 66%,${c} 0 22%,transparent 23%),radial-gradient(circle at 64% 16%,${b} 0 15%,transparent 16%),${a}`};
// --- materiał: dodatkowy kod tylko w broni, która ma pomalowaną choć jedną część ---
const V4=()=>Array.from({length:8},()=>new THREE.Vector4());
export const partU=()=>({uPa:{value:V4()},uPb:{value:V4()},uPc:{value:V4()},uPw:{value:new Float32Array(8)}});
export const PTV='#ifdef PRT\nattribute float aPt;flat varying float vPt;\n#endif\n',PTM='\n#ifdef PRT\nvPt=aPt+float(PRT);\n#endif\n';
export const PTP=`
#ifdef PRT
flat varying float vPt;uniform vec4 uPa[8],uPb[8],uPc[8];uniform float uPw[8];
float h3_(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3_(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3_(i),h3_(i+vec3(1,0,0)),f.x),mix(h3_(i+vec3(0,1,0)),h3_(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3_(i+vec3(0,0,1)),h3_(i+vec3(1,0,1)),f.x),mix(h3_(i+vec3(0,1,1)),h3_(i+vec3(1,1,1)),f.x),f.y),f.z);}
#endif
`;
export const PTF=`
#ifdef PRT
{int i_=int(vPt+.5);vec4 a_=uPa[i_];if(a_.w>.5){vec4 b_=uPb[i_],g_=uPc[i_];vec3 m_=texture(uMk,vMapUv).rgb;float mn=smoothstep(.35,.65,m_.r),dt=m_.b*2.;if(i_==1||i_==6)mn=max(mn,.92*smoothstep(.02,.10,dt));int k_=int(a_.w+.5)-1;vec3 p_=vOP+vec3(0.,0.,.5),c_=a_.rgb;float rg=b_.w,mt=g_.w,wk=uPw[i_];
if(k_==1){float s_=n3_(vec3(p_.x*7.,p_.y*1100.,p_.z*1100.))*.6+n3_(vec3(p_.x*30.,p_.y*2600.,p_.z*2600.))*.4;c_*=.74+.5*s_;rg+=(s_-.5)*.22;}
if(k_==2){vec3 q_=p_*vec3(19.,27.,27.);float n1=n3_(q_)+.45*n3_(q_*2.3+7.),n2=n3_(q_*.92+19.)+.45*n3_(q_*2.1+31.);c_=mix(c_,b_.rgb,smoothstep(.83,.85,n1));c_=mix(c_,g_.rgb,smoothstep(.90,.92,n2));}
if(k_==3){vec2 q_=vec2(p_.x+p_.z*.35,p_.y+p_.z*.6)*26.;q_.x+=q_.y*.5;vec2 f_=fract(q_),o_=floor(q_);float t_=h3_(vec3(o_,step(f_.y,f_.x)*3.+1.)),e_=min(min(f_.x,f_.y),min(1.-max(f_.x,f_.y),abs(f_.x-f_.y)*.7));c_=t_<.46?c_:t_<.88?b_.rgb:g_.rgb;c_*=.86+.28*h3_(vec3(o_+3.,2.));c_*=mix(.45,1.,smoothstep(.02,.055,e_));}
if(k_==4){float n1=n3_(p_*46.)*.6+n3_(p_*120.)*.4,s_=n3_(vec3(p_.x*16.+p_.y*60.,p_.y*520.,p_.z*420.));c_=mix(c_,b_.rgb,smoothstep(.62,.78,n1)*.75);c_*=.82+.3*n3_(p_*230.);float l_=smoothstep(.80,.90,s_)*smoothstep(.35,.6,n1);c_=mix(c_,g_.rgb,l_*.8);mt=mix(mt,.95,l_);rg=mix(rg,.34,l_)+.16*(n1-.5);}
if(k_==5){float n1=n3_(p_*34.)*.6+n3_(p_*95.)*.4;c_=mix(c_,b_.rgb,smoothstep(.45,.75,n1));c_=mix(c_,g_.rgb,smoothstep(.62,.30,n1)*.5);rg+=(n1-.4)*.4;}
if(k_==6){float w_=n3_(vec3(p_.x*5.,p_.y*26.,p_.z*26.))*2.6+p_.y*36.,r_=.5+.5*sin(w_*7.),s_=n3_(vec3(p_.x*28.,p_.y*900.,p_.z*900.));c_=mix(c_,b_.rgb,smoothstep(.35,.95,r_)*.8);c_=mix(c_,g_.rgb,smoothstep(.7,.1,r_)*.35);c_*=.80+.36*s_;rg+=.12*s_;}
if(k_==7){float t_=clamp(vOP.x*1.15+.32+.13*n3_(p_*17.)+vOP.y*.9,0.,1.);c_=mix(vec3(.50,.52,.54),c_,smoothstep(.05,.25,t_));c_=mix(c_,vec3(.42,.12,.25),smoothstep(.25,.42,t_));c_=mix(c_,b_.rgb,smoothstep(.40,.55,t_));c_=mix(c_,g_.rgb,smoothstep(.55,.72,t_));c_=mix(c_,vec3(.45,.62,.66),smoothstep(.78,1.,t_));c_*=.92+.16*n3_(vec3(p_.x*20.,p_.y*1200.,p_.z*1200.));}
vec3 em_=vec3(0.);if(k_==8){float n_=n3_(p_*31.)+.45*n3_(p_*74.+5.),l_=smoothstep(.075,.012,abs(n_-.72));c_=mix(c_,b_.rgb,smoothstep(.55,1.0,n3_(p_*12.+3.)+.25*n3_(p_*40.)));c_=mix(c_,g_.rgb,l_);em_=g_.rgb*(l_*wk*(.62+.38*sin(uTime*1.7+p_.x*13.+n_*4.))+.05*wk*smoothstep(.35,.0,abs(n_-.72)))*min(1.,1.6/uEx);wk=0.;}
float we=smoothstep(1.40,1.9,dt)*wk;c_*=mix(1.,clamp(dt*1.15,.30,1.4),.75)*mix(1.,.86,mt);c_=mix(c_,vec3(.44,.43,.42),we);mt=mix(mt,.9,we);rg=mix(rg,.34,we)+(roughnessFactor-.5)*.22;
diffuseColor.rgb=mix(diffuseColor.rgb,c_,mn);metalnessFactor=mix(metalnessFactor,mt,mn);roughnessFactor=mix(roughnessFactor,clamp(rg,.08,1.),mn);totalEmissiveRadiance=totalEmissiveRadiance*(1.-mn)+em_*mn;}}
#endif
`;
const _c=new THREE.Color();
// wpisuje wykończenia do parametrów materiału; zwraca, czy cokolwiek jest pomalowane
export function setParts(u,s){const a=pcArr(s);let n=0;a.forEach((f,i)=>{const q=fin(f);if(!q){u.uPa.value[i].w=0;return}n++;const[c,d=c,e=d]=q.c;_c.set(c);u.uPa.value[i].set(_c.r,_c.g,_c.b,q.k+1);_c.set(d);u.uPb.value[i].set(_c.r,_c.g,_c.b,q.r);_c.set(e);u.uPc.value[i].set(_c.r,_c.g,_c.b,q.m);u.uPw.value[i]=q.w});return n>0}
// keep = materiał z warsztatu: kod malowania zostaje w nim na stałe, żeby pierwsze malowanie nie czekało na przygotowanie programu
export const partDef=(m,on,o='0.')=>{on=on||m.keep;const h=m.defines?.PRT;if(!!h===!!on)return;m.defines={...m.defines};on?m.defines.PRT=o:delete m.defines.PRT;m.needsUpdate=true};
