// Pogoda na powierzchniach: ulewa zostawia mokrą ziemię i kałuże, śnieżyca śnieg, a burza piaskowa pył. Narasta w trakcie i schodzi po kilkudziesięciu sekundach.
// Liczy się tylko w shaderze (render.js: COVER i gałąź uWet), więc bez pogody nic nie kosztuje.
import {U} from './render.js';
import {CI} from './cinesh.js';
import {clamp,rnd} from './util.js';
import {A} from './assets.js';
import {L} from './config.js';
const step=(v,on,up,dn,dt)=>clamp(v+(on>.25?up*on:-dn)*dt);
export class Cover{
  constructor(g){this.g=g;const m=g.w.map;this.b=m.wet?1:0;this.off=!!(m.space||m.suit||m.room);this.reset()}
  reset(w=0,s=0,d=0){this.w=w;this.s=s;this.d=d;this.put()}
  // w = wilgoć, s = śnieg, d = pył
  update(dt,play){if(this.off)return;const e=this.g.ev;if(!e)return;this.storm(dt,play,e);const k=e.wk,t=e.wt,{w,s,d}=this;this.w=step(w,t==='rain'?k:0,1/9,1/75,dt);this.s=step(s,t==='snow'?k:0,1/16,1/60,dt);this.d=step(d,t==='sand'?k:0,1/14,1/80,dt);
    // topniejący śnieg i deszcz: najpierw woda, a pył spłukuje deszcz
    if(t==='rain'&&k>.25){this.d=clamp(this.d-dt*.12);this.s=clamp(this.s-dt*.05)}if(s>0&&this.s<s&&t!=='snow')this.w=Math.max(this.w,Math.min(.55,this.s*1.6));if(this.w!==w||this.s!==s||this.d!==d)this.put()}
  // pora „Burza”: szum ulewy albo wiatru, a co kilkanaście sekund daleka błyskawica bez szkód
  storm(dt,play,e){const on=play&&e.base&&!e.perm?e.base:'';if(on!==this.sn){const a=this.g.audio;if(on||this.sn)a.weather?.(on?(on==='rain'?.9:.7):0,on==='rain'?'rain':'wind');this.sn=on;this.lt=rnd(4,9)}if(on!=='rain')return;if((this.th=(this.th||0)-dt)<=0&&this.thp){const p=this.g.pl.p.clone();p.x+=rnd(-80,80);p.y+=34;p.z+=rnd(-80,80);this.g.w.audio?.explosion(p,'x');this.thp=0}if((this.lt-=dt)<=0){this.lt=rnd(8,19);e.zap=rnd(.55,1);this.th=rnd(.5,2.2);this.thp=1}}
  // tekstury śniegu i piasku dochodzą w tle; bez kompresji ich wgranie zatrzymałoby obraz, więc wtedy zostaje sam kolor
  tex(n,k){const c=U.uCov.value,q=A.has?.has(L[n]);if(q)c[k]=1;else{c[k]=0;if(A.pack&&!this['l'+n]){this['l'+n]=1;A.need([n]).then(()=>{c[k]=1}).catch(()=>{})}}}
  put(){this.g.audio.cv=this;if(this.s>0)this.tex('snow','z');if(this.d>0)this.tex('sand','w');const c=U.uCov.value;c.x=this.s;c.y=this.d;if(!CI.on||!this.g.rend.cine?.full)U.uWet.value=Math.max(this.b,this.w)}
}
