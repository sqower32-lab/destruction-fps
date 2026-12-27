// Latarki na broni: światło gracza i najbliższych botów trafia do materiałów jako stożki, dalsze boty mają tylko widoczną smugę.
import {fill} from './arms.js';
import * as THREE from 'three';
import {A} from './assets.js';
import {U,M} from './render.js';
import {coneGeo,coneMat} from './power.js';
import {GRP} from './config.js';
import {clamp,damp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_c=new THREE.Color(),DN=V(0,-1,0),$=i=>document.getElementById(i);
const CO=Math.cos(.49),CI=Math.cos(.19),N=14;
let TM_=null;
export class Torch{
  constructor(g){this.g=g;const w=this.w=g.w;this.on=false;this.k=0;this.dir=V(0,0,-1);this.hit=12;this.told=0;
    this.cones=new THREE.InstancedMesh(coneGeo(.02),coneMat(),N);this.cones.frustumCulled=false;this.cones.layers.set(0);this.cones.renderOrder=22;this.cones.count=0;for(let i=0;i<N;i++)this.cones.setColorAt(i,_c.setRGB(0,0,0));w.scene.add(this.cones);
    this.eye=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial(),N);this.eye.frustumCulled=false;this.eye.layers.set(0);this.eye.count=0;for(let i=0;i<N;i++)this.eye.setColorAt(i,_c.setRGB(1,1,1));w.scene.add(this.eye);U.uFN.value=0;U.uFB.value.set(0,0,0,0)}
  // ciemno: noc na mapie albo awaria zasilania
  get dark(){const w=this.w;return!!w.map.night||this.g.ev?.cur?.k==='dark'&&this.g.ev.cur.st==='run'}
  get black(){return this.w.power?!this.w.power.on:this.g.ev?.cur?.k==='dark'&&this.g.ev.cur.st==='run'}
  toggle(v=!this.on){if(this.on===v)return;this.on=v;this.g.audio.mech('dry');this.g.audio.uiTick(v?1500:900);$('tor').classList.toggle('on',v);document.querySelectorAll('[data-a=torch]').forEach(b=>b.classList.toggle('sel',v))}
  // ile światła pada na punkt; latarki i błyski strzałów dolicza AI
  lum(p){const o=this.w.gi.at(p.x,p.y+1,p.z,_o);return(o[0]+o[1]+o[2])/3}
  reset(){this.on=false;this.k=0;$('tor').classList.remove('on')}
  update(dt,play){const g=this.g,w=this.w,p=g.pl,cam=w.rend.cam;let n=1;const me=play&&p.alive&&!p.veh&&!g.dev.ctl&&!g.arena?.st.fpv;
    this.k=damp(this.k,this.on&&me?1:0,this.on?22:30,dt);const show=play&&(this.dark||this.on);if(this.sh!==show){this.sh=show;$('tor').hidden=!show;document.body.classList.toggle('dark',show)}
    if(this.k>.01){const f=p.fwd,r=V(-f.z,0,f.x).normalize(),pos=V(p.eye.x+r.x*.16+f.x*.25,p.eye.y-.12+f.y*.25,p.eye.z+r.z*.16+f.z*.25);this.dir.lerp(f,1-Math.exp(-17*dt)).normalize();if((this.rt=(this.rt||0)-dt)<=0){this.rt=.05;const h=w.ray(p.eye,this.dir,42,GRP.qSight);this.hit=damp(this.hit,h?h.t:42,14,.05);this.hc=h?1:0}
      this.set(0,pos,this.dir,46,this.k*(w.map.zom?6:9.5)*(.42+.58*clamp(this.hit/9)));const b=Math.max(.4,this.hit-.5);U.uFB.value.set(p.eye.x+this.dir.x*b,p.eye.y+this.dir.y*b,p.eye.z+this.dir.z*b,this.k*this.hc*2.4/(1+this.hit*this.hit*.03))}else{U.uFB.value.w=0;U.uFC.value[0].set(0,0,0,CI)}
    {const wp=g.wp,vis=this.dark||this.on,mo=wp.models[wp.cur];if(mo)for(const m of mo.att.children)if(m.userData.lamp){m.visible=vis;m.children[0].visible=vis}if(wp.lm)wp.lm.uniforms.uK.value=this.k}
    // boty: latarka zapala się w ciemności i gaśnie, gdy zrobi się jasno
    const L=[],dk=this.dark;for(const e of g.ai.list){if(!e.alive||e.veh||e.zom||!dk){e.torch=0;continue}if((e.tt=(e.tt??rnd(1))-dt)<=0){e.tt=rnd(.7,1.4);e.tw=e.tw??(Math.random()<.78?1:0);e.torch=e.tw&&this.lum(e.p)<(this.black?.5:.055)?1:0}if(!e.torch)continue;const d=e.p.distanceTo(cam.position);if(d<75)L.push([d,e])}
    L.sort((a,b)=>a[0]-b[0]);const S=play||g.state==='replay'?L.slice(0,N):[];let c=0;for(const[d,e]of S){e.s.root.updateWorldMatrix(false,false);const o=e.s.muzzle(_p);if(!Number.isFinite(o.x))continue;const cp=Math.cos(e.aimPitch||0),dir=_d.set(Math.cos(e.yaw)*cp,Math.sin(e.aimPitch||0),-Math.sin(e.yaw)*cp).normalize();if((e.tr=(e.tr||0)-dt)<=0){e.tr=rnd(.08,.16);const h=w.ray(o,dir,24,GRP.qSight);e.th=h?h.t:24}
      const len=Math.min(9,e.th),R=len*.30;this.cones.setMatrixAt(c,_m.compose(o,_q.setFromUnitVectors(DN,dir),_s.set(R,len,R)));this.cones.setColorAt(c,_c.setRGB(.10,.105,.11).multiplyScalar(.72*clamp((75-d)/25)*(len/9)));
      const f=clamp(-(dir.x*(o.x-cam.position.x)+dir.y*(o.y-cam.position.y)+dir.z*(o.z-cam.position.z))/(d||1)),q=(.020+.026*Math.pow(f,6))*(w.cine?.4:1);this.eye.setMatrixAt(c,_m.compose(o,_q.identity(),_s.set(q,q,q)));this.eye.setColorAt(c,_c.setRGB(5,5.2,5.5).multiplyScalar(.30+.75*Math.pow(f,5)));c++;
      if(n<4&&d<42)this.set(n++,_a.copy(o).addScaledVector(dir,.1),dir,e.th+1.3,3.2*clamp((42-d)/10))}
    this.cones.count=this.eye.count=c;if(c){this.cones.instanceMatrix.needsUpdate=this.cones.instanceColor.needsUpdate=this.eye.instanceMatrix.needsUpdate=this.eye.instanceColor.needsUpdate=true}U.uFN.value=n>1||this.k>.01?n:0;
    // podpowiedź przy pierwszych zgaśnięciach
    if(play&&(this.black||this.g.day?.n>.9)&&!this.on&&this.told<2&&(this.tl=(this.tl??1.6)-dt)<=0){this.told++;this.tl=14;g.ui.toast(g.in.touch?'Dotknij latarki, żeby ją włączyć':'L włącza latarkę')}}
  set(i,p,d,r,k){U.uFP.value[i].set(p.x,p.y,p.z,r);U.uFD.value[i].set(d.x,d.y,d.z,CO);U.uFC.value[i].set(k,k*.97,k*.90,CI)}
  // model na broni: pod lufą albo z boku, zależnie od broni
  static mount(k,p){const m=p.muzzle,D=(TM_||=fill({rifle:[-.20,-.030,.030],smg:[-.10,-.030,.024],shotgun:[-.13,-.036,.028],lmg:[-.24,-.012,.040],sniper:[-.36,-.026,.030],dmr:[-.24,-.026,.030],pistol:[-.045,-.030,0],revolver:[-.075,-.028,0],coil:[-.12,-.040,.030],bazooka:[-.30,-.055,.050],launcher:[-.10,-.040,.040]},{mp:[-.078,-.030,0],sc:[-.208,-.034,0],de:[-.030,-.038,0],mk:[-.060,-.024,.020],pm:[-.080,-.024,.022],pp:[-.120,.020,.022],sd:[-.250,-.020,.030],db:[-.250,-.032,.026],ks:[-.290,-.020,.026],bp:[-.240,-.024,.026],kt:[-.180,-.018,.026],zb:[-.250,-.026,.026],sl:[-.420,-.026,.026],sw:[-.720,-.040,.034],km:[-.410,-.045,.034]}))[k]||[-.12,-.03,.03];return[m[0]+D[0],m[1]+D[1],m[2]+D[2]]}
}
const _o=[0,0,0],_p=V(),_d=V(),_a=V(),_s=V();
