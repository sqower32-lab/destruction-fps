// Tło menu: żołnierz gracza z wybraną bronią, dodatkami i wykończeniem, na żywo w scenie gry.
import * as THREE from 'three';
import {A} from './assets.js';
import {M} from './render.js';
import {Soldier} from './soldier.js';
import {damp} from './util.js';
import {ONLY} from './modes.js';
import {wear} from './career.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),LOOK=['face','cap','heavy','face','mask'];
export class Lobby{
  constructor(g){this.g=g;this.t=0;this.mx=this.my=0;this.px=this.py=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){this.mx=e.clientX/innerWidth-.5;this.my=e.clientY/innerHeight-.5}})}
  // najlepszy gracz meczu: bot ze swoją bronią albo postać gracza z klasą i skinem
  vip(m){this.on=true;this.star=m;this.key='';if(m.me)this.refresh();else{if(this.s)this.s.remove(this.g.w);const s=this.s=new Soldier(this.g.rend.scene,m.kind,this.g.pm==='ffa'?1:m.team);if(m.fit)wear(s,m.fit);s.lod(0,9);this.place(s)}this.party=4}
  open(){this.star=null;this.on=true;this.key='';this.refresh()}
  close(){this.on=false;this.star=null;this.key='';if(this.s){this.s.remove(this.g.w);this.s=null}this.g.rend.focus=0}
  refresh(){if(!this.on||this.star&&!this.star.me)return;const g=this.g,c=g.set.cls[g.set.ci],w=this.star&&ONLY[g.pm]?.[0]||c.p,a=c.att[w];g.lo.dress();g.wp.paintAtt(w);const look=document.getElementById('career').hidden?1:2,key=[g.set.ci,w,g.car?.v.on,g.set.skm?1:look,...Object.values(a)].join();if(key===this.key)return;this.key=key;const rdy=!!A.wpn[w].geo.body;A.gun(w).then(()=>{if(!rdy&&this.key===key){this.key='';this.refresh()}});if(this.s)this.s.remove(g.w);
    const s=this.s=new Soldier(g.rend.scene,w,0,LOOK[g.set.ci]);if(g.car)wear(s,g.car.v.on,look);s.lod(0,9);
    // pełny model broni zamiast uproszczonego, z dodatkami z klasy
    if(!rdy){this.place(s);return}const q=A.wpn[w],m=s.gun;m.geometry=q.geo.body;m.material=M.show[w];const sg=g.wp.models[w].nodes.sight;for(const n of['mag','bolt','trig','sight'])if(q.geo[n]&&!(n==='mag'&&['shotgun','db','revolver'].includes(w))&&(n!=='sight'||sg?.visible)){const x=new THREE.Mesh(q.geo[n],M.show[w]);x.layers.set(2);m.add(x);if(n==='mag'&&g.wp.models[w].nodes.mag){x.scale.copy(g.wp.models[w].nodes.mag.scale);for(const q of g.wp.models[w].nodes.mag.children){const y=new THREE.Mesh(q.geometry,M.world);y.position.copy(q.position);y.scale.copy(q.scale);y.layers.set(2);x.add(y)}}}for(const x of g.wp.models[w].att.children){const y=new THREE.Mesh(x.geometry,x.userData.mod?M.world:M.show.att);y.position.copy(x.position);y.rotation.copy(x.rotation);y.scale.copy(x.scale);y.layers.set(2);m.add(y)}
    this.place(s)}
  place(s){const g=this.g,SPOT=g.w.map.lob;s.root.position.set(SPOT.x,g.w.nav.hAt(SPOT.x,SPOT.z,0)||0,SPOT.z);s.root.rotation.y=SPOT.yaw;for(let i=0;i<30;i++)s.update(1/30,{speed:0,aim:0,pitch:0});g.rend.fr=0}
  update(dt,weapon){const g=this.g,c=g.rend.cam,s=this.s;if(!s)return;this.t+=dt;s.root.visible=!weapon;s.update(dt,{speed:0,aim:0,pitch:0});const as=c.aspect,tall=as<1,f=tall?46:30;this.px=damp(this.px,this.mx,4,dt);this.py=damp(this.py,this.my,4,dt);if(c.fov!==f){c.fov=f;c.updateProjectionMatrix()}
    const SPOT=g.w.map.lob,a=SPOT.cam+Math.sin(this.t*.21)*.045-this.px*.22,d=tall?3.6:3.7,y0=s.root.position.y,tx=SPOT.x,tz=SPOT.z;c.position.set(tx+Math.cos(a)*d,y0+1.34+Math.sin(this.t*.33)*.02-this.py*.14,tz-Math.sin(a)*d);
    // postać stoi z prawej strony szerokiego ekranu, a na telefonie w górnej części
    _t.set(tx,y0+(tall?.72:1.10),tz);c.lookAt(_t);if(!tall){c.updateMatrixWorld();_r.set(1,0,0).applyQuaternion(c.quaternion);const k=Math.min(.46,.235*as);c.position.addScaledVector(_r,-k);}c.updateMatrixWorld();
    if(this.star&&this.party>0&&(this.pn=(this.pn||0)-dt)<=0){this.pn=.9;this.party--;const p=s.root.position;g.w.fx.kill('confetti',{x:p.x+(Math.random()-.5)*1.4,y:p.y+1.7,z:p.z+(Math.random()-.5)*1.4})}
    if(weapon){g.lo.show(dt);g.rend.focus=0}else{g.rend.focus=g.set.dof?.85:0;g.rend.focusD=d}}
}
const _t=V(),_r=V();
