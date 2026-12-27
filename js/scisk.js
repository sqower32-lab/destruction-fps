// Kompresja tekstur na telefonie. Z sieci przychodzą małe pliki JPG, a karta graficzna sama zamienia je na ETC2 zaraz po wczytaniu.
// Tekstura zajmuje potem 4–8 razy mniej pamięci niż zwykła, więc telefon udźwignie ostrzejszy obraz i rzadziej gubi grafikę.
import * as THREE from 'three';
const F={rgb:0x9274,srgb:0x9275,rgba:0x9278,srgba:0x9279,rg:0x9272},W=512;
const FS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D S,T;uniform int L,M,BW,FL,SR;uniform ivec2 Z;out uvec4 o;
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
ivec2 at(ivec2 p){p=min(p,Z-1);if(FL==1)p.y=Z.y-1-p.y;return p;}
const vec4 A0=vec4(2.,5.,9.,13.),A1=vec4(18.,24.,33.,47.),B0=vec4(8.,17.,29.,42.),B1=vec4(60.,80.,106.,183.);
const vec4 E[16]=vec4[16](vec4(3,6,9,15),vec4(3,7,10,13),vec4(2,5,8,13),vec4(2,4,6,13),vec4(3,6,8,12),vec4(3,7,9,11),vec4(4,7,8,11),vec4(3,5,8,11),vec4(2,6,8,10),vec4(2,5,8,10),vec4(2,4,8,10),vec4(2,5,7,10),vec4(3,4,7,10),vec4(1,2,3,10),vec4(4,6,8,9),vec4(3,5,7,9));
uint sw(uint v){return(v>>24)|((v>>8)&0xff00u)|((v<<8)&0xff0000u)|(v<<24);}
vec4 sq(vec4 a){return a*a;}
// kolor: dwa półbloki, średnia każdego i jeden z ośmiu zestawów jasności
uvec2 etc(vec3 c[16]){float be=1e30;uvec2 r=uvec2(0u);
  for(int f=0;f<2;f++){vec3 s0=vec3(0.),s1=vec3(0.);for(int i=0;i<16;i++){if((f==0?i>>2:i&3)<2)s0+=c[i];else s1+=c[i];}s0/=8.;s1/=8.;
    ivec3 q0=ivec3(s0*(31./255.)+.5),q1=ivec3(s1*(31./255.)+.5),d=q1-q0;vec3 b0,b1;uint h;
    if(all(greaterThan(d,ivec3(-5)))&&all(lessThan(d,ivec3(4)))){b0=vec3((q0<<3)|(q0>>2));b1=vec3((q1<<3)|(q1>>2));uvec3 u=uvec3(q0),w=uvec3(d&7);h=(u.r<<27)|(w.r<<24)|(u.g<<19)|(w.g<<16)|(u.b<<11)|(w.b<<8)|2u;}
    else{q0=ivec3(s0*(15./255.)+.5);q1=ivec3(s1*(15./255.)+.5);b0=vec3(q0*17);b1=vec3(q1*17);uvec3 u=uvec3(q0),w=uvec3(q1);h=(u.r<<28)|(w.r<<24)|(u.g<<20)|(w.g<<16)|(u.b<<12)|(w.b<<8);}
    h|=uint(f);vec4 a0=vec4(0.),a1=vec4(0.),e0=vec4(0.),e1=vec4(0.);float t[16],k=0.;
    for(int i=0;i<16;i++){bool z=(f==0?i>>2:i&3)<2;vec3 D=c[i]-(z?b0:b1);float s=(D.r+D.g+D.b)/3.,a=abs(s);t[i]=s;k+=dot(D,D)-3.*s*s;vec4 x=min(sq(a-A0),sq(a-B0)),y=min(sq(a-A1),sq(a-B1));if(z){a0+=x;a1+=y;}else{e0+=x;e1+=y;}}
    int t0=0,t1=0;float m0=1e30,m1=1e30;for(int j=0;j<8;j++){float x=j<4?a0[j]:a1[j-4],y=j<4?e0[j]:e1[j-4];if(x<m0){m0=x;t0=j;}if(y<m1){m1=y;t1=j;}}
    float er=k+3.*(m0+m1);if(er<be){be=er;uint l=0u;for(int i=0;i<16;i++){int j=(f==0?i>>2:i&3)<2?t0:t1;float a=j<4?A0[j]:A1[j-4],b=j<4?B0[j]:B1[j-4],x=abs(t[i]);if(t[i]<0.)l|=1u<<(16+i);if(abs(x-b)<abs(x-a))l|=1u<<i;}r=uvec2(h|(uint(t0)<<5)|(uint(t1)<<2),l);}}
  return uvec2(sw(r.x),sw(r.y));}
// jeden kanał: podstawa, mnożnik i jeden z szesnastu zestawów odchyleń
uvec2 eac(float v[16]){float mn=1e9,mx=-1e9;for(int i=0;i<16;i++){mn=min(mn,v[i]);mx=max(mx,v[i]);}float be=1e30,bb=0.,bm=1.;int bt=13;
  for(int j=0;j<16;j++){float n=E[j].w,m=clamp(ceil((mx-mn)/(2.*n-1.)-.15),1.,15.),b=clamp(floor((mn+mx+m)*.5+.5),0.,255.),e=0.;for(int i=0;i<16;i++){float q=(v[i]-b)/m;vec4 d=q<-.5?abs(-q-E[j]):abs(q-E[j]+1.);float x=min(min(d.x,d.y),min(d.z,d.w))*m;e+=x*x;}if(e<be){be=e;bb=b;bm=m;bt=j;}}
  uint h=(uint(bb)<<24)|(uint(bm)<<20)|(uint(bt)<<16),l=0u;for(int i=0;i<16;i++){float q=(v[i]-bb)/bm;bool g=q<-.5;vec4 d=g?abs(-q-E[bt]):abs(q-E[bt]+1.);uint x=0u;float m=d.x;if(d.y<m){m=d.y;x=1u;}if(d.z<m){m=d.z;x=2u;}if(d.w<m)x=3u;if(!g)x+=4u;int s=45-3*i;if(s>=32)h|=x<<(s-32);else{l|=x<<s;if(s>29)h|=x>>(32-s);}}
  return uvec2(sw(h),sw(l));}
void main(){int id=int(gl_FragCoord.y)*${W}+int(gl_FragCoord.x);
  if(M==0){uvec4 r=uvec4(0u);for(int k=0;k<2;k++){int b=id*2+k;ivec2 q=ivec2(b%BW,b/BW)*4;vec3 c[16];for(int i=0;i<16;i++){vec3 x=texelFetch(S,at(q+ivec2(i>>2,i&3)),L).rgb;c[i]=(SR==1?enc(x):x)*255.;}uvec2 e=etc(c);if(k==0)r.xy=e;else r.zw=e;}o=r;}
  else{ivec2 q=ivec2(id%BW,id/BW)*4;float u[16],v[16];vec3 c[16];for(int i=0;i<16;i++){ivec2 p=at(q+ivec2(i>>2,i&3));if(M==1){vec2 x=texelFetch(S,p,L).rg*255.*1.00343-.5;u[i]=x.x;v[i]=x.y;}else{vec3 x=texelFetch(S,p,L).rgb;c[i]=(SR==1?enc(x):x)*255.;u[i]=min(texelFetch(T,p,L).b*255.,246.);}}
    if(M==1)o=uvec4(eac(u),eac(v));else o=uvec4(eac(u),etc(c));}}`;
const lv=(w,h)=>Math.floor(Math.log2(Math.max(w,h)))+1;
export class Press{
  constructor(r){this.r=r;const g=this.g=r.getContext();this.ok=false;this.n=0;this.ms=0;this.saved=0;
    try{if(!g.getExtension('WEBGL_compressed_texture_etc'))return;this.an=g.getExtension('EXT_texture_filter_anisotropic');const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x},p=this.p=g.createProgram(),v=sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'),f=sh(g.FRAGMENT_SHADER,FS);g.attachShader(p,v);g.attachShader(p,f);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS)){console.warn('scisk',g.getShaderInfoLog(f));return}
      this.u={};for(const k of['S','T','L','M','BW','FL','SR','Z'])this.u[k]=g.getUniformLocation(p,k);this.t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32UI,W,W);this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.t,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)return;
      this.pb=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,this.pb);g.bufferData(g.PIXEL_PACK_BUFFER,W*W*16,g.STREAM_COPY);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);this.va=g.createVertexArray();this.ok=this.test()}catch(e){console.warn('scisk',e);this.ok=false}finally{r.resetState()}}
  // surowy obraz na karcie razem z mniejszymi kopiami
  raw(im,srgb,w=im.width,h=im.height){const g=this.g,t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,lv(w,h),srgb?g.SRGB8_ALPHA8:g.RGBA8,w,h);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.pixelStorei(g.UNPACK_ALIGNMENT,4);if(im.data)g.texSubImage2D(g.TEXTURE_2D,0,0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,im.data);else g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST_MIPMAP_NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);return t}
  // zamiana wszystkich poziomów; layer >= 0 zapisuje do warstwy tekstury tablicowej
  run(src,dst,w,h,mode,fmt,srgb,layer=-1,flip=0,second=null){const g=this.g,u=this.u,t3=layer>=0,T=t3?g.TEXTURE_2D_ARRAY:g.TEXTURE_2D,n=lv(w,h);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.useProgram(this.p);g.bindVertexArray(this.va);for(const k of[g.BLEND,g.DEPTH_TEST,g.CULL_FACE,g.SCISSOR_TEST,g.STENCIL_TEST])g.disable(k);g.colorMask(true,true,true,true);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,second||src);g.activeTexture(g.TEXTURE0);g.uniform1i(u.S,0);g.uniform1i(u.T,1);g.uniform1i(u.M,mode);g.uniform1i(u.SR,srgb?1:0);g.uniform1i(u.FL,flip);
    for(let l=0;l<n;l++){const a=Math.max(1,w>>l),b=Math.max(1,h>>l),bw=Math.ceil(a/4),bh=Math.ceil(b/4),N=bw*bh,bytes=N*(mode?16:8),px=mode?N:Math.ceil(N/2),rw=Math.min(W,px),rh=Math.ceil(px/W);g.bindTexture(g.TEXTURE_2D,src);g.uniform1i(u.L,l);g.uniform1i(u.BW,bw);g.uniform2i(u.Z,a,b);g.viewport(0,0,rw,rh);g.drawArrays(g.TRIANGLES,0,3);g.bindBuffer(g.PIXEL_PACK_BUFFER,this.pb);g.readPixels(0,0,rw,rh,g.RGBA_INTEGER,g.UNSIGNED_INT,0);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.bindBuffer(g.PIXEL_UNPACK_BUFFER,this.pb);g.bindTexture(T,dst);if(t3)g.compressedTexSubImage3D(T,l,0,0,layer,a,b,1,fmt,bytes,0);else g.compressedTexSubImage2D(T,l,0,0,a,b,fmt,bytes,0);g.bindBuffer(g.PIXEL_UNPACK_BUFFER,null)}
    g.bindVertexArray(null);g.bindFramebuffer(g.FRAMEBUFFER,null)}
  store(T,fmt,w,h,d,an){const g=this.g,t=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(T,t);if(d)g.texStorage3D(T,lv(w,h),fmt,w,h,d);else g.texStorage2D(T,lv(w,h),fmt,w,h);g.texParameteri(T,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(T,g.TEXTURE_WRAP_T,g.REPEAT);g.texParameteri(T,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);if(this.an)g.texParameterf(T,this.an.TEXTURE_MAX_ANISOTROPY_EXT,an);return t}
  // podpięcie gotowej tekstury pod obiekt three, który sam już niczego nie wysyła
  bind(t,h){const P=this.r.properties,q=P.get(t);if(t.sc_)t.dispose();const p=P.get(t);p.__webglTexture=h;p.__webglInit=true;p.__version=t.version;t.sc_=h;const f=()=>{t.removeEventListener('dispose',f);this.g.deleteTexture(h);P.remove(t);t.sc_=null;this.n--};t.addEventListener('dispose',f);this.n++}
  // kind: col (barwa), orm (trzy kanały), nrm (wypukłości: dwa kanały w wyższej jakości, trzeci liczy shader)
  put(t,im,kind){const t0=performance.now(),g=this.g,s=kind==='col',w=im.width,h=im.height,src=this.raw(im,s),nm=kind==='nrm',fmt=nm?F.rg:s?F.srgb:F.rgb,d=this.store(g.TEXTURE_2D,fmt,w,h,0,4);this.run(src,d,w,h,nm?1:0,fmt,s);g.deleteTexture(src);this.r.resetState();im.close?.();t.image={width:w,height:h};this.bind(t,d);this.saved+=w*h*(nm?4:4.67);this.ms+=performance.now()-t0}
  // warstwy świata: barwa z szorstkością w przezroczystości i osobno wypukłości
  world(S,n,an){const g=this.g,mk=f=>{const t=new THREE.DataArrayTexture(new Uint8Array(4),1,1,1);t.version=0;this.bind(t,this.store(g.TEXTURE_2D_ARRAY,f,S,S,n,an));return t};const o={c:mk(F.srgba),n:mk(F.rg)};this.r.resetState();return o}
  layer(o,i,S,c,n){const t0=performance.now(),g=this.g,a=this.raw(c,true),b=this.raw(n,false);this.run(a,o.c.sc_,S,S,2,F.srgba,true,i,1,b);this.run(b,o.n.sc_,S,S,1,F.rg,false,i,1);g.deleteTexture(a);g.deleteTexture(b);this.r.resetState();c.close?.();n.close?.();this.ms+=performance.now()-t0}
  // próba na małym obrazku: gdy karta oddaje coś innego, niż dostała, zostają zwykłe tekstury
  test(){const g=this.g,S=64,d=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,k=((x>>3)+(y>>3))&1;d[i]=x*3+30;d[i+1]=y*3+20+k*30;d[i+2]=120+k*60;d[i+3]=255}const src=this.raw({data:d,width:S,height:S},false),fb=g.createFramebuffer(),rt=g.createTexture();g.bindTexture(g.TEXTURE_2D,rt);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,S,S);
    const pr=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'],[g.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;uniform sampler2D S;out vec4 o;void main(){o=texelFetch(S,ivec2(gl_FragCoord.xy),0);}']]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);g.attachShader(pr,x)}g.linkProgram(pr);let ok=true;const out=new Uint8Array(S*S*4);this.err=[];
    for(const[m,f,ch]of[[0,F.rgb,3],[1,F.rg,2],[2,F.rgba,4]]){const t=this.store(g.TEXTURE_2D,f,S,S,0,1);this.run(src,t,S,S,m,f,false);g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,rt,0);g.useProgram(pr);g.bindVertexArray(this.va);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(g.getUniformLocation(pr,'S'),0);g.viewport(0,0,S,S);g.drawArrays(g.TRIANGLES,0,3);g.readPixels(0,0,S,S,g.RGBA,g.UNSIGNED_BYTE,out);let e=0;for(let i=0;i<S*S;i++)for(let c=0;c<ch;c++){const q=out[i*4+c]-(c===3?d[i*4+2]:d[i*4+c]);e+=q*q}e=Math.sqrt(e/(S*S*ch));this.err.push(+e.toFixed(2));if(!(e<9))ok=false;g.deleteTexture(t)}
    if(g.getError())ok=false;g.deleteProgram(pr);g.deleteFramebuffer(fb);g.deleteTexture(rt);g.deleteTexture(src);g.bindVertexArray(null);return ok}
}
