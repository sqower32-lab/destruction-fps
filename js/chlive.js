// Transmisja na żywo: Twitch, YouTube i TikTok w jednym głosowaniu Chaosu.
// Każda platforma ma własny łącznik, który zamienia jej wiadomości na wspólne zdarzenie {p platforma, t rodzaj, id, u numer widza, n nick, …}.
// Dalej idzie już jedna kolejka: duplikaty odpadają, komendy i prezenty mają limity, a gdy platforma padnie, reszta działa dalej.
// Czaty tylko czytamy. Hasła nie są potrzebne nigdzie, a własny klucz YouTube zostaje w tej przeglądarce i nie trafia do ustawień gry ani do innych graczy.
import {REG} from './cx.js';
import {pick,clamp} from './util.js';
import {canRtc} from './rtc.js';
export const PF={tw:['Twitch','#a970ff'],yt:['YouTube','#ff5252'],tt:['TikTok','#25f4ee']};
// co może zrobić prezent albo wyzwanie; „id:nazwa” to konkretny efekt
export const ACT={pts:'Tylko punkty',small:'Losowy mały efekt',gun:'Losowy efekt broni',look:'Losowy efekt obrazu',move:'Losowa teleportacja',phys:'Losowy efekt fizyki',sky:'Losowa pogoda',rare:'Losowy rzadki efekt',leg:'Losowy legendarny efekt',event:'Losowe wydarzenie',who:'Losowy gracz na celowniku',vote:'Głosowanie na efekt'};
const F={small:E=>E.ra===0&&E.lv<3&&E.c!=='G',gun:E=>E.c==='B'&&E.ra<4,look:E=>E.c==='E'&&E.ra<4,move:E=>E.c==='F'&&E.ra<4,phys:E=>E.c==='C'&&E.ra<4,sky:E=>E.c==='D'&&E.ra<4,rare:E=>E.ra===1,leg:E=>E.ra===2||E.ra===3,event:E=>E.c==='G',who:E=>['bounty','wanted','infected'].includes(E.id)};
export const LV0={on:{tw:0,yt:0,tt:0},w:{g:1,tw:1,yt:1,tt:1},only:'',tw:'',yt:'',tt:'ws://127.0.0.1:21213/',vo:1,vt:12,chg:9,cv:'!vote',cc:'!chaos',ch:'!help',nr:1,cn:10,gf:1,oth:'pts',mul:0,gap:4,lu:3,lm:20,nick:1,unl:0,ask:{map:0,mode:0,lv:0},goal:1,
  gifts:[['Rose','small'],['Finger Heart','gun'],['Perfume','look'],['GG','move'],['Hand Heart','phys'],['Galaxy','rare'],['Lion','leg'],['Universe','event']].map(([k,a])=>({k,a,m:1})),
  goals:[{n:1000,a:'id:meteors'},{n:2500,a:'event'},{n:5000,a:'leg'}]};
export const liveOf=s=>{const o=s.cxl&&typeof s.cxl==='object'?s.cxl:s.cx?.tw?{tw:s.cx.tw,cv:s.cx.cmd||'!vote',on:{tw:s.cx.vote?1:0}}:{},L=(l,d)=>Array.isArray(l)?l.filter(x=>x&&typeof x==='object'):structuredClone(d);return s.cxl={...LV0,...o,on:{...LV0.on,...o.on},w:{...LV0.w,...o.w},ask:{...LV0.ask,...o.ask},gifts:L(o.gifts,LV0.gifts),goals:L(o.goals,LV0.goals)}};
const now=()=>performance.now(),norm=t=>String(t??'').toLowerCase().replace(/\s+/g,' ').trim(),num=(v,b=1e7)=>clamp(Math.floor(+v)||0,0,b);
// nick na ekran: bez znaków sterujących i linków, najwyżej dwadzieścia znaków
export const nick=t=>{const s=[...String(t??'').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()].slice(0,20).join('');return!s||/https?:|www\.|\.(com|net|pl|gg|tv|xyz|ru)\b/i.test(s)?'Widz':s};

// ---------------------------------------------------------------- łączniki
class Link{
  constructor(L,p){this.L=L;this.p=p;this.key='';this.st='';this.ok=0;this.k=0;this.evT=0}
  get cfg(){return this.L.cfg}
  say(st,ok=0,bad){if(st===this.st&&ok===this.ok)return;this.st=st;this.ok=ok;if(bad)this.L.note(this.p,st);this.L.dirty=1}
  // want = opis połączenia, które ma teraz działać; pusty = rozłączone
  sync(want){if(want===this.key)return;this.key=want;this.k++;clearTimeout(this.rt);this.fail=0;this.ok=0;const w=this.w;this.w=null;if(w){w.onclose=w.onmessage=null;try{w.close()}catch(e){}}this.ab?.abort();this.ab=null;this.st='';this.L.dirty=1;if(want)this.open(this.k)}
  // ponowna próba coraz rzadziej, najwyżej co pół minuty
  again(k){if(k!==this.k)return;const s=Math.min(30,2*2**Math.min(4,this.fail++));clearTimeout(this.rt);this.rt=setTimeout(()=>k===this.k&&this.open(k),s*1000*(window.__LIVEK||1))}
  sock(url,k,on,first){let w;try{w=this.w=new WebSocket(url)}catch(e){this.say('Ta strona nie może się tu połączyć',0,1);return null}const to=setTimeout(()=>w.readyState===0&&w.close(),12000);
    w.onopen=()=>{clearTimeout(to);if(k===this.k)first?.(w)};w.onmessage=e=>{if(k===this.k&&typeof e.data==='string'&&e.data.length<4e5)try{on(e.data,w)}catch(x){this.L.note(this.p,'Nieczytelna wiadomość')}};
    w.onclose=()=>{clearTimeout(to);if(k!==this.k||this.w!==w)return;this.w=null;const was=this.ok;this.say(was?'Rozłączono, łączę ponownie':this.lost(),0,was||this.fail<1);this.again(k)};return w}
  lost(){return'Nie udało się połączyć, próbuję dalej'}
  // brak czegokolwiek od dłuższego czasu zwykle znaczy, że transmisja się skończyła
  quiet(){return this.ok&&this.evT&&now()-this.evT>18e4}
  ev(e){this.evT=now();this.L.push({p:this.p,...e})}
}
// Twitch: publiczny czat czytany anonimowo
export const twName=t=>{t=norm(t).replace(/^.*twitch\.tv\//,'').replace(/^[@#]/,'').replace(/[/?].*$/,'');return/^[a-z0-9_]{3,25}$/.test(t)?t:''};
class Twitch extends Link{
  want(){return twName(this.cfg.tw)}
  need(){return'Wpisz nazwę kanału'}
  open(k){const ch=this.key;this.say('Łączę');this.sock('wss://irc-ws.chat.twitch.tv:443',k,(d,w)=>{for(const l of d.split('\r\n')){if(!l)continue;if(l.startsWith('PING')){w.send('PONG :tmi.twitch.tv');continue}if(/ 366 /.test(l)){this.fail=0;this.evT=now();this.say('Połączono z czatem',1)}
      const m=/^(?:@(\S+) )?:([a-z0-9_]{1,25})!\S+ PRIVMSG #\S+ :(.*)$/i.exec(l);if(!m)continue;const T={};for(const q of(m[1]||'').split(';')){const i=q.indexOf('=');if(i>0)T[q.slice(0,i)]=q.slice(i+1)}this.ev({t:'chat',id:T.id,u:T['user-id']||m[2].toLowerCase(),n:T['display-name']||m[2],x:m[3],b:num(T.bits,1e5)})}},
    w=>{w.send('CAP REQ :twitch.tv/tags');w.send('NICK justinfan'+(10000+Math.random()*80000|0));w.send('JOIN #'+ch)})}
}
// YouTube: oficjalne YouTube Data API z własnym kluczem gospodarza. Każde pytanie o czat kosztuje 5 z 10 000 punktów dziennego limitu, więc pytamy rzadko.
export const ytId=t=>{t=String(t||'').trim();return/^[\w-]{11}$/.test(t)?t:/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})/.exec(t)?.[1]||''};
class YouTube extends Link{
  cost=0
  want(){const v=ytId(this.cfg.yt);return v&&this.L.ytk?v+'|'+this.L.ytk:''}
  need(){return ytId(this.cfg.yt)?'Wklej klucz API':'Wklej link do transmisji'}
  async api(path,q,c,k){const key=this.key.split('|')[1],go=h=>{const u=new URL('https://youtube.googleapis.com/youtube/v3/'+path);for(const n in q)u.searchParams.set(n,q[n]);if(!h)u.searchParams.set('key',key);return fetch(u,{signal:this.ab?.signal,credentials:'omit',...(h?{headers:{'X-Goog-Api-Key':key}}:{})})};this.cost+=c;let r;
    if(this.plain)r=await go(0);else try{r=await go(1)}catch(e){if(k!==this.k)throw e;r=await go(0);this.plain=1}
    const j=await r.json().catch(()=>({}));if(!r.ok){const e=Error('yt');e.why=j.error?.errors?.[0]?.reason||j.error?.status||String(r.status);e.code=r.status;throw e}return j}
  async open(k){this.ab=new AbortController();const v=this.key.split('|')[0];this.say('Łączę');let pg='',t0=Date.now()-3000;
    try{const j=await this.api('videos',{part:'liveStreamingDetails',id:v,fields:'items(liveStreamingDetails(activeLiveChatId,concurrentViewers))'},1,k);if(k!==this.k)return;const d=j.items?.[0]?.liveStreamingDetails,id=d?.activeLiveChatId;if(!id){this.say(j.items?.length?'Ten film nie jest teraz na żywo albo ma wyłączony czat':'Nie ma takiej transmisji',0,1);this.rt=setTimeout(()=>k===this.k&&this.open(k),6e4*(window.__LIVEK||1));return}
      if(d.concurrentViewers)this.L.push({p:'yt',t:'view',c:num(d.concurrentViewers)});
      while(k===this.k){const q={liveChatId:id,part:'snippet,authorDetails',maxResults:2000,fields:'nextPageToken,pollingIntervalMillis,offlineAt,items(id,snippet(type,publishedAt,displayMessage),authorDetails(channelId,displayName))'};if(pg)q.pageToken=pg;const r=await this.api('liveChat/messages',q,5,k);if(k!==this.k)return;pg=r.nextPageToken||pg;this.fail=0;this.evT=now();this.say('Połączono z czatem',1);
        // pierwsza odpowiedź zawiera starą rozmowę, a stare głosy się nie liczą
        for(const m of r.items||[]){const s=m.snippet||{},a=m.authorDetails||{};if(Date.parse(s.publishedAt)<t0||!a.channelId)continue;this.ev({t:'chat',id:m.id,u:a.channelId,n:a.displayName,x:s.displayMessage||'',b:s.type==='superChatEvent'?100:0})}
        if(r.offlineAt){this.say('Transmisja się skończyła',0,1);return}
        await new Promise(f=>this.rt=setTimeout(f,Math.max(+r.pollingIntervalMillis||0,this.L.voting?4000:9000)*(window.__LIVEK||1)))}}
    catch(e){if(k!==this.k||e.name==='AbortError')return;const w=e.why;if(w==='quotaExceeded'||w==='dailyLimitExceeded'){this.say('Dzienny limit YouTube wyczerpany, wróci jutro',0,1);return}if(e.code===400||w==='keyInvalid'){this.say('YouTube nie przyjął klucza API',0,1);return}if(w==='liveChatEnded'||w==='liveChatNotFound'||w==='liveChatDisabled'){this.say('Czat tej transmisji jest zamknięty',0,1);return}
      if(e.code===403&&w!=='rateLimitExceeded'){this.say('Klucz API nie ma dostępu do YouTube Data API albo do tej strony',0,1);return}this.say('Nie udało się połączyć, próbuję dalej',0,this.fail<1);this.again(k)}}
}
// TikTok: nie ma oficjalnego API dla komentarzy i prezentów, więc słuchamy programu, który gospodarz sam uruchomił na swoim komputerze (TikFinity albo zgodny z nim).
// Ten sam format może nadawać własny serwer autoryzowanego dostawcy, pod adresem wss://. Gra nigdy nie łączy się z samym TikTokiem.
export const ttUrl=t=>{try{const u=new URL(String(t||'').trim());return u.protocol==='wss:'||u.protocol==='ws:'&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)?u.href:''}catch(e){return''}};
class TikTok extends Link{
  C=new Map();D=new Map()
  want(){return ttUrl(this.cfg.tt)}
  need(){return'Adres musi zaczynać się od ws://127.0.0.1 albo wss://'}
  lost(){return/^wss/.test(this.key)?'Serwer nie odpowiada, próbuję dalej':'Nie widzę programu na tym komputerze, próbuję dalej'}
  open(k){this.say('Łączę');this.sock(this.key,k,d=>this.got(JSON.parse(d)),()=>{this.fail=0;this.evT=now();this.say('Program połączony, czekam na transmisję',1)})}
  got(m){const d=m?.data;if(!d||typeof d!=='object')return;const t=String(m.event||''),u=String(d.userId||d.uniqueId||''),b={id:d.msgId!=null?String(d.msgId):'',u,n:d.nickname||d.uniqueId};
    if(t==='roomUser'){this.live();this.L.push({p:'tt',t:'view',c:num(d.viewerCount)});return}if(!u)return;if(['chat','gift','like','follow','share','subscribe','member'].includes(t))this.live();
    if(t==='chat')this.ev({...b,t:'chat',x:String(d.comment??'')});else if(t==='like')this.ev({...b,t:'like',c:num(d.likeCount,1000)});else if(t==='follow'||t==='share'||t==='subscribe')this.ev({...b,t});else if(t==='gift')this.gift(d,b)}
  live(){if(this.ok<2)this.say('Odbieram transmisję',2)}
  // seria: ten sam prezent wysyłany raz za razem przychodzi z rosnącą liczbą, a liczy się dopiero ostatnia
  gift(d,b){const g=d.gift||{},x=d.extendedGiftInfo||{},id=String(d.giftId??g.gift_id??''),name=String(d.giftName||g.name||x.name||'Prezent '+id).slice(0,40),n=Math.max(1,num(d.repeatCount??g.repeat_count,1e4)),v=num(d.diamondCount??x.diamond_count,1e6),end=d.repeatEnd===undefined?1:d.repeatEnd?1:0,run=+(d.giftType??g.gift_type)===1&&!end,k=b.u+'|'+id+'|'+(d.groupId||'');
    this.evT=now();if(run){const o=this.C.get(k);this.C.set(k,{b:{...b,id:''},id,name,v,n:Math.max(n,o?.n||0),t:now()});return}const o=this.C.get(k);this.C.delete(k);this.out(k,{b,id,name,v,n:Math.max(n,o?.n||0)},d.groupId?6e4:0)}
  out(k,o,ttl){const p=this.D.get(k),n=p&&now()<p.t?o.n-p.n:o.n;if(n<=0)return;if(ttl){this.D.set(k,{n:o.n,t:now()+ttl});if(this.D.size>2000)this.D.delete(this.D.keys().next().value)}this.ev({...o.b,t:'gift',g:{id:o.id,k:o.name,v:o.v},c:n})}
  // seria bez końca: po sześciu sekundach ciszy liczy się to, co przyszło
  tick(){const T=now();for(const[k,o]of this.C)if(T-o.t>6000){this.C.delete(k);this.out(k,o,6e4)}}
}

// ---------------------------------------------------------------- wspólna kolejka
export class Live{
  constructor(g){this.g=g;this.A={tw:new Twitch(this,'tw'),yt:new YouTube(this,'yt'),tt:new TikTok(this,'tt')};this.use=new Set();this.err=[];this.ytk='';try{this.ytk=localStorage.getItem('dfps-ytk')||'';this.keep=!!this.ytk;this.hist=JSON.parse(localStorage.getItem('dfps-live')||'[]').filter(Array.isArray).slice(-200)}catch(e){this.hist=[]}this.clear()}
  clear(){this.q=[];this.Q=[];this.ids=new Set();this.U=new Map();this.S={c:0,v:0,g:0,coin:0,like:0,see:0,lost:0,pts:0};this.gp=0;this.gi=0;this.ask=new Map();this.pre={c:[],g:[]};this.seen=new Map();this.dirty=1}
  get cfg(){const s=this.g.set;return s.cxl?.gifts?s.cxl:liveOf(s)}
  // połączenie poza stroną gry blokuje przeglądarka
  get can(){return window.__LIVEOK||canRtc()}
  get m(){const m=this.g.cxm;return m&&!m.closed&&m.host?m:null}
  get voting(){return!!this.m?.vote.on}
  get any(){const o=this.cfg.on;return!!(o.tw||o.yt||o.tt)}
  setKey(k,keep=this.keep){this.ytk=String(k||'').trim().slice(0,80);this.keep=keep;try{keep&&this.ytk?localStorage.setItem('dfps-ytk',this.ytk):localStorage.removeItem('dfps-ytk')}catch(e){}this.sync()}
  // łączymy się tylko na czas meczu w Chaosie albo gdy otwarty jest panel; po wyjściu czekamy pół minuty, żeby następny mecz nie łączył się od nowa
  hold(k,on){on?this.use.add(k):this.use.delete(k);if(on){this.off=0;this.sync();if(!this.ti)this.ti=setInterval(()=>this.tick(),100)}else if(!this.use.size)this.off=now()+3e4}
  stop(){clearInterval(this.ti);this.ti=0;this.off=0;for(const k in this.A)this.A[k].sync('')}
  sync(){const c=this.cfg;for(const k in this.A)this.A[k].sync(c.on[k]&&this.can&&(this.use.size||this.off)?this.A[k].want():'')}
  state(k){const a=this.A[k],c=this.cfg;return!c.on[k]?['Wyłączony',0]:!this.can?['Działa tylko w grze ze strony sqower32-lab.github.io/destruction-fps',0]:!a.want()?[a.need(),0]:a.quiet()?['Połączono, ale od kilku minut nic nie przychodzi',1]:[a.st||'Rozłączony',a.ok]}
  note(p,t){this.err.push([Date.now(),p,t]);if(this.err.length>40)this.err.shift();this.dirty=1}
  // ---- wejście: łączniki i testy
  push(e){if(e.id){const k=e.p+e.id;if(this.ids.has(k))return;this.ids.add(k);if(this.ids.size>6000)this.ids.delete(this.ids.values().next().value)}
    if(this.q.length>=1500){const i=this.q.findIndex(x=>x.t!=='gift');this.q.splice(i<0?0:i,1);this.S.lost++}this.q.push(e)}
  tick(){const T=now(),dt=Math.min(1,(T-(this.lt||T))/1000);this.lt=T;if(this.off&&T>this.off&&!this.use.size){this.stop();return}if((this.sT=(this.sT||0)-dt)<=0){this.sT=.5;this.sync()}this.A.tt.tick();
    for(let i=0;i<150&&this.q.length;i++)this.take(this.q.shift());if(this.sim)this.simul(dt);this.effects(dt)}
  user(e){const k=e.p+':'+e.u;let u=this.U.get(k);if(!u){if(this.U.size>=20000)this.U.delete(this.U.keys().next().value);this.U.set(k,u={p:e.p,s:0,t:0,m:0,g:0,f:0,sh:0})}u.n=nick(e.n);const T=now();if(T-u.t>6e4){u.t=T;u.m=0;u.g=0}return u}
  points(u,n){if(!(n>0))return;u.s+=n;this.S.pts+=n;this.gp+=n;this.dirty=1}
  take(e){const c=this.cfg,S=this.S;this.dirty=1;if(e.t==='view'){this.see??={};this.see[e.p]=e.c;S.see=Object.values(this.see).reduce((a,b)=>a+b,0);return}const u=this.user(e);
    if(e.t==='chat'){const x=String(e.x).replace(/[\p{Cc}\p{Cf}]/gu,'').slice(0,160);S.c++;this.pre.c.push([e.p,u.n,x]);if(this.pre.c.length>40)this.pre.c.shift();if(++u.m<=6)this.points(u,1);if(e.b)this.points(u,e.b);if(u.m>c.lm)return;this.command(e,u,norm(x));return}
    if(e.t==='gift'){const v=(e.g.v||1)*e.c;S.g+=e.c;S.coin+=v;this.points(u,v);this.seen.set(norm(e.g.k),e.g);if(this.seen.size>60)this.seen.delete(this.seen.keys().next().value);const r=this.rule(e);this.pre.g.push([e.p,u.n,e.g.k,e.c,r?.a||c.oth]);if(this.pre.g.length>40)this.pre.g.shift();if(c.gf)this.give(e,u,r?.a||c.oth);return}
    if(e.t==='like'){S.like+=e.c;this.points(u,e.c*.1)}else if(e.t==='follow'){if(!u.f){u.f=1;this.points(u,10)}}else if(e.t==='share'){if(u.sh++<3)this.points(u,5)}else if(e.t==='subscribe')this.points(u,50)}
  // komendy z czatu; każdy widz ma jeden głos w rundzie
  command(e,u,x){const c=this.cfg,cv=norm(c.cv);let i=-1;if(cv&&x.startsWith(cv)){const q=x.slice(cv.length).trim();if(/^[1-3]$/.test(q))i=+q-1}else if(c.nr&&/^[1-3]$/.test(x))i=+x-1;
    if(i>=0){const V=this.m?.vote;if(V?.on&&c.vo&&(!c.only||c.only===e.p)&&c.w[e.p]>0&&V.cast(e.p+':'+e.u,i,c.w[e.p],e.p))this.S.v++;return}
    if(c.ch&&x===norm(c.ch)){const T=now();if(this.m&&T>(this.hT||0)){this.hT=T+45e3;const o=['h',c.cv];this.m.net_(['Cl',...o]);this.m.hud_.live(o)}}
    else if(c.cc&&x===norm(c.cc)){const T=now(),A=this.ask;A.set(e.p+':'+e.u,T);for(const[k,t]of A)if(T-t>6e4)A.delete(k);const V=this.m?.vote;if(A.size>=c.cn&&V&&!V.on){A.clear();V.open(1);this.log('cmd',e.p,'',c.cc,c.cn,'vote',1)}}}
  rule(e){const k=norm(e.g.k);return this.cfg.gifts.find(r=>{const q=norm(r.k);return q&&(q===e.g.id||q===k||'tiktok '+q===k)&&e.c>=(r.m||1)})}
  // prezent trafia do kolejki efektów; limity pilnują, żeby jedna osoba nie zasypała gry
  give(e,u,a){const c=this.cfg;if(!a||a==='pts')return;for(let i=0,n=c.mul?Math.min(5,e.c):1;i<n;i++){if(!e.z&&++u.g>c.lu||this.Q.length>=30){this.log('gift',e.p,u.n,e.g.k,e.c,a,0);return}this.Q.push({p:e.p,n:u.n,k:e.g.k,c:e.c,a})}}
  effects(dt){const m=this.m,c=this.cfg;this.gT=Math.max(0,(this.gT||0)-dt);if(!m||m.a.done||this.g.state!=='play'||m.X.length&&m.X.some(x=>x.id==='freeze'))return;
    const G=c.goal?c.goals[this.gi%Math.max(1,c.goals.length)]:null;if(G&&G.n>0){if(this.gp>=G.n&&this.gT<=0){this.gp=0;this.gi++;const id=this.fire(m,G.a,3);this.gT=c.gap;this.log('goal','','',G.n,1,id||G.a,id?1:0);const o=['w',G.n,id||''];m.net_(['Cl',...o]);m.hud_.live(o)}else if((this.bT=(this.bT||0)-dt)<=0){this.bT=1.5;const H=c.goals[this.gi%c.goals.length],s=this.any||this.sim||this.gp?[Math.floor(this.gp),H.n,H.a]:[];if(String(s)!==this.bs){this.bs=String(s);m.net_(['Cl','p',...s]);m.hud_.goal(...s)}}}else if(this.bs){this.bs='';m.net_(['Cl','p']);m.hud_.goal()}
    if(!this.Q.length||this.gT>0)return;const q=this.Q.shift(),id=this.fire(m,q.a,2);this.gT=c.gap;this.log('gift',q.p,q.n,q.k,q.c,id||q.a,id?1:0);if(id){const o=['g',c.nick?q.n:'',q.k,q.c,id];m.net_(['Cl',...o]);m.hud_.live(o)}}
  // zamiana czynności na efekt; losowe omijają to, co gospodarz wyłączył, i to, co właśnie trwa
  fire(m,a,by){if(a==='vote'){if(m.vote.on)return null;m.vote.open(1);return m.vote.on?'vote':null}if(String(a).startsWith('id:')){const id=a.slice(3);return m.fire(id,{by})?id:null}const f=F[a];if(!f)return null;const L=[...REG.values()].filter(E=>f(E)&&E.id!=='vote'&&m.can(E,1)&&!m.cfg.off.includes(E.id)&&m.cfg.cat[E.c]!==0&&!m.X.some(x=>x.id===E.id)),A=L.filter(E=>m.fits(E)&&!m.hist.slice(-6).includes(E.id));
    for(let i=0;i<6;i++){const E=pick(A.length>i?A:L);if(!E)return null;if(m.fire(E.id,{by}))return E.id}return null}
  // legendarne efekty mogą czekać, aż widzowie uzbierają punkty
  locked(E){const u=this.cfg.unl;return u>0&&(E.ra===2||E.ra===3)&&this.any&&this.S.pts<u}
  log(k,p,n,x,c,id,ok){this.hist.push([Date.now(),k,p,n,x,c,id,ok]);if(this.hist.length>200)this.hist.shift();try{localStorage.setItem('dfps-live',JSON.stringify(this.hist))}catch(e){}this.dirty=1}
  wipe(){this.hist=[];try{localStorage.removeItem('dfps-live')}catch(e){}this.dirty=1}
  // ---- sprawdzenie bez transmisji
  test(k,v,c=1){const u='test'+(Math.random()*40|0),b={p:'tt',u,n:'Widz '+u.slice(4)};if(k==='gift')this.push({...b,t:'gift',g:{id:'',k:v,v:1},c,z:1});else if(k==='vote')for(let i=0;i<20;i++)this.push({p:pick(['tt','tw','yt']),u:'test'+i,n:'Widz '+i,t:'chat',x:this.cfg.cv+' '+(1+(Math.random()*3|0))});else if(k==='like')this.push({...b,t:'like',c:500});if(!this.ti)this.tick()}
  simul(dt){this.sim-=dt;if(this.sim<=0){this.sim=0;this.dirty=1;return}if(Math.random()<dt*5){const u='sim'+(Math.random()*60|0),b={p:pick(['tt','tt','tw','yt']),u,n:'Widz '+u.slice(3)},r=Math.random();this.push(r<.55?{...b,t:'chat',x:Math.random()<.6?this.cfg.cv+' '+(1+(Math.random()*3|0)):pick(['hej','ale akcja','gg','jaka to gra'])}:r<.85?{...b,t:'like',c:15}:r<.95?{...b,p:'tt',t:'gift',g:{id:'',k:pick(this.cfg.gifts)?.k||'Rose',v:pick([1,5,20])},c:pick([1,1,3])}:{...b,t:'follow'})}}
}
