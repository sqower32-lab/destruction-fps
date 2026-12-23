// Łącze między graczami: kanał `room` tej strony. Wszystko idzie przez „obecność”, bo tę może wysyłać każdy zaproszony gracz.
// Obecność to zawsze pełny, najnowszy stan, więc ważne zdarzenia czekają w kolejce z numerami, dopóki druga strona ich nie potwierdzi.
const enc=new TextEncoder(),size=o=>enc.encode(JSON.stringify(o)).length,LIM=2500;
import {Rtc,canRtc} from './rtc.js';
export const NETV=3;   // wersja języka, którym mówią do siebie obie gry
export class Link{
  constructor(){this.room=null;this.st='wait';this.peers=new Map();this.me=null;this.out=[];this.seq=1;this.need=new Set();this.live=false;this.pr={};this.onEv=this.onSnap=this.onList=this.onGone=()=>{}}
  // st: wait = łączę, on = działa, off = ten widok nie potrafi się połączyć
  async open(){try{const c=window.claude;let r;if(canRtc())r=this.rtc=new Rtc();else{if(!c?.use){this.set('off');return}r=await c.use('room')}if(!r){this.set('off');return}this.room=r;const bad=()=>{this.set('off');this.room=null};
      r.onPeers(c=>this.heard(c),bad);r.onConnection(ok=>{this.live=ok;clearTimeout(this.dt);if(ok)this.set('on');else this.dt=setTimeout(()=>this.st==='on'&&this.set('wait'),2500)},bad)}catch(e){this.set('off')}}
  set(s){if(this.st===s)return;this.st=s;if(s==='on'&&Object.keys(this.pr).length)this.put(this.pr);this.onList()}
  put(o){Object.assign(this.pr,o);for(const k in this.pr)if(this.pr[k]===null)delete this.pr[k];try{this.room?.presence(o)?.catch?.(e=>{this.err=e?.code||String(e)})}catch(e){this.err=String(e)}}
  heard(c){let ch=false;const self=this.me?null:(c.peers||[]).find(p=>p.sameTab);if(self){this.me=self.peer;ch=true}for(const p of[...c.joined,...c.updated]){if(p.kind!=='viewer')continue;const d=p.presence||{};if(p.sameTab){if(this.me!==p.peer){this.me=p.peer;ch=true}continue}
      let q=this.peers.get(p.peer);if(!q){q={id:p.peer,seen:0,ack:0,off:null,t0:0,rx:0,mine:p.isMe};this.peers.set(p.peer,q);ch=true}if(d.v!==NETV)continue;const old=q.d;q.d=d;
      if(!old||old.n!==d.n||JSON.stringify(old.g)!==JSON.stringify(d.g)||JSON.stringify(old.j)!==JSON.stringify(d.j))ch=true;
      if(d.a&&this.me){const a=d.a[this.me];if(a>q.ack)q.ack=a}
      const k=d.k;if(Array.isArray(k)&&k.length>1&&this.want(q.id)){const f=k[0]|0;for(let i=1;i<k.length;i++){const n=f+i-1;if(n<=q.seen)continue;q.seen=n;this.onEv(q,k[i])}}
      const s=d.s;if(Array.isArray(s)&&s[0]!==q.t0){const now=performance.now(),o=now-s[0];q.rx=now;q.jit=(q.jit??30)+(Math.min(400,Math.abs(o-(q.lo??o)))-(q.jit??30))*.06;q.lo=o;q.off=q.off===null||o<q.off?o:q.off+(o-q.off)*.004;q.t0=s[0];this.onSnap(q,s)}}
    for(const p of c.left)if(this.peers.delete(p.peer)){this.need.delete(p.peer);ch=true;this.onGone(p.peer)}if(ch)this.onList()}
  want(){return true}
  // ważne zdarzenie: dojdzie na pewno i w kolejności
  send(e){if(!this.need.size)return;this.out.push([this.seq++,e,size(e)+1])}
  // kolejka od najstarszego niepotwierdzonego; kto dołączył później, dostaje zdarzenia od chwili dołączenia
  flush(extra){let lo=Infinity;for(const id of this.need)lo=Math.min(lo,this.peers.get(id)?.ack??0);if(!this.need.size)this.out.length=0;while(this.out.length&&this.out[0][0]<=lo)this.out.shift();
    const o={...extra};
    const a={};for(const id of this.need){const q=this.peers.get(id);if(q)a[id]=q.seen}if(JSON.stringify(a)!==this.aj){this.aj=JSON.stringify(a);o.a=this.need.size?a:null}
    // kanał strony odrzuca cały stan większy niż 4096 B, więc zdarzenia dostają tylko to, co zostało
    if(this.out.length){const L=this.rtc?5000:Math.min(LIM,4000-size({...this.pr,...o,k:0})),k=[this.out[0][0]];let b=0;for(const[,e,n]of this.out){if(b+n>L&&k.length>1)break;k.push(e);b+=n}o.k=k}else if(this.pr.k)o.k=null;if(Object.keys(o).length)this.put(o)}
  add(id){this.need.add(id);const q=this.peers.get(id);if(q)q.ack=Math.max(q.ack,this.out.length?this.out[0][0]-1:this.seq-1)}
  // czas u drugiego gracza przeliczony na nasz zegar
  clock(q){return performance.now()-(q.off||0)}
}
