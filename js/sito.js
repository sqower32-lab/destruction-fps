// Sito: z grupy jednakowych rzeczy (łup, skrzynie, deski w oknach) do karty idą tylko te, które są w kadrze, a przy occ także niezasłonięte.
// Trójwymiarowa grupa rysuje się cała albo wcale, więc bez tego broń leżąca za plecami kosztowała tyle samo co ta przed oczami.
import * as THREE from 'three';
const _s=new THREE.Sphere(),_d=new THREE.Vector3();
export class Sito{
  // r = promień rzeczy razem z zapasem na cień
  constructor(w,m,r,occ=false){this.w=w;this.m=m;this.r=r;this.occ=occ;this.n=0;this.k=-1;this.M=null;this.C=null;this.ix=new Int32Array(0);this.K=null;this.ch=1;(w.sita||=new Set()).add(this)}
  // wołane po wpisaniu n macierzy do grupy; K = obiekty, w których zostaje pamięć widoczności
  set(n,K){const m=this.m,a=m.instanceMatrix.array,c=m.instanceColor?.array;this.n=n;this.K=K||null;if(!this.M||this.M.length<n*16){this.M=new Float32Array(a.length);this.C=c?new Float32Array(c.length):null;this.ix=new Int32Array(a.length/16)}this.M.set(a.subarray(0,n*16));if(c)this.C.set(c.subarray(0,n*3));this.ch=1}
  // jedna zmieniona rzecz bez przepisywania reszty
  put(i,mx){mx.toArray(this.M,i*16);this.ch=1}
  cull(fr,e,dt,unseen,cf){const M=this.M,r=this.r,K=this.occ&&this.K,X=this.ix;let k=0,ch=this.ch;
    for(let i=0;i<this.n;i++){const o=i*16;if(!M[o]&&!M[o+1]&&!M[o+2])continue;_s.center.set(M[o+12],M[o+13],M[o+14]);_s.radius=r;const q=K&&K[i];if(!fr.intersectsSphere(_s)){if(q&&!(q.sn>.3))q.sn=.3;continue}
      if(q){if(q.sn===undefined)q.sn=.3;if((i+cf)%(q.sn<=0?2:6)===0){_d.copy(_s.center);_d.y+=.15;q.sn=unseen(_d,.45)?q.sn-dt*6:.8}if(q.sn<=0)continue}
      if(X[k]!==i){X[k]=i;ch=1}k++}
    if(!ch&&k===this.k)return;this.ch=0;this.k=k;const m=this.m,a=m.instanceMatrix.array,c=m.instanceColor?.array;for(let j=0;j<k;j++){const i=X[j]*16;for(let z=0;z<16;z++)a[j*16+z]=M[i+z];if(c){const b=X[j]*3;c[j*3]=this.C[b];c[j*3+1]=this.C[b+1];c[j*3+2]=this.C[b+2]}}
    m.count=k;m.visible=k>0;m.instanceMatrix.needsUpdate=true;if(c)m.instanceColor.needsUpdate=true}
  off(){this.w.sita?.delete(this)}
}
