// Połączenie poza claude.ai: przeglądarki łączą się bezpośrednio (WebRTC), a darmowy serwer PeerJS tylko je sobie przedstawia.
// Udaje kanał `room` strony, więc reszta gry nie wie, którędy idą dane. Gospodarz ma kod, goście łączą się z nim, a on przekazuje dane między nimi.
const PRE='dfps-',ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',rid=n=>Array.from({length:n},()=>ABC[Math.random()*ABC.length|0]).join('');
export const kod5=()=>rid(5),canRtc=()=>!window.claude?.use&&/^https?:$/.test(location.protocol)&&'RTCPeerConnection'in window;
// PeerJS otwiera kanał, który każdą zgubioną paczkę wysyła od nowa, więc przy gorszym łączu wszystko stoi po 1–2 sekundy.
// U nas liczy się tylko najnowszy stan, dlatego zgubionych nie powtarzamy.
const loose=()=>{const P=window.RTCPeerConnection?.prototype;if(!P||P.dfps)return;P.dfps=1;const f=P.createDataChannel;P.createDataChannel=function(l,o={}){return f.call(this,l,o.ordered===false?{...o,maxRetransmits:0}:o)}};
export const lib=()=>(loose(),window.Peer)?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('js/lib/peerjs.min.js',document.baseURI).href;s.onload=ok;s.onerror=()=>no(Error('lib'));document.head.append(s)});
export class Rtc{
  constructor(){this.me=rid(6);this.my={};this.v=0;this.dirty=0;this.last=0;this.C=new Map();this.P=new Map();this.H=[];this.ch={j:new Set([this.me]),u:new Set(),l:[]};this.P.set(this.me,this.mk(this.me,{}));this.code=null;this.peer=null;this.note='';this.busy=0;setInterval(()=>this.tick(),33);addEventListener('pagehide',()=>this.close())}
  mk(id,pr){return Object.freeze({peer:id,by:null,isMe:id===this.me,sameTab:id===this.me,kind:'viewer',guest:false,presence:pr,updatedAt:Date.now()})}
  // --- to samo, co daje kanał strony ---
  presence(o){const n={...this.my,...o};for(const k in n)if(n[k]===null)delete n[k];this.my=n;this.dirty=1;this.P.set(this.me,this.mk(this.me,n));return Promise.resolve()}
  peers(){return[...this.P.values()]}
  onPeers(h){this.H.push(h);setTimeout(()=>h({peers:this.peers(),joined:this.peers(),updated:[],left:[]}),0);return()=>{}}
  onConnection(h){setTimeout(()=>h(true),0);return()=>{}}
  // --- łączenie ---
  async start(id){await lib();this.close();return new Promise((ok,no)=>{const p=this.peer=new window.Peer(id,window.__PEER||undefined),t=setTimeout(()=>no(Error('timeout')),15000);p.on('open',()=>{clearTimeout(t);ok(p)});p.on('error',e=>{clearTimeout(t);if(e.type==='peer-unavailable')this.miss?.();no(e)});p.on('disconnected',()=>{if(!p.destroyed)setTimeout(()=>{try{p.reconnect()}catch(e){}},1500)})})}
  // c0 = stały kod gospodarza: po odświeżeniu strony serwer zwalnia go z opóźnieniem, więc próbujemy kilka razy, zanim weźmiemy inny
  async host(c0){for(let i=0;i<6;i++){const c=c0&&i<4?c0:rid(5);if(i&&i<4&&c0)await new Promise(r=>setTimeout(r,2200));try{const p=await this.start(PRE+c);this.code=c;this.isHost=true;p.on('connection',n=>this.wire(n));return c}catch(e){if(e.type!=='unavailable-id')throw e}}throw Error('id')}
  async join(c){c=String(c).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);const p=this.peer?.open&&!this.isHost&&!this.C.size?this.peer:await this.start(PRE+rid(12));this.isHost=false;return new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('timeout')),15000);this.miss=()=>{clearTimeout(t);no(Error('nokod'))};const n=p.connect(PRE+c,{reliable:false,serialization:'json'});this.wire(n,()=>{clearTimeout(t);this.code=c;ok()})})}
  // jedno połączenie: migawki bez powtórek, bo liczy się tylko najnowsza
  wire(n,up){const q={n,ids:new Set(),t:performance.now()};n.on('open',()=>{this.C.set(n.connectionId,q);this.last=0;for(const[id,p]of this.P)if(id!==this.me&&this.isHost)this.post(n,{i:id,v:this.vs?.[id]||1,d:p.presence});up?.()});n.on('data',m=>this.got(q,m));const off=()=>{if(!this.C.delete(n.connectionId))return;for(const id of q.ids)this.gone(id)};n.on('close',off);n.on('error',off);q.off=off}
  post(n,m){try{if(n.open&&(n.dataChannel?.bufferedAmount||0)<60000)n.send(m)}catch(e){}}
  got(q,m){q.t=performance.now();if(!m||typeof m!=='object')return;if(m.x){if(q.ids.has(m.x)||!this.isHost){this.gone(m.x)}return}const id=String(m.i||'').slice(0,16);if(!id||id===this.me||typeof m.d!=='object'||!m.d)return;(this.lt??={})[id]=q.t;const o=this.vs?.[id]||0,v=+m.v||0;if(v<=o)return;(this.vs??={})[id]=v;q.ids.add(id);const nw=!this.P.has(id);this.P.set(id,this.mk(id,m.d));(nw?this.ch.j:this.ch.u).add(id);if(this.isHost)for(const c of this.C.values())if(c!==q)this.post(c.n,{i:id,v:m.v,d:m.d})}
  gone(id){const p=this.P.get(id);if(!p||id===this.me)return;this.P.delete(id);if(this.vs)delete this.vs[id];this.ch.l.push(p);this.ch.j.delete(id);if(this.isHost)for(const c of this.C.values())this.post(c.n,{x:id})}
  tick(){const now=performance.now();
    // po uśpieniu karty najpierw odbieramy zaległe paczki, a dopiero potem szukamy tych, którzy zniknęli
    if(now-(this.tk||now)>2500){for(const c of this.C.values())c.t=now;for(const k in this.lt)this.lt[k]=now}this.tk=now;if(this.peer&&!this.peer.destroyed&&this.peer.disconnected&&this.isHost&&now-(this.rcT||0)>5000){this.rcT=now;try{this.peer.reconnect()}catch(e){}}
    if(!this.isHost&&this.C.size&&this.lt)for(const id of[...this.P.keys()])if(id!==this.me&&now-(this.lt[id]??now)>12000)this.gone(id);if(this.C.size&&(this.dirty||now-this.last>300)){this.dirty=0;this.last=now;const m={i:this.me,v:++this.v,d:this.my};for(const c of this.C.values())this.post(c.n,m)}
    for(const c of[...this.C.values()])if(now-c.t>9000){try{c.n.close()}catch(e){}c.off()}
    const h=this.ch;if(!h.j.size&&!h.u.size&&!h.l.length)return;this.ch={j:new Set(),u:new Set(),l:[]};const g=s=>[...s].map(i=>this.P.get(i)).filter(Boolean),c={peers:this.peers(),joined:g(h.j),updated:[...h.u].filter(i=>!h.j.has(i)).map(i=>this.P.get(i)).filter(Boolean),left:h.l};for(const f of this.H)f(c)}
  close(){for(const c of this.C.values()){try{this.post(c.n,{x:this.me});c.n.close()}catch(e){}}for(const id of[...this.P.keys()])this.gone(id);this.C.clear();this.code=null;try{this.peer?.destroy()}catch(e){}this.peer=null}
}
