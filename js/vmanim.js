// Animacje z oczu gracza: bezwładność broni, chód, sprint, ślizg, wspinaczka, dobycie, przeładowania, granat, uderzenie, oglądanie broni.
// Lewa dłoń ma cel w układzie broni albo kamery; przy zmianie celu różnica zanika (mieszanie bezwładnościowe), więc nic nie przeskakuje.
import {KICK,kickAt,boltAt} from './gunact.js';
import * as THREE from 'three';
import {M,U} from './render.js';
import {A} from './assets.js';
import {Lcd} from './charms.js';
import {fam,fill,SIDE} from './arms.js';
import {GRP} from './config.js';
import {Rece} from './rece.js';
import {clamp,damp,lerp,smooth,Spring,keys} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
export const QX=(x,y)=>{const a=V(...x).normalize(),z=V().crossVectors(a,V(...y)).normalize(),b=V().crossVectors(z,a);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a,b,z))};
const QYH=Q().setFromAxisAngle(V(0,1,0),Math.PI/2),HR=QX([1,-.10,-.04],[.05,.10,1]),I4=Q();
// chwyty lewej dłoni na broni: poza palców, obrót (palce, grzbiet), nadgarstek względem punktu chwytu (x do przodu, y w górę, z w prawo)
const HOLD={cup:['wrap',QX([.863,.388,.324],[.206,.315,-.926]),[-.0618,-.0218,-.0530]],vert:['vgrip',QX([.848,.349,.399],[.397,.082,-.914]),[-.0449,-.0208,-.0519]],pis:['pis2',QX([.800,.300,.520],[.520,.090,-.850]),[-.045,-.056,-.058]],mag:['mag',QX([.85,.38,.25],[.15,.10,-.97]),[-.050,-.022,-.055]],shell:['pinch',QX([.62,.45,.62],[-.35,-.70,.60]),[-.072,-.050,-.050]],bolt:['pinch',QX([.30,.45,.84],[.15,.80,-.55]),[-.026,-.013,-.104]],slap:['rest',QX([.55,.70,.45],[-.25,.10,-.96]),[-.038,-.040,-.047]]};
if(globalThis.__TEST)globalThis.__HOLD={HOLD,QX};
const DIST=fill({dmr:.155,revolver:.40,coil:.215,rifle:.215,shotgun:.31,smg:.225,pistol:.40,launcher:.25,bazooka:.235,lmg:.185,sniper:.15},{mk:.27,pm:.14,pp:.345,sd:.262,db:.285,ks:.365,bp:.19,km:.185,zb:.185});
// po wsunięciu do pustej broni: zamek przeciągany lewą dłonią, a w karabinku uderzenie w zatrzask
const BOLT=fill({pistol:[-.045,.036,0],smg:[.115,.020,-.034],lmg:[.110,.018,-.046],dmr:[.080,.014,-.034],coil:[-.010,.039,.034],rifle:[.020,-.014,-.024]},{mk:[.048,.052,0],pm:[.279,.036,-.034],pp:[.080,.014,.040],sd:[.080,.014,.040],ks:[.080,.014,.040],bp:[.056,.035,-.036],kt:[.100,.019,-.036],zb:[.170,.0215,-.040],sl:null,sw:[.116,.013,.046]});
const back=(t,s=1.4)=>{t=clamp(t)-1;return t*t*((s+1)*t+s)+1};
// broń w biegu: przesunięcie, pochylenie, skręt, przechył i waga ruchu; długa broń idzie w poprzek piersi z lufą w górę
export const SPRINT=fill({rifle:[-.150,-.060,.030,.150,.640,-.100,1],smg:[-.120,-.040,.020,.170,.600,-.080,1.05],shotgun:[-.150,-.055,.035,.150,.640,-.090,1],lmg:[-.165,-.075,.030,.110,.640,-.080,1.2],sniper:[-.165,-.070,.045,.130,.680,-.100,1.05],dmr:[-.155,-.062,.040,.150,.650,-.100,1],coil:[-.150,-.065,.035,.140,.620,-.090,1.05],launcher:[-.120,-.045,.030,.180,.580,-.070,1.05],bazooka:[-.060,-.050,.050,.200,.560,.200,1.25],pistol:[-.030,.010,.020,.30,.34,.22,1],revolver:[-.030,.010,.020,.30,.34,.22,1]},{sw:[-.175,-.080,.045,.110,.660,-.090,1.3],km:[-.170,-.080,.030,.100,.640,-.080,1.3]});
export class ViewAnim{
  constructor(w){this.w=w;this.ix=new Spring(120,13);this.iy=new Spring(120,13);this.vx=new Spring(95,12);this.vy=new Spring(110,11);this.sl=this.mn=this.ins=this.air=this.fg=this.wk=0;this.zy=new Rece(this);this.p=V();this.q=Q();this.op=V();this.oq=Q();this.mode='';this.t=0}
  inspect(){if(this.ins<.05&&this.w.st==='idle'){this.insT=0;this.insOn=true;this.w.g?.ul?.sweep(1)}}
  update(dt,s,d){
    const w=this.w,pl=w.pl,i=w.in,cur=w.cur,m=w.models[cur],n=m.nodes,p=w.pt,cam=w.rend.cam,T=w.stT,st=w.st,L=w.L,R=w.R,t=this.t+=dt,hip=1-s,pis=SIDE.has(cur),pk=pis&&!KICK[cur],gl=p.gripL[0];
    w.scoped=!!d.scope&&s>(d.bolt?.8:.9)&&pl.alive;w.scT=w.scoped?(w.scT||0)+dt:0;w.root.visible=pl.alive&&!w.scoped;
    // sprężyny: spóźnienie za wzrokiem, przechył przy ruchu w bok, bezwładność w pionie
    const lk=1/Math.max(dt,.004),sx=this.ix.step(dt,clamp(-i.lx*lk*.020,-.060,.060)),sy=this.iy.step(dt,clamp(i.ly*lk*.020,-.055,.055)),vl=_v.copy(pl.v).applyQuaternion(_q.copy(cam.quaternion).invert()),lat=this.vx.step(dt,clamp(vl.x*.0060,-.045,.045)),ver=this.vy.step(dt,pl.gr?0:clamp(-pl.v.y*.0065,-.045,.045));
    const kz=w.kz.step(dt),kx=w.kx.step(dt),ky=w.ky.step(dt),kr=w.kr.step(dt),h=d.hold,sg=p.sight,sp=w.spr*(1-this.mn),b=pl.bobA*(1-s*.88)*(1-sp*.75),bp=pl.bob,br=Math.sin(t*1.5)*.0022*(1-s*.75),cb=Math.cos(bp),sb=Math.abs(Math.sin(bp)),s2=Math.sin(bp*2+.5);
    this.air=damp(this.air,pl.gr?0:1,pl.gr?14:7,dt);this.sl=damp(this.sl,pl.slide>0?1:0,11,dt);this.zp=damp(this.zp||0,pl.zip?1:0,9,dt);this.mn=damp(this.mn,pl.mant||pl.wc?1:0,pl.mant||pl.wc?24:9,dt);this.wr=damp(this.wr||0,pl.wr?pl.wr.s:0,10,dt);const arc=Math.sin(Math.PI*s);
    let x=lerp(h[0]+cb*.0115*b,-sg[2],s)+sx*.36*(1-s*.8)-lat*hip,y=lerp(h[1]-(sb*.013+sb*sb*.003)*b+br+pl.land.x*.28,-sg[1]-(cur==='db'?.013:0),s)+sy*.32*(1-s*.8)+ver*lerp(1,.25,s)-pl.cr*.012*hip-arc*.010,z=lerp(h[2],-(p.dist||DIST[cur])+sg[0],s)+kz*.10+Math.abs(sx)*.10*hip;
    let rx=kx*.16+sy*.95*(1-s*.75)+br*1.4+s2*.007*b-ver*.9*hip+pl.land.x*.35*hip,ry=ky*.08+sx*1.15*(1-s*.75)+cb*.010*b,rz=kr*.05+sx*1.9*hip+cb*.015*b-pl.lean*.07*hip-lat*1.6*hip+arc*.055;
    // sprint: broń w poprzek ciała, praca ramion
    // każdy krok ugina ręce, a obrót broni spóźnia się za ruchem dłoni, więc czuć jej ciężar
    if(sp>.002){const e=smooth(sp),r=SPRINT[cur]||SPRINT.rifle,W=r[6]||1,c2=Math.cos(bp-.55),hit=Math.pow(sb,1.6),sw=Math.sin(e*Math.PI)*(pl.sprint?1:-.5);x+=e*(r[0]+cb*.026*W);y+=e*(r[1]-hit*.024*W+Math.sin(bp*2)*.005)-.030*sw;z+=e*(r[2]+Math.sin(bp)*.014);rx+=e*(r[3]+Math.sin(bp*2-.4)*.030*W)-.10*sw;ry+=e*(r[4]+c2*.052*W);rz+=e*(r[5]-c2*.050*W)-.12*sw}
    if(this.sl>.004){const k=this.sl*hip;x-=.030*k;y-=.012*k;rz+=.40*k+Math.sin(t*31)*.006*k;rx+=.06*k;ry+=.10*k}
    if(this.mn>.004){const k=this.mn;y-=.15*k;x+=.03*k;rx-=.45*k;rz-=.40*k;ry+=.35*k}
    if(Math.abs(this.wr)>.004){const k=this.wr*hip;rz-=.42*k;ry+=.16*Math.abs(k);x-=.02*k;y+=.012*Math.abs(k)+Math.sin(t*31)*.004*k}
    {const Y=this.zy.step(dt,s,p,sp);x+=Y.x;y+=Y.y;z+=Y.z;rx+=Y.rx;ry+=Y.ry;rz+=Y.rz}
    // stany
    let mode=!d?'cup':p.vert||cur==='smg'||cur==='launcher'||cur==='bazooka'?'vert':pis?'pis':'cup',lh=null,held=null,rh=null,rp=0,pose=null,lq=null,inj=0;
    if(st==='down'){const k=T/(d.switchT*.42),e=k*k;y-=.30*e;x+=.03*e;rx-=.85*e;rz+=.35*e}
    else if(st==='up'){const k=1-back(T/(d.switchT*.6));y-=.30*k;x-=.02*k;rx-=.95*k;ry+=.25*k;rz-=.55*k}
    else if(st==='bash'){const k=keys(T,[[0,0],[.09,-.45],[.16,1],[.23,.88],[.42,0]]);x+=.045*k;y-=.050*k;z+=.035*k;ry-=.16*k;rz-=.30*k;rx-=.10*k}
    else if(st==='throw'){const k=keys(T,[[0,0],[.13,1],[.58,1],[.80,0]]);x+=.05*k;y-=.09*k;rz-=.38*k;ry-=.28*k;rx-=.05*k;held={k:'grenade',p:keys(T,[[0,[-.30,-.42,-.25]],[.16,[-.13,-.17,-.34]],[.34,[-.25,-.05,-.20]],[.46,[-.11,.05,-.50]],[.56,[-.01,-.15,-.60]],[.72,[-.16,-.44,-.40]]]),q:keys(T,[[.16,[.15,.75,-.6]],[.34,[.10,.95,.25]],[.46,[.12,.45,-.9]],[.56,[.35,-.35,-.9]]]),u:keys(T,[[.16,[-.9,.20,.40]],[.34,[-.75,-.05,.65]],[.46,[-.5,.75,.40]],[.56,[-.3,.9,-.3]]]),on:w.ev<2};if(w.hk>.01){const k=w.hk,b=Math.sin(w.t*2.1)*.004;held.p=held.p.map((v,j)=>v+([-.155,-.150+b,-.36][j]-v)*k);held.q=held.q.map((v,j)=>v+([.15,.75,-.6][j]-v)*k);held.u=held.u.map((v,j)=>v+([-.9,.20,.40][j]-v)*k)}pose=w.ev<2?'mag':'open'}
    else if(st==='charge'&&w.eqU){const q=w.eqU,G=KG[q];
      if(q==='med'){const k=keys(T,[[0,0],[.18,1],[.98,1],[1.20,0]]);x+=.08*k;y-=.50*k;rz-=.30*k;rx-=.80*k;inj=keys(T,[[.02,0],[.24,1],[.94,1],[1.16,0]])}
      else if(q==='mlot'){const k=keys(T,[[0,0],[.13,1],[.60,1],[.80,0]]);x+=.10*k;y-=.55*k;rz-=.30*k;rx-=.85*k;inj=keys(T,[[0,0],[.13,1],[.62,1],[.80,0]])}
      else if(q==='plate'){const k=keys(T,[[0,0],[.20,1],[.90,1],[1.20,0]]);x+=.08*k;y-=.16*k;rz-=.34*k;rx-=.12*k;held={k:'kit',p:keys(T,[[0,[-.30,-.55,-.34]],[.30,[-.185,-.210,-.44]],[.50,[-.170,-.190,-.43]],[.72,[-.130,-.400,-.24]],[.90,[-.12,-.42,-.22]],[1.20,[-.28,-.55,-.30]]]),q:[.42,.72,-.55],u:[-.80,.10,.60],on:T<.76};pose='cup'}
      else{const k=keys(T,[[0,0],[.18,1],[.52,1],[.72,0]]);x+=.09*k;y-=.10*k;rz-=.28*k;held={k:'kit',p:keys(T,[[0,[-.32,-.56,-.36]],[.20,[-.215,-.215,-.50]],[.38,[-.175,-.330,-.66]],[.48,[-.17,-.38,-.66]],[.72,[-.28,-.52,-.40]]]),q:[.42,-.10,-.90],u:[-.88,.22,-.42],on:!w.ev};pose='cup'}}
    else if(st==='charge'){const k=keys(T,[[0,0],[.18,1],[.5,1],[.7,0]]);x+=.07*k;y-=.12*k;rz-=.3*k;held={k:'charge',p:keys(T,[[0,[-.28,-.45,-.25]],[.2,[-.12,-.14,-.36]],[.38,[-.05,-.04,-.60]],[.46,[-.05,-.04,-.62]],[.7,[-.24,-.42,-.35]]]),q:[.12,.90,-.38],u:[-.25,.36,.90],on:!w.ev};pose='open'}
    // oglądanie broni: jedna strona, druga, powrót
    if(this.insOn){this.insT+=dt;if(st!=='idle'||s>.02||i.fire||w.spr>.1||this.insT>3.1)this.insOn=false}this.ins=damp(this.ins,this.insOn?1:0,this.insOn?9:13,dt);
    if(this.ins>.003){const q=this.insT,k=this.ins,a=keys(q,[[0,0],[.45,1],[1.25,1.08],[1.75,-1],[2.55,-1.08],[3.0,0]]),c=Math.max(0,a),e=Math.max(0,-a);x+=k*(-.085*c-.10*e);y+=k*(.055*c+.045*e);z+=k*(-.03);rx+=k*(.20*c+.16*e);ry+=k*(-.55*c+.95*e);rz+=k*(-.55*c+.50*e)}
    // ryglowanie snajperki prawą dłonią
    if(d.bolt&&n.bolt){const P=st==='pump'||st==='reload'&&w.empty&&(w.rt||0)>.62,T=st==='pump'?w.stT-.10:clamp(((w.rt||0)-.62)/.36)*.76,r=P?keys(T,[[.10,0],[.18,1],[.55,1],[.66,0]]):0,bk=P?keys(T,[[.19,0],[.32,1],[.40,1],[.54,0]]):0,hh=P?keys(T,[[0,0],[.12,1],[.60,1],[.76,0]]):0,a=r*1.05,c=Math.cos(a),q=Math.sin(a),S=w.cur==='sniper',[kx,ky,kz]=S?[-.075,.010,.046]:[-.05,.012,.064];n.bolt.rotation.x=-a;n.bolt.position.set(-.075*bk,S?ky*(1-c):0,S?ky*q:0);const g=p.gripR[0];rh=[lerp(g[0],kx-.075*bk,hh),lerp(g[1],ky-.03*c+kz*q-.02,hh),lerp(g[2],.03*q+kz*c,hh)];rp=hh;const o=S?hh*(1-(w.ads||0)):0;rz+=.45*o-.10*r;ry+=.05*r;x-=.006*bk-.14*o;y+=.015*o;z-=.10*o;rx+=.02*bk}
    // bomba w rękach: broń schodzi poza kadr
    if(w.work)this.W=w.work;this.wk=damp(this.wk,w.work?1:0,w.work?9:12,dt);const wk=this.wk>.004?smooth(this.wk):0;if(wk){y-=.46*wk;x+=.07*wk;rx-=.75*wk;rz-=.25*wk}
    const mg=n.mag;if(st==='reload'){
      if(d.rtype==='mag'){const r=w.rt||0,e=w.empty,q=e?.50:.60,end=e?.80:.70;
        // broń przechylona gniazdem do gracza, podbicie przy wsunięciu, szarpnięcie zamka
        const k=keys(r,[[0,0],[.11,1.07],[.17,1],[q+.10,1],[end+.06,.66],[1,0]]),hit=keys(r,[[q-.035,-.35],[q-.005,-.35],[q+.018,1],[q+.060,.15],[q+.10,0]]),slap=keys(r,[[q+.066,0],[q+.082,1],[q+.14,0]]),pul=e?keys(r,[[q+.16,0],[.755,1],[.80,-.55],[.88,0]]):0,out=keys(r,[[.13,0],[.185,1],[.29,0]]),wait=keys(r,[[.24,0],[.34,1],[q-.10,1],[q-.02,0]]);
        rx+=(pis?.20:.26)*k+.060*hit+.045*slap-.06*pul-.035*out-.030*wait+Math.sin(t*2.1)*.010*k;rz-=(pis?.34:.40)*k+.09*out+.06*pul-.05*hit+.03*wait*Math.sin(t*1.7);ry+=(pis?.20:.40)*k-.07*out+.05*pul+.02*wait;x-=(pis?.055:.030)*k+.012*out;y+=(pis?.045:.085)*k+.018*hit+.012*slap-.016*out-.010*wait;z+=-.02*k+.026*pul;
        const c=p.magc,off=keys(r,[[0,[0,0,0]],[.15,[0,0,0]],[.195,[-.004,-.060,-.010]],[.25,[-.010,-.105,-.120]],[.33,[-.05,-.30,-.40]],[q-.21,[-.06,-.30,-.40]],[q-.115,[-.012,-.125,-.130]],[q-.040,[-.004,-.046,-.010]],[q-.014,[-.004,-.032,0]],[q,[0,0,0]]]),mz=keys(r,[[.16,0],[.25,.34],[.32,.70],[q-.19,.55],[q-.09,.16],[q-.02,0]]),mx=keys(r,[[.18,0],[.26,-.45],[.33,-.90],[q-.19,-.75],[q-.09,-.16],[q-.03,0]]);
        // przy pustym magazynek wypada sam (fizyka), dłoń sięga po nowy
        mg.visible=!(e&&r>.16&&r<.32);mg.rotation.set(mx,0,mz);const MQ=_mq.setFromEuler(mg.rotation),cr=_mc.set(c[0],c[1],c[2]).applyQuaternion(MQ);mg.position.set(off[0]+c[0]-cr.x,off[1]+c[1]-cr.y,off[2]+c[2]-cr.z);const g=gl,mp=[c[0]+off[0],c[1]+off[1]-.02,c[2]+off[2]],sl_=[[q+.018,mp],[q+.050,[mp[0]-.012,mp[1]-.085,mp[2]-.030]],[q+.080,[mp[0]-.004,mp[1]-.028,mp[2]]],[q+.105,[mp[0]-.008,mp[1]-.050,mp[2]-.012]]];if(r>.10&&r<q+.03)lq=MQ;
        if(e&&BOLT[cur]){const bo=BOLT[cur],slp_=cur==='rifle',bz=(x,z)=>[bo[0]+x,bo[1],bo[2]+z];lh=keys(r,[[0,g],[.10,mp],...sl_,[q+.155,slp_?bz(-.02,-.10):[bo[0]-.02,bo[1]+.055,bo[2]-(bo[2]>0?.02:.075)]],[q+.20,slp_?bz(-.01,-.055):bo],[.755,slp_?bz(0,0):bz(-.048,0)],[.80,slp_?bz(-.02,-.05):bz(-.066,-.040)],[.94,g]]);if(r>.05&&r<q+.03)mode='mag';else if(r>=q+.03&&r<q+.12){mode='cup';pose='open'}else if(r>=q+.12&&r<.84)mode=slp_?'slap':'bolt'}else{lh=keys(r,[[0,g],[.10,mp],...sl_,[.90,g]]);if(r>.04&&r<q+.03)mode='mag';else if(r>=q+.03&&r<q+.12){mode='cup';pose='open'}}
        if(pul>0&&n.bolt&&!d.bolt&&cur!=='rifle')w.boltO=Math.max(w.boltO,clamp(pul)*1.05)}
      else if(d.rtype==='rocket'){ // rura opuszczona wylotem do środka ekranu, lewa dłoń wsuwa nową rakietę od przodu
        const r=w.rt||0,k=keys(r,[[0,0],[.16,1],[.74,1],[1,0]]),hit=keys(r,[[.58,0],[.64,1],[.76,0]]),off=keys(r,[[.16,[.02,-.62,-.30]],[.38,[.26,-.17,-.075]],[.47,[.215,-.012,-.004]],[.52,[.20,0,0]],[.64,[0,0,0]]]);
        rx+=.20*k-.03*hit;ry+=.52*k;rz+=.16*k;x-=.055*k;y+=.012*k-.006*hit;z+=-.03*k+.018*hit;mg.visible=r>.16;mg.position.set(...off);mg.rotation.z=keys(r,[[.16,.7],[.38,.22],[.47,0]]);mg.rotation.y=keys(r,[[.16,-.3],[.42,0]]);
        const c=_c.set(p.magc[0]-.025,p.magc[1]-.040,p.magc[2]-.012).applyEuler(mg.rotation).add(mg.position),hp=[c.x,c.y,c.z];lh=keys(r,[[0,gl],[.16,[.24,-.50,-.28]],[.24,hp]]);if(r>.24)lh=r<.68?hp:keys(r,[[.68,hp],[.74,[hp[0]+.03,hp[1]-.05,hp[2]-.06]],[.94,gl]]);mode=r>.10&&r<.74?'shell':'vert'}
      else if(d.rtype==='brk'){ // łamana: lufy opadają w zawiasie, dwa naboje naraz w komory i zatrzask z szarpnięciem
        const r=w.rt||0,k=keys(r,[[0,0],[.16,1],[.78,1],[1,0]]),o=keys(r,[[.10,0],[.22,1.06],[.27,1],[.76,1],[.835,0]]),hit=keys(r,[[.815,0],[.845,1],[.93,0]]),A_=-.60*o,H=p.hinge,ca=Math.cos(A_),sa=Math.sin(A_),rot=(x,y)=>[H[0]+(x-H[0])*ca-(y-H[1])*sa,H[1]+(x-H[0])*sa+(y-H[1])*ca];
        rx+=.16*k-.07*hit;ry+=.30*k;rz+=.10*k-.05*hit;x-=.075*k;y+=.055*k+.010*hit;z-=.015*k;w.brk=A_;
        const of=keys(r,[[.30,[-.20,-.26,-.10]],[.48,[-.085,.012,-.012]],[.60,[-.012,0,0]],[.63,[0,0,0]]]),s0=rot(of[0],of[1]);mg.visible=r>.31&&r<.80;mg.position.set(s0[0],s0[1],of[2]);mg.rotation.set(0,0,A_);
        const h0=rot(.034+of[0]-.030,.014+of[1]-.012),hp=[h0[0],h0[1],of[2]-.004];lh=keys(r,[[0,gl],[.12,[gl[0],gl[1]-.05,gl[2]-.02]],[.30,[-.17,-.30,-.14]],[.34,hp]]);if(r>.34)lh=r<.66?hp:keys(r,[[.66,hp],[.74,[gl[0]-.02,gl[1]-.10,-.05]],[.84,gl]]);mode=r>.24&&r<.70?'shell':'cup'}
      else{const cy=d.rtype==='cyl',k=w.phase==='start'?smooth(T/.32):w.phase==='end'?1-smooth(T/.36):1,r=w.phase==='load'?w.rt:1,push=w.phase==='load'?keys(r,[[.50,0],[.62,1],[.74,0]]):0;
        if(cy){w.cylO=k;rx+=(pis?.10:.22)*k;rz-=(pis?.20:.34)*k;x-=(pis?.075:.05)*k;y+=(pis?.045:.065)*k}else{rx+=.24*k;rz-=.78*k;ry+=.14*k;x-=.045*k;y+=.095*k}y+=.006*push;rx+=.03*push;rz+=.03*push;const c=p.magc,far=cy?[-.14,-.34,-.12]:[-.16,-.30,-.10],q=cy?pis?keys(r,[[0,[-.12,-.22,-.10]],[.45,[-.075,.002,-.044]],[.62,[-.020,.004,-.042]],[.72,[-.07,-.02,-.055]],[1,[-.12,-.22,-.10]]]):keys(r,[[0,far],[.45,[-.10,-.03,-.10]],[.62,[-.03,0,-.095]],[.72,[-.08,-.03,-.11]],[1,far]]):keys(r,[[0,far],[.42,[c[0]-.07,c[1]-.035,c[2]]],[.62,[c[0]+.03,c[1]+.005,c[2]]],[.72,[c[0],c[1]-.03,c[2]]],[1,far]]);mode='shell';
        if(w.phase==='load'){mg.visible=r<.62;mg.position.set(...q);lh=q}else{mg.visible=false;const f=w.phase==='start'?T/.32:1-T/.36;if(f<.35)mode=cy?'vert':'cup';lh=keys(f,[[0,gl],[1,far]])}}
    }else{w.cylO=damp(w.cylO||0,0,12,dt);if(mg&&!w.magOn())mg.visible=false;else if(mg){mg.visible=true;mg.rotation.y=0;mg.position.set(0,0,0);mg.rotation.z=0}}
    // pistolet i rewolwer: broń podrywa się wokół nadgarstka i opada; zamek pistoletu cofa się do końca, chwilę stoi otwarty i wraca z szarpnięciem w przód
    let sl=0;if(pk){const q=w.shT=(w.shT??9)+dt;if(q<.42){const rv=cur==='revolver',f=keys(q,rv?[[0,0],[.045,1],[.10,.86],[.40,0]]:[[0,0],[.030,1],[.065,.82],[.120,.22],[.145,.30],[.26,0]]),a=f*lerp(rv?.44:.25,rv?.17:.085,s);rx+=a;z+=f*lerp(rv?.050:.034,rv?.030:.022,s);y+=f*lerp(.012,.002,s);rz+=f*lerp(.05,.012,s)*(w.shS||1);sl=rv?0:keys(q,[[0,0],[.016,1],[.062,1],[.108,0]])}}
    // pozostałe bronie: szarpnięcie do tyłu i lufą w górę, powrót z lekkim dobiciem; przy celowaniu prawie sam ruch w tył, żeby kropka nie uciekała
    const K=KICK[cur],qs=w.shT=pk?w.shT:Math.min(9,(w.shT??9)+dt);let br_=0;
    if(K&&qs<.8){const f=w.jv=kickAt(K,qs,w.jk||0),L=(a,b)=>lerp(a,b,s);rx+=f*L(...K.a);z+=f*L(...K.z);y+=f*K.y*hip;rz+=f*L(...K.r)*(w.shS||1);ry+=f*L(.020,.002)*(w.shS||1);if(K.c)sl=w.bv=boltAt(K.c,qs,w.bk||0);if(K.brl)br_=boltAt(K.bt,qs,0);
      // magazynek i pudło z taśmą lekko drżą w gnieździe
      if(mg&&st!=='reload'&&d.rtype==='mag'){const e=Math.exp(-qs*16)*(fam(cur)==='lmg'?.0022:.0011);mg.position.set(-e*Math.sin(qs*95),e*Math.sin(qs*120+1),0)}}else if(K)w.jv=w.bv=0;
    if(n.brl)n.brl.position.x=-K.brl*br_;
    // kurek: spada przy strzale, a po odrzucie sam się odwodzi razem z obrotem bębna
    if(n.ham)n.ham.rotation.z=.62*(st==='reload'?0:w.a.mag>0||qs<.02?keys(qs,[[0,1],[.012,0],[.15,0],[.27,1]]):0);
    // zamek, czółenko, bęben
    w.boltO=Math.max(0,w.boltO-dt*(pis?13:17));if(n.bolt){if(d.rtype==='brk'&&p.hinge){const a=st==='reload'?w.brk||0:0,H=p.hinge,c=Math.cos(a),q=Math.sin(a);n.bolt.rotation.set(0,0,a);n.bolt.position.set(H[0]-H[0]*c+H[1]*q,H[1]-H[0]*q-H[1]*c,0)}else if(cur==='shotgun'){const k=st==='pump'?keys(T,[[.15,0],[.26,1],[.31,1],[.45,0]]):st==='reload'&&w.phase==='end'&&w.empty?keys(T,[[.02,0],[.14,1],[.28,0]]):0;n.bolt.position.set(-.088*k,0,0);n.bolt.rotation.x=0;if(!lh)lh=[gl[0]-.088*k,gl[1],gl[2]];rx+=.055*k;z+=.018*k;rz+=.05*k}else if(d.rtype==='cyl'&&(cur==='revolver'||cur==='launcher')){const e=pis?.55:1;w.cylA??=0;if(qs>.09||st==='reload'){const h=Math.min(dt,.034);w.cylV=(w.cylV||0)+(((w.cylT||0)-w.cylA)*520-(w.cylV||0)*26)*h;w.cylA+=w.cylV*h}n.bolt.position.set(0,-.012*(w.cylO||0)*e,-.075*(w.cylO||0)*e);n.bolt.rotation.x=w.cylA}else if(!d.bolt){const k=clamp((pis||cur==='rifle')&&(w.a.mag===0||st==='reload'&&w.empty)&&!(st==='reload'&&w.ev>=3)&&qs>.014?1:Math.max(sl,w.boltO));if(m.car)m.car.position.x=-(K?.tr||.05)*k;n.bolt.position.set(-(pis?.040:K?.tr||.045)*k,0,0);n.bolt.rotation.x=0}}
    if(n.trig)n.trig.rotation.z=i.fire?-.22:0;
    const gun=w.gun;gun.position.set(x,y,z);gun.rotation.set(rx,ry,rz,'YXZ');gun.updateMatrix();
    const vf=lerp(56,pis?46:42,s);U.uVM.value=Math.tan(cam.fov*Math.PI/360)/Math.tan(vf*Math.PI/360)*(cam.aspect<1?clamp(cam.aspect*1.25+.12,.6,1):1);
    // soczewka: kropka kolimatora leży na osi lufy
    if(p.lens){w.lens.position.set(p.sight[2],p.sight[1],-p.sight[0]);w.lens.material.uniforms.f.value.set(0,0,-1).applyQuaternion(gun.quaternion)}
    // --- dłonie ---
    const gq=_gq.copy(gun.quaternion).multiply(QYH),at=(a,o)=>_c.set(a[2]+(o?o[2]:0),a[1]+(o?o[1]:0),-(a[0]+(o?o[0]:0))).applyMatrix4(gun.matrix),k=1-Math.exp(-dt*22);
    const gr=rh||p.gripR[0];at([gr[0]-.072,gr[1]+(pis?-.020:.008),gr[2]+.028]);this.fg=damp(this.fg,i.fire||w.cd>-.06?(pis?.34:1):s>.5||w.cd>-.5?(pis?.24:.55):0,i.fire?40:9,dt);R.pose(rp>.4?'fist':'grip',k,'trig',rp>.4?0:this.fg);R.set(_c,_q.multiplyQuaternions(gq,HR),_e.set(.30,-.46,.10+z*.2));
    const hold=HOLD[mode];let wl=_w,wq=_wq,fast=k;const free=this.mn>.35||this.zp>.3||pis&&w.spr>.5&&st==='idle';
    if(w.grab>0)w.grab=Math.max(0,w.grab-dt*2.4);
    if(w.grab>.02&&!held&&!lh){mode='reach';const k=Math.sin(w.grab*Math.PI);wl.set(-.10,-.30+.10*k,-.36-.34*k);wq.copy(SWING).slerp(LEDGE,k);pose='open'}else if(held){wl.set(...held.p);wq.copy(QX(held.q,held.u));mode=held.k;const hm=w.models[held.k],kg=held.k==='kit'?KG[w.eqU]:null;for(const c of HEL)w.models[c].visible=c===held.k&&held.on;hm.position.copy(_c.copy(wl).add(_v.set(...(kg?kg.o:held.k==='charge'?[.075,-.045,0]:[.088,-.034,-.004])).applyQuaternion(kg?.a?I4:wq))).sub(gun.position).applyQuaternion(_q.copy(gun.quaternion).invert());hm.quaternion.copy(_q);if(!kg?.a)hm.quaternion.multiply(wq);hm.quaternion.multiply(kg?kg.r:HM);if(kg)hm.scale.setScalar(kg.s)}
    else{for(const c of HEL)w.models[c].visible=false;if(free){if(this.zp>.3&&this.mn<=.35){mode='zip';wl.set(-.135+Math.sin(t*9)*.002,.145+.006*Math.sin(t*2.1),-.36);wq.copy(ZIPQ);pose='mag'}else if(this.mn>.35){mode='ledge';wl.set(-.15,-.13+.10*Math.sin((pl.mant?.t||1)*2.6),-.40);wq.copy(LEDGE);pose='open'}else{mode='swing';wl.set(-.20-cb*.02,-.24+sb*.02,-.30-cb*.10);wq.copy(SWING);pose='fist'}}else if(lq&&mode==='mag'){const o=_mc.set(...hold[2]).applyQuaternion(lq);wl.copy(at(lh||gl,[o.x,o.y,o.z]));wq.copy(gq).multiply(lq).multiply(hold[1])}else{wl.copy(at(lh||gl,mode==='cup'?_mc.set(hold[2][0],hold[2][1]-.016*s,hold[2][2]).toArray():hold[2]));wq.multiplyQuaternions(gq,hold[1])}}
    if(wk>.02&&A.mode?.bomb){mode='work';pose=this.job(dt,wk,R,wl,wq)}else if(this.bm)this.bm.visible=false;
    if(inj>0){mode='inj';pose=w.eqU==='mlot'?this.hammer(T,inj,dt,R,wl,wq,gun):this.inject(T,inj,dt,R,wl,wq,gun)}
    {const hk=this.hk_=damp(this.hk_||0,pl.hk&&!(inj>0)&&st!=='reload'?1:0,16,dt);if(hk>.03&&!held){mode='hak';pose=this.grap(hk,wl,wq,gun)}const T_=pl.tar,tk=this.tr_=damp(this.tr_||0,T_?1:0,T_?13:11,dt),dn=this.td_=damp(this.td_||0,st==='reload'||hk>.3||w.spr>.5?1:0,9,dt);if(tk>.01){const p_=this.shieldUp(tk,dn,wl,wq,dt);if(p_&&dn<.5&&!held){mode='tar';pose=p_}}else if(this.tm)this.tm.visible=this.tg.visible=false}
    if(!held&&!lh&&(mode==='cup'||mode==='vert'||mode==='pis')){const h_=this.zy.hand(wl,wq);if(h_){mode=h_[0];pose=h_[1]}}
    // zmiana celu: zapamiętana różnica gaśnie w ok. 0,15 s
    if(mode!==this.mode){if(this.mode){this.op.copy(this.p).sub(wl);this.oq.copy(this.q).multiply(_q.copy(wq).invert());if(this.op.length()>.6)this.op.set(0,0,0)}this.mode=mode}const f=Math.exp(-dt*15);this.op.multiplyScalar(f);this.oq.slerp(I4,1-f);_w1.copy(wl).add(this.op).sub(this.p);{const d=_w1.length(),m=Math.max(5.2*dt,.004);if(d>m&&d<.6){_w1.multiplyScalar(m/d);this.op.copy(this.p).add(_w1).sub(wl)}}this.p.copy(wl).add(this.op);this.q.copy(this.oq).multiply(wq);
    L.visible=true;const wr=!pose&&mode==='cup';L.pose(pose||hold?.[0]||'open',fast,'fist',wr?.16+.44*s:0);L.set(this.p,this.q,_e.set(-.34,-.50,-.06+z*.2))}
}
// Podkładanie i rozbrajanie bomby. Układ kamery: x w prawo, y w górę, z do oczu. Układ bomby: klawiatura na wierzchu (y), dół klawiatury od strony gracza (z).
const KEY=[[1,1],[3,0],[1,2],[2,1],[3,2],[1,0],[2,2],[3,1]],WIRE=[[.176,.245,-.055],[.182,.250,.040],[-.165,.30,-.075]],TIP=V(.100,-.034,0),TIPP=V(.142,-.040,0),TIPK=V(.098,-.076,.010);
const TYP=QX([-.46,-.10,-.88],[-.16,.98,-.03]),CUT=QX([-.62,-.36,-.70],[.10,.86,-.50]),SID=QX([.42,.16,-.90],[-.86,-.36,-.36]),TOPL=QX([.52,-.34,-.78],[-.16,.88,-.44]);
ViewAnim.prototype.job=function(dt,k,R,wl,wq){const w=this.w,W=this.W,v=W.v,def=W.k==='defuse';
  if(!this.bm){const mk=g=>{const m=new THREE.Mesh(g,M.charm);m.frustumCulled=false;m.renderOrder=-10;return m},b=this.bm=mk(A.mode.bomb);this.lcd=new Lcd();const s=this.ls=new THREE.Mesh(new THREE.PlaneGeometry(.160,.050),w.scr.material.clone());s.material.uniforms={...w.scr.material.uniforms,t:{value:this.lcd.t}};s.frustumCulled=false;s.renderOrder=-9;s.position.set(-.03,.2452,-.05);s.rotation.x=-Math.PI/2;b.add(s);this.pa=mk(A.mode.plier);this.pb=mk(A.mode.plier);w.root.add(b,this.pa,this.pb)}
  const b=this.bm,t=this.t,put=def?0:smooth(clamp((v-.86)/.13)),e=1-k;b.visible=true;b.scale.setScalar(def?.80:.74);b.position.set((def?-.035:-.02)+Math.sin(t*1.3)*.002,(def?-.335:-.265)-.45*e-.20*put+Math.sin(t*1.9)*.0025,(def?-.60:-.545)-.10*put);b.rotation.set((def?.74:.80)-.35*put,(def?.10:.06),0,'YXZ');
  const at=(a,o)=>o.set(a[0],a[1],a[2]).multiplyScalar(b.scale.x).applyQuaternion(b.quaternion).add(b.position);
  if(def){ // trzy przewody po kolei: dojście, zacisk, szarpnięcie
    const n=Math.min(2,Math.floor(v*3)),f=v*3-n,q=keys(f,[[0,0],[.45,1],[.92,1],[1,.4]]),sh=keys(f,[[0,1],[.50,1],[.88,.15],[.93,0],[1,.8]]),a=at(WIRE[Math.max(0,n-1)],_w1),c=at(WIRE[n],_w2);a.lerp(c,q);a.x+=.035*(1-Math.abs(q*2-1))+Math.sin(t*23)*.0012*q;a.y+=.045*(1-q)+.012*Math.max(0,f-.93)*14;a.z+=.03*(1-q);
    _wr.copy(CUT);const kit=!!W.kit,tp=_w3.copy(kit?TIPP:TIP).applyQuaternion(_wr);this.rp_=a.clone().sub(tp);this.rq_=(this.rq_||Q()).copy(_wr);this.rm=kit?'pinch':'pinch';this.pa.visible=this.pb.visible=kit;
    if(kit){const o=.05+.26*sh,g=_w3.set(.118,-.036,0).applyQuaternion(_wr).add(this.rp_);for(const[m,s]of[[this.pa,1],[this.pb,-1]]){m.position.copy(g);m.quaternion.copy(_wr).multiply(_wt.setFromAxisAngle(X_,s>0?0:Math.PI)).multiply(_wt.setFromAxisAngle(Y_,o))}}
    this.lcd.set(Math.max(0,Math.round((W.t||0)*100)));at([-.215,.17,.03],wl);wq.copy(TOPL);wl.add(_w3.set(-.055,.030,.050));if(k<.999)this.mixR(R,k);else R.set(this.rp_,this.rq_,_e.set(.34,-.50,.02));R.pose(this.rm,1-Math.exp(-dt*20));return'rest'}
  this.pa.visible=this.pb.visible=false;const q=v*8,n=Math.floor(q)%8,f=q-Math.floor(q),dn=keys(f,[[0,1],[.22,.0],[.72,.0],[1,1]]),A_=KEY[n],B_=KEY[(n+1)%8],m=smooth(clamp((f-.15)/.6)),kx=lerp(A_[0],B_[0],m),kz=lerp(A_[1],B_[1],m),a=at([-.085+kx*.038,.250+.040*(1-dn),.015+kz*.030],_w1);
  a.x+=.10*put;a.y+=.10*put;a.z+=.12*put;_wr.copy(TYP);this.rp_=a.clone().sub(_w3.copy(TIPK).applyQuaternion(_wr));this.rq_=(this.rq_||Q()).copy(_wr);this.lcd.set(n?+'738194'.slice(0,Math.min(6,n)):0);
  if(k<.999)this.mixR(R,k);else R.set(this.rp_,this.rq_,_e.set(.34,-.50,.02));R.pose('pinch',1-Math.exp(-dt*20));at([-.215,.06,.03],wl);wq.copy(SID);wl.add(_w3.set(-.030,-.020,.080));return'cup'};
// zastrzyk: broń w dół, lewe przedramię przed oczy, a prawa dłoń wbija w nie ampułkostrzykawkę, dociska i wyrywa
ViewAnim.prototype.inject=function(T,k,dt,R,wl,wq,gun){const G=INJ,up=keys(T,[[.20,.125],[.36,.150],[.44,0],[.74,0],[.83,.13],[1.1,.16]]),pr=keys(T,[[.46,0],[.60,1],[.74,1],[.80,0]]),hit=keys(T,[[.43,0],[.46,1],[.60,.15],[.76,0]]),tr=Math.sin(T*70)*.0012*pr;
  wl.set(G.l[0]+tr,G.l[1]-.012*hit-.34*(1-k),G.l[2]+.004*hit);wq.copy(G.lq);
  _wr.copy(G.rq);const s=G.s,m=this.w.models.kit,n=_w3.set(0,0,1).applyQuaternion(_wr),P=_w1.set(...G.at);P.y-=.012*hit;P.addScaledVector(n,-up-.107*s+.012*pr);
  this.rp_=P.clone().sub(_w2.set(...G.o).applyQuaternion(_wr));this.rq_=(this.rq_||Q()).copy(_wr);if(k<.999)this.mixR(R,k);else R.set(this.rp_,this.rq_,_e.set(.34,-.50,.02));R.pose('mag',1-Math.exp(-dt*24));
  m.visible=T>.06&&T<1.08;_wt.copy(R.r);m.position.copy(_w2.set(...G.o).applyQuaternion(_wt).add(R.p)).sub(gun.position).applyQuaternion(_q.copy(gun.quaternion).invert());m.quaternion.copy(_q).multiply(_wt).multiply(KG.med.r);m.scale.setScalar(s);return T>.34&&T<.86?'fist':'open'};
// młot: zamach znad prawego barku i uderzenie przed siebie; dłonie jadą razem z trzonkiem
ViewAnim.prototype.hammer=function(T,k,dt,R,wl,wq,gun){const m=this.w.models.kit,E=_w1.set(...keys(T,[[0,[.30,-.74,-.24]],[.17,[.20,-.17,-.33]],[.25,[.23,-.11,-.29]],[.36,[.09,-.330,-.42]],[.46,[.085,-.352,-.41]],[.62,[.16,-.33,-.35]],[.80,[.30,-.78,-.26]]])),hit=keys(T,[[.35,0],[.37,1],[.52,0]]);E.y+=.012*hit*Math.sin(T*95);E.z+=.02*hit;
  const a=_w3.set(...keys(T,[[0,[.2,.9,-.4]],[.17,[.30,.92,.05]],[.25,[.38,.84,.36]],[.36,[-.10,.42,-.90]],[.46,[-.10,.34,-.94]],[.62,[.08,.66,-.74]],[.80,[.2,.9,-.4]]])).normalize(),z=_w2.set(1,.0,-.10).addScaledVector(a,-a.dot(_w2.set(1,0,-.10))).normalize(),y=_hy.crossVectors(z,a);_hq.setFromRotationMatrix(_hm.makeBasis(a,y,z));const s=.92,U=keys(T,[[0,.40],[.25,.50],[.36,.27],[.50,.27],[.80,.40]]);
  // prawa dłoń przy obuchu, lewa na końcu trzonka
  const gr=_b1.copy(E).addScaledVector(a,U*s);_wr.copy(QG(a,_b2.copy(gr).sub(_e.set(.36,-.48,.04)),-1));this.rp_=gr.clone().sub(_v.set(.080,-.036,.0).applyQuaternion(_wr));this.rq_=(this.rq_||Q()).copy(_wr);if(k<.999)this.mixR(R,k);else R.set(this.rp_,this.rq_,_e.set(.36,-.48,.04));R.pose('mag',1-Math.exp(-dt*24));
  wq.copy(QG(a,_b2.copy(E).addScaledVector(a,.10*s).sub(_e.set(-.34,-.50,-.06)),1));wl.copy(E).addScaledVector(a,.10*s).sub(_v.set(.080,-.036,.0).applyQuaternion(wq));m.visible=T<.78;m.position.copy(E).sub(gun.position).applyQuaternion(_q.copy(gun.quaternion).invert());m.quaternion.copy(_q).multiply(_hq);m.scale.setScalar(s);return'mag'};
// dłoń na trzonku: a = oś, F = kierunek przedramienia; s = -1 prawa (mały palec ku końcowi), 1 lewa. Trzonek leży trochę ukosem, żeby nadgarstek się nie łamał
const QG=(a,F,s)=>{F.normalize();const z=_g1.copy(a).multiplyScalar(s),x=_g3.copy(F).addScaledVector(z,-F.dot(z)*.72).normalize();z.addScaledVector(x,-z.dot(x)).normalize();const y=_g2.crossVectors(z,x);return _gqq.setFromRotationMatrix(_gm.makeBasis(x,y,z))};
const _g1=V(),_g2=V(),_g3=V(),_gqq=Q(),_gm=new THREE.Matrix4(),_hm=new THREE.Matrix4(),_hq=Q(),_hy=V(),_b1=V(),_b2=V();
// wyrzutnia haka w lewej dłoni, skierowana tam, gdzie idzie lina
const HAKQ=QX([.10,.06,-1],[-1,.10,-.08]),LQ90=Q().setFromAxisAngle(V(0,1,0),Math.PI/2);
ViewAnim.prototype.grap=function(k,wl,wq,gun){const w=this.w,m=w.models.kit,h=w.pl.hk,G=A.kit?.hak;if(!G)return null;if(m.geometry!==G)m.geometry=G;const A_=h?.A,d=_w3.set(0,0,-1);if(A_){d.copy(A_).sub(w.rend.cam.position).applyQuaternion(_q.copy(w.rend.cam.quaternion).invert()).normalize();if(d.z>-.25)d.set(d.x*.6,Math.max(d.y,.2),-.6).normalize()}this.hd=(this.hd||V(0,0,-1)).lerp(d,.25).normalize();const t=_hq.setFromUnitVectors(_w2.set(0,0,-1),_w1.copy(this.hd).lerp(_w2,.35).normalize()),kick=h&&h.s==='fly'?.05*Math.exp(-(h.f||0)*.03):0,c=_b1.set(-.165,-.150-.40*(1-k),-.40+kick);
  wq.copy(t).multiply(HAKQ);wl.copy(c).sub(_v.set(.080,-.036,.0).applyQuaternion(wq));_wt.copy(t).multiply(LQ90);const o=_b2.set(-.004,-.078,0).applyQuaternion(_wt);m.visible=true;m.scale.setScalar(1);m.position.copy(c).sub(o).sub(gun.position).applyQuaternion(_q.copy(gun.quaternion).invert());m.quaternion.copy(_q).multiply(_wt);return'mag'};
// tarcza na lewym przedramieniu; k = wyjęta, dn = opuszczona przy przeładowaniu i w biegu
ViewAnim.prototype.shieldUp=function(k,dn,wl,wq,dt){const w=this.w,K=A.kit;if(!K?.tarcza)return null;if(!this.tm){const a=this.tm=new THREE.Mesh(K.tarcza,M.charm),b=this.tg=new THREE.Mesh(K.tarw,new THREE.MeshBasicMaterial({color:0x9fd4ea,transparent:true,opacity:.10,depthWrite:false}));for(const m of[a,b]){m.frustumCulled=false;m.renderOrder=-10;w.root.add(m)}b.renderOrder=-8}
  const sp=w.spz_?.tk||w.w.spz?.tk||0,b=this.w.pl.bobA,bp=this.w.pl.bob,S=TAR;_b1.set(S.p[0]-.05*dn-.012*sp+Math.cos(bp)*.006*b,S.p[1]-.66*(1-k)-.34*dn+Math.abs(Math.sin(bp))*.008*b,S.p[2]+.045*sp);_wt.setFromEuler(_eu.set(S.r[0]-.35*(1-k)+.12*dn,S.r[1]+.25*dn,S.r[2]+.12*dn,'YXZ'));for(const m of[this.tm,this.tg]){m.visible=true;m.position.copy(_b1);m.quaternion.copy(_wt);m.scale.setScalar(S.s)}
  const h=_b2.set(0,.345,.055).multiplyScalar(S.s).applyQuaternion(_wt).add(_b1);wq.copy(_wt).multiply(TARQ);wl.copy(h).sub(_v.set(.080,-.036,.0).applyQuaternion(wq));void dt;return'mag'};
const _eu=new THREE.Euler(),TAR={p:[-.225,-.53,-.56],r:[.02,.14,.02],s:.80},TARQ=QX([.05,.98,.15],[-.05,-.15,1]);if(globalThis.__TEST)globalThis.__TAR=TAR;
// prawa dłoń płynnie puszcza chwyt broni i wraca do niego
ViewAnim.prototype.mixR=function(R,k){R.set(_w2.copy(R.p).lerp(this.rp_,k),_wt.copy(R.r).slerp(this.rq_,k),_e.set(.34,-.50,.02))};
const X_=V(1,0,0),Y_=V(0,1,0),_w1=V(),_w2=V(),_w3=V(),_wr=Q(),_wt=Q();
// jak dłoń trzyma wyposażenie: o = miejsce, r = obrót, s = skala
const EQ_=(x,y,z)=>Q().setFromEuler(new THREE.Euler(x,y,z)),KG={bar:{a:1,o:[.135,-.050,-.03],r:EQ_(.30,.25,0),s:.17},med:{o:[.080,-.036,.012],r:EQ_(0,-Math.PI/2,0),s:1.2},plate:{o:[.150,-.040,.02],r:EQ_(0,0,-Math.PI/2),s:.80},ammo:{a:1,o:[.155,-.055,-.03],r:EQ_(.30,.25,0),s:.46},medb:{a:1,o:[.150,-.045,-.03],r:EQ_(.30,.25,0),s:.46},mina:{a:1,o:[.125,-.105,-.02],r:EQ_(.12,Math.PI-.45,0),s:.85},sonar:{a:1,o:[.130,-.060,-.02],r:EQ_(.35,.3,0),s:.75}},HEL=['grenade','charge','kit'];
// zastrzyk: l, lq = lewa dłoń; at = miejsce wkłucia; o = strzykawka w prawej dłoni; rq = prawa dłoń (igła wychodzi od małego palca)
const INJ={l:[.075,-.080,-.46],lq:QX([.86,.36,-.36],[-.30,-.55,-.78]),at:[-.016,-.146,-.392],o:[.080,-.036,.012],rq:QX([-.55,.25,-.80],[.74,-.33,-.60]),s:1.2};if(globalThis.__TEST)globalThis.__INJ=INJ;
const HM=Q().setFromAxisAngle(V(1,0,0),Math.PI/2),LEDGE=QX([.18,.12,-1],[0,1,.12]),SWING=QX([.25,.75,-.6],[-.9,.1,-.3]),ZIPQ=QX([.10,.95,-.22],[.05,.22,.97]);
const _mq=Q(),_mc=V();const _v=V(),_c=V(),_e=V(),_w=V(),_q=Q(),_gq=Q(),_wq=Q();
