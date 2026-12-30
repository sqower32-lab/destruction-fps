// Gun Game: każde zabójstwo daje następną broń z listy, a ostatnie trzeba zrobić nożem. Poziom wynika wprost z liczby zabójstw,
// więc we wspólnej grze nic więcej nie trzeba przesyłać: zabójstwa i tak uzgadnia gospodarz.
import {A} from './assets.js';
import {CX} from './cx.js';
import {KIND} from './ai.js';
import {WEAPONS} from './config.js';
// pełna lista: od łatwych pistoletów maszynowych do trudnych rewolwerów; krótka omija podobne bronie
const FULL=['smg','pp','mk','pm','rifle','ks','bp','kt','zb','shotgun','sd','db','lmg','km','dmr','sniper','revolver','de','pistol'],SHORT=['smg','pm','rifle','ks','zb','shotgun','lmg','dmr','sniper','de','pistol'];
export const ladder=n=>(n<=12?SHORT:FULL).slice(0,n-1);
export const gunGame=Mode=>class extends Mode{
  constructor(a){super(a);this.gg=1;this.L=ladder(a.goal);this.l=-1;this.kn=0}
  // poziom gracza: ostatni to nóż
  lv(x){return Math.max(0,Math.min(this.a.goal-1,x.kills))}
  gun(l){return this.L[l]||null}
  watch(){return this.g.ai.list.filter(e=>e.alive)}
  // cios nożem zabiera ofierze jeden poziom
  killed(v,k,p,o){if(o?.melee&&k&&k!==v&&v.kills>0){v.kills--;if(v.me)this.g.ui.toast('Tracisz poziom: dostajesz poprzednią broń')}}
  // zmiana broni gracza: od razu w rękach, z pełnym magazynkiem
  give(l){const g=this.g,w=g.wp,up=l>this.l,k=this.gun(l),B=[k||'pistol'];this.l=l;this.pre_(l);if(w.kn.on&&k){CX.mel=0;w.mlk=0;w.kn.set(false)}for(const q of B){w.inv[q].mag=w.cfg[q].mag;w.inv[q].res=w.cfg[q].reserve}w.belt=w.belt0=B;g.ui.slots(B,w.cfg);if(w.st==='throw'||w.st==='charge'){w.st='idle';w.hld=w.thC=0}w.equip(B[0],true);CX.mel=k?0:1;if(!g.pl.alive)return;const t=`Broń ${l+1} z ${this.a.goal}`;if(!k)g.ui.banner('Nóż!','Ostatnie zabójstwo wygrywa mecz');else if(l||up)g.ui.toast(t+': '+WEAPONS[k].name);if(up&&l)g.audio.chime?.(1)}
  // następna broń wczytuje się wcześniej, żeby zmiana była bez czekania
  pre_(l){for(const i of[l,l+1]){const k=this.gun(i);if(k)A.gun(k)}}
  update(){const g=this.g,w=g.wp,Y=this.a.you,l=this.lv(Y);w.frag=w.flash=w.smk=w.chg=0;if(l!==this.l&&!this.a.done)this.give(l);else if(this.gun(l)&&w.belt[0]!==this.gun(l))this.give(l);CX.mel=this.gun(this.l)||this.a.done?0:1;
    // bot dostaje broń swojego poziomu; u gościa robi to gospodarz
    if(!this.a.nt?.guest)for(const e of g.ai.list){const x=e.prof;if(!x||x.hu||!e.alive)continue;const m=this.lv(x),k=this.gun(m)||'pistol',f=!this.gun(m);x.kind=k;if(e.gk!==k){e.gk=k;e.kind=k;e.k={...KIND[k]};e.s.arm(k);e.mag=e.k.mag;e.far=e.k.far;e.burst=0}if(!!e.kf!==f){e.kf=f;e.fist=f?1:0;e.s.knife(f?'n_kiel':null)}}
    // ktoś doszedł do noża
    const T=this.a.rows()[0];if(!this.kn&&T&&this.lv(T)===this.a.goal-1){this.kn=1;if(!T.me)g.ui.banner(T.name+' ma już nóż','Zatrzymaj go, zanim wygra')}else if(this.kn&&T&&this.lv(T)<this.a.goal-1)this.kn=0}
  pos(r,i){const k=this.gun(this.l+1);return`${i+1}. miejsce, broń ${this.l+1} z ${this.a.goal}${this.gun(this.l)?', potem '+(k?WEAPONS[k].name:'nóż'):''}`}
  end(){CX.mel=0;super.end()}
};
