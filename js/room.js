// Łącze między graczami: kanał `room` tej strony. Wszystko idzie przez „obecność”, bo tę może wysyłać każdy zaproszony gracz.
// Obecność to zawsze pełny, najnowszy stan, więc ważne zdarzenia czekają w kolejce z numerami, dopóki druga strona ich nie potwierdzi.
const enc=new TextEncoder(),size=o=>enc.encode(JSON.stringify(o)).length,LIM=2500;
import {Rtc,canRtc} from './rtc.js';
export const NETV=31;   // wersja języka, którym mówią do siebie obie gry
export class Link{
  constructor(){this.room=null;this.st='wait';this.peers=new Map();this.me=null;this.out=[];this.seq=1;this.need=new Set();this.by_=new Map();this.live=false;this.pr={};this.onEv=this.onSnap=this.onList=this.onGone=()=>{}}
  // st: wait = łączę, on = działa, off = ten widok nie potrafi się połączyć
  async open(){try{const c=window.claude;let r;if(canRtc())r=this.rtc=new Rtc();else{if(!c?.use){this.set('off');return}r=await c.use('room')}if(!r){this.set('off');return}this.room=r;const bad=()=>{this.set('off');this.room=null};
      r.onPeers(c=>this.heard(c),bad);r.onConnection(ok=>{this.live=ok;clearTimeout(this.dt);if(ok)this.set('on');else this.dt=setTimeout(()=>this.st==='on'&&this.set('wait'),2500)},bad)}catch(e){this.set('off')}}
  set(s){if(this.st===s)return;this.st=s;if(s==='on'&&Object.keys(this.pr).length)this.put(this.pr);this.onList()}
  put(o){Object.assign(this.pr,o);for(const k in this.pr)if(this.pr[k]===null)delete this.pr[k];try{this.room?.presence(o)?.catch?.(e=>{this.err=e?.code||String(e)})}catch(e){this.err=String(e)}}
  heard(c){let ch=false;const self=this.me?null:(c.peers||[]).find(p=>p.sameTab);if(self){this.me=self.peer;ch=true}for(const p of[...c.joined,...c.updated]){if(p.kind!=='viewer')continue;const d=p.presence||{};if(p.sameTab){if(this.me!==p.peer){this.me=p.peer;ch=true}continue}
      if(Array.isArray(d.dm))this.onDm?.(p.peer,d.dm);
      let q=this.peers.get(p.peer);if(!q&&this.by_.get(p.peer)>performance.now()-3000)continue;if(!q){q={id:p.peer,seen:0,ack:0,off:null,t0:0,rx:0,mine:p.isMe};this.peers.set(p.peer,q);ch=true}if(d.v!==NETV){if(d.v)this.old=1;continue}const old=q.d;q.d=d;q.hb=performance.now();if(d.ct)this.onChat?.(q,d.ct);
      if(!old||old.n!==d.n||JSON.stringify(old.g)!==JSON.stringify(d.g)||JSON.stringify(old.j)!==JSON.stringify(d.j))ch=true;
      if(d.a&&this.me){const a=d.a[this.me];if(a>q.ack)q.ack=a}
      for(const k of[d.k,d.K])if(Array.isArray(k)&&k.length>1&&this.want(q.id)){const f=k[0]|0;if(k===d.K&&f>q.seen+1)continue;for(let i=1;i<k.length;i++){const n=f+i-1;if(n<=q.seen)continue;q.seen=n;this.onEv(q,k[i])}}
      const s=d.s;if(Array.isArray(s)&&s[0]!==q.t0){const now=performance.now(),o=now-s[0];q.rx=now;q.jit=(q.jit??30)+(Math.min(400,Math.abs(o-(q.lo??o)))-(q.jit??30))*.06;q.lo=o;q.off=q.off===null||o<q.off?o:q.off+(o-q.off)*.004;q.t0=s[0];this.onSnap(q,s)}}
    for(const p of c.left)if(this.peers.delete(p.peer)){this.by_.set(p.peer,performance.now());this.need.delete(p.peer);ch=true;this.onGone(p.peer)}if(ch)this.onList()}
  want(){return true}
  // ważne zdarzenie: dojdzie na pewno i w kolejności
  send(e){if(!this.need.size)return;this.out.push([this.seq++,e,size(e)+1])}
  // kolejka od najstarszego niepotwierdzonego; kto dołączył później, dostaje zdarzenia od chwili dołączenia
  flush(extra){let lo=Infinity,hi=Infinity;const T=performance.now();for(const id of this.need){const q=this.peers.get(id),a=q?.ack??0;if(q&&(a!==q.a_||a>=this.seq-1)){q.a_=a;q.aT=T}lo=Math.min(lo,a);if(q&&T-(q.aT??T)<600)hi=Math.min(hi,a)}if(!this.need.size)this.out.length=0;while(this.out.length&&this.out[0][0]<=lo)this.out.shift();
    const o={...extra};
    const a={};for(const id of this.need){const q=this.peers.get(id);if(q)a[id]=q.seen}if(JSON.stringify(a)!==this.aj){this.aj=JSON.stringify(a);o.a=this.need.size?a:null}
    // kanał strony odrzuca cały stan większy niż 4096 B, więc zdarzenia dostają tylko to, co zostało
    if(this.out.length){const L=this.rtc?5000:Math.min(LIM,4000-size({...this.pr,...o,k:0})),seg=(i,L)=>{const k=[this.out[i][0]];let b=0;for(;i<this.out.length;i++){const[,e,n]=this.out[i];if(b+n>L&&k.length>1)break;k.push(e);b+=n}return k};
      // ktoś długo nie potwierdza (uśpiona karta, słabe łącze): reszta dostaje nowsze zdarzenia osobno i nie czeka na niego
      const j=hi<Infinity&&hi>lo?this.out.findIndex(x=>x[0]>hi):-1;o.k=seg(0,j>0?L*.35:L);if(j>0)o.K=seg(j,L*.6);else if(this.pr.K)o.K=null}else{if(this.pr.k)o.k=null;if(this.pr.K)o.K=null}if(Object.keys(o).length)this.put(o)}
  add(id){this.need.add(id);const q=this.peers.get(id);if(q)q.ack=Math.max(q.ack,this.out.length?this.out[0][0]-1:this.seq-1)}
  // czas u drugiego gracza przeliczony na nasz zegar
  clock(q){return performance.now()-(q.off||0)}
}
