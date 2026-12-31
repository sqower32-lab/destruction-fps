// Koniec gry w Zombie: baner, podium, tytuły (Łowca, Roznosiciel, Medyk...) i ranking ludzi, z którymi się gra.
// Ranking zapisuje się u każdego gracza osobno, w jego ustawieniach; boty do niego nie wchodzą.
import {clamp,esc} from './util.js';
const mm=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,n0=x=>Number.isFinite(+x)?+x:0,I=n=>String(Math.round(n0(n))).replace(/\B(?=(\d{3})+$)/g,' '),TR=210;
// tytuł: nazwa, barwy odznaki, rysunek w polu 48 x 48
const T={
  low:['Łowca',['#ffcf4a','#b3430f'],'<path d="M24 9c-8 0-13 5.500-13 12.500 0 4.200 2 6.800 4.500 8.500v5h4v-3h2.500v3h4v-3h2.500v3h4v-5c2.500-1.700 4.500-4.300 4.500-8.500C37 14.500 32 9 24 9z"/><path class="d" d="M18.500 19a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm11 0a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM24 25.500l1.800 3.500h-3.600z"/><path class="k" d="M24 4v7M24 37v7M4 23h6M38 23h6"/>'],
  zar:['Roznosiciel',['#c8ff5a','#2c7a1c'],'<path d="M24 7l4 6 7-1-1 7 6 5-6 4 1 7-7-1-4 6-4-6-7 1 1-7-6-4 6-5-1-7 7 1z"/><circle class="d" cx="24" cy="24" r="6.500"/><circle cx="22" cy="22" r="2"/>'],
  nie:['Niezłomny',['#8fd8ff','#1d4f8f'],'<path d="M24 6l14 5v11c0 9.500-6 16-14 20-8-4-14-10.500-14-20V11z"/><path class="d" d="M24 13l3 7 7 .6-5.400 4.600 1.700 7L24 28.400 17.700 32.200l1.700-7L14 20.600l7-.6z"/>'],
  ofi:['Pierwsza ofiara',['#ff9b8a','#8f1d1d'],'<path d="M14 12c0-3 4-3 4 0v9-13c0-3 4-3 4 0v12-13c0-3 4-3 4 0v13-10c0-3 4-3 4 0v16l3-4c2-2.500 5-.5 3.500 2.300L31 35c-1.500 3-4 6-9 6-6 0-9-4-9-10V12z"/><path class="k d" d="M17 26c3 2 8 2 12 0"/>'],
  zero:['Pacjent zero',['#d6a2ff','#5a1f8f'],'<path d="M19 6h10v4h-2v8l10 17c1.500 3-.3 6-3.500 6h-19C11.300 41 9.500 38 11 35l10-17v-8h-2z"/><path class="d" d="M17.500 30h13l4 7h-21z"/><circle cx="22" cy="34" r="1.500"/><circle cx="27" cy="32.500" r="1.200"/>'],
  hs:['Snajper',['#ffcf4a','#7a4a12'],'<path d="M24 7a17 17 0 1 0 0 34 17 17 0 0 0 0-34zm0 5a12 12 0 1 1 0 24 12 12 0 0 1 0-24z"/><path class="k" d="M24 3v12M24 33v12M3 24h12M33 24h12"/><circle cx="24" cy="24" r="3"/>'],
  med:['Medyk',['#ffffff','#b32626'],'<path d="M24 41C12 33 7 27 7 19.500A8.800 8.800 0 0 1 24 15a8.800 8.800 0 0 1 17 4.500C41 27 36 33 24 41z"/><path class="d" d="M21 18h6v5h5v6h-5v5h-6v-5h-5v-6h5z"/>'],
  kre:['Krezus',['#ffe27a','#8f6a0f'],'<path d="M8 17l8 6 8-13 8 13 8-6-3.500 20h-25z"/><path class="d" d="M13 32h22v2.500H13z"/><circle cx="24" cy="27" r="2.600" class="d"/>']};
let id=0;
const badge=k=>{const[,[a,b],d]=T[k],i='zg'+(++id);return`<svg viewBox="0 0 48 48" class="zod"><defs><linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g fill="url(#${i})" stroke="${b}" stroke-width="1">${d}</g></svg>`};
// czas do zarażenia; kto dotrwał zdrowy, ma cały czas rundy
const surv=(Z,b)=>b.inf?n0(b.tz):Math.max(0,TR-n0(Z.tl_)),best=(L,f,min=1)=>{let o=null,v=min-1e-6;for(const b of L){const x=f(b);if(x>v){v=x;o=b}}return o&&[o,v]};
export function titles(Z){const L=Z.all,o=[],add=(k,r,f)=>{if(r)o.push([k,r[0],f(r[1])])};
  if(Z.inf){add('low',best(L,b=>b.kills),v=>`Zabite zombie: ${v}`);add('zar',best(L,b=>b.zar),v=>`Zarażone osoby: ${v}`);add('nie',best(L,b=>surv(Z,b)+(b.inf?0:1)),v=>`Bez zarażenia: ${mm(Math.min(TR,v))}`);const f=L.filter(b=>b.inf&&!b.first).sort((a,b)=>a.tz-b.tz)[0];if(f)o.push(['ofi',f,`Złapany po ${mm(f.tz)}`]);const z=L.find(b=>b.first);if(z)o.push(['zero',z,`Zarażone osoby: ${n0(z.zar)}`])}
  else{add('low',best(L,b=>b.kills),v=>`Zabite zombie: ${v}`);add('hs',best(L,b=>b.hs),v=>`Trafienia w głowę: ${v}`);if(L.length>1)add('med',best(L,b=>b.res),v=>`Uratowane osoby: ${v}`);add('kre',best(L,b=>b.tot),v=>`Punkty: ${I(v)}`)}return o}
export const wonBy=(Z,b)=>Z.inf?Z.side==='s'?!b.inf&&!!b.alive:Z.side==='z'&&(b.zar>0||!!b.first):!!Z.won;
// wynik skończonej gry dopisany ludziom, którzy w niej byli; własny ma stały klucz, więc zmiana nicku niczego nie gubi
export function note(Z){const s=Z.g.set,R=s.zrk&&typeof s.zrk==='object'?s.zrk:s.zrk={},m=Z.inf?'inf':'fale',B=R[m]??={},t=titles(Z).find(q=>q[0]==='low');for(const b of Z.all){if(!b.me&&!b.hu)continue;const k=b.me?'#':String(b.name).slice(0,14),q=B[k]??={g:0,w:0,l:0,k:0,z:0,f:0,s:0};q.g++;q.w+=wonBy(Z,b)?1:0;q.l+=t&&t[1]===b?1:0;q.k+=n0(b.kills);q.z+=n0(b.zar);q.f=Math.max(q.f,Z.inf?Math.round(surv(Z,b)):n0(Z.done_));q.s=Date.now()}
  const K=Object.keys(B);if(K.length>40)for(const k of K.filter(k=>k!=='#').sort((a,b)=>B[a].s-B[b].s).slice(0,K.length-40))delete B[k]}
export function table(s,m){const B=s.zrk?.[m];if(!B)return'';const L=Object.entries(B).filter(([,q])=>q&&n0(q.g)>0).sort((a,b)=>n0(b[1].w)-n0(a[1].w)||n0(b[1].l)-n0(a[1].l)||n0(b[1].k)-n0(a[1].k)).slice(0,10);if(!L.length)return'';const inf=m==='inf';
  return`<table class="zrt"><thead><tr><th></th><th>Gracz</th><th>Wygrane</th><th>Łowca</th><th>Zab.</th><th>${inf?'Zaraził':'Fala'}</th></tr></thead><tbody>${L.map(([k,q],i)=>`<tr class="${k==='#'?'me':''}"><td><i class="m${i<3?i+1:0}">${i+1}</i></td><td>${k==='#'?'Ty':esc(k)}</td><td><b>${n0(q.w)}</b> z ${n0(q.g)}<u style="--v:${Math.round(clamp(n0(q.w)/n0(q.g))*100)}%"></u></td><td>${n0(q.l)}</td><td>${I(q.k)}</td><td>${inf?n0(q.z):n0(q.f)}</td></tr>`).join('')}</tbody></table>`}
// cały blok na ekran końcowy
export function glory(Z){const s=Z.inf?Z.side==='s':!!Z.won,L=Z.rows().slice(0,3),mx=Math.max(1,L[0]?.tot||1),nm=b=>b.me?'Ty':esc(b.name),n=Z.all.filter(b=>!b.inf&&b.alive).length,sub=Z.inf?s?`Dotrwało ${n} z ${Z.all.length}`:'Nie został nikt zdrowy':s?'Ewakuacja udana':`Horda wygrała po ${Z.done_===1?'jednej fali':Z.done_+' falach'}`,O=[1,0,2].filter(i=>L[i]);
  return`<div class="zch ${s?'s':'z'}"><figure><img src="assets/ui/zr_${s?'oca':'zar'}.jpg" alt="" width="1120" height="360"><figcaption><b>${Z.inf?s?'Ocaleni wygrywają':'Miasto zarażone':s?'Ocaleni':'Horda wygrywa'}</b><span>${sub}</span></figcaption></figure>
<ol class="zpd">${O.map(i=>{const b=L[i];return`<li class="p${i+1}${b.me?' me':''}" style="--h:${Math.round(38+62*Math.sqrt(n0(b.tot)/mx))}%"><strong>${nm(b)}</strong><span>${I(b.tot)} pkt</span><i>${i+1}</i></li>`}).join('')}</ol>
<ul class="zty">${titles(Z).map(([k,b,v])=>`<li class="${b.me?'me':''}">${badge(k)}<div><small>${T[k][0]}</small><b>${nm(b)}</b><span>${v}</span></div></li>`).join('')}</ul>
<h3>Ranking ekipy</h3>${table(Z.g.set,Z.inf?'inf':'fale')}</div>`}
