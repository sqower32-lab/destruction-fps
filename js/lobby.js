// Tło menu: żołnierz gracza z wybraną bronią, dodatkami i wykończeniem, na żywo w scenie gry.
import * as THREE from 'three';
import {A,movLoad,POST,postLoad} from './assets.js';
import {M} from './render.js';
import {Soldier} from './soldier.js';
import {damp} from './util.js';
import {ONLY} from './modes.js';
import {wear} from './career.js';
import {WIN} from './emotes.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),LOOK=['face','cap','heavy','face','mask'];
export class Lobby{
  constructor(g){this.g=g;A.gpu=t=>{if(!g.press)g.rend.r.initTexture(t)};setTimeout(async()=>{for(const k in POST)await postLoad(k)},1200);this.mt=[];this.mw=null;this.t=0;this.mx=this.my=0;this.px=this.py=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){this.mx=e.clientX/innerWidth-.5;this.my=e.clientY/innerHeight-.5}})}
  // najlepszy gracz meczu: bot ze swoją bronią albo postać gracza z klasą i skinem
  vip(m){movLoad();this.zw={t:-.5,i:Math.random()*WIN.length|0};this.on=true;this.star=m;this.key='';if(m.me)this.refresh();else{if(this.s)this.s.remove(this.g.w);const s=this.s=new Soldier(this.g.rend.scene,m.kind,['ffa','gg'].includes(this.g.pm)?1:m.team);if(m.fit)wear(s,m.fit);s.lod(0,9);this.place(s)}this.party=4}
  open(){this.star=null;this.mw=null;this.on=true;this.key='';this.refresh()}
  hide(){for(const s of[this.s,...this.mt])if(s)s.root.visible=false}
  // dwóch kolegów w tle, trochę dalej i poza ostrością, tylko gdy mają gdzie stanąć
  mates(){this.drop();if(this.star||this.g.net?.on)return;const g=this.g,w=g.w,S=w.map.lob,y=S.y??(w.nav.hAt(S.x,S.z,0)||0),fx=-Math.cos(S.cam),fz=Math.sin(S.cam),K=['sniper','lmg','smg','shotgun'].filter(k=>A.wpn[k]?.geo.low||A.wpn[k]?.geo.body);[[2.5,-1.15,.45],[3.0,1.25,-.40]].forEach(([d,sd,tw],i)=>{const x=S.x+fx*d-fz*sd,z=S.z+fz*d+fx*sd,h=w.nav.hAt(x,z,y);if(Math.abs(h-y)>.35||w.nav.id(x,z,0)<0||!w.clear(V(S.x,y+1.2,S.z),V(x,h+1.2,z))||!w.clear(V(S.x,y+.5,S.z),V(x,h+.5,z)))return;const s=new Soldier(g.rend.scene,K[i%K.length],0,i?'pancer':'zwiad');s.lod(0,9);s.root.position.set(x,h,z);s.root.rotation.y=S.yaw+tw;for(let k=0;k<20;k++)s.update(1/30,{speed:0,aim:0,pitch:0});this.mt.push(s)})}
  drop(){for(const s of this.mt)s.remove(this.g.w);this.mt=[]}
  close(){this.drop();this.mw=null;this.on=false;this.star=null;this.key='';if(this.s){this.s.remove(this.g.w);this.s=null}this.g.rend.focus=0}
  refresh(){if(!this.on||this.star&&!this.star.me)return;const g=this.g,c=g.set.cls[g.set.ci],w=this.star&&ONLY[g.pm]?.[0]||c.p,a=c.att[w];g.lo.dress();g.wp.paintAtt(w);const look=document.getElementById('career').hidden?1:2,key=[g.set.ci,w,g.car?.v.on,g.set.skm?1:look,...Object.values(a)].join();if(key===this.key)return;this.key=key;const rdy=!!A.wpn[w].geo.body;A.gun(w).then(()=>{if(!rdy&&this.key===key){this.key='';this.refresh()}});if(this.s)this.s.remove(g.w);
    const s=this.s=new Soldier(g.rend.scene,w,0,LOOK[g.set.ci]);if(g.car)wear(s,g.car.v.on,look);s.lod(0,9);
    // pełny model broni zamiast uproszczonego, z dodatkami z klasy
    if(!rdy){this.place(s);return}const q=A.wpn[w],m=s.gun;m.geometry=q.geo.body;m.material=M.show[w];const sg=g.wp.models[w].nodes.sight;for(const n of['mag','bolt','trig','sight'])if(q.geo[n]&&!(n==='mag'&&['shotgun','db','revolver'].includes(w))&&(n!=='sight'||sg?.visible)){const x=new THREE.Mesh(q.geo[n],M.show[w]);x.layers.set(2);m.add(x);if(n==='mag'&&g.wp.models[w].nodes.mag){x.scale.copy(g.wp.models[w].nodes.mag.scale);for(const q of g.wp.models[w].nodes.mag.children){const y=new THREE.Mesh(q.geometry,M.world);y.position.copy(q.position);y.scale.copy(q.scale);y.layers.set(2);x.add(y)}}}for(const x of g.wp.models[w].att.children){const y=new THREE.Mesh(x.geometry,x.userData.mod?M.world:M.show.att);y.position.copy(x.position);y.rotation.copy(x.rotation);y.scale.copy(x.scale);y.layers.set(2);m.add(y)}
    this.place(s)}
  place(s){const g=this.g,SPOT=g.w.map.lob;s.root.position.set(SPOT.x,SPOT.y??(g.w.nav.hAt(SPOT.x,SPOT.z,0)||0),SPOT.z);s.root.rotation.y=SPOT.yaw;for(let i=0;i<30;i++)s.update(1/30,{speed:0,aim:0,pitch:0});g.rend.fr=0}
  update(dt,weapon){const g=this.g,c=g.rend.cam,s=this.s;if(!s)return;if(this.mw!==g.w.map.lob){this.mw=g.w.map.lob;this.mates()}for(const m of this.mt){m.root.visible=!weapon;m.update(dt,{speed:0,aim:0,pitch:0})}this.t+=dt;s.root.visible=!weapon;
    // najlepszy gracz meczu cieszy się: gest zwycięstwa, chwila spokoju i następny
    const z=this.star&&A.mv&&this.zw,W=z&&WIN[z.i%WIN.length];if(z&&(z.t+=dt)>W.T+2.4){z.t=0;z.i++}s.update(dt,z&&z.t>0&&z.t<W.T?{emo:{k:W.k,T:W.T,t:z.t}}:{speed:0,aim:0,pitch:0});const as=c.aspect,tall=as<1,f=tall?46:32;this.px=damp(this.px,this.mx,4,dt);this.py=damp(this.py,this.my,4,dt);if(c.fov!==f){c.fov=f;c.updateProjectionMatrix()}
    const SPOT=g.w.map.lob,a=SPOT.cam+Math.sin(this.t*.21)*.045-this.px*.22,d=tall?3.6:3.7,y0=s.root.position.y,tx=SPOT.x,tz=SPOT.z;c.position.set(tx+Math.cos(a)*d,y0+(tall?1.34:1.06)+Math.sin(this.t*.33)*.02-this.py*.14,tz-Math.sin(a)*d);
    // postać stoi z prawej strony szerokiego ekranu, a na telefonie w górnej części
    _t.set(tx,y0+(tall?.72:1.17),tz);c.lookAt(_t);if(!tall){c.updateMatrixWorld();_r.set(1,0,0).applyQuaternion(c.quaternion);const k=Math.min(.46,.235*as);c.position.addScaledVector(_r,-k);}c.updateMatrixWorld();
    if(this.star&&this.party>0&&(this.pn=(this.pn||0)-dt)<=0){this.pn=.9;this.party--;const p=s.root.position;g.w.fx.kill('confetti',{x:p.x+(Math.random()-.5)*1.4,y:p.y+1.7,z:p.z+(Math.random()-.5)*1.4})}
    if(weapon){g.lo.show(dt);g.rend.focus=0}else{g.rend.focus=g.set.dof?.85:0;g.rend.focusD=d}}
}
const _t=V(),_r=V();
