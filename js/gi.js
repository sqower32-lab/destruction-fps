// Dynamiczne oświetlenie pośrednie (odpowiednik Lumen na WebGL).
// Świat jest wokselizowany co 0,5 m; siatka sond co 1 m zbiera promieniami światło nieba, słońca i lamp.
// Gdy znika fragment ściany, przeliczane są tylko sondy w pobliżu, więc światło realnie wpada przez dziurę.
import * as THREE from 'three';
export const B={x0:0,x1:1,z0:0,z1:1,y1:7}, SUN=new THREE.Vector3(-.60,.50,.62).normalize(), SUNCOL=[5.6,4.35,2.95];
let SN=null;const VY=20,vh=.35,NY=6,PY=3.5/3;let VX,VZ,NX,NZ,GS=1;   // GS = odstęp sond w metrach; wielkie mapy mają je rzadziej
export const vox={VX:0,VY,VZ:0,data:null,alb:null};
// granice mapy w pełnych metrach; siatka wokseli, sond i nawigacji liczy się od nowa
export function setBounds(b){Object.assign(B,b);VX=2*(B.x1-B.x0)+1;VZ=2*(B.z1-B.z0)+1;GS=b.gs||1;NX=Math.ceil((B.x1-B.x0)/GS);NZ=Math.ceil((B.z1-B.z0)/GS);vox.VX=VX;vox.VZ=VZ;vox.data=new Uint8Array(VX*VY*VZ);vox.alb=new Uint8Array(VX*VY*VZ)}
// klimat: sun = kierunek, col = barwa słońca, lo/hi = niebo przy horyzoncie i w górze, gl = poświata
// pora dnia: c = mnożnik światła nieba i słońca (lampy zostają bez zmian), n = barwa latarni palących się tylko w nocy
export const DAY={c:[1,1,1],n:[0,0,0]};
export const ENV={sun:[-.60,.50,.62],col:[5.6,4.35,2.95],lo:[.62,.66,.74],hi:[.52,.62,.80],gl:[1.375,1.045,.605],gr:[.20,.19,.17]};
export function setEnv(e={}){Object.assign(ENV,{al:0,sun:[-.60,.50,.62],col:[5.6,4.35,2.95],lo:[.62,.66,.74],hi:[.52,.62,.80],gl:[1.375,1.045,.605],gr:[.20,.19,.17]},e);SUN.set(...ENV.sun).normalize();for(let i=0;i<3;i++)SUNCOL[i]=ENV.col[i];SKY=DIR.map(sky);SN=[-SUN.x,SUN.x,-SUN.y,SUN.y,-SUN.z,SUN.z]}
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
let SKY=null;setEnv();const en=v=>Math.min(255,Math.sqrt(v/4)*255+.5),cl=v=>Math.max(0,Math.min(255,(v*.45+.5)*255));
const MEM=new Map();let DB=null;const db=()=>DB||=new Promise((ok,no)=>{const r=indexedDB.open('dfps-gi',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(r.error)});
export class GI{
  constructor(){const n=NX*NY*NZ;this.E=new Float32Array(n*3);this.F=new Float32Array(n);this.N=new Float32Array(n);this.nl=[];this.sky=0;this.a=new Uint8Array(n*4);this.b=new Uint8Array(n*4);this.lamps=[];this.ext=[];this.q0=[];this.q1=[];this.dq=[];this.h0=this.h1=0;this.eye=null;this.up=0;this.mark=new Uint8Array(n);
    const mk=d=>{const t=new THREE.Data3DTexture(d,NX,NY,NZ);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=4;t.needsUpdate=true;return t};
    this.t0=mk(this.a);this.t1=mk(this.b);this.org=new THREE.Vector3(B.x0,0,B.z0);this.inv=new THREE.Vector3(1/(NX*GS),1/(NY*PY),1/(NZ*GS));this.gs=GS;this.dim=[NX,NY,NZ]}
  at(x,y,z,o=[0,0,0]){const i=Math.min(NX-1,Math.max(0,Math.floor((x-B.x0)/GS))),j=Math.min(NY-1,Math.max(0,Math.floor(y/PY))),k=Math.min(NZ-1,Math.max(0,Math.floor((z-B.z0)/GS))),q=(i+NX*(j+NY*k))*3;const f=this.F[q/3],n=this.N[q/3],c=DAY.c,l=DAY.n;for(let i=0;i<3;i++)o[i]=this.E[q+i]*(1+(c[i]-1)*f)+l[i]*n;return o}
  probe(p){
    const i=p%NX,j=((p/NX)|0)%NY,k=(p/(NX*NY))|0,x=B.x0+(i+.5)*GS,y=(j+.5)*PY,z=B.z0+(k+.5)*GS,E=this.E,F=this.F,N=this.N;let r=0,g=0,b=0,lx=0,ly=0,lz=0,sv=0,s0=0,nt=0;   // s0 = ile z tego dało niebo i słońce, nt = nocne latarnie
    const RC=this.rc,rd=RC&&this.rcR,o0=p*NR;
    // trafienie promienia w jednej liczbie: numer sondy przy trafionej ścianie, materiał, strona ściany i czy świeci na nią słońce (-1 = niebo)
    for(let n=0;n<NR;n++){const d=DIR[n];let v;
      if(rd)v=RC[o0+n];else{const t=march(x,y,z,d[0],d[1],d[2],46);if(t<0)v=-1;else{const h=H.i,al=h<0?ENV.al|0:vox.alb[h],ax=H.ax,s=H.s,f=ax*2+(s>0?1:0),hx=x+d[0]*(t-.03),hy=y+d[1]*(t-.03),hz=z+d[2]*(t-.03);
        const a=Math.min(NX-1,Math.max(0,Math.floor((hx+(ax==0?s*.5:0)-B.x0)/GS))),c=Math.min(NY-1,Math.max(0,Math.floor((hy+(ax==1?s*.4:0))/PY))),e=Math.min(NZ-1,Math.max(0,Math.floor((hz+(ax==2?s*.5:0)-B.z0)/GS)));
        v=a+NX*(c+NY*e)|(al<ALB.length?al:1)<<22|f<<26;if(SN[f]>0&&march(hx+(ax==0?s*.05:0),Math.max(.02,hy),hz+(ax==2?s*.05:0),SUN.x,SUN.y,SUN.z,60)<0)v|=1<<29}if(RC)RC[o0+n]=v}
      let cr,cg,cb;if(v<0){const S=d[1]<-.02?ENV.gr:(sv++,SKY[n]);cr=S[0];cg=S[1];cb=S[2];s0+=cr+cg+cb}
      else{const e=v&4194303,q=e*3,al=ALB[v>>22&15];cr=cg=cb=0;if(v>>29&1){const nl=SN[v>>26&7];cr=SUNCOL[0]*nl*al[0]/3.14;cg=SUNCOL[1]*nl*al[1]/3.14;cb=SUNCOL[2]*nl*al[2]/3.14;s0+=cr+cg+cb}
        const b0=E[q]*al[0]*.92,b1=E[q+1]*al[1]*.92,b2=E[q+2]*al[2]*.92;cr+=b0;cg+=b1;cb+=b2;s0+=(b0+b1+b2)*F[e];nt+=N[e]*(al[0]+al[1]+al[2])*.3067}
      r+=cr;g+=cg;b+=cb;const l=(cr+cg+cb)/3;lx+=d[0]*l;ly+=d[1]*l;lz+=d[2]*l}
    r/=NR;g/=NR;b/=NR;s0/=NR;nt/=NR;lx/=NR;ly/=NR;lz/=NR;
    const LC=this.lc,w0=p*7;if(LC&&this.lcR){r+=LC[w0];g+=LC[w0+1];b+=LC[w0+2];lx+=LC[w0+3];ly+=LC[w0+4];lz+=LC[w0+5];nt+=LC[w0+6]}else{let R=0,G=0,Bl=0,X=0,Y=0,Zz=0,T=0;
    for(let q=this.mute?1:0;q<2;q++)for(const m of q?this.ext:this.lamps){if(!m.on)continue;const dx=m.x-x,dy=m.y-.15-y,dz=m.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>90)continue;const d=Math.sqrt(d2),t=march(x,y,z,dx/d,dy/d,dz/d,d-.25);if(t>=0)continue;const w=m.p*.62/(1+d2*.55)*Math.max(0,1-d2/90);R+=m.c[0]*w;G+=m.c[1]*w;Bl+=m.c[2]*w;const l=w*(m.c[0]+m.c[1]+m.c[2])/3;X+=dx/d*l;Y+=dy/d*l;Zz+=dz/d*l}
    for(const m of this.nl){if(!m.on)continue;const dx=m.x-x,dy=m.y-.15-y,dz=m.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>90)continue;const d=Math.sqrt(d2);if(march(x,y,z,dx/d,dy/d,dz/d,d-.25)<0)T+=m.p*.62/(1+d2*.55)*Math.max(0,1-d2/90)}
    r+=R;g+=G;b+=Bl;lx+=X;ly+=Y;lz+=Zz;nt+=T;if(LC){LC[w0]=R;LC[w0+1]=G;LC[w0+2]=Bl;LC[w0+3]=X;LC[w0+4]=Y;LC[w0+5]=Zz;LC[w0+6]=T}}
    const f=F[p]=Math.min(1,s0/(r+g+b+1e-5));N[p]=nt;E[p*3]=r;E[p*3+1]=g;E[p*3+2]=b;const o=p*4,l=(r+g+b)/3+1e-4;this.a[o]=en(r);this.a[o+1]=en(g);this.a[o+2]=en(b);this.a[o+3]=en(nt);
    this.b[o]=cl(lx/l);this.b[o+1]=cl(ly/l);this.b[o+2]=cl(lz/l);this.b[o+3]=this.sky?Math.min(255,sv/NR*2*255):f*255}
  // sonda zamknięta w skale albo murze jest czarna i przyciemniałaby powierzchnię tuż obok; dostaje więc średnią z jasnych sąsiadek
  solid(p){const i=p%NX,j=((p/NX)|0)%NY,k=(p/(NX*NY))|0,q=vIdx(B.x0+(i+.5)*GS,(j+.5)*PY,B.z0+(k+.5)*GS);if(q<0)return false;const D=vox.data;if(D[q])return true;const J=VX*VZ;return this.E[p*3+1]<.03&&(D[q-1]>0)+(D[q+1]>0)+(D[q-VX]>0)+(D[q+VX]>0)+(q>=J&&D[q-J]>0||q<J)+(D[q+J]>0)>2}
  fill(p){const E=this.E,a=this.a,b=this.b,i=p%NX,j=((p/NX)|0)%NY,k=(p/(NX*NY))|0;let n=0,r=0,g=0,c=0,f=0,t=0,x=0,y=0,z=0,s=0;for(let w=-1;w<2;w++)for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=i+u,Y=j+v,Z=k+w;if(X<0||Y<0||Z<0||X>=NX||Y>=NY||Z>=NZ)continue;const q=X+NX*(Y+NY*Z);if(q===p||(this.S?.[q]??this.solid(q)))continue;const m=1/(Math.abs(u)+Math.abs(v)+Math.abs(w));n+=m;r+=E[q*3]*m;g+=E[q*3+1]*m;c+=E[q*3+2]*m;f+=this.F[q]*m;t+=this.N[q]*m;x+=b[q*4]*m;y+=b[q*4+1]*m;z+=b[q*4+2]*m;s+=b[q*4+3]*m}
    if(!n)return false;n=1/n;const o=p*4;E[p*3]=r*n;E[p*3+1]=g*n;E[p*3+2]=c*n;this.F[p]=f*n;this.N[p]=t*n;a[o]=en(r*n);a[o+1]=en(g*n);a[o+2]=en(c*n);a[o+3]=en(t*n);b[o]=x*n;b[o+1]=y*n;b[o+2]=z*n;b[o+3]=s*n;return true}
  fills(){const n=NX*NY*NZ,S=this.S=new Uint8Array(n);for(let p=0;p<n;p++)S[p]=this.solid(p)?1:0;for(let q=0;q<4;q++){const L=[];for(let p=0;p<n;p++)if(S[p]&&this.fill(p))L.push(p);for(const p of L)S[p]=0}this.S=null}
  // drugie przejście (światło odbite) korzysta z promieni zapamiętanych w pierwszym; gotowy wynik zostaje na urządzeniu, więc ta sama mapa następnym razem jest od razu
  *full(passes=2){const n=NX*NY*NZ,m=this.mute?1:0,k=this.key(),S=[MEM.get(this.id+m),this.st?.[m]].find(s=>s?.k===k&&s.a.length===n*4);if(S){this.back(S);return}
    this.rcR=!!this.rc;this.rc||=new Int32Array(n*NR);this.lc=new Float32Array(n*7);this.lcR=false;
    for(let q=0;q<passes;q++){for(let p=0;p<n;p++){this.probe(p);if(p%600==599)yield(q*n+p)/(n*passes)}this.rcR=this.lcR=true}
    this.fills();if(!this.hold)this.rc=null;this.lc=null;this.t0.needsUpdate=this.t1.needsUpdate=true;if(this.id)this.save({k,a:this.a.slice(),b:this.b.slice(),f:Uint8Array.from(this.F,v=>v*255+.5)},m)}
  key(){let h=2166136261;const f=a=>{for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619)};f(vox.data);f(vox.alb);const t=JSON.stringify([3,this.sky,ENV,this.mute?0:this.lamps.map(l=>l.on?[l.x,l.y,l.z,l.p,l.c]:0),this.ext.length,this.nl.map(l=>l.on?[l.x,l.y,l.z,l.p]:0)]);for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h>>>0}
  back(S){this.a.set(S.a);this.b.set(S.b);for(let p=0,n=NX*NY*NZ;p<n;p++){for(let c=0;c<3;c++)this.E[p*3+c]=(S.a[p*4+c]/255)**2*4;this.N[p]=(S.a[p*4+3]/255)**2*4;this.F[p]=S.f[p]/255}this.t0.needsUpdate=this.t1.needsUpdate=true}
  save(o,m){const k=this.id+m;MEM.delete(k);MEM.set(k,o);if(MEM.size>4)MEM.delete(MEM.keys().next().value);db().then(d=>d.transaction('m','readwrite').objectStore('m').put(o,k)).catch(()=>{})}
  async load(id){this.id=id;this.st=null;try{this.st=await Promise.race([db().then(d=>new Promise((ok,no)=>{const s=d.transaction('m').objectStore('m'),o={};let n=0;for(const m of[0,1]){const r=s.get(id+m);r.onsuccess=()=>{o[m]=r.result;if(++n===2)ok(o)};r.onerror=no}})),new Promise(f=>setTimeout(f,600))])}catch(e){}}
  // przeliczane są tylko sondy, które widzą zmienione miejsce (za ścianą nic się nie zmieniło); blisko gracza od razu, daleko powoli w tle
  dirty(x,y,z,r=7){this.log?.push([x,y,z,r]);for(const q of this.dq)if(Math.abs(q[0]-x)+Math.abs(q[1]-y)+Math.abs(q[2]-z)<1.6){q[3]=Math.max(q[3],r);return}this.dq.push([x,y,z,r])}
  mark_(x,y,z,r){const e=this.eye,far=e&&Math.hypot(e.x-x,e.z-z)>22,l=[];for(let k=Math.max(0,Math.floor((z-r-B.z0)/GS));k<Math.min(NZ,(z+r-B.z0)/GS);k++)for(let j=0;j<NY;j++)for(let i=Math.max(0,Math.floor((x-r-B.x0)/GS));i<Math.min(NX,(x+r-B.x0)/GS);i++){const d=Math.hypot((i+.5)*GS+B.x0-x,(j+.5)*PY-y,(k+.5)*GS+B.z0-z),p=i+NX*(j+NY*k);if(d<r&&this.mark[p]!==1&&(far?!this.mark[p]:1)){if(d>2.6){const X=(i+.5)*GS+B.x0,Y=(j+.5)*PY,W=(k+.5)*GS+B.z0;if(march(X,Y,W,(x-X)/d,(y-Y)/d,(z-W)/d,d-.75)>=0)continue}this.mark[p]=far?2:1;l.push(d,p)}}
    const n=l.length/2,o=Array.from({length:n},(_,i)=>i).sort((a,b)=>l[a*2]-l[b*2]),Q=far?this.q1:this.q0;for(const i of o)Q.push(l[i*2+1])}
  update(budgetMs,eye){this.eye=eye||null;for(let i=0;i<(budgetMs>1.5?2:1)&&this.dq.length;i++)this.mark_(...this.dq.shift());const a=this.q0,b=this.q1;if(this.h0<a.length||this.h1<b.length){const t=performance.now();let n=0;
      while(this.h0<a.length&&(n<3||performance.now()-t<budgetMs)){const p=a[this.h0++];this.mark[p]=0;this.probe(p);if(this.solid(p))this.fill(p);n++}if(this.h0>=a.length&&this.h0){a.length=0;this.h0=0}
      if(!this.h0&&n<8){const k=budgetMs*(n?.2:.4);n=0;while(this.h1<b.length&&(n<3||performance.now()-t<k)){const p=b[this.h1++];n++;if(this.mark[p]!==2)continue;this.mark[p]=0;this.probe(p)}if(this.h1>=b.length){b.length=0;this.h1=0}}
      this.up=1}
    // cała siatka idzie do karty graficznej najwyżej co trzecią klatkę
    if(this.up&&(this.sk=(this.sk||0)+1)>=(GS>1?4:3)){this.sk=0;this.up=0;this.t0.needsUpdate=this.t1.needsUpdate=true}}
  // światło policzone wcześniej i zapisane w obrazkach: trzy warstwy RGB (jasność, kierunek, a w ostatniej udział nieba i nocne latarnie), w każdej sześć poziomów jeden pod drugim
  bake(im){const n=NX*NY*NZ;for(let p=0;p<n;p++){const o=p*4;for(let c=0;c<3;c++){const v=im[0][o+c];this.a[o+c]=v;this.E[p*3+c]=(v/255)**2*4;this.b[o+c]=im[1][o+c]}const n=im[2][o+1];this.a[o+3]=n;this.N[p]=(n/255)**2*4;this.b[o+3]=im[2][o];this.F[p]=im[2][o]/255}this.t0.needsUpdate=this.t1.needsUpdate=true}
}
