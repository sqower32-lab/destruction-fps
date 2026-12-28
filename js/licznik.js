// Licznik w menu: ile osób ma teraz otwartą grę, ile było wejść i ile razem trwały rozgrywki.
// Na własnej stronie wejścia i minuty zbiera darmowa usługa Abacus, a obecność ogłaszamy przez publiczny serwer MQTT (sam losowy numer, bez nicku).
// Na claude.ai strona nie może łączyć się na zewnątrz, więc widać tylko osoby online z kanału `room`.
import {canRtc} from './rtc.js';
const NS='destruction-fps',API='https://abacus.jasoncameron.dev/',HUB='wss://broker.emqx.io:8084/mqtt',TOP=NS+'-sqower32/on/',$=i=>document.getElementById(i),enc=new TextEncoder(),dec=new TextDecoder();
const nr=v=>Math.round(v).toLocaleString('pl-PL').replace(/\u00a0/g,' ');
// --- najmniejszy klient MQTT 3.1.1: połącz, słuchaj, wysyłaj ---
const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]},pkt=(t,b)=>{const o=[t];let n=b.length;do{let d=n%128;n=n/128|0;o.push(n?d|128:d)}while(n);return new Uint8Array([...o,...b])};
class Hub{
  constructor(id,on,view){this.id=id;this.on=on;this.view=view;this.L=new Map();this.fail=0;this.open()}
  open(){let w;try{w=this.w=new WebSocket(HUB,'mqtt')}catch(e){return}w.binaryType='arraybuffer';let buf=new Uint8Array(0);
    // ostatnia wola: gdy karta zniknie, serwer sam ogłasza „0”
    w.onopen=()=>w.send(pkt(16,[...str('MQTT'),4,6,0,60,...str('dfps'+this.id),...str(TOP+this.id),...str('0')]));
    w.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;for(;;){if(buf.length<2)return;let n=0,k=1,m=1,x;do{if(k>=buf.length)return;x=buf[k++];n+=(x&127)*m;m*=128}while(x&128);if(buf.length<k+n)return;this.got(buf[0]>>4,buf.subarray(k,k+n));buf=buf.slice(k+n)}};
    w.onclose=()=>{clearInterval(this.ti);this.up=0;this.L.clear();this.on();if(++this.fail<6)setTimeout(()=>this.open(),4000*this.fail)};w.onerror=()=>{}}
  got(t,b){if(t===2){if(b[1])return;this.up=1;this.fail=0;this.w.send(pkt(130,[0,1,...str(TOP+'+'),0]));this.say();clearInterval(this.ti);this.ti=setInterval(()=>this.say(),20000)}
    else if(t===3){const n=b[0]<<8|b[1],id=dec.decode(b.subarray(2,2+n)).slice(TOP.length);if(!/^[a-z0-9]{6,16}$/.test(id)||id===this.id)return;const on=dec.decode(b.subarray(2+n))==='1',nw=on&&!this.L.has(id);if(on)this.L.set(id,Date.now());else this.L.delete(id);if(nw)this.say(1);this.on()}}
  // nowa osoba po chwili dowiaduje się o wszystkich; losowe opóźnienie, żeby nie odpowiadali wszyscy naraz
  say(soon){if(soon){this.q||=setTimeout(()=>{this.q=0;this.say()},200+Math.random()*1300);return}if(!this.up)return;const T=Date.now();if(!this.view)try{this.w.send(pkt(48,[...str(TOP+this.id),49]))}catch(e){}for(const[k,t]of this.L)if(T-t>100000)this.L.delete(k);this.on()}
  get n(){return this.up?this.L.size+(this.view?0:1):0}
}
export class Licznik{
  constructor(g,view){this.g=g;this.view=view;this.v=this.m=0;this.t=0;this.web=canRtc()&&!globalThis.__TEST;if(this.web){this.hub=new Hub(Array.from({length:10},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join(''),()=>this.draw(),view);this.enter()}setInterval(()=>this.tick(),1000);this.draw()}
  call(k,hit){return fetch(API+(hit?'hit/':'get/')+NS+'/'+k,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>Number.isFinite(j?.value)?j.value:0).catch(()=>0)}
  // odświeżenie strony w ciągu dziesięciu minut to nadal to samo wejście
  async enter(){let o=0;try{o=+localStorage.getItem('dfps-wej')||0}catch(e){}const nw=!this.view&&Date.now()-o>6e5;if(!this.view)try{localStorage.setItem('dfps-wej',Date.now())}catch(e){}this.v=await this.call('wejscia',nw);this.m=await this.call('minuty',0);this.draw()}
  tick(){const g=this.g;if(this.web&&g.state==='play'&&!document.hidden&&++this.t>=60){this.t=0;this.call('minuty',1).then(v=>{if(v)this.m=v;this.draw()})}if(!this.web&&g.state==='menu')this.draw()}
  get online(){if(this.web)return this.hub.n;const L=this.g.net?.L;return L?.st==='on'?L.peers.size+1:0}
  draw(){const n=this.online,h=this.m/60,V=this.view,o=[n||V&&this.hub?.up?`<span><b class="on">${n}</b> online</span>`:'',this.v||V?`<span><b>${nr(this.v)}</b> wejść</span>`:'',this.m||V?`<span><b>${h<10?h.toFixed(1).replace('.',','):nr(h)}</b> h grania</span>`:''].filter(Boolean).join('<i></i>');if(o===this.o)return;this.o=o;for(const i of['licz','licz2']){const e=$(i);if(e){e.innerHTML=o;e.hidden=!o}}}
}
