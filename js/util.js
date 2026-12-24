// Drobne narzędzia matematyczne i losowość z ziarnem.
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=clamp(t),t*t*(3-2*t)), damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)), TAU=Math.PI*2;
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0], gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;
export function rng(s){s=(s*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export class Spring{constructor(k=120,c=14){this.k=k;this.c=c;this.x=0;this.v=0}step(dt,t=0){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){this.v+=((t-this.x)*this.k-this.v*this.c)*h;this.x+=this.v*h}return this.x}}
// Interpolacja klatek kluczowych [[t,v],...] (liczby lub tablice)
export function keys(t,ks){if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<=ks[i][0]){const a=ks[i-1],b=ks[i],f=smooth((t-a[0])/(b[0]-a[0]));return Array.isArray(a[1])?a[1].map((v,j)=>v+(b[1][j]-v)*f):a[1]+(b[1]-a[1])*f}return ks[ks.length-1][1]}
export const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

// elementy interfejsu pamiętane po pierwszym odczycie
const EL={};export const el=i=>{const e=EL[i];return e&&e.isConnected?e:EL[i]=document.getElementById(i)};

// telefon albo tablet, także wtedy, gdy przeglądarka udaje komputer albo źle opisuje ekran dotykowy
export const onPhone=()=>{const n=navigator,m=q=>matchMedia(q).matches;if(/Android|iPhone|iPad|iPod/i.test(n.userAgent)||n.userAgentData?.mobile)return true;if(!(n.maxTouchPoints>0))return false;return m('(pointer:coarse)')&&!m('(any-pointer:fine)')||Math.min(screen.width,screen.height)<=620};
