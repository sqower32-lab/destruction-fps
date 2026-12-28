// Scalanie zniszczonego świata, żeby długi mecz nie rysował coraz więcej osobnych siatek:
// Walls: uszkodzona ściana, która od chwili się nie zmienia, trafia do wspólnej siatki swojego kwadratu mapy; Pieces: lecące części mebli w jednym rysowaniu.
import * as THREE from 'three';
import {M} from './render.js';
const S=26,REST=2.2;   // bok kwadratu w metrach i po ilu sekundach spokoju ściana się scala
const _b=new THREE.Sphere();
class Cell{
  constructor(w){this.w=w;this.n=0;this.dead=0;this.cap=0;this.L=new Map();this.m=null}
  // bufory rosną skokami, a przy okazji znikają z nich dziury po ścianach zniszczonych drugi raz
  fit(add){if(this.cap&&this.n+add<=this.cap&&this.dead<this.n*.5)return;const live=this.n-this.dead,cap=Math.max(24000,Math.ceil((live+add)*1.6)),P=new Float32Array(cap*3),N=new Int8Array(cap*4),U=new Float32Array(cap*2),C=new Uint8Array(cap*4);let k=0;
    for(const r of this.L.values()){P.set(this.P.subarray(r.a*3,(r.a+r.n)*3),k*3);N.set(this.N.subarray(r.a*4,(r.a+r.n)*4),k*4);U.set(this.U.subarray(r.a*2,(r.a+r.n)*2),k*2);C.set(this.C.subarray(r.a*4,(r.a+r.n)*4),k*4);r.a=k;k+=r.n}
    this.P=P;this.N=N;this.U=U;this.C=C;this.cap=cap;this.n=k;this.dead=0;const g=new THREE.BufferGeometry(),ib=this.ib=new THREE.InterleavedBuffer(C,4);g.setAttribute('position',this.aP=new THREE.BufferAttribute(P,3));g.setAttribute('normal',this.aN=new THREE.BufferAttribute(N,4,true));g.setAttribute('uv',this.aU=new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.InterleavedBufferAttribute(ib,3,0,true));g.setAttribute('lay',new THREE.InterleavedBufferAttribute(ib,1,3));g.boundingSphere=this.m?this.m.geometry.boundingSphere:new THREE.Sphere(new THREE.Vector3(),-1);
    if(!this.m){this.m=new THREE.Mesh(g,this.w.matW);this.m.layers.set(1);this.m.matrixAutoUpdate=false;this.w.scene.add(this.m)}else{this.m.geometry.dispose();this.m.geometry=g}}
  add(p){const G=p.mesh.geometry.attributes,n=G.position.count;this.fit(n);const a=this.n,N=G.normal.array;this.P.set(G.position.array,a*3);this.U.set(G.uv.array,a*2);for(let i=0;i<n;i++){const k=(a+i)*4;this.N[k]=Math.round(N[i*3]*127);this.N[k+1]=Math.round(N[i*3+1]*127);this.N[k+2]=Math.round(N[i*3+2]*127);this.C[k]=G.color.array[i*3];this.C[k+1]=G.color.array[i*3+1];this.C[k+2]=G.color.array[i*3+2];this.C[k+3]=G.lay.array[i]}
    for(const[q,s]of[[this.aP,3],[this.aN,4],[this.aU,2],[this.ib,4]]){q.addUpdateRange(a*s,n*s);q.needsUpdate=true}this.L.set(p,{a,n});this.n+=n;const g=this.m.geometry,b=g.boundingSphere;_b.copy(p.mesh.geometry.boundingSphere);b.radius<0?b.copy(_b):b.union(_b);g.setDrawRange(0,this.n);this.m.visible=true}
  out(p){const r=this.L.get(p);if(!r)return;this.L.delete(p);this.P.fill(0,r.a*3,(r.a+r.n)*3);this.aP.addUpdateRange(r.a*3,r.n*3);this.aP.needsUpdate=true;this.dead+=r.n;if(!this.L.size){this.n=this.dead=0;this.m.geometry.setDrawRange(0,0);this.m.visible=false}}
}
export class Walls{
  constructor(w){this.w=w;this.c=new Map();this.q=new Set()}
  // ściana właśnie przebudowana: wraca do własnej siatki i czeka na spokój
  warm(p){if(p.cold){p.cold.out(p);p.cold=null}if(p.group)return;p.bt=this.w.time;this.q.add(p)}
  update(){if(!this.q.size)return;const T=this.w.time;let n=0,v=0;for(const p of this.q){if(++n>40)break;if(p.meshDirty||T-p.bt<REST){this.q.delete(p);this.q.add(p);continue}
      const m=p.mesh;this.q.delete(p);if(!m)continue;const k=m.geometry.attributes.position?.count||0;if(k){const id=Math.floor(p.cx/S)+','+Math.floor(p.cz/S);let c=this.c.get(id);if(!c)this.c.set(id,c=new Cell(this.w));c.add(p);p.cold=c;v+=k}m.removeFromParent();m.geometry.dispose();p.mesh=null;if(v>9000)break}}
}
// lecące części mebli: jedna siatka zbiorcza, każda część to macierz w teksturze
export class Pieces{
  constructor(scene,n){this.id=new Map();this.V=30000;this.I=60000;const m=this.m=new THREE.BatchedMesh(n,this.V,this.I,M.world);m.frustumCulled=false;m.perObjectFrustumCulled=false;m.sortObjects=false;m.layers.set(2);m.visible=false;this.n=0;scene.add(m)}
  add(geo,mx){const m=this.m;let g=this.id.get(geo);if(g===undefined){const v=geo.attributes.position.count,i=geo.index.count;if(m.unusedVertexCount<v||m.unusedIndexCount<i){this.V=Math.max(this.V*2,this.V+v);this.I=Math.max(this.I*2,this.I+i);m.setGeometrySize(this.V,this.I)}g=m.addGeometry(geo);this.id.set(geo,g)}if(m.instanceCount>=m.maxInstanceCount)return-1;const k=m.addInstance(g);m.setMatrixAt(k,mx);this.n++;m.visible=true;return k}
  set(k,mx){this.m.setMatrixAt(k,mx)}
  del(k){this.m.deleteInstance(k);if(--this.n<=0)this.m.visible=false}
}
