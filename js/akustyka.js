// Akustyka: stopniowe tłumienie przez ściany, pogłos rosnący z odległością, opóźnienie i dudnienie dalekich strzałów,
// ton silnika zależny od ruchu (Doppler), deszcz stłumiony pod dachem oraz osobne kroki i trafienia dla każdego podłoża.
import {Audio} from './audio.js';
import {march} from './gi.js';
import {clamp,rnd} from './util.js';
const P=Audio.prototype,{src:src0,shot:shot0,explosion:ex0,engine:eng0,step_:st0,weather:wx0,update:up0}=P,VS=343;
// ile dźwięku dochodzi: 1 = prosta droga, ~.2 = przez grubą ścianę; droga dookoła (górą, bokiem) przepuszcza więcej
export function openness(L,q,d,dx,dy,dz){
  const y=L.y+1.5,a=march(L.x,y,L.z,dx,dy,dz,d-.7);if(a<0)return 1;
  const b=march(q.x,q.y,q.z,-dx,-dy,-dz,d-.7),th=b<0?.2:clamp(d-a-b,.1,9);let n=0;const h=Math.hypot(dx,dz)||1,sx=-dz/h,sz=dx/h;
  for(const[u,s]of[[1.5,0],[0,1.4],[0,-1.4]]){const ox=L.x+sx*s,oy=y+u,oz=L.z+sz*s,ex=q.x-ox,ey=q.y+u*.6-oy,ez=q.z-oz,l=Math.hypot(ex,ey,ez)||1;if(march(ox,oy,oz,ex/l,ey/l,ez/l,l-.7)<0)n++}
  return Math.min(.82,n*.26+.30*Math.exp(-th*.9))}
const sky=(x,y,z)=>march(x,y,z,.03,1,.03,24)<0;
Object.assign(P,{
  src(pos,ref=6,occ=true,bus){if(!pos)return src0.call(this,pos,ref,occ,bus);
    const c=this.c,g=c.createGain(),fx=bus||(this.vp?this.vb:this.fx),L=this.pos,dx=pos.x-L.x,dy=pos.y-L.y-1.5,dz=pos.z-L.z,d=Math.hypot(dx,dy,dz);g._d=d;if(!(d<400)){g._v=0;return g}
    const o=occ&&d>1?openness(L,pos,d,dx/d,dy/d,dz/d):1,f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.min(clamp(17000/(1+d*.05),900,20000),o<1?520*Math.pow(26,o):20000);
    const v=ref/(ref+Math.max(0,d-1))*(o<1?.40+.55*o:1);g.gain.value=v;g._v=v;g._o=o;g._p=this.vp&&!bus?1:0;g.connect(f);let e=f;if(c.createStereoPanner){const p=c.createStereoPanner(),s=(dx*Math.cos(this.yaw||0)-dz*Math.sin(this.yaw||0))/(d||1);p.pan.value=clamp(s,-1,1)*.85*clamp(d/2)*(o<1?.75:1);f.connect(p);e=p}
    // blisko słychać głównie sam dźwięk, z daleka i zza ściany głównie odbicia
    const w=c.createGain();w.gain.value=(.45+.95*d/(d+20))*(o<1?1.2:1)*(bus===this.bg?.45:1);e.connect(fx);e.connect(w).connect(this.send);return g},
  // daleki dźwięk dochodzi z opóźnieniem, a pod gołym niebem toczy się po okolicy
  far(o,big){const d=o._d;if(!(d>34)||this.env.out<.35)return;const T=this.c.currentTime;if((this.faT||0)>T)return;this.faT=T+(big?.3:.14);
    this.cue(big?'far1':'far0',3,big?3.4:2,(r,q)=>{const k=big?1.7:1;r.n(q,{br:1,f:rnd(300,380),f2:60,d:big?2.8:1.5,g:1.1*k,a:.03});r.n(q,{type:'bandpass',f:rnd(620,820),q:.8,d:.16,g:.34*k});for(const t of big?[.24,.55,.95,1.5]:[.17,.38,.70])r.n(q,{br:1,f:rnd(320,460),f2:90,d:.42,g:rnd(.35,.6)*k*(1-t*.45),at:t+rnd(-.03,.03),a:.03})},o,{g:clamp((d-26)/46)*(big?.9:.8),at:Math.min(d,260)/VS})},
  shot(w,pos){if(!this.on)return;if(!pos)return shot0.call(this,w,pos);const k=this.shotCue(w.snd,0),B=this.bank.get(k),o=this.src(pos,16);if(o._d>28)this.cue(k,B.n,B.len,B.fn,o,{at:Math.min(o._d,260)/VS});else this.cue(k,B.n,B.len,B.fn,o);this.far(o,w.snd.body<80)},
  explosion(p,type){ex0.call(this,p,type);if(this.on&&p){const d=Math.hypot(p.x-this.pos.x,p.y-this.pos.y,p.z-this.pos.z);if(d>34&&d<390)this.far(this.src(p,34,true,this.bg),1)}},
  engine(id,o){if(this.on&&o.p){const D=this.dpp||(this.dpp={}),t=this.c.currentTime,d=Math.hypot(o.p.x-this.pos.x,o.p.y-this.pos.y,o.p.z-this.pos.z),q=D[id];let k=1;if(q&&t-q.t<.3){if(t>q.t){const v=clamp((d-q.d)/(t-q.t),-45,45);q.v+=(v-q.v)*Math.min(1,(t-q.t)*7);q.d=d;q.t=t}k=VS/(VS+q.v*1.6)}else D[id]={d,t,v:0};o.dp=k}eng0.call(this,id,o)},
  // pod dachem ulewa cichnie i dudni, a na dworze szumi
  weather(k,type='wind'){this.wxk=k;this.wxt=type;this.wxi=-1;wx0.call(this,k,type)},
  update(p,yaw,dt,tn){up0.call(this,p,yaw,dt,tn);if(!this.on||!this.wx||!this.wxk||(this.wxq=(this.wxq||0)-dt)>0)return;this.wxq=.3;const i=+(this.env.out<.3&&!sky(p.x,p.y+1.7,p.z));if(i===this.wxi)return;this.wxi=i;const T=this.c.currentTime,{f,g}=this.wx,R=this.wxt==='rain';if(R)f.type=i?'lowpass':'highpass';f.frequency.setTargetAtTime(R?i?620:1500:i?210:420,T,.12);g.gain.cancelScheduledValues(T);g.gain.setTargetAtTime(this.wxk*(R?i?.045:.055:i?.12:.30),T,.35)},
  whiz(p){if(!this.on)return;const T=this.c.currentTime;if((this.wzT||0)>T)return;this.wzT=T+.045;this.cue('wz',5,.34,(r,o)=>{r.n(o,{type:'highpass',f:3600,d:.014,g:.32});r.n(o,{type:'bandpass',f:rnd(4600,5600),f2:rnd(800,1200),q:4,d:.16,g:.46,at:.006,a:.012});r.n(o,{type:'bandpass',f:2100,f2:520,q:2.5,d:.26,g:.22,at:.02,a:.03});r.t(o,{f:rnd(1500,2100),f2:420,d:.13,g:.035,at:.01,a:.02})},this.src(p,3,false))},
  matCue(m){return this.pre('h'+m,m==='stone'||m==='metal'?5:4,.42,(r,o)=>{const bit=(f,f2,q,d,g,at=0,type='bandpass')=>r.n(o,{type,f:rnd(f,f2),q,d,g,at});
    if(m==='metal'){const f=rnd(620,1500);for(const[k,g,d]of[[1,.18,.30],[2.76,.10,.20],[5.4,.05,.12]])r.t(o,{type:'triangle',f:f*k,d:d*rnd(.7,1.1),g});bit(3000,4200,.7,.022,.45,0,'highpass')}
    else if(m==='wood'){r.t(o,{f:rnd(230,320),f2:140,d:.05,g:.10});bit(620,1100,2,.06,.65);for(let i=0;i<3;i++)bit(1600,3200,4,.018,.22,rnd(.02,.10))}
    else if(m==='sand'||m==='snow'){r.n(o,{f:m==='snow'?620:420,f2:140,d:.10,g:.95});for(let i=0;i<6;i++)bit(1700,3600,2,.02,m==='snow'?.10:.16,rnd(.02,.20))}
    else if(m==='plaster'){r.n(o,{f:760,f2:220,d:.08,g:.75});for(let i=0;i<5;i++)bit(900,2100,2,.02,.17,rnd(.03,.22))}
    else if(m==='brick'){bit(1500,2700,1.2,.035,.62);r.t(o,{type:'triangle',f:rnd(900,1400),d:.035,g:.12});for(let i=0;i<6;i++)bit(1300,3000,3,.022,.20,rnd(.04,.28))}
    else{bit(1100,2400,1,.045,.62);r.n(o,{f:480,d:.05,g:.40});for(let i=0;i<4;i++)bit(900,2400,2.5,.02,.16,rnd(.05,.30))}})},
  // co leży na ziemi po ulewie, zamieci albo burzy piaskowej (pokrywa.js)
  cover(p){const c=this.cv;p??=this.pos;if(!p||!c||c.w+c.s+c.d<.4||!sky(p.x,p.y+.9,p.z))return'';return c.s>.45?'snow':c.d>.55?'sand':c.w>.5?'wet':''},
  hitMat(p,m){if(!this.on)return;let k=m;if(m!=='metal'&&m!=='wood'&&m!=='soft'){const c=this.cover(p);k=c==='snow'||c==='sand'?c:m==='brick'||m==='plaster'?m:'stone'}else if(m==='soft')k='sand';const n=this.matCue(k),B=this.bank.get(n);this.cue(n,B.n,B.len,B.fn,this.src(p,4.5))},
  step_(p,m,k=1,me=true){if(!this.on)return;const c=me||Math.hypot(p.x-this.pos.x,p.z-this.pos.z)<9?this.cover(p):'';if(c==='snow'||c==='sand'&&m!=='metal')m=c;const dst=this.src(me?null:p,5);
    this.cue('kr'+m,5,.36,(r,o)=>{const[f,g]={tile:[1900,.42],concrete:[900,.5],ground:[620,.46],planks:[330,.9],carpet:[260,.38],metal:[1150,.6],sand:[420,.36],moon:[340,.38],snow:[500,.34],asphalt:[820,.5],rock:[960,.52]}[m]||[800,.5],a=rnd(.055,.085);
      // pięta, potem palce; na wierzchu ziarno podłoża
      r.n(o,{f:rnd(150,190),d:.09,g:.55*g});r.n(o,{type:'bandpass',f:f*rnd(.85,1.15),q:1.1,d:.06,g:g*.44});r.n(o,{type:'bandpass',f:f*rnd(1.2,1.5),q:1.2,d:.045,g:g*.24,at:a});
      if(m==='snow')for(let i=0;i<13;i++)r.n(o,{type:'bandpass',f:rnd(1300,3300),q:3,d:rnd(.012,.03),g:rnd(.10,.24),at:rnd(0,.17)});
      else if(m==='sand'||m==='moon')r.n(o,{type:'bandpass',f:2400,q:.6,d:.15,g:.09,a:.03});
      else if(m==='ground')for(let i=0;i<4;i++)r.n(o,{type:'highpass',f:rnd(2600,4200),d:.02,g:.07,at:rnd(.01,.13)});
      else if(m==='concrete'||m==='asphalt'||m==='rock')for(let i=0;i<3;i++)r.n(o,{type:'highpass',f:rnd(3000,5200),d:.014,g:.06,at:rnd(.01,.12)});
      else if(m==='metal'){const q=rnd(280,390);r.t(o,{type:'triangle',f:q,d:.24,g:.07});r.t(o,{f:q*2.41,d:.18,g:.04});r.t(o,{f:q*4.2,d:.10,g:.02,at:a})}
      else if(m==='planks'){r.t(o,{f:rnd(110,140),f2:78,d:.07,g:.07});if(Math.random()<.4)r.t(o,{type:'sawtooth',f:rnd(210,300),f2:rnd(300,420),d:.12,g:.012,at:.10,a:.04})}
      else if(m==='tile')r.n(o,{type:'highpass',f:3400,d:.010,g:.16})},dst,{g:k});
    if(c==='wet')this.cue('chlup',5,.34,(r,o)=>{r.n(o,{type:'bandpass',f:rnd(900,1500),f2:2600,q:.8,d:.10,g:.34,a:.012});for(let i=0;i<5;i++)r.t(o,{f:rnd(700,1700),f2:rnd(1500,2900),d:.03,g:.035,at:rnd(.03,.20),a:.004})},dst,{g:k*.8})}
});
// ważne dla gracza dźwięki innych idą torem, którego wybuchy nie ściszają, i mają pierwszeństwo, gdy głosów jest za dużo
const vip=(k,on=()=>true)=>{const f=P[k];if(f)P[k]=function(...a){const w=this.vp;this.vp=on(a)?1:0;try{return f.apply(this,a)}finally{this.vp=w}}};
{const f=P.step_;P.step_=function(p,m,k=1,me=true){return f.call(this,p,m,me?k:k*1.35,me)}}
vip('step_',a=>a[3]===false);for(const k of['voice','beep','whistle','siren','whiz'])vip(k);
