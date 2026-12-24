// Dynamiczne oświetlenie pośrednie (odpowiednik Lumen na WebGL).
// Świat jest wokselizowany co 0,5 m; siatka sond co 1 m zbiera promieniami światło nieba, słońca i lamp.
// Gdy znika fragment ściany, przeliczane są tylko sondy w pobliżu, więc światło realnie wpada przez dziurę.
import * as THREE from 'three';
export const B={x0:0,x1:1,z0:0,z1:1,y1:7}, SUN=new THREE.Vector3(-.60,.50,.62).normalize(), SUNCOL=[5.6,4.35,2.95];
const VY=20,vh=.35,NY=6,PY=3.5/3;let VX,VZ,NX,NZ,GS=1;   // GS = odstęp sond w metrach; wielkie mapy mają je rzadziej
export const vox={VX:0,VY,VZ:0,data:null,alb:null};
// granice mapy w pełnych metrach; siatka wokseli, sond i nawigacji liczy się od nowa
export function setBounds(b){Object.assign(B,b);VX=2*(B.x1-B.x0)+1;VZ=2*(B.z1-B.z0)+1;GS=b.gs||1;NX=Math.ceil((B.x1-B.x0)/GS);NZ=Math.ceil((B.z1-B.z0)/GS);vox.VX=VX;vox.VZ=VZ;vox.data=new Uint8Array(VX*VY*VZ);vox.alb=new Uint8Array(VX*VY*VZ)}
// klimat: sun = kierunek, col = barwa słońca, lo/hi = niebo przy horyzoncie i w górze, gl = poświata
// pora dnia: c = mnożnik światła nieba i słońca (lampy zostają bez zmian), n = barwa latarni palących się tylko w nocy
export const DAY={c:[1,1,1],n:[0,0,0]};
export const ENV={sun:[-.60,.50,.62],col:[5.6,4.35,2.95],lo:[.62,.66,.74],hi:[.52,.62,.80],gl:[1.375,1.045,.605],gr:[.20,.19,.17]};
export function setEnv(e={}){Object.assign(ENV,{al:0,sun:[-.60,.50,.62],col:[5.6,4.35,2.95],lo:[.62,.66,.74],hi:[.52,.62,.80],gl:[1.375,1.045,.605],gr:[.20,.19,.17]},e);SUN.set(...ENV.sun).normalize();for(let i=0;i<3;i++)SUNCOL[i]=ENV.col[i];SKY=DIR.map(sky)}
const idx=(x,y,z)=>x+VX*(z+VZ*y);
export const vIdx=(x,y,z)=>{const i=Math.round((x-B.x0)*2),k=Math.round((z-B.z0)*2),j=Math.floor(y/vh);return i<0||k<0||j<0||i>=VX||k>=VZ||j>=VY?-1:idx(i,j,k)};
// Wypełnienie pudełka (współrzędne świata)
export function fillBox(x0,y0,z0,x1,y1,z1,v,a=1){
  const i0=Math.max(0,Math.ceil((x0-B.x0)*2-.02)),i1=Math.min(VX-1,Math.floor((x1-B.x0)*2+.02)),k0=Math.max(0,Math.ceil((z0-B.z0)*2-.02)),k1=Math.min(VZ-1,Math.floor((z1-B.z0)*2+.02)),j0=Math.max(0,Math.round(y0/vh)),j1=Math.min(VY-1,Math.max(Math.round(y0/vh),Math.round(y1/vh)-1));
  for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const q=idx(i,j,k);vox.data[q]=v;if(v)vox.alb[q]=a}
}
// Marsz DDA po wokselach. Zwraca odległość do trafienia lub -1; H = trafiony woksel i oś
export const H={i:0,t:0,ax:0,s:0};
export function march(ox,oy,oz,dx,dy,dz,max){
  let px=(ox-B.x0)*2+.5,py=oy/vh,pz=(oz-B.z0)*2+.5,ix=Math.floor(px),iy=Math.floor(py),iz=Math.floor(pz);const vx=dx*2,vy=dy/vh,vz=dz*2;
  const sx=vx>0?1:-1,sy=vy>0?1:-1,sz=vz>0?1:-1,tx=Math.abs(1/(vx||1e-9)),ty=Math.abs(1/(vy||1e-9)),tz=Math.abs(1/(vz||1e-9));
  let mx=(vx>0?ix+1-px:px-ix)*tx,my=(vy>0?iy+1-py:py-iy)*ty,mz=(vz>0?iz+1-pz:pz-iz)*tz,t=0,ax=0;const D=vox.data;
  for(let n=0;n<260;n++){
    if(mx<my&&mx<mz){t=mx;mx+=tx;ix+=sx;ax=0}else if(my<mz){t=my;my+=ty;iy+=sy;ax=1}else{t=mz;mz+=tz;iz+=sz;ax=2}
    if(t>max||iy>=VY||ix<0||iz<0||ix>=VX||iz>=VZ)return -1;
    if(iy<0){H.i=-1;H.t=t;H.ax=1;H.s=1;return t}
    const q=ix+VX*(iz+VZ*iy);if(D[q]){H.i=q;H.t=t;H.ax=ax;H.s=ax==0?-sx:ax==1?-sy:-sz;return t}
  }
  return -1;
}
export const clearLine=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1;return march(a.x,a.y,a.z,dx/l,dy/l,dz/l,l-.3)<0};
const ALB=[[.30,.29,.27],[.42,.41,.38],[.34,.21,.17],[.30,.21,.14],[.20,.22,.23],[.52,.50,.46],[.58,.44,.28],[.10,.10,.105],[.84,.87,.92],[.48,.35,.25],[.30,.30,.31]]; // piasek, asfalt, śnieg, skała; ziemia, beton/tynk, cegła, drewno, metal, jasne
const NR=56,DIR=[];for(let i=0;i<NR;i++){const y=1-(i+.5)*2/NR,r=Math.sqrt(1-y*y),a=i*2.39996323;DIR.push([Math.cos(a)*r,y,Math.sin(a)*r])}
const sky=d=>{const y=Math.max(0,d[1]),g=Math.max(0,d[0]*SUN.x+d[1]*SUN.y+d[2]*SUN.z),w=Math.pow(g,5);return[0,1,2].map(i=>ENV.hi[i]*y+ENV.lo[i]*(1-y)+w*ENV.gl[i])};
let SKY=null;setEnv();
export class GI{
  constructor(){const n=NX*NY*NZ;this.E=new Float32Array(n*3);this.F=new Float32Array(n);this.N=new Float32Array(n);this.nl=[];this.sky=0;this.a=new Uint8Array(n*4);this.b=new Uint8Array(n*4);this.lamps=[];this.ext=[];this.queue=[];this.mark=new Uint8Array(n);
    const mk=d=>{const t=new THREE.Data3DTexture(d,NX,NY,NZ);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=4;t.needsUpdate=true;return t};
    this.t0=mk(this.a);this.t1=mk(this.b);this.org=new THREE.Vector3(B.x0,0,B.z0);this.inv=new THREE.Vector3(1/(NX*GS),1/(NY*PY),1/(NZ*GS));this.gs=GS;this.dim=[NX,NY,NZ]}
  at(x,y,z,o=[0,0,0]){const i=Math.min(NX-1,Math.max(0,Math.floor((x-B.x0)/GS))),j=Math.min(NY-1,Math.max(0,Math.floor(y/PY))),k=Math.min(NZ-1,Math.max(0,Math.floor((z-B.z0)/GS))),q=(i+NX*(j+NY*k))*3;const f=this.F[q/3],n=this.N[q/3],c=DAY.c,l=DAY.n;for(let i=0;i<3;i++)o[i]=this.E[q+i]*(1+(c[i]-1)*f)+l[i]*n;return o}
  probe(p){
    const i=p%NX,j=((p/NX)|0)%NY,k=(p/(NX*NY))|0,x=B.x0+(i+.5)*GS,y=(j+.5)*PY,z=B.z0+(k+.5)*GS,E=this.E,F=this.F,N=this.N;let r=0,g=0,b=0,lx=0,ly=0,lz=0,sv=0,s0=0,nt=0;   // s0 = ile z tego dało niebo i słońce, nt = nocne latarnie
    for(let n=0;n<NR;n++){const d=DIR[n],t=march(x,y,z,d[0],d[1],d[2],46);let cr,cg,cb;
      if(t<0){if(d[1]<-.02){[cr,cg,cb]=ENV.gr}else{[cr,cg,cb]=SKY[n];sv++}s0+=cr+cg+cb}
      else{const h=H.i,al=ALB[h<0?ENV.al|0:vox.alb[h]]||ALB[1],ax=H.ax,s=H.s,hx=x+d[0]*(t-.03),hy=y+d[1]*(t-.03),hz=z+d[2]*(t-.03),nl=(ax==0?SUN.x:ax==1?SUN.y:SUN.z)*s;cr=cg=cb=0;
        if(nl>0&&march(hx+(ax==0?s*.05:0),Math.max(.02,hy),hz+(ax==2?s*.05:0),SUN.x,SUN.y,SUN.z,60)<0){cr=SUNCOL[0]*nl*al[0]/3.14;cg=SUNCOL[1]*nl*al[1]/3.14;cb=SUNCOL[2]*nl*al[2]/3.14;s0+=cr+cg+cb}
        const a=Math.min(NX-1,Math.max(0,Math.floor((hx+(ax==0?s*.5:0)-B.x0)/GS))),c=Math.min(NY-1,Math.max(0,Math.floor((hy+(ax==1?s*.4:0))/PY))),e=Math.min(NZ-1,Math.max(0,Math.floor((hz+(ax==2?s*.5:0)-B.z0)/GS))),q=(a+NX*(c+NY*e))*3;const b0=E[q]*al[0]*.92,b1=E[q+1]*al[1]*.92,b2=E[q+2]*al[2]*.92;cr+=b0;cg+=b1;cb+=b2;s0+=(b0+b1+b2)*F[q/3];nt+=N[q/3]*(al[0]+al[1]+al[2])*.3067}
      r+=cr;g+=cg;b+=cb;const l=(cr+cg+cb)/3;lx+=d[0]*l;ly+=d[1]*l;lz+=d[2]*l}
    r/=NR;g/=NR;b/=NR;s0/=NR;nt/=NR;lx/=NR;ly/=NR;lz/=NR;
    for(const L_ of this.mute?[this.ext]:[this.lamps,this.ext])for(const m of L_){if(!m.on)continue;const dx=m.x-x,dy=m.y-.15-y,dz=m.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>90)continue;const d=Math.sqrt(d2),t=march(x,y,z,dx/d,dy/d,dz/d,d-.25);if(t>=0)continue;const w=m.p*.62/(1+d2*.55)*Math.max(0,1-d2/90);r+=m.c[0]*w;g+=m.c[1]*w;b+=m.c[2]*w;const l=w*(m.c[0]+m.c[1]+m.c[2])/3;lx+=dx/d*l;ly+=dy/d*l;lz+=dz/d*l}
    for(const m of this.nl){if(!m.on)continue;const dx=m.x-x,dy=m.y-.15-y,dz=m.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>90)continue;const d=Math.sqrt(d2);if(march(x,y,z,dx/d,dy/d,dz/d,d-.25)<0)nt+=m.p*.62/(1+d2*.55)*Math.max(0,1-d2/90)}
    const f=F[p]=Math.min(1,s0/(r+g+b+1e-5));N[p]=nt;E[p*3]=r;E[p*3+1]=g;E[p*3+2]=b;const o=p*4,l=(r+g+b)/3+1e-4,en=v=>Math.min(255,Math.sqrt(v/4)*255+.5);this.a[o]=en(r);this.a[o+1]=en(g);this.a[o+2]=en(b);this.a[o+3]=en(nt);
    const c=v=>Math.max(0,Math.min(255,(v/l*.9*.5+.5)*255));this.b[o]=c(lx);this.b[o+1]=c(ly);this.b[o+2]=c(lz);this.b[o+3]=this.sky?Math.min(255,sv/NR*2*255):f*255}
  *full(passes=2){const n=NX*NY*NZ;for(let q=0;q<passes;q++)for(let p=0;p<n;p++){this.probe(p);if(p%600==599)yield(q*n+p)/(n*passes)}this.t0.needsUpdate=this.t1.needsUpdate=true}
  dirty(x,y,z,r=7){this.log?.push([x,y,z,r]);const l=[];for(let k=Math.max(0,Math.floor((z-r-B.z0)/GS));k<Math.min(NZ,(z+r-B.z0)/GS);k++)for(let j=0;j<NY;j++)for(let i=Math.max(0,Math.floor((x-r-B.x0)/GS));i<Math.min(NX,(x+r-B.x0)/GS);i++){const d=Math.hypot((i+.5)*GS+B.x0-x,(j+.5)*PY-y,(k+.5)*GS+B.z0-z),p=i+NX*(j+NY*k);if(d<r&&!this.mark[p]){this.mark[p]=1;l.push([d,p])}}
    l.sort((a,b)=>a[0]-b[0]);for(const q of l)this.queue.push(q[1])}
  update(budgetMs){if(!this.queue.length)return;const t=performance.now();let n=0;while(this.queue.length&&(n<8||performance.now()-t<budgetMs)){const p=this.queue.shift();this.mark[p]=0;this.probe(p);n++}if(GS>1&&this.queue.length&&(this.sk=(this.sk||0)+1)%4)return;this.t0.needsUpdate=this.t1.needsUpdate=true}
  // światło policzone wcześniej i zapisane w obrazkach: trzy warstwy RGB (jasność, kierunek, a w ostatniej udział nieba i nocne latarnie), w każdej sześć poziomów jeden pod drugim
  bake(im){const n=NX*NY*NZ;for(let p=0;p<n;p++){const o=p*4;for(let c=0;c<3;c++){const v=im[0][o+c];this.a[o+c]=v;this.E[p*3+c]=(v/255)**2*4;this.b[o+c]=im[1][o+c]}const n=im[2][o+1];this.a[o+3]=n;this.N[p]=(n/255)**2*4;this.b[o+3]=im[2][o];this.F[p]=im[2][o]/255}this.t0.needsUpdate=this.t1.needsUpdate=true}
}
