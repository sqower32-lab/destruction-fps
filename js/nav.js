// Siatka nawigacji 0,5 m w dwóch warstwach (parter i piętro). Aktualizuje się po każdym zniszczeniu ściany lub mebla.
import * as THREE from 'three';
import {B,clearLine} from './gi.js';
import {SHELL,SHAPE,THIN,shell} from './world.js';
import {clamp} from './util.js';
let NX,NZ,N;const D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]],DX=D8.map(d=>d[0]),DZ=D8.map(d=>d[1]);
export class Nav{
  constructor(w){NX=2*(B.x1-B.x0)+1;NZ=2*(B.z1-B.z0)+1;N=NX*NZ;this.NX=NX;this.NZ=NZ;this.N=N;this.w=w;w.nav=this;this.h=new Float32Array(N*2).fill(NaN);this.st=new Uint8Array(N*2);this.pb=new Uint8Array(N*2),this.hole=new Uint8Array(2*N);this.pr=new Uint8Array(N*2);this.boxes=[];this.ramps=[];this.terr=[];this.cellP=new Map();w.navBox=(...b)=>this.boxes.push(b);this.g=new Float32Array(N*2);this.from=new Int32Array(N*2);this.stamp=new Uint32Array(N*2);this.cl=new Uint32Array(N*2);this.nd=new Uint32Array(N*2);this.nr=0;this.cs=new Uint32Array(N*2);this.cv=new Float32Array(N*2);this.hq=new Int32Array(1<<17);this.hf=new Float32Array(1<<17);this.run=0;this.ver=0}
  ramp(x0,z0,x1,z1,ax,h0,h1){this.ramps.push([x0,z0,x1,z1,ax,h0,h1])}
  X(i){return B.x0+(i%N%NX)*.5}Z(i){return B.z0+((i%N)/NX|0)*.5}
  id(x,z,l){const i=Math.round((x-B.x0)*2),k=Math.round((z-B.z0)*2);return i<0||k<0||i>=NX||k>=NZ?-1:i+k*NX+l*N}
  init(){
    this.h.fill(0,0,N);if(this.land){const f=this.land;for(let k=0,i=0;k<NZ;k++)for(let j=0;j<NX;j++,i++){const y=f(B.x0+j*.5,B.z0+k*.5);this.h[i]=y;if(y<-1.75)this.st[i]=1}}
    for(const[x0,y0,z0,x1,y1,z1]of this.boxes){for(const l of[0,1]){const b=l*3.5;if(y1>=b-.05&&y1<=b+.32)this.each(x0,z0,x1,z1,0,i=>{const q=i+l*N;this.h[q]=Number.isNaN(this.h[q])?y1:Math.max(this.h[q],y1)})}}
    for(const[x0,z0,x1,z1,ax,h0,h1]of this.ramps)this.each(x0,z0,x1,z1,0,i=>{const x=this.X(i),z=this.Z(i),t=ax==='x'?(x-x0)/(x1-x0):ax==='-x'?(x1-x)/(x1-x0):ax==='z'?(z-z0)/(z1-z0):ax==='-z'?(z1-z)/(z1-z0):0;this.h[i]=h0+(h1-h0)*clamp(t);if(this.h[i+N]>3.4&&h1<3.4)this.h[i+N]=NaN});
    for(const[x0,z0,x1,z1,fn]of this.terr)this.each(x0,z0,x1,z1,-.2,i=>{const y=fn(this.X(i),this.Z(i));if(y>.02)this.h[i]=Math.max(this.h[i],y)});
    for(const p of this.w.panels)if(p.ax==='y'&&p.o[1]<5&&p.o[1]>1.2)this.each(p.o[0],p.o[2],p.o[0]+p.W,p.o[2]+p.H,0,i=>{this.h[i+N]=3.5});
    for(const[x0,y0,z0,x1,y1,z1]of this.boxes)for(const l of[0,1])this.each(x0,z0,x1,z1,.26,i=>{const q=i+l*N,h=this.h[q];if(h===h&&y0<h+1.6&&y1>h+.4)this.st[q]=1});
    this.each(B.x0,B.z0,B.x1,B.z1,0,i=>{const x=this.X(i),z=this.Z(i);if(x<=B.x0+1.2||z<=B.z0+1.2||x>=B.x1-1.2||z>=B.z1-1.2)this.st[i]=1});
    for(const p of this.w.panels)if(!p.group){this.reg(p);this.panel(p)}
    for(const p of this.w.props)this.prop(p);this.boxes=[];
  }
  each(x0,z0,x1,z1,r,f){const i0=Math.max(0,Math.ceil((x0-r-B.x0)*2-.001)),i1=Math.min(NX-1,Math.floor((x1+r-B.x0)*2+.001)),k0=Math.max(0,Math.ceil((z0-r-B.z0)*2-.001)),k1=Math.min(NZ-1,Math.floor((z1+r-B.z0)*2+.001));for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++)f(i+k*NX)}
  reg(p){p.nc=[];const l=p.o[1]>3?1:0;if(p.ax==='y'){if(p.o[1]>5)return;const lo=p.o[1]<1.2,L=lo?0:1,hh=lo?p.o[1]+p.T/2:3.5;this.each(p.o[0],p.o[2],p.o[0]+p.W,p.o[2]+p.H,0,i=>{const q=i+L*N;this.h[q]=hh;p.nc.push(q);this.cellP.has(q)?this.cellP.get(q).push(p):this.cellP.set(q,[p])});return}
    const a=p.tf(0,0,0),b=p.tf(p.W,0,0);this.each(Math.min(a[0],b[0]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[2],b[2]),.01,i=>{const q=i+l*N;p.nc.push(q);this.cellP.has(q)?this.cellP.get(q).push(p):this.cellP.set(q,[p])})}
  blocks(p,q){const x=this.X(q),z=this.Z(q);if(p.ax==='y'){const u=x-p.o[0],v=z-p.o[2];return!(p.solidAt(clamp(u,.05,p.W-.05),clamp(v,.05,p.H-.05)))}const h=this.h[q];if(h!==h)return false;const u=p.ax==='x'?x-p.o[0]:z-p.o[2],b=h-p.o[1];for(let j=0;j<5;j++){const v=b+.45+j*.29;if(v<0||v>p.H)continue;for(const d of[-.2,0,.2]){const w=u+d;if(w>=0&&w<=p.W&&p.solidAt(w,v))return true}}return false}
  panel(p){if(!p.nc)return;this.ver++;for(const q of p.nc){let b=0,o=0;for(const r of this.cellP.get(q))if(r.ax==='y'){if(r.alive<=0||this.blocks(r,q))o=b=1}else if(r.alive>0&&this.blocks(r,q))b=1;this.pb[q]=b;this.hole[q]=o}}
  prop(p){if(p.nav){for(const q of p.nav)this.pr[q]--;p.nav=null}if(!p.alive||p.o.lamp||p.o.nonav||p.d.h[1]*2<.35)return;const K=THIN.has(p.type)&&!p.d.cols?.length?SHAPE[p.type][0]:(this.w.map?.br||/^palma_[wk]$|^sosna$|^wierzba$/.test(p.type))&&p.d.cols?.length===1?p.d.cols[0]:null,t=p.body.translation(),c=new THREE.Vector3(...(K?K.slice(0,3):p.d.c)).applyQuaternion(_q.copy(p.body.rotation())),h=new THREE.Vector3(...(K?K.slice(3):p.d.h)),m=new THREE.Matrix4().makeRotationFromQuaternion(_q),e=m.elements,ex=Math.abs(e[0])*h.x+Math.abs(e[4])*h.y+Math.abs(e[8])*h.z,ey=Math.abs(e[1])*h.x+Math.abs(e[5])*h.y+Math.abs(e[9])*h.z,ez=Math.abs(e[2])*h.x+Math.abs(e[6])*h.y+Math.abs(e[10])*h.z,x=t.x+c.x,y=t.y+c.y,z=t.z+c.z;p.nav=[];if(SHELL[p.type]){const s=new Set();for(const[a,y0,y1,b]of shell(p,.5))if(y0<p.y+1)for(const l of[0,1])this.each(a,b,a,b,.26,i=>{const q=i+l*N,h=this.h[q];if(h===h&&y0<h+1.5&&y1>h+.38)s.add(q)});this.ver++;for(const q of s){this.pr[q]++;p.nav.push(q)}return}this.box(p.nav,x-ex,y-ey,z-ez,x+ex,y+ey,z+ez)}
  // po schodach zostaje płaska podłoga
  flat(x0,z0,x1,z1){this.ver++;this.each(x0,z0,x1,z1,.01,i=>{this.st[i]=0;this.h[i]=.02;this.h[i+N]=NaN})}
  // pojedyncza bryła z powrotem na siatkę
  wall([x0,y0,z0,x1,y1,z1]){this.each(x0,z0,x1,z1,.26,i=>{const h=this.h[i];if(h===h&&y0<h+1.6&&y1>h+.4)this.st[i]=1})}
  slab(s){if(s.nav)return;s.nav=[];const b=new THREE.Box3().setFromObject(s.mesh);if(b.max.y-b.min.y>.4)this.box(s.nav,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z)}
  box(list,x0,y0,z0,x1,y1,z1){this.ver++;for(const l of[0,1])this.each(x0,z0,x1,z1,.2,i=>{const q=i+l*N,h=this.h[q];if(h===h&&y0<h+1.5&&y1>h+.38){this.pr[q]++;list.push(q)}})}
  ok(q){return q>=0&&this.h[q]===this.h[q]&&!this.st[q]&&!this.pb[q]&&!this.pr[q]}
  // oba poziomy sprawdzane razem, pierścień po pierścieniu: inaczej bot na piętrze dostawał komórkę schodów zza ściany
  cell(p){let b=-1,bd=1e9;for(let r=0;r<5&&b<0;r++)for(const l of[0,1])for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const q=this.id(p.x+dx*.5,p.z+dz*.5,l);if(q<0||!this.ok(q))continue;const e=Math.abs(this.h[q]-p.y);if(e>1.3)continue;const d=dx*dx+dz*dz+e*4;if(d<bd){bd=d;b=q}}return b}
  pos(q,o=new THREE.Vector3()){return o.set(this.X(q),this.h[q],this.Z(q))}
  // sąsiedzi komórki; tablica jest wspólna, więc nie wolno jej trzymać
  nb(q){const o=this.nb_||=[];o.length=0;const i=q%N,x=i%NX,z=i/NX|0,l=q/N|0,h=this.h[q];for(const[dx,dz]of D8){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;for(const L of[l,1-l]){const n=X+Z*NX+L*N;if(!this.ok(n)||Math.abs(this.h[n]-h)>.48)continue;if(dx&&dz&&(!this.ok(x+dx+z*NX+l*N)&&!this.ok(x+dx+z*NX+L*N)||!this.ok(x+Z*NX+l*N)&&!this.ok(x+Z*NX+L*N)))continue;o.push(n)}}return o}
  // A* z opcjonalną karą (np. unikanie pola widzenia gracza przy flankowaniu). Kopiec i znaczniki to stałe tablice, sąsiedzi liczeni w miejscu,
  // a lekko zawyżona odległość do celu prowadzi szukanie prosto: na mapie 20 na 20 trasa kosztuje ułamek milisekundy zamiast kilkudziesięciu
  // kara liczona raz na kwadrat 2 na 2 komórki, bo każda to promień przez mapę
  path(a,b,cost,maxN=cost?5000:N>16000?15000:9000){
    const s=this.cell(a),e=this.cell(b);if(s<0||e<0)return null;if(s===e)return[this.pos(e)];if(this.shut(e,s))return null;const run=++this.run,g=this.g,fr=this.from,st=this.stamp,cl=this.cl,H=this.hq,F=this.hf,cs=this.cs,cv=this.cv,h=this.h,S=this.st,P=this.pb,R=this.pr;
    const ei=e%N,ex=ei%NX,ez=ei/NX|0,eh=h[e],CAP=H.length-9,ok=q=>h[q]===h[q]&&!(S[q]|P[q]|R[q]),hz=(q,x,z)=>{const dx=Math.abs(x-ex),dz=Math.abs(z-ez);return((dx>dz?dx+.414*dz:dz+.414*dx)+Math.abs(h[q]-eh)*2.2)};
    let n=0,sz=1;{const i=s%N;H[0]=s;F[0]=hz(s,i%NX,i/NX|0)}g[s]=0;st[s]=run;fr[s]=-1;let best=s,bh=F[0];
    while(sz>0&&n<maxN){
      const q=H[0];{const lq=H[--sz],lf=F[sz];let i=0;for(;;){let c=2*i+1;if(c>=sz)break;if(c+1<sz&&F[c+1]<F[c])c++;if(F[c]>=lf)break;H[i]=H[c];F[i]=F[c];i=c}H[i]=lq;F[i]=lf}
      if(q===e){best=e;break}if(cl[q]===run)continue;cl[q]=run;n++;const i=q%N,x=i%NX,z=i/NX|0,l=q>=N?1:0,hq=h[q],gq=g[q],h0=hz(q,x,z);if(h0<bh){bh=h0;best=q}
      for(let d=0;d<8;d++){const dx=DX[d],dz=DZ[d],X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;
        for(let k=0;k<2;k++){const L=(k?1-l:l)*N,m=X+Z*NX+L;if(cl[m]===run||!ok(m))continue;const dh=h[m]-hq;if(dh>.48||dh<-.48)continue;
          if(d>3){const l0=l*N,A=X+z*NX,C=x+Z*NX;if(!ok(A+l0)&&!ok(A+L)||!ok(C+l0)&&!ok(C+L))continue}
          let w=1;if(cost){const u=(X>>1)+(Z>>1)*NX+L;if(cs[u]!==run){cs[u]=run;cv[u]=cost(m)}w=cv[u]}const v=gq+(d>3?1.414:1)*w;if(st[m]!==run||v<g[m]){st[m]=run;g[m]=v;fr[m]=q;if(sz<CAP){const f=v+hz(m,X,Z)*1.18;let i=sz++;while(i){const p=i-1>>1;if(F[p]<=f)break;H[i]=H[p];F[i]=F[p];i=p}H[i]=m;F[i]=f}}}}}
    if(best!==e&&bh>5)return null;const o=[];for(let q=best;q>=0;q=fr[q])o.push(q);o.reverse();return this.smooth(o)}
  // cel w zamkniętym miejscu: krótkie rozlanie od celu kończy się, zanim wyjdzie na zewnątrz, więc nie ma po co przeszukiwać całej mapy
  shut(q,s,max=420){const nd=this.nd,run=++this.nr,h=this.h,Q=this.sq||=new Int32Array(1024);let n=1;Q[0]=q;nd[q]=run;for(let u=0;u<n;u++){const c=Q[u];if(c===s)return false;const i=c%N,x=i%NX,z=i/NX|0,l=c>=N?1:0,hq=h[c];
      for(let d=0;d<4;d++){const X=x+DX[d],Z=z+DZ[d];if(X<0||Z<0||X>=NX||Z>=NZ)continue;for(let k=0;k<2;k++){const m=X+Z*NX+(k?1-l:l)*N;if(nd[m]===run||!this.ok(m)||Math.abs(h[m]-hq)>.48)continue;nd[m]=run;if(n>=max)return false;Q[n++]=m}}}return true}
  line(a,b){const x0=this.X(a),z0=this.Z(a),x1=this.X(b),z1=this.Z(b),l=Math.hypot(x1-x0,z1-z0),n=Math.ceil(l*4);let L=a/N|0,h=this.h[a];for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;let q=this.id(x,z,L);if(!this.ok(q)||Math.abs(this.h[q]-h)>.5){q=this.id(x,z,1-L);if(!this.ok(q)||Math.abs(this.h[q]-h)>.5)return false;L=1-L}h=this.h[q]}return Math.abs(h-this.h[b])<.5}
  smooth(c){const o=[c[0]];let i=0;while(i<c.length-1){let j=Math.min(c.length-1,i+26);while(j>i+1&&!(this.line(c[i],c[j])&&Math.abs(this.h[c[j]]-this.h[c[i]])<.05))j--;o.push(c[j]);i=j}return o.map(q=>this.pos(q))}
  // szybka wysokość podłogi pod punktem (dla okruchów)
  floor(x,y,z){for(const l of[1,0]){const q=this.id(x,z,l);if(q>=0){const h=this.h[q];if(h===h&&h<=y+.12&&!(l&&this.hole[q]))return h}}return 0}
  hAt(x,z,y){let b=y,d=.9;for(const l of[0,1]){const q=this.id(x,z,l);if(q>=0&&this.h[q]===this.h[q]&&!this.hole[q]){const e=Math.abs(this.h[q]-y);if(e<d){d=e;b=this.h[q];
      // wygładzenie na schodach
      const fx=(x-B.x0)*2,fz=(z-B.z0)*2,x0=Math.floor(fx),z0=Math.floor(fz),tx=fx-x0,tz=fz-z0;let s=0,w=0;for(const[i,k,m]of[[0,0,(1-tx)*(1-tz)],[1,0,tx*(1-tz)],[0,1,(1-tx)*tz],[1,1,tx*tz]]){const r=x0+i+(z0+k)*NX+l*N,hh=this.h[r];if(hh===hh&&Math.abs(hh-b)<.7){s+=hh*m;w+=m}}if(w>.01)b=s/w}}}return b}
  // komórki osiągalne w r krokach; ten sam porządek co kolejka, bez przydzielania pamięci na każdą komórkę
  near(q,r,max=60){const o=[],D=[0],nd=this.nd,run=++this.nr,h=this.h,ok=q=>this.ok(q);if(q<0)return o;const Q=[q];nd[q]=run;for(let u=0;u<Q.length&&o.length<max;u++){const c=Q[u],dd=D[u];o.push(c);if(dd>=r)continue;const i=c%N,x=i%NX,z=i/NX|0,l=c>=N?1:0,hq=h[c];
      for(let d=0;d<8;d++){const X=x+DX[d],Z=z+DZ[d];if(X<0||Z<0||X>=NX||Z>=NZ)continue;for(let k=0;k<2;k++){const L=(k?1-l:l)*N,m=X+Z*NX+L;if(nd[m]===run||!ok(m)||Math.abs(h[m]-hq)>.48)continue;if(d>3){const l0=l*N,A=X+z*NX,C=x+Z*NX;if(!ok(A+l0)&&!ok(A+L)||!ok(C+l0)&&!ok(C+L))continue}nd[m]=run;Q.push(m);D.push(dd+1)}}}return o}
}
const _q=new THREE.Quaternion();
