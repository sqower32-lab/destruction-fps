// Żołnierz: warianty wyglądu, automat animacji (kierunki ruchu, skok, ślizg, odrzut, trafienia), dłonie na broni, śmierć z klipu lub ragdoll.
import {fill,SIDE as GS} from './arms.js';
import * as THREE from 'three';
import {A,POST,postLoad,onPost} from './assets.js';
import {M,U} from './render.js';
import {GRP,WEAPONS} from './config.js';
import {VIS} from './skins.js';
import {clamp,lerp,damp,smooth,rnd,angDiff} from './util.js';
import {begin,pre,post} from './przeskok.js';
import {initSkel,Pose,B,PA,ID,REST,INV,LIMB,UP,LOW,BODY,LEGS,GRIP} from './skel.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
export const initSoldier=initSkel;
// podchwyt lewej dłoni i dosunięcie kolby do barku dla każdej broni (układ broni: x do przodu, y w górę, z w prawo)
const HOLD=fill({dmr:[.030,-.006,0],revolver:[-.262,-.066,.022],coil:[-.030,-.004,0],rifle:[0,0,0],smg:[-.045,-.004,0],shotgun:[.030,-.008,0],lmg:[.040,-.012,0],sniper:[.020,-.004,0],pistol:[-.262,-.062,.022],bazooka:[-.004,-.040,-.006]},{bp:[-.020,-.004,0],mk:[-.050,-.004,0],pm:[-.010,-.004,0],pp:[-.010,-.004,0]});
const butt=k=>{const g=A.wpn[k].geo.low||A.wpn[k].geo.body;g.boundingBox||g.computeBoundingBox();return g.boundingBox.min.x};
const I4=new THREE.Matrix4(),ST={hit_f:'aj_stf',hit_b:'aj_stb',hit_l:'aj_str',hit_r:'aj_stl'};
// czekający na model: po wczytaniu zmieniają wygląd od razu, chyba że zniknęli albo dostali coś innego
const WAIT=new Set();onPost(k=>{for(const s of WAIT)if(!s.root.parent||s.want!==k){if(!s.root.parent||!s.want)WAIT.delete(s)}else{WAIT.delete(s);s.shape(k)}});
// kto jak wygląda: broń wskazuje specjalistę, a zwykli żołnierze to po części nowe postacie, po części dawny żołnierz
const los=(k,t)=>{const f=WEAPONS[k]?.fam||k,r=Math.random();return f==='sniper'||f==='dmr'?'snaj':f==='lmg'||f==='shotgun'?(r<.7?'pancer':null):f==='smg'&&r<.6?'zwiad':r<.55?(t===0?'szturm':'najem'):null};
export class Soldier{
  constructor(scene,kind,team=1,look){this.scene=scene;this.kind=kind;this.team=team;this.root=new THREE.Group();this.bones=B.map(b=>{const o=new THREE.Bone();o.position.set(...b.o);return o});B.forEach((b,i)=>b.p>=0?this.bones[b.p].add(this.bones[i]):this.root.add(this.bones[i]));this.sk=new THREE.Skeleton(this.bones,INV);{const k=this.sk,u=k.update.bind(k);k.update=()=>{if(k.tk!==U.tick){k.tk=U.tick;u()}}}   // macierze kości liczone raz na klatkę, nie osobno dla cienia i obrazu

    // ciężki pancerz nosi strzelbę; reszta różni się głową i oporządzeniem
    const r=Math.random();this.lk0=POST[look]?'face':look||(kind==='shotgun'?'heavy':team===0?(r<.35?'cap':'face'):(r<.22?'cap':r<.36?'face':'mask'));this.look=look||los(kind,team)||this.lk0;const sp=this.sp=Soldier.suit&&A.suit,g=A.soldier.geo[sp?'space':this.lk0],mt=(sp?M.spaceT:M.team)[team>1?1:team];this.hi=new THREE.SkinnedMesh(g.hi,mt);this.lo=new THREE.SkinnedMesh(g.lo,mt);this.shp=null;this.shape(this.look);for(const m of[this.hi,this.lo]){m.bind(this.sk,new THREE.Matrix4());m.frustumCulled=false;m.boundingSphere=BS;m.layers.set(2);this.root.add(m)}
    // skafander: hełm, plecak i opaski na tych samych kościach
    if(sp){const s=this.su=new THREE.SkinnedMesh(sp[team],M.suit);s.bind(this.sk,new THREE.Matrix4());s.frustumCulled=false;s.boundingSphere=BS;s.layers.set(2);this.root.add(s)}
    this.gun=new THREE.Mesh(A.wpn[kind].geo.low||A.wpn[kind].geo.body,M.gun[kind]);this.gun.layers.set(2);this.root.add(this.gun);scene.add(this.root);
    // żołnierz, którego nie widać ani w obrazie, ani w cieniu, nie potrzebuje macierzy 40 kości
    {const r=this.root,up=r.updateMatrixWorld;r.updateMatrixWorld=f=>{if(this.ly===5&&!f&&!this.rag){r.updateMatrix();r.matrixWorld.multiplyMatrices(r.parent?.matrixWorld||I4,r.matrix);return}up.call(r,f)}}
    this.ps=new Pose();this.old=new Pose();this.q=this.ps.q;this.w=this.ps.w;this.p=this.ps.p;this.sd=GS.has(kind);this.pull=butt('rifle')-butt(kind);this.hold=V(...(HOLD[kind]||HOLD.rifle));
    this.ph=Math.random();this.t=Math.random()*9;this.cr=this.spd=this.wk=this.aim=this.pit=this.air=this.airT=this.sl=this.land=this.kick=this.lean=this.trn=0;this.dx=1;this.dz=0;this.act=null;this.hitT=9;this.dead=null;this.rag=null;this.yaw0=null;this.vl=null;this.vp=this.lw=0;this.bk=this.ld=-1}
  // kształt ciała: k = nazwa postaci, wszystko inne to żołnierz składany z części; postać, której jeszcze nie ma w pamięci, wskoczy po wczytaniu
  shape(k){if(this.sp)return;k=POST[k]?k:null;this.want=k;if(k&&!A.post[k]){postLoad(k);WAIT.add(this);k=null}if(this.shp!==k||!k){this.shp=k;const g=k?A.post[k]:A.soldier.geo[this.lk0];this.hi.geometry=g.hi;this.lo.geometry=g.lo}if(!this.fit)this.hi.material=this.lo.material=this.base(this.dropped)}
  // zwykły materiał ciała (bez stroju); dead = bez poświaty drużyny
  base(dead){const t=this.team>1?1:this.team;return this.sp?(dead?M.space:M.spaceT)[t]:this.shp?M.postac(this.shp,t,dead):(dead?M.soldier:M.team)[t]}
  get hp(){return this.ps.hp}
  setGround(f){this.ground=f}
  // zmiana broni w rękach
  arm(k){this.kind=k;if(this.knk)return;const g=A.wpn[k].geo;this.gun.geometry=g.low||g.body;this.tint();this.sd=GS.has(k);this.pull=butt('rifle')-butt(k);this.hold.set(...(HOLD[k]||HOLD.rifle))}
  // skin broni kolegi; gid = null to broń bez skina
  tint(id=this.gid){this.gid=id;this.gun.material=id&&VIS.w===2?(A.gun(this.kind),M.skinned(this.kind,id)):M.gun[this.kind]}
  // nóż zamiast broni w rękach kolegi; k = null wraca do broni
  knife(k,id){k=k||null;if(k===(this.knk||null)&&(!k||id===this.kni))return;if(!k){this.knk=null;this.arm(this.kind);return}const g=A.kx?.geo(k);if(!g){A.knL?.();return}this.knk=k;this.kni=id;this.gun.geometry=g;this.gun.material=M.knife(VIS.w===2?id:'none')}
  cut(){this.kct=this.t}
  play(n,sp=1){this.act={c:A.soldier.clips[n],n,t:0,sp}}
  // nogi i biodra z klipu; im mocniej ktoś celuje (a), tym dokładniej tułów i lufa zostają tam, gdzie były
  legs(c,t,k,a){const q=this.ps.q;if(k<=0)return;_s.multiplyQuaternions(q[0],q[1]);this.ps.put(c,t,k,LEGS);if(a>.01){_r.multiplyQuaternions(q[0],q[1]).slerp(_s,a);q[1].copy(q[0]).invert().multiply(_r)}}
  hit(side){this.hitS=side;this.hitT=0;this.hitC=A.soldier.clips[side]}
  recoil(k=1){this.kick=Math.min(1.6,this.kick+k)}
  // poza kierowcy liczona raz: biodra w punkcie zero, stopy przed fotelem, dłonie na kierownicy; hd = dłonie [x,y,±z]
  sit(hd=[.40,.24,.13],lg=[.50,-.24,.13]){const P=this.ps;P.begin();P.mix(A.soldier.clips.idle,0,1);P.hp.set(0,0,0);P.turn(0,Z,.10);P.turn(1,Z,-.06);P.fk();for(const[l,z]of[[LIMB.legL,-lg[2]],[LIMB.legR,lg[2]]])P.ik(l,_t.set(lg[0],lg[1],z),_q.identity(),_v.set(.32,.55,z*.6));for(const[l,z]of[[LIMB.armL,-1],[LIMB.armR,1]])P.ik(l,_t.set(hd[0],hd[1],hd[2]*z),_q.setFromAxisAngle(Z,.5),_v.set(.10,-.10,.34*z));this.write();this.gun.visible=false;this.root.visible=true}
  // motocyklista liczony co klatkę: dłonie na skręcającej kierownicy, ciało do wnętrza zakrętu, głowa w pionie, przy dużej prędkości pochylony nad bak
  // o: ln pochylenie (+ w prawo), k schowanie 0..1, st kąt kierownicy, b hamowanie -1..1, air w powietrzu, ft podparcie nogą, y ugięcie, hd uchwyt [x,y,z], fk oś widelca
  ride(o){const P=this.ps,h=clamp(o.ln/.62,-1,1),k=o.k*(1-o.ft),F=o.ft,u=o.air;P.begin();P.mix(A.soldier.clips.idle,0,1);P.hp.set(-.03-.07*k-.05*u+.03*o.b,o.y+.15*u,h*.085-.02*F);
    P.turn(0,Z,-.10-.16*k-.06*u);P.turn(1,Z,-.13-.20*k+.05*F-.06*o.b);P.turn(2,Z,-.08-.14*k+.03*F);P.turn(0,X,h*.07+.03*F);P.turn(1,X,h*.11+.04*F);P.turn(2,X,h*.07+.03*F);const H=ID.head;P.fk();P.turn(H,Z,.16+.40*k);P.turn(H,X,-o.ln*.55-h*.25-.06*F);P.turn(H,Y,-h*.34+o.st*.4*F);P.fk();
    for(const[l,z]of[[LIMB.legL,-1],[LIMB.legR,1]]){const f=z<0?F:0,in_=clamp(h*z);_t.set(o.lg[0]*(1-f)+.12*f,o.lg[1]*(1-f)-.795*f,z*(o.lg[2]*(1-f)+.35*f));P.ik(l,_t,_q.setFromAxisAngle(Z,-.10*(1-f)),_v.set(.62,.30,z*(.16+.42*in_+.10*f)))}
    const c=Math.cos(o.st),s=Math.sin(o.st);for(const[l,z]of[[LIMB.armL,-1],[LIMB.armR,1]]){const x=o.hd[0]-o.fk,w=o.hd[2]*z;_t.set(o.fk+x*c+w*s,o.hd[1],-x*s+w*c);P.ik(l,_t,_q.setFromAxisAngle(Y,o.st+z*.25).multiply(_s.setFromAxisAngle(Z,.28+.25*k)),_v.set(-.10,-.16+.20*k,z*(.40+.10*k)))}
    this.write();this.gun.visible=false}
  stand(){this.gun.visible=true;this.root.scale.setScalar(1);this.root.rotation.set(0,this.root.rotation.y,0)}
  // o: speed, dir (kierunek ruchu względem frontu, + w lewo), crouch, aim 0..1, pitch, air, slide
  update(dt,o,far){
    if(this.rag){this.ragUpdate(dt);return}const C=A.soldier.clips,P=this.ps;this.t+=dt;
    if(o.down&&!this.dead){this.downed(dt,o);return}if(o.emo&&!this.dead){this.emote(dt,o.emo.k,o.emo.t);return}if(this.emk){this.old.copy(this.last);this.bl=.45;this.emk=null}
    if(this.dead){const d=this.dead;d.t+=dt;P.put(d.c,d.t,1);P.from(this.old,1-smooth(d.t/.16));P.fk();this.write();return}
    if(o.prone){this.prone_(dt,o);return}if(this.pnT!==undefined){this.old.copy(this.last);this.pnT=undefined;this.pn=0;this.bl=.5}
    this.cr=damp(this.cr,o.crouch?1:0,9,dt);this.spd=damp(this.spd,o.speed,10,dt);this.aim=damp(this.aim,o.aim,9,dt);this.pit=damp(this.pit,o.pitch||0,10,dt);this.sl=damp(this.sl,o.slide?1:0,13,dt);this.wk=damp(this.wk,o.work?1:0,8,dt);this.kick=damp(this.kick,0,13,dt);
    if(o.vlt){if(!this.vf){this.vf=1;begin(this,o.vlt)}}else this.vf=0;
    // lot i lądowanie
    if(o.air){if(!this.fly){this.fly=1;this.airT=0;/* do susu wychodzi noga, która już jest z przodu */this.lj=P.p[LIMB.legL.c].x>P.p[LIMB.legR.c].x?'aj_leapl':'aj_leapr'}this.airT+=dt;this.air=damp(this.air,1,16,dt)}else{if(this.fly){this.fly=0;this.land=Math.min(1,.45+this.airT*.7);if(A.mv){if(this.lw>.5)this.ph=A.mv[this.lj].ph;else if(this.airT>.5&&o.speed<1.8){this.ld=0;this.land*=.3}}}this.air=damp(this.air,0,18,dt)}this.land=damp(this.land,0,7.5,dt);
    // skręt w miejscu: drobne kroki; skręt w biegu: przechył do środka łuku
    const yaw=this.root.rotation.y,yr=this.yaw0===null?0:clamp(angDiff(this.yaw0,yaw)/Math.max(dt,.004),-8,8);this.yaw0=yaw;this.trn=damp(this.trn,yr,9,dt);
    const v=this.spd,mv=clamp(v/.7),still=1-mv,step=still*clamp((Math.abs(this.trn)-.5)/2.2)*(1-this.cr)*.55;this.lean=damp(this.lean,clamp(-this.trn*v*.012,-.16,.16),8,dt);
    // wygładzony kierunek ruchu -> udziały chodów: przód, tył, boki
    this.dx=damp(this.dx,Math.cos(o.dir||0),9,dt);this.dz=damp(this.dz,Math.sin(o.dir||0),9,dt);let f=Math.max(0,this.dx),b=Math.max(0,-this.dx),s=Math.abs(this.dz);const n=f+b+s||1;f/=n;b/=n;s/=n;const a=this.aim,c=this.cr,rw=clamp((v-2.05)/1.3),st=this.dz>=0?C.strafe_l:C.strafe_r;
    const G=this.G;let k=0;const g=(cl,w)=>{if(w>.01){G[k++]=cl;G[k++]=w}};
    if(mv>.01){const m=mv*(1-c);g(C.walk,m*f*(1-rw)*(1-a));g(C.walk_aim,m*f*(1-rw)*a);g(C.run,m*f*rw*(1-a));g(C.jog,m*f*rw*a);g(C.back,m*b);g(st,m*s);g(C.crouch_walk,mv*c)}
    const MV=A.mv,sp=MV?clamp((v-4.5)/1.2)*mv*(1-c)*f*rw*(1-a):0;let sw=0,sd=0;for(let i=0;i<k;i+=2){sw+=G[i+1];sd+=G[i+1]*G[i].speed*G[i].T}if(sp>.02)sd+=sp*(MV.aj_sprint.v*MV.aj_sprint.T-C.run.speed*C.run.T);
    // wspólna faza kroku wynika z prędkości i długości kroku, więc stopy nie ślizgają się po podłożu
    const rev=c>.5&&this.dx<-.25?-1:1;if(sw>0)this.ph=(this.ph+rev*v*sw/sd*dt+1)%1;else if(step>.02)this.ph=(this.ph+(.7+Math.abs(this.trn)*.22)*dt)%1;
    P.begin();P.mix(C.idle,this.t,still*(1-c)*(1-a));P.mix(C.aim,this.t,still*(1-c)*a);P.mix(C.crouch,this.t,still*c);for(let i=0;i<k;i+=2)P.mix(G[i],this.ph*G[i].T,G[i+1]);if(step>.02)P.mix(this.trn>0?C.strafe_l:C.strafe_r,this.ph*C.strafe_l.T,step);
    // sprint: dłuższy krok i mocniejsze pochylenie, broń zostaje w rękach tak jak w biegu
    if(sp>.02)P.put(MV.aj_sprint,(this.ph+MV.aj_sprint.off)*MV.aj_sprint.T,sp,LEGS);
    // nagłe zatrzymanie z biegu: noga hamuje z przodu, ciało dochodzi do pionu
    {const s=o.speed;this.vp=damp(this.vp||0,s,s>this.vp?8:3.2,dt);if(MV&&this.vp>3.4&&s<.8){if(this.dx>.6&&c<.5&&!o.air&&!this.vl)this.bk=0;this.vp=0}if(this.bk>=0){this.bk+=dt;const w=smooth(clamp(this.bk/.08))*(1-smooth(clamp((this.bk-.42)/.30)))*(1-clamp(v/2.6))*(1-this.air);if(this.bk>.74||s>2.5)this.bk=-1;else this.legs(MV.aj_brake,this.bk,w,a)}}
    // ranny kuśtyka: nogi i biodra z nagranego chodu, a tułów dalej celuje
    this.hu=damp(this.hu||0,o.hurt&&A.mv?.limp_run?1:0,3.5,dt);if(this.hu>.02){const M_=A.mv,h=this.hu*(1-c)*(1-this.air)*(1-this.sl),r=clamp((v-1.4)/1.0),L_=r>.5?M_.limp_run:M_.limp_walk;_s.copy(P.q[0]);this.lp=((this.lp||0)+rev*Math.min(v/(r>.5?1.46:.97),2.1)*dt+1)%1;P.put(M_.hurt_idle,this.t,h*still,LOW);P.put(L_,this.lp*L_.T,h*mv*(f+b+s*.35),LOW);P.q[1].premultiply(_r.copy(P.q[0]).invert().multiply(_s));P.turn(1,Z,-.10*h);P.turn(ID.head,Z,.07*h)}
    if(this.air>.02){P.put(C.jump,this.airT+.02,this.air);/* w biegu sus, przy długim locie nogi szukają ziemi */if(MV){this.lw=clamp((v-2.6)/1.4)*f*(1-c);if(this.lw>.02)this.legs(MV[this.lj||'aj_leapl'],Math.min(this.airT*.85,.52),this.air*this.lw,a);const w=this.air*smooth(clamp((this.airT-.62)/.35));if(w>.02)this.legs(MV.aj_fall,clamp(this.airT-.62)*.45,w,a)}}
    if(this.ld>=0){this.ld+=dt;const w=smooth(clamp(this.ld/.07))*(1-smooth(clamp((this.ld-.28)/.45)))*(1-clamp(v/2.2))*(1-this.air)*(1-c*.6);if(this.ld>.73)this.ld=-1;else if(a>.5)this.legs(MV.aj_land,this.ld*1.1,w,a);else P.put(MV.aj_land,this.ld*1.1,w,BODY)}if(this.sl>.02)P.put(C.slide,this.t,this.sl);
    if(this.act){const q=this.act;q.t+=dt*q.sp;P.put(q.c,q.t,clamp(Math.min(q.t*7,(q.c.T-q.t)*(q.m?3:6)))*(q.m?(1-c*.7)*(1-this.air)*(1-this.sl):1),q.m||UP);if(q.t>=q.c.T)this.act=null}
    this.hitT+=dt;if(this.hitC&&this.hitT<this.hitC.T)P.add(this.hitC,this.hitT,1);
    // przy kucaniu nogi obracają się w kierunku ruchu, tułów zostaje na celu
    if(c>.05&&mv>.05){const d=clamp(Math.atan2(this.dz*rev,Math.abs(this.dx)+.001),-1,1)*c*mv;_s.copy(P.q[0]);P.q[0].premultiply(_q.setFromAxisAngle(Y,d));P.q[1].premultiply(_r.copy(P.q[0]).invert().multiply(_s))}
    // ruch dodatkowy: ciężar ciała przy ruszaniu i hamowaniu, głowa wyprzedza skręt, a w spokoju rozgląda się
    if(!far){const m=1/Math.max(dt,.004),vf=v*this.dx,vl=v*this.dz,fr=(1-this.air)*(1-this.sl);this.af=damp(this.af||0,clamp((vf-(this.vf0??vf))*m,-14,14),7,dt);this.al=damp(this.al||0,clamp((vl-(this.vl0??vl))*m,-14,14),7,dt);this.vf0=vf;this.vl0=vl;const l1=clamp(this.af*.012,-.14,.15)*fr,l2=clamp(this.al*.011,-.12,.12)*fr;if(Math.abs(l1)+Math.abs(l2)>.004){P.turn(0,Z,-l1);P.turn(0,X,-l2);P.hp.x+=l1*.85;P.hp.z-=l2*.85}
      if((this.hlT=(this.hlT||0)-dt)<=0){this.hlT=rnd(1.1,3.4);this.hy=Math.random()<.35?0:rnd(-.8,.8);this.hz=rnd(-.10,.10)}const lk=still*(1-a)*(1-c*.4)*(this.act?0:1);this.hl=damp(this.hl||0,this.hy*lk+clamp(this.trn*.11,-.42,.42)*(1-a*.6),5.5,dt);this.hv=damp(this.hv||0,this.hz*lk,4,dt);if(Math.abs(this.hl)>.004){P.turn(ID.neck,Y,this.hl*.4);P.turn(ID.head,Y,this.hl*.6);P.turn(2,Y,this.hl*.12*lk-clamp(this.trn*.045,-.16,.16)*(1-a))}if(Math.abs(this.hv)>.004)P.turn(ID.head,Z,this.hv)}
    if(Math.abs(this.lean)>.004)P.turn(0,X,this.lean);const pt=this.pit*Math.max(a,this.act?.5:0)-this.kick*.02;P.turn(1,Z,pt*.45);P.turn(2,Z,pt*.55);
    const wk=this.wk>.02?smooth(this.wk):0;if(wk){P.turn(1,Z,-.30*wk);P.turn(2,Z,-.24*wk);P.turn(ID.head,Z,-.16*wk)}
    // odrzut i dosunięcie kolby
    const wi=ID.weapon;_v.copy(X).applyQuaternion(P.q[wi]);P.wp.addScaledVector(_v,(this.sd?.02+.13*a:this.pull)-this.kick*.030);if(this.kick>.02){_q.setFromAxisAngle(Z,this.kick*.035);P.q[wi].multiply(_q)}
    if(this.vl)pre(this,dt,P);
    // schodzenie: biodra opadają za niższą stopą, więc noga na dolnym stopniu nie wisi w powietrzu
    this.gd=damp(this.gd||0,far||this.air>.3||this.vl?0:clamp(this.gl_||0,-.16,0),9,dt);P.hp.y+=this.gd;const dip=this.land*.13-this.gd;P.hp.y-=this.land*.13;if(this.dnT!==undefined){this.old.copy(this.last);this.dnT=undefined;this.bl=.55}if(this.bl>0){this.bl-=dt;P.from(this.old,smooth(this.bl/.55))}P.fk();
    // przy bombie: dłonie pracują przy ziemi, a broń wisi na plecach
    if(wk){const T=this.t;for(const[l,z,f]of[[LIMB.armL,-1,0],[LIMB.armR,1,2.1]]){const m=Math.sin(T*(z>0?9:2.3)+f),g=_t.set(.52+.018*m*(z>0?1:.4),.30+.026*Math.max(0,m)*(z>0?1:.3),.085*z+.022*Math.sin(T*3.1+f)).lerp(P.p[l.c],1-wk);_q.copy(P.w[l.c]).slerp(z>0?WHR:WHL,wk);P.ik(l,g,_q)}}
    if(!far){if(wk<.5)this.hands();const L=[LIMB.legL,LIMB.legR],gr=this.ground&&this.air<.3&&this.sl<.3&&!this.vl;let lo=0;for(const l of L){const p=P.p[l.c];let dy=gr?this.ground(p):0;if(dy<lo)lo=dy;/* stopa w powietrzu patrzy krok dalej: na schodach kolano idzie wyżej, zanim stopa trafi na stopień */if(gr&&mv>.3&&p.y-this.gd>.15){const a=this.ground(_v.set(p.x+.20*this.dx,p.y,p.z+.20*this.dz));if(a>dy+.05&&a<.5)dy=a}const up=Math.max(dip+(Math.abs(dy)>.025?clamp(dy,-.3,.35):0),gr?.087+Math.max(0,dy)-p.y:-1);if(Math.abs(up)>.004){_t.copy(p);_t.y+=up;P.ik(l,_t)}}this.gl_=lo}
    if(this.vl)post(this,P);
    this.write()}
  // ranny: na kolanach i jednej ręce, drugą trzyma się za brzuch; w ruchu czołga się na czworakach
  downed(dt,o){const P=this.ps,q=P.q;if(this.dnT===undefined){this.old.copy(P);this.dnT=0;this.dk=0}this.dnT+=dt;const v=o.speed||0,T=this.t,k=smooth(this.dnT/.6),m=this.dk=damp(this.dk,v>.12?1:0,5,dt);this.ph=(this.ph+v*dt/.74)%1;const a=this.ph*6.283,s=Math.sin(a),c=Math.cos(a),b=Math.sin(T*2.3)*.007;
    P.begin();P.mix(A.soldier.clips.idle,0,1);P.hp.set(-.05+.02*m,.40-.05*m+b,.02*s*m);q[0].setFromAxisAngle(Z,-1.06-.14*m);q[1].setFromAxisAngle(Z,-.16);q[2].setFromAxisAngle(Z,-.06+b*2);q[ID.neck].setFromAxisAngle(Z,.40);q[ID.head].setFromAxisAngle(Z,.44+.10*Math.sin(T*.9)*(1-m));P.turn(0,X,.05*c*m+.09*(1-m));P.fk();
    for(const[l,z,g]of[[LIMB.legL,-1,s],[LIMB.legR,1,-s]])P.ik(l,_t.set(-.50+.12*g*m,.075+Math.max(0,(z<0?c:-c))*.045*m,.125*z),_q.setFromAxisAngle(Z,-2.55),_v.set(.55,-1,.12*z));
    const R=_t.set(.66-.13*s*m,.055+Math.max(0,-c)*.07*m,.19);P.ik(LIMB.armR,R,WHR,_v.set(-.5,.25,.6));_t.set(.60+.13*s,.055+Math.max(0,c)*.07,-.19);_t.lerp(_v.set(.27,.41,-.015),1-m);P.ik(LIMB.armL,_t,WHL,_v.set(-.5,.1,-.6));
    if(k<1)P.from(this.old,1-k);P.fk();(this.last??=new Pose()).copy(P);this.write()}
  // leżenie na brzuchu: broń zostaje tam, gdzie przy celowaniu na stojąco względem głowy, a reszta ciała kładzie się za nią
  prone_(dt,o){const P=this.ps,C=A.soldier.clips,q=P.q,wi=ID.weapon;if(this.pnT===undefined){this.old.copy(P);this.pnT=0;this.pm_=0}this.pnT+=dt;const v=o.speed||0,T=this.t,k=smooth(this.pnT/.42),m=this.pm_=damp(this.pm_,v>.15?1:0,6,dt);this.pn=k;this.cr=damp(this.cr,1,9,dt);this.spd=damp(this.spd,v,10,dt);this.pit=damp(this.pit,clamp(o.pitch||0,-.35,.6),10,dt);this.kick=damp(this.kick,0,13,dt);this.ph=(this.ph+v*dt/1.1)%1;const a=this.ph*6.283,s=Math.sin(a);
    P.begin();P.mix(C.idle,0,1);P.put(C.aim,T,1,UP);if(this.act){const c=this.act;c.t+=dt*c.sp;P.put(c.c,c.t,clamp(Math.min(c.t*7,(c.c.T-c.t)*6)),UP);if(c.t>=c.c.T)this.act=null}this.hitT+=dt;P.fk();const hd=P.p[ID.head],W=_wq.copy(P.w[wi]),D=_wd.copy(P.p[wi]).sub(hd);
    P.hp.set(-.70,.17+.012*Math.abs(s)*m,.03*s*m);P.turn(0,Z,-1.46);P.turn(0,Y,.10*s*m);P.turn(1,Z,.34);P.turn(2,Z,.44+.012*Math.sin(T*1.7));P.turn(ID.neck,Z,.26);P.turn(ID.head,Z,.34+this.pit*.4);for(const[i,z,g]of[[LIMB.legL.a,-1,s],[LIMB.legR.a,1,-s]]){P.turn(i,Y,z*(.20+.22*Math.max(0,g)*m));P.turn(i,Z,.02)}
    P.fk();const R=_q.setFromAxisAngle(Z,this.pit-this.kick*.02),p=PA[wi],at=_t.copy(D).applyQuaternion(R).add(P.p[ID.head]);at.x+=.02-this.kick*.03;at.y=Math.max(at.y,.20);P.wp.copy(at.sub(P.p[p]).applyQuaternion(_r.copy(P.w[p]).invert()));q[wi].copy(P.w[p]).invert().multiply(R.multiply(W));P.fk();
    for(const l of[LIMB.legL,LIMB.legR]){const f=P.p[l.c];if(f.y<.06){_t.copy(f);_t.y=.07;P.ik(l,_t)}}
    if(k<1){P.from(this.old,1-k);P.fk()}this.hands();P.fk();(this.last??=new Pose()).copy(P);this.write()}
  // dłonie dociśnięte do chwytu i łoża, chyba że klip właśnie je prowadzi (magazynek, granat)
  hands(){if(this.knk){this.knHands();return}const P=this.ps,wi=ID.weapon;for(const c of['R','L']){const g=c==='R'?P.gr:P.gl;if(g<.02)continue;const l=LIMB['arm'+c],G=GRIP[c];_t.copy(G.p);if(c==='L')_t.add(this.hold);_t.applyQuaternion(P.w[wi]).add(P.p[wi]);_q.multiplyQuaternions(P.w[wi],G.q);if(g<.98){_t.lerp(P.p[l.c],1-g);_q.slerp(P.w[l.c],1-g)}P.ik(l,_t,_q)}}
  // garda z nożem: ostrze z przodu, wolna dłoń osłania; przy ciosie ręce prowadzi klip
  knHands(){const P=this.ps,h=P.p[ID.head],w=this.knw=lerp(this.knw??1,this.act?0:1,.22),T=(this.t-(this.kct??-9))/.42,cu=T<1?T<.25?-Math.sin(T*2*Math.PI):Math.sin((T-.25)/.75*Math.PI):0,wu=Math.max(0,-cu),st=Math.max(0,cu);if(!KH){const X_=A.kx;/* przejście z dłoni postaci na dłoń z oczu gracza */KH={R:Q().copy(GRIP.R.q).invert().multiply(QXS([1,-.10,-.04],[.05,.10,1])),q:{n_kiel:X_.hq([.52,.72,-.46],[.70,-.10,-.70]),n_szpon:X_.hq([0,-.74,.66],[.95,.18,-.20])}};KH.Ri=KH.R.clone().invert()}
    for(const[c,z]of[['R',1],['L',-1]]){const l=LIMB['arm'+c];_t.set(h.x+(z>0?.36-.10*wu+.20*st:.27),Math.max(.12,h.y-(z>0?.30-.22*wu-.05*st:.36)),h.z+(z>0?.17+.16*wu-.26*st:-.15));if(z>0){_q.copy(KH.q[this.knk]||KH.q.n_kiel).multiply(KH.Ri);if(cu)_q.premultiply(_wq.setFromAxisAngle(Y,wu*-.6+st*1.1))}else _q.copy(P.w[l.c]);_t.lerp(P.p[l.c],1-w);if(z>0)_q.slerp(P.w[l.c],1-w);P.ik(l,_t,_q)}}
  write(){const P=this.ps;for(let i=0;i<B.length;i++)this.bones[i].quaternion.copy(P.q[i]);this.bones[0].position.copy(P.hp);if(!this.dropped&&this.wk>.45){const c=ID.chest;this.gun.position.set(-.19,.06,0).applyQuaternion(P.w[c]).add(P.p[c]);this.gun.quaternion.copy(P.w[c]).multiply(SLING)}else if(!this.dropped&&this.knk&&KH){const c=LIMB.armR.c;A.kx.seat(this.knk,_t,_q);_wq.copy(P.w[c]).multiply(KH.R);this.gun.position.copy(_t).applyQuaternion(_wq).add(P.p[c]);this.gun.quaternion.copy(_wq).multiply(_q)}else if(!this.dropped){const w=ID.weapon;this.gun.position.copy(P.p[w]);this.gun.quaternion.copy(P.w[w])}}
  // położenie kości w układzie postaci z przesunięciem (kolidery, efekty)
  at(n,o,x=0,y=0,z=0){const i=ID[n];return o.set(x,y,z).applyQuaternion(this.ps.w[i]).add(this.ps.p[i])}
  // blisko widać pełną siatkę, ale cień zawsze rzuca uproszczona; ly: 2 w kadrze, 4 sam cień, 5 nic
  lod(d,lim){const n=d<lim;if(n!==this.nr){this.nr=n;this.mask(this.ly??2)}}
  mask(ly){this.ly=ly;if(this.hid){this.hi.visible=this.lo.visible=false;if(this.su)this.su.visible=false;this.gun.layers.set(ly);return}const n=this.nr&&ly===2;this.hi.visible=n;this.hi.layers.set(0);this.lo.visible=ly!==5;this.lo.layers.set(n?4:ly);if(this.su){this.su.visible=ly!==5;this.su.layers.set(ly)}this.gun.layers.set(ly)}
  muzzle(o){const m=A.wpn[this.kind].pts.muzzle;return o.set(m[0],m[1],m[2]).applyQuaternion(this.gun.quaternion).add(this.gun.position).applyMatrix4(this.root.matrixWorld)}
  dropGun(w){if(this.dropped)return;if(this.knk)this.knife(null);this.dropped=true;if(!this.fit)this.hi.material=this.lo.material=this.base(1);this.root.updateMatrixWorld(true);const p=V(),q=Q();this.gun.getWorldPosition(p);this.gun.getWorldQuaternion(q);this.root.remove(this.gun);this.scene.add(this.gun);this.gun.position.copy(p);this.gun.quaternion.copy(q);const R=w.R;this.gb=w.rw.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinvel(rnd(-1,1),1,rnd(-1,1)).setAngvel({x:rnd(-4,4),y:rnd(-4,4),z:rnd(-4,4)}).setAngularDamping(1));w.rw.createCollider(R.ColliderDesc.cuboid(.42,.05,.025).setTranslation(.1,0,0).setCollisionGroups(GRP.debris).setDensity(1).setFriction(.9),this.gb)}
  // mocne trafienie albo wybuch, po którym ktoś stoi dalej: traci równowagę w stronę, w którą go pchnęło, i łapie ją krokiem
  stag(){const c=A.mv?.[this.spd>2.2&&this.dx>.3?'aj_stb':ST[this.hitS]||'aj_stf'];if(c&&!this.act)this.act={c,n:'stag',t:0,sp:1.3,m:BODY}}
  die(w,clip){this.old.copy(this.ps);this.dead={c:A.mv?.[clip]||A.soldier.clips[clip]||A.soldier.clips.death_back,t:0};this.dropGun(w)}
  // ragdoll Rapier: 10 brył, przeguby kuliste i zawiasowe z limitami
  ragdoll(w,imp,at){this.dropGun(w);this.root.updateMatrixWorld(true);const R=w.R,rq=Q(),rp=V();this.root.getWorldQuaternion(rq);this.root.getWorldPosition(rp);const D=[['hips','neck',.15,.24,.19,2.2,'chest'],['head',null,.09,.11,.09,.8],['armL','foreL',.05],['foreL','handL',.045],['armR','foreR',.05],['foreR','handR',.045],['thighL','shinL',.08],['shinL','footL',.06],['thighR','shinR',.08],['shinR','footR',.06]];this.rb={};
    for(const[a,b,r,h,d,dn,wb]of D){const i=ID[a],e=b?REST[ID[b]]:REST[i].clone().add(V(0,.16,0)),mid=REST[i].clone().add(e).multiplyScalar(.5),off=mid.clone().sub(REST[i]),ww=rq.clone().multiply(this.w[wb?ID[wb]:i]),bp=this.p[i].clone().applyQuaternion(rq).add(rp),c=off.clone().applyQuaternion(ww).add(bp),bd=w.rw.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x,c.y,c.z).setRotation(ww).setLinearDamping(.25).setAngularDamping(2.2).setLinvel(imp.x*(.8+Math.random()*.4),imp.y*(.8+Math.random()*.4),imp.z*(.8+Math.random()*.4)));
      const len=e.distanceTo(REST[i]),cd=h?R.ColliderDesc.cuboid(r,h,d):R.ColliderDesc.capsule(Math.max(.02,len/2-r*.8),r).setRotation(Q().setFromUnitVectors(Y,e.clone().sub(REST[i]).normalize()));w.rw.createCollider(cd.setCollisionGroups(GRP.rag).setDensity(dn||1).setFriction(.95),bd);this.rb[a]={bd,mid,i}}
    const J=(a,b,ax,lo,hi)=>{const A1=this.rb[a],B1=this.rb[b],j=REST[ID[b]],p1=j.clone().sub(A1.mid),p2=j.clone().sub(B1.mid);const jd=ax?R.JointData.revolute(p1,p2,ax):R.JointData.spherical(p1,p2);if(ax){jd.limitsEnabled=true;jd.limits=[lo,hi]}w.rw.createImpulseJoint(jd,A1.bd,B1.bd,true)};
    J('hips','head');J('hips','armL');J('hips','armR');J('hips','thighL');J('hips','thighR');J('armL','foreL',LIMB.armL.n0,-.05,2.3);J('armR','foreR',LIMB.armR.n0,-.05,2.3);J('thighL','shinL',LIMB.legL.n0,-.05,2.2);J('thighR','shinR',LIMB.legR.n0,-.05,2.2);
    if(at)this.rb.hips.bd.applyTorqueImpulse({x:rnd(-1,1)*.4,y:rnd(-1,1)*.3,z:rnd(-1,1)*.4},true);this.rag={t:0,w};this.root.position.set(0,0,0);this.root.rotation.set(0,0,0);this.root.updateMatrixWorld(true);this.ragUpdate(0)}
  ragUpdate(dt){const g=this.rag;if(g.off)return;g.t+=dt;const W={};let sl=true;for(const k in this.rb){const b=this.rb[k],r=b.bd.rotation();W[b.i]=Q().set(r.x,r.y,r.z,r.w);sl=sl&&b.bd.isSleeping()}const h=this.rb.hips,t=h.bd.translation();this.ps.hp.copy(REST[0]).sub(h.mid).applyQuaternion(W[0]).add(t);for(let i=0;i<B.length;i++){const p=PA[i];if(W[i]){this.w[i].copy(W[i]);p<0?this.q[i].copy(W[i]):this.q[i].copy(this.w[p]).invert().multiply(W[i])}else{this.q[i].slerp(_q.set(0,0,0,1),Math.min(1,dt*6));this.w[i].multiplyQuaternions(this.w[p],this.q[i])}}this.write();if(g.t>7||g.t>2&&sl){for(const k in this.rb)g.w.rw.removeRigidBody(this.rb[k].bd);g.off=1}}
  syncGun(){if(this.gb){this.gun.position.copy(this.gb.translation());this.gun.quaternion.copy(this.gb.rotation())}}
  remove(w){this.scene.remove(this.root);this.scene.remove(this.gun);this.gone=1;if(this.gb){w.rw.removeRigidBody(this.gb);this.gb=null}if(this.rag&&!this.rag.off){for(const k in this.rb)w.rw.removeRigidBody(this.rb[k].bd);this.rag.off=1}this.sk.dispose()}
}
// gotowa kula otaczająca: bez niej three przeliczało na procesorze skórę każdej nowej postaci
const BS=new THREE.Sphere(V(0,1,0),2.2);
const _q=Q(),_r=Q(),_s=Q(),_v=V(),_t=V(),_wq=Q(),_wd=V();
let KH=null;const QXS=(x,y)=>{const a=V(...x).normalize(),z=V().crossVectors(a,V(...y)).normalize(),b=V().crossVectors(z,a);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a,b,z))};
const SLING=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,.8,.6),V(0,.6,-.8),V(-1,0,0))),WHL=Q().setFromEuler(new THREE.Euler(.2,.15,-.75)),WHR=Q().setFromEuler(new THREE.Euler(-.2,-.15,-.75));
Soldier.prototype.G=[];
