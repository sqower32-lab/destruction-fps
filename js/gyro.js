// Celowanie ruchem telefonu. Obrót bierzemy z żyroskopu, a kierunek „w górę” z czujnika położenia,
// więc obrót w lewo jest obrotem w lewo także wtedy, gdy telefon leży ukośnie w dłoniach.
const D=Math.PI/180;
export class Gyro{
  constructor(set){this.set=set;this.x=this.y=0;this.on=false;this.up=null;this.R=null;this.acc=[0,0,0];this.e1=this.e2=0;this.last=0;this.seen=0;this.o=e=>this.ori(e);this.m=e=>this.mot(e)}
  static get can(){return'DeviceMotionEvent'in window}
  // iPhone pyta o zgodę i robi to tylko po dotknięciu przycisku
  async ask(){const A=window.DeviceMotionEvent,B=window.DeviceOrientationEvent;if(!A)return false;try{for(const q of[A,B])if(q?.requestPermission&&await q.requestPermission()!=='granted')return false}catch(e){return false}this.start();return true}
  start(){if(this.on)return;this.on=true;this.last=0;addEventListener('deviceorientation',this.o);addEventListener('devicemotion',this.m)}
  stop(){if(!this.on)return;this.on=false;this.x=this.y=0;removeEventListener('deviceorientation',this.o);removeEventListener('devicemotion',this.m)}
  // położenie telefonu: macierz obrotu, a z niej kierunek pionu w osiach telefonu
  ori(e){if(e.beta===null||e.gamma===null)return;const a=(e.alpha||0)*D,b=e.beta*D,c=e.gamma*D,A=Math.cos(a),S=Math.sin(a),B=Math.cos(b),T=Math.sin(b),C=Math.cos(c),U=Math.sin(c),R=[A*C-S*T*U,-S*B,A*U+S*T*C,S*C+A*T*U,A*B,S*U-A*T*C,-B*U,T,B*C];this.up=[R[6],R[7],R[8]];
    // przeglądarki różnie nazywają osie żyroskopu, więc porównujemy je z tym, jak naprawdę obrócił się telefon
    const P=this.R,q=this.acc;if(P){const d=(i,j)=>P[i]*R[j]+P[i+3]*R[j+3]+P[i+6]*R[j+6],w=[(d(2,1)-d(1,2))/2,(d(0,2)-d(2,0))/2,(d(1,0)-d(0,1))/2],n=Math.hypot(...w);if(n>.003&&n<.6){const f=(x,y,z)=>(w[0]-x)**2+(w[1]-y)**2+(w[2]-z)**2;this.e1=this.e1*.985+f(q[0],q[1],q[2]);this.e2=this.e2*.985+f(q[1],q[2],q[0])}}this.R=R;this.acc=[0,0,0]}
  mot(e){const r=e.rotationRate;if(!r||r.alpha===null||r.alpha===undefined)return;const now=performance.now(),dt=this.last?Math.min(.05,(now-this.last)/1000):0;this.last=now;this.seen=now;const q=[r.alpha*D,(r.beta||0)*D,(r.gamma||0)*D];for(let i=0;i<3;i++)this.acc[i]+=q[i]*dt;
    const v=this.e1>2e-4&&this.e2<this.e1*.5?[q[1],q[2],q[0]]:q,t=(screen.orientation?.angle??window.orientation??0)*D,c=Math.cos(t),s=Math.sin(t),u=this.up||[s,c,0],dz=x=>Math.abs(x)<.010?0:x-Math.sign(x)*.010;
    const yaw=dz(v[0]*u[0]+v[1]*u[1]+v[2]*u[2]),pit=dz(v[0]*c-v[1]*s);this.x-=yaw*dt;this.y-=pit*dt}
  take(act){const x=this.x,y=this.y;this.x=this.y=0;return act?[x,y]:[0,0]}
}
