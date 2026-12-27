// Rozkazy dla botów: atakuj, broń, za mną, wolna ręka. Słucha najbliższa połowa drużyny; ruchem botów zarządza gospodarz gry.
import * as THREE from 'three';
import {clamp,rnd,pick,esc} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),_v=V();
const KIND=['atk','def','me','free'],TXT={atk:'Atakujcie tu',def:'Brońcie tu',me:'Za mną',free:'Wolna ręka'},TIME={atk:45,def:80,me:1e9},SAY={atk:['Ruszamy!','Przyjąłem, idziemy!','Atakujemy!'],def:['Zostajemy tutaj!','Pilnujemy!','Tędy nie przejdą!'],me:['Idę za Tobą!','Jestem za Tobą!','Prowadź!'],free:['Działam po swojemu!','Rozumiem!']};
const IC={atk:'M5 2h2v1h12l-3 4.500 3 4.500H7V22H5z',def:'M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z',me:'M8 3a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM17 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4 10h8v11H9.500v-6h-3v6H4zM14 13h6v8h-6z',free:'M4 4h4v4H4zM16 4h4v4h-4zM4 16h4v4H4zM16 16h4v4h-4zM10 10h4v4h-4z'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
export class Orders{
  constructor(g){this.g=g;this.w=g.w;this.L=[];this.on=0;this.zt=-9;this.told=0;const d=document.createElement('div');d.id='ord';d.hidden=true;$('hint').after(d);this.e=d;const m=document.createElement('div');m.id='ordm';m.hidden=true;$('hint').after(m);this.m=m;d.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-o]');if(b){e.preventDefault();e.stopPropagation();this.give(b.dataset.o)}})}
  get N(){const n=this.g.net;return n?.on&&n.ready?n:null}
  get ok(){const a=this.g.arena;return!!a&&!a.ffa&&!a.br&&!a.zom&&a.mode!=='duel'&&!a.done}
  mates(){const t=this.g.pl.team;return this.g.ai.list.filter(e=>e.alive&&e.team===t&&!e.net)}
  // klawisz: raz otwiera wybór, dwa razy szybko to „atakujcie tu”
  key(){const T=this.w.time;if(!this.ok)return;if(this.on){if(T-this.zt<.45)this.give('atk');else this.close();return}if(!this.N?.guest&&!this.mates().length){this.g.ui.toast('W drużynie nie ma botów');return}this.zt=T;this.on=5;const I=this.g.in;this.e.innerHTML=KIND.map((k,i)=>`<button data-o="${k}">${I.touch?'':`<kbd>${i+1}</kbd>`}${svg(k)}<span>${TXT[k]}</span></button>`).join('');this.e.hidden=false;this.g.audio.uiTick(980)}
  close(){this.on=0;this.e.hidden=true}
  give(k){this.close();const g=this.g,p=g.pl;if(!this.ok||!KIND.includes(k))return;let at=p.p.clone();if(k==='atk'||k==='def'){const h=this.w.ray(p.eye,p.fwd,140);if(!h)return void g.ui.toast('Wyceluj w miejsce na ziemi');const c=this.spot(h.point.clone().addScaledVector(p.fwd,-.5));if(!c)return void g.ui.toast('Tam nie da się dojść');at=c}this.my=k==='free'?null:{k,p:at,t:0};g.audio.radio?.();if(this.N?.guest)this.N.L.send(['OR',k,+at.x.toFixed(1),+at.y.toFixed(1),+at.z.toFixed(1)]);else this.set(g.arena.you,k,at);if(this.N?.guest)g.ui.toast(TXT[k])}
  spot(p){const n=this.w.nav,f=this.w.floorAt(p.x,p.y+.6,p.z,12);const q=n.cell(V(p.x,f>-50?f:p.y,p.z));return q<0?null:n.pos(q).clone()}
  // by = profil dowódcy
  set(by,k,at){const g=this.g,c=by.me?g.pl.p:by.e?.p;this.L=this.L.filter(o=>o.by!==by);if(!c)return;const L=g.ai.list.filter(e=>e.alive&&e.team===by.team&&!e.net&&e.prof&&!e.veh).sort((a,b)=>a.p.distanceTo(c)-b.p.distanceTo(c)),n=clamp(Math.ceil(L.length*.5),2,k==='me'?4:8),S=L.slice(0,n);if(!S.length){if(by.me){g.ui.toast('Nikt Cię nie słyszy');this.my=null}return}
    for(const e of S){e.think=rnd(.05,.4);e.path=null}if(k!=='free')this.L.push({by,k,p:at,t:0,sq:new Set(S.map(e=>e.prof)),near:0});if(by.me){const e=pick(S);g.ui.sub(`${e.name||e.prof.name}: ${pick(SAY[k])}`);if(flat(e.p,g.pl.p)<30)this.w.audio?.voice(e.eye(),'x');g.ui.toast(k==='free'?TXT.free:`${TXT[k]}: ${S.length}`)}}
  ev(e,pid){const b=this.g.net.prof(pid),n=v=>Number.isFinite(v)?clamp(v,-900,900):0;if(!b||!this.g.net.host||!KIND.includes(e[1])||!this.ok)return;this.set(b,e[1],this.spot(V(n(e[2]),n(e[3]),n(e[4])))||V(n(e[2]),n(e[3]),n(e[4])))}
  of(e){if(!this.L.length)return null;for(const o of this.L)if(o.sq.has(e.prof))return o;return null}
  // w rozkazie „broń” i „za mną” bot nie goni wroga daleko od miejsca
  holds(e){const o=this.of(e);if(!o||o.k==='atk')return false;const c=o.k==='me'?this.pos(o):o.p;return!!c&&flat(e.p,c)>(o.k==='me'?11:8)}
  // w walce bot też trzyma się miejsca z rozkazu
  zone(e){const o=this.of(e),c=o&&this.pos(o);return c?{p:c,r:o.k==='atk'?9:6}:null}
  pos(o){return o.k==='me'?o.by.me?this.g.pl.alive?this.g.pl.p:null:o.by.e?.alive?o.by.e.p:null:o.p}
  want(e){const o=this.of(e);if(!o)return null;const md=this.g.arena.md,b=md?.bomb;if(b&&(b.by===e||b.car===e||b.who===e||e.plant))return null;const c=this.pos(o),n=this.w.nav;if(!c)return null;const d=flat(e.p,c);if(o.k==='me'){if(d>5||d<1.3)return this.at(c,2,4.2,.55);return{p:e.p,t:.7}}
    if(o.k==='def'){if(d>6)return this.at(c,1,5,1.5);const s=(e.id*2.4)%6.283,q=n.cell(V(c.x+Math.cos(s)*3.4,c.y,c.z+Math.sin(s)*3.4));if(q<0)return null;const p=n.pos(q).clone();return{p,t:rnd(3,5),look:V(c.x+Math.cos(s)*24,c.y+1,c.z+Math.sin(s)*24)}}
    return d>7?this.at(c,0,3.5,1.6):this.at(c,1,8,rnd(1.2,2))}
  at(c,r0,r1,t){const n=this.w.nav;for(let i=0;i<14;i++){const a=rnd(6.283),r=rnd(r0,r1),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;for(const l of c.y>2.6?[1,0]:[0,1]){const q=n.id(x,z,l);if(q>=0&&n.ok(q)&&Math.abs(n.h[q]-c.y)<1.4)return{p:n.pos(q).clone(),t}}}const q=n.cell(c);return q<0?null:{p:n.pos(q).clone(),t}}
  update(dt,play){const g=this.g,I=g.in;if(!play||!this.ok){if(this.on)this.close();if(!this.m.hidden)this.m.hidden=true;return}
    if(I.hit('order'))this.key();if(this.on){this.on-=dt;for(let i=0;i<4;i++)if(I.now.has('w'+(i+1))){I.now.delete('w'+(i+1));this.give(KIND[i]);break}if(this.on<=0&&!this.e.hidden)this.close()}
    for(const o of[...this.L]){o.t+=dt;if(o.k==='atk'&&(o.nt=(o.nt||0)-dt)<=0){o.nt=.5;let n=0;for(const e of g.ai.list)if(e.alive&&o.sq.has(e.prof)&&flat(e.p,o.p)<8)n++;if(n)o.near+=.5}if(o.t>TIME[o.k]||o.near>14){this.L.splice(this.L.indexOf(o),1);if(o.by.me)this.my=null}}
    const q=this.my;if(q){q.t+=dt;if(q.t>TIME[q.k])this.my=null}if(!this.told&&!this.N&&!I.touch&&this.w.time>25&&this.mates().length>1&&g.pl.alive){this.told=1;g.ui.toast(`${I.keys.nm('KeyZ')}: rozkaz dla drużyny`)}}
  // znacznik celu na ekranie
  frame(){const q=this.my,m=this.m,c=this.g.rend.cam;if(!q||q.k==='me'||!this.ok){if(!m.hidden)m.hidden=true;return}_v.copy(q.p);_v.y+=1.1;const d=_v.distanceTo(c.position);_v.project(c);if(_v.z>1){m.hidden=true;return}if(this.mk!==q.k||m.hidden){this.mk=q.k;m.innerHTML=svg(q.k)+'<span></span>';m.hidden=false}m.style.transform=`translate(${(clamp(_v.x,-.94,.94)*.5+.5)*innerWidth}px,${(-clamp(_v.y,-.86,.86)*.5+.5)*innerHeight}px)`;const s=Math.round(d)+' m';if(this.md!==s){this.md=s;m.lastChild.textContent=s}}
  map(dot){const q=this.my;if(q&&q.k!=='me')dot(q.p,'#ffd21f',0,5)}
  clear(){this.L=[];this.my=null;this.close();this.m.hidden=true}
}
void esc;
