// Nóż w rękach gracza: dobycie, chowanie, bieg, cięcia, pchnięcie i osobne oglądanie każdego noża. Pod F szybki cios lewą ręką, bez odkładania broni.
import {CX} from './cx.js';
import * as THREE from 'three';
import {M,U} from './render.js';
import {A,geo} from './assets.js';
import {QX} from './vmanim.js';
import {KNIVES} from './noze.js';
import {paint} from './skins.js';
import {clamp,damp,lerp,smooth,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),PI=Math.PI,TAU=PI*2;
export const knLoad=()=>A.knP||=fetch('assets/wpn/knives.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{const o={};for(const k in d){o[k]={};for(const n in d[k])o[k][n]=geo(d[k][n])}return A.kn=o}).catch(()=>{A.knP=null});
A.knL=knLoad;
// ================================================================ ruch po klatkach kluczowych
// gładka krzywa przez klucze o dowolnych odstępach; na końcach prędkość zero
const spl=(T,t,j)=>{const n=T.length;if(t<=T[0][0])return T[0][j];if(t>=T[n-1][0])return T[n-1][j];let i=1;while(T[i][0]<t)i++;const a=T[i-1],b=T[i],h=b[0]-a[0],u=(t-a[0])/h,m=(k)=>k<=0||k>=n-1?0:(T[k+1][j]-T[k-1][j])/(T[k+1][0]-T[k-1][0]),u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*h*m(i-1)+(3*u2-2*u3)*b[j]+(u3-u2)*h*m(i)};
export const s1=(T,t)=>spl(T,t,1);
// dłoń: kierunek kciuka i kierunek palców zamiast kątów
const hq=(b,f,L)=>{const B=V(...b),F=V(...f).normalize();return QX(f,(L?B.clone().cross(F):F.clone().cross(B)).toArray())};
// klucz: [czas, x, y, z nadgarstka, [kierunek kciuka], [kierunek palców]]
const trk=(K,L)=>{let p=null;return K.map(([t,x,y,z,b,f])=>{const q=hq(b,f,L);if(p&&p.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);p=q;return[t,x,y,z,q.x,q.y,q.z,q.w]})};
const ev=(T,t,p,q)=>{p.set(spl(T,t,1),spl(T,t,2),spl(T,t,3));q.set(spl(T,t,4),spl(T,t,5),spl(T,t,6),spl(T,t,7)).normalize()};
const step=(L,t)=>{let r=L[0][1];for(const[a,b]of L)if(t>=a)r=b;return r};
// ================================================================ ułożenie w dłoni
const Z_=V(0,0,1),_x=V(),_y=V(),_z=V(),_m=new THREE.Matrix4(),_o=V(),_u=V(),_d=V(),_p=V(),_q=Q(),_r=Q(),_a=V(),_b=V(),_e=V();
// k = [w = przechył, dx, dz ...]; L = lewa dłoń, lustrzane odbicie
const HOLD={
  // ostrze od strony kciuka, krawędź do przodu; tw = obrót w palcach wokół osi rękojeści, fl = przerzut na chwyt odwrotny
  n_kiel(o,q,c,L){const s=L?1:-1;_x.set(0,0,s);_y.set(-1,0,0);if(c.fl){_r.setFromAxisAngle(_y.set(0,1,0),c.fl*s);_x.applyQuaternion(_r);_y.set(-1,0,0).applyQuaternion(_r)}if(c.tw){_r.setFromAxisAngle(_x,c.tw);_y.applyQuaternion(_r)}_z.crossVectors(_x,_y);q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));o.set(.0835+(c.dx||0),-.0315+(c.dy||0),s*.012+(c.dz||0)*s).addScaledVector(_x,.034)},
  // palec wskazujący w pierścieniu: k = wyprostowanie palca, a = obrót noża wokół palca
  n_szpon(o,q,c,L){const s=L?-1:1,k=c.k||0,g=lerp(1.12,.14,k),a=c.a||0;_d.set(Math.cos(g),-Math.sin(g),0);_u.set(Math.sin(g),Math.cos(g),0);_e.set(0,0,s);_x.copy(_e).multiplyScalar(Math.cos(a)).addScaledVector(_u,Math.sin(a));_y.copy(_u).multiplyScalar(-Math.cos(a)).addScaledVector(_e,Math.sin(a));_z.crossVectors(_x,_y);q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));o.set(.092,-.002,-.030*s).addScaledVector(_d,lerp(.028,.036,k)).addScaledVector(_x,.0660).addScaledVector(_y,-.0004)},
  // dolna rękojeść siedzi w dłoni; r = obrót całości wokół zawiasu, a = składanie ostrza, h = składanie górnej rękojeści
  n_cma(o,q,c,L){const s=L?1:-1,r=c.r||0;_x.set(0,0,s);_y.set(-1,0,0);if(r){_r.setFromAxisAngle(_z.set(0,1,0),r*s);_x.applyQuaternion(_r);_y.applyQuaternion(_r)}if(c.tw){_r.setFromAxisAngle(_x,c.tw);_y.applyQuaternion(_r)}_z.crossVectors(_x,_y);q.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));o.set(.0850+(c.dx||0),-.0325+(c.dy||0),s*(.050+(c.dz||0)))}};
HOLD.n_zad=HOLD.n_tur=HOLD.n_spr=HOLD.n_cze=HOLD.n_kiel;
// zawias noża składanego; wymiary i środki noży do podglądu w menu
const HGE=.025,SHW={n_szpon:[.22,.025,-.012],n_cma:[.31,0,0],n_tur:[.42,.070,-.018],n_cze:[.38,.090,-.012],n_zad:[.31,.022,0],n_spr:[.27,.015,0]};
// nóż na postaci i na ziemi: jedna siatka (motylkowy rozłożony) i ułożenie w dłoni; postacie nie importują tego pliku, biorą to z zasobów
A.kx={hq,seat(k,o,q){HOLD[k](o,q,BC[k]||NC,0)},geo(k){const G=A.kn?.[k];if(!G)return null;if(G.all)return G.all;if(!G.h1)return G.all=G.b;const L=G.h2?[[G.b,0],[G.h1,.0066],[G.h2,-.0066]]:[[G.b,0],[G.h1,0,HGE]],g=new THREE.BufferGeometry(),n=L.reduce((s,[q])=>s+q.attributes.position.count,0),P=new Float32Array(n*3),N=new Float32Array(n*3),T=new Float32Array(n*2),Y=new Uint8Array(n),C=new Uint8Array(n*4),I=[];let b=0;for(const[q,y,x_=0]of L){const a=q.attributes,c=a.position.count;for(let i=0;i<c;i++){const j=b+i;P[j*3]=a.position.getX(i)+x_;P[j*3+1]=a.position.getY(i)+y;P[j*3+2]=a.position.getZ(i);N[j*3]=a.normal.getX(i);N[j*3+1]=a.normal.getY(i);N[j*3+2]=a.normal.getZ(i);T[j*2]=a.uv.getX(i);T[j*2+1]=a.uv.getY(i);Y[j]=a.lay.getX(i)}C.set(a.color.array,b*4);for(const i of q.index.array)I.push(i+b);b+=c}for(const[k_,v,s,z]of[['position',P,3],['normal',N,3],['uv',T,2],['lay',Y,1]])g.setAttribute(k_,new THREE.BufferAttribute(v,s));g.setAttribute('color',new THREE.BufferAttribute(C,4,true));g.setIndex(I);g.computeBoundingSphere();return G.all=g}};
export const GRIPS={n_kiel:'knf',n_szpon:'kar',n_cma:'knf',n_zad:'knf',n_tur:'knf',n_spr:'knf',n_cze:'knf'};
// ================================================================ animacje
// podstawa: jak nóż spoczywa w dłoni; potem ruchy: [czas, x, y, z, kciuk, palce]
export const BASE={n_kiel:[.205,-.200,-.430,[-.50,.68,-.54],[-.75,-.15,-.62]],n_szpon:[.185,-.185,-.420,[.66,-.74,0],[-.20,.18,-.95]],n_cma:[.200,-.170,-.420,[-.42,.70,-.58],[-.78,-.10,-.60]]};
BASE.n_zad=BASE.n_kiel;BASE.n_spr=BASE.n_cma;BASE.n_tur=[.205,-.205,-.440,[-.46,.66,-.60],[-.78,-.14,-.58]];BASE.n_cze=[.205,-.225,-.420,[-.40,.72,-.57],[-.76,-.12,-.60]];
// ułożenie noża w dłoni w spoczynku, gdy różni się od zera
const BC={n_szpon:{a:-.42}},NC={};
const LB=[-.200,-.265,-.400,[.80,.45,.20],[.35,.40,-.85]];
const X=k=>BASE[k],to=(k,t)=>[t,...X(k)];
const SL={T:.46,h:.12,s:[[.05,'swing']],R:k=>[to(k,0),[.07,.265,-.105,-.36,[.55,.78,.30],[-.25,-.05,-.95]],[.135,.04,-.095,-.56,[-.45,.42,-.79],[-.80,.12,-.50]],[.20,-.10,-.165,-.50,[-.90,.18,-.30],[-.34,.14,-.93]],[.27,-.08,-.215,-.46,[-.88,.35,-.10],[-.30,.05,-.94]],to(k,.46)]};
const S2={T:.46,h:.13,s:[[.05,'swing']],R:k=>[to(k,0),[.08,-.05,-.205,-.44,[-.78,.32,-.52],[-.40,.30,-.86]],[.15,.09,-.070,-.56,[-.10,.72,-.68],[-.48,.52,-.62]],[.22,.265,-.050,-.46,[.70,.68,-.22],[-.22,.42,-.86]],[.30,.27,-.130,-.43,[.30,.80,-.40],[-.50,.15,-.80]],to(k,.46)]};
const ST={T:.80,h:.19,s:[[.09,'swing']],R:k=>[to(k,0),[.11,.265,-.085,-.31,[.15,.05,-.98],[-.58,.62,-.42]],[.20,.005,-.060,-.625,[.42,-.22,-.87],[-.70,.45,-.50]],[.32,.010,-.065,-.615,[.42,-.22,-.87],[-.70,.45,-.50]],[.54,.190,-.180,-.42,[-.20,.55,-.75],[-.75,.12,-.60]],to(k,.78)]};
const OUT={T:.16,R:k=>{const b=X(k);return[to(k,0),[.16,b[0]+.05,b[1]-.26,b[2]+.08,b[3],b[4]]]}};
const PIn=-PI;
export const CLIP={
  // Kieł: wojskowy. Ogląda obie strony, podrzuca, obraca w palcach i wraca do chwytu bojowego
  n_kiel:{a1:{...SL},a2:{...S2},b:{...ST},out:{...OUT},
    draw:{T:.46,s:[[.02,'draw'],[.24,'click']],R:k=>[[0,.27,-.44,-.34,[-.55,.10,-.80],[-.60,-.60,-.50]],[.20,.19,-.150,-.45,[-.35,.80,-.45],[-.85,-.10,-.50]],[.32,.207,-.205,-.43,[-.52,.66,-.54],[-.75,-.15,-.62]],to(k,.46)],P:[[0,'balp'],[.20,'knf']],c:{fl:[[0,2.6],[.05,2.5],[.24,0]]}},
    insp:{T:4.7,s:[[1.42,'swing'],[1.98,'click'],[3.05,'ring'],[3.40,'click']],R:k=>[to(k,0),[.45,.170,-.130,-.40,[-.86,.50,.02],[-.42,-.30,-.86]],[.95,.165,-.120,-.39,[-.80,.58,.10],[-.52,-.42,-.74]],[1.30,.175,-.165,-.40,[-.62,.78,-.02],[-.72,-.40,-.56]],[1.46,.170,-.120,-.41,[-.55,.83,-.05],[-.78,-.36,-.50]],[1.72,.172,-.150,-.41,[-.55,.83,-.05],[-.78,-.36,-.50]],[1.99,.172,-.185,-.41,[-.55,.83,-.05],[-.78,-.36,-.50]],[2.45,.150,-.135,-.38,[-.45,.86,.15],[-.88,-.42,.10]],[2.90,.145,-.130,-.38,[-.30,.92,.10],[-.85,-.25,.40]],[3.35,.170,-.150,-.40,[-.35,.85,-.35],[-.88,-.20,-.35]],[3.85,.185,-.170,-.42,[-.62,.64,-.45],[-.76,-.32,-.56]],to(k,4.7)],
      P:[[0,'knf'],[1.42,'balo'],[1.90,'knf'],[2.98,'balp'],[3.36,'knf']],c:{fl:[[1.40,0],[1.52,.8],[1.84,5.6],[1.97,TAU]],dy:[[1.38,0],[1.56,-.050],[1.80,-.050],[1.97,0]],dz:[[1.40,0],[1.66,.105],[1.97,0]],tw:[[2.96,0],[3.10,1.2],[3.28,5.4],[3.40,TAU]]}}},
  // Szpon: karambit. Kręci się na palcu wskazującym, w obie strony
  n_szpon:{out:{...OUT},
    a1:{T:.46,h:.12,s:[[.05,'swing']],R:k=>[to(k,0),[.07,.280,-.110,-.37,[.30,-.60,.74],[-.20,-.72,-.50]],[.135,.05,-.085,-.56,[-.45,-.35,.82],[-.85,.10,-.42]],[.20,-.085,-.150,-.49,[.62,-.42,.62],[-.55,.22,-.78]],[.27,-.06,-.200,-.45,[.74,-.62,.22],[-.36,.20,-.90]],to(k,.46)]},
    a2:{T:.46,h:.13,s:[[.05,'swing']],R:k=>[to(k,0),[.08,-.05,-.23,-.42,[.75,-.20,.45],[.10,.45,-.88]],[.15,.08,-.075,-.56,[.55,.33,.78],[.10,.90,-.42]],[.22,.24,-.01,-.46,[.20,.80,.55],[.60,.55,-.30]],[.30,.25,-.08,-.43,[.45,.30,.50],[.30,.50,-.75]],to(k,.46)]},
    b:{T:.80,h:.19,s:[[.09,'swing']],R:k=>[to(k,0),[.11,.21,-.01,-.36,[.15,.55,.82],[-.20,.80,-.55]],[.20,.07,-.11,-.62,[.10,.90,.42],[-.20,.42,-.88]],[.32,.075,-.12,-.61,[.10,.90,.42],[-.20,.42,-.88]],[.52,.16,-.18,-.42,[.50,.0,.60],[-.20,.40,-.88]],to(k,.78)]},
    draw:{T:.50,s:[[.02,'draw'],[.10,'ring'],[.36,'click']],R:k=>[[0,.25,-.42,-.36,[.55,-.70,.20],[-.30,.30,-.90]],[.18,.185,-.150,-.43,[.50,-.80,.10],[-.24,.22,-.94]],[.36,.187,-.190,-.42,[.66,-.74,0],[-.20,.18,-.95]],to(k,.50)],P:[[0,'karo'],[.30,'kar']],c:{k:[[0,1],[.22,1],[.38,0]],a:[[0,-.42+TAU],[.05,-.6+TAU],[.34,-.42]]}},
    insp:{T:4.6,s:[[.45,'ring'],[.80,'ring'],[1.10,'ring'],[1.42,'ring'],[1.86,'click'],[3.16,'ring'],[3.44,'ring'],[3.86,'click']],R:k=>[to(k,0),[.40,.135,-.150,-.43,[.30,-.94,-.10],[-.30,.05,-.95]],[.90,.125,-.115,-.44,[.05,-.98,-.05],[-.34,.05,-.94]],[1.45,.130,-.120,-.44,[.10,-.97,-.05],[-.32,.05,-.94]],[1.85,.140,-.130,-.42,[.72,-.68,-.10],[-.20,.15,-.95]],[2.30,.130,-.085,-.39,[.55,-.55,.60],[-.05,.72,-.62]],[2.75,.120,-.080,-.38,[.35,-.80,.45],[-.50,.35,-.78]],[3.05,.135,-.130,-.42,[.10,-.97,-.05],[-.32,.05,-.94]],[3.55,.150,-.140,-.43,[.15,-.96,-.05],[-.30,.05,-.94]],[3.95,.180,-.175,-.42,[.66,-.74,0],[-.20,.18,-.95]],to(k,4.6)],
      P:[[0,'kar'],[.30,'karo'],[1.76,'kar'],[2.94,'karo'],[3.78,'kar']],c:{k:[[.26,0],[.44,1],[1.66,1],[1.88,0],[2.92,0],[3.08,1],[3.66,1],[3.88,0]],a:[[.30,-.42],[.50,-1.6],[1.45,-.42-TAU*2.75],[1.86,-.42-TAU*3],[2.96,-.42-TAU*3],[3.14,-.42-TAU*3+.9],[3.60,-.42-TAU*1.25],[3.86,-.42-TAU]]}}},
  // Ćma: motylkowy. Składa się, rozkłada i obraca wokół kciuka
  n_cma:{a1:{...SL},a2:{...S2},b:{...ST},out:{...OUT},
    draw:{T:.56,s:[[.02,'ring'],[.24,'click'],[.38,'click']],R:k=>[[0,.27,-.40,-.36,[-.40,.70,-.55],[-.80,-.30,-.40]],[.13,.180,-.150,-.43,[-.75,.55,-.30],[-.60,-.55,-.50]],[.26,.200,-.140,-.43,[-.15,.85,-.45],[-.90,.05,-.35]],[.40,.200,-.175,-.42,[-.48,.70,-.55],[-.76,-.14,-.60]],to(k,.56)],P:[[0,'balp'],[.36,'knf']],c:{a:[[0,PIn],[.10,PIn],[.25,0]],h:[[0,PIn],[.22,PIn],[.38,0]]}},
    insp:{T:5.0,s:[[.36,'ring'],[.56,'click'],[.74,'click'],[1.22,'ring'],[1.40,'click'],[1.56,'click'],[1.72,'ring'],[1.98,'click'],[2.24,'click'],[2.42,'ring'],[2.58,'click'],[2.74,'click'],[3.66,'ring'],[4.10,'click']],
      R:k=>[to(k,0),[.34,.145,-.140,-.42,[-.30,.92,-.20],[-.92,-.20,-.30]],[.54,.150,-.120,-.42,[-.60,.76,-.20],[-.75,-.55,-.30]],[.74,.140,-.140,-.42,[-.10,.96,-.15],[-.96,-.05,-.20]],[1.14,.135,-.125,-.41,[-.30,.92,-.05],[-.90,-.30,-.10]],[1.38,.150,-.115,-.42,[-.70,.66,-.20],[-.65,-.66,-.30]],[1.56,.140,-.135,-.42,[-.15,.95,-.20],[-.95,-.10,-.25]],[1.80,.135,-.120,-.42,[-.45,.88,-.10],[-.85,-.42,-.20]],[2.10,.150,-.130,-.42,[-.10,.98,-.10],[-.96,-.05,-.20]],[2.34,.140,-.135,-.42,[-.30,.92,-.20],[-.92,-.25,-.25]],[2.58,.150,-.115,-.42,[-.66,.70,-.20],[-.70,-.62,-.30]],[2.78,.140,-.125,-.41,[-.25,.95,-.10],[-.94,-.20,-.15]],[3.15,.130,-.095,-.38,[-.55,.82,.10],[-.80,-.50,.10]],[3.52,.140,-.110,-.38,[-.68,.72,-.08],[-.68,-.42,-.58]],[3.88,.160,-.135,-.41,[-.35,.88,-.30],[-.88,-.22,-.35]],[4.20,.190,-.165,-.42,[-.45,.72,-.52],[-.78,-.14,-.58]],to(k,5.0)],
      P:[[0,'knf'],[.32,'balp'],[.72,'knf'],[1.16,'balp'],[1.54,'knf'],[1.66,'balo'],[2.20,'balp'],[2.72,'knf'],[3.60,'balo'],[4.06,'knf']],
      c:{h:[[.34,0],[.56,PIn],[1.36,PIn],[1.56,0],[1.70,0],[2.20,TAU],[2.38,TAU],[2.56,TAU+PIn],[2.74,TAU]],a:[[.50,0],[.74,PIn],[1.20,PIn],[1.40,0]],tw:[[.82,0],[1.12,TAU]],r:[[1.68,0],[1.80,.8],[2.10,5.3],[2.24,TAU],[3.62,TAU],[3.74,TAU-.8],[3.98,.7],[4.10,0]],dz:[[1.66,0],[1.80,.016],[2.12,.016],[2.24,0],[3.60,0],[3.74,.016],[4.00,.016],[4.10,0]]}}}};
{const K=CLIP.n_kiel,C=CLIP.n_cma,base={a1:{...SL},a2:{...S2},b:{...ST},out:{...OUT}},cp=()=>({a1:{...SL},a2:{...S2},b:{...ST},out:{...OUT}});
  // Żądło: obrót wokół osi między palcami, a potem krótki podrzut
  CLIP.n_zad={...base,draw:{...K.draw,c:{tw:[[0,-TAU],[.06,-TAU+.4],[.26,0]]},P:[[0,'balp'],[.22,'knf']]},
    insp:{T:4.7,R:K.insp.R,s:[[1.40,'ring'],[1.66,'ring'],[1.98,'click'],[2.98,'swing'],[3.42,'click']],P:[[0,'knf'],[1.34,'balp'],[1.94,'knf'],[2.96,'balo'],[3.36,'knf']],c:{tw:[[1.34,0],[1.46,.9],[1.84,TAU*2-.9],[1.98,TAU*2]],fl:[[2.94,0],[3.06,.8],[3.30,5.6],[3.42,TAU]],dy:[[2.92,0],[3.10,-.040],[3.28,-.040],[3.42,0]],dz:[[2.94,0],[3.18,.090],[3.42,0]]}}};
  // Tur: ciężkie ostrze. Powolne oglądanie obu stron i jeden wysoki podrzut z głębokim chwytem
  CLIP.n_tur={...cp(),draw:{...K.draw},insp:{T:4.5,s:[[2.70,'swing'],[3.32,'click']],R:k=>[to(k,0),[.50,.155,-.165,-.44,[-.80,.58,.10],[-.52,-.42,-.74]],[1.20,.135,-.140,-.43,[-.45,.86,.15],[-.88,-.42,.10]],[1.90,.140,-.140,-.43,[-.30,.92,.10],[-.85,-.25,.40]],[2.48,.175,-.200,-.43,[-.55,.83,-.05],[-.78,-.36,-.50]],[2.72,.172,-.130,-.43,[-.55,.83,-.05],[-.78,-.36,-.50]],[3.08,.172,-.155,-.43,[-.55,.83,-.05],[-.78,-.36,-.50]],[3.34,.174,-.225,-.43,[-.55,.83,-.05],[-.78,-.36,-.50]],[3.85,.190,-.180,-.44,[-.60,.66,-.45],[-.76,-.32,-.56]],to(k,4.5)],P:[[0,'knf'],[2.70,'balo'],[3.26,'knf']],c:{fl:[[2.66,0],[2.80,.8],[3.18,5.6],[3.33,TAU]],dy:[[2.64,0],[2.84,-.055],[3.14,-.055],[3.33,0]],dz:[[2.66,0],[3.00,.125],[3.33,0]]}}};
  // Sprężyna: ostrze wyskakuje po wciśnięciu guzika
  CLIP.n_spr={...cp(),draw:{...C.draw,s:[[.02,'ring'],[.24,'click'],[.27,'draw']],P:[[0,'knf']],c:{a:[[0,PIn],[.22,PIn],[.29,0]]}},insp:{T:4.7,R:K.insp.R,s:[[.50,'ring'],[.74,'click'],[1.12,'click'],[2.12,'ring'],[2.32,'click'],[2.50,'ring'],[3.22,'click']],P:[[0,'knf'],[2.42,'balp'],[2.96,'knf']],c:{a:[[.46,0],[.74,PIn],[1.10,PIn],[1.17,0],[2.06,0],[2.32,PIn],[3.20,PIn],[3.27,0]],tw:[[2.42,0],[2.54,.8],[2.84,5.5],[2.96,TAU]]}}};
  // Czekan: zamiast pchnięcia cios z góry
  CLIP.n_cze={...cp(),draw:{...K.draw},insp:{...K.insp},b:{T:.80,h:.20,s:[[.10,'swing']],R:k=>[to(k,0),[.11,.185,.010,-.36,[-.10,.88,.45],[-.50,-.25,-.82]],[.20,.075,-.120,-.56,[-.22,-.10,-.96],[-.40,-.90,.10]],[.32,.075,-.140,-.55,[-.22,-.20,-.95],[-.40,-.90,.15]],[.54,.180,-.210,-.42,[-.30,.45,-.80],[-.75,-.25,-.45]],to(k,.78)]}}}
// kanały ułożenia noża w dłoni i pozy palców; brak kanału znaczy zero
const CH=['k','a','r','h','fl','tw','dx','dy','dz'];
const W0=.42,WB=.80;   // co ile wolno ciąć i pchnąć
export class Knife{
  constructor(wp){this.wp=wp;this.on=false;this.k='n_kiel';this.id='none';this.g=new THREE.Group();this.g.visible=false;this.n={};for(const k of['b','h1','h2']){const m=new THREE.Mesh(NOG,M.kn);m.frustumCulled=false;m.renderOrder=-10;this.g.add(m);this.n[k]=m}this.n.h1.position.y=.0066;this.n.h2.position.y=-.0066;wp.root.add(this.g);this.p=V();this.q=Q();this.lp=V();this.lq=Q();this.dp=V();this.dq=Q();this.lop=V();this.loq=Q();this.sp=V();this.sq=Q();this.c={};this.oc={};this.cs={};this.t=0;this.cd=0;this.run=0;this.sx=this.sy=0;this.first=1}
  // wybrany nóż i jego skin
  dress(k,id){const n=KNIVES[k]?k:'n_kiel';if(n!==this.k&&this.cl)this.cl=null;this.k=n;this.id=id||'none';this.fill()}
  wear(k,id){this.dress(k,id);return Promise.all([knLoad(),paint(M.paint.kn,'kn',this.wp.see(this.id))])}
  fill(){if(!A.kn){knLoad().then(()=>A.kn&&this.fill());return}const G=A.kn[this.k];for(const n in this.n){this.n[n].geometry=G[n]||NOG;this.n[n].visible=!!G[n]}}
  play(n){const C=CLIP[this.k][n];C.R_??=trk(C.R(this.k));if(C.L)C.L_??=trk(C.L(this.k),1);this.cl=C;this.nm=n;this.tm=0;this.e=0;this.hitD=0;this.jump=1}
  // dobycie i schowanie
  set(on,then){const w=this.wp;if(this.on===!!on)return;this.on=!!on;if(on){this.fill();w.gun.visible=false;w.st='idle';w.stT=0;w.ads=0;w.pl.aiming=false;w.scoped=false;w.pl.adsK=0;w.pl.swx=w.pl.swy=0;w.dot.visible=false;document.body.classList.remove('scoped');w.pl.mob=1.12;this.g.visible=true;this.first=1;this.adW=w.in.ads;this.cd=0;this.play('draw')}else{this.g.visible=false;w.gun.visible=true;w.st='up';w.stT=0;w.ev=0;w.pl.mob=w.d?.sprint||1;this.cl=null;this.nm='';w.L.visible=w.R.visible=true}}
  // schowaj, a potem zrób to, o co prosił gracz: zmiana broni, granat, sprzęt
  leave(k,then){if(CX.mel){this.wp.w.audio?.mech('dry');return}if(this.nm==='out')return;this.nx=k;this.th=then;this.play('out')}
  // zadanie ciosu; wspólne dla wszystkich noży
  hit(d,r){const w=this.wp;return w.doBash(d,r)}
  // szybki cios spod F: lewa dłoń odrywa się od broni, tnie i wraca; T = czas od wciśnięcia
  quick(T){const k=this.k,L=this.wp.L,w=smooth(clamp(T/.06))*(1-smooth(clamp((T-.26)/.15))),C=this.qk??={},K=C[k]??=trk(CLIP[k].a1.R(k).slice(1,-1).map(([t,x,y,z,b,f])=>[t,-x,y,z,[-b[0],b[1],b[2]],[-f[0],f[1],f[2]]]),1);if(!A.kn){this.fill();return}ev(K,T,_p,_q);_a.copy(L.p).lerp(_p,w);_r.copy(L.r).slerp(_q,w);L.visible=true;L.pose(T<.3?GRIPS[k]:'open',T<.3?.6:.3);L.set(_a,_r,_e.set(-.32,-.50,-.02));const c={};for(const n in BC[k]||{})c[n]=BC[k][n];const on=T>.02&&T<.38;if(on&&!this.g.visible)this.fill();this.g.visible=on;if(on)this.seat(L,1,c)}
  // ułożenie noża na podanej dłoni
  seat(arm,L,c){HOLD[this.k](_o,_q,c,L);this.g.quaternion.copy(arm.r).multiply(_q);this.g.scale.setScalar(1);this.g.position.copy(_o).applyQuaternion(arm.r).add(arm.p);this.fold(c)}
  fold(c){if(this.k==='n_spr'){this.n.b.position.set(0,0,0);this.n.b.rotation.z=0;this.n.h1.position.set(HGE,0,0);this.n.h1.rotation.z=c.a||0}else if(this.k==='n_cma'){
      // zawias dolnej rękojeści stoi w dłoni, ostrze i górna rękojeść składają się względem niej
      const a=c.a||0,h=c.h||0;this.n.h2.rotation.z=0;this.n.b.rotation.z=a;_a.set(0,.0066,0).applyAxisAngle(Z_,a);this.n.b.position.set(_a.x,-.0066+_a.y,0);_a.set(0,.0132,0).applyAxisAngle(Z_,a);this.n.h1.position.set(_a.x,-.0066+_a.y,0);this.n.h1.rotation.z=a+h}else{this.n.b.position.set(0,0,0);this.n.b.rotation.z=0}}
  // podgląd w menu: sam nóż obracany przed kamerą albo pełne oglądanie w dłoni
  show(k,dt,o={}){o??={};const w=this.wp,c=w.rend.cam,as=c.aspect,t=this.t+=dt;if(this.k!==k)this.dress(k,this.id);w.root.visible=true;w.gun.visible=w.big.visible=false;this.g.visible=!!A.kn;
    if(this.cl&&this.nm==='insp'&&!o.k){const C=this.cl;this.tm+=dt;for(;C.s&&this.e<C.s.length&&this.tm>=C.s[this.e][0];this.e++)this.snd(C.s[this.e][1]);if(this.tm<C.T){const vf=as<1?80:46,hh=.42*Math.tan(vf*PI/360);this.pose(dt,{still:1,off:_f.set(as<1?-.095:hh*as*(o.cx??.46)-.075,as<1?hh*.55+.13:.13,0),vm:Math.tan(c.fov*PI/360)/Math.tan(vf*PI/360)});w.L.visible=false;return}this.cl=null;this.nm=''}
    w.R.visible=w.L.visible=false;const S_=SHW[k]||[.31,.028,0],L=S_[0],D=(as<1?L*1.95/as:Math.max(.62,L*3.9/Math.min(2,as)))*(o.d||1),vf=34,hh=D*Math.tan(vf*PI/360),q=this.g,m=_a.set(S_[1],S_[2],0);q.rotation.set(.10+Math.sin(t*.37)*.06,Math.sin(t*.5)*.55+(o.spin||0),k==='n_szpon'?.42:.30,'YXZ');q.scale.setScalar(o.k||1);m.applyEuler(q.rotation).multiplyScalar(o.k||1);q.position.set(as<1?0:hh*as*(o.cx??.46),as<1?hh*(o.cy??.62):hh*(o.cy??.20),-D).sub(m);
    const z=t%6,c_={};if(k==='n_cma'&&!o.k){c_.h=s1([[3,0],[3.25,-PI],[4.5,-PI],[4.75,0]],z);c_.a=s1([[3.18,0],[3.45,-PI],[4.3,-PI],[4.55,0]],z)}else if(k==='n_spr'&&!o.k)c_.a=s1([[3,0],[3.35,-PI],[4.3,-PI],[4.38,0]],z);this.fold(c_);U.uVM.value=Math.tan(c.fov*PI/360)/Math.tan(vf*PI/360)}
  update(dt){const w=this.wp,pl=w.pl,i=w.in,cam=w.rend.cam,R=w.R,L=w.L,t=this.t+=dt;w.t+=dt;w.stT+=dt;w.cd-=dt;this.cd-=dt;w.root.visible=pl.alive;pl.aiming=false;w.spr=0;w.gun.visible=false;this.g.visible=true;pl.mob=1.12;
    if(this.cl){this.tm+=dt;const C=this.cl;for(;C.s&&this.e<C.s.length&&this.tm>=C.s[this.e][0];this.e++)this.snd(C.s[this.e][1]);if(C.h&&!this.hitD&&this.tm>=C.h){this.hitD=1;this.hit(this.nm==='b'?130:60,this.nm==='b'?1.95:1.8)}if(this.tm>=C.T){const n=this.nm;this.cl=null;this.nm='';if(n==='out'){const k=this.nx,th=this.th;this.nx=this.th=null;this.set(false);if(k&&k!==w.cur){w.equip(k,true);w.st='up';w.stT=0}if(th)w.then=th;return}for(const c of['a','h','r','fl','tw'])this.wrap(c)}}
    this.pose(dt);
    if(pl.alive&&!pl.mant){const busy=this.nm==='out'||this.nm==='draw'&&this.tm<.22;pl.noSprint=this.nm==='a1'||this.nm==='a2'||this.nm==='b';if(!busy){
        const f=i.hit('fire')||i.fire&&this.cd<-.02,b=i.hit('bash')&&!w.g.arena?.busyF,s=i.touch?!!i.ads!==!!this.adW:i.ads&&!this.adW;this.adW=i.ads;
        if(this.cd<=0&&(s||b)&&w.g.dob?.try())this.cd=WB;else if(this.cd<=0&&(s||b)){this.play('b');this.cd=WB}else if(this.cd<=0&&f){this.play(this.alt?'a2':'a1');this.alt=!this.alt;this.cd=W0}else if((i.hit('inspect')||i.hit('reload'))&&!this.cl)this.play('insp');
        let k=null,th=null;for(let j=0;j<w.belt.length;j++)if(i.hit('w'+(j+1))&&j!==2)k=w.belt[j];if(i.hit('w3')&&w.belt[2])k=w.belt[2];if(i.wheel){k=i.wheel>0?w.belt[0]:w.belt[w.belt.length-1];i.wheel=0}if(i.hit('next')||i.hit('quick'))k=w.cur;if(i.hit('grenade')){th='g';k=w.cur}if(i.hit('charge')){th='x';k=w.cur}if(k)this.leave(k,th)}}
    if(w.d){pl.adsK=0;const fv=w.g.fov*(cam.aspect<1?1.12:1);pl.adsFov=pl.baseFov=w.g.fov;if(Math.abs(cam.fov-fv)>.02){cam.fov=damp(cam.fov,fv,10,dt);cam.updateProjectionMatrix()}w.rend.focus=0}}
  wrap(c){const v=this.c[c]||0;this.c[c]=v-Math.round(v/TAU)*TAU}
  pose(dt,o={}){const w=this.wp,pl=w.pl,i=w.in,cam=w.rend.cam,R=w.R,L=w.L,t=this.t,C=this.cl,T=this.tm,k=this.k,b0=this.B_??={},bt=b0[k]??=trk([[0,...BASE[k]]])[0],lt=b0.L??=trk([[0,...LB]],1)[0];
    // cel prawej dłoni i kanały noża
    if(C)ev(C.R_,Math.min(T,C.T),_p,_q);else{_p.set(bt[1],bt[2],bt[3]);_q.set(bt[4],bt[5],bt[6],bt[7])}const P=this.tp??=V(),q=this.tq??=Q();P.copy(_p);q.copy(_q);
    if(C?.L_)ev(C.L_,Math.min(T,C.T),_p,_q);else{_p.set(lt[1],lt[2],lt[3]);_q.set(lt[4],lt[5],lt[6],lt[7])}const P2=this.tp2??=V(),q2=this.tq2??=Q();P2.copy(_p);q2.copy(_q);
    const cn={};for(const c of CH)cn[c]=C?.c?.[c]?s1(C.c[c],Math.min(T,C.T)):BC[k]?.[c]||0;
    // przejście między ruchami: różnica z chwili zmiany zanika, więc nic nie przeskakuje
    if(this.jump){this.jump=0;if(!this.first){this.dp.copy(this.p).sub(P);this.dq.copy(_r.copy(q).invert()).premultiply(this.q);this.lop.copy(this.lp).sub(P2);this.loq.copy(_r.copy(q2).invert()).premultiply(this.lq);for(const c of CH)this.oc[c]=(this.c[c]||0)-cn[c]}else{this.dp.set(0,0,0);this.dq.identity();this.lop.set(0,0,0);this.loq.identity();for(const c of CH)this.oc[c]=0}this.first=0}
    if(!C&&this.was){this.dp.copy(this.p).sub(P);this.dq.copy(_r.copy(q).invert()).premultiply(this.q);this.lop.copy(this.lp).sub(P2);this.loq.copy(_r.copy(q2).invert()).premultiply(this.lq);for(const c of CH)this.oc[c]=(this.c[c]||0)-cn[c]}this.was=!!C;
    const z=Math.exp(-dt*16);this.dp.multiplyScalar(z);this.dq.slerp(_r.identity(),1-z);this.lop.multiplyScalar(z);this.loq.slerp(_r.identity(),1-z);for(const c of CH){this.oc[c]=(this.oc[c]||0)*z;this.c[c]=cn[c]+this.oc[c]}
    this.p.copy(P).add(this.dp);this.q.copy(q).premultiply(this.dq);this.lp.copy(P2).add(this.lop);this.lq.copy(q2).premultiply(this.loq);
    // chód, bieg, bezwładność i zaczepy
    const run=this.run=damp(this.run,!o.still&&pl.sprint&&!C&&pl.gr&&Math.hypot(pl.v.x,pl.v.z)>5?1:0,8,dt),bp=pl.bob,bo=o.still?0:pl.bobA*(C&&this.nm==='insp'?.4:1),cb=Math.cos(bp),sb=Math.abs(Math.sin(bp)),lk=1/Math.max(dt,.004);this.sx=damp(this.sx,o.still?0:clamp(-i.lx*lk*.012,-.045,.045),11,dt);this.sy=damp(this.sy,o.still?0:clamp(i.ly*lk*.012,-.04,.04),11,dt);this.air=damp(this.air||0,!o.still&&!pl.gr?1:0,9,dt);const mn=this.mn=damp(this.mn||0,!o.still&&(pl.mant||pl.wc)?1:0,16,dt),br=Math.sin(t*1.7)*.0024,ld=o.still?0:pl.land.x*.30;
    _a.copy(this.p);_a.x+=this.sx*.6+cb*.010*bo;_a.y+=this.sy*.6-sb*.013*bo+br+ld-this.air*.012-mn*.10;_q.copy(this.q);if(run>.01){_p.set(.205,-.185-cb*.030,-.335-cb*.085);_a.lerp(_p,run);_q.slerp(RUNR[k]||RUNR.n_kiel,run)}_e.set(.32,-.50,-.02);if(o.off)_a.add(o.off);const f=1-Math.exp(-dt*22);R.visible=true;R.pose(C?.P?step(C.P,T):GRIPS[k],o.snap?1:f);R.set(_a,_q,_e);this.seat(R,0,this.c);
    _b.copy(this.lp);_b.x+=this.sx*.5-cb*.008*bo;_b.y+=this.sy*.5-sb*.010*bo-br+ld;_q.copy(this.lq);if(run>.01){_p.set(-.205,-.205+cb*.030,-.335+cb*.085);_b.lerp(_p,run);_q.slerp(RUNL,run)}if(mn>.01){_p.set(-.14,-.13+.10*Math.sin((pl.mant?.t||1)*2.6),-.42);_b.lerp(_p,mn);_q.slerp(LEDG,mn)}if(o.off)_b.add(o.off);L.visible=true;L.pose(mn>.4?'open':C?.LP?step(C.LP,T):'fist',f);L.set(_b,_q,_e.set(-.32,-.52,-.02));
    U.uVM.value=o.vm??Math.tan(cam.fov*PI/360)/Math.tan(56*PI/360)*(cam.aspect<1?clamp(cam.aspect*1.25+.12,.6,1):1)}
  snd(n){const a=this.wp.w.audio;if(!a?.on)return;SND[n]?.(a)}
}
const NOG=new THREE.BufferGeometry(),RUNR={n_kiel:hq([-.10,.80,-.58],[-.25,.55,-.78]),n_szpon:hq([.60,.35,.70],[-.35,.80,-.10])},RUNL=hq([.85,.30,.40],[.25,.75,-.60],1),LEDG=hq([.95,.10,-.25],[.15,.60,-.78],1);
// dźwięki: wyciągnięcie ostrza, świst, stuk rękojeści
const _f=V();
const SND={flesh:a=>a.cue('kn_fl',3,.30,(r,o)=>{r.n(o,{type:'lowpass',f:1400,f2:300,d:.14,g:1.0});r.n(o,{type:'bandpass',f:3200,q:1.4,d:.05,g:.5});r.t(o,{f:120,f2:55,d:.12,g:.6})},a.src(null),{g:.9}),wall:a=>a.cue('kn_wl',3,.35,(r,o)=>{r.n(o,{type:'bandpass',f:2600,q:2,d:.05,g:.8});r.t(o,{type:'sine',f:3100*rnd(.94,1.06),d:.22,g:.10});r.t(o,{type:'sine',f:4700*rnd(.94,1.06),d:.16,g:.06});r.n(o,{type:'lowpass',f:700,d:.09,g:.6})},a.src(null),{g:.8}),draw:a=>a.cue('kn_dr',2,.55,(r,o)=>{r.n(o,{type:'bandpass',f:2600,f2:5200,q:2.2,d:.20,g:.55,a:.03});r.t(o,{type:'sine',f:4300,d:.38,g:.05,at:.08});r.t(o,{type:'sine',f:6150,d:.30,g:.035,at:.08})},a.src(null),{g:.8}),swing:a=>a.cue('kn_sw',3,.30,(r,o)=>{r.n(o,{type:'bandpass',f:900,f2:3200,q:1.1,d:.15,g:.75,a:.045});r.n(o,{type:'highpass',f:3500,d:.12,g:.16,a:.05})},a.src(null),{g:.75}),click:a=>a.cue('kn_ck',4,.12,(r,o)=>{r.n(o,{type:'bandpass',f:3400*rnd(.9,1.1),q:5,d:.03,g:.6});r.t(o,{type:'sine',f:2900*rnd(.94,1.06),d:.07,g:.10})},a.src(null),{g:.6}),ring:a=>a.cue('kn_rg',3,.25,(r,o)=>{r.n(o,{type:'bandpass',f:1500,f2:2600,q:1.6,d:.16,g:.35,a:.05})},a.src(null),{g:.5})};
