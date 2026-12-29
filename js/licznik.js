// Licznik w menu: ile osób ma teraz otwartą grę, ile było wejść i ile razem trwały rozgrywki.
// Na własnej stronie wejścia i minuty zbiera darmowa usługa Abacus, a obecność idzie przez ten sam serwer PeerJS, który łączy graczy.
// Razem z obecnością idzie nick, kod i to, co ktoś robi (menu, mecz), o ile gracz nie ukrył się na liście. Tą samą drogą chodzą zaszyfrowane wiadomości (social.js).
// Na claude.ai strona nie może łączyć się na zewnątrz, więc widać tylko osoby online z kanału `room`.
import {canRtc} from './rtc.js';
const NS='destruction-fps',API='https://abacus.jasoncameron.dev/',SRV='wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4',BOSS=NS+'-online2',$=i=>document.getElementById(i),rid=()=>Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('');
const ile=n=>n===1?'wejście':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'wejścia':'wejść';
const nr=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
// wpis na liście przychodzi od kogoś innego, więc wszystko ma sztywną długość
const cut=(v,n)=>[...String(v??'').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()].slice(0,n).join(''),row=p=>typeof p.c==='string'&&/^[A-Z2-9]{10}$/.test(p.c)?{n:cut(p.n,14)||'Gracz',c:p.c,s:cut(p.s,8),h:p.h?1:0}:null;
// Pierwsza otwarta karta liczy pozostałe. Każda zgłasza się co 20 s, a gdy licząca zniknie, jej miejsce zajmuje inna.
export class Hub{
  constructor(on,view,me){this.on=on;this.me=me||(()=>null);this.wait=new Map();this.rq=new Map();this.view=view;this.id='dfps'+rid();this.tok=rid();this.L=new Map();this.c=0;this.fail=0;this.open(1);addEventListener('pagehide',()=>{this.dead=1;if(this.up){if(this.boss){let i=0;for(const k of this.L.keys()){this.to(k,{bye:1});if(++i>40)break}}else this.to(BOSS,{on:-1})}this.w?.close()});addEventListener('pageshow',e=>{if(e.persisted){this.dead=0;this.open(1)}})}
  open(boss){if(this.dead)return;clearTimeout(this.q);clearInterval(this.ti);const o=this.w;if(o){o.onclose=null;o.close()}this.boss=boss;this.up=0;this.mis=0;let w;try{w=this.w=new WebSocket(SRV+`&id=${boss?BOSS:this.id}&token=${this.tok}`)}catch(e){return}
    w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(e){return}this.got(m)};w.onclose=()=>{this.up=0;clearInterval(this.ti);if(++this.fail<8)this.later(3000*this.fail,1)}}
  later(ms,boss){clearTimeout(this.q);this.q=setTimeout(()=>this.open(boss),ms*(.6+Math.random()*.8))}
  to(dst,payload){try{this.w.send(JSON.stringify({type:'CANDIDATE',dst,payload}))}catch(e){}}
  got(m){const T=Date.now(),t=m.type,p=m.payload;
    if(t==='OPEN'){this.up=1;this.fail=0;this.L.clear();if(this.boss)this.sum();else this.say();this.ti=setInterval(()=>{try{this.w.send('{"type":"HEARTBEAT"}')}catch(e){}if(this.boss)this.sum();else if(++this.mis>3)this.later(500,1);else this.say()},20000)}
    else if(t==='ID-TAKEN')this.open(0);
    else if(t==='EXPIRE'||t==='ERROR'){const k=String(m.src);if(this.boss)this.L.delete(k);else if(k===BOSS){this.later(700,1);return}this.onLost?.(k)}
    else if(t==='CANDIDATE'&&p&&typeof p==='object'){const F=String(m.src);if(p.dm){this.onDm?.(F,p.dm);return}if(p.q!==undefined||p.f){if(this.boss)this.answer(F,p);return}if(p.l||p.r){if(F===BOSS)this.done(p);return}if(this.boss){const k=String(m.src),n=this.n;if(p.on<0)this.L.delete(k);else if(this.L.size<5000)this.L.set(k,[T,p.on?1:0,row(p)]);this.sum(n===this.n?k:0)}else if(m.src===BOSS){if(p.bye){this.later(1200,1);return}this.mis=0;this.c=Math.min(99999,Math.max(0,p.n|0));this.on()}}}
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
