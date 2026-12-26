// Stacja orbitalna: kto wypadnie za krawędź, ginie w próżni; rozbita szyba wysysa powietrze, ludzi i sprzęty, aż zapadnie się stalowa zasuwa;
// konsola albo awaria wyłącza sztuczną grawitację. Na Marsie ta sama klasa rysuje tylko szkło kopuły.
import * as THREE from 'three';
import {M,U} from './render.js';
import {boxGeo} from './extras.js';
import {GRP} from './config.js';
import {clamp,rnd,smooth} from './util.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_a=V(),_b=V();
const T_=3.8,R_=11,WIND=9.4;   // jak długo wieje, jak daleko sięga i ile m/s ma podmuch przy samej szybie
export class Void{
  constructor(g){this.g=g;const w=this.w=g.w;this.vac=[];this.zt=0;this.safe=V();this.st=0;this.said=0;this.void=!!w.map.void;this.out=w.map.void===1;w.onPane=(p,d)=>{if(this.out&&p.out&&g.state==='play')this.leak(p)}}
  // --- dekompresja ---
  leak(p){const w=this.w,g=this.g,X=p.ax==='x',n=X?V(0,0,p.out):V(p.out,0,0),c=V(p.x,p.y,p.z);if(this.vac.some(v=>v.p===p))return;const v={p,n,c,t:0,f:0,by:w.lastBy,low:p.y-p.h/2<(p.y>3?F_+.7:.7)};this.vac.push(v);if(this.vac.length>8){const o=this.vac.reduce((a,b)=>b.t>a.t?b:a);if(!o.shut)this.close(o);if(o.m){o.y=0;o.m.position.y=o.c.y}this.vac.splice(this.vac.indexOf(o),1)}w.audio?.hiss(c);w.audio?.roar?.(c,1);const d=c.distanceTo(g.pl.p);if(d<26)w.audio?.siren?.(c);w.shake=Math.max(w.shake,clamp(.6-d*.03));if(g.pl.alive&&d<R_&&this.inn(v,g.pl.p)&&w.time-this.said>20){this.said=w.time;g.ui.banner('Dekompresja',v.low?'Uciekaj od okna, bo wyssie Cię w kosmos':'Powietrze ucieka przez okno')}
    let k=0;for(const q of w.props){if(k>6)break;if(!q.alive||q.o.lamp||q.o.fixed||q.o.obj)continue;const t=q.body.translation();if(Math.hypot(t.x-c.x,t.z-c.z)>8.5||Math.abs(t.y+.5-c.y)>2.4||!this.inn(v,t))continue;const m=q.body.mass();if(m>130||Math.max(...q.d.h)>.8)continue;w.makeDyn(q);if(q.dyn){k++;(v.L||=[]).push(q)}}}
  // po której stronie szyby: w środku ciągnie, na zewnątrz już nie
  inn(v,p){return(p.x-v.c.x)*v.n.x+(p.z-v.c.z)*v.n.z<.25}
  pull(v,p,y=1){const d=_a.set(v.c.x-p.x,v.c.y-p.y-y,v.c.z-p.z),l=d.length();if(l>R_||!this.inn(v,p))return 0;if(l>1.6&&this.w.ray(_b.set(p.x,p.y+y,p.z),d.clone().normalize(),l-.3,GRP.qSolid))return 0;d.y=0;d.normalize();return WIND*Math.pow(1-l/(R_+1.5),.8)*smooth(clamp(v.t*4))*smooth(clamp((T_-v.t)*2))}
  blow(dt){const w=this.w,g=this.g,pl=g.pl;for(const v of this.vac){v.t+=dt;if(v.t<T_){
        if(pl.alive&&!pl.veh&&!pl.god){let u=this.pull(v,pl.p);if(u>.2){u*=1-.45*pl.cr;const k=(pl.gr?14.5:4)*dt;pl.v.x+=_a.x*u*k;pl.v.z+=_a.z*u*k;w.shake=Math.max(w.shake,.05+u*.012);
            // tuż przy niskiej szybie nogi tracą podłogę i człowiek wylatuje przez otwór
            const q=Math.hypot(v.c.x-pl.p.x,v.c.z-pl.p.z);if(v.low&&q<1.3&&pl.cr<.6){pl.gr=false;pl.v.x+=(v.n.x*46+(v.n.x?0:v.c.x-pl.p.x)*20)*dt;pl.v.z+=(v.n.z*46+(v.n.z?0:v.c.z-pl.p.z)*20)*dt;if(pl.p.y<(v.p.y>3?F_:0)+.45)pl.v.y=Math.max(pl.v.y,2.6)}}}
        for(const e of[...g.ai.list]){if(!e.alive||e.veh||e.net)continue;const u=this.pull(v,e.p);if(u<.4)continue;const q=Math.hypot(v.c.x-e.p.x,v.c.z-e.p.z);if(v.low&&q<1.7&&v.t>.25){e.hurt(9999,{dir:v.n.clone().setY(.12).normalize(),part:'torso',point:e.eye(),by:this.who(v.by,e),st:'void',tur:1,boom:1.4});continue}
          const x=e.p.x+_a.x*u*.55*dt,z=e.p.z+_a.z*u*.55*dt,c=w.nav.id(x,z,e.p.y>2.6?1:0);if(w.nav.ok(c)){e.p.x=x;e.p.z=z}}
        for(const q of v.L||[]){if(!q.alive||!q.dyn)continue;const t=q.body.translation(),d=_a.set(v.c.x-t.x,v.c.y-t.y,v.c.z-t.z),l=d.length();if(!this.inn(v,t))continue;
          // co doleci do otworu, rozbija się o ramę, zamiast klinować się w oknie
          if(l<1.25){w.breakProp(q);continue}const m=q.body.mass(),s=q.body.linvel();if(s.x*s.x+s.z*s.z<60)q.body.applyImpulse({x:d.x/l*m*24*dt,y:(d.y/l*14+7)*m*dt,z:d.z/l*m*24*dt},true)}
        const n=w.q.parts>400?90:40;for(let i=0;i<3;i++)if(Math.random()<dt*n){const r=rnd(1.5,8),a=rnd(-1,1),p=V(v.c.x-v.n.x*r+(v.p.ax==='x'?a*r*.6:0),v.c.y+rnd(-1,1)*Math.min(1.2,r*.4),v.c.z-v.n.z*r+(v.p.ax==='x'?0:a*r*.6)),d=v.c.clone().sub(p).normalize();w.fx?.add(p,d.multiplyScalar(rnd(12,19)),{life:rnd(.25,.5),s0:.05,s1:rnd(.2,.5),c:[.86,.92,1],a:.34,drag:.1,g:0})}
        if(Math.random()<dt*30)w.fx?.add(v.c.clone(),v.n.clone().multiplyScalar(rnd(8,16)).add(V(rnd(-2,2),rnd(-2,2),rnd(-2,2))),{life:rnd(.6,1.3),s0:.2,s1:rnd(1,2.2),c:[.8,.86,.95],a:.22,drag:.4,g:0})}
      else if(!v.shut)this.close(v);
      if(v.m&&v.y>0){v.y=Math.max(0,v.y-dt*7);v.m.position.y=v.c.y+v.y;w.moving=true;if(!v.y){w.audio?.crash?.(v.c,.45);w.fx?.sparks(V(v.c.x,v.c.y-v.p.h/2,v.c.z),V(0,1,0),12,3)}}}
    this.vac=this.vac.filter(v=>v.t<T_+2)}
  close(v){const w=this.w,p=v.p,X=p.ax==='x',a=p.w+.16,b=p.h+.16;v.shut=1;v.L=null;if(!p.links?.some(q=>q.alive>.35)){v.y=0;return}const m=v.m=new THREE.Mesh(boxGeo(X?a:.07,b,X?.07:a,'steel',[1.35,.62,.16]),M.world);m.layers.set(1);for(const q of[...w.props])if(q.alive&&q.dyn&&!q.o.fixed&&!q.o.obj){const t=q.body.translation();if(Math.hypot(t.x-p.x,t.z-p.z)<.8+Math.max(...q.d.h)&&Math.abs(t.y+.4-p.y)<1.8)w.breakProp(q)}v.y=p.h;m.position.set(p.x,p.y+v.y,p.z);w.scene.add(m);w.addCol([[p.x,p.y,p.z],X?[a/2,b/2,.04]:[.04,b/2,a/2]],{t:'s',lay:'metal'})}
  who(by,e){return by==='player'?(e.team===this.g.pl.team&&!this.g.arena?.ffa?null:'player'):by&&by.team!==undefined&&(by.team!==e.team||this.g.arena?.ffa)?by:null}
  // --- wyłączona grawitacja: skok niesie pod sufit, lekkie rzeczy odrywają się od podłogi ---
  zero(T,net){const g=this.g,w=this.w;if(w.zg?.on)return w.zg.drop(T,net);if(!this.out||g.sec?.an>0)return false;if(!net&&g.net?.on)g.net.L.send(['gz',T]);this.zt=T;if(this.g0!==undefined)return true;this.g0=w.grav;w.grav=.12;w.rw.gravity={x:0,y:-9.81*1.35*.03,z:0};w.audio?.power?.(0,g.pl.p);let k=0;for(const p of w.props){if(k>50)break;if(!p.alive||p.o.lamp||p.o.fixed||p.o.obj)continue;const m=p.body.mass();if(m>260)continue;w.makeDyn(p);if(!p.dyn)continue;k++;p.body.applyImpulse({x:rnd(-.4,.4)*m,y:m*rnd(.7,1.5),z:rnd(-.4,.4)*m},true);p.body.applyTorqueImpulse?.({x:rnd(-.1,.1)*m,y:rnd(-.1,.1)*m,z:rnd(-.1,.1)*m},true)}for(const e of g.ai.list)if(e.alive&&!e.veh)e.hv=2.6;return true}
  calm(){if(this.g0===undefined||this.w.zg?.on)return;const w=this.w;w.grav=this.g0;w.rw.gravity={x:0,y:-9.81*1.35*w.grav,z:0};this.g0=undefined;this.zt=0;w.audio?.power?.(1,this.g.pl.p)}
  // --- upadek w próżnię ---
  fall(){const g=this.g,w=this.w,pl=g.pl,n=w.nav;if(pl.alive&&!pl.veh){if(pl.gr&&w.time-this.st>.4&&pl.p.y>-.3){this.st=w.time;const q=n.id(pl.p.x,pl.p.z,pl.p.y>2.6?1:0);if(n.ok(q))this.safe.copy(pl.p)}
      if(pl.p.y<-7){const by=w.time-pl.lastHurt<5?pl.killer:null;pl.kvk=this.out?'void':null;pl.hurt(9999,null,this.out?'boom':'fall',by);if(pl.alive){pl.kvk=null;pl.p.copy(this.safe);pl.p.y+=.1;pl.v.set(0,0,0);pl.sync?.()}}}
    for(const e of[...g.ai.list])if(e.alive&&!e.net&&!e.veh&&e.p.y<-7){const o=e.lastBy;e.hurt(9999,{dir:V(0,-1,0),part:'torso',point:e.eye(),by:o?.by||null,st:this.out?'void':'fall',tur:1})}}
  update(dt,play){if(!this.void)return;if(!play){if(this.g.state!=='pause')this.calm();return}if(this.vac.length)this.blow(dt);this.fall();if(this.zt>0&&(this.zt-=dt)<=0)this.calm()}
}
const F_=3.5;
// szkło kopuły: prawie przezroczyste na wprost, jaśniejsze przy krawędzi, z odbiciem słońca
export function domeGlass(R,k=.8){const m=new THREE.Mesh(new THREE.SphereGeometry(R,40,14,0,6.2832,0,Math.PI/2).scale(1,k,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uS:U.uSun,uC:U.uSunC},vertexShader:'varying vec3 vP,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform vec3 uS,uC;varying vec3 vP,vN;void main(){vec3 v=normalize(cameraPosition-vP),n=normalize(vN);float d=dot(v,n);if(d<0.){n=-n;d=-d;}float f=pow(1.-d,3.),s=pow(max(dot(reflect(-v,n),uS),0.),520.)*.7;gl_FragColor=vec4(uC*.05*vec3(.80,1.0,1.15)*(.55+f)+uC*s*1.4,clamp(.10+.50*f+s,0.,.9));}'}));m.renderOrder=16;m.layers.set(0);return m}
