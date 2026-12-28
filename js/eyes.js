// Widok z oczu bota: te same dłonie, broń i luneta, którymi gra gracz, sterowane ruchem innej postaci. Używa go powtórka i podgląd po śmierci w Bombie.
import * as THREE from 'three';
import {A} from './assets.js';
import {clamp,angDiff,lerp,damp,smooth} from './util.js';
import {VIS,SKINS,GLOVES,POOL} from './skins.js';
import {ACC} from './acc.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export class Eyes{
  constructor(g){this.g=g;this.on=0;this.sv=null;this.bob=this.bobA=this.kp=0;this.v=V()}
  // czyj wygląd: własny, kolegi z sieci albo bota, który ma swój stały zestaw
  dressOf(e,k){const g=this.g;if(!VIS.w||!e)return{};if(e==='player'||e.me){const a=g.set.cls[g.set.ci].att[k];return{p:a?.paint,g:g.set.glove,c:a?.charm,a:g.set.acc||'a_zeg'}}if(VIS.w!==2)return{};const pr=e.prof||e;if(pr.hu){const d=g.net?.L.peers.get(pr.w)?.d;return{p:e.s?.gid||d?.sk,g:d?.gv,a:d?.ac||'a_zeg'}}
    let h=7;for(const c of String(pr.name||''))h=h*31+c.charCodeAt(0)>>>0;const P=(D,n)=>{const l=[0,1,1,2].map(r=>POOL[r].filter(x=>x in D))[h%4];return h%100<n&&l.length?l[(h>>>5)%l.length]:'none'};return{p:P(SKINS,72),g:P(GLOVES,60),a:[null,'a_zeg','a_cyf','a_par','a_kom','a_cwi','a_kor','a_nur','a_sma'][(h>>>9)%9]||'none'}}
  begin(kind,yaw,pt,who){const g=this.g,w=g.wp;if(!this.sv)this.sv={cur:w.cur,ads:w.ads,mag:{},H:w.hands?.on};if(!this.on){w.ads=0;w.spr=0;this.kp=0}
    if(!this.on||w.cur!==kind){w.st='idle';A.gun(kind);w.equip(kind,true);{const q=this.dressOf(who,kind),ok=(D,x)=>typeof x==='string'&&Object.hasOwn(D,x)?x:'none';w.skinOn(kind,ok(SKINS,q.p));w.gloves(ok(GLOVES,q.g));w.acc_(ok(ACC,q.a));w.hang(kind,q.c||'none',0)}w.models[kind].visible=true;this.sv.mag[kind]??=w.inv[kind].mag;w.inv[kind].mag=w.cfg[kind].mag;w.boltO=0}
    this.on=1;this.cy=yaw;this.ct=pt;this.new=1}
  // broń gracza wraca do rąk
  end(){const s=this.sv;{const K=this.g.wp.kn;if(K?.on){K.on=false;K.cl=null;K.g.visible=false;this.g.wp.gun.visible=true}}this.on=0;this.id=null;if(!s)return;this.sv=null;const g=this.g,w=g.wp;if(w.hands&&s.H!==undefined){w.hands.mode='idle';if(w.hands.on!==s.H)w.hands.set(s.H)}for(const k in s.mag)w.inv[k].mag=s.mag[k];w.st='idle';w.scoped=false;w.ads=s.ads;w.spr=0;w.boltO=0;if(s.cur)w.equip(s.cur,true);w.root.visible=false;g.lo.dress()}
  // o: x,y,z = stopy; yaw, pt = kierunek patrzenia; v, a = prędkość i jej kierunek; near = zaraz strzela
  frame(dt,o){const g=this.g,wp=g.wp,p=g.pl,c=g.rend.cam,i=g.in;if(!wp.cfg[o.kind])return false;if(!this.on||this.id!==o.id||wp.cur!==o.kind){this.begin(o.kind,o.yaw,o.pt,o.who);this.id=o.id}
    const d=wp.cfg[o.kind],y0=this.cy,t0=this.ct,r=1-Math.exp(-dt*13);this.cy+=angDiff(this.cy,o.yaw)*r;this.ct+=(o.pt-this.ct)*r;this.kp=damp(this.kp,0,9,dt);const run=o.v>5.2&&!o.near,slow=dt<=0?0:1;
    this.bobA=damp(this.bobA,!o.air&&!o.slide?clamp(o.v/5):0,8,dt);this.bob+=dt*(run?10.6:8.2)*clamp(o.v/4,.4,1.2);wp.work=o.work||null;wp.t+=dt;wp.stT+=dt;wp.cd-=dt;if(wp.st==='pump'&&wp.stT>(d.bolt?.78:.5)||wp.st!=='pump')wp.st='idle';wp.spr=damp(wp.spr,run?1:0,9,dt);wp.ads=clamp(wp.ads+(o.near&&wp.st!=='pump'?1:-1)*dt/d.ads);const S=smooth(wp.ads);
    // bot bez broni pokazuje puste dłonie, a ranny patrzy tuż znad ziemi
    const H=wp.hands,ba=!!H&&!!(o.bare||o.dn);if(H&&H.on!==ba)H.set(ba);this.dn=damp(this.dn||0,o.dn?1:0,this.new?999:7,dt);
    const by=Math.abs(Math.sin(this.bob))*-.036*this.bobA*(1-S*.75),bx=Math.cos(this.bob)*.02*this.bobA*(1-S*.75),s=Math.sin(this.cy),q=Math.cos(this.cy);c.position.set(o.x+q*bx-s*lerp(.10,.52,this.dn),o.y+lerp(1.64-.52*o.cr-.35*o.sl-.58*(o.pn||0),.66,this.dn)+by,o.z-s*bx-q*lerp(.10,.52,this.dn));c.rotation.set(clamp(this.ct+this.kp,-1.4,1.4),this.cy,0,'YXZ');
    const fv=lerp(g.fov*(c.aspect<1?1.12:1),d.fov,S);if(this.new||Math.abs(c.fov-fv)>.02){c.fov=this.new?fv:damp(c.fov,fv,22,dt);c.updateProjectionMatrix()}this.new=0;c.updateMatrixWorld();
    // animacje dłoni czytają stan gracza, więc na czas ich liczenia podstawiony jest stan bota
    const k={alive:p.alive,gr:p.gr,slide:p.slide,cr:p.cr,pr:p.pr,mant:p.mant,lean:p.lean,bob:p.bob,bobA:p.bobA,v:p.v},n=[i.lx,i.ly,i.fire];Object.assign(p,{alive:true,gr:!o.air,slide:o.slide?1:0,cr:o.cr,pr:o.pn||0,mant:null,lean:0,bob:this.bob,bobA:this.bobA,v:this.v.set(Math.cos(o.a)*o.v,0,-Math.sin(o.a)*o.v)});i.lx=-angDiff(y0,this.cy);i.ly=-(this.ct-t0);i.fire=wp.cd>0;
    if(o.kn&&!ba&&wp.kn){const K=wp.kn;if(!K.on||K.k!==o.kn[0]||K.id!==o.kn[1]){K.on=true;K.wear(...o.kn);K.first=1;K.play('draw')}if(K.cl&&(K.tm+=dt)>=K.cl.T){K.cl=null;K.nm=''}if(o.who?.gi_===253&&!K.cl?.h)K.play(Math.random()<.5?'a1':'a2');wp.gun.visible=false;K.g.visible=true;wp.root.visible=true;K.pose(dt)}else if(wp.kn?.on){wp.kn.on=false;wp.kn.cl=null;wp.kn.g.visible=false;wp.gun.visible=true}if(ba){H.mode=o.dn?'down':'idle';H.update(dt,1)}else if(!wp.kn?.on){if(slow)wp.va.update(dt,S,d);wp.dangle?.(dt)}Object.assign(p,k);[i.lx,i.ly,i.fire]=n;g.rend.focus=0;return true}
  muzzle(){return this.g.wp.muzzle()}
  // błysk z lufy trzymanej broni, odrzut i zamek
  shot(){const g=this.g,wp=g.wp,d=wp.d,s=smooth(wp.ads),f=g.rend.cam.getWorldDirection(V());g.w.fx?.muzzle(this.muzzle(),f,(d.pellets>1?.85:.58)*lerp(1,.6,s),d.quiet);wp.cd=60/d.rpm;wp.boltO=1;wp.kz.v+=d.push*46*lerp(1,.62,s);wp.kx.v+=d.rise*22*lerp(1,.42,s);wp.kr.v+=(Math.random()-.5)*d.rise*24;this.kp+=d.kick*.5;if(d.rtype==='cyl')wp.cylT=(wp.cylT||0)+Math.PI/3;if(d.pump){wp.st='pump';wp.stT=0}}
}
