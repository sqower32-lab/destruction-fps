// Tryb Bomba: pieniądze, sklep gracza i zakupy botów (eco, force, pełny zakup). Obiekt żyje w Bomb.shop
import {WEAPONS} from './config.js';
import {open_} from './loadout.js';
import {A} from './assets.js';
import {ic,sil} from './icons.js';
import {clamp,rnd,pick} from './util.js';
import {SIDE} from './gren.js';
const $=i=>document.getElementById(i),MAX=12000,START=800;
export const PRICE={revolver:700,smg:1250,shotgun:1500,dmr:2400,rifle:2900,lmg:3900,sniper:4750};
export const GEAR={kev:{t:'Kevlar',p:650,d:"50 armor",i:'arm'},helm:{t:"Kevlar and helmet",p:1000,d:"75 armor and head protection",i:'armor'},kit:{t:"Defuse kit",p:400,d:"you defuse twice as fast",i:'kit'},chg:{t:"Breaching charge",p:400,d:"blows up a wall, 2 at most",i:'chg'},frag:{t:"Frag",p:300,d:"1 at most",i:'frag'},flash:{t:"Flash",p:200,d:"1 at most",i:'flash'},smk:{t:"Smoke",p:300,d:"1 at most",i:'smk'}};
const CATS=[["Pistols and light",['revolver','smg','shotgun']],["Rifles",['rifle','dmr','lmg','sniper']],["Gear",['kev','helm','kit','chg']],["Grenades",['frag','flash','smk']]];
const KILL={smg:600,shotgun:900,sniper:100},PLAN={eco:"eco, we save money",force:"force, we spend everything",full:"full buy",pist:"pistols and small gear"};
const usd=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+' $';
export class Shop{
  constructor(md){this.md=md;this.g=md.g;this.on=false;this.plan=['pist','pist'];this.ls=[0,0];this.cx=this.cy=0;for(const k in PRICE)if(open_(this.g,k))A.gun(k);
    const e=$('shop');e.onclick=ev=>{const b=ev.target.closest('[data-b]');if(b&&!this.g.in.locked)this.act(b.dataset.b)};e.ontouchstart=ev=>ev.stopPropagation();$('cash').hidden=false;this.reset()}
  end(){this.close();$('cash').hidden=true;$('shop').onclick=null;this.btn(false)}
  get you(){return this.md.a.you}
  reset(){this.you.cash=START;for(const b of this.md.a.bots){b.cash=START;b.inv={gun:'pistol',arm:0,frag:0,flash:0,smk:0,kit:0}}this.inv=this.bare();this.ls=[0,0];this.show()}
  bare(){return{pri:null,sec:'pistol',arm:0,helm:0,kit:0,chg:0,frag:0,flash:0,smk:0}}
  belt(){return this.inv.pri?[this.inv.pri,this.inv.sec]:[this.inv.sec]}
  // kto przeżył rundę, zachowuje sprzęt; stan zapisany przed zbudowaniem nowej rundy
  keep(alive){const g=this.g,wp=g.wp,i=this.inv;if(!alive){this.inv=this.bare();return}i.pri=wp.belt.find(k=>!SIDE.has(k))||null;i.sec=wp.belt.find(k=>SIDE.has(k))||'pistol';i.arm=g.pl.armor|0;if(!i.arm)i.helm=0;i.chg=Math.min(2,wp.chg);i.frag=Math.min(1,wp.frag);i.flash=wp.flash;i.smk=wp.smk}
  // ustawienie gracza na starcie rundy i po każdym zakupie
  apply(first){const g=this.g,wp=g.wp,i=this.inv;wp.belt=this.belt();wp.frag=i.frag;wp.flash=i.flash;wp.smk=i.smk;wp.chg=i.chg;g.pl.armor=i.arm;g.pl.helm=i.helm;g.ui.slots(wp.belt,wp.cfg);if(first)wp.equip(wp.belt[0],true)}
  round(){this.got=new Map();this.apply(true);this.strat();if(!this.md.nt?.guest)for(const b of this.md.a.bots)if(!b.hu)this.bot(b);this.show()}
  picked(k,old){if(SIDE.has(k))this.inv.sec=k;else this.inv.pri=k;this.got?.delete(k);this.got?.delete(old)}
  // --- pieniądze ---
  add(x,n){if(!x||!n)return;x.cash=Math.max(0,Math.min(MAX,(x.cash||0)+n));if(x.me){this.dl=(this.dt>0?this.dl:0)+n;this.dt=2.4;this.show()}}
  kill(k){this.add(k,KILL[k.me?this.g.wp.cur:k.e?.kind]??300)}
  // wynik rundy: wygrana 3250 (cel 3500), przegrana rośnie z serią porażek, podłożona bomba dokłada przegranym 800
  pay(t,obj,planted,atk){const P=[this.you,...this.md.a.bots];for(const s of[0,1]){const win=s===t,n=win?obj?3500:3250:1900+400*Math.min(4,this.ls[s])+(planted&&s===atk?800:0);this.ls[s]=win?0:this.ls[s]+1;for(const x of P)if(x.team===s)this.add(x,n)}}
  show(){$('cash').innerHTML=`<b>${usd(this.you.cash)}</b>${this.dt>0&&this.dl?`<i class="${this.dl>0?'':'m'}">${this.dl>0?'+':'−'}${usd(Math.abs(this.dl))}</i>`:''}`;if(this.on)this.draw()}
  // --- plan drużyny: średnia gotówka i seria porażek decydują, czy oszczędzać ---
  strat(){const md=this.md;if(md.nt?.guest)return;for(const s of[0,1]){const L=md.a.bots.filter(b=>b.team===s&&!b.hu),m=L.length?L.reduce((n,b)=>n+b.cash+(b.inv.gun!=='pistol'?2200:0),0)/L.length:this.you.cash,last=(md.n%5)===0||md.a.team[1-s]>=md.a.goal-1;this.plan[s]=md.n%5===1?'pist':m>=3700?'full':last||m>=1900&&Math.random()<.45?'force':'eco'}}
  bot(b){const p=this.plan[b.team],i=b.inv,buy=(c,f)=>{if(b.cash>=c){b.cash-=c;f();return true}return false},arm=()=>{if(i.arm<30)buy(1000,()=>i.arm=45)||buy(650,()=>i.arm=30)},nade=q=>{for(const k of['smk','flash','frag'])if(!i[k]&&Math.random()<q)buy(GEAR[k].p,()=>i[k]=1)};
    if(p==='pist'){Math.random()<.55?arm():nade(.4);return}if(p==='eco'){if(i.gun==='pistol'&&b.cash>3200)buy(700,()=>i.gun='revolver');return}
    if(i.gun==='pistol'||i.gun==='revolver'){if(p==='full')Math.random()<.16&&buy(4750,()=>i.gun='sniper')||Math.random()<.12&&buy(3900,()=>i.gun='lmg')||Math.random()<.18&&buy(2400,()=>i.gun='dmr')||buy(2900,()=>i.gun='rifle')||buy(1250,()=>i.gun='smg');else Math.random()<.25&&buy(2900,()=>i.gun='rifle')||Math.random()<.4&&buy(1500,()=>i.gun='shotgun')||buy(1250,()=>i.gun='smg')}
    arm();if(!this.md.side(b.team)&&!i.kit&&Math.random()<.5)buy(400,()=>i.kit=1);nade(p==='full'?.6:.25)}
  // --- zakupy gracza ---
  can(){const md=this.md,pl=this.g.pl;return pl.alive&&!md.a.done&&(md.ph==='buy'||md.ph==='live'&&md.rt<15&&pl.p.distanceTo(md.base[md.side(0)?0:1])<13)}
  cost(k){return PRICE[k]??GEAR[k]?.p}
  has(k){const i=this.inv,wp=this.g.wp;return k in PRICE?i.pri===k||i.sec===k:k==='kev'?i.arm>=50&&!i.helm:k==='helm'?i.helm&&i.arm>=75:k==='kit'?i.kit:k==='chg'?wp.chg>=2:wp[k]>=1}
  // powód, dla którego nie da się kupić; pusty = można
  why(k){const w=this.g.wp;if(k in PRICE&&!open_(this.g,k))return"locked";if(k==='kit'&&this.md.side(0))return"defense only";if(k==='kev'&&this.inv.helm&&this.inv.arm>=50)return"you have better";if(this.has(k))return"owned";const back=k in PRICE?this.back(k):0;return this.you.cash+back<this.cost(k)?"too expensive":''}
  back(k){const o=SIDE.has(k)?this.inv.sec:this.inv.pri;return this.got.get(o)||0}
  sync(){const wp=this.g.wp,i=this.inv;i.chg=wp.chg;i.frag=wp.frag;i.flash=wp.flash;i.smk=wp.smk;i.arm=this.g.pl.armor|0}
  buy(k,quiet){const g=this.g,wp=g.wp,i=this.inv;if(!this.can())return false;this.sync();
    if(this.has(k)&&this.got.has(k)){const c=this.got.get(k);this.got.delete(k);if(k in PRICE){if(SIDE.has(k))i.sec='pistol';else i.pri=null}else if(k==='kev'||k==='helm')i.arm=i.helm=0;else if(k==='chg')i.chg--;else i[k]=0;this.add(this.you,c);this.apply();if(!wp.belt.includes(wp.cur))wp.equip(wp.belt[0],true);g.audio.uiTick(420);return true}
    const y=this.why(k);if(y){if(!quiet){g.audio.uiTick(240);this.msg=y==="owned"?"You already have this":y==="locked"?"This weapon is waiting for map secrets":y==="defense only"?"The defuse kit is useful only on defense":y==="you have better"?"You already have better protection":`You need ${usd(this.cost(k)-this.you.cash)} more`;this.draw()}return false}
    let c=this.cost(k);if(k in PRICE){const sl=SIDE.has(k)?'sec':'pri',o=i[sl];if(this.got.has(o)){this.add(this.you,this.got.get(o));this.got.delete(o)}i[sl]=k;const v=wp.inv[k];v.mag=wp.cfg[k].mag;v.res=wp.cfg[k].reserve;A.gun(k)}else if(k==='kev'){i.arm=50;i.helm=0}else if(k==='helm'){i.arm=75;i.helm=1;if(this.got.has('kev')){c-=this.got.get('kev');this.got.delete('kev')}}else if(k==='chg')i.chg++;else i[k]=1;
    this.got.set(k,(k==='chg'?this.got.get(k)||0:0)+c);this.add(this.you,-c);this.apply();if(k in PRICE)wp.equip(k,true);g.audio.mech(k in PRICE?'bolt':'mag');this.msg='';return true}
  auto(m){const c=this.g.wp.cls_,B=(...l)=>{for(const k of l)if(this.buy(k,1))return true;return false};if(m==='eco'){this.close();this.g.ui.toast("Eco: you save for the next round");return}
    if(m==='full'){const w=PRICE[c.p]&&open_(this.g,c.p)?c.p:'rifle';if(!this.inv.pri&&this.you.cash<PRICE[w]+650){this.msg=`A full buy needs ${usd(PRICE[w]+650-this.you.cash)} more`;this.g.audio.uiTick(240);this.draw();return}if(!this.inv.pri)B(w,'rifle')}else if(!this.inv.pri){for(const w of[c.p,'rifle','dmr','smg'])if(PRICE[w]&&this.you.cash>=PRICE[w]&&B(w))break}
    B('helm','kev');if(!this.md.side(0))B('kit');B('smk');B('flash');B('frag');B('chg');this.close()}
  act(k){this.la=this.g.w.time;this.g.audio.start();if(k[0]==='!'){k==='!x'?this.close():this.auto(k.slice(1))}else this.buy(k);if(this.on)this.draw()}
  // --- okno ---
  open(){if(this.on||!this.can())return;this.on=true;this.cat=-1;this.msg='';this.la=-9;this.cx=innerWidth/2;this.cy=innerHeight/2;$('shop').hidden=false;document.body.classList.add('shop');this.draw();this.cur()}
  close(){if(!this.on)return;this.on=false;$('shop').hidden=$('shcur').hidden=true;document.body.classList.remove('shop');this.g.in.fire=false}
  btn(v){if(this.bv!==v){this.bv=v;for(const b of document.querySelectorAll('#touch [data-a=shop]'))b.hidden=!v}}
  draw(){const c=this.you.cash,key=(i,j)=>this.cat<0?'':this.cat===i?`<kbd>${j+1}</kbd>`:'';
    $('shop').innerHTML=`<header><h2>Shop</h2><b>${usd(c)}</b><p>Team: ${PLAN[this.plan[0]]}</p><button class="x" data-b="!x" aria-label="Close shop"><kbd data-k="KeyB">B</kbd>Close</button></header><div class="sc_">${CATS.map(([t,l],i)=>`<section class="${this.cat===i?'on':''}"><h3>${this.g.in.touch?'':`<kbd>${i+1}</kbd>`}${t}</h3>${l.map((k,j)=>{const y=this.why(k),h=this.has(k),r=h&&this.got.has(k),G=GEAR[k];return`<button data-b="${k}" class="${h?'own':''}${y&&!h?' no':''}">${key(i,j)}<em>${G?ic(G.i):sil(k)}</em><strong>${G?G.t:WEAPONS[k].name}</strong><small>${r?"click to give it back":h?"owned":y&&y!=="too expensive"?y:G?G.d:WEAPONS[k].kind}</small><b>${usd(this.cost(k))}</b></button>`}).join('')}</section>`).join('')}</div><footer><button data-b="!eco">${this.g.in.touch?'':'<kbd>7</kbd>'}Eco<small>buy nothing</small></button><button data-b="!force">${this.g.in.touch?'':'<kbd>8</kbd>'}Force<small>spend everything</small></button><button data-b="!full" class="go">${this.g.in.touch?'':'<kbd>9</kbd>'}Full buy<small>class weapon, kevlar, grenades</small></button><p>${this.msg||''}</p></footer>`}
  cur(){const e=$('shcur');if(!e)return;e.hidden=!this.g.in.locked;e.style.transform=`translate(${this.cx}px,${this.cy}px)`;const b=document.elementFromPoint(this.cx,this.cy)?.closest?.('#shop [data-b]');if(b!==this.hv){this.hv?.classList.remove('hov');this.hv=b;b?.classList.add('hov')}return b}
  // mysz steruje kursorem sklepu, cyfry wybierają dział i pozycję
  input(i){if(Math.abs(i.lx)+Math.abs(i.ly)>.004)this.la=this.g.w.time;if(i.locked){const k=.0021*(this.g.set.sens||1);this.cx=clamp(this.cx+i.lx/k,4,innerWidth-4);this.cy=clamp(this.cy+i.ly/k*(this.g.set.invert?-1:1),4,innerHeight-4);const b=this.cur();if(i.hit('fire')&&b)this.act(b.dataset.b)}
    for(let n=1;n<=9;n++)if(i.now.has('w'+n)){i.now.delete('w'+n);if(n>=7){this.act(['!eco','!force','!full'][n-7]);break}if(this.cat<0){if(n<=CATS.length){this.cat=n-1;this.draw()}}else{const k=CATS[this.cat][1][n-1];this.cat=-1;if(k)this.act(k);else this.draw()}break}
    i.lx=i.ly=0;i.fire=false;i.ads=false;i.wheel=0;for(const a of['fire','grenade','charge','reload','quick','next','bash'])i.now.delete(a)}
  update(dt){const c=this.can();this.btn(c&&!this.on);if(this.on&&!c)this.close();if(this.dt>0&&(this.dt-=dt)<=0)this.show()}
}
