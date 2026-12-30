// Sklep ocalałych w Zarażeniu: broń, perki, mikstury na czas i sprzęt, wszystko z jednej puli punktów. Otwarty przed zarażeniem wszędzie, potem przy regałach z zaopatrzeniem.
import {Shop} from './shop.js';
import {A} from './assets.js';
import {WEAPONS} from './config.js';
import {sil} from './icons.js';
import {PERK,ZGUN,ZPERK} from './zstuff.js';
import {clamp} from './util.js';
const $=i=>document.getElementById(i);
const FL='M9 2h6v2h-1v5l5.500 9.500A2.300 2.300 0 0 1 17.500 22h-11a2.300 2.300 0 0 1-2-3.500L10 9V4H9z';
// s = ile sekund działa
export const POT={
  rece:{t:'Szybkie dłonie',d:'przeładowanie i zmiana broni dwa razy szybciej',p:400,s:60,c:'#5fd68a',ic:'M7 2h7l-1 6h6L9 22l1.500-9H4z'},
  bieg:{t:'Rozpęd',d:'biegasz o jedną czwartą szybciej',p:400,s:45,c:'#ffe14d',ic:'M13 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM8 8l6-1 3 4h4v2h-5l-2-2-2 4 4 3-1 6h-2l1-5-5-3-3 5H2v-2h3l3-6z'},
  sila:{t:'Furia',d:'pociski ranią o 40% mocniej',p:600,s:45,c:'#ff8a3d',ic:'M5 22V9l3-6 3 6v13zM13 22V9l3-6 3 6v13z'},
  skok:{t:'Sprężyna',d:'skaczesz dwa razy wyżej',p:300,s:60,c:'#6fc3ff',ic:'M12 1l7 8h-4v5H9V9H5zM5 17h14v2H5zM8 21h8v2H8z'},
  skora:{t:'Kamienna skóra',d:'ciosy zombie ranią o połowę słabiej',p:600,s:45,c:'#c9b39a',ic:'M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z'},
  kam:{t:'Kamuflaż',d:'zombie tracą Cię z oczu',p:700,s:12,c:'#d6a2ff',ic:'M12 5c6 0 10 7 10 7s-4 7-10 7S2 12 2 12s4-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'}};
const GEAR={
  amo:{t:'Amunicja',d:'do całej broni',p:500,c:'#ffd21f',ic:'M7 22V9c0-3 1-5 1.500-7h1C10 4 11 6 11 9v13zM14 22V9c0-3 1-5 1.500-7h1C17 4 18 6 18 9v13z'},
  kev:{t:'Kevlar',d:'75 pancerza',p:800,c:'#7fd0ff',ic:'M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z'},
  med:{t:'Apteczka',d:'pełne zdrowie',p:600,c:'#7dff8a',ic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'},
  gra:{t:'Granaty',d:'trzy odłamkowe',p:400,c:'#ffd21f',ic:'M10 2h5v3h3l2 3-1.500 1L17 7h-1.500a7 7 0 1 1-5.500.200V5h-1V2z'},
  min:{t:'Miny',d:'dwie na drogę zombie',p:500,c:'#ff9a4a',ic:'M2 15h20l-2.200 6H4.200zM6.500 10.500h11V13.500h-11zM10 7.500h4v2h-4z'}};
const GUNS=[['Pistolety',['sc','mp','de','revolver']],['Pistolety maszynowe',['mk','smg','pm','pp']],['Strzelby',['db','shotgun','sd']],['Karabiny',['kt','bp','ks','rifle','zb']],['Wyborowe i snajperskie',['sl','dmr','sniper','sw']],['Karabiny maszynowe',['lmg','km']]];
const TABS=[['Broń',GUNS],['Perki',[['',Object.keys(ZPERK)]]],['Mikstury i sprzęt',[['Mikstury',Object.keys(POT)],['Sprzęt',Object.keys(GEAR)]]]];
const PK=(p,n)=>`<i>${`zostaje ${p},`}</i> `+(n<1?'bez perków':n===1?'1 perk':n<5?`${n} perki`:`${n} perków`);
// k: "g:broń", "p:perk" albo sama nazwa mikstury lub sprzętu
const IT=k=>k[1]===':'?k[0]==='g'?{t:WEAPONS[k.slice(2)].name,p:ZGUN[k.slice(2)]}:{...PERK[k.slice(2)],p:ZPERK[k.slice(2)]}:POT[k]||GEAR[k];
export class ZShop{
  constructor(Z){this.Z=Z;this.g=Z.g;this.on=false;this.tab=0;this.cx=this.cy=0;const e=$('shop');e.onclick=v=>{const b=v.target.closest('[data-b]');if(b&&!this.g.in.locked)this.act(b.dataset.b)};e.ontouchstart=v=>v.stopPropagation()}
  end(){this.close();$('shop').onclick=null;this.btn(false)}
  near(){const p=this.g.pl.p;return this.Z.S.L.some(o=>o.k==='shop'&&Math.abs(o.p.y-1.15-p.y)<1.6&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<3.4)}
  can(){const Z=this.Z;return!Z.you.inf&&this.g.pl.alive&&!Z.fin&&!Z.use&&(!Z.on||this.near())}
  // na ile perków starczy punktów, zaczynając od najtańszych
  left(pt){const Z=this.Z;let n=0;for(const p of Object.keys(ZPERK).filter(k=>!Z.perks.includes(k)).map(k=>ZPERK[k]).sort((a,b)=>a-b)){if(p>pt||Z.perks.length+n>=Z.maxP)break;pt-=p;n++}return n}
  // powód, dla którego nie da się kupić; pusty = można
  why(k){const Z=this.Z,pl=this.g.pl,wp=this.g.wp,q=IT(k),id=k.slice(2);if(k[1]===':'?k[0]==='g'?Z.has(id):Z.perks.includes(id):k==='amo'&&Z.guns.every(q=>Z.fullA(q.k))||k==='kev'&&pl.armor>=75||k==='med'&&pl.hp>=Z.maxHp-1||k==='gra'&&wp.frag>=3||k==='min'&&Z.mines>=4)return'masz';if(k[0]==='p'&&k[1]===':'&&Z.perks.length>=Z.maxP)return'komplet';return Z.you.pts<q.p?'za drogo':''}
  buy(k){const Z=this.Z,g=this.g,pl=g.pl,wp=g.wp,q=IT(k);if(!q||!this.can())return;const y=this.why(k);if(y){g.audio.zom?.(null,'deny');this.msg=y==='masz'?k[0]==='g'&&k[1]===':'?'Tę broń już masz':'Tego masz już pełno':y==='komplet'?'Masz już cztery perki, więcej się nie zmieści':`Brakuje ${q.p-Z.you.pts} pkt`;return}if(!Z.pay(q.p,'gun'))return;this.msg='';
    if(k[1]===':'){if(k[0]==='g')Z.give(k.slice(2));else Z.addPerk(k.slice(2));g.audio.mech?.('in')}
    else if(POT[k])Z.drink(k);else{if(k==='amo')for(const x of Z.guns)Z.ammo(x.k);else if(k==='kev')pl.armor=75;else if(k==='med')pl.hp=Z.maxHp;else if(k==='gra')wp.frag=3;else if(k==='min')Z.mines=Math.min(4,Z.mines+2);g.audio.mech?.('in')}}
  act(k){if(k==='!x')return this.close();if(k[0]==='#'){this.tab=+k[1];this.msg='';this.g.audio.uiTick?.()}else this.buy(k);if(this.on)this.draw()}
  open(){if(this.on)return;if(!this.can()){if(!this.Z.you.inf&&this.g.pl.alive&&!this.Z.fin)this.g.ui.toast('Sklep otworzysz przy regale z zaopatrzeniem');return}this.on=true;this.msg='';this.cx=innerWidth/2;this.cy=innerHeight/2;$('shop').hidden=false;document.body.classList.add('shop');this.draw();this.cur()}
  // kto przegapił sklep, dostaje broń ze swojej klasy
  auto(){const Z=this.Z,k=Z.g.wp.cls_.p,q=ZGUN[k]&&k!=='pistol'?k:'rifle';if(this.did||Z.you.inf||Z.guns.some(x=>x.k!=='pistol')||Z.perks.length||Z.you.pts<ZGUN[q])return;Z.you.pts-=ZGUN[q];Z.give(q,1);this.g.ui.toast(`Kupiono za Ciebie: ${WEAPONS[q].name}`)}
  peek(k){if(k[1]!==':'||k[0]!=='g')return'';k=k.slice(2);A.fetchGun?.(k);const w=WEAPONS[k],c=w,r=w.burst?60/((60/c.rpm*w.burst+w.bgap)/w.burst):c.rpm;return`${w.name}: ${w.kind.toLowerCase()}, obrażenia ${Math.round(c.dmg)}${c.pellets>1?` razy ${c.pellets}`:''}, ${Math.round(r)} strzałów na minutę, ${c.mag} w magazynku`}
  card(k,h){const Z=this.Z,q=IT(k),y=this.why(k),w=k[1]===':'&&k[0]==='g',P=!!POT[k]&&k[1]!==':',left=P?Math.ceil(Z.pot[k]||0):0,o=y==='masz'||left;
    const im=w?`<em>${sil(k.slice(2))}</em>`:`<em style="--c:${q.c}"><svg viewBox="0 0 24 24">${P?`<path class="f" d="${FL}"/><path class="s" transform="translate(8.1 12.200) scale(.32)" d="${q.ic}"/>`:`<path class="f" d="${q.ic}"/>`}</svg></em>`;
    return`<button data-b="${k}" class="${o?'own':''}${y==='za drogo'||y==='komplet'?' no':''}">${im}<strong>${q.t}</strong><small>${left?`działa jeszcze ${left} s`:y==='masz'?'masz':w?y?h:PK(Z.you.pts-q.p,this.left(Z.you.pts-q.p)):P?`${q.d}, ${q.s}\u00a0s`:q.d}</small><b>${q.p}</b></button>`}
  draw(){const Z=this.Z,T=this.g.in.touch,pt=Z.you.pts,e=$('shop'),sc=e.scrollTop;this.dk=pt;const G=TABS[this.tab][1],pre=this.tab===0?'g:':this.tab===1?'p:':'';
    e.innerHTML=`<header><h2>Sklep</h2><b class="zpk_">${pt} pkt</b><p>${this.tab===0?'Im droższa broń, tym mniej zostaje na perki':this.tab===1?`Perki działają do zarażenia. Masz ${Z.perks.length} z ${Z.maxP}`:Z.on?'Zombie nie czekają, aż skończysz':'Mikstury zaczynają działać od razu po kupieniu'}</p><button class="x" data-b="!x" aria-label="Zamknij sklep">${T?'':`<kbd>${this.g.in.keys.nm('KeyB')}</kbd>`}${'Zamknij'}</button></header><div class="ztab" role="group" aria-label="Dział sklepu">${TABS.map(([t],i)=>`<button data-b="#${i}" aria-pressed="${i===this.tab}">${T?'':`<kbd>${i+1}</kbd>`}${t}</button>`).join('')}</div><div class="sc_ zk_ t${this.tab}">${G.map(([t,l])=>`<section>${t?`<h3>${t}</h3>`:''}<div>${l.map(k=>this.card(pre+k,t)).join('')}</div></section>`).join('')}</div><footer><p>${this.msg||''}</p></footer>`;e.scrollTop=sc;this.hv=null}
  // mysz steruje kursorem sklepu, cyfry przełączają działy
  input(i){if(i.locked){const k=.0021*(this.g.set.sens||1);this.cx=clamp(this.cx+i.lx/k,4,innerWidth-4);this.cy=clamp(this.cy+i.ly/k*(this.g.set.invert?-1:1),4,innerHeight-4);if(i.wheel)$('shop').scrollTop+=i.wheel*90;const b=this.cur();if(i.hit('fire')&&b)this.act(b.dataset.b)}
    for(let n=1;n<=9;n++)if(i.now.has('w'+n)){i.now.delete('w'+n);if(n<=TABS.length)this.act('#'+(n-1));break}
    i.lx=i.ly=0;i.fire=false;i.ads=false;i.wheel=0;for(const a of['fire','grenade','charge','reload','quick','next','bash','streak'])i.now.delete(a)}
  update(){const Z=this.Z,c=this.can();if(!this.so&&!Z.on&&Z.t0<Z.t1-.8&&c){this.so=1;this.open()}this.btn(c&&!this.on||!!Z.you.inf&&!Z.fin);if(this.on&&!c)this.close();if(this.on&&(this.dk!==Z.you.pts||this.tab===2&&this.g.w.time-(this.dt_||0)>1)){this.dt_=this.g.w.time;this.draw();this.cur()}}
}
for(const k of['cur','close','btn'])ZShop.prototype[k]=Shop.prototype[k];
