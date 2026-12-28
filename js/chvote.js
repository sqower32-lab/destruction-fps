// Głosowanie w Chaosie: trzy efekty do wyboru, głosują gracze (klawisze 7, 8, 9 albo dotknięcie), boty nie głosują, a widzowie piszą na czacie Twitcha.
// Czat czytamy anonimowo i tylko do odczytu, więc gra nie potrzebuje żadnego hasła ani tokenu. YouTube wymaga konta i klucza, dlatego go tu nie ma.
import {REG,RAR} from './cx.js';
import {pick} from './util.js';
const T0=12;
export class Vote{
  constructor(c){this.c=c;this.on=0;this.t=0;this.o=[];this.n=[0,0,0];this.by=new Map();this.src=new Map();this.done=0;this.irc=null;this.st=''}
  end(){this.on=0;this.chat(null)}
  // otwarcie: gospodarz losuje trzy różne efekty
  open(force){const c=this.c;if(!c.host||this.on)return;const L=c.draw(3,1);if(L.length<2){this.done=1;return}this.start(L.map(E=>E.id),T0);this.tie=null;c.net_(['Cw','o',this.o,T0]);if(force)this.fc=1}
  start(o,t){this.on=1;this.t=t;this.T=t;this.o=o.filter(id=>REG.has(id)).slice(0,3);this.n=this.o.map(()=>0);this.by.clear();this.my=-1;this.win=null;this.c.hud_.vote()}
  // głos: jeden na osobę, zmiana zdania zastępuje poprzedni; najwyżej jedna zmiana na sekundę
  cast(who,i){if(!this.on||!(i>=0&&i<this.o.length))return false;const T=performance.now(),p=this.by.get(who);if(p&&(p[0]===i||T-p[1]<1000))return false;if(this.by.size>20000&&!p)return false;this.by.set(who,[i,T]);if(p)this.n[p[0]]--;this.n[i]++;this.dirty=1;return true}
  mine(i){const c=this.c;if(!this.on||i>=this.o.length)return;if(c.host){if(this.cast('me',i))this.my=i}else{c.nt.L.send(['CV',i]);this.my=i}c.g.audio.uiTick(900);c.hud_.vote()}
  tick(dt){const c=this.c;if(c.host)this.chat(c.cfg.vote?c.cfg.tw:null);if(!this.on)return;const g=c.g;if(g.in.active)for(const[k,i]of[['w7',0],['w8',1],['w9',2]])if(g.in.hit(k))this.mine(i);if(!c.host)return;this.t-=dt;
    if(this.dirty&&(this.dT=(this.dT||0)-dt)<=0){this.dT=.4;this.dirty=0;c.net_(['Cw','n',this.n]);c.hud_.vote()}if(this.t<=0)this.close()}
  // koniec: wygrywa najwięcej głosów; przy remisie decyduje gospodarz, jeśli tak ustawił, a inaczej los
  close(){const c=this.c;if(!this.on)return;const m=Math.max(...this.n),L=this.o.map((_,i)=>i).filter(i=>this.n[i]===m),own=c.cfg.tie?this.by.get('me')?.[0]:null,w=L.includes(own)?own:pick(L);this.on=0;this.done=this.fc?0:1;this.fc=0;this.win=this.o[w];const n=this.n.reduce((a,b)=>a+b,0);c.net_(['Cw','x',w,n]);c.hud_.vote();c.vlog=(c.vlog||[]).concat([[Date.now(),this.o.slice(),this.n.slice(),w]]).slice(-10);if(c.fire(this.win,{by:1})){c.wait(c.cfg.iv);this.done=0}else c.next()}
  cancel(){if(!this.on)return;this.on=0;this.done=0;this.c.net_(['Cw','x',-1,0]);this.c.hud_.vote()}
  net(e){const k=e[1];if(k==='o'&&Array.isArray(e[2]))this.start(e[2].map(String),Math.min(30,+e[3]||T0));else if(k==='n'&&Array.isArray(e[2])){this.n=e[2].map(v=>v|0);this.c.hud_.vote()}else if(k==='x'){this.on=0;this.win=e[2]>=0?this.o[e[2]]:null;this.c.hud_.vote()}}
  // --- czat Twitcha: połączenie tylko do czytania ---
  chat(name){name=String(name||'').trim().toLowerCase().replace(/^.*twitch\.tv\//,'').replace(/^[@#]/,'');if(!/^[a-z0-9_]{3,25}$/.test(name))name='';if(name===(this.ch||''))return;this.ch=name;clearTimeout(this.rt);const o=this.irc;this.irc=null;if(o){o.onclose=null;try{o.close()}catch(e){}}this.st='';if(name)this.join(name,0)}
  join(name,k){let w;this.st='Łączę z czatem';try{w=this.irc=new WebSocket('wss://irc-ws.chat.twitch.tv:443')}catch(e){this.st='Czat jest tu niedostępny';return}
    w.onopen=()=>{w.send('NICK justinfan'+(10000+Math.random()*80000|0));w.send('JOIN #'+name)};
    w.onmessage=e=>{for(const l of String(e.data).split('\r\n')){if(l.startsWith('PING')){w.send('PONG :tmi.twitch.tv');continue}if(/ 366 /.test(l)){this.st='Czat połączony';this.ok=1;this.c.hud_.panel()}const m=/^:([a-z0-9_]{1,25})![^ ]+ PRIVMSG #[^ ]+ :(.*)$/i.exec(l);if(m)this.line(m[1],m[2])}};
    w.onclose=()=>{if(this.irc!==w)return;this.irc=null;this.st=this.ok||k<2?'Czat rozłączony, próbuję ponownie':'Czat jest tu niedostępny';this.c.hud_.panel();if(k<6)this.rt=setTimeout(()=>this.ch===name&&this.join(name,this.ok?0:k+1),3000*(k+1));this.ok=0}}
  line(who,t){const c=this.c.cfg.cmd||'!vote',m=t.trim().toLowerCase();let q=null;if(m.startsWith(c.toLowerCase()+' '))q=m.slice(c.length+1).trim();else if(/^[123]$/.test(m))q=m;if(!q||!/^[123]$/.test(q))return;this.cast('t:'+who.toLowerCase(),+q-1)}
}
export const rare=E=>RAR[E.ra][0];
