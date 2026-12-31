// Głosy zombie, bossów i urządzeń trybu Apokalipsa. Wszystko z syntezy: gardło to piła przez trzy formanty i chrypa z szumu.
import {Audio} from './audio.js';
import {rnd} from './util.js';
// gardło: f0 -> f1 w czasie d, formanty F, chrypa n, drżenie tr
function throat(r,o,{f0,f1,d,F=[520,1150,2500],g=.5,n=.4,tr=26,at=0,a=.06}){const c=r.c,t=c.currentTime+at,G=c.createGain(),am=c.createOscillator(),ag=c.createGain();am.frequency.value=tr*rnd(.85,1.15);ag.gain.value=.42;const V=c.createGain();V.gain.value=.62;am.connect(ag).connect(V.gain);G.gain.setValueAtTime(.0008,t);G.gain.linearRampToValueAtTime(g,t+a);G.gain.setValueAtTime(g,t+d*.55);G.gain.exponentialRampToValueAtTime(.0008,t+d);
  for(const q of[1,1.013,.496]){const s=c.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(f0*q,t);s.frequency.linearRampToValueAtTime(f0*q*rnd(1.02,1.18),t+d*.3);s.frequency.exponentialRampToValueAtTime(f1*q,t+d);F.forEach((f,i)=>{const b=c.createBiquadFilter();b.type='bandpass';b.frequency.setValueAtTime(f*rnd(.9,1.1),t);b.frequency.linearRampToValueAtTime(f*rnd(.75,1.25),t+d);b.Q.value=5+i*2;const h=c.createGain();h.gain.value=[1,.55,.2][i]*.8;s.connect(b).connect(h).connect(V)});s.start(t);s.stop(t+d+.05)}
  V.connect(G).connect(o);am.start(t);am.stop(t+d+.05);r.n(o,{type:'bandpass',f:F[1]*1.1,f2:F[1]*.7,q:1.1,d,g:g*n*1.5,a,at})}
const R={
  groan:[7,2.0,5,(r,o)=>{const f=rnd(62,96),d=rnd(1.1,1.9);throat(r,o,{f0:f,f1:f*rnd(.7,.9),d,F:[rnd(380,560),rnd(850,1150),2300],g:.42,n:.5,tr:rnd(17,26),a:.25})}],
  growl:[6,1.1,6,(r,o)=>{const f=rnd(95,135);throat(r,o,{f0:f,f1:f*1.25,d:rnd(.6,1.0),F:[620,1350,2700],g:.48,n:.8,tr:rnd(28,38),a:.08})}],
  att:[6,.8,6,(r,o)=>{const f=rnd(110,165);throat(r,o,{f0:f,f1:f*.75,d:rnd(.4,.7),F:[700,1300,2800],g:.60,n:.9,tr:rnd(30,42),a:.03})}],
  hurt:[4,.45,5,(r,o)=>{const f=rnd(140,190);throat(r,o,{f0:f,f1:f*.6,d:.32,F:[720,1400,2600],g:.42,n:.7,tr:36,a:.01})}],
  die:[6,1.4,6,(r,o)=>{const f=rnd(110,150);throat(r,o,{f0:f,f1:f*.38,d:rnd(.8,1.2),F:[560,1050,2300],g:.52,n:.7,tr:22,a:.02});r.t(o,{f:78,f2:36,d:.16,g:.5,at:.62});r.n(o,{f:300,d:.14,g:.5,at:.62})}],
  scream:[2,2.3,22,(r,o)=>{for(const[q,g]of[[1,.5],[1.5,.25]])throat(r,o,{f0:430*q,f1:760*q,d:2.0,F:[1150,2300,3600],g,n:1.3,tr:47,a:.16});r.n(o,{type:'highpass',f:2600,d:1.9,g:.22,a:.3})}],
  roar:[3,1.9,16,(r,o)=>{throat(r,o,{f0:58,f1:42,d:1.7,F:[330,760,1700],g:1.0,n:1.2,tr:24,a:.10});r.n(o,{br:1,f:420,f2:90,d:1.5,g:1.1,a:.12})}],
  bidle:[3,2.0,10,(r,o)=>{throat(r,o,{f0:48,f1:38,d:1.7,F:[260,620,1500],g:.7,n:.8,tr:14,a:.3})}],
  bdie:[1,3.4,20,(r,o)=>{throat(r,o,{f0:84,f1:26,d:3.0,F:[360,820,1900],g:1.1,n:1.1,tr:19,a:.08});r.n(o,{br:1,f:240,f2:50,d:1.1,g:1.6,at:2.2});r.t(o,{f:56,f2:26,d:.9,g:1.2,at:2.2})}],
  swell:[1,.95,9,(r,o)=>{throat(r,o,{f0:90,f1:300,d:.85,F:[420,1200,2600],g:.6,n:1,tr:18,a:.2});for(let i=0;i<9;i++)r.t(o,{f:180+i*70,f2:120+i*50,d:.07,g:.2,at:i*.09})}],
  leap:[3,.7,7,(r,o)=>{throat(r,o,{f0:210,f1:330,d:.5,F:[900,1900,3100],g:.5,n:1.2,tr:44,a:.03})}],
  hit:[4,.3,4,(r,o)=>{r.n(o,{f:900,f2:220,d:.12,g:1});r.t(o,{f:130,f2:52,d:.13,g:.7});r.n(o,{type:'bandpass',f:1900,q:1,d:.06,g:.35})}],
  miss:[2,.28,3,(r,o)=>r.n(o,{type:'bandpass',f:700,f2:1700,q:1.4,d:.2,g:.35,a:.05})],
  splat:[4,.6,5,(r,o)=>{r.n(o,{f:1300,f2:180,d:.22,g:1});r.t(o,{f:150,f2:44,d:.18,g:.6});for(let i=0;i<5;i++)r.n(o,{type:'bandpass',f:rnd(500,1500),q:3,d:.05,g:.4,at:rnd(.05,.4)})}],
  stomp:[3,.5,14,(r,o)=>{r.t(o,{f:62,f2:28,d:.34,g:1.3});r.n(o,{br:1,f:260,f2:70,d:.3,g:1.1});r.n(o,{f:1400,d:.05,g:.2})}],
  plank:[5,.5,8,(r,o)=>{r.n(o,{type:'bandpass',f:rnd(500,800),q:2.4,d:.12,g:1.3});r.t(o,{f:rnd(150,210),f2:90,d:.12,g:.6});for(let i=0;i<4;i++)r.n(o,{type:'bandpass',f:rnd(1200,2800),q:5,d:.035,g:.5,at:rnd(.02,.22)})}],
  plate:[4,.3,5,(r,o)=>{for(const f of[1450,2310,3620])r.t(o,{type:'triangle',f:f*rnd(.94,1.06),d:.2,g:.16});r.n(o,{type:'bandpass',f:3200,q:2,d:.05,g:.5})}],
  nail:[4,.35,4,(r,o)=>{for(const a of[0,.09]){r.n(o,{type:'bandpass',f:rnd(1500,2100),q:4,d:.04,g:1,at:a});r.t(o,{f:210,f2:140,d:.05,g:.4,at:a})}}],
  buy:[1,.7,6,(r,o)=>{[880,1175,1568].forEach((f,i)=>r.t(o,{type:'triangle',f,d:.25,g:.22,at:i*.07}));r.n(o,{type:'highpass',f:4000,d:.06,g:.25})}],
  deny:[1,.3,6,(r,o)=>{for(const a of[0,.12])r.t(o,{type:'square',f:150,d:.09,g:.18,at:a})}],
  gulp:[1,1.6,5,(r,o)=>{r.n(o,{type:'highpass',f:3500,d:.3,g:.35});for(let i=0;i<4;i++)r.t(o,{f:190+i*22,f2:300+i*22,d:.10,g:.5,at:.45+i*.19});r.t(o,{type:'triangle',f:523,f2:1046,d:.3,g:.25,at:1.2})}],
  forge:[1,3.2,10,(r,o)=>{for(let i=0;i<5;i++){r.n(o,{type:'bandpass',f:2600,q:3,d:.09,g:1,at:.2+i*.48});for(const f of[730,1190,1960])r.t(o,{type:'triangle',f,d:.4,g:.14,at:.2+i*.48})}r.n(o,{type:'bandpass',f:500,f2:2600,q:.8,d:2.8,g:.4,a:1.4})}],
  box:[1,3.0,8,(r,o)=>{const N=[523,659,784,988,1175,988,1318,1568];N.forEach((f,i)=>r.t(o,{type:'triangle',f,d:.35,g:.2,at:i*.28}))}],
  elec:[3,.5,7,(r,o)=>{for(let i=0;i<7;i++)r.n(o,{type:'bandpass',f:rnd(1800,6000),q:2.5,d:.04,g:.8,at:i*.055});r.t(o,{type:'sawtooth',f:100,d:.4,g:.18})}],
  ice:[3,.7,7,(r,o)=>{r.n(o,{type:'highpass',f:4200,f2:7000,d:.35,g:.5});for(let i=0;i<6;i++)r.t(o,{f:rnd(2200,5200),d:.12,g:.12,at:rnd(0,.35)})}],
  gen:[1,2.6,12,(r,o)=>{for(let i=0;i<14;i++)r.n(o,{f:260+i*16,d:.08,g:.9,at:i*i*.012+i*.05});r.t(o,{type:'sawtooth',f:38,f2:100,d:2.3,g:.35,a:.4})}],
  wave:[1,3.6,1,(r,o)=>{for(const[f,g]of[[55,.9],[82.5,.5],[110,.3]])r.t(o,{type:'sawtooth',f,f2:f*.94,d:3.2,g:g*.4,a:.9});r.n(o,{br:1,f:200,f2:700,d:3,g:.8,a:1.6});r.t(o,{f:41,f2:30,d:1.4,g:1.2,at:.05})}],
  box2:[1,1.4,6,(r,o)=>{[392,523,659,784,1046].forEach((f,i)=>r.t(o,{type:'triangle',f,d:.5,g:.2,at:i*.06}));r.t(o,{f:98,f2:49,d:.9,g:.6});r.n(o,{type:'highpass',f:5000,d:.5,g:.2,a:.02})}],
  scream2:[1,4.2,30,(r,o)=>{for(const[q,g,a]of[[1,.4,.4],[1.26,.3,.7],[.75,.4,.2]])throat(r,o,{f0:300*q,f1:520*q,d:3.4,F:[900,1900,3200],g,n:1.2,tr:31,a,at:a*.6});r.t(o,{type:'sawtooth',f:48,f2:36,d:3.6,g:.4,a:.6})}],
  up1:[2,.22,6,(r,o)=>{r.t(o,{type:'sawtooth',f:760,f2:240,d:.12,g:.13});r.n(o,{type:'bandpass',f:2600,f2:900,q:2,d:.1,g:.2})}],
  up2:[2,.28,6,(r,o)=>{r.t(o,{type:'sawtooth',f:1180,f2:210,d:.17,g:.16});r.t(o,{type:'square',f:590,f2:140,d:.14,g:.07});r.n(o,{type:'bandpass',f:3400,f2:900,q:2,d:.14,g:.24})}],
  up3:[2,.36,6,(r,o)=>{r.t(o,{type:'sawtooth',f:1650,f2:160,d:.24,g:.18});r.t(o,{f:180,f2:46,d:.22,g:.5});r.n(o,{type:'bandpass',f:4200,f2:700,q:1.6,d:.2,g:.3})}],
  chop:[1,.5,30,(r,o)=>{r.n(o,{br:1,f:420,f2:90,d:.11,g:1.6});r.n(o,{type:'bandpass',f:900,q:1,d:.05,g:.4})}]
};
// głosy i ciosy zombie słychać mimo wybuchów (tor vb w audio.js)
const VIP=new Set(['groan','growl','att','scream','scream2','roar','bidle','swell','leap','hit','miss','stomp','plank']);
Audio.prototype.zom=function(p,k,sc=1){if(!this.on)return;this.vp=VIP.has(k)?1:0;try{this.zom_(p,k,sc)}finally{this.vp=0}};
Audio.prototype.zom_=function(p,k,sc){const q=R[k];if(!q)return;const B=sc>1.2&&(k==='groan'||k==='growl'||k==='att')?'_b':'';this.cue('z_'+k+B,q[0],q[1],(r,o)=>q[3](r,o),!p||k==='wave'?this.ui:this.src(p,q[2]*(sc>1.2?1.7:1)),{rate:sc>1.2?rnd(.68,.76):undefined})};
