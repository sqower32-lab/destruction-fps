// Arenki 1 na 1: dziesięciu graczy na pięciu placach. Co rundę losowa broń i granaty, takie same dla obu. Wygrany idzie arenkę wyżej, przegrany niżej.
import {SIDE} from './arms.js';
import * as THREE from 'three';
import {A} from './assets.js';
import {WEAPONS} from './config.js';
import {NNAME} from './gren.js';
import {clamp,rnd,pick,esc} from './util.js';
import {PAY} from './vault.js';
import {modLoad} from './assets.js';
import {sil} from './icons.js';
import {emb} from './ranked.js';
import {Boons,BOON,rollBoons,rollMods,modText} from './boons.js';
import {SLOT,allow} from './loadout.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i);
const T_GET=3.2,T_FIGHT=40,T_REST=6;   // przygotowanie, pojedynek, ile najdłużej czeka się na resztę arenek
export const WORTH=[3,2,1,1,1];
const GUNS=['rifle','ks','bp','kt','zb','rifle','ks','smg','pm','mk','pp','shotgun','db','sd','dmr','dmr','sniper','sl','sniper','sw','lmg','km','pistol','sc','revolver','de','mp','de'],pts=n=>n===1?'punkt':n%10>1&&n%10<5&&(n<12||n>14)?'punkty':'punktów';
export const duelClass=Mode=>class Duel extends Mode{
  constructor(a){super(a);this.rounds=1;this.duel=1;this.n=0;this.ph='buy';this.t=0;this.log=[];this.sum=0;this.nt=a.nt;const P=a.bots.filter(b=>!b.hu).sort(()=>Math.random()-.5);for(const x of[a.you,...a.bots])x.ob=0;
    // znajomi zaczynają na tej samej arenie, w środku drabinki
    P.splice(P.length>5?4+(a.bots.some(b=>b.hu)?0:1):0,0,a.you,...a.bots.filter(b=>b.hu));this.seat=P;this.D=[];modLoad();this.bo=new Boons(this);this.last=[];a.g.pl.noreg=a.g.pl.nopk=1;const e=$('pts');e.hidden=false;e.className='rd dl'}
  end(){this.unspec();this.bo.end();this.g.pl.noreg=this.g.pl.nopk=0;$('dcard').hidden=true;super.end();this.g.gr?.clear();$('match').classList.remove('hot')}
  get frozen(){return this.ph==='buy'}
  get left(){return this.ph==='post'?0:this.t}
  of(x){return this.D.find(d=>d.p.includes(x))}
  worth(i){const n=this.D.length;return n>2?WORTH[i]:n===2?2-i:1}
  // we wspólnej grze ktoś mógł dojść albo wyjść: skład zawsze parzysty, a brakujące miejsce zajmuje bot
  fit(){const a=this.a,all=[a.you,...a.bots].filter(x=>!x.out);let s=this.seat.filter(x=>all.includes(x));for(const x of all)if(!s.includes(x))s.push(x);if(s.length%2){const f=!this.nt?.cfg.b&&s.find(x=>!x.me&&!x.hu);if(f){f.out=1;s=s.filter(x=>x!==f)}else{const b=a.bots.find(x=>x.out)||this.nt?.extra();if(b){b.out=0;s.push(b)}}}this.seat=s.slice(0,10)}
  // wyszedł w trakcie pojedynku: punkt dla przeciwnika
  quit(x){const d=this.of(x);if(d&&!d.w&&this.ph!=='post'&&this.D.length)this.settle(d,d.p.find(q=>q!==x))}
  // losowy zestaw na pojedynek
  roll(last){let gun;do gun=pick(GUNS);while(gun===last);const side=SIDE.has(gun),k={gun,arm:Math.random()<.45?50:0,frag:0,flash:0,smk:0};if(!side||Math.random()<.6){const G=['frag','flash','smk'].sort(()=>Math.random()-.5),n=Math.random()<.2?0:Math.random()<.6?1:2;for(let i=0;i<n;i++)k[G[i]]=1}k.att=this.g.set.noatt?{}:rollMods(gun);return k}
  dealt(by,v,d,dot){this.bo.dealt(by,v,d,dot)}
  impact(p,by,dir){this.bo.impact(p,by,dir)}
  // dat = runda rozpisana przez gospodarza
  next(dat){const g=this.g,a=this.a,w=this.w,nt=this.nt;this.unspec();if(!dat&&nt)this.fit();this.n=dat?dat.n:this.n+1;this.ph='buy';this.t=T_GET;this.rt=0;this.bo.start(this.last=dat?dat.bo:rollBoons(this.last,g.set.noup||[]));g.ai.clear();g.gr.clear();for(const m of g.wp.nades.splice(0)){w.scene.remove(m.m);if(m.body)w.rw.removeRigidBody(m.body)}for(const b of a.bots)b.e=null;
    const old=this.D,Q=w.map.duels,K_=this.seat.length>>1,of_=K_<3?Math.random()*5|0:0;this.D=dat?dat.D.map((d,i)=>({q:Q[d.q],i,p:d.p,kit:d.kit,w:null})):Array.from({length:K_},(_,i)=>({q:Q[(i+of_)%5],i,p:[this.seat[i*2],this.seat[i*2+1]].sort(()=>Math.random()-.5),kit:this.roll(old[i]?.kit.gun),w:null}));if(nt?.host)nt.L.send(this.pack());const n=w.nav,at=c=>n.pos(n.near(n.cell(V(c[0],0,c[1])),2,20)[0]??n.cell(V(c[0],0,c[1]))).clone();
    for(const d of this.D)d.p.forEach((x,k)=>{const c=k?d.q.b:d.q.a,p=at(c),yaw=k?0:Math.PI,K=d.kit;x.duel=d;
      if(x.me&&dat?.late){g.pl.alive=false;g.pl.deadT=3;g.wp.root.visible=false}else if(x.me){a.spawnMe(p,yaw);const s=g.wp;s.belt=SIDE.has(K.gun)?[K.gun]:[K.gun,'pistol'];for(const z of s.belt)A.gun(z);s.frag=K.frag;s.flash=K.flash;s.smk=K.smk;s.chg=0;s.nk=K.frag?'frag':K.flash?'flash':'smk';g.pl.armor=K.arm;this.bo.arm(K.gun,K.att);this.bo.me();g.ui.slots(s.belt,s.cfg);s.equip(s.belt[0],true);g.pl.safe=w.time+this.t}
      else if(x.hu||nt?.guest)x.kind=K.gun;else{x.kind=K.gun;const e=g.ai.spawn(K.gun,[p.x,p.y,p.z],{team:x.team,name:x.name,prof:x});e.aw=1.2;e.lost=20;e.yaw=yaw+Math.PI/2;e.set('engage');e.safe=w.time+this.t;e.hp=105;e.base=e.hp;e.hp+=K.arm;e.max=e.hp;e.gren=K.frag;e.flash=K.flash;e.smk=K.smk;e.pace=1.12;this.bo.armBot(e,K.gun,K.att);x.e=e;x.t=0}});
    for(const e of g.ai.list)e.tg=this.foesOf(e)[0]||g.pl;const d=this.of(a.you),o=d.p.find(x=>!x.me),K=d.kit,G=['frag','flash','smk'].filter(k=>K[k]).map(k=>NNAME[k].toLowerCase());this.mine=0;
    const X=[...modText(K.gun,K.att),...G,...(K.arm&&!this.bo.has('krucho')?['kevlar']:[])];$('dcard').innerHTML=`<h4>Arena ${d.i+1}</h4><p>${o.rt?emb(o.rt):''}Przeciwnik: <b>${esc(o.name)}</b>, ${o.ob} pkt</p>${sil(K.gun)}<strong>${esc(WEAPONS[K.gun].name)}</strong><ul>${X.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${[...this.bo.on].map(k=>`<div class="bn"><b>${BOON[k][0]}</b>${BOON[k][1]}</div>`).join('')}`;$('dcard').hidden=!!dat?.late;g.audio.uiTick(520);this.pips()}
  // runda w skrócie dla gości: areny, pary, broń z dodatkami i zasady
  pack(late){return['D',this.n,this.D.map(d=>[this.w.map.duels.indexOf(d.q),d.p[0].pid,d.p[1].pid,d.kit.gun,d.kit.arm,d.kit.frag,d.kit.flash,d.kit.smk,Object.entries(d.kit.att),d.w?d.w.pid:-1]),[...this.bo.on],late?1:0]}
  round(e,prof){if(!Array.isArray(e[2])||!e[2].length||e[2].length>5)return;const n=v=>v?1:0,D=e[2].map(r=>{const gun=WEAPONS[r[3]]?r[3]:'rifle',att={};for(const[s,o]of r[8]||[])if(SLOT[s]&&allow(gun,s).includes(o))att[s]=o;return{q:clamp(r[0]|0,0,4),p:[prof(r[1]),prof(r[2])],kit:{gun,arm:r[4]?50:0,frag:n(r[5]),flash:n(r[6]),smk:n(r[7]),att}}});if(D.some(d=>!d.p[0]||!d.p[1])||!D.some(d=>d.p.includes(this.a.you)))return;this.next({n:e[1]|0,D,bo:(e[3]||[]).filter(k=>BOON[k]),late:e[4]});e[2].forEach((r,i)=>{if(r[9]>=0)this.D[i].w=prof(r[9])})}
  // wynik pojedynku od gospodarza
  won(e,prof){const d=this.D[e[1]|0],x=prof(e[2]);if(d&&!d.w&&d.p.includes(x))this.settle(d,x,e[4]?'Czas minął, wygrywa zdrowszy':'',clamp(e[3]|0,1,100))}
  // każdy widzi tylko swojego przeciwnika
  foesOf(e){const d=this.of(e.prof);if(!d||d.w)return[];const o=d.p.find(x=>x!==e.prof);return o.me?this.g.pl.alive?[this.g.pl]:[]:o.e?.alive?[o.e.T]:[]}
  pips(){const d=this.of(this.a.you);if(!d)return;const o=d.p.find(x=>!x.me),h=this.D.map((_,i)=>i+1).map(i=>`<b class="${i===d.i+1?'on':''}">${i}</b>`).join('')+`<span>Ty ${this.a.you.ob}, ${esc(o.name)} ${o.ob}</span>`+[...this.bo.on].map(k=>`<em>${BOON[k][0]}</em>`).join('');if(this.ph_!==h){this.ph_=h;$('pts').innerHTML=h}}
  hp(x){const m=this.bo.has('krucho')?30:100;return x.me?this.g.pl.alive?this.g.pl.hp/m:0:x.e?.alive?x.e.hp/(x.hu?m:x.e.max):0}
  killed(v){if(this.nt?.guest)return;const d=this.of(v);if(!d||d.w||this.ph==='post')return;this.settle(d,d.p.find(x=>x!==v))}
  settle(d,x,why='',hp){const g=this.g,l=d.p.find(q=>q!==x),n=this.worth(d.i),Z=this.D.length;d.w=x;d.l=l;const hx=hp??Math.max(1,Math.round(this.hp(x)*100));if(this.nt?.host)this.nt.L.send(['DS',d.i,x.pid,hx,why?1:0]);x.ob+=n;x.pts+=60+n*20;if(x.me||l.me){this.mine=1;$('dcard').hidden=true;const up=x.me,to=clamp(d.i+(up?-1:1),0,Z-1);if(up){g.earn(PAY.round,'obj');g.lev?.add(g.wp.cur,80)}g.ui.banner(up?'Pojedynek wygrany':'Pojedynek przegrany',`${why?why+'. ':''}${up?`+${n} ${pts(n)}. Zostało Ci ${hx} HP. `:`${l.me?x.name:''} miał jeszcze ${hx} HP. `}${Z<2?'':to===d.i?up?'Zostajesz na arenie 1':'Zostajesz na arenie '+Z:`${up?'Awansujesz':'Spadasz'} na arenę ${to+1}`}`);g.audio.chime(up?1:0);this.log.push([up?0:1,this.rt]);this.sum+=this.rt;g.rk?.duel(up,d.kit.gun,hx,this.rt,up?l:x)}this.pips()}
  // zwycięzca idzie wyżej, przegrany niżej
  ladder(){const D=this.D,s=[],n=D.length;for(let i=0;i<n;i++)s.push(i?D[i-1].l:D[0].w,i<n-1?D[i+1].w:D[n-1].l);this.seat=s}
  update(dt){const g=this.g,a=this.a,G=this.nt?.guest,Z=G&&this.nt.zs?.[0]==='d'?this.nt.zs:null;if(!this.n){if(!G)this.next();return}this.t-=dt;if(Z&&Z[1]===this.n){if(this.nt.zt!==Z){this.nt.zt=Z;this.t=Z[3]/10}}if(G)this.t=Math.max(.01,this.t);if(this.ph==='live')this.rt+=dt;if(this.ph!=='buy'&&!$('dcard').hidden&&(this.ph==='post'||this.rt>.4))$('dcard').hidden=true;this.bo.update(dt);this.keepIn();
    if(this.ph==='buy'){if(G?Z&&Z[1]===this.n&&Z[2]>0:this.t<=0){this.ph='live';if(!G)this.t=T_FIGHT;for(const e of g.ai.list)e.think=rnd(.35);this.bo.live();g.audio.uiTick(980)}}
    else if(G){if(this.ph==='live'&&Z&&Z[1]===this.n&&Z[2]>1)this.ph='post'}
    else if(this.ph==='live'){const L=this.D.filter(d=>!d.w);if(this.D.every(d=>d.w||!d.p.some(x=>x.me||x.hu))&&L.length&&this.t>T_REST)this.t=T_REST;if(this.t<=0)for(const d of L){const[x,y]=d.p,h=this.hp(x)-this.hp(y);this.settle(d,h>.001?x:h<-.001?y:pick(d.p),'Czas minął, wygrywa zdrowszy')}if(this.D.every(d=>d.w)){this.ph='post';this.t=3.8;this.top=[a.you,...a.bots].sort((x,y)=>y.ob-x.ob)[0]}}
    else if(this.t<=0){if(this.top.ob>=a.goal)this.over=1;else{this.ladder();this.next()}return}
    if((this.pt=(this.pt||0)-dt)<=0){this.pt=.3;this.pips()}this.spec(dt)}
  // nikt nie wyskoczy ze swojej areny
  keepIn(){const p=this.g.pl,q=this.of(this.a.you)?.q;if(!p.alive||!q)return;if(Math.abs(p.p.x-q.cx)>q.hw+.3||Math.abs(p.p.z-q.cz)>q.hd+.3||p.p.y>14||p.p.y<-1.5){p.p.set(clamp(p.p.x,q.cx-q.hw+.8,q.cx+q.hw-.8),.1,p.p.z<q.cz?q.a[1]:q.b[1]);p.v.set(0,0,0);p.sync()}}
  // podgląd: najpierw trwające pojedynki
  watch(){const L=this.g.ai.list.filter(e=>e.alive),q=L.filter(e=>!this.of(e.prof)?.w);return q.length?q:L}
  focus(){const d=this.of(this.a.you).q;return V(d.cx,0,d.cz)}
  pre(){const g=this.g,i=g.in;if(!g.pl.alive||!this.frozen)return;i.mx=i.mz=0;i.now.delete('jump');i.jumpHeld=false;i.fire=false;for(const k of['fire','grenade','charge'])i.now.delete(k)}
  // boty: szukają przeciwnika na swoim placu, zaglądając za kolejne osłony
  want(e){const d=this.of(e.prof);if(!d)return null;const q=d.q,o=this.foesOf(e)[0],n=this.w.nav,k=o?rnd(.35,1.05):rnd(1),tx=o?q.cx+(o.p.x-q.cx)*k+rnd(-3.5,3.5):q.cx+rnd(-5,5),tz=o?q.cz+(o.p.z-q.cz)*k+rnd(-3,3):e.p.z+rnd(-4,4);for(let i=0;i<14;i++){const x=clamp(tx+rnd(-2,2),q.cx-q.hw+.7,q.cx+q.hw-.7),z=clamp(tz+rnd(-2,2),q.cz-q.hd+.8,q.cz+q.hd-.8),c=n.id(x,z,0);if(c>=0&&n.ok(c)){if(e.smk&&o&&Math.random()<.35&&!e.s.act&&this.ph==='live'){e.smk=0;e.toss('smk',V(q.cx+rnd(-2,2),0,q.cz+rnd(-1.5,1.5)));return null}return{p:n.pos(c).clone(),t:o?rnd(.8,1.9):rnd(1.5,3),look:o?V(q.cx+(o.p.x-q.cx)*.8,0,o.p.z):null}}}return null}
  hold(e){const q=this.of(e.prof)?.q;return q?{p:V(q.cx,0,q.cz),r:12}:null}
  stand(e){return e.see&&Math.random()<.38}
};
