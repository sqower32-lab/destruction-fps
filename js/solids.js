// Zniszczalne bryły stałe poza domami: słupy, daszki, belki, murki i maszty. Każda ma wytrzymałość i wie, na czym stoi,
// więc po wybiciu słupów dach leci w dół w kawałkach. Teren, schody, pomosty i to, co je trzyma, zostają nienaruszone.
import * as THREE from 'three';
import {GRP,L} from './config.js';
import {M} from './render.js';
import {A} from './assets.js';
import {B,fillBox} from './gi.js';
import {clamp,rnd} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),_q=new THREE.Quaternion();
const HP={planks:70,wood_raw:70,corrugated:110,plastic:80,plaster:170,tile:200,brick:250,concrete:290,steel:260,metal:240,rust:200},WEAK=new Set(['planks','wood_raw','corrugated','plastic','plaster']);
const CH={planks:'wood',wood_raw:'wood',corrugated:'metal',steel:'metal',metal:'metal',rust:'metal',brick:'brick'},DUST=[.62,.6,.56];
// czy pudełka stykają się z zapasem e w poziomie i ey w pionie
const near=(a,b,e=.08,ey=.14)=>a[0]<b[3]+e&&a[3]>b[0]-e&&a[2]<b[5]+e&&a[5]>b[2]-e&&a[1]<b[4]+ey&&a[4]>b[1]-ey;
const dist=(b,p)=>Math.hypot(Math.max(b[0]-p.x,0,p.x-b[3]),Math.max(b[1]-p.y,0,p.y-b[4]),Math.max(b[2]-p.z,0,p.z-b[5]));
export class Solids{
  constructor(w){this.w=w;this.n=[];this.bl=[];this.tw=w.towers||[];this.dec=[];this.grp=new Map();if(!w.houses?.length)return;
    const st=new Set((w.stairs||[]).flatMap(q=>q.st)),H=w.houses.map(h=>[h[0],-1,h[1],h[2],9,h[3]]),S=(w.sol||[]).filter(s=>s.col&&s.b[4]>.5),SB=(w.statics||[]).map(s=>[s[0],s[4]-.4,s[2],s[1],s[4]+.4,s[3]]),FL=w.panels.filter(p=>p.floor).map(p=>[p.o[0],p.o[1]-p.T/2,p.o[2],p.o[0]+p.W,p.o[1]+p.T/2,p.o[2]+p.H]);
    const inn=b=>b[0]>B.x0+.6&&b[3]<B.x1-.6&&b[2]>B.z0+.6&&b[5]<B.z1-.6,Z=(a,b)=>Math.max(0,b-a);
    let E=S.filter(s=>{const b=s.b,dx=b[3]-b[0],dz=b[5]-b[2],ar=dx*dz;return HP[s.lay]&&!st.has(s)&&inn(b)&&!(!s.nonav&&b[4]>1.1&&b[1]>.35&&ar>2.4)&&!(b[1]<.35&&ar>6&&Math.min(dx,dz)>1.6)&&!H.some(h=>near(b,h,-.02,0))&&!SB.some(q=>near(b,q,.05,.05))&&!FL.some(q=>near(b,q,.05,.05)&&b[4]<q[4])});
    // słup pod pomostem albo skałą musi zostać, inaczej pomost wisiałby w powietrzu
    for(let k=0;k<6;k++){const e=new Set(E),R=S.filter(s=>!e.has(s)&&!st.has(s)&&s.b[1]>1),n=E.length;E=E.filter(s=>!R.some(r=>Math.abs(r.b[1]-s.b[4])<.16&&near(s.b,r.b,.02,.2)));if(E.length===n)break}
    // długie mury i dachy dzielone na kawałki, żeby jeden granat nie kasował całości
    const e=new Set(E),rest=S.filter(s=>!e.has(s)),N=this.n;let G=0;
    for(const s of E){const b=s.b,dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2],roof=b[1]>1.2,m=roof?3:2.3,nx=dx>m*1.35?Math.round(dx/m):1,nz=dz>m*1.35?Math.round(dz/m):1,g=nx*nz>1?++G:0;
      if(!g){N.push(this.node(s,0));continue}
      w.batch.i.fill(0,s.range[0],s.range[0]+s.range[1]);w.rmCol(s.col);s.col=null;s.off=1;for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const c=[b[0]+dx*i/nx,b[1],b[2]+dz*k/nz,b[0]+dx*(i+1)/nx,b[4],b[2]+dz*(k+1)/nz],t=w.batch.i.length;w.batch.box(...c,s.ly,s.t,s.y00);N.push(this.node({b:c,range:[t,w.batch.i.length-t],col:w.addCol([[(c[0]+c[3])/2,(c[1]+c[4])/2,(c[2]+c[5])/2],[(c[3]-c[0])/2,dy/2,(c[5]-c[2])/2]],{t:'s',lay:s.lay}),lay:s.lay,ly:s.ly,t:s.t},g))}}
    for(const t of this.tw)for(const c of t.cols){const d=w.cols.get(c.handle);if(d)d.tow=t}N.forEach((a,i)=>{a.i=i;const d=w.cols.get(a.col.handle);if(d)d.sol=a});
    // podpory: grunt, bryły pod spodem, sąsiednie kawałki; kontakt z domem albo z czymś trwałym trzyma zawsze
    for(const a of N){a.gr=a.b[1]<.35;if(a.gr)continue;a.fix=H.some(h=>near(a.b,h,.16,.1))||rest.some(r=>near(a.b,r.b,.06,.12));for(const c of N)if(c!==a){if(a.g&&c.g===a.g){if(near(a.b,c.b,.03,.03))a.nb.push(c)}else if(near(a.b,c.b))(c.b[4]<=a.b[1]+.2?a.sup:a.side).push(c)}}
    const grp=this.grp=new Map();for(const a of N)if(a.g&&!a.gr)(grp.get(a.g)||grp.set(a.g,[]).get(a.g)).push(a);
    for(const l of grp.values()){const P=new Set(l.flatMap(a=>a.sup));l.P=[...P];l.fix=l.some(a=>a.fix)}
    for(const a of N){a.S=a.g?0:a.sup.length;for(const c of[...a.sup,...a.side])c.dep.push(a);if(!a.gr&&!a.fix&&!a.g&&!a.sup.length&&!a.side.length)a.fix=true}
    for(const l of grp.values())if(!l.fix&&!l.P.length&&!l.some(a=>a.side.length)){l.fix=true;for(const a of l)a.fix=true}
    // ozdoby bez kolizji przyczepione do bryły znikają razem z nią
    this.dec=(w.sol||[]).filter(s=>!s.col&&!s.off&&s.b[4]>.3)}
  node(s,g){const b=s.b,v=(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2]);const o={src:s.g===undefined&&s.ly!==undefined?s:null,b,range:s.range,col:s.col,lay:s.lay,ly:s.ly,t:s.t,g,v,hp:HP[s.lay]*clamp(.55+v*.8,.6,2.3),nb:[],sup:[],side:[],dep:[]};s.node=o;return o}
  // --- obrażenia ---
  boom(pos,e,by){if(!this.n.length&&!this.tw.length)return;const R=e.sr*1.6;for(const a of this.n){if(a.off)continue;const d=dist(a.b,pos);if(d<R)this.hurt(a,e.struct*(1-d/R)*rnd(.9,1.15),pos,by)}
    for(const t of this.tw)if(!t.off&&pos.y<t.h+2&&Math.hypot(pos.x-t.x,pos.z-t.z)<R+t.r){t.hp-=e.struct*(1-Math.max(0,Math.hypot(pos.x-t.x,pos.z-t.z)-t.r)/R);if(t.hp<=0)this.topple(t,Math.atan2(t.z-pos.z,t.x-pos.x)+rnd(-.3,.3),by)}}
  shot(a,d,pt,dir){if(!a.off)this.hurt(a,d*(WEAK.has(a.lay)?.55:.05),pt)}
  ram(q,d,pt,by){if(q.blk){if(d>60)this.crumble(q.blk);return d>60}if(q.tow){const t=q.tow;if(!t.off&&(t.hp-=Math.max(0,d-110)*1.2)<=0)this.topple(t,Math.atan2(t.z-pt.z,t.x-pt.x),by);return!!t.off}const a=q.sol;if(!a||a.off)return false;d=WEAK.has(a.lay)?d:Math.max(0,d-110);this.hurt(a,d*1.2,pt,by);return!!a.off}
  hurt(a,d,pos,by){if(this.w.solidW)return;a.hp-=d;if(a.hp<=0){if(by!==undefined)this.w.lastBy=by;this.kill(a,pos)}}
  kill(a,pos){if(a.off)return;this.w.net?.sol(a.i);this.drop(a,pos,1);this.after(a)}
  // co straciło podparcie: cały dach po utracie prawie połowy słupów, pojedynczy kawałek, gdy nie trzyma się już żadnego sąsiada przy słupie
  after(a){const seen=new Set();for(const c of a.dep)if(!c.off){if(c.g){if(!seen.has(c.g)){seen.add(c.g);this.roof(c.g,a)}}else this.check(c,a)}if(a.g&&!a.gr&&!seen.has(a.g))this.roof(a.g,a)}
  check(c,a){if(c.off||c.fix||c.gr)return;const s=c.S?c.sup.filter(x=>!x.off).length/c.S:c.side.some(x=>!x.off)?1:0;if(s<.6)this.later(c,rnd(.04,.16),a)}
  roof(g,a){const l=this.grp.get(g);if(!l)return;const cx=(a.b[0]+a.b[3])/2,cz=(a.b[2]+a.b[5])/2,go=x=>this.later(x,.06+Math.hypot((x.b[0]+x.b[3])/2-cx,(x.b[2]+x.b[5])/2-cz)*.045+rnd(0,.05),a);if(!l.fix&&l.P.length&&l.P.filter(p=>!p.off).length/l.P.length<.6){if(!l.dn){l.dn=1;const c=V(cx,l[0].b[1],cz);this.w.audio?.creak(c)}for(const x of l)if(!x.off)go(x);return}
    const ok=new Set(l.filter(x=>!x.off&&(x.fix||x.sup.some(s=>!s.off)||!l.P.length&&x.side.some(s=>!s.off)))),Q=[...ok];while(Q.length)for(const n of Q.pop().nb)if(!n.off&&!ok.has(n)){ok.add(n);Q.push(n)}for(const x of l)if(!x.off&&!ok.has(x))go(x)}
  later(x,t,a){if(x.wait||x.off)return;x.wait=1;this.w.later(t,()=>{x.wait=0;if(x.off)return;this.w.net?.sol(x.i);this.drop(x,null,0);this.after(x)})}
  // --- rozpad ---
  drop(a,pos,hit){const w=this.w,b=a.b;a.off=1;if(a.src)a.src.off=1;w.batch.hide(a.range);w.rmCol(a.col);a.col=null;fillBox(...b,0);const c=V((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2),X=b[3]-b[0],Y=b[4]-b[1],Z=b[5]-b[2],m=CH[a.lay]||'concrete';w.gi?.dirty(c.x,c.y,c.z,Math.max(4,X,Z));w.rend.shDirty=true;w.stats.broken+=4;
    if(b[1]<.35&&Y>.3&&w.nav?.h){w.nav.flat(b[0]-.26,b[2]-.26,b[3]+.26,b[5]+.26);for(const o of this.n)if(!o.off&&o.gr&&near(o.b,b,.6,0))w.nav.wall(o.b)}
    // lampy, neony, kable i ozdoby na tej bryle
    const C=[b[0]-.3,b[1]-.75,b[2]-.3,b[3]+.3,b[4]+.5,b[5]+.3],in_=(x,y,z)=>x>C[0]&&x<C[3]&&y>C[1]&&y<C[4]&&z>C[2]&&z<C[5];for(const l of w.lamps)if(l.on!==false&&l.prop?.alive&&in_(l.x,l.y,l.z)&&!l.H)w.lampOff(l);
    for(const[i,g]of(w.glows||[]).entries())if(!g.off&&near([g.x-g.sx/2,g.y-g.sy/2,g.z-g.sz/2,g.x+g.sx/2,g.y+g.sy/2,g.z+g.sz/2],b,.12,.12)&&(g.sx*g.sz<40)){g.off=1;w.glowHide(i)}
    for(const s of this.dec)if(!s.off&&s.b[1]>b[1]-.1&&near(s.b,b,.1,.12)){s.off=1;w.batch.hide(s.range)}for(const k of w.cab||[])if(!k.off&&[k.a,k.b].some(p=>in_(...p))){k.off=1;w.batch.hide(k.range)}
    // grube kawałki lecą jako bryły, drobne rozsypują się od razu
    const by=w.lastBy,sm=a.v<.12||!hit&&this.bl.length>70,push=pos?V(c.x-pos.x,0,c.z-pos.z).normalize():V();
    if(sm)for(let i=0;i<Math.min(8,3+a.v*30|0);i++)w.debris.inst(m,V(rnd(b[0],b[3]),rnd(b[1],b[4]),rnd(b[2],b[5])),_q.setFromAxisAngle(UP,rnd(6)).clone(),V(Math.min(X,rnd(.2,.6)),Math.min(Y,rnd(.12,.5)),Math.min(Z,rnd(.2,.6))),V(rnd(-1,1)+push.x*2,rnd(0,1.5),rnd(-1,1)+push.z*2));
    else{const ny=Math.max(1,Math.round(Y/1.5)),lx=X>2.2?2:1,lz=Z>2.2?2:1;for(let j=0;j<ny;j++)for(let i=0;i<lx;i++)for(let k=0;k<lz;k++)this.block([b[0]+X*i/lx,b[1]+Y*j/ny,b[2]+Z*k/lz,b[0]+X*(i+1)/lx,b[1]+Y*(j+1)/ny,b[2]+Z*(k+1)/lz],a,m,push.clone().multiplyScalar(hit?rnd(.6,1.8)*(j===0?1.4:.5):.2),by)}
    w.fx?.dust(c,DUST,hit?6:3,Math.min(2,.5+Math.sqrt(a.v)*.5));w.bits.burst(c,m,hit?12:6,2.4);w.audio?.debris(c,m==='metal'?'metal':m==='wood'?'wood':'stone',hit?.9:.5);w.wakeNear(c.x,b[1],c.z,Math.max(X,Z)/2+.6)}
  block(b,a,m,v,by){const w=this.w,R=w.R,X=(b[3]-b[0])/2,Y=(b[4]-b[1])/2,Z=(b[5]-b[2])/2,c=V((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2),bt=new w.batch.constructor();bt.box(...b,a.ly,a.t,b[1]);for(let i=0;i<bt.p.length;i+=3){bt.p[i]-=c.x;bt.p[i+1]-=c.y;bt.p[i+2]-=c.z}const mesh=bt.mesh(M.world);mesh.layers.set(2);mesh.matrixAutoUpdate=true;mesh.position.copy(c);w.scene.add(mesh);
    const body=w.rw.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x,c.y,c.z).setLinvel(v.x,v.y,v.z).setAngvel({x:rnd(-.5,.5)+v.z*.5,y:rnd(-.3,.3),z:rnd(-.5,.5)-v.x*.5}).setAngularDamping(.5)),col=w.rw.createCollider(R.ColliderDesc.cuboid(Math.max(.02,X*.94),Math.max(.02,Y*.94),Math.max(.02,Z*.94)).setCollisionGroups(GRP.fall).setDensity(m==='wood'?.5:1.6).setFriction(.9),body);const q={t:'block',body,col,mesh,m,v:X*Y*Z*8,h:[X,Y,Z],t0:0,vel:0,by};w.cols.set(col.handle,{t:'s',lay:a.lay,blk:q});w.later(.12,()=>{if(!q.gone)col.setCollisionGroups(GRP.slab)});this.bl.push(q);if(this.bl.length>90)this.crumble(this.bl[0],1)}
  crumble(q,quiet){if(this.w.solidW)return;if(q.gone)return;q.gone=1;const w=this.w,i=this.bl.indexOf(q);if(i>=0)this.bl.splice(i,1);const t=q.body.translation(),r=q.body.rotation(),lv=q.body.linvel(),Q=new THREE.Quaternion(r.x,r.y,r.z,r.w);w.cols.delete(q.col.handle);w.rw.removeRigidBody(q.body);w.scene.remove(q.mesh);q.mesh.geometry.dispose();w.rend.shDirty=true;if(q.nav){for(const n of q.nav)w.nav.pr[n]--;w.nav.ver++}
    const n=quiet?2:Math.round(clamp(3+q.v*5,3,9));for(let k=0;k<n;k++){const p=V(rnd(-1,1)*q.h[0],rnd(-1,1)*q.h[1],rnd(-1,1)*q.h[2]).applyQuaternion(Q).add(t);w.debris.inst(q.m,p,Q.clone(),V(Math.min(q.h[0]*1.8,rnd(.25,.8)),Math.min(q.h[1]*1.8,rnd(.15,.5)),Math.min(q.h[2]*1.8,rnd(.25,.8))),V(lv.x*.3+rnd(-1,1),rnd(.3,1.4),lv.z*.3+rnd(-1,1)))}if(!quiet){w.fx?.dust(V(t.x,t.y,t.z),DUST,5,1);w.audio?.debris(V(t.x,t.y,t.z),q.m==='metal'?'metal':q.m==='wood'?'wood':'stone',.7)}}
  // uderzenie o ziemię: większość kawałków pęka, reszta zostaje jako osłona
  update(dt){const w=this.w;for(const q of[...this.bl]){if(q.done)continue;q.t0+=dt;const v=q.body.linvel(),sp=Math.hypot(v.x,v.y,v.z);q.mesh.position.copy(q.body.translation());q.mesh.quaternion.copy(q.body.rotation());if(q.vel-sp>2.6&&q.t0>.12){const k=q.vel;w.lastBy=q.by;w.struct.crush({body:q.body,cells:{length:Math.max(5,q.v*14)}},k);w.shake=Math.max(w.shake,Math.min(.3,q.v*.12));q.vel=0;if(k>4&&Math.random()<.62){this.crumble(q);continue}}else q.vel=sp;w.moving=true;if(q.t0>4&&(q.body.isSleeping()||q.t0>14)){q.done=1;q.body.setBodyType(w.R.RigidBodyType.Fixed,false);q.mesh.updateMatrixWorld(true);q.mesh.layers.set(1);w.rend.shDirty=true;const bb=new THREE.Box3().setFromObject(q.mesh);if(w.nav?.h&&bb.max.y-bb.min.y>.4){q.nav=[];w.nav.box(q.nav,bb.min.x,bb.min.y,bb.min.z,bb.max.x,bb.max.y,bb.max.z)}}}
    for(const t of this.tw)if(t.off&&!t.dn)this.fall(t,dt)}
  // wybuch przy leżącym kawałku
  blast(pos,r){for(const q of[...this.bl]){const t=q.body.translation();if(Math.hypot(t.x-pos.x,t.y-pos.y,t.z-pos.z)<r)this.crumble(q)}}
  // --- maszt: łamie się u podstawy i przewraca w stronę przeciwną do wybuchu ---
  topple(t,an,by,rx){if(this.w.solidW)return;if(t.off)return;t.off=1;const w=this.w;if(!rx)w.net?.tower(this.tw.indexOf(t),an);t.an=an;t.by=by;t.rx=rx;t.a=.02;t.va=.05;w.batch.hide(t.range);for(const c of t.cols)w.rmCol(c);const g=t.piv=new THREE.Group(),m=new THREE.Mesh(A.big[t.n],M.world);g.position.set(t.x,t.y,t.z);m.rotation.y=t.ry||0;m.scale.setScalar(t.s||1);m.layers.set(2);g.add(m);w.scene.add(g);w.rend.shDirty=true;const c=V(t.x,1,t.z);w.audio?.creak(c);w.fx?.dust(c,DUST,10,1.4);w.fx?.sparks(V(t.x,t.h,t.z),V(0,-1,0),18);
    for(const l of t.lamps||[]){l.on=false;l.kill?.();w.gi?.dirty(l.x,l.y,l.z,9)}for(const i of t.glows||[])if(!w.glows[i].off){w.glows[i].off=1;w.glowHide(i)}if(w.nav?.h)w.nav.flat(t.x-.7,t.z-.7,t.x+.7,t.z+.7)}
  fall(t,dt){const w=this.w,n=Math.ceil(dt/.017);for(let k=0;k<n&&!t.dn;k++){t.va+=(1.9*Math.sin(t.a)+.12)*dt/n*9.81/t.h*1.9;t.a+=t.va*dt/n;const cx=Math.cos(t.an),cz=Math.sin(t.an);for(const f of[.45,.7,.98]){const r=t.h*f,x=t.x+cx*Math.sin(t.a)*r,z=t.z+cz*Math.sin(t.a)*r,y=t.y+Math.cos(t.a)*r,h=w.ray(V(x,y+.7,z),V(0,-1,0),.75,GRP.qSolid);if(h||y<.25||t.a>1.53){t.dn=1;const p=V(x,Math.max(.4,y),z);w.lastBy=t.by;if(!t.rx){w.explode(p,'crush',t.by);const q=V(t.x+cx*Math.sin(t.a)*t.h*.98,Math.max(.4,t.y+Math.cos(t.a)*t.h*.98),t.z+cz*Math.sin(t.a)*t.h*.98);if(f<.9)w.explode(q,'mini',t.by)}for(let i=1;i<=6;i++)w.fx?.dust(V(t.x+cx*Math.sin(t.a)*t.h*i/6,Math.max(.2,Math.cos(t.a)*t.h*i/6),t.z+cz*Math.sin(t.a)*t.h*i/6),DUST,4,1);w.audio?.collapse(p);w.shake=Math.max(w.shake,clamp(.9-p.distanceTo(w.warm||p)/40));break}}}
    t.piv.quaternion.setFromAxisAngle(V(Math.sin(t.an),0,-Math.cos(t.an)),t.a);w.moving=true;if(t.dn){t.piv.updateMatrixWorld(true);t.piv.children[0].layers.set(1);w.rend.shDirty=true}}
  // --- wspólna gra: numery brył, które padły u drugiego gracza ---
  sync(l){for(const i of l){const a=this.n[i];if(a&&!a.off){this.drop(a,null,0);this.after(a)}}}
}
