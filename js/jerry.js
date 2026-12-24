// Kanister z paliwem jako broń: leżący, rzucony i lecący wybucha od strzału albo od wybuchu tuż obok, a paliwo pali się jeszcze przez chwilę.
import * as THREE from 'three';
import {clamp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_a=V(),_b=V();
export class Jerry{
  constructor(R){this.R=R;this.w=R.w;this.g=R.g;this.fire=[];this.w.jerry=this}
  // środek kanistra leżącego na ziemi
  mid(e,o=_b){return o.set(e.p.x,e.p.y+.22,e.p.z)}
  flying(){return this.g.wp.nades.filter(n=>n.nk==='kan'&&!n.end&&!n.off)}
  // odległość punktu od odcinka; dalej niż koniec strzału tylko o grubość kanistra
  near(a,d,l,p,r){const t=clamp(_a.copy(p).sub(a).dot(d),0,l);return _a.copy(a).addScaledVector(d,t).distanceTo(p)<r?t:-1}
  // strzał: od lufy do miejsca, w którym pocisk się zatrzymał
  shot(o,end,by){if(!this.R.loot.cans.size&&!this.flying().length)return;const d=V().copy(end).sub(o),l=d.length();if(l<.05)return;d.multiplyScalar(1/l);let b=null,bt=1e9;for(const e of this.R.loot.cans){const t=this.near(o,d,l+.25,this.mid(e),.27);if(t>=0&&t<bt){bt=t;b=e}}for(const n of this.flying()){const t=this.near(o,d,l+.25,n.m.position,.34);if(t>=0&&t<bt){bt=t;b=n}}if(b)this.blow(b,by)}
  // wybuch niedaleko: kanistry w pobliżu idą jeden po drugim
  boom(pos,e,by){for(const c of[...this.R.loot.cans])if(this.mid(c).distanceTo(pos)<e.r*.62&&!c.bm){c.bm=1;this.w.later(rnd(.08,.26),()=>{if(!c.gone)this.blow(c,by)})}for(const n of this.flying())if(!n.gh&&n.m.position.distanceTo(pos)<e.r*.62&&!n.bm){n.bm=1;this.w.later(.1,()=>{if(!n.off)this.blow(n,by)})}}
  blow(c,by='player'){const w=this.w,nt=this.R.nt;let p;if(c.m){p=c.m.position.clone();c.off=c.end=1}else{p=this.mid(c,V());if(c.gone)return;if(nt?.guest)nt.send('Bk',c.nid);this.R.loot.del(c,1)}w.xw=by==='player'?{k:null,nade:1,n:0}:null;w.explode(p,'kan',by);w.xw=null}
  // wołane u każdego gracza, także gdy wybuch przyszedł z sieci
  burn(p){for(const n of this.flying())if(n.m.position.distanceTo(p)<1.6)n.off=n.end=1;const f=this.w.floorAt(p.x,p.y+.3,p.z,6);if(p.y-f<2.4&&this.fire.length<8)this.fire.push({p:V(p.x,f+.05,p.z),t:5,c:0})}
  // rzucony i niestrzelony kanister leży dalej jako przedmiot
  land(p){this.R.loot.add({id:'kanister',n:1},V(p.x,this.R.loot.floor(p.x,p.y+.5,p.z),p.z))}
  update(dt){const w=this.w;for(const f of[...this.fire]){if((f.t-=dt)<=0){this.fire.splice(this.fire.indexOf(f),1);continue}const k=Math.min(1,f.t/1.5);if(Math.random()<dt*42*k){const a=rnd(6.283),r=1.9*Math.sqrt(Math.random())*k;w.fx?.fire(V(f.p.x+Math.cos(a)*r,f.p.y+rnd(0,.25),f.p.z+Math.sin(a)*r))}if((f.c-=dt)<=0){f.c=.4;if(Math.random()<.5)w.fx?.light(V(f.p.x,f.p.y+.8,f.p.z),40*k,.4,9);this.g.ev.harm(f.p,2.0,9,'fire',{h:1.8})}}}
  end(){this.fire=[];if(this.w.jerry===this)this.w.jerry=null}
}
