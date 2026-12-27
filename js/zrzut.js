// Desant z powietrza: trzy punkty wokół doliny otwarte naraz, w dowolnej kolejności, a po nich dwór w środku. Atakujący zawsze wracają samolotem.
import * as THREE from 'three';
import {Wing} from './samoloty.js';
import {clamp,rnd,pick} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const zrzutClass=Des=>class Zrzut extends Des{
  fleet_(){return new Wing(this.g,this.w.map.loty,this)}
  ride(){return true}
  get wk(){return this.a.size>=20?13:6}
  get tx(){return{t:'Desant z powietrza',a:'Lecicie nad dolinę. Zdobądźcie trzy punkty, potem dwór',o:'Nadlatują samoloty. Brońcie trzech punktów i dworu',a2:'Teraz Wy skaczecie nad dolinę',o2:'Teraz bronicie doliny',sw:'Zamiana stron: teraz bronicie doliny',sw2:'Zamiana stron: teraz atakujecie z powietrza',ww:'Czekasz na następny samolot',w:'Samolot za',tr:'Samolot',s:'Samolot zestrzelony',cap:'Zdobywasz punkt',few:'Za dużo obrońców przy punkcie',def:'Bronisz punktu',lose:'Tracimy punkt',war:'Wyrównana walka o punkt'}}
  op(z){return z.own===this.def&&(this.cur<3?z.i<3:z.i===3)}
  nx(){return this.z.filter(z=>z.own===this.atk).length}
  pts(){return this.cur<4?this.z.filter(z=>z.i<3&&z.own===this.atk).map(z=>z.i):[]}
  capT(z){return z.i===3?36:34}
  nxt(z,us){return this.cur===3?us?'Został dwór w środku doliny':'Cofnąć się do dworu, to ostatnia linia':us?this.cur===2?'Jeszcze jeden punkt i zostaje dwór':'Jeszcze dwa punkty i zostaje dwór':'Brońcie pozostałych punktów'}
  pos(){return(this.hf?`2. połowa (${this.sc.join(':')}), `:'1. połowa, ')+(this.cur<3?`zdobyte punkty ${this.cur} z 3`:this.cur<4?`ostatni cel: ${this.sek.n[3]}`:'dolina zdobyta')}
  front(first){this.hs=0;this.nav_=rnd(26,36);this.fl.on=1;if(first)return;for(const e of this.g.ai.list){e.zone=null;e.zt=0;e.pst=null;e.tz=null;if(!e.veh&&!e.bt)e.think=Math.min(e.think,rnd(.1,1.2))}if(this.cur===3)for(const v of this.g.veh.list)if(v.d.fix&&v.drv&&v.drv!=='player'&&!v.drv.net&&!this.vt(v,this.def))this.g.veh.drop(v,v.drv)}
  near(p){let b=null,bd=1e9;for(const z of this.z)if(this.op(z)){const d=flat(z.p,p);if(d<bd){bd=d;b=z}}return b||this.z[3]}
  pickZone(e){const L=this.z.filter(z=>this.op(z));if(!L.length)return this.z[3];if(e.tz&&L.includes(e.tz)&&(e.tzT||0)>this.w.time)return e.tz;let z;if(e.team===this.def){const h=L.filter(z=>z.c[this.atk]>0&&z.c[this.atk]>=z.c[this.def]);z=h.length&&Math.random()<.7?h.reduce((a,b)=>flat(a.p,e.p)<flat(b.p,e.p)?a:b):L[e.id%L.length]}else z=Math.random()<.75?this.near(e.p):pick(L);e.tz=z;e.tzT=this.w.time+rnd(9,16);return z}
  // miejsce lądowania bota: wolny plac przy jednym z otwartych celów; cały samolot ląduje po tej samej stronie, żeby ruszyć razem
  land(e){const w=this.w,n=w.nav,L=this.z.filter(z=>this.op(z)),n_=e.bt?Math.round(e.bt.A*2.7)+e.bt.b.i*3:Math.floor(rnd(99)),z=e.tz=L.length?L[n_%L.length]:this.z[3],a0=n_*2.4;e.tzT=w.time+26;e.zone=z;for(let i=0;i<40;i++){const a=a0+rnd(-.55,.55)*(1+i*.08),r=rnd(z.i===3?20:13,z.i===3?36:27)+i*.12,x=z.p.x+Math.cos(a)*r,q=z.p.z+Math.sin(a)*r,B=w.map.b;if(x<B.x0+6||x>B.x1-6||q<B.z0+6||q>B.z1-6||w.map.inside(x,q))continue;const c=n.id(x,q,0);if(c<0||!n.ok(c)||w.reach&&!w.reach.has(c))continue;const p=n.pos(c).clone();if(w.ray(V(p.x,p.y+.6,p.z),V(0,1,0),20))continue;return p}return this.a.spot(this.atk).clone()}
  post(e,z){const L=z&&this.pc[z.i];if(!L?.length||(e.id*7+3)%20>=11)return null;if(e.pst&&e.pst.e===e&&L.includes(e.pst))return e.pst;let b=null,bd=60;for(const q of L){if(q.e&&q.e!==e&&q.e.alive&&q.e.pst===q)continue;const d=q.p.distanceTo(e.p)+rnd(6);if(d<bd){bd=d;b=q}}if(b){b.e=e;e.pst=b}return b}
  want(e){const w=this.w,n=w.nav,z=e.zone=this.pickZone(e),d=flat(e.p,z.p);if(e.team===this.def){const hot=z.c[this.atk]>0||z.v*this.s>-.8,q=hot?null:this.post(e,z);if(q){const c=n.cell(q.p);if(c>=0){const a=Math.atan2(q.p.z-z.p.z,q.p.x-z.p.x);return{p:n.pos(c),t:rnd(5,8),look:V(q.p.x+Math.cos(a)*30,6,q.p.z+Math.sin(a)*30)}}}const p=this.around(z.p,z.r*(hot?.9:1.5));return p&&{p,t:rnd(1.6,3)}}
    if(d<z.r*1.1){const p=this.around(z.p,z.r*.8);return p&&{p,t:rnd(1,2.2)}}if(d>20&&Math.random()<.8){const a=Math.atan2(z.p.z-e.p.z,z.p.x-e.p.x);for(let i=0;i<8;i++){const b=a+rnd(-.6,.6),l=rnd(9,16),q=n.id(e.p.x+Math.cos(b)*l,e.p.z+Math.sin(b)*l,0);if(q>=0&&n.ok(q)&&(!w.reach||w.reach.has(q)))return{p:n.pos(q),t:rnd(1.2,2.4)}}}const p=this.around(z.p,z.r*.8);return p&&{p,t:rnd(1.6,2.8)}}
  stand(e){const q=e.pst;return!!q&&q.e===e&&flat(e.p,q.p)<1.5}
  hold(e){const z=e.zone&&this.op(e.zone)?e.zone:this.near(e.p);return z&&flat(e.p,z.p)<z.r+3?{p:z.p,r:z.r*.85}:null}
  chase(e,K){if(e.pst)return false;const z=e.zone||this.near(e.p);if(flat(e.p,z.p)<z.r)return false;return e.p.distanceTo(K)<17&&Math.random()<.5}
  wait(t){return t===this.atk?this.pts().length?3.2:1.8:this.cur<3?3.6+4*this.wear:(4.4+5*this.wear)*(this.a.size>=20?1.8:1)}
  zoneFor(t){return this.w.map.sp4[t===this.atk?'a':'o'][this.cur<3?0:1]}
  // gdy zostaje sam dwór, dalsze działka i gniazda zostają bez obsady
  vt(v,team){const p=v.pad;if(team===this.def&&this.cur>=3&&flat(v.p,this.z[3].p)>34)return false;return(p.tm==='a'?this.atk:p.tm==='o'?this.def:team)===team}
  // obsada działek i ckm-ów: najbliższy wolny obrońca, a na początku siadają od razu
  staff(){const g=this.g,T=this.fl.T,F=g.veh.list.filter(v=>v.d.fix&&!v.dead&&!v.gone&&this.vt(v,this.def)),L=g.ai.list.filter(e=>e.alive&&!e.net&&!e.veh&&!e.bt&&e.team===this.def),max=Math.max(2,Math.ceil(this.a.size*.34));let n=F.filter(v=>v.drv&&v.drv!=='player').length;for(const v of F.sort((a,b)=>(b.d.aa||0)-(a.d.aa||0))){if(v.drv||v.team!==2)continue;let e=L.find(q=>q.ride===v);if(!e){if(n>=max)break;let bd=T<4?1e9:30;for(const q of L){if(q.ride)continue;const d=q.p.distanceTo(v.p);if(d<bd){bd=d;e=q}}if(!e)continue;e.ride=v;e.rideT=11;e.think=0}n++;if(T<4||g.veh.gap(v,e.p)<1.9&&Math.abs(e.p.y-v.p.y)<1.4){e.ride=null;e.far=130;L.splice(L.indexOf(e),1);g.veh.board(e,v)}else if((e.rideT-=.5)<=0)e.ride=null}}
  // im dłużej trwa impas, tym częściej szturmowce atakujących uderzają w skupiska obrońców
  barrage(dt){const g=this.g,w=this.w;if(this.fl.T<30||this.hs<30||this.cur>=4||(this.nav_-=dt)>0)return;this.nav_=rnd(20,28)*(1-.45*this.wear)*(this.cur===3&&this.a.size>=20?.55:1);const A_=[...this.live()],at=A_.filter(x=>x.team===this.atk&&!x.e?.bt),c=A_.filter(x=>x.team===this.def).map(x=>x.p).filter(p=>at.every(q=>flat(q.p,p)>9.5));if(!c.length)return;const p=pick(c).clone(),me=g.pl.team===this.atk,a=rnd(6.28),d=V(Math.cos(a),0,Math.sin(a));g.ui.toast(me?'Szturmowce uderzają w obrońców':'Uwaga, nalot szturmowców!');this.a.st.plane('szturm',p.clone(),d,1.6);for(let i=0;i<4+Math.round(this.wear*2);i++){const q=V(p.x+d.x*(i*4.4-7)+rnd(-1.5,1.5),0,p.z+d.z*(i*4.4-7)+rnd(-1.5,1.5)),B=w.map.b;if(q.x<B.x0+4||q.x>B.x1-4||q.z<B.z0+4||q.z>B.z1-4)continue;w.later(1.5+i*.16,()=>{if(g.arena?.done)return;w.vk='shell';const f=w.floorAt(q.x,14,q.z,16);w.explode(V(q.x,Math.max(f,w.land.at(q.x,q.z))+.12,q.z),'shell','world');w.vk=null})}}
  far0(){return[95,85]}
  map(x,dot,k,S){for(const z of this.z)this.letter(x,z.p,z.l,this.op(z)&&z.cont&&this.w.time*4%1>.5?'#ffd21f':z.i===3&&this.cur<3?'#8fa3ac':['#5bb8ff','#ff5a45'][z.own]||'#f1f6f4',k,S);for(const b of this.fl.b)if(b.vis)dot(V(b.x,0,b.z),'#dfe9ee',1,3.4)}
  zs_(){const F=this.fl;let m=0,o=0;for(const b of F.b)if(F.down(b))m|=1<<b.i;for(const z of this.z)if(z.own===this.atk)o|=1<<z.i;return['p',o,this.z.map(z=>Math.round(z.v*this.s*100)),this.a.team[this.atk],Math.round(F.T*20),m]}
  take_in(){const q=this.nt.zs;if(!Array.isArray(q)||q[0]!=='p'||q===this.lq)return;this.lq=q;const F=this.fl,T=q[4]/20,d=T-F.T;if(Math.abs(d)>.6)F.T=T;else F.T+=d*.08;for(const z of this.z){if(q[1]>>z.i&1&&z.own!==this.atk)this.take(z);else if(this.op(z))z.v=clamp((q[2]?.[z.i]|0)/100,-1,1)*this.s}this.a.team[this.atk]=q[3]|0;for(const b of F.b)if(q[5]>>b.i&1&&!F.down(b)&&b.vis)F.sink(b,null)}
};
