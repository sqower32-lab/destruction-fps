// Głosowanie w Chaosie: trzy możliwości do wyboru. Głosują gracze (klawisze 7, 8, 9 albo dotknięcie) i widzowie z transmisji (chlive.js), boty nie głosują.
// Rodzaje: fx = następny efekt, map = następna mapa, mode = następny tryb, lv = poziom chaosu.
import {REG,RAR,CATS} from './cx.js';
import {MAPS,DESM,mapOf} from './maps.js';
import {MATCH} from './modes.js';
import {pick,clamp} from './util.js';
const MODES=['chaos','team','dom','ffa','tags'],KIND={fx:'Głosowanie',map:'Następna mapa',mode:'Następny tryb',lv:'Poziom chaosu',man:'Wybierz efekt'},ok={fx:v=>REG.has(v),man:v=>REG.has(v),map:v=>!!MAPS[v],mode:v=>MODES.includes(v),lv:v=>/^[1-5]$/.test(v)};
export const fmt=v=>String(Math.round(v*10)/10).replace('.',window.LANG==='en'?'.':',');
export class Vote{
  constructor(c){this.c=c;this.on=0;this.t=0;this.o=[];this.n=[0,0,0];this.by=new Map();this.done=0;this.k='fx';this.lvT=70;this.hT=0;this.asked={}}
  end(){this.on=0}
  get L(){return this.c.g.live.cfg}
  // nazwa i kolor możliwości
  opt(id,k=this.k){if(k==='fx'||k==='man'){const E=REG.get(id);return[E.n,CATS[E.c][1]]}return k==='map'?[mapOf(id).t,'#ffd21f']:k==='mode'?[MATCH[id].t,'#6fc8ff']:['Poziom '+id,'#ff8a5c']}
  title(){return KIND[this.k]}
  // otwarcie: gospodarz losuje trzy różne efekty
  // wybór ręczny: trzy propozycje tylko dla gospodarza; 7, 8 i 9 włączają od razu, a niewybrane po 25 sekundach ustępują nowym
  hand(dt){const c=this.c;if(this.on){if(this.k==='man'&&!c.cfg.man){this.on=0;c.hud_.vote()}return}if((this.hT-=dt)>0)return;const L=c.draw(3,1);if(L.length<2){this.hT=1;return}this.start(L.map(E=>E.id),25,'man')}
  open(force){const c=this.c;if(this.on&&this.k==='man')this.on=0;if(!c.host||this.on)return;const L=c.draw(3,1);if(L.length<2){this.done=1;return}this.go('fx',L.map(E=>E.id));if(force)this.fc=1}
  go(k,o){const T=clamp(this.L.vt||12,6,60);this.start(o,T,k);this.c.net_(['Cw','o',this.o,T,k])}
  start(o,t,k='fx'){k=ok[k]?k:'fx';o=o.map(String).filter(ok[k]).slice(0,3);if(o.length<2)return;this.k=k;this.on=1;this.t=t;this.T=t;this.o=o;this.n=o.map(()=>0);this.pf={};this.by.clear();this.my=-1;this.win=null;this.c.hud_.vote()}
  // głosowania poza efektami: poziom co trzy minuty, mapa i tryb raz, pod koniec meczu
  extra(dt){const c=this.c,a=c.a,A=this.L.ask;this.lvT-=dt;if(A.lv&&this.lvT<=0){this.lvT=180;const l=clamp(c.cfg.lv,1,5),o=[l-1,l,l+1].filter(v=>v>0&&v<6);if(o.length<3)o.push(l<3?l+2:l-2);this.go('lv',o.sort());return 1}
    const p=Math.max(Math.max(...a.team)/a.goal,1-a.time/(this.T0??=Math.max(a.time,1)));if(!(p>=.6))return 0;for(const k of['map','mode'])if(A[k]&&!this.asked[k]){this.asked[k]=1;const o=k==='map'?this.maps():['chaos',...MODES.slice(1).sort(()=>Math.random()-.5).slice(0,2)];if(o.length>1){this.go(k,o);return 1}}return 0}
  maps(){const w=this.c.w.map.id,s=this.c.a.size;return Object.keys(MAPS).filter(k=>{const m=MAPS[k];return k!==w&&!m.hid&&!DESM.includes(k)&&!(s>10&&!m.big)}).sort(()=>Math.random()-.5).slice(0,3)}
  // głos: jeden na osobę, w = waga platformy; zmiana zdania zastępuje poprzedni głos, o ile gospodarz na nią pozwala
  cast(who,i,w=1,p='g'){if(!this.on||this.k==='man'||!(i>=0&&i<this.o.length)||!(w>0))return false;const T=performance.now(),q=this.by.get(who);if(q&&(q[0]===i||T-q[1]<1000||q[3]>=(p==='g'?99:this.L.chg)))return false;if(this.by.size>20000&&!q)return false;this.by.set(who,[i,T,w,q?q[3]+1:0]);const P=this.pf[p]??=this.o.map(()=>0);if(q){this.n[q[0]]-=q[2];P[q[0]]--}this.n[i]+=w;P[i]++;this.dirty=1;return true}
  mine(i){const c=this.c;if(!this.on||i>=this.o.length)return;if(this.k==='man'){this.on=0;this.hT=.7;c.g.audio.uiTick(900);if(!c.fire(this.o[i]))c.g.ui.toast('Ten efekt nie zadziała w tym miejscu');c.hud_.vote();return}if(c.host){if(this.L.only||!this.cast('me',i,this.L.w.g))return;this.my=i}else{c.nt.L.send(['CV',i]);this.my=i}c.g.audio.uiTick(900);c.hud_.vote()}
  guest(h,i){if(!this.L.only)this.cast('g'+h,i,this.L.w.g)}
  tick(dt){const c=this.c;if(!this.on)return;const g=c.g;if(g.in.active)for(const[k,i]of[['w7',0],['w8',1],['w9',2]])if(g.in.hit(k))this.mine(i);if(!c.host||!this.on)return;this.t-=dt;if(this.k==='man'){if(this.t<=0){this.on=0;this.hT=.3;c.hud_.vote()}return}
    if(this.dirty&&(this.dT=(this.dT||0)-dt)<=0){this.dT=.4;this.dirty=0;c.net_(['Cw','n',this.n.map(v=>+v.toFixed(1))]);c.hud_.vote()}if(this.t<=0)this.close()}
  // koniec: wygrywa najwięcej głosów; przy remisie decyduje gospodarz, jeśli tak ustawił, a inaczej los
  close(){const c=this.c;if(!this.on||this.k==='man')return;const m=Math.max(...this.n),L=this.o.map((_,i)=>i).filter(i=>this.n[i]>=m-1e-6),own=c.cfg.tie?this.by.get('me')?.[0]:null,w=L.includes(own)?own:pick(L),k=this.k;this.on=0;this.win=this.o[w];const n=this.by.size;c.net_(['Cw','x',w,n]);c.vlog=(c.vlog||[]).concat([[Date.now(),this.o.map(id=>this.opt(id)[0]),this.n.slice(),w,this.pf]]).slice(-10);
    if(k!=='fx'){this.said(n);if(n&&k==='lv'){c.cfg.lv=+this.win;c.g.save()}else if(n)(c.g.nxv??={})[k]=this.win;c.wait(Math.max(6,c.cfg.iv*.6));c.hud_.vote();return}
    this.done=this.fc?0:1;this.fc=0;c.hud_.vote();if(c.fire(this.win,{by:1})){c.wait(c.cfg.iv);this.done=0}else c.next()}
  // wynik głosowania, które nie włącza efektu
  said(n){const g=this.c.g;if(this.k==='fx'||!this.win)return;n?g.ui.banner(this.title()+': '+(this.k==='lv'?this.win:this.opt(this.win)[0]),'Tak zdecydowało głosowanie'):g.ui.toast('Nikt nie zagłosował, zostaje po staremu')}
  cancel(){if(!this.on||this.k==='man')return;this.on=0;this.done=0;this.c.net_(['Cw','x',-1,0]);this.c.hud_.vote()}
  net(e){const k=e[1];if(k==='o'&&Array.isArray(e[2]))this.start(e[2].map(String),clamp(+e[3]||12,3,60),String(e[4]||'fx'));else if(k==='n'&&Array.isArray(e[2])){this.n=this.o.map((_,i)=>Math.max(0,+e[2][i]||0));this.c.hud_.vote()}else if(k==='x'){this.on=0;this.win=e[2]>=0?this.o[e[2]|0]:null;this.said(e[3]|0);this.c.hud_.vote()}}
}
export const rare=E=>RAR[E.ra][0];
