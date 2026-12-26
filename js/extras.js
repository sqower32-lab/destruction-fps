// Żywe elementy map: woda, wodospad, metro, kolejka linowa, anteny, pochodnie, ślizgawki i bramy opuszczane w czasie alarmu.
import * as THREE from 'three';
import {A} from './assets.js';
import {M,U} from './render.js';
import {L,GRP} from './config.js';
import {clamp,damp,rnd,lerp,smooth} from './util.js';
import {domeGlass} from './void.js';
import {Smoke} from './dymy.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const N='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
// powierzchnia wody: c = barwa, k = krycie, fl = kierunek nurtu, wv = wysokość fal na otwartym morzu
export const waterMat=(c=[.10,.20,.22],{k=.62,fl=[0,0],wv=0,sp=1,hz=null}={})=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uTime,uDy:U.uDayC,uC:{value:V(...c)},uS:{value:V(...U.uSunC.value.toArray()).multiplyScalar(.06*sp)},uK:{value:k},uF:{value:new THREE.Vector2(...fl)},uW:{value:wv},uH:{value:new THREE.Vector4(...(hz||[0,0,0]),hz?1:0)}},
  vertexShader:N+'uniform float uT,uW;varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);if(uW>0.)p.y+=(sin(p.x*.11+uT*.9)+sin(p.z*.16-uT*1.1)*.7+vn(p.xz*.12+uT*.25)*1.6-1.)*uW;vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:N+'uniform float uT,uK,uW;uniform vec2 uF;uniform vec3 uC,uS,uDy;uniform vec4 uH;varying vec3 vP;void main(){vec2 q=vP.xz-uF*uT;float n=vn(q*1.3+uT*.7)*.5+vn(q*2.9-uT*1.1)*.3+vn(q*7.+uT*1.9)*.2;if(uW>0.)n=n*.6+vn(q*.23+uT*.3)*.4;vec3 v=normalize(cameraPosition-vP);float f=pow(1.-max(0.,v.y),3.);float d=length(cameraPosition-vP);gl_FragColor=vec4(uC*(.6+.8*n)+uS*smoothstep(.60,.8,n)*(uW>0.?2.4:1.)+f*uS*(uW>0.?1.2:2.2),mix(uK,.95,max(f,smoothstep(60.,150.,d))));if(uH.w>.5){float e=smoothstep(260.,2100.,d);gl_FragColor=vec4(mix(gl_FragColor.rgb,uH.rgb,e),max(gl_FragColor.a,e));}gl_FragColor.rgb*=uDy;}'});
// prostopadłościan z barwą i warstwą, gotowy pod materiał świata
export function boxGeo(sx,sy,sz,lay,t=[1,1,1]){const g=new THREE.BoxGeometry(sx,sy,sz),n=24,p=g.attributes.position,q=g.attributes.normal,u=g.attributes.uv,c=new Float32Array(n*3);for(let i=0;i<n;i++){const X=Math.abs(q.getX(i))>.5,Y=Math.abs(q.getY(i))>.5;u.setXY(i,(X?p.getZ(i):p.getX(i))/2,(Y?p.getZ(i):p.getY(i))/2);for(let k=0;k<3;k++)c[i*3+k]=t[k]/2}g.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(n).fill(L[lay]),1));g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
export class Extras{
  constructor(g){this.g=g;const w=this.w=g.w;this.list=(w.feat||[]).map(f=>{const o={...f,t:0};this['m_'+f.k]?.(o);return o});this.gates=(w.gatesX||[]).map(([ax,at,p,wd,h=3.1,ev])=>({ax,at,p,wd,h,y:h,on:false,ev,want:!!ev}));this.k=0}
  add(m,l=2){m.layers.set(l);this.w.scene.add(m);return m}
  mesh(n,p,ry=0){const m=this.add(new THREE.Mesh(A.big[n],M.world));m.position.set(...p);m.rotation.y=ry;return m}
  // --- szkło kopuły i generator grawitacji ---
  m_dome(o){const m=o.m=domeGlass(o.r,o.sq);m.position.set(...o.p);this.w.scene.add(m);o.c=this.w.addTri(m.geometry,m.updateMatrixWorld(true)||m.matrixWorld,{t:'s',lay:'metal'})}
  m_core(o){o.m=this.mesh(o.n,o.p);o.y=o.p[1]}
  u_core(o,dt){const z=this.g.vd?.zt>0,k=o.v=damp(o.v??1,z?.06:1,1.2,dt);o.m.rotation.y+=dt*1.5*k;o.m.rotation.x=Math.sin(this.w.time*.4)*.22*k+(1-k)*.5;o.m.position.y=damp(o.m.position.y,o.y-(z?.55:0)+Math.sin(this.w.time*1.1)*.05*k,2,dt);if((o.l=(o.l||0)-dt)<=0){o.l=z?.5:1.8;if(z||Math.random()<.5)this.w.fx?.sparks(V(o.p[0]+rnd(-.9,.9),o.p[1]+rnd(-.6,.6),o.p[2]+rnd(-.9,.9)),UP,z?6:2,3)}}
  // --- woda ---
  m_water(o){const[x0,z0,x1,z1]=o.r,sea=o.wv>0,m=o.m=this.add(new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0,sea?90:1,sea?90:1).rotateX(-Math.PI/2),waterMat(o.c,{k:o.kk,fl:o.fl,wv:o.wv,sp:o.sp,hz:o.hz})),0);m.position.set((x0+x1)/2,o.y,(z0+z1)/2);m.renderOrder=17;m.frustumCulled=!sea}
  u_plaza(o,dt){this.u_water(o,dt)}
  u_water(o,dt){if(!o.slow)return;const pl=this.g.pl,[x0,z0,x1,z1]=o.r,inn=p=>p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1&&p.y<o.y;if(pl.alive&&!pl.veh&&inn(pl.p)){const f=Math.exp(-o.slow*dt);pl.v.x=pl.v.x*f+(o.fl?.[0]||0)*dt*2;pl.v.z=pl.v.z*f+(o.fl?.[1]||0)*dt*2;if(Math.random()<dt*14&&Math.hypot(pl.v.x,pl.v.z)>1.5)this.splash(pl.p,o.y)}for(const e of this.g.ai.list)if(e.alive&&!e.veh&&inn(e.p)&&Math.random()<dt*5&&e.v.lengthSq()>1)this.splash(e.p,o.y)}
  splash(p,y){this.w.fx?.add(V(p.x+rnd(-.3,.3),y+.05,p.z+rnd(-.3,.3)),V(rnd(-1,1),rnd(1,2.4),rnd(-1,1)),{life:.4,s0:.05,s1:.14,c:[.8,.9,1],a:.6})}
  // --- wodospad: p = środek dołu, w = szerokość, h = wysokość, ry = obrót ---
  m_fall(o){const G=new THREE.PlaneGeometry(o.w,o.h,10,14),q=G.attributes.position;for(let i=0;i<q.count;i++){const y=(q.getY(i)/o.h+.5);q.setZ(i,Math.pow(1-y,2)*.9+Math.sin(q.getX(i)*2.1)*.12);q.setY(i,q.getY(i)+o.h/2)}const m=o.m=this.add(new THREE.Mesh(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uTime,uDy:U.uDayC},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:N+'uniform float uT;uniform vec3 uDy;varying vec2 vU;void main(){vec2 q=vec2(vU.x*9.,vU.y*2.2+uT*1.5);float n=vn(q*vec2(1.,1.))*.45+vn(q*vec2(2.6,1.7)+7.)*.35+vn(q*vec2(6.,3.)+3.)*.2;float e=smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x);gl_FragColor=vec4(mix(vec3(.30,.46,.48),vec3(1.05,1.12,1.10),smoothstep(.35,.75,n))*uDy,(.55+.45*n)*e);}'})),0);m.position.set(...o.p);m.rotation.y=o.ry||0;m.renderOrder=19}
  u_fall(o,dt){const n=Math.random()<dt*(this.w.q.parts>400?22:9)?1:0;if(n&&this.w.time){const u=rnd(-.5,.5)*o.w,c=Math.cos(o.ry||0),s=Math.sin(o.ry||0),z=rnd(.4,1.6);this.w.fx?.add(V(o.p[0]+u*c+z*s,o.p[1]+rnd(.1,.6),o.p[2]-u*s+z*c),V(rnd(-.5,.5)+s,rnd(.4,1.4),rnd(-.5,.5)+c),{life:rnd(1,2),s0:.3,s1:rnd(1.2,2.2),c:[.85,.92,.94],a:.22,drag:.8})}}
  // --- obracające się anteny i ramiona ---
  m_spin(o){o.m=this.mesh(o.n,o.p,o.ry||0)}
  u_spin(o,dt){if(o.am)o.m.rotation.y=(o.ry||0)+Math.sin(this.w.time*o.v)*o.am;else o.m.rotation.y+=o.v*dt}
  // --- para z chłodni i śmigła wiatraków ---
  m_steam(o){new Smoke(this.w,o.L,o.n,o.c)}
  m_mill(o){o.m=this.mesh(o.n,o.p,o.ry||0);o.m.scale.setScalar(o.s||1)}
  u_mill(o,dt){o.m.rotation.z+=o.v*dt}
  // --- pochodnia nad rafinerią albo platformą ---
  u_flare(o,dt){const w=this.w,k=w.q.parts>400?1:.5;if(Math.random()<dt*34*k)w.fx?.add(V(o.p[0]+rnd(-.2,.2),o.p[1]+rnd(0,.4),o.p[2]+rnd(-.2,.2)),V(rnd(-.4,.4)+.8,rnd(3,6),rnd(-.4,.4)),{ty:1,life:rnd(.4,.9),s0:rnd(.7,1.2),s1:.2,c:[7,2.6,.6],drag:.4,cool:1});if(Math.random()<dt*5*k)w.fx?.add(V(o.p[0]+.6,o.p[1]+3.4,o.p[2]),V(1.6,rnd(1.6,2.6),rnd(-.3,.3)),{life:rnd(2.4,4),s0:.6,s1:rnd(2.4,3.8),c:[.12,.11,.10],a:.34,drag:.2})}
  // --- kolejka linowa: wagoniki krążą po linie w obie strony ---
  m_cable(o){const a=V(...o.a),b=V(...o.b);o.len=a.distanceTo(b);o.va=a;o.vb=b;o.cars=[];for(let i=0;i<o.n;i++)o.cars.push({m:this.mesh('gondola',o.a),k:i/o.n*2})}
  u_cable(o,dt){const d=V().copy(o.vb).sub(o.va).normalize(),s=V().crossVectors(d,UP).normalize();for(const c of o.cars){c.k=(c.k+dt*o.v/o.len)%2;const f=c.k<1?c.k:2-c.k,sg=c.k<1?1:-1;c.m.position.lerpVectors(o.va,o.vb,f).addScaledVector(s,sg*2.6);c.m.position.y+=.18-Math.sin(f*Math.PI*(o.sp||1)%Math.PI)*.9;c.m.rotation.set(Math.sin(this.w.time*.9+c.k*9)*.03,Math.atan2(-d.z,d.x),0)}}
  // --- metro: skład przejeżdża przez mapę co kilkadziesiąt sekund ---
  m_train(o){o.st='wait';o.t=rnd(12,24);o.m=[];for(let i=0;i<(o.n||3);i++){const m=this.mesh('wagon',[0,-60,0],o.ax==='x'?0:Math.PI/2);m.visible=false;o.m.push(m)}o.rush=0}
  u_train(o,dt,play){const g=this.g,w=this.w,X=o.ax==='x',L_=14.4;if(!play)return;o.rush=Math.max(0,o.rush-dt);if(o.st==='wait'){if((o.t-=dt)<=0){o.st='warn';o.t=o.rush>0?2.2:4;o.dir=Math.random()<.5?1:-1;o.x=o.dir>0?o.a:o.b;o.hit=new Set();g.audio.siren?.(V(X?g.pl.p.x:o.at,o.y+3,X?o.at:g.pl.p.z))}return}
    if(o.st==='warn'){for(const s of o.lamps||[])w.glows&&(w.glows[s].k=Math.sin(w.time*14)>0?0:1);if((o.t-=dt)<=0){o.st='run';for(const m of o.m){m.visible=true;m.rotation.y=(X?0:-Math.PI/2)+(o.dir>0?0:Math.PI)}}return}
    const v=(o.rush>0?34:o.v)*o.dir;o.x+=v*dt;w.moving=true;o.m.forEach((m,i)=>{const q=o.x-o.dir*i*L_;m.position.set(X?q:o.at,o.y,X?o.at:q)});const h=o.x+o.dir*7,t=o.x-o.dir*((o.m.length-1)*L_+7),lo=Math.min(h,t),hi=Math.max(h,t),pl=g.pl;
    const inn=(p,m=0)=>{const u=X?p.x:p.z,z=(X?p.z:p.x)-o.at;return u>lo-m&&u<hi+m&&Math.abs(z)<1.55+m*.3&&p.y>o.y-1&&p.y<o.y+3.1};const D=V(X?o.dir:0,.35,X?0:o.dir).normalize();
    for(const e of[...g.ai.list])if(e.alive&&!e.veh&&inn(e.p)&&!o.hit.has(e.id)){o.hit.add(e.id);e.hurt(9999,{dir:D.clone(),part:'torso',point:e.eye(),st:'train',tur:1,boom:1})}
    if(pl.alive&&!pl.veh&&!pl.god&&inn(pl.p)){pl.kvk='train';pl.hurt(9999,null,'boom',null)}
    for(const c of g.veh?.list||[])if(!c.dead&&!c.gone&&inn(c.p,1.4)&&!o.hit.has('v'+c.id)){o.hit.add('v'+c.id);const m=c.d.m;c.body.wakeUp();c.body.applyImpulse({x:D.x*m*14,y:m*6,z:D.z*m*14},true);g.veh.hurt(c,520,{boom:1,crash:1})}
    const dp=Math.hypot((X?pl.p.z:pl.p.x)-o.at,clamp(X?pl.p.x:pl.p.z,lo,hi)-(X?pl.p.x:pl.p.z));w.shake=Math.max(w.shake,clamp(.30-dp*.014,0,.3));if((o.nz=(o.nz||0)-dt)<=0&&dp<40){o.nz=.16;w.audio?.crash?.(V(X?clamp(pl.p.x,lo,hi):o.at,o.y+.5,X?o.at:clamp(pl.p.z,lo,hi)),.16)}if(Math.random()<dt*26)w.fx?.sparks(V(X?rnd(lo,hi):o.at+rnd(-.8,.8),o.y+.1,X?o.at+rnd(-.8,.8):rnd(lo,hi)),UP,2,3);
    if(o.dir>0?t>o.b:t<o.a){o.st='wait';o.t=o.rush>0?rnd(1.5,3):rnd(26,44);for(const m of o.m)m.visible=false;for(const s of o.lamps||[])w.glows&&(w.glows[s].k=1)}}
  z_train(o,p){if(o.st==='wait')return false;return Math.abs((o.ax==='x'?p.z:p.x)-o.at)<2.3&&p.y>o.y-1.2&&p.y<o.y+3}
  // --- bramy pancerne opuszczane w czasie alarmu ---
  shut(on){for(const g of this.gates)if(!g.ev)g.want=on}
  // wrota, które otwiera tylko wybrane wydarzenie
  get open(){return!this.gates.some(g=>g.ev&&g.want)}
  u_gates(dt){const w=this.w,E=this.g.ev?.cur;for(const g of this.gates){if(g.ev){const q=!(E?.k===g.ev&&E.st==='run');if(q!==g.want){g.want=q;if(!q){this.g.ui.banner('Wrota bunkra otwarte','Zamkną się po burzy');w.audio?.crash?.(V(g.ax==='x'?g.p:g.at,1,g.ax==='x'?g.at:g.p),.6)}}}const c=g.ax==='x'?V(g.p,0,g.at):V(g.at,0,g.p);if(g.want&&!g.m){const X=g.ax==='x',m=g.m=this.add(new THREE.Mesh(boxGeo(X?g.wd+.3:.22,g.h,X?.22:g.wd+.3,'steel',[1.5,1.05,.18]),M.world));m.position.set(c.x,g.h*1.5,c.z);g.y=g.h}
      if(!g.m)continue;const busy=()=>[this.g.pl,...this.g.ai.list].some(e=>e.alive&&e.p.y<2&&Math.abs(e.p.x-c.x)<(g.ax==='x'?g.wd/2+.4:.75)&&Math.abs(e.p.z-c.z)<(g.ax==='x'?.75:g.wd/2+.4))||(this.g.veh?.list||[]).some(v=>!v.gone&&v.p.distanceTo(c)<3.6);
      if(g.want&&!g.on&&!busy()){g.on=true;g.col=w.addCol([[c.x,g.h/2,c.z],g.ax==='x'?[g.wd/2+.1,g.h/2,.11]:[.11,g.h/2,g.wd/2+.1]],{t:'s',lay:'metal'});g.nv=[];w.nav.box(g.nv,c.x-(g.ax==='x'?g.wd/2:.15),0,c.z-(g.ax==='x'?.15:g.wd/2),c.x+(g.ax==='x'?g.wd/2:.15),g.h,c.z+(g.ax==='x'?.15:g.wd/2));w.audio?.crash?.(c,.5)}
      if(!g.want&&g.on){g.on=false;w.rmCol(g.col);for(const q of g.nv)w.nav.pr[q]--;w.nav.ver++}
      const to=g.on?0:g.h;if(g.y!==to){g.y+=clamp(to-g.y,-dt*(g.on?5.5:2.2),dt*(g.on?5.5:2.2));w.moving=true;if(!g.y){w.shake=Math.max(w.shake,clamp(.3-c.distanceTo(this.g.pl.p)*.02,0,.3));w.fx?.dust(c,[.6,.58,.54],6,1.2)}}g.m.position.y=g.h/2+g.y;g.m.visible=g.y<g.h-.02||g.want;if(!g.want&&g.y>=g.h){this.w.scene.remove(g.m);g.m=null}}}
  danger(p){for(const o of this.list)if(this['z_'+o.k]?.(o,p))return true;return false}
  // śliskie miejsca: lód na jeziorze
  slip(){const I=this.w.ice;if(!I)return;const on=p=>p.y<.5&&I.some(r=>p.x>r[0]&&p.z>r[1]&&p.x<r[2]&&p.z<r[3]),pl=this.g.pl;pl.ice=!pl.veh&&on(pl.p);for(const v of this.g.veh?.list||[])v.ice=on(v.p)}
  train(){return this.list.find(o=>o.k==='train')}
  update(dt,play){if(!dt)return;for(const o of this.list)this['u_'+o.k]?.(o,dt,play);if(this.gates.length)this.u_gates(dt);this.slip()}
  // --- zbiornik, który może wybuchnąć ---
  m_tank(o){o.r=o.r||4.6;o.m=this.mesh('zbiornik',o.p,o.ry||0);const[x,,z]=o.p,q=o.r*.72;o.m.updateMatrixWorld(true);o.c=[this.w.addTri(o.m.geometry,o.m.matrixWorld,{t:'s',lay:'metal'})]}
  burst(o){o.dead=1;for(const c of o.c)this.w.rmCol(c);const[x,,z]=o.p;o.m.scale.set(1.04,.30,1.04);o.m.traverse(m=>{const c=m.geometry?.attributes.color;if(c&&!m.userData.b){m.geometry=m.geometry.clone();const k=m.geometry.attributes.color;for(let i=0;i<k.count*3;i++)k.array[i]*=.16;m.userData.b=1}});o.c=[this.w.addCol([[x,1.15,z],[o.r*.86,1.15,o.r*.86]],{t:'s',lay:'metal'})];this.w.rend.shDirty=true}
}
