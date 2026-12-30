// Licznik w menu: ile osób ma teraz otwartą grę, ile było wejść i ile razem trwały rozgrywki.
// Na własnej stronie wejścia i minuty zbiera darmowa usługa Abacus, a obecność idzie bezpośrednim połączeniem do karty, która prowadzi listę.
// Razem z obecnością idzie nick, kod i to, co ktoś robi (menu, mecz), o ile gracz nie ukrył się na liście. Tą samą drogą chodzą zaszyfrowane wiadomości (social.js).
// Na claude.ai strona nie może łączyć się na zewnątrz, więc widać tylko osoby online z kanału `room`.
import {canRtc,lib} from './rtc.js';
const NS='destruction-fps',API='https://abacus.jasoncameron.dev/',BOSS=NS+'-online3',$=i=>document.getElementById(i),rid=()=>Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('');
const ile=n=>n===1?'wejście':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'wejścia':'wejść';
const nr=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
// wpis na liście przychodzi od kogoś innego, więc wszystko ma sztywną długość
const cut=(v,n)=>[...String(v??'').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()].slice(0,n).join(''),row=p=>typeof p.c==='string'&&/^[A-Z2-9]{10}$/.test(p.c)?{n:cut(p.n,14)||'Gracz',c:p.c,s:cut(p.s,8),h:p.h?1:0}:null;
// Pierwsza otwarta karta liczy pozostałe. Każda zgłasza się co 20 s, a gdy licząca zniknie, jej miejsce zajmuje inna.
export class Hub{
  constructor(on,view,me){this.on=on;this.me=me||(()=>null);this.wait=new Map();this.rq=new Map();this.view=view;this.id='dfps'+rid();this.L=new Map();this.C=new Map();this.c=0;this.fail=0;this.gen=0;this.open(1);addEventListener('pagehide',()=>{this.bye();this.dead=1;this.drop()});addEventListener('pageshow',e=>{if(e.persisted){this.dead=0;this.open(1)}});
    // telefon usypia kartę w tle, więc prowadzący oddaje listę komuś innemu, zanim zamilknie
    if(globalThis.matchMedia?.('(pointer:coarse)').matches)document.addEventListener('visibilitychange',()=>{clearTimeout(this.hq);if(document.hidden)this.hq=setTimeout(()=>{if(document.hidden&&this.boss&&this.C.size){this.bye();this.open(0)}},2500)})}
  bye(){if(this.boss)for(const c of this.C.values())this.put(c,{bye:1});else this.to(BOSS,{on:-1})}
  drop(){this.up=0;this.cn=null;this.C.clear();clearInterval(this.ti);clearTimeout(this.dt);const p=this.p;this.p=null;try{p?.destroy()}catch(e){}}
  bad(){this.drop();this.gen++;this.later(Math.min(60000,3000*++this.fail),1)}
  // Lista idzie prawdziwymi połączeniami między przeglądarkami. Serwer PeerJS tylko je sobie przedstawia: zwykłych wiadomości przez siebie nie przepuszcza i rozłącza za nie.
  async open(boss){if(this.dead)return;clearTimeout(this.q);this.drop();const g=++this.gen,ok=f=>(...a)=>{if(g===this.gen&&!this.dead)f(...a)};this.boss=boss;this.mis=0;try{await lib()}catch(e){ok(()=>this.bad())();return}if(g!==this.gen||this.dead)return;
    const p=this.p=new window.Peer(boss?BOSS:this.id,window.__PEER||undefined);p.on('open',ok(()=>{if(this.up)return;if(boss)this.ready();else this.dial(p,ok)}));p.on('connection',ok(c=>{if(!boss||this.C.size>=150){c.close();return}this.wire(c)}));p.on('disconnected',ok(()=>setTimeout(ok(()=>{try{if(!p.destroyed)p.reconnect()}catch(e){}}),2000+Math.random()*2000)));
    p.on('error',ok(e=>{const t=e?.type;if(t==='unavailable-id'){if(boss)this.open(0);else{this.id='dfps'+rid();this.later(1500,0)}}else if(t==='peer-unavailable'&&!boss)this.later(700,1);else if(!this.up)this.bad()}))}
  // zwykła karta łączy się z tą, która prowadzi listę
  dial(p,ok){const c=p.connect(BOSS,{reliable:true,serialization:'json'}),end=ok(()=>{if(c.end)return;c.end=1;this.up=0;this.later(600,1)});this.dt=setTimeout(end,15000);c.on('open',ok(()=>{clearTimeout(this.dt);this.cn=c;this.ready()}));c.on('data',ok(m=>{if(m&&typeof m==='object')this.got(m.fr?String(m.fr):BOSS,m)}));c.on('close',end);c.on('error',end)}
  // prowadząca karta przyjmuje połączenie i podaje dalej prywatne wiadomości
  wire(c){const k=c.peer;c.on('open',()=>this.C.set(k,c));c.on('data',m=>{if(!m||typeof m!=='object'||!this.boss)return;const d=m.to;if(d&&d!==BOSS){const q=this.C.get(String(d));if(q&&m.dm)this.put(q,{fr:k,dm:m.dm});else this.put(c,{lost:d});return}this.got(k,m)});const off=()=>{if(this.C.get(k)!==c)return;this.C.delete(k);this.L.delete(k);this.onLost?.(k);if(this.up)this.sum()};c.on('close',off);c.on('error',off)}
  ready(){this.up=1;this.fail=0;this.L.clear();if(this.boss)this.sum();else this.say();clearInterval(this.ti);this.ti=setInterval(()=>{if(this.boss)this.sum();else if(++this.mis>3)this.later(500,1);else this.say()},20000)}
  later(ms,boss){clearTimeout(this.q);this.q=setTimeout(()=>this.open(boss),ms*(.6+Math.random()*.8))}
  put(c,m){try{if(c?.open)c.send(m)}catch(e){}}
  to(dst,m){if(this.boss)this.put(this.C.get(dst),m);else this.put(this.cn,dst===BOSS?m:{...m,to:dst})}
  got(F,p){const T=Date.now();if(p.dm){this.onDm?.(F,p.dm);return}if(p.lost){this.onLost?.(String(p.lost));return}if(p.q!==undefined||p.f){if(this.boss)this.answer(F,p);return}if(p.l||p.r){if(F===BOSS)this.done(p);return}
    if(this.boss){const n=this.n;if(p.on<0)this.L.delete(F);else if(this.L.size<5000)this.L.set(F,[T,p.on?1:0,row(p)]);this.sum(n===this.n?F:0)}else if(F===BOSS){if(p.bye){this.later(1200,1);return}this.mis=0;this.c=Math.min(99999,Math.max(0,p.n|0));this.on()}}
  say(){this.sayT=Date.now();if(!this.boss)this.to(BOSS,{on:this.view?0:1,...this.me()})}
  // zmiana nicku, widoczności albo tego, co robię: od razu, ale nie częściej niż co pięć sekund
  tell(){if(!this.up||this.tellT)return;this.tellT=setTimeout(()=>{this.tellT=0;if(this.up)this.say()},Math.max(300,5000-(Date.now()-(this.sayT||0))))}
  // ---- lista osób: prowadzi ją karta, która liczy; h = widoczny tylko dla znajomych
  *rows(){const o=this.view?null:row(this.me()||{});if(o?.c)yield[BOSS,o];for(const[k,[,,q]]of this.L)if(q?.c)yield[k,q]}
  page(o=0){const A=[];for(const[k,q]of this.rows())if(!q.h)A.push([k,q.n,q.s,q.c]);o=Math.max(0,o|0);return{l:A.slice(o,o+60),t:A.length,o}}
  find(f){const S=new Set(f.slice(0,120).map(String)),r=[];for(const[k,q]of this.rows())if(S.has(q.c))r.push([k,q.n,q.s,q.c]);return{r}}
  answer(k,p){const T=Date.now(),l=(this.rq.get(k)||[]).filter(t=>T-t<10000);if(l.length>=12)return;l.push(T);this.rq.set(k,l);if(this.rq.size>3000)this.rq.clear();this.to(k,{...(p.f?Array.isArray(p.f)?this.find(p.f):{r:[]}:this.page(p.q)),i:p.i})}
  // pytanie do liczącej karty; brak odpowiedzi po czterech sekundach daje null
  ask(p){if(!this.up)return Promise.resolve(null);if(this.boss)return Promise.resolve(p.f?this.find(p.f):this.page(p.q));const i=this.qi=(this.qi||0)+1;return new Promise(ok=>{this.wait.set(i,ok);setTimeout(()=>{if(this.wait.delete(i))ok(null)},4000);this.to(BOSS,{...p,i})})}
  done(p){const f=this.wait.get(p.i);if(!f)return;this.wait.delete(p.i);f(p)}
  get id_(){return this.boss?BOSS:this.id}
  // liczba osób: do jednej karty, gdy tylko się zgłosiła, albo do wszystkich, gdy coś się zmieniło
  sum(k){const T=Date.now();for(const[i,[t]]of this.L)if(T-t>100000)this.L.delete(i);const n=this.n;for(const i of k?[k]:n===this.ln?[]:this.L.keys())this.to(i,{n});this.ln=n;this.on()}
  // przy zmianie liczącej karty przez chwilę zostaje ostatnia liczba
  get now(){const T=Date.now();if(this.up&&(this.boss||!this.mis)){this.kt=T;return this.kn=this.n}return T-(this.kt||0)<20000?this.kn:0}
  get n(){if(!this.boss)return this.c;let n=this.view?0:1;for(const[,o]of this.L.values())n+=o;return n}
}
export class Licznik{
  constructor(g,view){this.g=g;this.view=view;this.v=this.m=0;this.t=0;this.web=canRtc()&&(!globalThis.__TEST||!!globalThis.__HUB);if(this.web){this.hub=new Hub(()=>this.draw(),view,()=>g.soc?.pub());if(!globalThis.__TEST)this.enter()}setInterval(()=>this.tick(),1000);this.draw()}
  call(k,hit){return fetch(API+(hit?'hit/':'get/')+NS+'/'+k,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>Number.isFinite(j?.value)?j.value:0).catch(()=>0)}
  // odświeżenie strony w ciągu dziesięciu minut to nadal to samo wejście
  async enter(){let o=0;try{o=+localStorage.getItem('dfps-wej')||0}catch(e){}const nw=!this.view&&Date.now()-o>6e5;if(!this.view)try{localStorage.setItem('dfps-wej',Date.now())}catch(e){}this.v=await this.call('wejscia',nw);this.m=await this.call('minuty',0);this.draw()}
  tick(){const g=this.g;if(this.web&&!globalThis.__TEST&&g.state==='play'&&!document.hidden&&++this.t>=60){this.t=0;this.call('minuty',1).then(v=>{if(v)this.m=v;this.draw()})}if(!this.web&&g.state==='menu')this.draw()}
  get online(){if(this.web)return this.hub.now;const L=this.g.net?.L;return L?.st==='on'?L.peers.size+1:0}
  draw(){const n=this.online,h=this.m/60,V=this.view,N=n||V&&this.hub?.up?`<b class="on">${n}</b> online`:'',o=[N&&(V?`<span>${N}</span>`:`<button type="button" data-soc="on">${N}</button>`),this.v||V?`<span><b>${nr(this.v)}</b> ${ile(this.v)}</span>`:'',this.m||V?`<span><b>${h<10?h.toFixed(1).replace('.',','):nr(h)}</b> h grania</span>`:''].filter(Boolean).join('<i></i>');if(o===this.o)return;this.o=o;for(const i of['licz','licz2']){const e=$(i);if(e){e.innerHTML=o;e.hidden=!o}}}
}
