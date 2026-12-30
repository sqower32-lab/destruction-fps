// Tryby z celem: Nieśmiertelniki, Dominacja (punkty A, B, C) i Bomba. Obiekt trybu żyje w arena.md, a arena i boty wołają jego metody.
import {fam} from './arms.js';
import * as THREE from 'three';
import {M} from './render.js';
import {A,modeLoad} from './assets.js';
import {LAYERS,para} from './config.js';
import {clamp,rnd,pick,esc} from './util.js';
import {ic} from './icons.js';
import {PAY} from './vault.js';
import {Shop} from './shop.js';
import {duelClass} from './duel.js';import {gunGame} from './gungame.js';import {chaosClass} from './chaos.js';
import {desantClass} from './desant.js';import {zrzutClass} from './zrzut.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=i=>document.getElementById(i),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// g = cele do wyboru, d = domyślny cel, u = jednostka w opisie
// tryby z jedną klasą broni: ta sama broń dla gracza i botów, bez granatów, serii, pojazdów i wydarzeń
export const ONLY={gg:['smg'],snip:['sniper','sl','sw'],pist:['pistol','revolver','de','sc','mp']};
export const MATCH={
  gg:{t:'Gun Game',g:[12,20],d:20,u:'broni'},
  snip:{t:'Tylko snajperki',g:[25,50,100],d:25,u:'zabójstw'},pist:{t:'Tylko pistolety',g:[25,50,100,200],d:50,u:'zabójstw'},
  chaos:{t:'Chaos',g:[25,50,100,200],d:50,u:'punktów'},team:{t:'Drużynowy',g:[25,50,100,200,500],d:50,u:'zabójstw'},ffa:{t:'Każdy na każdego',g:[25,50,100],d:50,u:'zabójstw'},
  tags:{t:'Nieśmiertelniki',g:[25,50,100,200,500],d:50,u:'punktów',col:'Zeb.'},dom:{t:'Dominacja',g:[100,200,500],d:200,u:'punktów',col:'Przej.'},conq:{t:'Podbój',g:[100,200,500],d:200,u:'biletów',col:'Przej.'},bomb:{t:'Bomba',g:[10],d:10,u:'wygranych rund',col:'Bomba'},
  des:{t:'Desant',g:[0],d:0,u:'biletów',col:'Sekt.'},obr:{t:'Fale',g:[5,10,15],d:10,u:'fal'},duel:{t:'Arena 1 na 1',g:[15,30,50],d:30,u:'punktów',col:'Areny'},br:{t:'Battle Royale',g:[50],d:50,u:'graczy'},zom:{t:'Zombie',g:[20],d:20,u:'fal'}};
// tryb z własną mapą
export const OWNMAP={duel:'arenki',br:'wyspa',des:'desant'};
export const isMatch=m=>m in MATCH;
// w dużych drużynach 50 zabójstw pada w minutę, więc domyślny cel rośnie do 100
export const goalOf=(v,m='team',n=5)=>MATCH[m].g.includes(v)?v:n>=15&&MATCH[m].d===50&&m!=='ffa'?100:MATCH[m].d;
export const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
// x = dwa dodatkowe punkty na dużych mapach, daleko od pozostałych; z = punkty A, B, C; A i B = miejsca na bombę; atk i def = strona atakująca i broniąca
export const PLACE={
  desant:{x:[[99.5,56]],z:[[31,56],[57,56],[141,56]],atk:[64,46],def:[128,58]},
  kotlina:{x:[[86,94]],z:[[34,30],[142,34],[88,55]],atk:[60,60],def:[88,62]},
  atol:{x:[[99.5,56]],z:[[31,56],[57,56],[141,56]],atk:[64,46],def:[128,58]},
  fiord:{x:[[99.5,56]],z:[[31,56],[57,56],[141,56]],atk:[64,46],def:[128,58]},
  kompleks:{z:[[-6,20],[25,12],[48,24]],s:[[33,21],[30,-6]],atk:[-7,12],def:[49,14]},
  kopalnia:{z:[[20,31],[52,32],[84,40]],s:[[63,14],[60,52]],atk:[6,34],def:[92,34]},
  port:{z:[[10,28],[40,26],[72,24]],s:[[58,14],[56,47]],atk:[2,28],def:[80,28]},
  osiedle:{z:[[12,32],[40,30],[70,30]],s:[[44,13],[42,50]],atk:[1,32],def:[80,32]},
  ksiezyc:{z:[[18,32],[46,30],[68,31]],s:[[51,14],[46,47]],atk:[7,31],def:[76,30]},
  kosmodrom:{x:[[45,11],[83,83]],z:[[24,46],[64,55],[104,47]],s:[[66,21],[66,63]],atk:[25,47],def:[92,49]},
  lotnisko:{x:[[81,9],[49,71]],z:[[26,47],[50,21],[104,33]],s:[[50,13],[56,51]],atk:[20,31],def:[86,31]},
  baza:{x:[[45,13],[95,81]],z:[[34,46],[68,46],[106,45]],s:[[54,46],[86,19]],atk:[34,36],def:[102,34]},
  metro:{x:[[67,17],[61,83]],z:[[24,20],[71,52],[108,26]],s:[[71,64],[70,19]],atk:[46,54],def:[96,40]},
  rafineria:{x:[[69,9],[61,81]],z:[[26,43],[70,43],[104,44]],s:[[56,55],[90,38]],atk:[38,40],def:[108,40]},
  lodowiec:{x:[[113,15],[23,75]],z:[[34,29],[65,42],[98,68]],s:[[56,42],[109,51]],atk:[36,40],def:[100,28]},
  platforma:{x:[[27,17],[89,73]],z:[[18,52],[62,48],[98,40]],s:[[52,12],[98,64]],atk:[32,40],def:[106,46]},
  medyna:{z:[[25,38],[43,31],[78,31]],s:[[67,10],[70.5,53.6]],atk:[7,40],def:[78.6,30]},
  zatoka:{z:[[74,20],[43,34],[15,25]],s:[[25.5,11.6],[20.6,50.6]],atk:[78,27],def:[7,31.5]},
  reaktor:{z:[[22,38],[41,30],[75,30]],s:[[49,27.5,1],[55,31]],atk:[6.5,41],def:[77,28.5]},
  budowa:{z:[[20,13],[36,32],[58,33]],s:[[54,13,1],[56,46.6]],atk:[6,31],def:[63,30]},
  atom:{z:[[26,20.6],[40,39.6],[54,38.6]],atk:[5,31],def:[75,33]},
  browar:{z:[[29,8.6],[41,31],[34,45.6]],s:[[69.4,12.6],[66,45.8]],atk:[5,30],def:[79.6,31]},
  uzdro:{z:[[42,10.8],[42,26.4],[38.6,51]],s:[[70.6,13.6],[66,52]],atk:[5,30],def:[79.4,31]},
  klasztor:{z:[[24,8.5],[35,30],[36,51.4]],s:[[62,13],[62.4,50]],atk:[5,33],def:[76,31]},
  zapora:{z:[[41,9.7],[41,31],[37,46]],s:[[71,18.5],[66,48.6]],atk:[5,31],def:[79,31]},
  orbita:{z:[[6.5,28],[46,28.6],[85.5,30]],s:[[78,12],[14,56]],atk:[6.6,24],def:[85.4,26]},
  mars:{x:[[73,13],[54,78]],z:[[20,43.6],[66,43],[104,46]],s:[[104,19],[43,64]],atk:[27,43.6],def:[100,44]},
  noc:{z:[[19,36],[52,35],[86,35.6]],s:[[41.6,12.5],[84,57]],atk:[7,36],def:[97,36]},
  dzungla:{x:[[51,11],[83,73]],z:[[32,46],[67,41],[102,44]],s:[[46,41],[112,20]],atk:[26,34],def:[100,34]}};
// Bomba: [punkt A, punkt B, start atakujących, start obrońców]. Policzone na siatce dróg: obrona ma ok. 28 m do obu punktów, atak ok. 55 m,
// a drużyny na starcie się nie widzą
const BPL={kompleks:[[30,-6],[48,24],[1,27],[53,1]],kopalnia:[[63,14],[60,52],[19,29],[75,33]],port:[[58,14],[56,47],[13,27],[71,33]],osiedle:[[44,13],[42,50],[3,31],[59,31]],ksiezyc:[[51,14],[46,47],[5,21],[63,35]],kosmodrom:[[66,21],[66,63],[109,43],[49,43]],lotnisko:[[50,13],[56,51],[101,27],[33,35]],baza:[[86,19],[106,45],[59,63],[113,23]],metro:[[71,52],[108,26],[65,7],[99,55]],rafineria:[[56,55],[90,38],[99,89],[63,31]],lodowiec:[[34,29],[65,42],[35,85],[59,15]],platforma:[[18,52],[62,48],[35,3],[41,69]],dzungla:[[112,20],[102,44],[61,23],[129,35]],noc:[[41.6,12.5],[84,57],[93,5],[61,37]],browar:[[69.4,12.6],[66,45.8],[8,30],[79.6,31.6]],medyna:[[67,10],[70.5,53.6],[7,40],[78.6,30]],zatoka:[[25.5,11.6],[20.6,50.6],[78,27],[7,31.5]],reaktor:[[49,27.5,1],[55,31],[6.5,41],[77,28.5]],budowa:[[54,13,1],[56,46.6],[6,31],[63,30]],uzdro:[[70.6,13.6],[66,52],[8,30],[79.4,31.4]],klasztor:[[61.6,13],[62.4,49.6],[8.4,33],[75.6,31.6]],zapora:[[71,18.5],[66,48.6],[8,30],[79.6,31.6]],orbita:[[78,12],[14,56],[6,40],[60,34]],mars:[[104,24],[43,64],[20,43],[80,44]]};
const COL=[[.30,.85,2],[2,.42,.26],[1.4,1.5,1.5]],CSS=['al','en','neu'];
// modele z przemalowanym kolorem wierzchołków: 127 = kolor bez zmian
const TINT={};
export function tinted(n,k,c){const id=n+k;if(TINT[id])return TINT[id];const g=A.mode[n].clone(),a=g.attributes.color.array,o=new Uint8Array(a.length);for(let i=0;i<a.length;i+=4){for(let j=0;j<3;j++)o[i+j]=Math.min(255,a[i+j]*c[j]);o[i+3]=a[i+3]}g.setAttribute('color',new THREE.BufferAttribute(o,4,true));return TINT[id]=g}
const glow=(c,o=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});

export class Mode{
  constructor(a,add){this.a=a;this.g=a.g;this.w=a.g.w;this.ms=[];this.mk=[];this.zm0=add&&$('zm').hidden;modeLoad();if(add){$('zm').hidden=false;return}$('zm').innerHTML='';$('zm').hidden=false;$('pts').hidden=true;$('cap').hidden=true;document.body.classList.add('md')}
  end(){for(const m of this.ms)this.w.scene.remove(m);this.ms=[];if(this.add){for(const o of this.mk)o.e.remove();this.mk=[];$('zm').hidden=this.zm0;return}$('zm').innerHTML='';$('zm').hidden=$('pts').hidden=$('cap').hidden=true;document.body.classList.remove('md')}
  mesh(g,m=M.world){const x=new THREE.Mesh(g,m);x.layers.set(2);this.w.scene.add(x);this.ms.push(x);return x}
  drop(m){this.w.scene.remove(m);this.ms.splice(this.ms.indexOf(m),1)}
  // --- podgląd po śmierci: kogo oglądać, z oczu albo zza pleców ---
  watch(){const L=this.g.ai.list.filter(e=>e.alive);const q=L.filter(e=>e.team===0);return q.length?q:L}
  focus(){return V(...this.w.map.mid)}
  work(){return null}
  unspec(){if(this.g.eyes?.on||this.g.eyes?.sv)this.g.eyes.end();if(this.fpv){this.fpv.fpv=null;this.fpv.s.root.visible=true;this.fpv=null}this.sp=null;this.sv=0;$('spec').hidden=true;document.body.classList.remove('spec')}
  spec(dt){const g=this.g,pl=g.pl;if(pl.alive||this.a.done){if(this.sv)this.unspec();return}if(pl.deadT<2.3)return;const L=this.watch();pl.hurtFx=0;pl.dirs.length=0;if(!this.sv){this.sv=1;$('resp').hidden=true;this.a.dead=0;g.wp.root.visible=false;g.wp.scoped=false;document.body.classList.remove('scoped');document.body.classList.add('spec')}
    const I=g.in,rm=I.ads&&!this.ad0;this.ad0=I.ads;if(I.hit('jump')||I.hit('inspect')){g.set.spv=g.set.spv?0:1;g.save();this.sc=null;this.sn=null;g.audio.uiTick(700)}const nx=I.hit('fire')||I.hit('w2')||I.wheel>0,pv=rm||I.hit('w1')||I.wheel<0;I.wheel=0;if(nx||pv||!this.sp?.alive&&L.length){const i=L.indexOf(this.sp),n=Math.max(1,L.length);this.sp=L[pv?(i<0?n-1:(i-1+n)%n):(i+1)%n]||null;this.sc=null}
    // z oczu (domyślnie) albo zza pleców
    const ey=g.eyes,fe=!g.set.spv&&this.sp?.alive&&!this.sp.veh?this.sp:null;if(this.fpv&&this.fpv!==fe){this.fpv.fpv=null;if(!this.fpv.s.gone)this.fpv.s.root.visible=true;this.fpv=null}
    if(fe){this.fpv=fe;fe.fpv=ey;fe.s.root.visible=false;const a=fe.an||{};ey.frame(dt,{id:fe.id,who:fe,kind:fe.kind,x:fe.p.x,y:fe.p.y+(fe.hop||0),z:fe.p.z,yaw:fe.yaw-Math.PI/2,pt:fe.aimPitch*(a.aim||0),v:a.speed||0,a:fe.yaw+(a.dir||0),air:a.air,slide:a.slide,cr:fe.s.cr,sl:fe.s.sl,pn:fe.s.pn,bare:fe.fist||fe.bare,kn:fe.kn,dn:!!fe.dn,near:!fe.busy&&(this.w.time-(fe.shotT??-9)<.6||fe.see&&fe.aw>=1),work:this.work(fe)});const c=g.rend.cam;pl.p.copy(fe.p);pl.yaw=ey.cy;pl.eye.copy(c.position);c.getWorldDirection(pl.fwd)}else{if(ey.on)ey.end();this.back3(dt,g,pl)}
    this.label(g,L)}
  back3(dt,g,pl){
    const c=g.rend.cam,e=this.sp?.alive?this.sp:null,b=this.focus(),at=e?e.eye().clone():b.clone().add(V(0,1.2,0)),yaw=e?e.yaw-Math.PI/2:(this.oy=(this.oy||0)+dt*.25),pt=e?-.10+clamp(e.aimPitch,-.5,.5)*.5:-.42,f=V(-Math.sin(yaw)*Math.cos(pt),Math.sin(pt),-Math.cos(yaw)*Math.cos(pt)),back=f.clone().negate(),d=e?2.7:5,h=this.w.ray(at,back,d+.3),q=Math.max(.35,(h?Math.min(d,h.t-.3):d)),r=V(Math.cos(yaw),0,-Math.sin(yaw)),to=at.clone().addScaledVector(back,q).addScaledVector(r,e&&q>1.2?.45:0).add(V(0,e?.22:0,0));
    if(!this.sc||this.sc.distanceTo(to)>6){this.sc=to.clone();this.sy=yaw}else{this.sc.lerp(to,Math.min(1,dt*11));let dy=(yaw-this.sy)%6.2832;if(dy>3.1416)dy-=6.2832;if(dy<-3.1416)dy+=6.2832;this.sy+=dy*Math.min(1,dt*7)}c.position.copy(this.sc);c.rotation.set(pt,this.sy,0,'YXZ');const fv=g.fov*(c.aspect<1?1.12:1);if(Math.abs(c.fov-fv)>.05){c.fov=fv;c.updateProjectionMatrix()}c.updateMatrixWorld();pl.p.copy(e?e.p:b);pl.yaw=this.sy;pl.eye.copy(c.position)}
  label(g,L){const e=this.sp?.alive?this.sp:null,n=(e?e.name:'')+(g.set.spv?1:0);if(this.sn!==n+L.length||$('spec').hidden){this.sn=n+L.length;$('spec').hidden=false;$('spec').innerHTML=e?`<span>Oglądasz: <b>${esc(e.name)}</b></span><small>${g.in.touch?`${L.length>1?'Strzał: inny gracz. ':''}Skok: widok ${g.set.spv?'z oczu':'zza pleców'}`:`${L.length>1?`<kbd>${g.in.keys.nm('Mouse0')}</kbd><kbd>${g.in.keys.nm('Mouse2')}</kbd>inny gracz `:''}<kbd>${g.in.keys.nm('Space')}</kbd>widok ${g.set.spv?'z oczu':'zza pleców'}`}</small>`:'<span>Czekasz na następną rundę</span>'}}
  // wszyscy żywi: gracz i boty w jednej liście
  *live(){const p=this.g.pl;if(p.alive)yield{e:'player',p:p.p,team:p.team,prof:this.a.you,veh:p.veh,me:1};for(const e of this.g.ai.list)if(e.alive)yield{e,p:e.p,team:e.team,prof:e.prof,veh:e.veh}}
  // najlepsza wolna komórka parteru przy wskazanym miejscu: dostępna i z luzem dookoła
  snap(x,z,lv=0){const n=this.w.nav,R=this.w.reach;let b=-1,bs=-1e9;for(let dx=-6;dx<=6;dx+=.5)for(let dz=-6;dz<=6;dz+=.5){const q=n.id(x+dx,z+dz,lv);if(q<0||!n.ok(q)||R&&!R.has(q)||!lv&&n.h[q]>(this.w.map.sh||.9))continue;let c=0;for(let i=0;i<16;i++){const a=i*.785,r=i<8?1:2.2,k=n.id(n.X(q)+Math.cos(a)*r,n.Z(q)+Math.sin(a)*r,lv);if(k>=0&&n.ok(k)&&Math.abs(n.h[k]-n.h[q])<.5)c++}const s=c-Math.hypot(dx,dz)*1.1;if(s>bs){bs=s;b=q}}return b<0?V(x,lv*3.5,z):n.pos(b).clone()}
  // losowe wolne miejsce w pierścieniu wokół punktu
  around(p,r1,r0=0){const n=this.w.nav;for(let i=0;i<18;i++){const a=rnd(6.283),r=Math.sqrt(rnd(r0*r0,r1*r1)),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;for(const l of p.y>2.6?[1,0]:[0,1]){const q=n.id(x,z,l);if(q>=0&&n.ok(q)&&Math.abs(n.h[q]-p.y)<1.3)return n.pos(q)}}const q=n.cell(p);return q<0?null:n.pos(q)}
  // pierścień leżący na podłodze, także na nierównym terenie
  ring(p,r,w,c,o){const N=this.w.nav,n=72,P=new Float32Array((n+1)*6),I=[];for(let i=0;i<=n;i++){const a=i/n*6.2832;for(let k=0;k<2;k++){const R=r-k*w,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R;const q=N.id(x,z,p.y>2.6?1:0);let y=q>=0?N.h[q]:NaN;if(!(Math.abs(y-p.y)<1.3))y=p.y;P.set([x,y+.045,z],(i*2+k)*3)}if(i<n)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(I);g.computeBoundingSphere();const m=this.mesh(g,glow(c,o));m.renderOrder=20;return m}
  // znacznik w świecie: litera albo ikona i odległość
  mark(h,cls=''){const e=document.createElement('div');e.className='zk '+cls;e.innerHTML=`<i>${h}</i><span></span>`;e.style.opacity=0;$('zm').append(e);const o={e,i:e.firstChild,s:e.lastChild,p:V(),on:0,edge:true,c:null};this.mk.push(o);return o}
  put(o,p,h,cls,edge=true){o.p.set(p.x,p.y+h,p.z);o.on=1;o.edge=edge;if(o.c!==cls){o.c=cls;o.e.className='zk '+cls}}
  // wołane w każdej klatce obrazu
  hud(){const g=this.g,e=g.pl.alive?g.pl.eye:g.rend.cam.position,hide=!!g.arena?.st.fpv||!!g.dev?.ctl;for(const o of this.mk){if(!o.on||hide||g.wp.scoped&&g.pl.alive){if(o.v){o.v=0;o.e.style.opacity=0}continue}o.v=1;if(!g.ui.proj(o.p,o.e,o.edge))continue;const d=Math.round(o.p.distanceTo(e));if(o.d!==d){o.d=d;o.s.textContent=d+' m'}const f=g.pl.fwd,l=o.p.distanceTo(e)||1,c=g.pl.alive?((o.p.x-e.x)*f.x+(o.p.y-e.y)*f.y+(o.p.z-e.z)*f.z)/l:0;o.e.style.opacity=c>.9965?.32:d<5?.35:.95}}
  // pasek czynności pod celownikiem: przejmowanie, podkładanie, rozbrajanie
  bar(t,v,cls=''){const b=$('cap');if(this.bt!==t+cls){this.bt=t+cls;b.hidden=!t;b.className=cls;$('capt').textContent=t}if(t)$('capb').style.setProperty('--v',(clamp(v)*100).toFixed(0)+'%')}
  score(x,pts,t,s,pay){x.prof.pts+=pts;x.prof.ob=(x.prof.ob||0)+1;if(!x.me)return;const g=this.g;g.tricks.pts+=pts;g.lev?.add(g.wp.cur,pts);g.tricks.show(pts,s?[t,s]:[t],0,'',1);if(pay)g.earn(pay,'obj');if(pay>=PAY.cap)this.a.grow(1);g.audio.chime(1)}
  letter(x,p,l,c,k,g){const pl=this.g.pl;let dx=(p.x-pl.p.x)*k,dz=(p.z-pl.p.z)*k;const c0=Math.cos(pl.yaw),s0=Math.sin(pl.yaw),S=g/2-13,q=Math.max(Math.abs(dx*c0-dz*s0),Math.abs(dx*s0+dz*c0));if(q>S){dx*=S/q;dz*=S/q}x.save();x.translate(dx,dz);x.rotate(-pl.yaw);x.fillStyle=c;x.fillRect(-9,-9,18,18);x.fillStyle='#0c2632';x.font='800 17px "Big Shoulders",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(l,0,1);x.restore()}
  update(){}killed(){}want(){return null}hold(){return null}task(){return false}chase(){return true}spawn(){return 0}pre(){}grab(){return false}hint(){return null}map(){}
}

// ---------------------------------------------------------------- Nieśmiertelniki: punkt daje dopiero zebrany znaczek zabitego wroga
class Tags extends Mode{
  constructor(a){super(a);this.nt=a.nt;this.id=0;this.list=[];this.tk=Array.from({length:7},()=>this.mark(ic('tag'),''))}
  // we wspólnej grze znaczki rozdaje i liczy gospodarz: Ta = nowy, Tx = zebrany (przez kogo)
  net(k,e,h,host){const N=this.nt;if(!host||!N.guest)return;if(k==='Ta'){const v=N.prof(e[2]),q=N.prof(e[3]);if(v&&!this.list.some(t=>t.id===e[1]))this.list.push({id:e[1],p:V(+e[4]||0,+e[5]||0,+e[6]||0),team:v.team,v,k:q,t:clamp(+e[7]||32,1,32),a:rnd(6),h:.9,m:null,r:null})}else if(k==='Tx'){const t=this.list.find(t=>t.id===e[1]),x=N.prof(e[2]);if(!t)return;if(x)this.got({prof:x,me:x.me,team:x.team},t);else this.take(t)}}
  add(t){this.list.push(t);t.id=++this.id;if(this.nt?.host)this.nt.L.send(this.row(t))}
  row(t){const r=v=>+v.toFixed(2);return['Ta',t.id,t.v.pid,t.k?.pid??-1,r(t.p.x),r(t.p.y),r(t.p.z),r(t.t)]}
  full(){for(const t of this.list)this.nt.L.send(this.row(t))}
  killed(v,k,p){if(!k||k.team===v.team||this.nt?.guest)return;const w=this.w,y=w.floorAt(p.x,p.y+.7,p.z);if(this.list.length>=48)this.take(this.list[0]);this.add({p:V(p.x,Math.abs(y-p.y)>3?p.y:y,p.z),team:v.team,v,k,t:32,a:rnd(6),h:.9,m:null,r:null})}
  take(t){if(t.m){this.drop(t.m);this.drop(t.r);t.r.material.dispose()}this.list.splice(this.list.indexOf(t),1)}
  update(dt){const g=this.g,w=this.w,T=w.time;
    for(const t of[...this.list]){if((t.t-=dt)<=0){this.take(t);continue}t.h=Math.max(0,t.h-dt*2.4);
      if(!t.m&&A.mode){const foe=t.team!==g.pl.team;t.m=this.mesh(tinted('tag',foe?'g':'b',foe?[1.75,1.3,.28]:[.42,1.05,2]));t.m.scale.setScalar(1.15);t.r=this.mesh(RING,glow(foe?[2.2,1.5,.2]:[.2,.9,2.4],.55));t.r.position.set(t.p.x,t.p.y+.05,t.p.z);t.r.renderOrder=20}
      if(t.m){t.m.position.set(t.p.x,t.p.y+.82+Math.sin(T*2.4+t.a)*.07+t.h*.7,t.p.z);t.m.rotation.y=T*2.1+t.a;const s=t.t<6&&T*5%1>.6?0:1;t.m.visible=!!s;t.r.scale.setScalar(1+.12*Math.sin(T*3+t.a))}}
    if(!this.nt?.guest&&(this.pt=(this.pt||0)-dt)<=0){this.pt=.08;for(const x of this.live())for(const t of[...this.list])if(t.h<.5&&Math.abs(x.p.y-t.p.y)<1.7&&flat(x.p,t.p)<(x.veh?2.4:1.15)&&!(x.prof===t.v&&t.t>30)){this.got(x,t);break}}
    // znaczniki tylko dla najbliższych
    const l=this.list.map(t=>[t.p.distanceTo(g.pl.p),t]).filter(q=>q[0]<38).sort((a,b)=>a[0]-b[0]);this.tk.forEach((o,i)=>{const q=l[i];if(q&&g.pl.alive)this.put(o,q[1].p,1.45,q[1].team===g.pl.team?'al sm':'gold sm',false);else o.on=0})}
  got(x,t){this.take(t);const g=this.g,N=this.nt;if(N?.host)N.L.send(['Tx',t.id,x.prof.pid]);if(x.team>1)return;if(t.team!==x.team){if(!N?.guest)this.a.team[x.team]++;if(N?.host)N.score();this.score(x,50,'Nieśmiertelnik',t.v.name,PAY.tag)}else this.score(x,25,t.v.me?'Twój znaczek odzyskany':'Punkt odebrany wrogom',t.v.me?'':t.v.name,PAY.deny);if(!x.me&&g.pl.p.distanceTo(t.p)<22)g.audio.beep(t.p,t.team!==x.team?1150:820)}
  // bot biegnie po najbliższy znaczek; po jeden idą najwyżej dwa
  want(e){let b=null,bs=26;const L=this.g.ai.list;for(const t of this.list){const d=e.p.distanceTo(t.p)*(t.team===e.team?1.35:1);if(d>=bs)continue;let n=0;for(const o of L)if(o!==e&&o.alive&&o.tag===t&&o.team===e.team)n++;if(n>1)continue;bs=d;b=t}e.tag=b;return b&&{p:b.p,t:.7}}
  chase(e,K){return!(this.list.some(t=>e.p.distanceTo(t.p)<9)&&Math.random()<.7)}
  map(x,dot){for(const t of this.list)dot(t.p,t.team===this.g.pl.team?'#9fd4ff':'#ffd21f',false,3.6)}
  end(){super.end();this.list=[]}
}
const RING=new THREE.RingGeometry(.30,.38,28).rotateX(-Math.PI/2);

// ---------------------------------------------------------------- Dominacja: kto trzyma punkt, temu rośnie wynik
const HOLD=2.5;   // co ile sekund jeden utrzymany punkt daje jeden punkt drużynie
class Dom extends Mode{
  constructor(a){super(a);const r=this.w.map.zr||(this.w.map.big?6:4.6);this.acc=[0,0];const PL=PLACE[this.w.map.id],Q=PL.z,ax=[Q[2][0]-Q[0][0],Q[2][1]-Q[0][1]],al=q=>q[0]*ax[0]+q[1]*ax[1];
    // litery idą od strony niebieskich do strony czerwonych, a skrajne punkty są miejscem pierwszego startu
    this.z=(PL.x&&this.w.map.big?[Q[0],...[Q[1],...PL.x].sort((a,b)=>al(a)-al(b)),Q[2]]:Q).map((q,i)=>{const p=this.snap(...q),h=this.w.ray(V(p.x,p.y+.3,p.z),V(0,1,0),6);return{l:'ABCDE'[i],i,p,r,v:0,own:-1,c:[0,0],k:Math.min(1,((h?h.t:6)+.2)/4.05),ring:this.ring(p,r,.16,COL[2],.5),in:this.ring(p,r-.35,.04,COL[2],.28),m:this.mark('ABCDE'[i],'neu'),pole:null,flag:null}});this.home=[a.size,a.size];
    const e=$('pts');e.hidden=false;e.className='';e.innerHTML=this.z.map(z=>`<i class="neu">${z.l}</i>`).join('');this.pe=[...e.children]}
  // materiał flagi: paski w kolorze właściciela, falowanie liczone na wierzchołkach
  cloth(){const nx=9,ny=3,P=[],N=[],U=[],L=[],C=[],I=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){P.push(i/nx*1.45,-j/ny*.92,0);N.push(0,0,127,0);U.push(i/nx*1.45,j/ny*.92);L.push(LAYERS.indexOf('fabric'));C.push(127,127,127,255);if(i<nx&&j<ny){const q=j*(nx+1)+i;I.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2)}}const g=new THREE.BufferGeometry(),ib=new THREE.InterleavedBuffer(new Int8Array(N),4);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,0,true));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));g.setAttribute('lay',new THREE.BufferAttribute(new Uint8Array(L),1));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(C),4,true));g.setIndex(I);g.computeBoundingSphere();return g}
  paint(z,k){if(z.fk===k||!z.flag)return;z.fk=k;const a=z.flag.geometry.attributes.color,c=[[.42,1.25,2],[2,.34,.22],[1.5,1.5,1.5]][k];for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)a.array[i*4+j]=c[j]*127;a.needsUpdate=true}
  update(dt){const g=this.g,T=this.w.time,me=g.pl.team;let mine=null;for(const z of this.z)z.c[0]=z.c[1]=0;
    for(const x of this.live())for(const z of this.z)if(Math.abs(x.p.y-z.p.y)<2.3&&flat(x.p,z.p)<z.r+(x.veh?1.2:0)){z.c[x.team]++;if(x.me)mine=z}
    for(const z of this.z){const[a,b]=z.c,on=a&&!b?1:b&&!a?-1:0;z.cont=a>0&&b>0;const own0=z.own,nz=g.net?.zone(z.i);
      if(this.flow)this.flow(z,dt);else if(nz){z.v=nz[0];if(nz[1]!==own0){z.own=nz[1];if(own0>=0)this.lost(z,own0);if(z.own>=0)this.won(z,z.own)}}else if(g.net?.guest){}else if(on){const n=on>0?a:b;z.v=clamp(z.v+on*dt/3.6*Math.min(2.2,1+.35*(n-1)),-1,1);if(z.own===0&&z.v<=0||z.own===1&&z.v>=0){z.own=-1;this.lost(z,own0)}const t=on>0?0:1;if(Math.abs(z.v)===1&&z.own!==t){z.own=t;this.won(z,t)}}
      else if(!z.cont){const q=z.own===0?1:z.own===1?-1:0,d=q-z.v;z.v+=clamp(d,-dt/7,dt/7)}
      if(z.own>=0&&!this.a.done){this.acc[z.own]+=dt/HOLD*3/this.z.length}
      // maszt, flaga i pierścień
      if(!z.pole&&A.mode){z.pole=this.mesh(A.mode.pole);z.pole.position.copy(z.p);z.pole.scale.y=z.k;z.flag=this.mesh(this.cloth(),M.worldDS);z.fk=null}
      const k=z.own>=0?z.own:2,cs=z.v>.02?0:z.v<-.02?1:2;if(z.kc!==k){z.kc=k;for(const r of[z.ring,z.in])r.material.color.setRGB(...COL[k])}z.ring.material.opacity=z.cont?.35+.35*Math.sin(T*9):on?.55+.2*Math.sin(T*5):.5;
      if(z.flag&&g.pl.p.distanceTo(z.p)<70){this.paint(z,cs);const top=(3.78*z.k-.95),y=1.0+Math.max(0,top-.05)*Math.abs(z.v),P=z.flag.geometry.attributes.position;z.flag.position.set(z.p.x+.04,z.p.y+Math.min(3.8*z.k,y+.95),z.p.z);z.flag.rotation.y=.5+Math.sin(T*.3)*.2;for(let i=0;i<P.count;i++){const u=P.array[i*3];P.array[i*3+2]=Math.sin(u*4.2-T*5.2)*.10*u}P.needsUpdate=true}
      const cl=z.cont?'war':CSS[k];this.put(z.m,z.p,3.2*Math.max(.8,z.k),cl);const e=this.pe[z.i],h=cl+'/'+(z.v*20|0);if(z.eh!==h){z.eh=h;e.className=cl;e.style.setProperty('--v',(Math.abs(z.v)*100|0)+'%');e.style.setProperty('--c',z.v>=0?'var(--ally)':'var(--foe)');z.m.i.style.setProperty('--v',(Math.abs(z.v)*100|0)+'%');z.m.i.style.setProperty('--c',z.v>=0?'var(--ally)':'var(--foe)')}}
    if(!g.net?.guest)this.tally(dt);
    this.capBar(mine,me)}
  capBar(z,me){const g=this.g;if(z&&g.pl.alive){const s=me===0?z.v:-z.v;if(z.cont)this.bar('Walka o punkt '+z.l,Math.abs(z.v),'war');else if(z.own===me)this.bar(s>=1?`Punkt ${z.l} jest nasz`:`Bronisz punktu ${z.l}`,s,'al');else this.bar(s<0?`Odbierasz punkt ${z.l}`:`Przejmujesz punkt ${z.l}`,s<0?1+s:s,s<0?'en':'al')}else this.bar('')}
  // --- odrodzenie: szybkie, przy wybranym naszym punkcie albo na spadochronie, gdy wróg trzyma wszystkie ---
  allOf(t){return this.z.every(z=>z.own===1-t)}
  picker(){this.sel=null;this.rk='';this.g.in.now.clear()}
  choose(i){const z=this.z[i],me=this.g.pl.team;if(!z)return;if(z.own!==me&&!this.allOf(me)){this.g.ui.toast(`Punkt ${z.l} nie jest nasz`);this.g.audio.uiTick(240);return}this.sel=this.sel===i?null:i;this.g.audio.uiTick(760)}
  picking(){const g=this.g,me=g.pl.team,I=g.in,al=this.allOf(me);for(let i=0;i<this.z.length;i++)if(I.now.has('w'+(i+1))){I.now.delete('w'+(i+1));this.choose(i)}if(this.sel!==null&&!al&&this.z[this.sel].own!==me)this.sel=null;
    const k=[this.sel,al,I.touch,...this.z.map(z=>z.own)].join();if(this.rk===k)return;this.rk=k;const e=$('rsel');e.hidden=false;e.innerHTML=`<p>${al?para()?'Wróg trzyma wszystkie punkty: skok ze spadochronem':'Wróg trzyma wszystkie punkty. Skąd atakujesz?':'Gdzie wrócić?'}</p>`+this.z.map((z,i)=>`<button data-z="${i}" class="${al?'':z.own===me?'al':'no'}" aria-pressed="${this.sel===i}">${I.touch?'':`<kbd>${i+1}</kbd>`}${z.l}</button>`).join('')}
  // miejsce powrotu; drop = lądowanie z nieba
  comeback(t,sel=null){const w=this.w,n=w.nav,a=this.a;if(this.home[t]>0){this.home[t]--;const G=this.g.net?.on?this.g.net.gt(t):t,z=this.z[G?this.z.length-1:0],o=this.z[G?0:this.z.length-1];let b=null,bs=-1e9;const M=[...this.g.ai.list.filter(e=>e.alive&&e.team===t).map(e=>e.p),...(t===0&&this.g.pl.alive?[this.g.pl.p]:[])];for(let i=0;i<24;i++){const p=this.around(z.p,a.size>8?15:11,3);if(!p||p.y>z.p.y+2)continue;const q=p.clone(),s=flat(q,o.p)*.12+Math.min(4,...M.map(m=>flat(m,q)))*2+rnd(2);if(s>bs){bs=s;b=q}}if(b)return{p:b}}if(para()&&this.allOf(t)&&!this.cave){const z=this.z[sel??Math.floor(Math.random()*this.z.length)];let b=null,bs=-1e9;for(let i=0;i<26;i++){const p=this.around(z.p,20,7);if(!p||p.y>8)continue;const q=p.clone();if(w.skyTop(q.x,q.z,3)>9||w.ray(V(q.x,q.y+.6,q.z),V(0,1,0),34))continue;const s=-Math.abs(flat(q,z.p)-13)+rnd(5);if(s>bs){bs=s;b=q}}if(b)return{p:b,drop:1}}
    const far=!para()&&this.allOf(t);if(sel!==null&&(this.z[sel]?.own===t||far)){const z=this.z[sel],F=this.g.ai.list.filter(e=>e.alive&&e.team!==t);let b=null,bs=-1e9;for(let i=0;i<20;i++){const p=this.around(z.p,far?26:15,far?12:4);if(!p)continue;const q=p.clone();let d=30,see=0;for(const e of F){const l=e.p.distanceTo(q);d=Math.min(d,l);if(l<24&&w.sees(V(q.x,q.y+1.5,q.z),e.eye()))see++}const s=d-see*9+rnd(3);if(s>bs){bs=s;b=q}}if(b)return{p:b}}
    return{p:a.spot(t)}}
  tally(){for(const t of[0,1])while(this.acc[t]>=1){this.acc[t]--;this.a.team[t]=Math.min(this.a.goal,this.a.team[t]+1)}}
  lost(z,t){if(t===this.g.pl.team)this.g.ui.toast(`Tracimy punkt ${z.l}`)}
  won(z,t){const g=this.g,us=t===g.pl.team;for(const x of this.live())if(x.team===t&&flat(x.p,z.p)<z.r+1.2&&Math.abs(x.p.y-z.p.y)<2.3)this.score(x,75,'Punkt '+z.l+' zdobyty','',PAY.cap);g.ui.toast(us?`Mamy punkt ${z.l}`:`Czerwoni zdobyli punkt ${z.l}`);if(us&&g.pl.p.distanceTo(z.p)>z.r+1)g.audio.chime(1);else if(!us)g.audio.chime(0);if(this.z.every(q=>q.own===t))g.ui.banner(us?'Mamy wszystkie punkty':'Czerwoni trzymają wszystko',us?this.tix?'Wróg traci bilety najszybciej':'Wynik rośnie trzy razy szybciej':'Odbijcie chociaż jeden punkt')}
  // przydział botów: blisko, nie nasz i nie za tłoczno
  pickZone(e){const L=this.g.ai.list,n=Math.max(1,this.a.size/3);let b=null,bs=-1e9;for(const z of this.z){let m=0;for(const o of L)if(o!==e&&o.alive&&o.team===e.team&&o.zone===z)m++;const s=-flat(e.p,z.p)*.32-m/n*13+(z.own!==e.team?12:0)+(z.own===e.team&&(z.cont||z.c[1-e.team])?11:0)+rnd(7);if(s>bs){bs=s;b=z}}return b}
  want(e){const T=this.w.time;let z=e.zone;if(!z||T>(e.zt||0)){z=e.zone=this.pickZone(e);e.zt=T+rnd(12,20)}const d=flat(e.p,z.p),safe=z.own===e.team&&!z.cont&&Math.abs(z.v)>=1;if(d<z.r&&safe&&Math.random()<.4){e.zt=0}const p=this.around(z.p,z.r*(safe?1.5:.8));return p&&{p,t:d<z.r?rnd(1,2.2):rnd(1.6,2.8)}}
  hold(e){const z=e.zone;return z&&(z.own!==e.team||z.cont)&&flat(e.p,z.p)<z.r+3?{p:z.p,r:z.r*.85}:null}
  chase(e,K){const z=e.zone;if(z&&flat(e.p,z.p)<z.r&&z.own!==e.team)return false;return e.p.distanceTo(K)<15&&Math.random()<.55}
  spawn(team,p){let s=0;for(const z of this.z)if(z.own===team)s=Math.max(s,9-flat(p,z.p)*.32);else if(z.own>=0&&flat(p,z.p)<16)s-=7;return s}
  map(x,dot,k,S){for(const z of this.z)this.letter(x,z.p,z.l,z.cont&&this.w.time*4%1>.5?'#ffd21f':['#5bb8ff','#ff5a45','#f1f6f4'][z.own<0?2:z.own],k,S)}
}

// ---------------------------------------------------------------- Bomba: rundy bez odradzania, podłożenie i rozbrojenie, zmiana stron co 5 rund
const T_BUY=5,T_ROUND=100,T_BOMB=30,T_PLANT=3.2,T_DEFUSE=5.5,HALF=5;
const PH=['buy','live','plant','post'],ST=['none','held','down','planted','gone','safe'],hum=b=>b==='player'||!!b?.net;
class Bomb extends Mode{
  constructor(a){super(a);this.rounds=1;this.g.pl.nohop=1;this.g.pl.nopk=1;this.nt=a.nt;const Q=BPL[this.w.map.id],P={s:[Q[0],Q[1]],atk:Q[2],def:Q[3]},r=this.w.map.big?5.5:5;this.sites=P.s.map((q,i)=>{const p=this.snap(...q);return{l:'AB'[i],i,p,r,ring:this.ring(p,r,.2,[2.2,1.35,.16],.5),m:this.mark('AB'[i],'gold'),heat:-99}});this.base=[P.atk,P.def].map(q=>this.snap(...q));this.bk=this.mark(ic('c4'),'gold');this.n=0;this.bomb={st:'none',p:V(),pr:0,df:0};this.log=[];this.sum=0;const e=$('pts');e.hidden=false;e.className='rd';this.g.dev&&(this.off=1);if(this.g.space)this.g.space.off=1;this.shop=new Shop(this);this.g.pl.noreg=1}
  end(){this.unspec();this.g.pl.noreg=this.g.pl.nohop=this.g.pl.nopk=0;$('bomb')?.remove();super.end();this.shop.end();this.g.wp.work=null;this.g.pl.kneel=false;this.g.gr?.clear();this.g.pl.helm=0;if(this.bm)this.bm=null;$('spec').hidden=true;$('match').classList.remove('hot');if(this.g.space)this.g.space.off=0;document.body.classList.remove('spec')}
  get frozen(){return this.ph==='buy'}
  // plakietka pod wynikiem: kto z drużyny ma bombę, a gdy masz ją Ty, wyraźnie to widać
  badge(){const b=this.bomb,me=b.by==='player',k=!this.n||!this.side(0)||this.ph==='post'||!(b.st==='held'||b.st==='down')?'':b.st==='down'?'down':me?'me':b.hp?.name||'';if(k===this.bgk)return;this.bgk=k;let e=$('bomb');if(!e){e=document.createElement('div');e.id='bomb';$('match').append(e)}e.hidden=!k;e.className=k==='me'?'me':'';if(k)e.innerHTML=ic('c4')+(k==='me'?'<b>Masz bombę</b>':k==='down'?'<span>Bomba leży na ziemi</span>':`<span>Bombę ma ${esc(k)}</span>`)}
  get left(){return this.ph==='buy'?this.t:this.ph==='post'?0:this.t}
  side(t){return t===this.atk}   // czy drużyna t atakuje
  aliveOf(t){let n=t===0&&this.g.pl.alive?1:0;for(const b of this.a.bots)if(b.team===t&&b.e&&b.e.alive!==false)n++;return n}
  // --- wspólna gra: rundę, bombę i wynik prowadzi gospodarz, a każdy gracz sam kupuje, podkłada i rozbraja ---
  // stan w każdej migawce: runda, faza, czas, bomba, kto ją niesie, gdzie leży, kto rozbraja i jak daleko jest
  zs_(){const b=this.bomb,r=v=>Math.round(v*100),d=b.dby;return['b',this.n,PH.indexOf(this.ph),Math.round(Math.max(0,this.t)*10),ST.indexOf(b.st),b.hp?.pid??-1,r(b.p.x),r(b.p.y),r(b.p.z),d?this.nt.idOf(d):-1,r(b.df),b.site?b.site.i:-1]}
  pack(late){const N=this.nt,r=v=>+v.toFixed(2);return['BR',this.n,this.atk,(this.seats||[]).map(([x,p])=>[x.pid,r(p.x),r(p.y),r(p.z)]),this.bomb.hp?.pid??-1,this.shop.plan,late?1:0]}
  full(){if(this.n)this.nt.L.send(this.pack(1))}
  quit(x){const b=this.bomb;if(this.nt?.guest||b.st!=='held'&&!b.dby)return;if(b.st==='held'&&b.hp===x)this.lay((x.e?.p||b.p).clone());if(b.dby&&b.dby!=='player'&&b.dby.prof===x){b.dby=null;b.df=0}}
  net(k,e,h,host){const N=this.nt,a=this.a,b=this.bomb,x=N.prof(h);
    if(N.guest&&host){if(k==='BR'){if(Array.isArray(e[3])&&(!e[6]||!this.n))this.next({n:e[1]|0,atk:N.tm(e[2]?1:0),seats:e[3],by:e[4],plan:Array.isArray(e[5])?e[5]:[],late:e[6]})}
      else if(k==='BP'){const p=N.prof(e[1]);b.p.set(+e[3]||0,+e[4]||0,+e[5]||0);this.planted(p,this.sites[e[2]?1:0])}
      else if(k==='BF'){const m=[+e[4]||0,+e[5]||0];a.team=N.myT?[m[1],m[0]]:m;this.rt=+e[6]||this.rt;b.st=e[2]==='boom'?'gone':e[2]==='def'?'safe':b.st;const p=N.prof(e[3]);if(e[2]==='def'&&p){this.shop.add(p,300);this.score({prof:p,me:p.me},150,'Bomba rozbrojona','',PAY.defuse)}this.finish(N.tm(e[1]?1:0),e[2],p)}return}
    if(!N.host||k!=='BX'||!x?.e?.alive)return;const p=x.e.p,w=e[1];
    if(w==='p'){if(this.ph==='live'&&b.st==='held'&&b.hp===x&&this.siteAt(p,1.35))this.plant()}
    else if(this.ph==='plant'&&b.st==='planted'&&x.team!==this.atk&&p.distanceTo(b.p)<3){if(w==='d1'){if(!b.dby||!hum(b.dby)){if(b.dby)b.dby.busy=0;b.dby=x.e;b.df=0}}else if(w==='d0'){if(b.dby===x.e){b.dby=null;b.df=0}}else if(w==='d'&&(!b.dby||b.dby===x.e)){b.dby=x.e;this.defuse()}}else if(w==='d0'&&b.dby===x.e){b.dby=null;b.df=0}}
  // gość: faza, czas i bomba z migawki gospodarza
  follow(){const N=this.nt,Z=N.zs,b=this.bomb,g=this.g;if(!Z||Z[0]!=='b'||Z===this.lz||Z[1]!==this.n)return;this.lz=Z;const ph=PH[Z[2]],st=ST[Z[4]],hp=Z[5]>=0?N.prof(Z[5]):null;if(ph!=='post')this.t=Z[3]/10;
    if(ph==='live'&&this.ph==='buy')this.go();else if(ph==='plant'&&this.ph!=='plant'&&this.ph!=='post'&&this.ph0===ph){b.p.set(Z[6]/100,Z[7]/100,Z[8]/100);this.ph='plant';b.st='planted';b.site=this.sites[Z[11]]||this.sites[0];b.hp=b.by=null;$('match').classList.add('hot')}this.ph0=ph;
    if(this.ph==='post'||b.st==='planted'&&st==='held')return;if(st==='down'&&b.st!=='down'&&this.side(0))g.ui.toast('Bomba leży na ziemi. Podnieście ją');if(st==='held'&&hp!==b.hp&&this.ph!=='buy'){if(hp?.me)g.ui.toast('Masz bombę. Podłóż ją na A albo B');else if(this.side(0)&&hp)g.ui.toast(hp.name+' ma bombę')}if(st!=='planted'||b.st==='planted')b.st=st;b.hp=hp;if(st==='down'||st==='planted')b.p.set(Z[6]/100,Z[7]/100,Z[8]/100);if(st!=='held')b.pr=0;const d=Z[9]>=0?N.ent(Z[9]):null;if(d&&d!=='player'){b.dby=d;b.df=Z[10]/100}else if(b.dby!=='player'){b.dby=null;b.df=0}}
  go(){const g=this.g;this.ph='live';if(!this.nt?.guest)this.t=T_ROUND;for(const e of g.ai.list)e.think=rnd(.5);if(this.w.time-(this.shop.la||0)>2)this.shop.close();g.audio.uiTick(980)}
  // --- nowa runda: wszyscy żywi na swoich miejscach, atakujący dostają bombę ---
  next(dat){const g=this.g,a=this.a,w=this.w,N=this.nt;if(dat)this.n=dat.n-1;const half=Math.floor(this.n/HALF),sw=this.n>0&&this.n%HALF===0;this.pist=this.n%HALF===0;this.unspec();if(this.n&&!dat?.late)this.shop.keep(g.pl.alive);for(const b of a.bots)if(!b.e||b.e.net||!b.inv)b.inv={gun:'pistol',arm:0,frag:0,flash:0,smk:0,kit:0};else b.inv.arm=Math.min(b.inv.arm,Math.max(0,b.e.hp-b.e.base)|0);if(this.pist&&this.n)this.shop.reset();this.n++;this.atk=dat?dat.atk:half%2;this.ph='buy';this.t=T_BUY;this.rt=0;for(const e of g.ai.list)e.busy=0;g.ai.clear();if(N)for(const b of a.bots)b.e=null;g.gr.clear();for(const m of g.wp.nades.splice(0)){w.scene.remove(m.m);if(m.body)w.rw.removeRigidBody(m.body)}for(const s of this.sites)s.heat=-99;this.bar('');$('match').classList.remove('hot');
    const seat=t=>{const b=this.base[t===this.atk?0:1],n=w.nav,o=[];const L=n.near(n.cell(b),20,900);for(const D of[3,2.2,1.4]){for(const q of L){const p=n.pos(q).clone();if(o.every(x=>x.distanceTo(p)>D))o.push(p);if(o.length>=a.size)return o}}while(o.length<a.size)o.push(b.clone());return o};   // rozstawieni co 3 m, jak na starcie rundy w CS
    const S=[seat(0),seat(1)],look=p=>{const m=this.sites[0].p.clone().add(this.sites[1].p).multiplyScalar(.5);return Math.atan2(-(m.x-p.x),-(m.z-p.z))};
    const own=dat?.seats.find(s=>s[0]===N.pid),p0=own?V(...own.slice(1).map(v=>clamp(+v||0,-400,400))):S[0].shift();this.seats=[[a.you,p0]];a.spawnMe(p0,a.view(p0,V().addVectors(this.sites[0].p,this.sites[1].p).multiplyScalar(.5)));this.shop.round();if(dat)this.shop.plan=[dat.plan[N.myT],dat.plan[1-N.myT]].map(p=>typeof p==='string'?p:'pist');g.pl.safe=w.time+this.t;this.unspec();if(dat?.late){g.pl.alive=false;g.pl.deadT=3;g.wp.root.visible=false;this.shop.close()}
    const at=[];if(!dat)a.bots.forEach((b,i)=>{const p=S[b.team].shift()||this.base[1].clone();if(b.hu){this.seats.push([b,p]);if(this.side(b.team))at.push(b);return}const G=b.inv;b.kind=G.gun;const e=g.ai.spawn(b.kind,[p.x,p.y,p.z],{team:b.team,name:b.name,prof:b});e.aw=1.2;e.lost=20;e.yaw=look(p)+Math.PI/2;e.set('engage');e.safe=w.time+this.t;e.hp*=this.side(b.team)?1.1:1.2;e.base=e.hp;e.hp+=G.arm;e.max=e.hp;e.far=fam(G.gun)==='sniper'?62:G.gun==='dmr'?46:G.gun==='zb'||G.gun==='bp'?40:34;e.pace=this.side(b.team)?1.22:1.4;e.gren=G.frag;e.flash=G.flash;e.smk=G.smk;e.kit=G.kit;e.tg=g.ai.foes(e)[0]||g.pl;e.site=this.sites[i%2];b.e=e;b.t=0;if(this.side(b.team))at.push(b)});
    this.plan=pick(this.sites);if(Math.random()<.55)g.ai.list.filter(e=>e.team!==this.atk).forEach((e,i)=>e.site=i===1?this.sites[1-this.plan.i]:this.plan);this.slow=T_BUY+(Math.random()<.35?0:rnd(5,17));this.mid=V().lerpVectors(this.base[0],this.plan.p,rnd(.42,.56));const mine=dat?dat.by===N.pid:this.side(0)&&(Math.random()<(at.some(b=>b.hu)?1/(1+at.filter(b=>b.hu).length):.45)||!at.length),hu_=at.filter(b=>b.hu),hp=dat?N.prof(dat.by)||null:mine?a.you:pick(hu_.length&&Math.random()<.5?hu_:at);this.bomb={st:'held',hp,by:mine?'player':hp?.e||null,p:p0.clone(),pr:0,df:0,dby:null};this.ph0='buy';if(N?.host)N.L.send(this.pack());if(!this.bm&&A.mode)this.bm=this.mesh(A.mode.bomb);
    const att=this.side(0);g.ui.banner(sw?'Zmiana stron':`Runda ${this.n}`,(att?mine?'Masz bombę. Podłóż ją na A albo B':'Podłóżcie bombę na A albo B':'Nie dajcie podłożyć bomby')+(g.in.touch?'':`. ${g.in.keys.nm('KeyB')} otwiera sklep`));g.audio.uiTick(520);this.pips();if(!dat?.late)this.shop.open()}
  pips(){const g=this.g,f=t=>{const n=this.aliveOf(t);return Array.from({length:this.a.size},(_,i)=>`<b class="${i<n?CSS[t]:'x'}"></b>`).join('')},s=`Runda ${this.n}, ${this.side(0)?'atakujecie':'bronicie'}`,h=f(0)+`<span>${s}</span>`+f(1);if(this.ph_!==h){this.ph_=h;$('pts').innerHTML=h}}
  who(){const b=this.bomb;return b.by==='player'?{p:this.g.pl.p,yaw:this.g.pl.yaw+Math.PI/2,prof:this.a.you,me:1,team:0}:b.by?{p:b.by.p,yaw:b.by.yaw,prof:b.by.prof,team:b.by.team}:null}
  siteAt(p,k=1){return this.sites.find(s=>flat(p,s.p)<s.r*k&&Math.abs(p.y-s.p.y)<1.6)}
  held(){const i=this.g.in;return!!i.k.KeyF||Object.values(i.tl).some(q=>q.a==='bash')}
  // co gracz może teraz zrobić klawiszem F
  can(){const pl=this.g.pl,b=this.bomb;if(!pl.alive||this.a.done)return null;if(b.st==='held'&&b.by==='player'&&this.ph==='live'&&this.siteAt(pl.p))return'plant';if(b.st==='planted'&&!this.side(0)&&this.ph==='plant'&&pl.p.distanceTo(b.p)<1.9)return'defuse';return null}
  hint(){const c=this.can();return c&&!(this.bomb.pr>0||this.bomb.dby==='player')?{t:c==='plant'?'przytrzymaj, żeby podłożyć bombę':'przytrzymaj, żeby rozbroić bombę',k:1}:null}
  grab(){return!!this.can()}
  // przed ruchem gracza: bezruch na starcie rundy oraz podczas podkładania i rozbrajania
  pre(dt){const g=this.g,i=g.in,b=this.bomb,pl=g.pl,stop=()=>{i.mx=i.mz=0;i.now.delete('jump');i.jumpHeld=false};g.wp.work=null;pl.kneel=false;if(!pl.alive){this.shop.close();return}if(i.hit('shop'))this.shop.on?this.shop.close():this.shop.open();if(this.shop.on)this.shop.input(i);if(this.frozen){stop();i.fire=false;i.now.delete('fire');i.now.delete('grenade');i.now.delete('charge');return}
    const c=this.can(),h=c&&this.held()&&!i.fire;if(c==='plant'){if(h){stop();pl.v.x=pl.v.z=0;if(!b.pr)g.audio.mech('mag');b.pr+=dt/T_PLANT;g.wp.work={k:'plant',v:b.pr};pl.kneel=true;this.tick(b.pr*8,pl.p,1500);if(b.pr>=1){if(this.nt?.guest){b.pr=0;this.nt.L.send(['BX','p'])}else this.plant()}}else b.pr=0}
    else if(c==='defuse'&&(!b.dby||b.dby==='player')){if(h){stop();pl.v.x=pl.v.z=0;if(!b.dby){g.audio.mech('mag');b.df=0;this.d1=0}if(this.nt?.guest&&(this.d1||0)<this.w.time){this.d1=this.w.time+.5;this.nt.L.send(['BX','d1'])}b.dby='player';b.df+=dt/T_DEFUSE*(this.shop.inv.kit?2:1);g.wp.work={k:'defuse',v:b.df,kit:this.shop.inv.kit,t:this.t};pl.kneel=true;const c3=Math.floor(b.df*3+.10);if(c3!==this.cut){if(c3>(this.cut||0))g.audio.mech('pin');this.cut=c3}this.tick(b.df*10,b.p,980);if(b.df>=1){if(this.nt?.guest){b.df=.98;if((this.dst||0)<this.w.time){this.dst=this.w.time+1;this.nt.L.send(['BX','d'])}}else this.defuse()}}else if(b.dby)this.undo()}
    else if(b.dby==='player')this.undo()}
  undo(){this.bomb.dby=null;this.bomb.df=0;if(this.nt?.guest)this.nt.L.send(['BX','d0'])}
  tick(v,p,f){v=Math.floor(v);if(v!==this.tv){this.tv=v;this.g.audio.beep(p,f)}}
  plant(){const b=this.bomb,x=this.who(),s=this.siteAt(x.p,1.4)||this.sites[0],p=(b.by!=='player'&&!b.by?.net&&b.by?.busyAt?.clone())||this.ahead(x);b.p.copy(p);if(this.nt?.host)this.nt.L.send(['BP',x.prof.pid,s.i,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)]);this.planted(x.prof,s)}
  planted(by,site){const b=this.bomb,g=this.g,us=this.side(0),x={prof:by||{pts:0},me:by?.me};b.st='planted';b.site=site;b.pr=0;b.dby=null;b.df=0;b.hp=b.by=null;this.ph='plant';this.t=T_BOMB;this.bt_=0;this.shop.add(by,300);this.score(x,100,'Bomba podłożona','Punkt '+b.site.l,PAY.plant);for(const e of g.ai.list)if(e.alive){e.busy=0;e.think=rnd(.1,.7)}g.ui.banner('Bomba podłożona',us?`Punkt ${b.site.l}. Pilnujcie jej ${T_BOMB} sekund`:`Punkt ${b.site.l}. Rozbrójcie ją: przytrzymaj ${g.in.touch?'przycisk drzwi':g.in.keys.nm('KeyF')} przy bombie`);g.audio.chime(us?1:0);$('match').classList.add('hot')}
  // miejsce tuż przed kucającym, a przy ścianie pod nogami
  ahead(e){const y=e.yaw,f=V(Math.cos(y),0,-Math.sin(y)),w=this.w,o=V(e.p.x,e.p.y+.45,e.p.z),p=o.clone().addScaledVector(f,.62);let fl=w.ray(o,f,.9)?null:w.floorAt(p.x,p.y+.2,p.z);if(fl===null||!(Math.abs(fl-e.p.y)<.35)){p.copy(e.p);fl=w.floorAt(p.x,p.y+.6,p.z)}p.y=fl;return p}
  defuse(){const b=this.bomb,me=b.dby==='player',e=b.dby,x=me?{prof:this.a.you,me:1}:{prof:e.prof};b.st='safe';this.shop.add(x.prof,300);this.score(x,150,'Bomba rozbrojona','',PAY.defuse);this.finish(1-this.atk,'def',x.prof)}
  explode(){const b=this.bomb,g=this.g;b.st='gone';this.w.explode(b.p.clone().add(V(0,.4,0)),'c4',{team:-1});g.rend.flash=Math.max(g.rend.flash,.8);this.finish(this.atk,'boom')}
  lay(p){const b=this.bomb,n=this.w.nav,q=n.cell(p);b.st='down';b.hp=b.by=null;b.pr=0;b.p.copy(q>=0?n.pos(q):p);b.p.y=this.w.floorAt(b.p.x,b.p.y+.8,b.p.z);if(this.side(0))this.g.ui.toast('Bomba leży na ziemi. Podnieście ją')}
  killed(v,k,p){if(k&&k.team!==v.team)this.shop.kill(k);if(this.nt?.guest)return;const b=this.bomb;if(b.st==='held'&&b.hp===v)this.lay(p);if(b.dby&&(v.me?b.dby==='player':b.dby!=='player'&&b.dby.prof===v)){b.dby=null;b.df=0}for(const s of this.sites)if(flat(p,s.p)<18)this.alarm(s)}
  why(c,t,x){return c==='elim'?`${t?'Niebiescy':'Czerwoni'} wyeliminowani`:c==='time'?'Czas minął':c==='none'?'Nie ma kto rozbroić bomby':c==='boom'?'Bomba wybuchła':x?.me?this.bt0<6?'Rozbrojona w ostatniej chwili':'Bomba rozbrojona':`${x?.name||'Obrońca'} rozbraja bombę`}
  // t = wygrana drużyna, c = powód, x = kto rozbroił
  finish(t,c,x){if(this.ph==='post')return;const g=this.g,us=t===0,b_=this.bomb,N=this.nt;this.bt0=this.t;const why=this.why(c,t,x);this.ph='post';this.t=5;if(!N?.guest)this.a.team[t]++;if(N?.host){N.L.send(['BF',t,c,x?.pid??-1,this.a.team[0],this.a.team[1],+this.rt.toFixed(1)]);N.score()}this.log.push([t,this.rt]);this.sum+=this.rt;for(const e of g.ai.list)e.busy=0;this.shop.pay(t,b_.st==='gone'||b_.st==='safe',!!b_.site&&b_.st!=='held'&&b_.st!=='down',this.atk);this.bomb.dby=null;this.bar('');$('match').classList.remove('hot');const last=this.a.team[t]>=this.a.goal;if(!last)g.ui.banner(us?'Runda wygrana':'Runda przegrana',`${why}. Runda trwała ${mmss(this.rt)}`);g.audio.chime(us?1:0);if(us)g.earn(PAY.round,'obj');this.pips()}
  // gdy ktoś zniszczy strop pod bombą, spada ona piętro niżej
  sink(dt){const b=this.bomb;if(b.st!=='down'&&b.st!=='planted')return;if((this.skt=(this.skt||0)-dt)<=0){this.skt=.25;this.sky=this.w.floorAt(b.p.x,b.p.y+.5,b.p.z)}if(this.sky>-4&&b.p.y-this.sky>.3)b.p.y=Math.max(this.sky,b.p.y-7*dt)}
  update(dt){this.badge();this.sink(dt);const g=this.g,a=this.a,w=this.w,b=this.bomb,T=w.time;const G=this.nt?.guest;if(!this.n){if(!G)this.next();return}this.t-=dt;if(this.ph==='live'||this.ph==='plant')this.rt+=dt;if(G){this.t=Math.max(.01,this.t);this.follow()}if(this.nt&&b.st==='held'&&b.hp)b.by=b.hp.me?'player':b.hp.e||null;for(const e of g.ai.list)e.post=this.ph!=='buy'&&e.team!==this.atk&&!e.path;
    if(this.ph==='buy'){if(this.t<=0&&!G)this.go()}
    else if(this.ph==='post'){if(G){}else if(a.team[0]>=a.goal||a.team[1]>=a.goal){if(this.t<3.4)this.over=1}else if(this.t<=0){this.next();return}}
    else{if(b.st==='held'){const q=this.who();if(q)b.p.copy(q.p);else if(!G&&this.rt>2)this.lay(b.p.clone())}if(!G)this.bots(dt);const A_=G?1:this.aliveOf(this.atk),D=G?1:this.aliveOf(1-this.atk);
      if(G&&this.ph==='live'){}else if(this.ph==='live'){if(!A_)this.finish(1-this.atk,'elim');else if(!D)this.finish(this.atk,'elim');else if(this.t<=0)this.finish(1-this.atk,'time')}
      else if(this.ph==='plant'){if(!D)this.finish(this.atk,'none');else if(this.t<=0){if(!G)this.explode()}else{const s=this.t>20?1:this.t>10?.55:this.t>5?.28:.14;if((this.bt_-=dt)<=0){this.bt_=s;g.audio.beep(b.p,1900);if(this.bm){this.lit=.09}}}}}
    // model bomby: na plecach niosącego albo na ziemi
    if(!this.bm&&A.mode)this.bm=this.mesh(A.mode.bomb);const m=this.bm;if(m){m.visible=b.st!=='gone'&&b.st!=='none'&&b.by!=='player'&&!(b.dby==='player'&&g.wp.va.wk>.5)&&!(g.eyes.on&&this.fpv?.busy);if(b.st==='held'&&b.by!=='player'&&b.by){const e=b.by,c=Math.cos(e.yaw),s=Math.sin(e.yaw);if(e.busy&&b.pr>.06){m.scale.setScalar(1);m.position.copy(e.busyAt||this.ahead(e));m.rotation.set(0,e.yaw-Math.PI/2,0)}else{m.scale.setScalar(.62);m.position.set(e.p.x-c*.24,e.p.y+(e.hop||0)+1.02-.45*e.low,e.p.z+s*.24);m.rotation.set(0,e.yaw,Math.PI/2,'YXZ')}}else{m.scale.setScalar(1);m.position.copy(b.p);m.rotation.set(0,.7,0)}if(this.lit>0){this.lit-=dt;if(Math.random()<.5)w.fx.sparks(V(b.p.x,b.p.y+.28,b.p.z),V(0,1,0),1,1.2)}}
    const see=b.st==='planted'||b.st==='down'&&this.side(0)||b.st==='held'&&b.by!=='player'&&this.side(0);if(see){if(b.st==='held'&&b.p.distanceTo(g.pl.p)<6)this.bk.on=0;else this.put(this.bk,b.p,b.st==='held'?2.35:.9,b.st==='planted'?'war':'gold',b.st!=='held')}else this.bk.on=0;for(const s of this.sites){const on=!(b.st==='planted'&&b.site!==s);if(on)this.put(s.m,s.p,b.st==='planted'?2.6:1.9,'gold');else s.m.on=0}
    if(b.pr>0&&b.by==='player')this.bar('Podkładasz bombę',b.pr,'al wk');else if(b.dby==='player')this.bar('Rozbrajasz bombę',b.df,'al wk');else if(b.dby&&this.side(0)===false)this.bar(`${b.dby.prof.name} rozbraja`,b.df,'al');else if(this.bt)this.bar('');
    if((this.pt=(this.pt||0)-dt)<=0){this.pt=.25;this.pips()}this.shop.update(dt);this.spec(dt)}
  // --- boty: podnoszenie, podkładanie i rozbrajanie ---
  bots(dt){const g=this.g,b=this.bomb;if(b.st==='down'){for(const x of this.live())if(x.team===this.atk&&flat(x.p,b.p)<1.25&&Math.abs(x.p.y-b.p.y)<1.6){b.st='held';b.hp=x.prof;b.by=x.e;if(x.me)g.ui.toast('Masz bombę. Podłóż ją na A albo B');else if(this.side(0))g.ui.toast(x.prof.name+' ma bombę');break}}
    if(this.ph==='live'&&b.st==='held'&&b.by&&!hum(b.by)){const e=b.by,s=this.siteAt(e.p,.85);if(s&&!e.fall&&(!e.see||b.pr>.45)){if(!e.busy)e.busyAt=this.ahead(e);e.busy=1;b.pr+=dt/T_PLANT;if(b.pr>=1){e.busy=0;this.plant()}}else{e.busy=0;b.pr=Math.max(0,b.pr-dt*.5)}}
    else if(this.ph==='plant'&&b.dby!=='player'){let e=b.dby;if(e&&(!e.alive||flat(e.p,b.p)>(e.net?3.2:1.9))){e.busy=0;b.dby=e=null;b.df=0}if(e?.net){b.df=Math.min(.99,b.df+dt/T_DEFUSE);e=null}else if(!e&&this.t>T_DEFUSE*.6)for(const x of g.ai.list)if(x.alive&&!x.net&&x.team!==this.atk&&flat(x.p,b.p)<1.5&&Math.abs(x.p.y-b.p.y)<1.6&&(!x.see||this.t<10)){e=b.dby=x;b.df=0;break}if(e&&!e.net){if(e.see&&b.df<.5&&this.t>11){e.busy=0;b.dby=null;b.df=0}else{e.busy=1;e.busyAt=b.p;b.df+=dt/T_DEFUSE*(e.kit?2:1);if(b.df>=1){e.busy=0;this.defuse()}}}}
    // obrońcy przechodzą na drugi punkt, gdy tam są atakujący
    if((this.ht=(this.ht||0)-dt)<=0){this.ht=.5;for(const x of this.live())if(x.team===this.atk)for(const s of this.sites)if(flat(x.p,s.p)<15&&this.w.time-s.heat>1)for(const d of g.ai.list)if(d.alive&&d.team!==this.atk&&d.see&&d.tg?.p===x.p)this.alarm(s);
      if(hum(b.by)){const P=b.by==='player'?g.pl.p:b.by.p;let s=null,d=24;for(const q of this.sites)if(flat(P,q.p)<d){d=flat(P,q.p);s=q}if(s)this.plan=s}}}
  // kontakt przy punkcie: większość obrońców z drugiego punktu od razu rusza na pomoc
  alarm(s){const T=this.w.time,first=T-s.heat>7;s.heat=T;if(first&&this.ph==='live')for(const d of this.g.ai.list)if(d.alive&&d.team!==this.atk&&d.site!==s&&Math.random()<.75){d.site=s;d.think=rnd(.2,1.1)}}
  task(e){return!!e.busy}
  want(e){const b=this.bomb,at=e.team===this.atk,w=this.w,T=w.time;if(this.ph==='post'){return null}
    if(this.ph==='plant'){if(at){const p=this.around(b.p,9,2.5);return p&&{p,t:rnd(2,4),look:null}}if(this.t<T_DEFUSE&&!b.df){const p=this.around(b.p,26,17);return p&&{p,t:2}}return{p:b.dby&&b.dby!==e?this.around(b.p,5,1.6)||b.p:b.p,t:.6}}
    if(at){if(b.st==='down'){const l=this.g.ai.list.filter(x=>x.alive&&x.team===this.atk).sort((x,y)=>flat(x.p,b.p)-flat(y.p,b.p));return l.indexOf(e)<2?{p:b.p,t:.6}:{p:this.around(b.p,7)||b.p,t:rnd(1.4,2.4)}}
      const s=this.plan;if(this.rt+T_BUY<this.slow&&!hum(b.by)&&this.sites.every(q=>T-q.heat>4)){const p=this.around(this.mid,7);if(p)return{p,t:rnd(1.6,3)}}if(b.by===e){const near=flat(e.p,s.p)<16,safe=this.t<45||!near||this.w.time-s.heat>2;return{p:this.around(s.p,safe?s.r*.55:14)||s.p,t:rnd(1,1.8)}}
      if(hum(b.by)&&this.sites.every(q=>flat((b.by==='player'?this.g.pl:b.by).p,q.p)>24)&&this.t>40){const p=this.around((b.by==='player'?this.g.pl:b.by).p,8,2);return p&&{p,t:rnd(1.2,2)}}if(e.smk&&flat(e.p,s.p)<21&&flat(e.p,s.p)>8&&!e.s.act&&T-(this.smT||-99)>5){e.smk=0;this.smT=T;e.toss('smk',V(s.p.x+(this.base[1].x-s.p.x)*.16,s.p.y,s.p.z+(this.base[1].z-s.p.z)*.16));return null}const p=this.around(s.p,s.r*1.7);return p&&{p,t:rnd(1.4,3)}}
    // obrona
    const o=this.sites[1-e.site.i];if(T-o.heat<5&&T-e.site.heat>6&&Math.random()<.45)e.site=o;const s=e.site,p=this.around(s.p,s.r*2.1,s.r*.3);if(!p)return null;const a=Math.atan2(this.base[0].z-s.p.z,this.base[0].x-s.p.x)+rnd(-.9,.9);return{p,t:rnd(6,12),look:V(p.x+Math.cos(a)*12,p.y,p.z+Math.sin(a)*12)}}
  // obrońca, który widzi wroga przy swoim punkcie, zwykle staje i strzela zamiast biegać
  stand(e){return e.team!==this.atk&&this.ph==='live'&&e.see&&flat(e.p,e.site.p)<16&&Math.random()<.67}
  hold(e){const b=this.bomb;if(this.ph==='plant')return{p:b.p,r:e.team===this.atk?11:7};if(b.by===e){const s=this.siteAt(e.p,2.4);return s&&{p:s.p,r:s.r*.8}}if(e.team!==this.atk)return{p:e.site.p,r:12};return null}
  chase(e,K){if(this.ph==='plant')return e.team===this.atk&&e.p.distanceTo(K)<10;if(this.bomb.by===e)return false;return e.p.distanceTo(K)<(e.team===this.atk?16:12)&&Math.random()<.6}
  focus(){return this.bomb.p}
  work(e){const b=this.bomb;return e.busy?b.by===e?{k:'plant',v:b.pr}:{k:'defuse',v:b.df,kit:e.kit,t:this.t}:null}
  map(x,dot,k,S){for(const s of this.sites)this.letter(x,s.p,s.l,'#ffd21f',k,S);const b=this.bomb;if(b.st==='planted'||b.st==='down'&&this.side(0))dot(b.p,b.st==='planted'&&this.w.time*4%1>.5?'#fff':'#ff9d2e',false,5.4);else if(b.st==='held'&&b.by!=='player'&&this.side(0))dot(b.p,'#ff9d2e',false,5.4)}
}
// ---------------------------------------------------------------- Podbój: bilety ubywają za śmierci i za mniejszość punktów
class Conq extends Dom{
  get tix(){return 1}
  constructor(a){super(a);a.team[0]=a.team[1]=a.goal;this.dr=0}
  killed(v){if(this.a.done)return;const t=this.a.team;t[v.team]=Math.max(0,t[v.team]-1)}
  tally(dt){this.acc[0]=this.acc[1]=0;const c=[0,1].map(t=>this.z.filter(z=>z.own===t).length),d=c[0]-c[1];this.lose_=d>0?1:d<0?0:-1;if(d&&!this.a.done&&(this.dr+=dt*Math.abs(d)/2.8)>=1){this.dr--;const t=d>0?1:0;this.a.team[t]=Math.max(0,this.a.team[t]-1)}const L=[0,1].map(t=>this.a.team[t]<=this.a.goal*.15);if(L[0]&&!this.w0){this.w0=1;this.g.ui.banner('Kończą się nam bilety','Przejmijcie więcej punktów')}if(L[1]&&!this.w1){this.w1=1;this.g.ui.banner('Wróg traci ostatnie bilety','Trzymajcie punkty')}}
}
// ---------------------------------------------------------------- Obrona we wspólnej grze: wszyscy gracze razem, a wrogowie przychodzą falami
// Wspólne życia: każda śmierć zabiera jedno, odparta fala dodaje po jednym na gracza. Bez żyć czeka się do następnej fali.
class Waves extends Mode{
  constructor(a){super(a);this.nt=a.nt;this.n=0;this.gap=6;this.rest=0;this.el=0;this.lives=3*this.hum().length}
  hum(){return[this.a.you,...this.a.bots].filter(x=>x.team===0&&(x.me||x.hu))}
  get left(){return this.gap>0?this.gap:this.el}
  zs_(){return['w',this.n,this.rest,Math.round(Math.max(0,this.gap)*10),this.lives]}
  // wróg wraca dopiero z nową falą, a gracz tylko wtedy, gdy zostały życia
  may(b){return b.team!==1||!!b.go}
  back(){return this.ok!==false}
  killed(v){if(v.me)this.ok=this.lives>0;if(this.nt?.guest)return;if(v.team===1){v.go=0;this.rest=Math.max(0,this.rest-1)}else if(v.me||v.hu)this.lives=Math.max(0,this.lives-1)}
  quit(){}
  wave(n){const g=this.g;this.n=n;this.gap=0;this.el=0;g.ui.banner('Fala '+n,this.rest?`${this.rest} przeciwników`:'Nadchodzą');g.audio.uiTick(520);if(!g.pl.alive&&this.a.dead!==0||this.ok===false){this.ok=true;if(!g.pl.alive)this.a.spawnMe()}}
  clear(){const g=this.g;g.wp.refill();g.earn(PAY.round,'obj');g.audio.chime(1);if(this.n<this.a.goal)g.ui.banner(`Fala ${this.n} odparta`,'Amunicja uzupełniona, zaraz następna')}
  update(dt){const g=this.g,a=this.a,N=this.nt,Z=N?.guest&&N.zs?.[0]==='w'?N.zs:null;if(this.gap<=0)this.el+=dt;
    if(N?.guest){if(Z&&Z!==this.lz){this.lz=Z;this.rest=Z[2];this.lives=Z[4];const gp=Z[3]/10;if(Z[1]!==this.n)this.wave(Z[1]);if(gp>0&&this.gap<=0&&this.n)this.clear();this.gap=gp}}
    else if(this.gap>0){if((this.gap-=dt)<=0){const H=this.hum().length,L=a.bots.filter(b=>b.team===1),k=Math.min(L.length,Math.max(3,Math.round((2+(this.n+1)*1.6)*(g.ai.diff.count||1)*(.55+.45*H))));L.sort(()=>Math.random()-.5).forEach((b,i)=>{b.go=i<k?1:0;b.t=.2+i*.45});this.rest=k;this.wave(this.n+1)}}
    else if(this.n&&!this.rest){a.team[0]=this.n;this.lives+=this.hum().length;this.gap=8;this.clear();N?.score()}
    else if(!this.lives&&this.hum().every(x=>x.me?!g.pl.alive:!x.e?.alive)){if((this.end_=(this.end_||0)+dt)>2.5){a.team[1]=a.goal;N?.score()}}else this.end_=0;
    if((this.ut=(this.ut||0)-dt)<=0){this.ut=.25;$('mpos').textContent=this.gap>0?`Fala ${this.n+1} z ${a.goal} za chwilę, życia ${this.lives}`:`Fala ${this.n} z ${a.goal}, wrogów ${this.rest}, życia ${this.lives}`}
    if(!g.pl.alive&&this.ok===false)$('rsp').textContent='Wracasz z następną falą'}
}
const Duel=duelClass(Mode),Desant=desantClass(Dom),Zrzut=zrzutClass(Desant),Chaos=chaosClass(Mode);
// dodatek Chaos do innego trybu: chodzi obok niego i kończy się razem z areną
export const addChaos=a=>{const c=new Chaos(a,1),u=a.update,e=a.end;a.update=function(dt){u.call(this,dt);if(!c.closed&&this.g.cax===c)c.update(dt)};a.end=function(){if(!c.closed)c.end();e.call(this)};return c};
export const FFA=m=>m==='ffa'||m==='duel'||m==='gg';
const GunGame=gunGame(Mode);
export const makeMode=(m,a)=>m==='gg'?new GunGame(a):m==='obr'?new Waves(a):m==='duel'?new Duel(a):m==='conq'?new Conq(a):m==='des'?new(a.g.w.map.loty?Zrzut:Desant)(a):m==='chaos'?new Chaos(a):m==='tags'?new Tags(a):m==='dom'?new Dom(a):m==='bomb'?new Bomb(a):null;
