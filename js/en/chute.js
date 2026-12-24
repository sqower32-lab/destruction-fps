// Spadochrony gracza i botów: czasza nad głową, rozwija się przy otwarciu i opada po lądowaniu albo po odpięciu.
import * as THREE from 'three';
import {A,airLoad} from './assets.js';
import {M} from './render.js';
import {clamp} from './util.js';
export class Chutes{
  constructor(g){this.g=g;this.l=[]}
  add(e){if(this.l.some(c=>c.e===e&&!c.end))return;this.l.push({e,m:null,t:0,k:0});if(!A.air)airLoad()}
  update(dt){for(const c of[...this.l]){const e=c.e,on=e.alive&&e.chute&&!c.end;c.t+=dt;if(!c.m){if(!on){this.l.splice(this.l.indexOf(c),1);continue}const q=A.air?.drop;if(!q)continue;c.m=new THREE.Mesh(q.geo.chute,M.world);c.m.layers.set(2);this.g.w.scene.add(c.m)}
      if(!on&&!c.end)c.end=1;c.k=clamp(c.k+(c.end?-dt*1.6:dt*3));const p=e.p,s=.25+.75*c.k,m=c.m;if(!c.end)m.position.set(p.x+Math.sin(c.t*1.1)*.18,p.y+(e===this.g.pl?3.3:2.9),p.z+Math.cos(c.t*.9)*.18);else m.position.y-=dt*2.2;m.rotation.set(Math.sin(c.t*1.3)*.06,c.t*.12,Math.cos(c.t*1.1)*.06);m.scale.set(s*1.15,c.end?Math.max(.08,c.k):s*1.05,s*1.15);if(c.end&&c.k<=0){this.g.w.scene.remove(m);this.l.splice(this.l.indexOf(c),1)}}}
  end(){for(const c of this.l)if(c.m)this.g.w.scene.remove(c.m);this.l=[]}
}
