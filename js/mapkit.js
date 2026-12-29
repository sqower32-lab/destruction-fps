// Zestaw do budowania map: ściany z otworami, stropy, schody, balustrady, kable, a dla nowych map także domy, skarpy, rampy i belki.
import * as THREE from 'three';
import {L,STAIR,GRP} from './config.js';
import {rng} from './util.js';
import {fillBox} from './gi.js';
import {A} from './assets.js';
export const F1=3.5,WH=3.2,RF=6.7;
const WHITE=[1,1,1];
export function kit(w,nav,o_={}){
  const R=rng(o_.seed||11),fr_=L[o_.frame||'planks'],ft_=o_.fc||[1.45,1.4,1.3];
  w.loose=[];const f=(l,c=WHITE)=>({l:L[l],c}),S=(...a)=>w.solid(...a);
  // --- ściana z otworami, dzielona na panele do 3 m ---
  function wall(ax,at,a,b,y,m,neg,pos,o={}){
    const T=o.T||(m==='drywall'?.12:m==='wood'?.08:m==='metal'?.06:.24),h=o.h||WH,ps=[],op=(o.open||[]).slice().sort((p,q)=>p.p-q.p),run=[];let last=[];const fa=ax==='x'?pos:neg,fb=ax==='x'?neg:pos,all=m!=='brick';
    const mk=(u0,u1,v0,v1,an)=>{const p=w.panel({m,ax,o:ax==='x'?[u0,y+v0,at]:[at,y+v0,u0],W:u1-u0,H:v1-v0,T,fa,fb,anc:an,y0:y,run});run.push(p);return p};
    const link=(l,r)=>{for(const p of l)p.pr=r;for(const p of r)p.pl=l};
    const seg=(u0,u1)=>{let u=u0;while(u<u1-.01){let e=Math.min(u1,Math.floor(u+3.001));if(u1-e<.8)e=u1;const p=mk(u,e,0,h,{b:1,t:all||o.top});link(last,[p]);if(!last.length)p.endL=1;last=[p];u=e}};
    let u=a;for(const q of op){const w0=q.w||1,x0=q.p-w0/2,x1=q.p+w0/2;if(x0>u+.01)seg(u,x0);const left=last,parts=[];
      if(q.k==='win'){const y0=q.y0??1,hh=q.h??1.2,s=mk(x0,x1,0,y0,{b:1}),t=y0+hh<h-.05?mk(x0,x1,y0+hh,h,{t:1}):null;parts.push(s);if(t)parts.push(t);link(left,parts);if(!left.length)parts.forEach(p=>p.endL=1);
        const px=ax==='x'?q.p:at,pz=ax==='x'?at:q.p;if(q.glass!==0)q.pane=w.addPane(px,y+y0+hh/2,pz,w0-.08,hh-.08,ax,parts);if(o.out&&q.pane)q.pane.out=o.out;
        const st=w.batch.i.length,bar=(c0,c1,v0,v1,t=.05)=>ax==='x'?w.batch.box(c0,y+v0,at-t,c1,y+v1,at+t,fr_,ft_):w.batch.box(at-t,y+v0,c0,at+t,y+v1,c1,fr_,ft_);if(!q.slot){bar(x0,x1,y0,y0+.06,.07);bar(x0,x1,y0+hh-.05,y0+hh);bar(x0,x0+.05,y0,y0+hh);bar(x1-.05,x1,y0,y0+hh)}for(let i=1;i<Math.round(w0/.75)&&!q.slot;i++){const c=x0+w0*i/Math.round(w0/.75);bar(c-.02,c+.02,y0,y0+hh,.03)}if(hh>1&&!q.slot)bar(x0,x1,y0+hh*.68,y0+hh*.68+.035,.03);
        q.deco={range:[st,w.batch.i.length-st],links:[...parts,...left],pos:new THREE.Vector3(px,y+y0+hh/2,pz)}}
      else if(q.k==='gate'){const g=w.panel({m:'metal',ax,o:ax==='x'?[x0,y,at]:[at,y,x0],W:w0,H:h,T:.06,fa:f(o_.gate||'corrugated',q.c||[1.1,1.0,.8]),fb:f(o_.gate||'corrugated',q.c||[1.1,1.0,.8]),anc:{t:1,l:1,r:1},y0:y});g.run=[g];g.endL=g.endR=1;g.freeEnds=1}
      else{const hh=q.h||2.1,t=mk(x0,x1,hh,h,{t:1});parts.push(t);link(left,parts);if(!left.length)t.endL=1;if(q.leaf!==0)w.addDoor(ax,ax==='x'?x0:at,y,ax==='x'?at:x0,w0,hh,q.leaf||'wood',{t:q.t||o_.dt,l:o_.leaf});
        if(w0<1.1){const m4=new THREE.Matrix4().makeRotationY(ax==='x'?0:Math.PI/2).setPosition(ax==='x'?q.p:at,y,ax==='x'?at:q.p);const st=w.batch.i.length,H_=(c0,c1,v0,v1)=>ax==='x'?w.batch.box(c0,y+v0,at-.16,c1,y+v1,at+.16,fr_,ft_):w.batch.box(at-.16,y+v0,c0,at+.16,y+v1,c1,fr_,ft_);let r;if(o_.leaf){H_(x0-.07,x0+.03,0,hh+.07);H_(x1-.03,x1+.07,0,hh+.07);H_(x0+.03,x1-.03,hh-.03,hh+.07);r=[st,w.batch.i.length-st]}else r=w.batch.geo(w.props_('door_frame').geo,m4);q.deco={range:r,links:[...parts,...left],pos:new THREE.Vector3(ax==='x'?q.p:at,y+1,ax==='x'?at:q.p)}}}
      if(parts.length)last=parts;else last=[];u=x1;q.after=last;ps.push(q)}
    if(u<b-.01)seg(u,b);if(last.length)last.forEach(p=>p.endR=1);
    for(const q of ps)if(q.deco){for(const p of q.after)for(const r of p.pr||[])q.deco.links.push(r);for(const p of q.deco.links)(p.deco=p.deco||[]).push(q.deco)}
    return run}
  w.props_=t=>w.propDefs[t];
  const col=(x,z,y,h=WH,s=.2)=>(o_.inner?o_.inner(x,z):true)?w.panel({m:'concrete',ax:'x',o:[x-s,y,z],W:2*s,H:h,T:2*s,fa:f(o_.cl||'concrete',o_.ct||[.92,.92,.92]),fb:f(o_.cl||'concrete',o_.ct||[.92,.92,.92]),edge:L[o_.ce||'concrete'],anc:{b:1,t:1},y0:y,tough:2.6,column:1}):S(x-s,y,z-s,x+s,y+h,z+s,'concrete',{t:[.92,.92,.92]});
  const P=(t,x,y,z,ry=0,o)=>w.addProp(t,x,y,z,ry,o),lamp=(x,y,z,o)=>w.addLamp(x,y,z,o_.lc?{c:o_.lc,...o}:o);
  const win=(p,wd=1.5,o={})=>({k:'win',p,w:wd,...o}),door=(p,o={})=>({k:'door',p,w:1,...o}),gate=(p,wd,o={})=>({k:'gate',p,w:wd,...o});
  const pl=f('plaster'),pw=f('plaster',[1.08,1.05,.98]),lm=f('lamperia'),bk=f('brick'),bk2=f('brick',[1.12,1.02,.96]),wp=f('wallpaper'),wpg=f('wallpaper',[.86,1.02,.98]),cc=f('concrete'),co=f('corrugated'),wd=f('planks',[1.15,1.05,.95]);
  const fl=(x0,z0,x1,z1,l,t,y=0)=>S(x0,y,z0,x1,y+.012,z1,[null,null,l,null,null,null],{t,nocol:1,novox:1,nonav:1});
  // płyty stropu i dachu: osobne elementy 3x3 m, które mogą się zapaść
  const tile=(x0,z0,x1,z1,y,T,m_,top,bot,o={})=>{const cut=(a,b)=>{const n=Math.max(1,Math.ceil((b-a)/3.4)),r=[a];for(let i=1;i<n;i++)r.push(Math.round((a+(b-a)*i/n)*2)/2);r.push(b);return r},X=cut(x0,x1),Z=cut(z0,z1);for(let i=0;i<X.length-1;i++)for(let k=0;k<Z.length-1;k++)w.panel({m:m_,ax:'y',o:[X[i],y,Z[k]],W:X[i+1]-X[i],H:Z[k+1]-Z[k],T,fa:f(bot),fb:f(top,o.t),anc:{b:1,t:1,l:1,r:1},y0:0,floor:1,tough:o.tough||2.3})};
  const slab=(x0,z0,x1,z1,top,bot='ceiling',t)=>tile(x0,z0,x1,z1,F1-.15,.3,'concrete',top,bot,{t});
  const rf=(x0,z0,x1,z1,bot)=>bot?tile(x0,z0,x1,z1,RF+.06,.07,'metal','corrugated',bot,{t:[.8,.8,.8],tough:1.7}):tile(x0,z0,x1,z1,RF+.15,.3,'concrete','ground','plaster');
  const cable=(a,b,s,r=.012)=>{const m=[(a[0]+b[0])/2,Math.min(a[1],b[1])-s,(a[2]+b[2])/2],g=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a),new THREE.Vector3(...m),new THREE.Vector3(...b)),9,r,4),n=g.attributes.position.count;g.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(L.plastic),1));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(.07),3));const rg=w.batch.geo(g,new THREE.Matrix4());(w.cab=w.cab||[]).push({a,b,range:rg});w.loose.push({range:rg,x:b[0],y:(a[1]>5?6.7:3.2),z:b[2],x0:Math.min(a[0],b[0]),x1:Math.max(a[0],b[0]),z0:Math.min(a[2],b[2]),z1:Math.max(a[2],b[2]),hang:1})};
  // --- część dla nowych map ---
  const NOI=(x,y=0,s=0)=>{const h=(a,b)=>{const q=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return q-Math.floor(q)},i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b};
  // siatka punktów (rzędy × kolumny) dołączana do zbiorczej geometrii, z gładkimi normalnymi
  function sheet(P,lay,t,uv,flip){const b=w.batch,H=P.length,W=P[0].length,k=b.p.length/3,N=P.map(r=>r.map(()=>[0,0,0])),X=(a,c,d)=>{const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];return[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]};
    for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){const n=X(P[j][i],P[j][i+1],P[j+1][i]);if(flip)for(let q=0;q<3;q++)n[q]*=-1;for(const[a,c]of[[j,i],[j,i+1],[j+1,i],[j+1,i+1]])for(let q=0;q<3;q++)N[a][c][q]+=n[q];const p=k+j*W+i;flip?b.i.push(p,p+W,p+1,p+1,p+W,p+W+1):b.i.push(p,p+1,p+W,p+1,p+W+1,p+W)}
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const n=N[j][i],l=Math.hypot(...n)||1,c=typeof t==='function'?t(P[j][i],j,i):t;b.p.push(...P[j][i]);b.n.push(n[0]/l,n[1]/l,n[2]/l);b.u.push(...uv(P[j][i],j,i));b.l.push(L[lay]);b.c.push(c[0]/2,c[1]/2,c[2]/2)}}
  // skalna skarpa na skraju mapy: side = strona, z której stoi ściana ('n','s','w','e')
  function cliff(side,a,b,at,h=6.5,o={}){const n=Math.round((b-a)/1.6),rows=7,P=[],sg=side==='n'||side==='w'?1:-1,sd=o.seed||side.charCodeAt(0);for(let j=0;j<=rows;j++){const r=[],f=j/rows;for(let i=0;i<=n;i++){const u=a+(b-a)*i/n,q=NOI(u*.16,j*.4,sd)*2.6+NOI(u*.55,j*1.1,sd+3)*1.1,y=o.capY?f*(o.capY+.08+.5*NOI(u*.12,0,sd+9))-.2*(1-f):f*h*(.82+.5*NOI(u*.12,0,sd+9))-.2,d=sg*(2.1-q-f*1.7+(j%2)*.25);r.push(side==='n'||side==='s'?[u,y,at+d]:[at+d,y,u])}P.push(r)}const xz=side==='n'||side==='s';/* podstawa skały sięga pod skraj ziemi, żeby nie było szpary, przez którą widać niebo */P[0]=P[0].map(v=>[v[0],-.06,v[2]]);P.unshift(P[0].map(v=>xz?[v[0],-.05,at+sg*.5]:[at+sg*.5,-.05,v[2]]));sheet(P,o.lay||'rock',p=>{const k=.72+.34*NOI(p[0]*.4+p[2]*.4,p[1]*.7,5);return[k*(o.t?.[0]??1),k*(o.t?.[1]??1),k*(o.t?.[2]??1)]},p=>[(xz?p[0]:p[2])/2.6,(p[1]-sg*((xz?p[2]:p[0])-at)*.8)/2.6],side==='s'||side==='w');
    let TP=null;if(o.top){const tw=o.tw||7,cy=p=>(o.capY||p[1])-.02,T=P[rows].map(p=>xz?[p[0],cy(p),p[2]-sg*tw]:[p[0]-sg*tw,cy(p),p[2]]);TP=[P[rows],T];sheet(TP,o.top,[1,1,1],p=>[p[0]/3.3,p[2]/3.3],side==='n'||side==='e')}
    const top=o.capY?o.capY+.12:h+3;
    { // kolizja idzie po skale; za nią i nad nią zostaje gładka granica mapy, a płaskowyż ma swój wierzch
      const Q=new Float32Array(P.flat(2)),I=[],C=n+1;for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const k=j*C+i;I.push(k,k+1,k+C,k+1,k+C+1,k+C)}w.addTri([Q,new Uint32Array(I)],null,{t:'s',lay:'rock'});if(TP){const T=new Float32Array(TP.flat(2)),J=[];for(let i=0;i<n;i++)J.push(i,i+1,i+C,i+1,i+C+1,i+C);w.addTri([T,new Uint32Array(J)],null,{t:'s',lay:o.top})}const ym=h*.72,B=(y0,y1,f,e=4.6)=>w.limit(xz?[[(a+b)/2,(y0+y1)/2,at-sg*(f+e)/2],[(b-a)/2,(y1-y0)/2,(e-f)/2]]:[[at-sg*(f+e)/2,(y0+y1)/2,(a+b)/2],[(e-f)/2,(y1-y0)/2,(b-a)/2]]);if(o.capY)B(-1,top-.15,3.2,3.4);else{B(-1,ym,3.4);B(ym,top,1)}}const e=xz?[a,0,at-2.2,b,h-1,at+2.2]:[at-2.2,0,a,at+2.2,h-1,b];fillBox(...e,1,0);nav.boxes.push(xz?[a,.5,at-.6-(sg<0?.6:0),b,6,at+.6+(sg>0?.6:0)]:[at-.6-(sg<0?.6:0),.5,a,at+.6+(sg>0?.6:0),6,b])}
  // rampa: klin z ziemi albo desek; pojazd może się z niej wybić
  function ramp(x0,z0,x1,z1,dir,h,lay='planks',t=WHITE){const X=dir.endsWith('x'),neg=dir[0]==='-',H=(x,z)=>{const k=X?(x-x0)/(x1-x0):(z-z0)/(z1-z0);return(neg?1-k:k)*h},c=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],T=c.map(([x,z])=>[x,H(x,z)+.001,z]),B0=c.map(([x,z])=>[x,-.05,z]),b=w.batch,l=L[lay],uvT=q=>[q[0]/2,q[2]/2],uvS=q=>[(q[0]+q[2])/2,q[1]/2],nl=Math.hypot(X?x1-x0:z1-z0,h),s=(neg?1:-1)*h/nl,cy=(X?x1-x0:z1-z0)/nl;b.quad(T[3],T[2],T[1],T[0],[X?s:0,cy,X?0:s],l,t,uvT);const sd=[[0,1,[0,0,-1]],[1,2,[1,0,0]],[2,3,[0,0,1]],[3,0,[-1,0,0]]],d=t.map(v=>v*.8);for(const[i,j,n]of sd)b.quad(B0[j],B0[i],T[i],T[j],n,l,d,uvS);
    const P=new Float32Array([...T,...B0].flat()),k=w.rw.createCollider(w.R.ColliderDesc.convexHull(P).setCollisionGroups(GRP.world).setFriction(.9));w.cols.set(k.handle,{t:'s',lay});nav.ramp(x0,z0,x1,z1,dir,0,h)}
  // podest: niski blok, na który prowadzi rampa
  const deck=(x0,z0,x1,z1,h,lay,t)=>{S(x0,0,z0,x1,h,z1,lay,{t,nonav:1});nav.ramp(x0,z0,x1,z1,'f',h,h)};
  // belka między dwoma punktami, pod dowolnym kątem
  function beam(a,b,wd,ht,lay,t=WHITE,solid=1){const A=new THREE.Vector3(...a),Bv=new THREE.Vector3(...b),d=Bv.clone().sub(A),ln=d.length(),g=new THREE.BoxGeometry(ln,ht,wd),n=g.attributes.position.count,q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),d.clone().normalize()),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<n;i++)u.setXY(i,(p.getX(i)+p.getZ(i))/2,(p.getY(i)+p.getZ(i)*.7)/2);g.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(L[lay]),1));const cl=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)cl[i*3+k]=t[k]/2;g.setAttribute('color',new THREE.BufferAttribute(cl,3));const c=A.add(Bv).multiplyScalar(.5);w.batch.geo(g,new THREE.Matrix4().compose(c,q,new THREE.Vector3(1,1,1)));if(solid){const k=w.rw.createCollider(w.R.ColliderDesc.cuboid(ln/2,ht/2,wd/2).setTranslation(c.x,c.y,c.z).setRotation(q).setCollisionGroups(GRP.world));w.cols.set(k.handle,{t:'s',lay})}}
  // prostokąt bez dziury na schody -> lista prostokątów
  const split=(r,h)=>{if(!h)return[r];const[a,b,c,d]=r,[x0,z0,x1,z1]=h,o=[];if(z0>b+.2)o.push([a,b,c,z0]);if(z1<d-.2)o.push([a,z1,c,d]);if(x0>a+.2)o.push([a,Math.max(b,z0),x0,Math.min(d,z1)]);if(x1<c-.2)o.push([x1,Math.max(b,z0),c,Math.min(d,z1)]);return o};
  // Dom: ściany zewnętrzne z oknami co ok. 3,4 m, stropy, dach, słupy i schody. Bez wieńca, więc całość może runąć.
  // d = otwory [strona,środek,szerokość,rodzaj,poziom], st = [x0,z0,x1,z1,kierunek], rooms = [oś,linia,od,do,poziom,otwory,materiał]
  function house(h){const{x0,z0,x1,z1,n=1,m='brick',out=f('brick'),inn=f('plaster'),um=m,uo=out,ui=inn,floor='concrete',up='planks',roof='concrete',rt='concrete',d=[],st,win_=1,step=3.4,ww=1.6}=h,T=m==='metal'?.08:.24;(w.houses=w.houses||[]).push([x0,z0,x1,z1,n,h.keep?1:0]);
    const F={n:['x',z0,x0,x1,1],s:['x',z1,x0,x1,0],w:['z',x0,z0,z1,1],e:['z',x1,z0,z1,0]};
    for(let lv=0;lv<n;lv++)for(const s in F){const[ax,at,a,b,neg]=F[s],y=lv*F1,op=d.filter(q=>q[0]===s&&(q[4]||0)===lv).map(q=>({k:q[3]==='gate'?'gate':'door',p:q[1],w:q[2]||1,h:q[3]==='gate'?undefined:q[2]>1.2?2.5:2.1,leaf:q[3]==='gate'?undefined:q[3]===0?0:q[3]||'wood',c:h.gc,t:h.dt}));
      for(const q of h.bw||[])if(q[0]===s&&(q[2]||0)===lv){const wd_=q[3]||1.7;op.push({k:'win',p:q[1],w:wd_,y0:.9,h:1.4,glass:0});(w.zb=w.zb||[]).push({x:ax==='x'?q[1]:at,z:ax==='x'?at:q[1],y:y+1.6,y0:y,ax,w:wd_-.1,h:1.4,in:ax==='x'?[q[1],at+(neg?1:-1)]:[at+(neg?1:-1),q[1]]})}for(const q of h.sl||[])if(q[0]===s&&(q[2]||0)===lv)op.push({k:'win',p:q[1],w:q[3],y0:.92,h:.95,glass:0,slot:1});for(const q of h.wn||[])if(q[0]===s&&(q[2]||0)===lv)op.push({k:'win',p:q[1],w:q[3]||1.6});if(win_&&!(h.blind||'').includes(s+lv)){const k=Math.max(1,Math.round((b-a)/step));for(let i=0;i<k;i++){const p=a+(b-a)*(i+.5)/k,q=ww*(lv&&um==='metal'?1.4:1);if(op.every(o=>Math.abs(o.p-p)>(o.w+q)/2+.45)&&p-q/2>a+.5&&p+q/2<b-.5)op.push({k:'win',p,w:q,y0:h.wy??(lv&&um==='metal'?1.2:undefined),h:h.wh})}}
      const M_=lv?um:m,o=lv?uo:out,i=lv?ui:inn;
      // nad halą bez stropu dolna ściana sięga od razu do górnej, żeby nie było szczeliny
      let sg=[[a,b,WH]];if(!lv&&n>1&&h.half){const[p,q,r,t]=h.half,on=ax==='x'?at>q-.1&&at<t+.1:at>p-.1&&at<r+.1,l0=ax==='x'?p:q,l1=ax==='x'?r:t;sg=!on?[[a,b,F1]]:[[a,l0,F1],[l0,l1,WH],[l1,b,F1]].filter(s=>s[1]-s[0]>.3)}
      for(const[p,q,H_]of sg)for(const k of wall(ax,at,p,q,y,M_,neg?o:i,neg?i:o,{h:H_,out:neg?-1:1,open:op.filter(s=>s.p>p&&s.p<q),T:M_==='metal'?.08:T}))k.outer=1}
    for(let lv=0;lv<n;lv++)for(const x of[x0,x1])for(const z of[z0,z1])col(x,z,lv*F1,WH,.17);for(const[x,z,l=0]of h.cols||[])col(x,z,l*F1,WH,.17);
    fl(x0,z0,x1,z1,floor,h.ft);const hole=st&&[st[0],st[1],st[2],st[3]];
    if(n>1){for(const r of split(h.half||[x0,z0,x1,z1],hole))slab(...r,up,h.ceil||'ceiling');for(const r of h.roofs||[[x0,z0,x1,z1]])h.skin?tile(r[0],r[1],r[2],r[3],RF+.06,.07,'metal',h.skin[0],h.skin[1],{t:h.skin[2],tough:1.7}):roof==='metal'?rf(...r,'corrugated'):tile(r[0],r[1],r[2],r[3],RF+.15,.3,'concrete',rt,'plaster')}
    else if(!h.sky)for(const r of split([x0,z0,x1,z1],hole))slab(...r,rt,h.ceil||'plaster',h.rtt);
    if(st)stairs(...st,0,20);if(hole&&h.rail!==0){const[a,b,c,e]=hole,k=st[4];if(k.endsWith('z')){if(a>x0+.5)rail(a,b,a,e,1);if(c<x1-.5)rail(c,b,c,e,1);k[0]==='-'?rail(a,e,c,e,0):rail(a,b,c,b,0)}else{if(b>z0+.5)rail(a,b,c,b,0);if(e<z1-.5)rail(a,e,c,e,0);k[0]==='-'?rail(c,b,c,e,1):rail(a,b,a,e,1)}}
    if(h.par&&n===1)for(const s in F){const[ax,at,a,b,neg]=F[s];const op=h.gap&&h.gap[0]===s?[[a,h.gap[1]],[h.gap[2],b]]:[[a,b]];for(const[p,q]of op)if(q-p>.4)for(const k of wall(ax,at,p,q,F1,m,neg?out:inn,neg?inn:out,{h:h.par}))k.outer=1}
    for(const[ax,at,a,b,lv,op,mt='drywall',c1=inn,c2=inn]of h.rooms||[])wall(ax,at,a,b,lv*F1,mt,c1,c2,{open:(op||[]).map(q=>q[2]==='win'?win(q[0],q[1]):door(q[0],{w:q[1]||1,leaf:q[2]===0?0:'wood'}))});
    for(const[x,z,l=0,o]of h.lamps||[])lamp(x,l?RF:WH,z,o);if(!h.lamps)lamp((x0+x1)/2,WH,(z0+z1)/2)}
  // schody zewnętrzne na płaski dach
  const steps=(x0,z0,x1,z1,dir)=>stairs(x0,z0,x1,z1,dir,0,20);
  // ozdobna listwa wokół domu: spada razem z nim
  const strip=(x0,z0,x1,z1,y,c,h=.16,l='steel')=>{const o={t:c,nocol:1,novox:1,nonav:1},T=w.trim=w.trim||[];T.push(S(x0-.18,y,z0-.18,x1+.18,y+h,z0-.12,l,o),S(x0-.18,y,z1+.12,x1+.18,y+h,z1+.18,l,o),S(x0-.18,y,z0-.18,x0-.12,y+h,z1+.18,l,o),S(x1+.12,y,z0-.18,x1+.18,y+h,z1+.18,l,o))};
  // drobne rośliny znikają z daleka na niższych poziomach grafiki
  const fine=(n,r)=>{if(/^(paproc|krzak|kepa|fern)/.test(n))(w.batch.det||=[]).push(r);return r};
  // gotowy duży model wtopiony w statyczną geometrię mapy
  const big=(n,x,y,z,ry=0,s=1)=>big0(n,x,y,z,ry,s,1),big0=(n,x,y,z,ry=0,s=1,ex)=>(ex&&(w.bigs=w.bigs||[]).push({n,x,y,z,m:new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s))}),0)||w.tall(A.big[n],new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s)))||w.hb&&w.cine||fine(n,w.batch.geo(A.big[n],new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s))));
  // sama kolizja, bez rysowania: pod duże modele
  const coll=(x0,y0,z0,x1,y1,z1,o={})=>{if(y1>9)w.tallBox(x0,z0,x1,z1,y1);const k_=w.addCol([[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2]],{t:'s',lay:o.lay||'metal'});if(!o.novox)fillBox(x0,y0,z0,x1,y1,z1,1,4);if(!o.nonav)nav.boxes.push([x0,y0,z0,x1,y1,z1]);if(!o.tw)(w.colls=w.colls||[]).push({k:k_,b:[x0,y0,z0,x1,y1,z1],lay:o.lay});return k_};
  // maszt albo wieża, którą da się przewrócić: model, kolizja, wysokość i wytrzymałość
  const tower=(n,x,y,z,o)=>{const range=big0(n,x,y,z,o.ry||0,o.s||1),r=o.r||.5,t={n,x,y,z,ry:o.ry,s:o.s,h:o.h,r,hp:o.hp||700,range,cols:[coll(x-r,y,z-r,x+r,y+o.h,z+r,{novox:1,tw:1})],lamps:[],glows:[]};(w.towers=w.towers||[]).push(t);return t};
  // świecące elementy: ekrany, lampy ostrzegawcze, napisy świetlne; wszystkie w jednym wywołaniu rysowania
  const glow=(x,y,z,sx,sy,sz,c,k=0,ry=0)=>{(w.glows=w.glows||[]).push({x,y,z,sx,sy,sz,c,k,ry});return w.glows.length-1};
  // pagórki i kratery: siatka z funkcji wysokości, z prawdziwą kolizją i nawigacją
  function terr(x0,z0,x1,z1,fn,lay,t=WHITE,uv=3.3){const s=.5,nx=Math.round((x1-x0)/s),nz=Math.round((z1-z0)/s),H=[];for(let j=0;j<=nz;j++){const r=[];for(let i=0;i<=nx;i++){const x=x0+i*s,z=z0+j*s,e=i&&j&&i<nx&&j<nz;r.push([x,e?fn(x,z):-.12,z])}H.push(r)}sheet(H,lay,t,p=>[p[0]/uv,p[2]/uv],true);const V_=new Float32Array(H.flat(2)),I=[],W=nx+1;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const p=j*W+i;if(Math.max(H[j][i][1],H[j][i+1][1],H[j+1][i][1],H[j+1][i+1][1])<-.02)continue;I.push(p,p+W,p+1,p+1,p+W,p+W+1);const h=(H[j][i][1]+H[j+1][i+1][1])/2;if(h>.4)fillBox(H[j][i][0],0,H[j][i][2],H[j][i][0]+s,h,H[j][i][2]+s,1,10)}
    const k=w.rw.createCollider(w.R.ColliderDesc.trimesh(V_,new Uint32Array(I)).setCollisionGroups(GRP.world).setFriction(.9));w.cols.set(k.handle,{t:'s',lay});nav.terr.push([x0,z0,x1,z1,fn])}
  // krater: wał o wysokości h na promieniu r, łagodny na zewnątrz
  const crater=(x,z,r,h,lay,t,sd=0)=>{const o=r+3.6;terr(Math.floor(x-o),Math.floor(z-o),Math.ceil(x+o),Math.ceil(z+o),(a,b)=>{const d=Math.hypot(a-x,b-z)*(1+.10*(NOI(Math.atan2(b-z,a-x)*1.6+9,0,sd)-.5)),q=d<r?Math.max(0,1-(r-d)/2.4):Math.max(0,1-(d-r)/3.4),k=q*q*(3-2*q);return h*k*(.82+.36*NOI(a*.6,b*.6,sd+2))-.05},lay,t)};
  // konsole i urządzenia: [{k, t, at:[x,y,z,obrót], …}]
  const devs=l=>{w.devs=l.map(d=>({...d,p:P('console',...d.at,{fixed:1})}))};
  const pick=l=>l[R()*l.length|0];
  function pickups(l){w.pickups=[];for(const[k,x,y,z]of l)w.pickups.push({k,p:P(k,x,y,z,R()*6,{ghost:1,nonav:1,fixed:1}),x,y,z,t:0})}
  function goals(l){w.objectives=l.map(([x,y,z,r,name])=>({p:P('server',x,y,z,r,{obj:1}),name,done:false}))}
  function stairs(x0,z0,x1,z1,dir,y0,n){const st_=[];const ax=dir.slice(-1),neg=dir[0]==='-',a=ax==='x'?x0:z0,ln=n*STAIR.run;for(let i=0;i<n;i++){const y1=y0+(i+1)*STAIR.rise,c0=neg?a+ln-(i+1)*STAIR.run:a+i*STAIR.run,c1=c0+STAIR.run,lo=Math.max(y0>0?y0-.3:0,y1-.42);const lay=o_.sl||['concrete','concrete','tile','plaster','concrete','concrete'];st_.push(ax==='x'?S(c0,lo,z0,c1,y1,z1,lay,{t:o_.sc,novox:1,nonav:1}):S(x0,lo,c0,x1,y1,c1,lay,{t:o_.sc,novox:1,nonav:1}))}(w.stairs=w.stairs||[]).push({x0,z0,x1,z1,st:st_});nav.ramp(x0,z0,x1,z1,dir,y0+.05,y0+n*STAIR.rise);w.railSt=0}
  function rail(x0,z0,x1,z1,v,y=F1){const st0=w.batch.i.length;const h=1.0,al=v?z1-z0:x1-x0,n=Math.max(1,Math.round(al/1.2)),bx=(a,b,c,d,e,g)=>S(a,b,c,d,e,g,'metal',{t:[.75,.6,.35],nocol:1,novox:1,nonav:1});const slope=o_.inner&&v&&y===F1&&z1<=22&&x0<4;for(let i=0;i<=n;i++){const x=v?x0:x0+al*i/n,z=v?z0+al*i/n:z0,b=slope?(z-16)*.583:y;bx(x-.02,b,z-.02,x+.02,b+h,z+.02)}if(!slope){for(const k of[.5,1])bx(x0-.02,y+k-.02,z0-.02,x1+.02,y+k+.02,z1+.02);const cl=w.limit([[(x0+x1)/2,y+.5,(z0+z1)/2],[Math.max(.03,(x1-x0)/2),.5,Math.max(.03,(z1-z0)/2)]]);nav.boxes.push([x0-.03,y,z0-.03,x1+.03,y+1,z1+.03]);w.loose.push({range:[st0,w.batch.i.length-st0],col:cl,x:(x0+x1)/2,y,z:(z0+z1)/2,x0,x1,z0,z1})}}

  return{f,S,wall,col,P,lamp,win,door,gate,fl,tile,slab,rf,cable,stairs,rail,sheet,cliff,ramp,deck,beam,house,steps,strip,big,coll,tower,glow,terr,crater,devs,pick,pickups,goals,R,NOI}
}
