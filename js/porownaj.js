// Porównywarka broni w warsztacie: klikasz miejsce 1 albo 2, potem broń z listy, a pod spodem widać, która w czym wygrywa.
import {WEAPONS} from './config.js';
import {GRP_P,GRP_S,open_,NATIVE} from './loadout.js';
import {sil} from './icons.js';
import {esc} from './util.js';
const $=i=>document.getElementById(i),hits=c=>c.projectile?1:Math.max(1,Math.ceil(100/(c.dmg*c.pellets)-1e-6)),ttk=c=>(hits(c)-1)*60/c.rpm;
// dwa wiersze, których nie ma na zwykłym wykresie, a mówią najwięcej o walce z bliska
const MORE=[['Trafienia do zabicia',c=>1/hits(c),c=>String(hits(c)),1],['Czas zabicia',c=>1/(1+ttk(c)*3.2),c=>hits(c)===1?'od razu':ttk(c).toFixed(2).replace('.',',')+' s',1]];
export class Compare{
  constructor(ws,ST){this.ws=ws;this.ST=ST;this.g=[null,null];this.i=1;this.mine=1;this.on=false}
  open(){this.on=true;this.g[0]=this.ws.k;if(this.g[1]===this.g[0])this.g[1]=null;this.i=1;$('wsp').hidden=false;this.draw();$('wsp').querySelector('[data-w="cs:1"]')?.focus({preventScroll:true})}
  close(){this.on=false;$('wsp').hidden=true}
  act(k,v){if(k==='cs')this.i=+v;else if(k==='cg'){this.g[this.i]=v;const o=1-this.i;if(!this.g[o])this.i=o;else if(this.i===0)this.i=1}else if(k==='cm')this.mine=+v;this.draw()}
  // część: moje dodatki z tej klasy albo broń prosto z fabryki
  cfg(k){const w=this.ws;return w.cfg(this.mine?w.cls.att[k]:{sight:NATIVE[k]},k)}
  draw(){const w=this.ws,[a,b]=this.g,sc=$('wspl')?.scrollTop||0,slot=i=>{const k=this.g[i];return`<button data-w="cs:${i}" aria-pressed="${this.i===i}"><span>Broń ${i+1}</span>${k?`${sil(k)}<b>${esc(WEAPONS[k].name)}</b><small>${esc(WEAPONS[k].kind)}</small>`:'<b>Wybierz z listy</b><small>Dotknij broni, którą chcesz porównać</small>'}</button>`};
    let win=[0,0],rows='';if(a&&b){const A=this.cfg(a),B=this.cfg(b);rows=[...MORE,...this.ST].map(([t,f,n,up])=>{const x=up?f(A):1-f(A),y=up?f(B):1-f(B),d=Math.abs(x-y)<.004?0:x>y?1:-1;   // dłuższy pasek zawsze znaczy lepiej
      if(d)win[d>0?0:1]++;const q=(v,o)=>n(v)||Math.round(o*100)+'%';return`<li class="${d>0?'l':d<0?'r':''}"><b>${q(A,x)}</b><i style="--v:${(x*100).toFixed(1)}%"></i><span>${t}</span><i style="--v:${(y*100).toFixed(1)}%"></i><b>${q(B,y)}</b></li>`}).join('')}
    $('wsp').innerHTML=`<aside><h2>Porównaj broń</h2><div class="seg" role="group" aria-label="Części"><button data-w="cm:1" aria-pressed="${!!this.mine}">Z moimi częściami</button><button data-w="cm:0" aria-pressed="${!this.mine}">Fabryczne</button></div><div id="wspl">${[...GRP_P,...GRP_S].map(([t,l])=>`<h3>${t}</h3>`+l.filter(k=>open_(w.g,k)).map(k=>`<button data-w="cg:${k}" class="${k===a?'c0':k===b?'c1':''}">${sil(k)}<b>${esc(WEAPONS[k].name)}</b>${k===a?'<em>1</em>':k===b?'<em>2</em>':''}</button>`).join('')).join('')}</div></aside><div id="wspm"><div id="wsps">${slot(0)}${slot(1)}</div>${rows?`<p>${win[0]===win[1]?`Remis: każda wygrywa w ${win[0]} kategoriach.`:`${esc(WEAPONS[win[0]>win[1]?a:b].name)} wygrywa w ${Math.max(...win)} z ${win[0]+win[1]} kategorii.`}</p><ul>${rows}</ul>`:'<p>Wybierz drugą broń z listy, a zobaczysz, która w czym jest lepsza.</p>'}<button class="b" data-w="cx:1">Zamknij porównanie</button></div>`;$('wspl').scrollTop=sc}
}
