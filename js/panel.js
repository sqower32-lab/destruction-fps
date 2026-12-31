// Panel = destrukcyjny element (ściana, skrzydło drzwi, strop drewniany) podzielony na komórki.
// Dopóki jest cały, to jedno pudełko w zbiorczej siatce i jeden kolider. Pierwsze trafienie tworzy komórki.
import {CX} from './cx.js';
import * as THREE from 'three';
import {MATS,L} from './config.js';
import {rng,clamp} from './util.js';
const hash=(a,b=0,c=0)=>{let h=(a*374761393+b*668265263+c*2147483647)|0;h=(h^h>>>13)*1274126177|0;return((h^h>>>16)>>>0)/4294967296};
// --- podział na komórki ---
function clip(P,T,a,b,c,tag){const o=[],t=[];const n=P.length;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n],dp=a*p[0]+b*p[1]-c,dq=a*q[0]+b*q[1]-c;if(dp<=0){o.push(p);if(dq<=0)t.push(T[i]);else{const f=dp/(dp-dq);t.push(T[i]);o.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]);t.push(tag)}}else if(dq<=0){const f=dp/(dp-dq);o.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]);t.push(T[i])}}return[o,t]}
// krawędzie: -1 dół, -2 prawa, -3 góra, -4 lewa, >=0 sąsiad
function voronoi(W,H,s,R){
  const nx=Math.max(1,Math.round(W/s)),ny=Math.max(1,Math.round(H/s)),S=[],C=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)S.push([(i+.5+(R()-.5)*.82)*W/nx,(j+.5+(R()-.5)*.82)*H/ny]);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,s0=S[k];let P=[[0,0],[W,0],[W,H],[0,H]],T=[-1,-2,-3,-4];for(let y=Math.max(0,j-2);y<=Math.min(ny-1,j+2);y++)for(let x=Math.max(0,i-2);x<=Math.min(nx-1,i+2);x++){const m=y*nx+x;if(m===k)continue;const q=S[m],a=q[0]-s0[0],b=q[1]-s0[1];[P,T]=clip(P,T,a,b,(q[0]*q[0]+q[1]*q[1]-s0[0]*s0[0]-s0[1]*s0[1])/2,m);if(P.length<3)break}C.push(cell(P,T))}
  return{C,at:(u,v)=>{const i=clamp(Math.floor(u/W*nx),0,nx-1),j=clamp(Math.floor(v/H*ny),0,ny-1);let b=-1,d=1e9;for(let y=Math.max(0,j-1);y<=Math.min(ny-1,j+1);y++)for(let x=Math.max(0,i-1);x<=Math.min(nx-1,i+1);x++){const q=S[y*nx+x],e=(q[0]-u)**2+(q[1]-v)**2;if(e<d){d=e;b=y*nx+x}}return b}};
}
// pasy z podziałami (cegły: poziome, deski: pionowe, blacha: siatka)
function banded(W,H,bs,breaks,vert,jag,R){
  const BW=vert?H:W,BH=vert?W:H,n=Math.max(1,Math.ceil(BH/bs-1e-4)),br=[],off=[];let id=0;const C=[];
  for(let j=0;j<n;j++){const b=breaks(j,BW).filter(x=>x>.015&&x<BW-.015);br.push([0,...b,BW]);off.push(id);id+=br[j].length-1}
  const cross=(row,a,b)=>{const o=[];const q=br[row];for(let i=0;i<q.length-1;i++){const lo=Math.max(a,q[i]),hi=Math.min(b,q[i+1]);if(hi-lo>1e-4)o.push([lo,hi,off[row]+i])}return o};
  const zig=br.map((q,j)=>q.map((x,i)=>jag&&i>0&&i<q.length-1?Array.from({length:3},()=>(R()-.5)*jag):null));
  for(let j=0;j<n;j++){const y0=j*bs,y1=Math.min(BH,(j+1)*bs);for(let i=0;i<br[j].length-1;i++){const a=br[j][i],b=br[j][i+1],P=[],T=[];
    if(j>0)for(const s of cross(j-1,a,b)){P.push([s[0],y0]);T.push(s[2])}else{P.push([a,y0]);T.push(vert?-4:-1)}
    const side=(x,z,up,tag)=>{const h=y1-y0;P.push([x,up?y0:y1]);T.push(tag);if(z)for(let k=0;k<3;k++){const f=(k+1)/4;P.push([x+z[up?k:2-k],up?y0+h*f:y1-h*f]);T.push(tag)}};
    side(b,zig[j][i+1],true,i<br[j].length-2?off[j]+i+1:(vert?-3:-2));
    if(j<n-1)for(const s of cross(j+1,a,b).reverse()){P.push([s[1],y1]);T.push(s[2])}else{P.push([b,y1]);T.push(vert?-2:-3)}
    side(a,zig[j][i],false,i>0?off[j]+i-1:(vert?-1:-4));
    // scalenie punktów na rogach
    const p2=[],t2=[];for(let k=0;k<P.length;k++){const q=P[(k+1)%P.length];if(Math.hypot(q[0]-P[k][0],q[1]-P[k][1])>1e-4){p2.push(vert?[P[k][1],P[k][0]]:P[k]);t2.push(T[k])}}
    if(vert){p2.reverse();t2.reverse();t2.push(t2.shift())}
    const c=cell(p2,t2);c.band=j;C.push(c)}}
  return{C,n,off,br,bs,at:(u,v)=>{const x=vert?v:u,j=clamp(Math.floor((vert?u:v)/bs),0,n-1),q=br[j];for(let i=0;i<q.length-1;i++)if(x<=q[i+1])return off[j]+i;return off[j]+q.length-2}};
}
function cell(P,T){let a=0,x=0,y=0,u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;const n=P.length;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n],c=p[0]*q[1]-q[0]*p[1];a+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c;u0=Math.min(u0,p[0]);u1=Math.max(u1,p[0]);v0=Math.min(v0,p[1]);v1=Math.max(v1,p[1])}a/=2;const ok=Math.abs(a)>1e-6;return{P,T,u:ok?x/6/a:(u0+u1)/2,v:ok?y/6/a:(v0+v1)/2,area:Math.abs(a),u0,u1,v0,v1,hp:1,st:0,on:true,col:null,sA:false,sB:false}}

const _v=new THREE.Vector3(),_m=new THREE.Matrix4();
// wspólny bufor roboczy siatek (bez tworzenia śmieci przy każdej przebudowie)
let CAP=60000,BP=new Float32Array(CAP*3),BN=new Float32Array(CAP*3),BU=new Float32Array(CAP*2),BL=new Uint8Array(CAP),BC=new Uint8Array(CAP*3),K=0;
function grow(){const g=(a,T,n)=>{const b=new T(n);b.set(a);return b};CAP*=2;BP=g(BP,Float32Array,CAP*3);BN=g(BN,Float32Array,CAP*3);BU=g(BU,Float32Array,CAP*2);BL=g(BL,Uint8Array,CAP);BC=g(BC,Uint8Array,CAP*3)}
export class Panel{
  // ściany czekające na nową siatkę mają własną listę: przeglądanie wszystkich co klatkę kosztowało na wyspie więcej niż ich przebudowa
  get meshDirty(){return this.md_===1}
  set meshDirty(v){this.md_=v?1:0;v?this.w.mdq.add(this):this.w.mdq.delete(this)}
  constructor(w,o){Object.assign(this,o);this.w=w;this.mat=MATS[o.m];this.id=w.panels.length;w.panels.push(this);this.T=o.T;this.cells=null;this.alive=1;this.group=o.group||null;this.links=[];this.disp=null;
    const c=this.tf(this.W/2,this.H/2,0);this.cx=c[0];this.cy=c[1];this.cz=c[2];this.rad=Math.hypot(this.W,this.H)/2;
    this.col=w.addCol(this.colDesc(0,0,this.W,this.H),{t:'p',p:this},this.body)}
  // lokalne (u,v,w) -> świat
  tf(u,v,w){const o=this.o;return this.ax==='x'?[o[0]+u,o[1]+v,o[2]+w]:this.ax==='z'?[o[0]-w,o[1]+v,o[2]+u]:[o[0]+u,o[1]-w,o[2]+v]}
  dv(u,v,w){return this.ax==='x'?[u,v,w]:this.ax==='z'?[-w,v,u]:[u,-w,v]}
  loc(p,d=false){let x=p.x,y=p.y,z=p.z;if(this.group){_v.set(x,y,z);d?_v.transformDirection(_m.copy(this.group.matrixWorld).invert()):this.group.worldToLocal(_v);x=_v.x;y=_v.y;z=_v.z}const o=d?[0,0,0]:this.o;return this.ax==='x'?[x-o[0],y-o[1],z-o[2]]:this.ax==='z'?[z-o[2],y-o[1],o[0]-x]:[x-o[0],z-o[2],o[1]-y]}
  world(u,v,w){const q=this.tf(u,v,w);_v.set(q[0],q[1],q[2]);if(this.group)this.group.localToWorld(_v);return _v.clone()}
  colDesc(u0,v0,u1,v1){const c=this.tf((u0+u1)/2,(v0+v1)/2,0),h=this.dv((u1-u0)/2,(v1-v0)/2,this.T/2);return[c,h.map(Math.abs)]}
  uv(lay,a,y){if(lay===L.lamperia)return[a/2,(y-(this.y0||0))/3.2];if(lay===L.planks&&this.ax!=='y')return[y/2,a/2];return[a/2,y/2]}
  fracture(){
    if(this.cells)return;const m=this.mat,R=rng(this.id*7+13),W=this.W,H=this.H;let g;
    if(m.pattern==='voronoi')g=voronoi(W,H,m.cell,R);
    else if(m.pattern==='brick'){const o=this.ax==='x'?this.o[0]:this.o[2],oy=this.o[1];g=banded(W,H,.125,(j,w)=>{const r=Math.round((oy+j*.125)/.125),s=(r%2?.125:0),b=[];for(let x=(((s-o)%.25)+.25)%.25;x<w;x+=.25)b.push(x);return b},false,0,R)}
    else if(m.pattern==='planks')g=banded(W,H,.2,(j,w)=>{const b=[];let x=.25+R()*.5;while(x<w-.2){b.push(x);x+=.3+R()*.5}return b},!this.hz,.16,R);
    else g=banded(W,H,.25,(j,w)=>{const b=[];for(let x=.25;x<w;x+=.25)b.push(x);return b},false,0,R);
    this.g=g;this.cells=g.C;this.alive=1;const an=this.anc;this.cells.forEach((c,i)=>{c.i=i;c.hp=c.hp0=m.hp*(.75+.5*R())*(m.pattern==='voronoi'?clamp(c.area/(m.cell*m.cell),.5,1.4):1)*(this.tough||1);c.nb=[...new Set(c.T.filter(t=>t>=0))];c.eb=c.T.includes(-1);c.er=c.T.includes(-2);c.et=c.T.includes(-3);c.el=c.T.includes(-4);c.anc=!!(c.eb&&an.b||c.et&&an.t||c.er&&an.r||c.el&&an.l)});
    if(m.pattern==='sheet')this.disp=new Float32Array((Math.round(W/.25)+1)*(Math.round(H/.25)+1));
    this.meshDirty=true;
  }
  // nietknięty panel ma jeden kolider, a po ubytku kilka dużych prostopadłościanów zamiast setek po jednym na komórkę:
  // powierzchnia dzielona jest na drobną kratkę, a pełne kratki łączą się w jak największe prostokąty
  split(){this.w.rmCol(this.col);this.col=null;this.bx=new Map();const m=this.mat,W=this.W,H=this.H;let s=m.pattern==='brick'?.125:m.pattern==='sheet'?.25:m.pattern==='voronoi'?m.cell*.5:.2;while(W/s*H/s>2600)s*=1.25;const nu=this.gu=Math.max(1,Math.round(W/s)),nv=this.gv=Math.max(1,Math.round(H/s)),G=this.gm=new Uint16Array(nu*nv);for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)G[j*nu+i]=this.g.at((i+.5)*W/nu,(j+.5)*H/nv);this.boxes()}
  boxes(){const nu=this.gu,nv=this.gv,G=this.gm,C=this.cells,F=new Uint8Array(nu*nv),N=new Map(),old=this.bx,du=this.W/nu,dv=this.H/nv;for(let k=0;k<F.length;k++)F[k]=C[G[k]].on?1:0;
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(!F[j*nu+i])continue;let a=i;while(a<nu&&F[j*nu+a])a++;let b=j+1;up:for(;b<nv;b++)for(let x=i;x<a;x++)if(!F[b*nu+x])break up;for(let y=j;y<b;y++)F.fill(0,y*nu+i,y*nu+a);const key=((i*256+a)*256+j)*256+b,c=old.get(key);if(c){old.delete(key);N.set(key,c)}else N.set(key,this.w.addCol(this.colDesc(i*du,j*dv,a*du,b*dv),{t:'p',p:this},this.body))}
    for(const c of old.values())this.w.rmCol(c);this.bx=N}
  solidAt(u,v){if(!(u>=0&&v>=0))return false;if(u<0||v<0||u>this.W||v>this.H)return false;return!this.cells||this.cells[this.g.at(u,v)].on}
  cellAt(u,v){return this.cells[this.g.at(clamp(u,0,this.W),clamp(v,0,this.H))]}
  // obrażenia w promieniu; dir = kierunek uderzenia w świecie, side = strona trafienia
  hit(u,v,rad,amt,dir,side,pow=1){amt*=CX.frag;
    // fale zombie: ściany, stropy i słupy są niezniszczalne, rozpadają się tylko drzwi
    if(this.w.solidW&&!this.door)return[];
    this.fracture();const out=[],LK=this.lock&&!this.w.c4;
    for(const c of this.cells){if(!c.on)continue;const du=Math.max(c.u0-u,0,u-c.u1),dv=Math.max(c.v0-v,0,v-c.v1);if(du>rad||dv>rad)continue;const cd=Math.hypot(c.u-u,c.v-v),d=Math.hypot(du,dv);if(d>rad)continue;const f=rad>.3?Math.pow(1-Math.min(1,cd/(rad*1.12)),.62):(d<.004?1:.22*(1-d/rad));if(f<=0)continue;c.hp=LK?Math.max(Math.min(c.hp,c.hp0*.6),c.hp-amt*f):c.hp-amt*f;const k=c.hp/c.hp0;if(k<.68&&c.hp>0&&this.disp===null){c.st=1;if(side>=0)c.sA=true;if(side<=0||rad>.5&&f>.3)c.sB=true}if(c.hp<=0){c.on=false;c.dir=dir;c.pow=pow*(.4+f*.6);out.push(c)}}
    if(this.disp){const nu=Math.round(this.W/.25)+1,nv=Math.round(this.H/.25)+1,l=this.loc(dir,true),s=(Math.sign(l[2])||1)*Math.min(.42,(rad>.5?.34:.028)*pow),R=rad>.5?rad*1.5:.3;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const d=Math.hypot(i*.25-u,j*.25-v)/R;if(d<1){const e=Math.min(1,Math.min(i,j,nu-1-i,nv-1-j)*.45+.25);this.disp[j*nu+i]=clamp(this.disp[j*nu+i]+s*(1-d)*(1-d)*e*(.7+.6*hash(i,j,this.id)),-.5,.5)}}}
    this.meshDirty=true;if(out.length)this.removed(out);return out;
  }
  removed(out){if(this.lock)this.w.onLock?.(this);this.meshDirty=true;if(this.col)this.split();else if(this.bx)this.boxes();let a=0;for(const c of this.cells)a+=c.on?c.area:0;this.alive=a/(this.W*this.H);this.w.changed(this,out)}
  // --- siatka uszkodzonego panelu ---
  build(){
    this.meshDirty=false;K=0;const ax=this.ax,O=this.o,O0=O[0],O1=O[1],O2=O[2],T2=this.T/2,core=L[this.mat.core],id=this.id,D=this.disp,nu=D?Math.round(this.W/.25)+1:0,brick=this.mat.pattern==='brick';
    const dz=(u,v)=>D?D[clamp(Math.round(v/.25),0,Math.round(this.H/.25))*nu+clamp(Math.round(u/.25),0,nu-1)]:0;
    const ou=this.ax==='z'?this.o[2]:this.o[0],ov=this.ax==='y'?this.o[2]:this.o[1],swA=this.fa.l,swB=this.fb.l;
    const tri=(a,b,c,lay,t,face)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const k=face||nz>.6||nz<-.6?0:Math.abs(nx)>Math.abs(ny)?1:2;let n0,n1,n2;if(ax==='x'){n0=nx;n1=ny;n2=nz}else if(ax==='z'){n0=-nz;n1=ny;n2=nx}else{n0=nx;n1=-nz;n2=ny}if(K+3>CAP)grow();
      for(let i=0;i<3;i++){const q=i===0?a:i===1?b:c,o=K*3,s=(q[3]===undefined?1:q[3])*127.5;if(ax==='x'){BP[o]=O0+q[0];BP[o+1]=O1+q[1];BP[o+2]=O2+q[2]}else if(ax==='z'){BP[o]=O0-q[2];BP[o+1]=O1+q[1];BP[o+2]=O2+q[0]}else{BP[o]=O0+q[0];BP[o+1]=O1-q[2];BP[o+2]=O2+q[1]}BN[o]=n0;BN[o+1]=n1;BN[o+2]=n2;
        let u,v;if(k===0){const A=ou+q[0],Y=ov+q[1];if(lay===L.lamperia){u=A/2;v=(Y-(this.y0||0))/3.2}else if(lay===L.planks&&ax!=='y'&&!this.hz){u=Y/2;v=A/2}else{u=A/2;v=Y/2}}else if(k===1){u=(q[2]+ou)/2+q[0]*.2;v=(ov+q[1])/2}else{u=(ou+q[0])/2;v=q[2]/2+q[1]*.2}BU[K*2]=u;BU[K*2+1]=v;BL[K]=lay;BC[o]=Math.min(255,t[0]*s);BC[o+1]=Math.min(255,t[1]*s);BC[o+2]=Math.min(255,t[2]*s);K++}};
    const W1=[1,1,1],DEP=Math.min(this.T*.26,.030);
    // róg komórki jest zagłębiony, gdy wszystkie stykające się tam komórki są skruszone lub wybite
    const cr_=(t,s)=>{if(t<0)return false;const k=this.cells[t];return!k.on||k.st&&(s>0?k.sA:k.sB)},rec=(c,i,s)=>c.st&&(s>0?c.sA:c.sB)&&cr_(c.T[i],s)&&cr_(c.T[(i+c.P.length-1)%c.P.length],s)?DEP:0;
    // nietknięte cegły i deski scalane w pasy: 2 trójkąty zamiast kilkunastu na sztukę
    const clean=new Uint8Array(this.cells.length);if(this.g.br&&!D){const g=this.g,vt=this.mat.pattern==='planks'&&!this.hz;for(const c of this.cells){if(!c.on||c.st)continue;let k=1;for(const t of c.T)if(t>=0&&!this.cells[t].on){k=0;break}clean[c.i]=k}
      for(let j=0;j<g.n;j++){const q=g.br[j],b0=j*g.bs,b1=Math.min(vt?this.W:this.H,b0+g.bs);let s=-1;for(let i=0;i<q.length;i++){const k=i<q.length-1&&clean[g.off[j]+i];if(k&&s<0)s=i;if(!k&&s>=0){const a0=q[s],a1=q[i],zz=this.mat.pattern==='planks';if(!zz||s===0&&i===q.length-1){const[u0,u1,v0,v1]=vt?[b0,b1,a0,a1]:[a0,a1,b0,b1];for(const s of[1,-1]){const A=[u0,v0,s*T2],Bq=[u1,v0,s*T2],Cq=[u1,v1,s*T2],Dq=[u0,v1,s*T2],l=s>0?swA:swB,t=s>0?this.fa.c:this.fb.c;if(s>0){tri(A,Bq,Cq,l,t,1);tri(A,Cq,Dq,l,t,1)}else{tri(Bq,A,Cq,l,t,1);tri(Cq,A,Dq,l,t,1)}}for(let e=s;e<i;e++)clean[g.off[j]+e]=2}s=-1}}}}
    for(const c of this.cells){if(!c.on)continue;const p=c.P,n=p.length,ex=[];for(let i=0;i<n;i++){const t=c.T[i];ex.push(t>=0&&!this.cells[t].on)}
      if(clean[c.i]!==2)for(const s of[1,-1]){const cr=(s>0?c.sA:c.sB)&&c.st,lay=s>0?swA:swB,tint=s>0?this.fa.c:this.fb.c,dep=cr?Math.min(this.T*.34,.05)*(.7+.5*hash(id,c.i,s)):0;
        for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],ea=ex[i]||ex[(i+n-1)%n]?.62:1,eb=ex[i]||ex[(i+1)%n]?.62:1,A=[a[0],a[1],s*T2+dz(a[0],a[1]),ea],Bb=[b[0],b[1],s*T2+dz(b[0],b[1]),eb];
          if(!cr){const M=[c.u,c.v,s*T2+(D?(dz(c.u0,c.v0)+dz(c.u1,c.v1)+dz(c.u0,c.v1)+dz(c.u1,c.v0))/4:0),1];s>0?tri(A,Bb,M,lay,tint,1):tri(Bb,A,M,lay,tint,1)}
          else{const ra=rec(c,i,s),rb=rec(c,(i+1)%n,s),k=ra?1:.84+.13*hash(id,c.i,i),k2=rb?1:.84+.13*hash(id,c.i,(i+1)%n),ia=[c.u+(a[0]-c.u)*k,c.v+(a[1]-c.v)*k,s*(T2-ra),.7],ib=[c.u+(b[0]-c.u)*k2,c.v+(b[1]-c.v)*k2,s*(T2-rb),.7],ja=[c.u+(a[0]-c.u)*k*.72,c.v+(a[1]-c.v)*k*.72,s*(T2-dep),.85],jb=[c.u+(b[0]-c.u)*k2*.72,c.v+(b[1]-c.v)*k2*.72,s*(T2-dep),.85],M=[c.u,c.v,s*(T2-dep*(1.15+.3*hash(c.i,id))),.9];
            const q=(x,y,z,l,t,f)=>s>0?tri(x,y,z,l,t,f):tri(y,x,z,l,t,f);A[2]=ia[2];Bb[2]=ib[2];A[3]=ra?.8:ea;Bb[3]=rb?.8:eb;if(!ra||!rb){q(A,Bb,ib,lay,tint,1);q(A,ib,ia,lay,tint,1)}q(ia,ib,jb,core,W1);q(ia,jb,ja,core,W1);q(ja,jb,M,core,W1,1)}}}
      // przekroje: poszarpane krawędzie w miejscu wyrwy
      const jt=brick?.05:D?0:.17,lv=D||this.T<.07?[[1,0],[-1,0]]:[[1,0],[.35,1],[-.35,1],[-1,0]];
      for(let i=0;i<n;i++){const t=c.T[i];if(!(ex[i]||t<0))continue;const j=(i+1)%n,raw=ex[i],lay=raw?core:brick||this.ax==='y'?core:(this.edge??core);
        const pt=(q,k,z)=>{const a=p[k],f=raw&&z[1]?jt*hash(id+k*31,c.i,q)*(1+.4*hash(q,k,id)):0;return[a[0]+(c.u-a[0])*f,a[1]+(c.v-a[1])*f,z[0]*T2+dz(a[0],a[1])-(z[0]===1?rec(c,k,1):z[0]===-1?-rec(c,k,-1):0),raw?(z[1]?1:.8):.9]};
        for(let q=0;q<lv.length-1;q++){const a=pt(q,i,lv[q]),b=pt(q,j,lv[q]),d=pt(q+1,i,lv[q+1]),e=pt(q+1,j,lv[q+1]);tri(b,a,d,lay,W1);tri(b,d,e,lay,W1)}
        // wystające pręty zbrojenia
        if(raw&&this.m==='concrete'&&hash(id,c.i,i+90)>.52){const a=p[i],b=p[j],f=.3+.4*hash(i,c.i),m=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],ox=m[0]-c.u,oy=m[1]-c.v,l=Math.hypot(ox,oy)||1,len=.10+.22*hash(c.i,i,id),bx=(hash(i,id)-.5)*.16,bz=(hash(id,i,c.i)-.5)*.22,r=.0065,z0=(hash(c.i,id,i)-.5)*this.T*.5;let q0=[m[0]-ox/l*.03,m[1]-oy/l*.03,z0],q1=[m[0]+ox/l*len*.55,m[1]+oy/l*len*.55,z0+bz*.25],q2=[m[0]+ox/l*len+bx,m[1]+oy/l*len-Math.abs(bx)*.5,z0+bz];
          for(const[s0,s1]of[[q0,q1],[q1,q2]]){const dx=s1[0]-s0[0],dy=s1[1]-s0[1],ll=Math.hypot(dx,dy)||1,px=-dy/ll*r,py=dx/ll*r,o=[[px,py,0],[0,0,r],[-px,-py,0],[0,0,-r]];for(let k=0;k<4;k++){const u=o[k],w=o[(k+1)%4],A=s0.map((x,h)=>x+u[h]),Bq=s0.map((x,h)=>x+w[h]),E=s1.map((x,h)=>x+u[h]),F=s1.map((x,h)=>x+w[h]);tri(A,E,Bq,L.rust,W1);tri(Bq,E,F,L.rust,W1)}}}}
    }
    if(!this.mesh){const g=new THREE.BufferGeometry();this.mesh=new THREE.Mesh(g,this.w.matW);this.mesh.layers.set(1);(this.group||this.w.scene).add(this.mesh);this.mesh.matrixAutoUpdate=!!this.group}
    const g=this.mesh.geometry,n=K;g.dispose();this.w.walls?.warm(this);const G=this.mesh.geometry=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(BP.slice(0,n*3),3));G.setAttribute('normal',new THREE.BufferAttribute(BN.slice(0,n*3),3));G.setAttribute('uv',new THREE.BufferAttribute(BU.slice(0,n*2),2));G.setAttribute('lay',new THREE.BufferAttribute(BL.slice(0,n),1));G.setAttribute('color',new THREE.BufferAttribute(BC.slice(0,n*3),3,true));if(!this.hid&&this.range){this.hid=1;this.w.batchHide(this)}this.mesh.visible=n>0;const a=this.W/2,b=this.H/2;G.boundingSphere=new THREE.Sphere(new THREE.Vector3(O0+(ax==='z'?0:a),O1+(ax==='y'?0:b),O2+(ax==='z'?a:ax==='y'?b:0)),Math.hypot(a,b)+T2+.75);
  }
}
// siatka fragmentu ściany (grupa komórek) względem środka, do odpadających płyt
export function islandGeo(p,cells){const W=p.w,wl=W.walls;W.walls=null;const g=island_(p,cells);W.walls=wl;return g}
function island_(p,cells){const k=new Set(cells.map(c=>c.i)),sv=p.cells.map(c=>c.on),m=p.mesh,md=p.meshDirty,gr=p.group;p.cells.forEach(c=>c.on=k.has(c.i));p.mesh=null;p.group=null;const hd=p.hid;p.hid=1;const add=p.w.scene.add;p.w.scene.add=()=>{};p.build();p.w.scene.add=add;const g=p.mesh.geometry;p.mesh=m;p.hid=hd;p.meshDirty=md;p.group=gr;p.cells.forEach((c,i)=>c.on=sv[i]);return g}
