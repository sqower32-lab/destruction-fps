// Nagroda za głowę: kto ma najdłuższą serię, tego widać na mapie, a za jego zabicie są dodatkowe punkty i monety.
import {ic} from './icons.js';
export const MIN=5,PTS=250,COINS=60;
export class Bounty{
  constructor(a){this.a=a;this.g=a.g;this.t=null;this.k=0}
  get on(){const a=this.a;return!a.noks&&!a.br&&!a.zom&&a.mode!=='duel'&&!a.done}
  // v zginął, k go zabił
  killed(v,k){if(!this.on)return;const g=this.g,t=this.t;if(t&&v===t){this.t=null;if(k&&k!==v&&(this.a.ffa||k.team!==v.team)){k.pts+=PTS;if(k.me){g.tricks.pts+=PTS;g.tricks.show(PTS,['Nagroda za głowę'],0,'',1);g.earn(COINS,'head');g.audio.chime(1)}else g.ui.toast(v.me?`${k.name} zgarnia nagrodę za Twoją głowę`:`${k.name} zgarnia nagrodę za głowę: ${v.name}`)}}
    if(!this.t&&k&&k!==v&&(k.str||0)>=MIN){this.t=k;this.k=0;if(k.me){g.ui.banner('Jesteś poszukiwany','Wrogowie widzą Cię na mapie');g.audio.alarm?.()}else if(this.a.ffa||k.team!==g.pl.team){g.ui.toast(`Nagroda za głowę: ${k.name}, seria ${k.str}`);g.audio.say?.('Nowy cel na mapie')}}}
  // miejsce poszukiwanego
  pos(){const t=this.t;return!t?null:t.me?this.g.pl.alive?this.g.pl.p:null:t.e?.alive?t.e.p:null}
  foe(){const t=this.t;return!!t&&!t.me&&(this.a.ffa||t.team!==this.g.pl.team)}
  // boty chętniej ruszają na poszukiwanego gracza
  hot(x){const t=this.t;return!!t&&(t.me?x===this.g.pl:x.prof===t)}
  map(x,dot,k,S){const p=this.pos();if(!p||this.t.me||!this.foe())return;const T=this.g.w.time,r=5.6+1.4*Math.sin(T*6);dot(p,'#ffd21f',0,r)}
  hud(){const s=this.on&&this.t&&this.pos()?(this.t.me?'me':this.foe()?'foe':'al')+(this.t.me?'':this.t.name)+(this.t.str||0):'';if(this.s===s)return;this.s=s;let e=document.getElementById('bnt');if(!e){e=document.createElement('div');e.id='bnt';document.getElementById('hint').after(e)}e.hidden=!s;if(s){e.className=this.t.me?'me':this.foe()?'foe':'al';e.innerHTML=ic('skull');const b=document.createElement('b');b.textContent=this.t.me?'Za Twoją głowę jest nagroda':this.t.name;const q=document.createElement('span');q.textContent=this.foe()?`+${PTS} pkt, ${COINS} monet`:`seria ${this.t.str||0}`;e.append(b,q)}}
  end(){this.t=null;this.s='';const e=document.getElementById('bnt');if(e)e.hidden=true}
}
