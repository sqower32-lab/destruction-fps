// Życie w rękach: broń cofa się przed ścianą, po ranie od wybuchu ręka przeciera twarz, zmęczenie i rany widać w dłoniach,
// a gdy długo nic się nie dzieje, postać poprawia chwyt, rozciąga palce albo zerka na zegarek. Tylko wygląd: celność i strzał się nie zmieniają.
import * as THREE from 'three';
import {GRP,WEAPONS} from './config.js';
import {M} from './render.js';
import {SIDE} from './arms.js';
import {QX} from './vmanim.js';
import {clamp,damp,smooth,keys} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// [sztywność, tłumienie] spóźnienia za wzrokiem: lekka broń reaguje od razu, ciężka ciągnie się i dłużej uspokaja
const MASA={pistol:[190,18],smg:[150,15.5],rifle:[120,13],shotgun:[112,12.5],dmr:[100,12],sniper:[82,11.5],lmg:[68,10.5],bazooka:[64,10.5],launcher:[84,11]};
const ZEGI=new Set(['a_zeg','a_cyf','a_kom','a_nur','a_sma','a_zlo','a_gei']);
const OT=1.15;let ZEG=null,OSL=null,ROZ=null,PRZ=null;
export class Rece{
  constructor(va){this.va=va;this.w=va.w;this.x=this.y=this.z=this.rx=this.ry=this.rz=0;this.wall=0;this.wt=0;this.n=0;this.fat=0;this.ph=0;this.sh0=0;this.osl=0;this.idle=0;this.fk='';this.ft=0;this.last='';this.mok=0;this.kur=0;this.kk='';this.cur='';ZEG??=QX([.88,.46,-.12],[.02,.22,-.97]);OSL??=QX([.62,.76,-.20],[-.10,.30,-.95]);ROZ??=QX([.30,.62,-.72],[-.86,.46,.10]);PRZ??=QX([.95,.28,-.10],[-.02,.36,-.93]);}
  // spokój: nic nie dzieje się od dawna i gracz niczego nie dotyka
  calm(s){const w=this.w,pl=w.pl,i=w.in,g=w.g;return w.st==='idle'&&s<.02&&pl.gr&&!i.fire&&!i.ads&&pl.v.x*pl.v.x+pl.v.z*pl.v.z<.02&&Math.abs(i.lx)+Math.abs(i.ly)<.0006&&w.cd<-2&&w.w.time-pl.lastHurt>7&&!w.work&&!w.hld&&!this.va.insOn&&!pl.tar&&!pl.hk&&g?.state==='play'}
  step(dt,s,p,sp){const w=this.w,pl=w.pl,W=w.w,va=this.va,cur=w.cur,t=va.t,hip=1-s,full=w.g?.set.bobbing!==false;this.x=this.y=this.z=this.rx=this.ry=this.rz=0;
    if(cur!==this.cur){this.cur=cur;const m=MASA[cur]||MASA[WEAPONS[cur]?.fam]||(SIDE.has(cur)?MASA.pistol:MASA.rifle);va.ix.k=va.iy.k=m[0];va.ix.c=va.iy.c=m[1]}
    // ściana przed lufą: krótki promień co drugą klatkę, na długość broni
    const R=(p.muzzle?.[0]||.45)+.42;if((this.n^=1)){const h=pl.mant||w.st==='down'?null:W.ray(pl.eye,pl.fwd,R,GRP.qSolid);this.wt=h?clamp((R-h.t)/(R-.28)):0}
    this.wall=damp(this.wall,this.wt,this.wt>this.wall?16:9,dt);if(this.wall>.004){const k=smooth(this.wall)*(w.in.fire?.6:1),d=R>.75?1:.45;this.z+=(.075*hip+.045*s)*k;this.y-=.062*k*hip*d;this.x+=.012*k*hip;this.rx+=.20*k*hip*d;this.rz+=.05*k*hip*d;this.ry+=.02*k*hip*d}
    // oddech po biegu i drżenie przy małym zdrowiu
    this.fat=clamp(this.fat+(sp>.5?dt*.17:-dt*.13));const low=pl.alive?clamp(1-pl.hp/(pl.max||100)/.38):0;
    if(full){const f=this.fat,A=hip*(f*.0062+low*.0030);this.ph+=dt*(2.2+f*3.4+low*1.6+Math.sin(t*.7)*low*.9);if(A>.0002&&sp<.6){const b=Math.sin(this.ph),q=Math.max(0,b);this.y+=A*b;this.z+=A*.7*q;this.rx+=A*2.6*b;this.rz+=A*.8*Math.sin(this.ph*.5)}if(low>.02&&hip>.05){const j=low*hip*.0011;this.x+=j*Math.sin(t*41+Math.sin(t*17));this.y+=j*Math.sin(t*37+1);this.rz+=j*5*Math.sin(t*33)}}
    // tylko wybuch, który zranił (pl.bmT z hurt): sam wstrząs nie wystarcza. Kto akurat strzela albo celuje, przeciera twarz, gdy skończy, byle w ciągu 3 sekund
    if(pl.bmT!==this.bm0){this.bm0=pl.bmT;this.cze=pl.bmT?3:0}if(this.cze>0){this.cze-=dt;if(!pl.alive||pl.dn)this.cze=0;else if(full&&t-(this.oT??-99)>4&&!w.in.fire&&!w.in.ads&&s<.1&&w.st==='idle'&&!pl.veh&&!w.work){this.osl=OT;this.oT=t;this.cze=0}}if(this.osl>0){this.osl-=dt;if(w.in.fire||w.in.ads||w.st!=='idle')this.osl=0;const T=OT-this.osl,k=keys(T,[[0,0],[.18,1],[.82,1],[OT,0]]);this.y-=.045*k;this.rx-=.13*k;this.rz-=.10*k}
    // chwila spokoju
    if(full&&this.calm(s)){this.idle+=dt}else{this.idle=0;if(this.fk)this.fk=''}if(!this.fk&&this.idle>13){const L=['chwyt','palce'];if(ZEGI.has(w.wrist?.id))L.push('zegar','zegar');const q=L.filter(k=>k!==this.last);this.fk=q[Math.random()*q.length|0]||L[0];this.last=this.fk;this.ft=0}
    if(this.fk){this.ft+=dt;const T=this.fk==='zegar'?2.6:2.1;if(this.ft>=T){this.fk='';this.idle=-Math.random()*8}else{const k=keys(this.ft,[[0,0],[.35,1],[T-.45,1],[T,0]]);if(this.fk==='zegar'){this.y-=.055*k;this.x+=.03*k;this.rz-=.22*k;this.rx-=.10*k}else if(this.fk==='palce'){this.rz-=.10*k;this.ry-=.05*k}else{const j=Math.sin(this.ft*5.5)*k;this.rz+=.13*k;this.ry-=.09*k;this.y+=.006*j;this.rx+=.02*j}}}
    this.brud(dt,pl,W);return this}
  // lewa dłoń: zwraca pozę palców albo null, a cel wpisuje w wl i wq
  hand(wl,wq){if(this.osl>.02){const T=OT-this.osl,p=keys(T,[[0,[-.14,-.34,-.33]],[.17,[-.085,-.045,-.27]],[.36,[-.080,-.030,-.26]],[.58,[.020,-.040,-.25]],[.80,[.115,-.105,-.29]],[OT,[-.06,-.36,-.34]]]);wl.set(...p);wq.copy(OSL).slerp(PRZ,smooth(clamp((T-.30)/.34))*(1-smooth(clamp((T-.84)/.28))));return['oslona','open']}
    if(this.fk==='zegar'){const T=this.ft;if(T>.12&&T<2.3){wl.set(-.100,-.018+.005*Math.sin(T*3),-.31);wq.copy(ZEG);return['zegar','fist']}}
    if(this.fk==='palce'){const T=this.ft;if(T>.10&&T<1.8){wl.set(-.150,-.165,-.40);wq.copy(ROZ);return['palce',T<.55||T>1.0&&T<1.35?'open':'fist']}}
    return null}
  // rękawice i rękaw: deszcz i woda ciemnieją i błyszczą, kurz z wybuchów i czołgania przykrywa kolor. Dwa mnożniki materiału, bez nowych tekstur
  brud(dt,pl,W){if((this.bT=(this.bT||0)-dt)>0)return;this.bT=.25;const m=M.vm.arms;if(!m?.color)return;const e=this.w.g?.ev,rain=e?.wt==='rain'&&e.wk>.3&&!W.ray(pl.eye,UP,9,GRP.qSolid),wet=rain||pl.p.y<-.35&&W.map.land;this.mok=clamp(this.mok+(wet?rain?.012:.12:-.006));this.kur=clamp(this.kur+((W.shake||0)>.45?.10:0)+(pl.prone||pl.pr>.6?pl.v.x*pl.v.x+pl.v.z*pl.v.z>.3?.010:0:pl.slide>0?.03:0)-(this.mok>.4?.03:.0006));
    if(this.w.g?.set.brud===false)this.mok=this.kur=0;const k=(this.mok*20|0)+'/'+(this.kur*20|0);if(k===this.kk)return;this.kk=k;this.c0??=m.color.clone();this.r0??=m.roughness;const d=1-.48*this.mok,q=this.kur;m.color.setRGB(this.c0.r*d*(1+q*.75),this.c0.g*d*(1+q*.42),this.c0.b*d*(1-q*.08));m.roughness=this.r0*(1-.42*this.mok)*(1+.25*q)}
}
const UP=V(0,1,0);
