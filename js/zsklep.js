// Sklep ocalałych w Zarażeniu: mikstury na czas i sprzęt za punkty. Otwarty przed zarażeniem wszędzie, potem przy regałach z zaopatrzeniem.
import {Shop} from './shop.js';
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
const CATS=[['Mikstury',Object.keys(POT)],['Sprzęt',Object.keys(GEAR)]],IT=k=>POT[k]||GEAR[k];
export class ZShop{
  constructor(Z){this.Z=Z;this.g=Z.g;this.on=false;this.cat=-1;this.cx=this.cy=0;const e=$('shop');e.onclick=v=>{const b=v.target.closest('[data-b]');if(b&&!this.g.in.locked)this.act(b.dataset.b)};e.ontouchstart=v=>v.stopPropagation()}
  end(){this.close();$('shop').onclick=null;this.btn(false)}
  near(){const p=this.g.pl.p;return this.Z.S.L.some(o=>o.k==='shop'&&Math.abs(o.p.y-1.15-p.y)<1.6&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<3.4)}
  can(){const Z=this.Z;return!Z.you.inf&&this.g.pl.alive&&!Z.fin&&!Z.use&&(!Z.on||this.near())}
  // powód, dla którego nie da się kupić; pusty = można
  why(k){const Z=this.Z,pl=this.g.pl,wp=this.g.wp;if(k==='amo'&&Z.guns.every(q=>Z.fullA(q.k))||k==='kev'&&pl.armor>=75||k==='med'&&pl.hp>=Z.maxHp-1||k==='gra'&&wp.frag>=3||k==='min'&&Z.mines>=4)return'masz';return Z.you.pts<IT(k).p?'za drogo':''}
  buy(k){const Z=this.Z,g=this.g,pl=g.pl,wp=g.wp,q=IT(k);if(!q||!this.can())return;const y=this.why(k);if(y){g.audio.zom?.(null,'deny');this.msg=y==='masz'?'Tego masz już pełno':`Brakuje ${q.p-Z.you.pts} pkt`;return}if(!Z.pay(q.p,'gun'))return;this.msg='';
    if(POT[k])Z.drink(k);else{if(k==='amo')for(const x of Z.guns)Z.ammo(x.k);else if(k==='kev')pl.armor=75;else if(k==='med')pl.hp=Z.maxHp;else if(k==='gra')wp.frag=3;else if(k==='min')Z.mines=Math.min(4,Z.mines+2);g.audio.mech?.('in')}}
  act(k){if(k==='!x')return this.close();this.buy(k);if(this.on)this.draw()}
  open(){if(this.on)return;if(!this.can()){if(!this.Z.you.inf&&this.g.pl.alive&&!this.Z.fin)this.g.ui.toast('Sklep otworzysz przy regale z zaopatrzeniem');return}this.on=true;this.cat=-1;this.msg='';this.cx=innerWidth/2;this.cy=innerHeight/2;$('shop').hidden=false;document.body.classList.add('shop');this.draw();this.cur()}
  draw(){const Z=this.Z,T=this.g.in.touch,pt=Z.you.pts;this.dk=pt;const key=(i,j)=>T?'':this.cat===i?`<kbd>${j+1}</kbd>`:'';
    $('shop').innerHTML=`<header><h2>Sklep</h2><b class="zpk_">${pt} pkt</b><p>${Z.on?'Zombie nie czekają, aż skończysz':'Mikstury zaczynają działać od razu po kupieniu'}</p><button class="x" data-b="!x" aria-label="Zamknij sklep">${T?'':`<kbd>${this.g.in.keys.nm('KeyB')}</kbd>`}${'Zamknij'}</button></header><div class="sc_ zs_">${CATS.map(([t,l],i)=>`<section class="${this.cat===i?'on':''}"><h3>${T?'':`<kbd>${i+1}</kbd>`}${t}</h3><div>${l.map((k,j)=>{const q=IT(k),y=this.why(k),left=Math.ceil(Z.pot[k]||0),P=!!POT[k];return`<button data-b="${k}" class="${y==='masz'||left?'own':''}${y==='za drogo'?' no':''}">${key(i,j)}<em style="--c:${q.c}"><svg viewBox="0 0 24 24">${P?`<path class="f" d="${FL}"/><path class="s" transform="translate(8.1 12.200) scale(.32)" d="${q.ic}"/>`:`<path class="f" d="${q.ic}"/>`}</svg></em><strong>${q.t}</strong><small>${left?`działa jeszcze ${left} s`:y==='masz'?'masz':P?`${q.d}, ${q.s}\u00a0s`:q.d}</small><b>${q.p}</b></button>`}).join('')}</div></section>`).join('')}</div><footer><p>${this.msg||''}</p></footer>`}
  // mysz steruje kursorem sklepu, cyfry wybierają dział i pozycję
  input(i){if(i.locked){const k=.0021*(this.g.set.sens||1);this.cx=clamp(this.cx+i.lx/k,4,innerWidth-4);this.cy=clamp(this.cy+i.ly/k*(this.g.set.invert?-1:1),4,innerHeight-4);const b=this.cur();if(i.hit('fire')&&b)this.act(b.dataset.b)}
    for(let n=1;n<=9;n++)if(i.now.has('w'+n)){i.now.delete('w'+n);if(this.cat<0){if(n<=CATS.length){this.cat=n-1;this.draw()}}else{const k=CATS[this.cat][1][n-1];this.cat=-1;if(k)this.act(k);else this.draw()}break}
    i.lx=i.ly=0;i.fire=false;i.ads=false;i.wheel=0;for(const a of['fire','grenade','charge','reload','quick','next','bash','streak'])i.now.delete(a)}
  update(){const c=this.can();this.btn(c&&!this.on||!!this.Z.you.inf&&!this.Z.fin);if(this.on&&!c)this.close();if(this.on&&(this.dk!==this.Z.you.pts||this.g.w.time-(this.dt_||0)>1)){this.dt_=this.g.w.time;const c=this.cat;this.draw();this.cat=c;this.cur()}}
}
for(const k of['cur','close','btn'])ZShop.prototype[k]=Shop.prototype[k];
