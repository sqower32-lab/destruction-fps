// Tryb Bomba: pieniądze, sklep gracza i zakupy botów (eco, force, pełny zakup). Obiekt żyje w Bomb.shop
import {WEAPONS} from './config.js';
import {open_} from './loadout.js';
import {A} from './assets.js';
import {ic,sil} from './icons.js';
import {clamp,rnd,pick} from './util.js';
import {SIDE,fam} from './arms.js';
const $=i=>document.getElementById(i),MAX=12000,START=800;
export const PRICE={sc:300,mp:500,revolver:600,de:750,mk:1050,smg:1250,pm:1500,pp:1700,db:1200,shotgun:1500,sd:2100,kt:2050,ks:2700,rifle:2900,bp:3100,zb:3300,sl:1700,dmr:2400,sniper:4750,sw:5200,lmg:3900,km:4600};
export const GEAR={kev:{t:'Kevlar',p:650,d:'50 pancerza',i:'arm'},helm:{t:'Kevlar i hełm',p:1000,d:'75 pancerza i osłona głowy',i:'armor'},kit:{t:'Zestaw saperski',p:400,d:'rozbrajasz dwa razy szybciej',i:'kit'},chg:{t:'Ładunek wyważający',p:400,d:'wysadza ścianę, najwyżej 2',i:'chg'},frag:{t:'Odłamkowy',p:300,d:'najwyżej 1',i:'frag'},flash:{t:'Błyskowy',p:200,d:'najwyżej 1',i:'flash'},smk:{t:'Dymny',p:300,d:'najwyżej 1',i:'smk'}};
const CATS=[['Pistolety',['sc','mp','revolver','de']],['Pistolety maszynowe',['mk','smg','pm','pp']],['Strzelby',['db','shotgun','sd']],['Karabiny',['kt','ks','rifle','bp','zb']],['Wyborowe i maszynowe',['sl','dmr','sniper','sw','lmg','km']],['Sprzęt i granaty',['kev','helm','kit','chg','frag','flash','smk']]],COLS=[[0,1],[2,3],[4],[5]];
const KILL={smg:600,shotgun:900,sniper:100,sl:300},PLAN={eco:'eco, oszczędzamy',force:'force, wydajemy wszystko',full:'pełny zakup',pist:'pistolety i drobny sprzęt'};
const usd=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f')+' $';
// boty jednego meczu wybierają z ograniczonej puli, żeby na karcie graficznej nie leżało naraz dwadzieścia kompletów tekstur
const some=(l,n)=>l.slice().sort(()=>Math.random()-.5).slice(0,n),stock=()=>({S:some(['sc','mp','revolver','de'],2),M:some(['mk','smg','pm','pp'],2),G:some(['db','shotgun','sd'],1),R:['ks',...some(['rifle','bp','zb'],2),...some(['kt'],1)],D:some(['sl','dmr'],1),X:Math.random()<.25?['sniper','sw']:['sniper'],L:some(['lmg','km'],1)});
export class Shop{
  constructor(md){this.md=md;this.g=md.g;this.on=false;this.plan=['pist','pist'];this.ls=[0,0];this.cx=this.cy=0;this.pool=stock();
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
  kill(k){const w=k.me?this.g.wp.cur:k.e?.kind;this.add(k,KILL[w]??KILL[fam(w)]??300)}
  // wynik rundy: wygrana 3250 (cel 3500), przegrana rośnie z serią porażek, podłożona bomba dokłada przegranym 800
  pay(t,obj,planted,atk){const P=[this.you,...this.md.a.bots];for(const s of[0,1]){const win=s===t,n=win?obj?3500:3250:1900+400*Math.min(4,this.ls[s])+(planted&&s===atk?800:0);this.ls[s]=win?0:this.ls[s]+1;for(const x of P)if(x.team===s)this.add(x,n)}}
  show(){$('cash').innerHTML=`<b>${usd(this.you.cash)}</b>${this.dt>0&&this.dl?`<i class="${this.dl>0?'':'m'}">${this.dl>0?'+':'−'}${usd(Math.abs(this.dl))}</i>`:''}`;if(this.on)this.draw()}
  // --- plan drużyny: średnia gotówka i seria porażek decydują, czy oszczędzać ---
  strat(){const md=this.md;if(md.nt?.guest)return;for(const s of[0,1]){const L=md.a.bots.filter(b=>b.team===s&&!b.hu),m=L.length?L.reduce((n,b)=>n+b.cash+(SIDE.has(b.inv.gun)?0:2200),0)/L.length:this.you.cash,last=(md.n%5)===0||md.a.team[1-s]>=md.a.goal-1;this.plan[s]=md.n%5===1?'pist':m>=3700?'full':last||m>=1900&&Math.random()<.45?'force':'eco'}}
  bot(b){const p=this.plan[b.team],i=b.inv,buy=(c,f)=>{if(b.cash>=c){b.cash-=c;f();return true}return false},arm=()=>{if(i.arm<30)buy(1000,()=>i.arm=45)||buy(650,()=>i.arm=30)},nade=q=>{for(const k of['smk','flash','frag'])if(!i[k]&&Math.random()<q)buy(GEAR[k].p,()=>i[k]=1)};
    const P=this.pool,gun=(L,save=0)=>{const c=L.filter(k=>PRICE[k]+save<=b.cash);if(!c.length)return false;const k=pick(c);return buy(PRICE[k],()=>i.gun=k)};
    if(p==='pist'){if(Math.random()<.35)gun(P.S);Math.random()<.55?arm():nade(.4);return}if(p==='eco'){if(i.gun==='pistol'&&(b.cash>2600||Math.random()<.2))gun(P.S);return}
    // pełny zakup: najpierw broń z zapasem na kevlar, potem co się da; force: tanie karabiny, strzelby i pistolety maszynowe
    if(SIDE.has(i.gun)){const r=Math.random();if(p==='full')r<.15&&gun(P.X,650)||r>.88&&gun(P.L,650)||r>.74&&gun(P.D,650)||gun(P.R,650)||gun(P.R)||gun(P.M);else r<.30&&gun(P.R)||r<.55&&gun(P.G)||r>.90&&gun(P.D)||gun(P.M)||gun(P.S)}
    arm();if(!this.md.side(b.team)&&!i.kit&&Math.random()<.5)buy(400,()=>i.kit=1);nade(p==='full'?.6:.25)}
  // --- zakupy gracza ---
  can(){const md=this.md,pl=this.g.pl;return pl.alive&&!md.a.done&&(md.ph==='buy'||md.ph==='live'&&md.rt<15&&pl.p.distanceTo(md.base[md.side(0)?0:1])<13)}
  cost(k){return PRICE[k]??GEAR[k]?.p}
  has(k){const i=this.inv,wp=this.g.wp;return k in PRICE?i.pri===k||i.sec===k:k==='kev'?i.arm>=50&&!i.helm:k==='helm'?i.helm&&i.arm>=75:k==='kit'?i.kit:k==='chg'?wp.chg>=2:wp[k]>=1}
  // powód, dla którego nie da się kupić; pusty = można
  why(k){const w=this.g.wp;if(k in PRICE&&!open_(this.g,k))return'zablokowana';if(k==='kit'&&this.md.side(0))return'tylko obrona';if(k==='kev'&&this.inv.helm&&this.inv.arm>=50)return'masz lepszy';if(this.has(k))return'masz';const back=k in PRICE?this.back(k):0;return this.you.cash+back<this.cost(k)?'za drogo':''}
  back(k){const o=SIDE.has(k)?this.inv.sec:this.inv.pri;return this.got.get(o)||0}
  sync(){const wp=this.g.wp,i=this.inv;i.chg=wp.chg;i.frag=wp.frag;i.flash=wp.flash;i.smk=wp.smk;i.arm=this.g.pl.armor|0}
  buy(k,quiet){const g=this.g,wp=g.wp,i=this.inv;if(!this.can())return false;this.sync();
    if(this.has(k)&&this.got.has(k)){const c=this.got.get(k);this.got.delete(k);if(k in PRICE){if(SIDE.has(k))i.sec='pistol';else i.pri=null}else if(k==='kev'||k==='helm')i.arm=i.helm=0;else if(k==='chg')i.chg--;else i[k]=0;this.add(this.you,c);this.apply();if(!wp.belt.includes(wp.cur))wp.equip(wp.belt[0],true);g.audio.uiTick(420);return true}
    const y=this.why(k);if(y){if(!quiet){g.audio.uiTick(240);this.msg=y==='masz'?'Już to masz':y==='zablokowana'?'Ta broń czeka na sekrety z map':y==='tylko obrona'?'Zestaw saperski przydaje się tylko w obronie':y==='masz lepszy'?'Masz już lepszą ochronę':`Brakuje ${usd(this.cost(k)-this.you.cash)}`;this.draw()}return false}
    let c=this.cost(k);if(k in PRICE){const sl=SIDE.has(k)?'sec':'pri',o=i[sl];if(this.got.has(o)){this.add(this.you,this.got.get(o));this.got.delete(o)}i[sl]=k;const v=wp.inv[k];v.mag=wp.cfg[k].mag;v.res=wp.cfg[k].reserve}else if(k==='kev'){i.arm=50;i.helm=0}else if(k==='helm'){i.arm=75;i.helm=1;if(this.got.has('kev')){c-=this.got.get('kev');this.got.delete('kev')}}else if(k==='chg')i.chg++;else i[k]=1;
    this.got.set(k,(k==='chg'?this.got.get(k)||0:0)+c);this.add(this.you,-c);this.apply();if(k in PRICE)wp.equip(k,true);g.audio.mech(k in PRICE?'bolt':'mag');this.msg='';return true}
  auto(m){const c=this.g.wp.cls_,B=(...l)=>{for(const k of l)if(this.buy(k,1))return true;return false};if(m==='eco'){this.close();this.g.ui.toast('Eco: oszczędzasz na następną rundę');return}
    if(m==='full'){const w=PRICE[c.p]&&open_(this.g,c.p)?c.p:'rifle';if(!this.inv.pri&&this.you.cash<PRICE[w]+650){this.msg=`Na pełny zakup brakuje ${usd(PRICE[w]+650-this.you.cash)}`;this.g.audio.uiTick(240);this.draw();return}if(!this.inv.pri)B(w,'rifle')}else if(!this.inv.pri){for(const w of[c.p,'rifle','ks','kt','pm','smg','mk'])if(PRICE[w]&&this.you.cash>=PRICE[w]&&B(w))break}
    B('helm','kev');if(!this.md.side(0))B('kit');B('smk');B('flash');B('frag');B('chg');this.close()}
  act(k){this.la=this.g.w.time;this.g.audio.start();if(k[0]==='!'){k==='!x'?this.close():this.auto(k.slice(1))}else this.buy(k);if(this.on)this.draw()}
  // --- okno ---
  open(){if(this.on||!this.can())return;this.on=true;this.cat=-1;this.msg='';this.la=-9;this.cx=innerWidth/2;this.cy=innerHeight/2;$('shop').hidden=false;document.body.classList.add('shop');this.draw();this.cur()}
  close(){if(!this.on)return;this.on=false;$('shop').hidden=$('shcur').hidden=true;document.body.classList.remove('shop');this.g.in.fire=false}
  btn(v){if(this.bv!==v){this.bv=v;for(const b of document.querySelectorAll('#touch [data-a=shop]'))b.hidden=!v}}
  draw(){const c=this.you.cash,key=(i,j)=>this.cat<0?'':this.cat===i?`<kbd>${j+1}</kbd>`:'';
    $('shop').innerHTML=`<header><h2>Sklep</h2><b>${usd(c)}</b><p>Drużyna: ${PLAN[this.plan[0]]}</p><button class="x" data-b="!x" aria-label="Zamknij sklep"><kbd data-k="KeyB">B</kbd>Zamknij</button></header><div class="sc_">${COLS.map(q=>'<div>'+q.map(i=>[...CATS[i],i]).map(([t,l,i])=>`<section class="${this.cat===i?'on':''}"><h3>${this.g.in.touch?'':`<kbd>${i+1}</kbd>`}${t}</h3>${l.map((k,j)=>{const y=this.why(k),h=this.has(k),r=h&&this.got.has(k),G=GEAR[k];return`<button data-b="${k}" class="${h?'own':''}${y&&!h?' no':''}">${key(i,j)}<em>${G?ic(G.i):sil(k)}</em><strong>${G?G.t:WEAPONS[k].name}</strong><small>${r?'kliknij, żeby oddać':h?'masz':y&&y!=='za drogo'?y:G?G.d:WEAPONS[k].kind}</small><b>${usd(this.cost(k))}</b></button>`}).join('')}</section>`).join('')+'</div>').join('')}</div><footer><button data-b="!eco">${this.g.in.touch?'':'<kbd>7</kbd>'}Eco<small>nic nie kupuj</small></button><button data-b="!force">${this.g.in.touch?'':'<kbd>8</kbd>'}Force<small>wydaj wszystko</small></button><button data-b="!full" class="go">${this.g.in.touch?'':'<kbd>9</kbd>'}Pełny zakup<small>broń z klasy, kevlar, granaty</small></button><p>${this.msg||this.info||''}</p></footer>`}
  // liczby broni pod kursorem i zapas w pamięci, żeby zakup nie czekał na pobranie modelu
  peek(k){const c=this.g.wp.cfg[k],w=WEAPONS[k];if(!(k in PRICE)||!c)return'';A.fetchGun?.(k);const r=w.burst?60/((60/c.rpm*w.burst+w.bgap)/w.burst):c.rpm;return`${w.name}: ${w.kind.toLowerCase()}, obrażenia ${Math.round(c.dmg)}${c.pellets>1?` razy ${c.pellets}`:''}, ${Math.round(r)} strzałów na minutę, ${c.mag} w magazynku`}
  cur(){const e=$('shcur');if(!e)return;e.hidden=!this.g.in.locked;e.style.transform=`translate(${this.cx}px,${this.cy}px)`;const b=document.elementFromPoint(this.cx,this.cy)?.closest?.('#shop [data-b]');if(b!==this.hv){this.hv?.classList.remove('hov');this.hv=b;b?.classList.add('hov');this.info=b?this.peek(b.dataset.b):'';const q=$('shop').querySelector('footer p');if(q&&!this.msg)q.textContent=this.info}return b}
  // mysz steruje kursorem sklepu, cyfry wybierają dział i pozycję
  input(i){if(Math.abs(i.lx)+Math.abs(i.ly)>.004)this.la=this.g.w.time;if(i.locked){const k=.0021*(this.g.set.sens||1);this.cx=clamp(this.cx+i.lx/k,4,innerWidth-4);this.cy=clamp(this.cy+i.ly/k*(this.g.set.invert?-1:1),4,innerHeight-4);const b=this.cur();if(i.hit('fire')&&b)this.act(b.dataset.b)}
    for(let n=1;n<=9;n++)if(i.now.has('w'+n)){i.now.delete('w'+n);if(this.cat<0&&n>=7){this.act(['!eco','!force','!full'][n-7]);break}if(this.cat<0){if(n<=CATS.length){this.cat=n-1;for(const k of CATS[n-1][1])this.peek(k);this.draw()}}else{const k=CATS[this.cat][1][n-1];this.cat=-1;if(k)this.act(k);else this.draw()}break}
    i.lx=i.ly=0;i.fire=false;i.ads=false;i.wheel=0;for(const a of['fire','grenade','charge','reload','quick','next','bash'])i.now.delete(a)}
  update(dt){const c=this.can();this.btn(c&&!this.on);if(this.on&&!c)this.close();if(this.dt>0&&(this.dt-=dt)<=0)this.show()}
}
