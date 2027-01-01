// Wczytywanie modeli z Blendera (JSON) i tekstur z rzeczywistym postępem.
import * as THREE from 'three';
import {LAYERS,BASE_LAYERS,WEAPONS} from './config.js';
import {b64} from './util.js';
// ściskanie tekstur na telefonie (scisk.js); null = zwykłe tekstury
let P=null;export const setPress=p=>{P=p;if(!p||setPress.z)return;setPress.z=1;const C=THREE.ShaderChunk,k='normal_fragment_maps',a='.xyz * 2.0 - 1.0;';if(!C[k].includes(a))throw new Error('normal chunk');C[k]=C[k].split(a).join(a+' mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));')};
export const A={props:null,wpn:null,soldier:null,tex:{},arr:null};
export function geo(m,world=true){
  const g=new THREE.BufferGeometry(),n=m.n,p=b64(m.p,Int16Array),P=new Float32Array(n*3),nl=b64(m.nl,Int8Array),N=new Int8Array(n*4),uv=b64(m.uv,Int16Array),U=new Float32Array(n*2),ks=m.ps/32767,ku=m.us/32767;
  for(let i=0;i<n*3;i++)P[i]=p[i]*ks; for(let i=0;i<n*2;i++)U[i]=uv[i]*ku; if(!world)for(let i=1;i<n*2;i+=2)U[i]=1-U[i]; N.set(nl);
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); const ib=new THREE.InterleavedBuffer(N,4); g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,0,true)); g.setAttribute('uv',new THREE.BufferAttribute(U,2));
  if(world){const l=new Uint8Array(n),c4=b64(m.c,Uint8Array); for(let i=0;i<n;i++)l[i]=nl[i*4+3]; g.setAttribute('lay',new THREE.BufferAttribute(l,1)); g.setAttribute('color',new THREE.BufferAttribute(c4,4,true))}
  if(m.sw){g.setAttribute('skinWeight',new THREE.BufferAttribute(b64(m.sw,Uint8Array),4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(b64(m.si,Uint8Array),4))}
  g.setIndex(new THREE.BufferAttribute(m.big?b64(m.i,Uint32Array):b64(m.i,Uint16Array),1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// wygląd żołnierza składany z części
export const LOOK={face:['body','pack','scarf','h_face','helmet','headset','strap'],cap:['body','scarf','h_face','h_cap','headset'],mask:['body','scarf','h_mask','helmet','headset','strap'],heavy:['body','heavy','h_mask','h_heavy','helmet','headset'],space:['body','scarf']};
function join(L){const g=new THREE.BufferGeometry(),n=L.reduce((a,x)=>a+x.attributes.position.count,0),m=L.reduce((a,x)=>a+x.index.count,0),P=new Float32Array(n*3),N=new Int8Array(n*4),U=new Float32Array(n*2),W=new Uint8Array(n*4),S=new Uint8Array(n*4),I=n>65535?new Uint32Array(m):new Uint16Array(m);let v=0,i=0;for(const x of L){const a=x.attributes,ix=x.index.array;P.set(a.position.array,v*3);N.set(a.normal.data.array,v*4);U.set(a.uv.array,v*2);W.set(a.skinWeight.array,v*4);S.set(a.skinIndex.array,v*4);for(let k=0;k<ix.length;k++)I[i++]=ix[k]+v;v+=a.position.count}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N,4),3,0,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(S,4));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return g}
const get=async(u,prog)=>{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);if(!r.body)return r.blob();const rd=r.body.getReader(),ch=[];for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);prog(value.length)}return new Blob(ch)};
export const img=async b=>{if(self.createImageBitmap)try{return await createImageBitmap(b)}catch(e){}const i=new Image();i.src=URL.createObjectURL(b);await i.decode();return i};
// te bronie i części są w pamięci od początku; każda inna broń ma na starcie tylko uproszczoną bryłę
const CORE=['rifle','shotgun','smg','att','turret','grenade','charge','arms'];
export const LAZY=Object.keys(WEAPONS).filter(k=>!CORE.includes(k)),WTEX=[...CORE,...LAZY];
const flat=(c,srgb)=>{const v=document.createElement('canvas');v.width=v.height=1;const x=v.getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);const t=new THREE.Texture(v);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;return t},PX={col:0,orm:0,nrm:0};
const GOT={},GOT3={},BL=new Map();
// tekstury broni leżą w jednym pliku jedna za drugą: kolor, szorstkość z metalem i zacienieniem, wypukłości, maska malowania; na końcu cztery długości. Jedno pobranie zamiast czterech.
const part=async(b,i,z)=>{const L=new DataView(await b.slice(b.size-16).arrayBuffer());let o=0;for(let j=0;j<i;j++)o+=L.getUint32(j*4,true);const q=b.slice(o,o+L.getUint32(i*4,true),'image/jpeg');if(z&&self.createImageBitmap)try{return await createImageBitmap(q,{resizeWidth:z,resizeHeight:z,resizeQuality:'high'})}catch(e){}return img(q)};
const sheet=async(k,d,prog=()=>{})=>{const u=`assets/wpn${d}/${k}.jpg`;let b=BL.get(u);if(!b){b=await get(u,prog);BL.set(u,b)}return b};
const put=(b,k,s='')=>Promise.all(['col','orm','nrm'].map(async(n,i)=>{const t=A.tex[k+s+'_'+n],q=await part(b,i,s?512:0);if(P){P.put(t,q,n);return}t.dispose();t.image=q;t.needsUpdate=true}));
const blank=(k,s='')=>{for(const[n,c]of[['col','#2a2c2e'],['orm','#ff9060'],['nrm','#8080ff']]){const t=A.tex[k+s+'_'+n]=flat(c,n==='col');PX[n]||=t.image}};
// śmigłowiec i zrzut dociągają się dopiero na mecz
// widoczne części modyfikacji broni
export const modLoad=()=>A.modP||=fetch('assets/mods.json').then(r=>r.json()).then(d=>{A.mods={};for(const k in d)A.mods[k]=geo(d[k]);return A.mods}).catch(()=>{A.modP=null});
export const modeLoad=()=>A.modeP||=fetch('assets/mode.json').then(r=>r.json()).then(d=>{const o={};for(const k in d)o[k]=geo(d[k]);return A.mode=o}).catch(()=>{A.modeP=null});
export const ksLoad=()=>A.ksP||=fetch('assets/ks.json').then(r=>r.json()).then(d=>{for(const v of Object.values(d)){v.geo={};for(const k in v.nodes)v.geo[k]=geo(v.nodes[k]);v.nodes=null}return A.ks=d}).catch(()=>{A.ksP=null});
// ruchy z nagrań (emotki, zwycięstwa, dobicia): dociągają się w tle; broń zostaje w spoczynku, a dłonie prowadzi sam klip
export const movLoad=()=>A.mvP||=fetch('assets/char/ruchy.json').then(r=>r.json()).then(d=>{const o=A.soldier.bones.find(b=>b.n==='weapon').o;for(const c of Object.values(d)){c.q=b64(c.q,Int16Array);c.h=b64(c.h,Float32Array);const m=c.n+1;c.v??=0;c.w=new Float32Array(m*3);for(let i=0;i<m*3;i++)c.w[i]=o[i%3];c.g=new Uint8Array(m*2)}return A.mv=d}).catch(()=>{A.mvP=null});
// postacie na wspólnym szkielecie: każda w jednym pliku (siatka bliska, daleka i tekstury), dociągana w tle po starcie gry
export const POST={szturm:'Szturmowiec',najem:'Najemnik',pancer:'Pancerny',snaj:'Snajper',zwiad:'Zwiadowczyni'};A.post={};const PP={},POQ=[];
export const postLoad=k=>PP[k]||=(async()=>{const r=await fetch(`assets/char/o_${k}.json`);if(!r.ok)throw new Error(k+' '+r.status);const d=await r.json(),S=A.char512?512:0;
  for(const n of['col','nrm','orm']){const b=new Blob([b64(d[n],Uint8Array)],{type:'image/jpeg'});let im=null;if(S&&self.createImageBitmap&&n!=='orm')try{im=await createImageBitmap(b,{resizeWidth:S,resizeHeight:S,resizeQuality:'high'})}catch(e){}im||=await img(b);const t=new THREE.Texture(P?undefined:im);t.flipY=false;t.colorSpace=n==='col'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;if(P)P.put(t,im,n);else t.needsUpdate=true;A.tex[`o_${k}_${n}`]=t;A.gpu?.(t);await new Promise(q=>setTimeout(q,30))}
  A.post[k]={hi:join([geo(d.hi,false)]),lo:join([geo(d.lo,false)])};for(const f of POQ)f(k)})().catch(e=>{PP[k]=null;console.warn('post',e)});
export const onPost=f=>POQ.push(f);
export const airLoad=()=>A.airP||=fetch('assets/air.json').then(r=>r.json()).then(d=>{for(const v of Object.values(d)){v.geo={};for(const k in v.nodes)v.geo[k]=geo(v.nodes[k]);v.nodes=null}return A.air=d}).catch(()=>{A.airP=null});
// rekwizyty i duże modele jednej mapy: dociągają się raz, przy jej pierwszym wczytaniu
const MP={};
export const mapLoad=id=>MP[id]||=fetch(`assets/maps/${id}.json`).then(r=>{if(!r.ok)throw new Error(id+' '+r.status);return r.json()}).then(d=>{for(const k in d.props){if(A.props.props[k])continue;const m=A.props.props[k]={...d.props[k]};m.geo=geo(m.m);m.lodGeo=m.lod?geo(m.lod):m.geo;m.lod||=m.m;m.pieces.forEach(p=>p.geo=geo(p.m))}A.big=A.big||{};for(const k in d.nodes)A.big[k]=geo(d.nodes[k]);for(const k in d.veh||{}){const v=A.veh[k]=d.veh[k];if(!v.nodes)continue;v.geo={};for(const n in v.nodes)v.geo[n]=geo(v.nodes[n]);v.nodes=null;if(k==='muflon')v.geo.gun=A.veh.buggy.geo.gun}if(d.suit['0'])A.suit=[geo(d.suit['0']),geo(d.suit['1'])]}).catch(e=>{MP[id]=null;throw e});
export async function loadAll(onBytes,size,wsize=size){
  let done=0;const D=size>512?'':'512';A.char512=!!D;const pr=n=>onBytes(done+=n);
  const js=async u=>JSON.parse(await(await get(u,pr)).text());
  const tex=async(k,u,srgb)=>{const im=await img(await get(u,pr)),t=new THREE.Texture(P?undefined:im);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;if(P)P.put(t,im,srgb?'col':k.endsWith('nrm')?'nrm':'orm');else t.needsUpdate=true;A.tex[k]=t};
  // warstwy świata -> dwie tekstury tablicowe
  const S=wsize,n=LAYERS.length,ca=P?null:new Uint8Array(S*S*4*n),na=P?null:new Uint8Array(S*S*4*n),cv=document.createElement('canvas');cv.width=cv.height=P?1:S;const cx=cv.getContext('2d',{willReadFrequently:true});
  const layer=async(i,s,arr)=>{const im=await img(await get(`assets/tex${S>512?'':'512'}/${LAYERS[i]}_${s}.jpg`,pr));cx.setTransform(1,0,0,-1,0,S);cx.drawImage(im,0,0,S,S);arr.set(cx.getImageData(0,0,S,S).data,i*S*S*4)};
  // na telefonie warstwy idą na kartę po jednej, więc w pamięci jest naraz tylko jeden rozpakowany obraz
  A.pack=!!P;if(P)A.arr=P.world(S,n,S>512?6:4);let line=Promise.resolve();const both=async i=>{const[c,m]=await Promise.all(['c','n'].map(s=>get(`assets/tex${S>512?'':'512'}/${LAYERS[i]}_${s}.jpg`,pr)));return line=line.then(async()=>{const a=await img(c),b=await img(m);P.layer(A.arr,i,S,a,b)})};
  A.need=async(names,prog=()=>{})=>{const l=names.map(n=>LAYERS.indexOf(n)).filter(i=>i>=0&&!A.has.has(i));if(!l.length)return;let k=0;if(P){await Promise.all(l.map(i=>both(i).then(()=>prog(++k/l.length))));l.forEach(i=>A.has.add(i));return}await Promise.all(l.flatMap(i=>[layer(i,'c',ca),layer(i,'n',na)].map(p=>p.then(()=>prog(++k/l.length/2)))));l.forEach(i=>A.has.add(i));A.arr.c.needsUpdate=A.arr.n.needsUpdate=true};A.has=new Set(LAYERS.slice(0,BASE_LAYERS).map((_,i)=>i));
  await Promise.all([js('assets/props.json').then(v=>A.props=v),js('assets/props2.json').then(v=>A.p2=v),js('assets/vehicles.json').then(v=>A.veh=v),js('assets/wpn/weapons.json').then(v=>A.wpn=v),js('assets/char/soldier.json').then(v=>A.soldier=v),js('assets/char/hands.json').then(v=>A.hands=v),
    ...CORE.map(async w=>{blank(w);await put(await sheet(w,D,pr),w)}),
    tex('soldier_col',`assets/char${D}/soldier_col.jpg`,1),tex('soldier_colb',`assets/char${D}/soldier_colb.jpg`,1),tex('soldier_orm',`assets/char${D}/soldier_orm.jpg`),tex('soldier_nrm',`assets/char${D}/soldier_nrm.jpg`),
    ...LAYERS.slice(0,BASE_LAYERS).flatMap((_,i)=>P?[both(i)]:[layer(i,'c',ca),layer(i,'n',na)])]);
  for(const w of LAZY){blank(w);blank(w,'3')}
  // pełny model i ostre tekstury: tylko dla broni, którą gracz ma w rękach albo w podglądzie
  const mesh=async k=>{const q=A.wpn[k];if(q.ok)return;const d=await(await fetch(`assets/wpn/g/${k}.json`)).json();for(const n in d)q.geo[n]=geo(d[n],false);q.ok=1;A.onGun?.(k)};
  A.gun=k=>k?.[1]==='_'?A.knL?.():LAZY.includes(k)?GOT[k]||=Promise.all([sheet(k,D).then(b=>put(b,k)),mesh(k)]).catch(e=>{console.warn('gun',k,e);GOT[k]=null}):Promise.resolve();
  // broń w rękach innych: mniejsze tekstury, osobne od tych z widoku z oczu
  A.gun3=k=>LAZY.includes(k)?GOT3[k]||=sheet(k,'512').then(b=>put(b,k,'3')).catch(()=>{GOT3[k]=null}):Promise.resolve();
  // sam zapas w pamięci przeglądarki, bez dekodowania: późniejszy zakup w sklepie nie czeka na sieć
  A.fetchGun=async k=>{if(!LAZY.includes(k)||GOT[k])return;const u=`assets/wpn${D}/${k}.jpg`;try{if(!BL.has(u))BL.set(u,await get(u,()=>{}));if(!A.wpn[k].ok)await(await fetch(`assets/wpn/g/${k}.json`)).blob()}catch(e){}};
  // przed nowym meczem znikają z karty graficznej bronie, których gracz już nie ma
  A.trim=keep=>{for(const k of LAZY){if(GOT[k]&&!keep.includes(k)){GOT[k]=null;for(const n of['col','orm','nrm']){const t=A.tex[k+'_'+n];t.dispose();t.image=PX[n];t.needsUpdate=true}}}if(BL.size>24)for(const u of[...BL.keys()].slice(0,BL.size-24))BL.delete(u)};
  A.mask=async k=>part(await sheet(k,D),3);
  const mk=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,S,S,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=S>512?8:4;t.needsUpdate=true;return t};
  if(!P)A.arr={c:mk(ca,1),n:mk(na,0)};
  for(const k in A.p2)A.props.props[k]={...A.p2[k],lod:A.p2[k].lod||A.p2[k].m};A.p2=null;for(const m of Object.values(A.props.props)){m.geo=geo(m.m);m.lodGeo=m.lod===m.m?m.geo:geo(m.lod);m.pieces.forEach(p=>p.geo=geo(p.m))}
  for(const k in A.props.chunks)A.props.chunks[k]=geo(A.props.chunks[k]);
  for(const v of Object.values(A.veh)){v.geo={};for(const k in v.nodes)v.geo[k]=geo(v.nodes[k]);v.nodes=null}
  for(const w in A.wpn){const q=A.wpn[w];q.geo={};for(const k in q.nodes)q.geo[k]=geo(q.nodes[k],false)}
  const ha=A.hands;ha.geo={R:geo(ha.R,false),L:geo(ha.L,false),W:geo(ha.W,false)};for(const k in ha.pose)for(const c of['R','L']){const q=ha.pose[k][c];ha.pose[k][c]=Array.from({length:15},(_,i)=>new THREE.Quaternion(q[i*4],q[i*4+1],q[i*4+2],q[i*4+3]).normalize())}
  // warianty wyglądu: części scalone w jedną siatkę, więc każda postać to nadal jedno wywołanie rysowania
  const so=A.soldier,nd={hi:{},lo:{}};for(const l of['hi','lo'])for(const k in so[l])nd[l][k]=geo(so[l][k],false);so.geo={};for(const k in LOOK)so.geo[k]={hi:join(LOOK[k].map(n=>nd.hi[n])),lo:join(LOOK[k].map(n=>nd.lo[n]))};so.hi=so.lo=null;
  for(const c of Object.values(so.clips)){c.q=b64(c.q,Int16Array);c.h=b64(c.h,Float32Array);c.w=b64(c.w,Float32Array);c.g=b64(c.g,Uint8Array)}
}
