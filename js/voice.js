// Rozmowa z drużyną w grze przez link: dźwięk idzie prosto między przeglądarkami i nigdzie się nie zapisuje.
// Mikrofon jest wyłączony, dopóki gracz sam go nie włączy na ekranie „Graj z kolegą”.
import {clamp} from './util.js';
const $=i=>document.getElementById(i);
export class Voice{
  constructor(N){this.N=N;this.g=N.g;this.m=0;this.st=null;this.key=0;this.out=new Map();this.inn=new Map();this.said={};this.err='';const typ=e=>/^(INPUT|TEXTAREA)$/.test(e.target?.tagName||''),me=e=>e.code===this.g.in?.keys.cur('KeyK');
    addEventListener('keydown',e=>{if(!typ(e)&&me(e))this.key=1});addEventListener('keyup',e=>{if(me(e))this.key=0});addEventListener('blur',()=>{this.key=0});setInterval(()=>this.tick(),200)}
  get can(){return!!this.N.L.rtc&&!!navigator.mediaDevices?.getUserMedia}
  // 0 = wyłączony, 1 = pod klawiszem, 2 = cały czas
  async set(k){this.err='';if(k&&!this.st)try{this.st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){this.err=e?.name==='NotFoundError'?'Nie widzę żadnego mikrofonu':'Przeglądarka nie pozwoliła użyć mikrofonu. Zezwól na niego przy adresie strony';k=0}
    if(!k&&this.st){for(const t of this.st.getTracks())t.stop();this.st=null;for(const c of this.out.values())c.c.close();this.out.clear()}this.m=k;this.tick();this.N.view?.()}
  // kto mnie słyszy: w menu i trybach każdy na każdego wszyscy, w meczu tylko drużyna
  mate(id){const N=this.N;if(!N.on||!N.ready||['ffa','duel'].includes(N.cfg?.m))return true;const p=Object.values(N.pf||{}).find(p=>p.w===id&&p.hu);return p?p.team===0:false}
  near(id){const N=this.N;return N.hosting?N.guests.has(id):!!N.hostOf&&(id===N.hostOf||N.L.peers.get(id)?.d?.j?.h===N.hostOf)}
  hook(p){if(p.dfpsV)return;p.dfpsV=1;p.on('call',c=>{const id=String(c.metadata?.i||'').slice(0,16);if(!this.N.L.peers.has(id)){c.close();return}c.answer();c.on('stream',s=>this.play(id,s,c));c.on('close',()=>this.drop(id,c));c.on('error',()=>this.drop(id,c))})}
  play(id,s,c){this.drop(id);const a=new Audio();a.srcObject=s;a.autoplay=true;a.play?.().catch(()=>{});let an=null;try{const X=this.ctx??=new(window.AudioContext||window.webkitAudioContext)();X.resume?.();an=X.createAnalyser();an.fftSize=512;X.createMediaStreamSource(s).connect(an)}catch(e){}this.inn.set(id,{a,an,c,b:new Uint8Array(512)})}
  drop(id,c){const q=this.inn.get(id);if(!q||c&&q.c!==c)return;q.a.srcObject=null;this.inn.delete(id)}
  talks(id){return performance.now()-(this.said[id]||-1e9)<450}
  tick(){const N=this.N,L=N.L,p=L.rtc?.peer,on=!!p&&!p.destroyed&&!!p.open;if(on)this.hook(p);const pk=on&&N.lobby?p.id:null;if((L.pr.pk||null)!==pk)L.put({pk});
    if(!N.lobby){if(this.m)this.set(0);for(const id of[...this.inn.keys()])this.drop(id);return}
    const live=this.live=!!this.st&&(this.m===2||this.m===1&&!!this.key);if(this.st)for(const t of this.st.getAudioTracks())t.enabled=live;
    if(this.st&&on)for(const q of L.peers.values()){const k=q.d?.pk,o=this.out.get(q.id);if(!k||!this.near(q.id)){if(o){o.c.close();this.out.delete(q.id)}continue}if(o&&o.k===k)continue;o?.c.close();const c=p.call(k,this.st,{metadata:{i:L.me}});if(!c)continue;const n={c,k};this.out.set(q.id,n);const off=()=>{if(this.out.get(q.id)===n)this.out.delete(q.id)};c.on('close',off);c.on('error',off)}
    const v=clamp(this.g.set.master??.8);for(const[id,q]of this.inn){const ok=this.mate(id);q.a.muted=!ok;q.a.volume=v;if(!q.an||!ok)continue;q.an.getByteTimeDomainData(q.b);let m=0;for(const x of q.b)m=Math.max(m,Math.abs(x-128));if(m>7)this.said[id]=performance.now()}
    const e=$('mic');if(e){const s=this.st&&this.g.state==='play'?live?'on':'off':'';if(e.className!==s)e.className=s}}
}
