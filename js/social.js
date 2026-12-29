// Znajomi i prywatne wiadomości. Nie ma kont ani serwera: każda przeglądarka ma własną parę kluczy, a kod gracza to skrót klucza publicznego.
// Treść szyfruje wspólny klucz dwóch osób (ECDH P-256 i AES-GCM), więc serwer pośredni i osoba prowadząca listę widzą tylko, kto do kogo pisze.
// Ten sam klucz potwierdza nadawcę: bez cudzego klucza prywatnego nie da się wysłać wiadomości w czyimś imieniu.
// Drogi są dwie: na stronie gry karta licznika (licznik.js), a w Claude kanał `room` (room.js). Między nimi nie ma połączenia.
import {MATCH} from './modes.js';
const KEY='dfps-soc'+(globalThis.__SOC||''),ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',S=()=>globalThis.crypto?.subtle,TE=new TextEncoder(),TD=new TextDecoder(),MAXF=100,MAXM=60,MAXC=40;
export const LEN=200;
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),un=s=>Uint8Array.from(atob(String(s)),c=>c.charCodeAt(0)),now=()=>Date.now();
export const clean=(t,n=LEN)=>Array.from(String(t??'').slice(0,900).normalize('NFC').replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu,' ').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(/\s+/g,' ').trim()).slice(0,n).join('');
export const nice=c=>show(c);
export const code10=t=>String(t||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,10),show=c=>c.slice(0,5)+'-'+c.slice(5);
const hash=async k=>{const h=new Uint8Array(await S().digest('SHA-256',k));let c='';for(let i=0;i<10;i++)c+=ABC[h[i]&31];return c};
// co ktoś robi: skrót z listy na słowa
export const doing=s=>s==='l'?'W poczekalni':s==='w'?'W warsztacie':s?.[0]==='g'&&MATCH[s.slice(1)]?'W meczu: '+MATCH[s.slice(1)].t:s?.[0]==='g'?'W grze':'W menu';
export class Social{
  constructor(g){this.g=g;this.ok=0;this.on=new Map();this.list=[];this.total=0;this.keys=new Map();this.out=new Map();this.rate=new Map();this.req=new Map();this.inv=null;this.lt=0;
    let d={};try{d=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}const o=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
    this.d={k:d.k||null,fr:o(d.fr),blk:Array.isArray(d.blk)?d.blk.filter(c=>typeof c==='string').slice(0,300):[],msg:o(d.msg),un:o(d.un),vis:[0,1,2].includes(d.vis)?d.vis:2,who:[0,1,2].includes(d.who)?d.who:2,not:d.not===0?0:1,ask:o(d.ask)};
    this.init().catch(e=>{console.warn('social',e);this.ok=-1})}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch(e){}}
  async init(){if(!S()){this.ok=-1;return}const A={name:'ECDH',namedCurve:'P-256'};let k=null;if(this.d.k)try{k={priv:await S().importKey('jwk',this.d.k.s,A,false,['deriveKey']),pub:un(this.d.k.p)}}catch(e){}
    if(!k){const q=await S().generateKey(A,true,['deriveKey']);const p=await S().exportKey('raw',q.publicKey);k={priv:q.privateKey,pub:new Uint8Array(p)};this.d.k={s:await S().exportKey('jwk',q.privateKey),p:b64(p)};this.save()}
    this.priv=k.priv;this.pk=b64(k.pub);this.code=await hash(k.pub);this.ok=1;this.lnk=null;
    this.bind();setInterval(()=>this.tick(),1000);this.tick()}
  get hub(){const h=this.g.licz?.hub;return h&&!h.view?h:null}
  get web(){return!!this.g.licz?.web}
  bind(){const L=this.g.net?.L;if(L&&!L.onDm)L.onDm=(p,d)=>d[0]===L.me&&this.raw(p,d[2],d[1]);const h=this.hub;if(!h||h===this.lnk)return;this.lnk=h;h.onDm=(p,d)=>this.raw(p,d);h.onLost=p=>{for(const[c,q]of this.on)if(q.p===p){this.on.delete(c);this.dirty=1}for(const[i,o]of this.out)if(o.p===p){this.out.delete(i);o.fail?.()}};h.tell()}
  // czy ta droga teraz działa
  get up(){return this.ok===1&&(this.web?!!this.hub?.up:this.g.net?.L?.st==='on')}
  // co wiedzą o mnie inni: 2 = wszyscy, 1 = tylko znajomi, 0 = nikt
  get st(){const g=this.g;return g.state==='ws'||g.ws?.on?'w':['play','pause','end'].includes(g.state)?'g'+(g.pm||''):g.net?.lobby?'l':'m'}
  pub(){return this.ok!==1||!this.d.vis?null:{n:this.g.set.nick,c:this.code,s:this.st.slice(0,8),...(this.d.vis===1?{h:1}:{})}}
  setting(k,v){this.d[k]=v;this.save();this.seen_='';this.tick();this.dirty=1}
  friend(c){return this.d.fr[c]}
  blocked(c){return this.d.blk.includes(c)}
  name(c){return this.on.get(c)?.n||this.d.fr[c]?.n||this.d.msg[c]?.n||this.req.get(c)?.n||'Gracz'}
  get unread(){let n=this.req.size;for(const c in this.d.un)n+=this.d.un[c];return n}
  get frOn(){return Object.keys(this.d.fr).filter(c=>this.on.has(c)).length}
  // ---- kto jest online
  tick(){this.bind();const T=now(),s=JSON.stringify(this.pub());if(this.up&&s!==this.seen_){this.seen_=s;if(this.web)this.hub.tell();else{const p=this.pub();this.g.net.L.put({sc:p&&!p.h?p.c:null,sh:p?.h?p.c:null,ss:p?p.s:null})}}
    if(!this.up)return;if(!this.web)this.room();else if(T-this.lt>(this.view?8000:40000)){this.lt=T;this.view?this.load():this.friends()}
    for(const[id,m]of this.out){if(T-m.t<5000)continue;if(m.tries>=2){this.out.delete(id);m.fail?.();continue}m.tries++;m.t=T;this.post(m.p,m.d)}
    for(const[c,l]of this.rate)if(T-l[l.length-1]>12e4)this.rate.delete(c)}
  // w Claude lista jest tym, kto ma otwartą grę
  room(){const L=this.g.net.L,N=new Map(),A=[];for(const q of L.peers.values()){const d=q.d;if(!d||q.mine)continue;const c=typeof(d.sc||d.sh)==='string'?code10(d.sc||d.sh):'',n=clean(d.n,14)||'Gracz';if(c.length!==10){A.push({p:q.id,n,s:'',c:''});continue}if(d.sh&&!this.friend(c))continue;const r={p:q.id,n,s:String(d.ss||'').slice(0,8),c};N.set(c,r);A.push(r)}const k=A.map(r=>r.p+r.n+r.s).join();if(k!==this.rk){this.rk=k;this.on=N;this.list=A;this.total=A.length;this.dirty=1;this.back()}}
  rowOf([p,n,s,c]){c=code10(c);return c.length===10&&c!==this.code?{p:String(p).slice(0,40),n:clean(n,14)||'Gracz',s:String(s||'').slice(0,8),c}:null}
  async load(){const h=this.hub,A=[];let t=0;for(let o=0;o<300;o+=60){const r=await h.ask({q:o});if(!r||!Array.isArray(r.l))break;t=r.t|0;for(const x of r.l)if(Array.isArray(x)){const q=this.rowOf(x);if(q)A.push(q)}if(o+60>=t)break}this.list=A;this.total=t;for(const q of A)this.on.set(q.c,q);await this.friends(1);this.dirty=1}
  async friends(all){const F=[...new Set([...Object.keys(this.d.fr),...Object.keys(this.d.msg).slice(0,40)])].slice(0,120);const r=F.length?await this.hub?.ask({f:F}):{r:[]};if(!r||!Array.isArray(r.r))return;const N=new Set();for(const x of r.r)if(Array.isArray(x)){const q=this.rowOf(x);if(q){this.on.set(q.c,q);N.add(q.c)}}for(const c of[...this.on.keys()])if(!N.has(c)&&(!all||!this.list.some(q=>q.c===c)))this.on.delete(c);for(const c of N){const f=this.d.fr[c];if(f)f.s=now()}this.dirty=1;this.back()}
  async find(c){if(this.on.has(c))return this.on.get(c);if(!this.web||!this.up)return null;const r=await this.hub.ask({f:[c]}),q=r?.r?.[0]&&this.rowOf(r.r[0]);if(q){this.on.set(c,q);return q}return null}
  // ---- szyfrowanie
  async key(c){let k=this.keys.get(c);if(k)return k;const p=this.d.fr[c]?.k||this.d.msg[c]?.k||this.tmp?.get(c);if(!p)return null;const u=un(p);if(await hash(u)!==c)return null;k=await S().deriveKey({name:'ECDH',public:await S().importKey('raw',u,{name:'ECDH',namedCurve:'P-256'},false,[])},this.priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);this.keys.set(c,k);return k}
  learn(c,k){(this.tmp??=new Map()).set(c,k);if(this.tmp.size>400)this.tmp.delete(this.tmp.keys().next().value);for(const o of[this.d.fr[c],this.d.msg[c]])if(o&&!o.k){o.k=k;this.save()}}
  // pierwszy kontakt: prosimy o klucz i sprawdzamy, czy pasuje do kodu z listy
  async meet(c){const k=await this.key(c);if(k)return k;const q=await this.find(c);if(!q)return null;this.hi??=new Map();this.post(q.p,{h:1,k:this.pk});return new Promise(ok=>{const L=this.hi.get(c)||[];L.push(ok);this.hi.set(c,L);setTimeout(()=>{const l=this.hi.get(c);if(l?.includes(ok)){this.hi.set(c,l.filter(f=>f!==ok));ok(null)}},6000)})}
  post(p,d){if(this.web)this.hub?.to(p,{dm:d});else{const L=this.g.net.L;(this.rq_??=[]).push([p,d]);this.pump(L)}}
  // w kanale strony wiadomość jest częścią obecności, więc idzie jedna naraz przez półtorej sekundy
  pump(L){if(this.pT||!this.rq_?.length)return;const[p,d]=this.rq_.shift();this.sq=(this.sq||now()%1e9|0)+1;L.put({dm:[p,this.sq,d]});this.pT=setTimeout(()=>{this.pT=0;if(this.rq_.length)this.pump(L);else L.put({dm:null})},1500)}
  async seal(c,o){const k=await this.key(c),i=globalThis.crypto.getRandomValues(new Uint8Array(12)),x=await S().encrypt({name:'AES-GCM',iv:i},k,TE.encode(JSON.stringify({...o,f:this.code,n:this.g.set.nick})));return{k:this.pk,i:b64(i),c:b64(x)}}
  // wysłanie czegokolwiek do osoby o danym kodzie; ack = czekamy na potwierdzenie
  async tell(c,o,ack){const q=await this.find(c);if(!q||!await this.meet(c))return false;const d=await this.seal(c,o);this.post(q.p,d);if(ack)return new Promise(ok=>{this.out.set(o.id,{p:q.p,d,t:now(),tries:0,c,done:()=>ok(true),fail:()=>ok(false)})});return true}
  // ---- odbiór: wszystko tutaj pochodzi od obcych, więc sprawdzamy każdy kawałek
  async raw(p,d,sq){if(this.ok!==1||!d||typeof d!=='object')return;if(sq!==undefined){const l=this.ls??=new Map();if(l.get(p)===sq)return;l.set(p,sq)}
    if(typeof d.k!=='string'||d.k.length!==88)return;let u;try{u=un(d.k)}catch(e){return}if(u.length!==65)return;const c=await hash(u);if(c===this.code||this.blocked(c)||!this.pace(c))return;
    if(d.h){this.learn(c,d.k);if(d.h===1&&this.may(c,1))this.post(p,{h:2,k:this.pk});const l=this.hi?.get(c);if(l){this.hi.delete(c);const k=await this.key(c);for(const f of l)f(k)}return}
    if(typeof d.c!=='string'||d.c.length>4000)return;this.learn(c,d.k);let m;try{const k=await this.key(c);m=JSON.parse(TD.decode(await S().decrypt({name:'AES-GCM',iv:un(d.i)},k,un(d.c))))}catch(e){return}if(m?.f!==c)return;
    const n=clean(m.n,14)||'Gracz',f=this.d.fr[c],q=this.on.get(c);this.on.set(c,{p,n,s:q?.s||'',c});if(f&&f.n!==n){f.n=n;this.save()}
    if(m.t==='a'){const o=this.out.get(m.id);if(o&&o.c===c){this.out.delete(m.id);o.done()}return}
    const id=String(m.id||'').slice(0,24),ack=()=>id&&this.tell(c,{t:'a',id});
    if(m.t==='m'){if(!this.may(c))return;const x=clean(m.x);if(!x||!id)return;const l=this.d.msg[c]?.l||[];if(l.some(y=>y[4]===id)){ack();return}
      // obcy może napisać trzy razy, zanim dostanie odpowiedź
      if(!f&&!l.some(y=>y[1])&&l.length>=3)return;this.add(c,n,[now(),0,x,1,id]);ack();const op=this.view===c&&!document.hidden;if(!op){this.d.un[c]=(this.d.un[c]||0)+1;this.save();this.ping(n+': '+x.slice(0,70))}}
    else if(m.t==='fr'){if(!this.may(c,1))return;ack();if(f){this.tell(c,{t:'fa',id:this.nid()});return}if(this.d.ask[c]){this.befriend(c,n);this.tell(c,{t:'fa',id:this.nid()});return}if(this.req.size<30&&!this.req.has(c)){this.req.set(c,{n});this.ping(n+' chce dodać Cię do znajomych')}}
    else if(m.t==='fa'){ack();if(this.d.ask[c]){this.befriend(c,n);this.ping(n+' jest teraz Twoim znajomym')}}
    else if(m.t==='inv'&&f){ack();this.inv={c,n,r:String(m.r||'').slice(0,60),t:now()};this.ping(n+' zaprasza Cię do gry')}
    this.dirty=1}
  // kto może pisać: 2 = wszyscy, 1 = znajomi (obcy może tylko poprosić o dodanie), 0 = nikt; na odpowiedź osoby, do której sam piszę, zawsze czekam
  may(c,hi){const w=this.d.who;return!!this.d.fr[c]||!!this.d.ask[c]||!!this.d.msg[c]?.l.some(y=>y[1])||w===2||!!hi&&(w>0||!!this.hi?.has(c))}
  // najwyżej dwadzieścia paczek na minutę od jednej osoby
  pace(c){const T=now(),l=(this.rate.get(c)||[]).filter(t=>T-t<6e4);if(l.length>=(this.d.fr[c]?60:20))return false;l.push(T);this.rate.set(c,l);if(this.rate.size>2000)this.rate.clear();return true}
  ping(t){this.dirty=1;const g=this.g;if(g.state==='play'&&!this.d.not)return;g.ui?.toast(t);if(g.audio?.on)g.audio.chime?.(1)}
  // ---- to, co robi gracz
  nid(){return now().toString(36)+Math.random().toString(36).slice(2,7)}
  add(c,n,m){const M=this.d.msg,q=M[c]??={n,l:[],k:this.d.fr[c]?.k||this.tmp?.get(c)||null};if(n)q.n=n;q.l.push(m);if(q.l.length>MAXM)q.l.shift();q.t=m[0];const L=Object.keys(M);if(L.length>MAXC){const o=L.sort((a,b)=>(M[a].t||0)-(M[b].t||0))[0];delete M[o];delete this.d.un[o]}this.save();this.dirty=1}
  async write(c,t){const x=clean(t);if(!x)return'';const T=now();this.my=(this.my||[]).filter(k=>T-k<1e4);if(this.my.length>=6)return'Za dużo wiadomości naraz. Odczekaj chwilę';this.my.push(T);const l=this.d.msg[c]?.l||[];if(!this.d.fr[c]&&!l.some(y=>!y[1])&&l.length>=3)return'Poczekaj, aż ta osoba odpisze';const m=[T,1,x,0,this.nid()];this.add(c,this.name(c),m);this.send_(c,m);return''}
  // stan: 0 = w drodze, 1 = dostarczona, 2 = czeka, aż ktoś wróci
  async send_(c,m){if(m.w)return;Object.defineProperty(m,'w',{value:1,configurable:true});const r=await this.tell(c,{t:'m',x:m[2],id:m[4]},1);delete m.w;m[3]=r?1:2;this.save();this.dirty=1;if(r)setTimeout(()=>this.back(),60)}
  // gdy ktoś wrócił, dostaje to, co na niego czekało
  back(){for(const c in this.d.msg)if(this.on.has(c)&&!this.blocked(c))for(const m of this.d.msg[c].l)if(m[1]&&m[3]!==1&&now()-m[0]>4000&&!m.w&&now()-m[0]<12096e5){this.send_(c,m);break}for(const c in this.d.ask)if(this.on.has(c)&&now()-(this.d.ask[c].l||0)>12e4){this.d.ask[c].l=now();this.save();this.tell(c,{t:'fr',id:this.nid()})}}
  befriend(c,n){if(Object.keys(this.d.fr).length>=MAXF){this.g.ui.toast('Lista znajomych jest pełna');return}this.d.fr[c]={n:clean(n,14),k:this.tmp?.get(c)||this.d.msg[c]?.k||null,t:now()};delete this.d.ask[c];this.req.delete(c);this.save();this.dirty=1}
  invite(c){if(c===this.code||this.d.fr[c])return;if(this.req.has(c)){this.accept(c);return}this.d.blk=this.d.blk.filter(k=>k!==c);this.d.ask[c]={n:this.name(c),t:now(),l:now()};this.save();this.dirty=1;this.tell(c,{t:'fr',id:this.nid()})}
  accept(c){const q=this.req.get(c);if(!q)return;this.befriend(c,q.n);this.tell(c,{t:'fa',id:this.nid()})}
  refuse(c){this.req.delete(c);this.dirty=1}
  unfriend(c){delete this.d.fr[c];delete this.d.ask[c];this.save();this.dirty=1}
  block(c){this.unfriend(c);this.req.delete(c);delete this.d.msg[c];delete this.d.un[c];if(!this.blocked(c))this.d.blk.unshift(c);this.d.bn={...(this.d.bn||{}),[c]:this.name(c)};if(this.d.blk.length>300)this.d.blk.pop();this.save();this.dirty=1}
  unblock(c){this.d.blk=this.d.blk.filter(k=>k!==c);if(this.d.bn)delete this.d.bn[c];this.save();this.dirty=1}
  forget(c){delete this.d.msg[c];delete this.d.un[c];this.save();this.dirty=1}
  read(c){if(this.d.un[c]){delete this.d.un[c];this.save();this.dirty=1}}
  // zaproszenie do gry: na stronie kod poczekalni, w Claude numer gospodarza
  async call(c){const N=this.g.net;this.sent=false;if(!this.d.fr[c])return'';if(!N.lobby||!N.hosting)await N.create();const r=this.web?N.L.rtc?.code:N.L.me;if(!r)return'Nie udało się założyć poczekalni';const ok=this.sent=await this.tell(c,{t:'inv',r,id:this.nid()},1);return ok?'Zaproszenie wysłane':'Ta osoba nie odpowiada'}
  join(){const i=this.inv,N=this.g.net;this.inv=null;this.dirty=1;if(!i)return;N.open();if(this.web)N.byCode(i.r);else if(N.L.peers.has(i.r))N.joinTo(i.r);else this.g.ui.toast('Tej poczekalni już nie ma')}
}
