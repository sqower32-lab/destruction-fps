// Tryb testowy: po wpisaniu kodu w Ustawieniach można dodać sobie monety i skrzynki albo wymusić rzadkość. Przed pierwszą zmianą zapamiętuje sejf, więc wszystko da się cofnąć.
import {coin} from './icons.js';
import {RAR} from './skins.js';
const $=i=>document.getElementById(i),hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0},CODE=3892922825;
export class Tester{
  constructor(g){this.g=g;this.f=null;const on=e=>{const b=e.target.closest('button[data-tt]');if(!b)return;g.audio.start();g.audio.uiTick();this.do_(b.dataset.tt)};for(const id of['tstb','tstc']){const e=$(id);e.addEventListener('click',on);e.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.matches('input'))this.do_('kod')})}this.draw()}
  get on(){return!!this.g.set.tst?.on}
  keep(){const g=this.g,t=g.set.tst;if(t.v)return;const{own,box,st,coin:c,pity,opened}=g.vault.v;t.v=structuredClone({own,box,st,coin:c,pity,opened})}
  do_(k){const g=this.g,v=g.vault.v,T=g.set.tst;
    if(k==='kod'){const i=$('tstk');if(hash(i.value.trim().toLowerCase())===CODE){g.set.tst={on:1};this.say='Tryb testowy włączony'}else this.say='Zły kod'}
    else if(!this.on)return;
    else if(k==='off'){if(T.v)this.back();g.set.tst=null;this.f=null;this.say=''}
    else if(k==='cof'){if(T.v)this.back();this.f=null;this.say='Wróciły monety, skrzynki i skiny sprzed testów'}
    else{this.keep();if(k[0]==='m'){g.vault.add(+k.slice(1));this.say='Dodano monety'}else if(k==='box'){for(const i of[0,1,2,4])v.box[i]=Math.min(9999,v.box[i]+10);this.say='Dodano po 10 skrzynek'}else if(k[0]==='r'){const r=+k.slice(1);this.f=this.f===r?null:r;this.say=this.f===null?'Skrzynki losują normalnie':'Każda drewniana, stalowa i złota skrzynka da teraz tę rzadkość'}}
    g.save();this.draw();if(g.cr.on&&g.cr.st==='menu')g.cr.draw()}
  back(){const g=this.g,o=g.set.tst.v,v=g.vault.v;Object.assign(v,structuredClone(o));g.set.tst.v=null;for(const c of g.set.cls){for(const k in c.att)if(!g.vault.has(c.att[k].paint,k))c.att[k].paint='none';for(const k in c.kp||{})if(!g.vault.has(c.kp[k],k))c.kp[k]='none';if(c.kn&&!g.vault.has(c.kn))c.kn='n_kiel'}if(!g.vault.has(g.set.glove))g.set.glove='none';g.lo.dress()}
  // wymuszona rzadkość; null = zwykłe losowanie
  rar(t){return this.on&&this.f!==null&&t!==2?this.f:null}
  draw(){const b=(k,t,on)=>`<button data-tt="${k}"${on===undefined?'':` aria-pressed="${on}"`}>${t}</button>`,T=this.g.set.tst,say=this.say?`<p>${this.say}</p>`:'',P=`<h3>Tryb testowy</h3>${say}<div class="chips">${b('m10000','+'+coin(10000))}${b('m100000','+'+coin(100000))}${b('m1000000','+'+coin(1000000))}${b('box','+10 skrzynek')}</div><p>Następne skrzynki dadzą:</p><div class="chips">${[2,3,6].map(r=>b('r'+r,RAR[r].t,this.f===r)).join('')}</div><div class="chips">${T?.v?b('cof','Cofnij wszystko'):''}${b('off',T?.v?'Wyłącz i cofnij':'Wyłącz tryb testowy')}</div>`;
    $('tstb').innerHTML=this.on?P:`<div class="kod"><label for="tstk">Kod</label><input id="tstk" maxlength="24" autocomplete="off" spellcheck="false">${b('kod','Użyj')}</div>${say}`;$('tstc').innerHTML=this.on?P:'';$('tstc').hidden=!this.on}
}
