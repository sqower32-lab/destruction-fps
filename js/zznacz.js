// Fale zombie: pamięć znalezionych miejsc. Kto raz podejdzie do automatu, kuźni albo broni na ścianie, widzi potem znacznik przez ściany,
// także w następnych grach na tej mapie. Skrzynia niespodzianka zmienia miejsce, więc trzeba ją znaleźć od nowa.
import * as THREE from 'three';
import {PERK} from './zstuff.js';
import {WEAPONS} from './config.js';
import {clamp} from './util.js';
const I={gun:['M2 9h15l1-1h4v4h-3l-1 1h-5l-1 3H9l1-3H8l-2 5H2l1-6z','#e8f2f0'],box:['M3 9l3-4h12l3 4v10H3zM10 10v2h1.200v3h1.600v-3H14v-2z','#ffd21f'],forge:['M3 6h11l3-3h2v7h-2l-3-2v3l-3 2v5h4v3H4v-3h4v-5L3 9z','#ff9a4a'],kit:['M9 3h6v4h3v14H6V7h3zM11 5v2h2V5z','#ffd21f'],gen:['M13 1L4 14h6l-2 9 10-13h-6z','#ffffff'],trap:['M12 2l2 6 6-3-3 6 5 1-5 2 3 6-6-3-2 6-2-6-6 3 3-6-5-2 5-1-3-6 6 3z','#ff8a6a']};
const _p=new THREE.Vector3(),TN={prad:'Ogrodzenie elektryczne',ogien:'Pułapka: ogień',ostrza:'Pułapka: ostrza',wieza:'Wieżyczka'};
export class Known{
  constructor(ui){this.ui=ui;const Z=this.Z=ui.Z,g=this.g=ui.g,s=g.set,id=Z.w.map.id;if(!s.zkn||typeof s.zkn!=='object')s.zkn={};this.S=new Set(Array.isArray(s.zkn[id])?s.zkn[id]:[]);this.id=id;this.i=0;this.t=0;this.M=new Map();const e=this.e=document.createElement('div');e.id='zkn';document.getElementById('hud').prepend(e)}
  end(){this.e.remove()}
  // stała nazwa miejsca: rodzaj, co tam jest i gdzie; w kolejnych grach na tej mapie wychodzi taka sama
  key(o){return[o.k,o.id||o.gun||o.t?.k||'',Math.round(o.p.x),Math.round(o.p.z)].join()}
  look(o){if(o.k==='perk')return[PERK[o.id].ic,PERK[o.id].c,PERK[o.id].t];const q=I[o.k];return[...q,o.k==='gun'?WEAPONS[o.gun].name:o.k==='trap'?TN[o.t.k]||'Pułapka':{box:'Skrzynia niespodzianka',forge:'Kuźnia',kit:'Granaty i miny',gen:'Generator'}[o.k]]}
  // znalezione; q = powiedział o tym kolega
  found(o,q){const k=this.key(o);if(o.k==='box')this.bx=k;else{if(this.S.has(k))return;this.S.add(k);this.g.set.zkn[this.id]=[...this.S].slice(-80);this.g.save()}if(!q){this.Z.nt?.send?.('Zj',k);this.g.ui.toast('Zaznaczone: '+this.look(o)[2])}}
  net(k){if(typeof k!=='string')return;const o=this.Z.S.L.find(o=>this.any(o)&&this.key(o)===k);if(o)this.found(o,1)}
  any(o){return o.k==='perk'||o.k in I}
  has(o){const k=this.key(o);return o.k==='box'?this.bx===k:this.S.has(k)}
  // czego nie trzeba już szukać: uruchomiony generator, działający zastrzyk, broń, którą mam
  done(o){return!!o.off||!!o.hid||o.k==='perk'&&this.Z.perks.includes(o.id)}
  see(o){const p=this.g.pl,d=o.p.distanceTo(p.eye);if(d<2.9)return true;if(d>9)return false;const f=p.fwd,c=((o.p.x-p.eye.x)*f.x+(o.p.y-p.eye.y)*f.y+(o.p.z-p.eye.z)*f.z)/d;return c>.72&&this.g.w.sees(p.eye,_p.copy(o.p).lerp(p.eye,.5/d))}
  el(o){let e=this.M.get(o);if(e)return e;const[d,c,n]=this.look(o);e=document.createElement('div');e.innerHTML=`<svg viewBox="0 0 24 24" style="fill:${c}"><path d="${d}"/></svg><span></span>`;e.style.opacity=0;this.e.append(e);e.nm=n;e.op=0;this.M.set(o,e);return e}
  hide(e){if(e.op){e.op=0;e.style.opacity=0}}
  frame(){const Z=this.Z,g=this.g,pl=g.pl,L=Z.S.L,ok=pl.alive&&!pl.dn&&!Z.fin&&g.set.zmk!==false;
    // co klatkę sprawdzamy dwa miejsca, więc promień leci najwyżej dwa razy
    if(pl.alive&&!pl.dn)for(let j=0;j<2;j++){const o=L[this.i++%L.length];if(o&&this.any(o)&&!this.has(o)&&!o.hid&&this.see(o))this.found(o)}
    const run=Z.st_==='run';let bst=null,bc=.982;for(const o of L){if(!this.any(o))continue;if(!ok||!this.has(o)||this.done(o)){const e=this.M.get(o);if(e)this.hide(e);continue}
      const e=this.el(o),d=o.p.distanceTo(pl.eye);if(d<3.2||o.k==='gun'&&d>45||!g.ui.proj(o.p,e,false)){e.op=0;e.style.opacity=0;continue}
      const f=pl.fwd,c=((o.p.x-pl.eye.x)*f.x+(o.p.y-pl.eye.y)*f.y+(o.p.z-pl.eye.z)*f.z)/d,on=this.top===o,op=on?1:(run?.42:.7)*(o.k==='gun'?.8:1)*clamp(1.25-d/90,.55,1);if(c>bc){bc=c;bst=o}e.style.opacity=op.toFixed(2);e.op=1;if(e.on!==on){e.on=on;e.classList.toggle('on',on)}if(on){const t=`${e.nm}, ${Math.round(d)} m`;if(e.tx!==t){e.tx=t;e.lastChild.textContent=t}}}
    // podpis ma tylko jeden znacznik: ten najbliżej celownika
    this.top=bst}
  // minimapa: bronie, ładunki i pułapki dochodzą po znalezieniu; reszta i tak na niej jest
  map(dot){if(this.g.set.zmk===false)return;const y=this.g.pl.p.y;for(const o of this.Z.S.L)if((o.k==='gun'||o.k==='kit'||o.k==='trap')&&this.has(o))dot(o.p,I[o.k][1],Math.abs(o.p.y-y-1.1)>2.2,2.6)}
}
