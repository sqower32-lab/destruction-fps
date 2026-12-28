// Licznik w menu: ile osób ma teraz otwartą grę, ile było wejść i ile razem trwały rozgrywki.
// Na własnej stronie wejścia i minuty zbiera darmowa usługa Abacus, a obecność idzie przez ten sam serwer PeerJS, który łączy graczy (tylko losowy numer, bez nicku).
// Na claude.ai strona nie może łączyć się na zewnątrz, więc widać tylko osoby online z kanału `room`.
import {canRtc} from './rtc.js';
const NS='destruction-fps',API='https://abacus.jasoncameron.dev/',SRV='wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4',BOSS=NS+'-online',$=i=>document.getElementById(i),rid=()=>Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('');
const ile=n=>n===1?'wejście':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'wejścia':'wejść';
const nr=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
// Pierwsza otwarta karta liczy pozostałe. Każda zgłasza się co 20 s, a gdy licząca zniknie, jej miejsce zajmuje inna.
class Hub{
  constructor(on,view){this.on=on;this.view=view;this.id='dfps'+rid();this.tok=rid();this.L=new Map();this.c=0;this.fail=0;this.open(1);addEventListener('pagehide',()=>{this.dead=1;if(this.up){if(this.boss){let i=0;for(const k of this.L.keys()){this.to(k,{bye:1});if(++i>40)break}}else this.to(BOSS,{on:-1})}this.w?.close()});addEventListener('pageshow',e=>{if(e.persisted){this.dead=0;this.open(1)}})}
  open(boss){if(this.dead)return;clearTimeout(this.q);clearInterval(this.ti);const o=this.w;if(o){o.onclose=null;o.close()}this.boss=boss;this.up=0;this.mis=0;let w;try{w=this.w=new WebSocket(SRV+`&id=${boss?BOSS:this.id}&token=${this.tok}`)}catch(e){return}
    w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(e){return}this.got(m)};w.onclose=()=>{this.up=0;clearInterval(this.ti);if(++this.fail<8)this.later(3000*this.fail,1)}}
  later(ms,boss){clearTimeout(this.q);this.q=setTimeout(()=>this.open(boss),ms*(.6+Math.random()*.8))}
  to(dst,payload){try{this.w.send(JSON.stringify({type:'CANDIDATE',dst,payload}))}catch(e){}}
  got(m){const T=Date.now(),t=m.type,p=m.payload;
    if(t==='OPEN'){this.up=1;this.fail=0;this.L.clear();if(this.boss)this.sum();else this.say();this.ti=setInterval(()=>{try{this.w.send('{"type":"HEARTBEAT"}')}catch(e){}if(this.boss)this.sum();else if(++this.mis>3)this.later(500,1);else this.say()},20000)}
    else if(t==='ID-TAKEN')this.open(0);
    else if(t==='EXPIRE'||t==='ERROR'){if(this.boss)this.L.delete(m.src);else this.later(700,1)}
    else if(t==='CANDIDATE'&&p&&typeof p==='object'){if(this.boss){const k=String(m.src),n=this.n;if(p.on<0)this.L.delete(k);else if(this.L.size<5000)this.L.set(k,[T,p.on?1:0]);this.sum(n===this.n?k:0)}else if(m.src===BOSS){if(p.bye){this.later(1200,1);return}this.mis=0;this.c=Math.min(99999,Math.max(0,p.n|0));this.on()}}}
  say(){this.to(BOSS,{on:this.view?0:1})}
  // liczba osób: do jednej karty, gdy tylko się zgłosiła, albo do wszystkich, gdy coś się zmieniło
  sum(k){const T=Date.now();for(const[i,[t]]of this.L)if(T-t>100000)this.L.delete(i);const n=this.n;for(const i of k?[k]:n===this.ln?[]:this.L.keys())this.to(i,{n});this.ln=n;this.on()}
  // przy zmianie liczącej karty przez chwilę zostaje ostatnia liczba
  get now(){const T=Date.now();if(this.up&&(this.boss||!this.mis)){this.kt=T;return this.kn=this.n}return T-(this.kt||0)<20000?this.kn:0}
  get n(){if(!this.boss)return this.c;let n=this.view?0:1;for(const[,o]of this.L.values())n+=o;return n}
}
export class Licznik{
  constructor(g,view){this.g=g;this.view=view;this.v=this.m=0;this.t=0;this.web=canRtc()&&!globalThis.__TEST;if(this.web){this.hub=new Hub(()=>this.draw(),view);this.enter()}setInterval(()=>this.tick(),1000);this.draw()}
  call(k,hit){return fetch(API+(hit?'hit/':'get/')+NS+'/'+k,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>Number.isFinite(j?.value)?j.value:0).catch(()=>0)}
  // odświeżenie strony w ciągu dziesięciu minut to nadal to samo wejście
  async enter(){let o=0;try{o=+localStorage.getItem('dfps-wej')||0}catch(e){}const nw=!this.view&&Date.now()-o>6e5;if(!this.view)try{localStorage.setItem('dfps-wej',Date.now())}catch(e){}this.v=await this.call('wejscia',nw);this.m=await this.call('minuty',0);this.draw()}
  tick(){const g=this.g;if(this.web&&g.state==='play'&&!document.hidden&&++this.t>=60){this.t=0;this.call('minuty',1).then(v=>{if(v)this.m=v;this.draw()})}if(!this.web&&g.state==='menu')this.draw()}
  get online(){if(this.web)return this.hub.now;const L=this.g.net?.L;return L?.st==='on'?L.peers.size+1:0}
  draw(){const n=this.online,h=this.m/60,V=this.view,o=[n||V&&this.hub?.up?`<span><b class="on">${n}</b> online</span>`:'',this.v||V?`<span><b>${nr(this.v)}</b> ${ile(this.v)}</span>`:'',this.m||V?`<span><b>${h<10?h.toFixed(1).replace('.',','):nr(h)}</b> h grania</span>`:''].filter(Boolean).join('<i></i>');if(o===this.o)return;this.o=o;for(const i of['licz','licz2']){const e=$(i);if(e){e.innerHTML=o;e.hidden=!o}}}
}
