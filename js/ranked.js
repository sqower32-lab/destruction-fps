// Rankedy: punkty rankingowe w trzech tabelach, rangi z dywizjami, mecze wstępne, sezony i drabina rywali. Do tego statystyki pojedynków z Areny.
// Nie ma tu serwera: wynik zapisuje się na urządzeniu gracza, a znajomi wymieniają się swoimi punktami, gdy grają razem.
import {DIFF,WEAPONS} from './config.js';
import {NAMES} from './arena.js';
import {MAPS} from './maps.js';
import {season} from './career.js';
import {BOON} from './boons.js';
import {ic,sil} from './icons.js';
import {clamp,lerp,rnd,rng,esc} from './util.js';
const $=i=>document.getElementById(i),N0=(v,a=0,b=1e9)=>Number.isFinite(v)?clamp(v,a,b):0,I=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' '),dec=(v,n=1)=>v.toFixed(n).replace('.',','),pct=(a,b)=>b?Math.round(a/b*100)+'%':'brak';
const pl=(n,a,b,c)=>`${n} ${n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c}`;
export const RQ={duel:{t:'Arena 1v1',m:['duel']},team:{t:'Drużynowe',m:['team','dom','bomb','tags']},br:{t:'Battle Royale',m:['br']}},KEYS=Object.keys(RQ);
export const qOf=m=>KEYS.find(k=>RQ[k].m.includes(m))||null;
// rangi: nazwa, od ilu punktów, barwa
const T=[['Rekrut',0,'#8fa3a8'],['Brąz',700,'#bf7a43'],['Srebro',900,'#c9d4d8'],['Złoto',1100,'#f2c13c'],['Platyna',1300,'#58cfbd'],['Diament',1500,'#6fb0ff'],['Mistrz',1750,'#b983ff'],['Legenda',2000,'#ff6a50']],DV=['III','II','I'],PLC=5,START=1000;
export function rank(r){let i=T.length-1;while(i&&r<T[i][1])i--;const a=T[i][1],b=T[i+1]?.[1],div=i>0&&i<6?Math.min(2,Math.floor((r-a)/(b-a)*3)):-1,step=div>=0?(b-a)/3:b?b-a:0,lo=div>=0?a+step*div:a,hi=step?lo+step:0;return{i,div,t:T[i][0]+(div>=0?' '+DV[div]:''),c:T[i][2],lo,hi,id:i*3+Math.max(0,div)}}
// znak rangi: tarcza, belki dywizji, a wyżej skrzydła, korona i gwiazda
export function emb(r,un){const R=un?{i:0,div:-1,c:'#6f8589'}:rank(r),c=R.c,W=R.i>=3?`<path d="M9 20 0 12l2 19 8 11zM55 20l9-8-2 19-8 11z" fill="${c}" opacity=".72"/>`+(R.i>=5?`<path d="M10 40 1 35l5 17 9 7zM54 40l9-5-5 17-9 7z" fill="${c}" opacity=".5"/>`:''):'',M=un?`<text x="32" y="47" text-anchor="middle" font-size="34" font-weight="800" font-family="Big Shoulders,sans-serif" fill="${c}">?</text>`:R.i===7?`<path d="M32 17l4.700 10.400 11.300 1.200-8.400 7.700 2.300 11.200L32 41.800l-9.900 5.700 2.300-11.200-8.400-7.700 11.300-1.200z" fill="${c}"/>`:R.i===6?`<path d="M17 25l8 7 7-13 7 13 8-7-3 19H20zM20 47h24v4H20z" fill="${c}"/>`:R.i===0?`<circle cx="32" cy="35" r="7" fill="${c}"/>`:Array.from({length:R.div+1},(_,k)=>`<path d="M18 ${44-k*9+(R.div-1)*4.500}l14-9 14 9v-6l-14-9-14 9z" fill="${c}"/>`).join('');
  return`<svg class="emb" viewBox="0 0 64 72" aria-hidden="true">${W}<path d="M32 3 56 12v24c0 16-12 26-24 32C20 62 8 52 8 36V12z" fill="${c}"/><path d="M32 8.500 51 15.500V36c0 13-9.500 21.500-19 26.500C22.500 57.500 13 49 13 36V15.500z" fill="#0c2632"/>${M}</svg>`}
// umiejętności bota wynikają z jego punktów
const skill=r=>{const t=clamp((r-650)/1650);return{label:'',hp:1,dmg:lerp(.40,1.10,t),react:lerp(1.55,.58,t),acc:lerp(1.75,.70,t),count:1}};
const E_=(a,b)=>1/(1+10**((b-a)/400)),day=()=>Math.floor(Date.now()/864e5),clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,14);
const blank=()=>({r:START,n:0,w:0,b:0,h:[],top:0});
export class Ranked{
  constructor(g){this.g=g;const o=g.set.rk||{},se=season(),v=this.v=g.set.rk={id:/^[a-z0-9]{10}$/.test(o.id)?o.id:Array.from({length:10},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),se:o.se||se.id,q:{},L:{},f:{},old:Array.isArray(o.old)?o.old.slice(0,8):[],dy:o.dy||day(),pr:Array.isArray(o.pr)?o.pr.slice(0,40):[],live:o.live||null,du:this.du0(o.du)};
    for(const k of KEYS){const q=o.q?.[k]||{};v.q[k]={r:Number.isFinite(q.r)?clamp(q.r,100,4000):START,n:N0(q.n),w:N0(q.w),b:N0(q.b,0,4000),top:N0(q.top),h:Array.isArray(q.h)?q.h.map(x=>N0(x,0,4000)).slice(-24):[]};const L=o.L?.[k];v.L[k]=Array.isArray(L)&&L.length===NAMES.length?L.map(x=>N0(x,100,3200)):this.lad(k,se.id)}
    for(const[id,f]of Object.entries(o.f||{}))this.know(id,f?.n,f?.r,f?.t);if(v.se!==se.id)this.newSeason(se);
    // rywale też grają: raz dziennie ich punkty lekko się zmieniają
    const d=day()-v.dy;if(d>0){for(const k of KEYS){const B=this.lad(k,v.se);v.L[k]=v.L[k].map((x,i)=>Math.round(clamp(x+(B[i]-x)*Math.min(.4,d*.05)+rnd(-14,14)*Math.min(3,Math.sqrt(d)),100,3200)))}v.dy=day()}
    this.on=null;this.note='';if(v.live){const l=v.live;v.live=null;if(RQ[l.q]&&!this.g.phone_&&Date.now()-l.t<72e5)this.fine(l.q)}
    const f=window.fail;window.fail=e=>{this.void_();f(e)}}
  du0(o={}){const D={h:[],g:{},o:{}};for(const k of['m','mw','t3','d','w','st','bs','t','ft','fl','hp','pt'])D[k]=N0(o[k]);if(Array.isArray(o.h))D.h=o.h.slice(-40).map(x=>x?1:0);for(const[k,x]of Object.entries(o.g||{}))if(WEAPONS[k]&&Array.isArray(x))D.g[k]=[N0(x[0]),N0(x[1])];for(const[k,x]of Object.entries(o.o||{}).slice(0,60))if(Array.isArray(x))D.o[clean(k)]=[N0(x[0]),N0(x[1]),x[2]?1:0];return D}
  // drabina sezonu: ci sami rywale u każdego, bo losuje ich numer sezonu
  lad(k,id){let s=7;for(const c of id+k)s=(s*31+c.charCodeAt(0))>>>0;const r=rng(s);for(let i=0;i<9;i++)r();return NAMES.map(()=>Math.round(clamp(1130+(r()+r()+r()+r()-2)*760,320,2380)))}
  newSeason(se){const v=this.v;if(KEYS.some(k=>v.q[k].n))v.old.unshift({s:v.se,r:KEYS.map(k=>v.q[k].n>=PLC?Math.round(v.q[k].r):0)});v.old.length=Math.min(8,v.old.length);for(const k of KEYS){const q=v.q[k];v.q[k]={...blank(),r:Math.round(START+(q.r-START)*.5)};v.L[k]=this.lad(k,se.id)}v.se=se.id;v.pr=[]}
  open_(q){return this.v.q[q].n<PLC}
  best(){return Math.max(0,...KEYS.map(k=>this.open_(k)?0:this.v.q[k].b))}
  name(q){return this.open_(q)?`mecz wstępny ${this.v.q[q].n+1} z ${PLC}`:rank(this.v.q[q].r).t}

  // ================= znajomi =================
  know(id,n,r,t){if(typeof id!=='string'||!/^[a-z0-9]{10}$/.test(id)||id===this.v.id||!Array.isArray(r)||r.length!==3)return false;n=clean(n);if(!n)return false;t=N0(t,0,day()+1);const f=this.v.f[id];if(f&&f.t>t)return false;const R=r.map(x=>N0(x,0,4000)|0);if(f&&f.t===t&&f.n===n&&f.r.join()===R.join())return false;this.v.f[id]={n,r:R,t};const L=Object.keys(this.v.f);if(L.length>60)delete this.v.f[L.sort((a,b)=>this.v.f[a].t-this.v.f[b].t)[0]];return true}
  mine(){return KEYS.map(k=>this.open_(k)?0:Math.round(this.v.q[k].r))}
  // to, co widzą inni: moje punkty i kilku znajomych, dzięki czemu tabela rozchodzi się po całej paczce
  card(){return{i:this.v.id,r:this.mine(),l:Object.entries(this.v.f).sort((a,b)=>b[1].t-a[1].t).slice(0,10).map(([i,f])=>[i,f.n,f.r,f.t])}}
  share(){const L=this.g.net?.L;if(L){const c=this.card(),s=JSON.stringify(c);if(s!==this.sent){this.sent=s;L.put({r:c})}}}
  meet(q){const c=q.d?.r;if(!c||q.mine||q.rk===c)return;q.rk=c;let ch=this.know(c.i,q.d.n,c.r,day());if(Array.isArray(c.l))for(const x of c.l.slice(0,12))if(Array.isArray(x)&&this.know(x[0],x[1],x[2],x[3]))ch=true;if(ch){this.g.save();this.share()}}
  rateOf(id,q){const c=this.g.net?.L.peers.get(id)?.d?.r,x=Array.isArray(c?.r)?N0(c.r[KEYS.indexOf(q)],0,4000):0;return x||START}

  // ================= mecz =================
  get can(){return qOf(this.g.set.mode)}
  get want(){return!!this.g.set.rkd&&!!this.can}
  // przed budową mapy: stałe zasady i losowa mapa
  begin(){const g=this.g,s=g.set,N=g.net;this.back();this.on=null;this.last=null;if(N?.on){this.on=N.cfg.rk?qOf(N.cfg.m):null}else if(this.want){this.on=qOf(s.mode);if(s.mode!=='br'){g.bak={map:s.map,size:s.size,goal:s.goal,bsize:s.bsize,novh:s.novh,noev:s.noev,nogr:s.nogr,noup:s.noup};this.bk=1;const P=Object.keys(MAPS).filter(k=>!MAPS[k].hid&&k!==this.pm);this.pm=s.map=P[Math.random()*P.length|0];Object.assign(s,{size:5,bsize:5,goal:{team:50,tags:50,dom:100,duel:30}[s.mode],novh:true,noev:true,nogr:false,noup:Object.keys(BOON)})}}
    if(this.on){this.v.live={q:this.on,t:Date.now()};g.save()}}
  back(){const g=this.g;if(this.bk){this.bk=0;const b=g.bak;g.bak=null;if(b)Object.assign(g.set,b)}}
  // poziom ogólny (pojazdy, daleka symulacja); każdy bot obok ma własny
  df(){return skill(this.v.q[this.on].r)}
  // miejsca w meczu obsadzają rywale z drabiny o podobnych punktach
  near(q,r,n,skip=[]){const L=this.v.L[q],a=NAMES.map((m,i)=>[Math.abs(L[i]-r)+rnd(140),i]).filter(x=>!skip.includes(NAMES[x[1]])).sort((x,y)=>x[0]-y[0]);return Array.from({length:n},(_,k)=>k<a.length?a[k][1]:-1)}
  seat(a){const g=this.g,q=this.on;if(!q)return;a.you.rt=Math.round(this.v.q[q].r);const NT=g.net?.on?g.net:null,B=a.bots;if(NT){for(const b of B){b.rt=b.hu?this.rateOf(b.w,q):N0(NT.cfg.P[b.pid]?.[4],100,4000)||START}}else{const L=this.near(q,this.v.q[q].r,B.length);B.forEach((b,k)=>{const i=L[k];if(i>=0){b.name=NAMES[i];b.rt=this.v.L[q][i];b.ri=i}else b.rt=START})}const b0=g.ai.diff,k=skill(this.v.q[q].r);for(const b of B)if(!b.hu){const s=skill(b.rt);b.df={...b0,hp:1,dmg:b0.dmg*s.dmg/k.dmg,acc:b0.acc*s.acc/k.acc,react:b0.react*s.react/k.react}}}
  // skład wspólnego meczu układa gospodarz
  fill(P,m){const q=qOf(m),H=P.filter(p=>p[3]).map(p=>p[3]===this.g.net.L.me?this.v.q[q].r:this.rateOf(p[3],q)),r=H.reduce((a,b)=>a+b,0)/Math.max(1,H.length),B=P.filter(p=>!p[3]),L=this.near(q,r,B.length,P.filter(p=>p[3]).map(p=>p[0]));B.forEach((p,k)=>{const i=L[k];if(i>=0){p[0]=NAMES[i];p[4]=this.v.L[q][i]}else p[4]=START})}
  void_(){this.on=null;if(this.v.live){this.v.live=null;try{this.g.save()}catch(e){}}}
  // zmiana punktów z porównania z każdym rywalem osobno
  calc(q,L,k=1){const me=this.v.q[q];let s=0,e=0;for(const[r,x]of L){s+=x;e+=E_(me.r,r)}const n=Math.max(1,L.length),K=(me.n<PLC?76:me.n<20?40:30)*k;return{d:K*(s-e)/n,s:s/n}}
  put(q,d,win){const me=this.v.q[q],r0=me.r,a=rank(r0),un=me.n<PLC;me.r=Math.round(clamp(r0+d,100,4000));me.n++;if(win)me.w++;me.h.push(me.r);if(me.h.length>24)me.h.shift();if(me.n>=PLC)me.b=Math.max(me.b,me.r);const b=rank(me.r),o={q,r0,r:me.r,d:me.r-r0,a,b,un,n:me.n,up:0,coin:0};if(!un||me.n===PLC){if(me.n===PLC||b.id>a.id)o.up=1;else if(b.id<a.id)o.up=-1;
      // pierwsze wejście na nową rangę w sezonie: monety
      for(let i=1;i<=b.i;i++){const t=q+i;if(!this.v.pr.includes(t)){this.v.pr.push(t);if(i>2)o.coin+=60*i}}if(o.coin)this.g.vault.v.coin+=o.coin}return o}
  fine(q){const o=this.put(q,-Math.max(12,Math.min(30,this.calc(q,[[this.v.q[q].r,0]]).d*-1)),false);this.note=`Przerwany mecz rankingowy (${RQ[q].t}): ${o.d} pkt`;this.g.save();this.share();return o}
  leave(){if(!this.on)return;const q=this.on;this.on=null;this.v.live=null;const o=this.fine(q);this.g.ui.toast(`Mecz przerwany: ${o.d} pkt rankingowych`)}
  // koniec meczu
  finish(a){const du=a.mode==='duel'&&!a.br?this.duelEnd(a):null,q=this.on;let o=null;if(q){this.on=null;this.v.live=null;const L=[];let win=a.result().win,k=1,adj=0;
      if(a.br){const Tm=a.tm.T,p=a.you.place||1;Tm.forEach((l,i)=>{if(!i)return;const alive=l.some(b=>b.alive),pp=l[0].place||1;L.push([l.reduce((s,b)=>s+(b.rt||START),0)/l.length,alive||pp<p?0:1])});k=1.25;adj=Math.min(8,a.you.kills*1.2)}
      else if(a.ffa){const me=a.you,R=a.rows(),v=x=>a.mode==='duel'?x.ob*1e3+x.kills:x.kills;for(const b of R)if(b!==me&&!b.out)L.push([b.rt||START,v(me)>v(b)?1:v(me)<v(b)?0:.5]);k=1.2}
      else{const[x,y]=a.team,s=x>y?1:x<y?0:.5;for(const b of a.bots)if(b.team===1&&!b.out)L.push([b.rt||START,s]);const R=a.rows().filter(b=>b.team===0).sort((m,n)=>n.pts-m.pts),i=R.indexOf(a.you);if(R.length>1)adj=5-9*i/(R.length-1)}
      const c=this.calc(q,L.length?L:[[START,.5]],k);let d=c.d+adj;if(win)d=Math.max(8,d);if(!a.br&&!a.ffa&&!win&&c.s===0)d=Math.min(-4,d);if(a.ffa&&c.s<.2||a.br&&c.s<.25)d=Math.min(-3,d);o=this.put(q,clamp(d,-60,70),win);
      // rywale z drabiny też dostają swoje
      for(const b of a.bots){const i=b.ri??(b.hu?-1:NAMES.indexOf(b.name));if(i<0||a.br&&a.tm.of?.(b)===0)continue;const s=a.br?(b.alive||(b.place||99)<(a.you.place||1)?1:0):a.ffa?(a.mode==='duel'?b.ob>a.you.ob:b.kills>a.you.kills)?1:0:b.team===1?(win?0:1):-1;if(s>=0)this.v.L[q][i]=Math.round(clamp(this.v.L[q][i]+14*(s-E_(this.v.L[q][i],o.r0)),100,3200))}}
    if(o||du){this.g.save();this.share()}this.last={o,du};return this.last}

  // ================= Arena 1v1 =================
  // każdy mój pojedynek: wygrany czy nie, broń, zdrowie wygranego, czas, przeciwnik
  duel(w,gun,hp,t,op){const D=this.v.du;D.d++;if(w){D.w++;D.st++;D.bs=Math.max(D.bs,D.st);D.hp+=hp;if(hp>=100)D.fl++;if(t>.5)D.ft=D.ft?Math.min(D.ft,t):t}else D.st=0;D.t+=t;D.h.push(w?1:0);if(D.h.length>40)D.h.shift();(D.g[gun]||=[0,0])[w?0:1]++;const k=clean(op.name),o=D.o[k]||=[0,0,op.hu?1:0];o[w?0:1]++;const L=Object.keys(D.o);if(L.length>60)delete D.o[L.filter(x=>x!==k&&!D.o[x][2]).sort((a,b)=>D.o[a][0]+D.o[a][1]-D.o[b][0]-D.o[b][1])[0]];(this.md=this.md||[]).push([w,t])}
  duelEnd(a){const D=this.v.du,L=this.md||[];this.md=[];if(!L.length)return null;const p=a.rows().indexOf(a.you)+1;D.m++;if(p===1)D.mw++;if(p<=3)D.t3++;D.pt=Math.max(D.pt,a.you.ob);let s=0,b=0;for(const[w]of L){s=w?s+1:0;b=Math.max(b,s)}const W=L.filter(x=>x[0]);return{n:L.length,w:W.length,b,f:W.length?Math.min(...W.map(x=>x[1])):0,t:L.reduce((x,y)=>x+y[1],0)/L.length}}

  // ================= wygląd =================
  bar(r,un,n){if(un)return`<div class="cxb"><i style="--v:${n/PLC*100}%"></i><span>Mecze wstępne: ${n} z ${PLC}</span></div>`;const R=rank(r),nx=R.hi?rank(R.hi+.5).t:'';return`<div class="cxb rk" style="--c:${R.c}"><i style="--v:${R.hi?clamp((r-R.lo)/(R.hi-R.lo))*100:100}%"></i><span>${R.hi?`${nx}: jeszcze ${Math.ceil(R.hi-r)} pkt`:'Najwyższa ranga'}</span></div>`}
  html(){const{o,du}=this.last||{};let h='';if(o){const un=o.n<PLC,R=o.b;h+=`<div class="rkc ${o.up>0?'up':o.up<0?'dn':''}">${emb(o.r,un)}<div><strong>${un?'Ranking: '+RQ[o.q].t:o.n===PLC?`Twoja ranga: ${R.t}`:o.up>0?`Awans: ${R.t}`:o.up<0?`Spadek: ${R.t}`:R.t}</strong><p>${un?`Rangę poznasz po ${PLC} meczach.`:`${I(o.r)} pkt`} <b class="${o.d<0?'mi':'pl'}">${o.d<0?'':'+'}${o.d}</b>${o.coin?` <span class="rkm">${ic('coin')} +${o.coin}</span>`:''}</p>${this.bar(o.r,un,o.n)}</div></div>`}
    if(du)h+=`<dl class="cst"><div><dt>Pojedynki wygrane</dt><dd>${du.w} z ${du.n}</dd></div><div><dt>Najdłuższa seria</dt><dd>${du.b}</dd></div><div><dt>Najszybszy</dt><dd>${du.f?dec(du.f)+' s':'brak'}</dd></div><div><dt>Średni czas</dt><dd>${dec(du.t)} s</dd></div></dl>`;return h}
  open(q){this.tab=q||this.tab||qOf(this.g.set.mode)||'duel';this.draw();this.g.ui.show('ranking')}
  line(h){if(h.length<2)return'';const a=Math.min(...h)-12,b=Math.max(...h)+12,X=i=>(i/(h.length-1)*296+2).toFixed(1),Y=v=>(58-(v-a)/(b-a)*54).toFixed(1),c=rank(h.at(-1)).c;return`<svg class="rkl" viewBox="0 0 300 62" role="img" aria-label="Punkty w ostatnich ${h.length} meczach"><polyline points="${h.map((v,i)=>X(i)+','+Y(v)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round"/><circle cx="${X(h.length-1)}" cy="${Y(h.at(-1))}" r="4" fill="${c}"/></svg>`}
  // cała drabina sezonu razem ze znajomymi
  table(q){const k=KEYS.indexOf(q),me=this.v.q[q],L=NAMES.map((n,i)=>({n,r:this.v.L[q][i],k:'bot'}));for(const f of Object.values(this.v.f))if(f.r[k])L.push({n:f.n,r:f.r[k],k:'gracz'});if(!this.open_(q))L.push({n:this.g.set.nick||'Ty',r:Math.round(me.r),me:1,k:'Ty'});L.sort((a,b)=>b.r-a.r);L.forEach((x,i)=>x.p=i+1);return L}
  draw(){const q=this.tab,v=this.v,me=v.q[q],un=this.open_(q),R=rank(me.r),se=season(),L=this.table(q),i=L.findIndex(x=>x.me),S=[...new Set([0,1,2,...(i<0?[3,4,5,6,7,8]:[i-3,i-2,i-1,i,i+1,i+2,i+3]),...L.map((x,j)=>x.k==='gracz'?j:-1)])].filter(j=>j>=0&&j<L.length).sort((a,b)=>a-b);
    let pv=-1;const row=j=>{const x=L[j],g=pv>=0&&j>pv+1?'<tr class="gap"><td colspan="4"></td></tr>':'';pv=j;return`${g}<tr class="${x.me?'me':x.k==='gracz'?'hu':''}"><td>${x.p}</td><td>${emb(x.r)}</td><td>${esc(x.n)}${x.me?'':x.k==='gracz'?' <small>znajomy</small>':''}</td><td>${I(x.r)}</td></tr>`};
    $('rkb').innerHTML=`<div class="seg" id="rkt" role="group" aria-label="Tabela">${KEYS.map(k=>`<button data-rq="${k}" aria-pressed="${k===q}">${RQ[k].t}</button>`).join('')}</div>
<div class="rkc big">${emb(me.r,un)}<div><strong>${un?'Bez rangi':R.t}</strong><p>${un?`Zagraj jeszcze ${pl(PLC-me.n,'mecz rankingowy','mecze rankingowe','meczów rankingowych')}, żeby dostać rangę.`:`${I(me.r)} pkt, ${i+1}. miejsce w tabeli. Najwięcej w sezonie: ${I(me.b)}.`}</p>${this.bar(me.r,un,me.n)}</div></div>
${me.n?`<dl class="cst"><div><dt>Mecze rankingowe</dt><dd>${me.n}</dd></div><div><dt>Wygrane</dt><dd>${me.w}</dd></div><div><dt>Procent wygranych</dt><dd>${pct(me.w,me.n)}</dd></div></dl>${this.line(me.h)}`:''}
${q==='duel'?this.arena():''}
<h3>Tabela<em>${se.t}, jeszcze ${pl(se.left,'dzień','dni','dni')}</em></h3><table class="rkw"><tbody>${S.map(row).join('')}</tbody></table>
<p class="rkn">Rywale z tabeli to boty i grają na poziomie swojej rangi. Znajomi dopisują się sami, gdy zagracie razem. Punkty są zapisane na tym urządzeniu.</p>
${v.old.length?`<h3>Poprzednie sezony</h3><table class="rkw"><tbody>${v.old.map(o=>`<tr><td></td><td>${o.r[KEYS.indexOf(q)]?emb(o.r[KEYS.indexOf(q)]):''}</td><td>${esc(String(o.s).replace(/^(\d+)-(\d)$/,(_,y,k)=>['Zima','Wiosna','Lato','Jesień'][k]+' '+y))}</td><td>${o.r[KEYS.indexOf(q)]?rank(o.r[KEYS.indexOf(q)]).t:'bez rangi'}</td></tr>`).join('')}</tbody></table>`:''}`}
  // statystyki pojedynków, ze zwykłych i rankingowych meczów razem
  arena(){const D=this.v.du;if(!D.d)return'<h3>Twoje pojedynki</h3><p>Zagraj w Arenę 1v1, a pojawią się tu wygrane, serie i wyniki z każdą bronią.</p>';const G=Object.entries(D.g).map(([k,[w,l]])=>({k,w,l,n:w+l})).sort((a,b)=>b.n-a.n),mx=G[0].n,O=Object.entries(D.o).map(([n,[w,l,h]])=>({n,w,l,h})),bt=O.slice().sort((a,b)=>b.w-b.l-a.w+a.l||b.w-a.w)[0],wr=O.slice().sort((a,b)=>b.l-b.w-a.l+a.w||b.l-a.l)[0],hu=O.filter(o=>o.h).sort((a,b)=>b.w+b.l-a.w-a.l).slice(0,6);
    return`<h3>Twoje pojedynki<em>${D.w} wygranych, ${D.d-D.w} przegranych</em></h3><div class="rkh" role="img" aria-label="Ostatnie ${D.h.length} pojedynków, wygrane ${D.h.filter(Boolean).length}">${D.h.map(x=>`<i class="${x?'w':''}"></i>`).join('')}</div>
<dl class="cst">${[['Procent wygranych',pct(D.w,D.d)],['Obecna seria',D.st],['Najdłuższa seria',D.bs],['Bez draśnięcia',D.fl],['Najszybszy pojedynek',D.ft?dec(D.ft)+' s':'brak'],['Średni czas',dec(D.t/D.d)+' s'],['Średnie HP po wygranej',D.w?Math.round(D.hp/D.w):'brak'],['Mecze',D.m],['Pierwsze miejsca',D.mw],['Podium',D.t3],['Najwięcej punktów',D.pt]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
<h3>Broń w pojedynkach</h3><ul class="rkg">${G.slice(0,9).map(x=>`<li>${sil(x.k)}<span>${esc(WEAPONS[x.k].name)}</span><i style="--w:${x.w/mx*100}%;--l:${x.l/mx*100}%"></i><b>${pct(x.w,x.n)}</b><small>${x.w} : ${x.l}</small></li>`).join('')}</ul>
${bt&&bt.w>bt.l||wr&&wr.l>wr.w?`<p>${bt&&bt.w>bt.l?`Najczęściej wygrywasz z: <b>${esc(bt.n)}</b> (${bt.w}\u00a0:\u00a0${bt.l}). `:''}${wr&&wr.l>wr.w?`Najtrudniejszy rywal: <b>${esc(wr.n)}</b> (${wr.w}\u00a0:\u00a0${wr.l}).`:''}</p>`:''}${hu.length?`<h3>Ze znajomymi</h3><table class="rkw"><tbody>${hu.map(o=>`<tr class="hu"><td colspan="3">${esc(o.n)}</td><td>${o.w} : ${o.l}</td></tr>`).join('')}</tbody></table>`:''}`}
  // przełącznik i znak rangi w menu głównym
  menu(){const q=this.can,s=this.g.set;$('rks').hidden=!q;if(q){$('rks').innerHTML=`<button data-rk="0" aria-pressed="${!s.rkd}">Zwykły mecz</button><button data-rk="1" aria-pressed="${!!s.rkd}">Rankingowy, ${esc(this.name(q))}</button>`}const b=KEYS.filter(k=>!this.open_(k)).sort((a,c)=>this.v.q[c].r-this.v.q[a].r)[0];$('brkl').innerHTML=emb(b?this.v.q[b].r:0,!b);if(this.note){const t=this.note;this.note='';setTimeout(()=>this.g.ui.toast(t),600)}}
}
