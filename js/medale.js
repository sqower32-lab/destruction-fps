// Medale za akcje: godło (kształt i metal zależą od rodzaju i trudności) rysowane raz jako SVG, nazwa, opis i punkty.
import {ic} from './icons.js';
import {esc} from './util.js';
// kształt: c = krąg (obroty), d = romb (celność), h = sześciokąt ze skrzydłami (ruch), g = gwiazda (serie), t = tarcza (reszta)
const G={s360:['c','360'],s720:['c','720'],s1080:['c','1080'],
  noscope:['d','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 2.600a6.400 6.400 0 0 1 3.900 1.300l-9 9A6.400 6.400 0 0 1 12 5.600zm5.100 2.500a6.400 6.400 0 0 1-9 9z'],
  quick:['d','M11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM13.500 5.500 7 13h4l-1.500 5.500L17 10.500h-4.200z'],
  coll:['d','M0 11h4v2H0zM20 9l4 3-4 3zM8 5.500a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM16 5.500a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM4.800 11h14.400v2H4.800zM5 14.200h6V19H5zM13 14.200h6V19h-6z'],
  long:['d','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zm0 3.200a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600zm0 2.500a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z'],
  wb:['d','M9 2h6v5H9zM9 17h6v5H9zM9 8.200h6v2H9zM9 13.800h6v2H9zM0 11h7v2H0zM16.500 8l6.500 4-6.500 4z'],
  wall:['h','M3 2h4v20H3zM9 12l8-8v4.500h4v7h-4V20z'],air:['h','M12 3l8 8h-5v4H9v-4H4zM9 17h6v4H9z'],slide:['h','M3 17h12v3H3zM5 12h10v3H5zM15 9l8 7.500L15 23zM8 7h6v3H8z'],fast:['h','M14 1 5 13.500h5.500L8.500 23 19 9.500h-6z'],high:['h','M2 3h9v6h5v5h6v3H13v-5H8V6H2zM5 11v5H2l4.500 6L11 16H8v-5z'],
  head:['t','skull'],back:['t','M9 4a3 3 0 1 1 6 0 3 3 0 0 1-6 0zM7 8h10v7h-2v7H9v-7H7zM18 10h5v3h-5z'],last:['t','M12 1c3 2.500 4 5.500 4 9H8c0-3.500 1-6.500 4-9zM8 11.500h8V20H8zM7 21h10v2H7z'],edge:['t','M12 21C5 15.500 2 12 2 8a5 5 0 0 1 8.500-3.500L13 8l-3 3 4 3-2 3 5-4-3.500-2.500L16.500 7l-2.300-3A5 5 0 0 1 22 8c0 4-3 7.500-10 13z'],
  melee:['t','M20 2c0 6-3 10-8 13l-3-3C12 7 15 3.500 20 2zM8 13l3 3-1.500 1.500-1-.5L4 21.500 2.500 20 7 15.500l-.500-1z'],boom:['t','boom'],crush:['t','M4 2h7v6H4zM13 4h7v6h-7zM7 10h6v5H7zM3 18h18v3H3zM15 12l4 0-2 4z'],
  foe:['t','M12 3a9 9 0 0 1 8.600 6.300L18 10a6.300 6.300 0 0 0-11-2l2.500 2.500H2.500V3.500L5.200 6.200A9 9 0 0 1 12 3zM21.500 13.500v7l-2.700-2.700A9 9 0 0 1 3.400 14.700L6 14a6.300 6.300 0 0 0 11 2l-2.500-2.500z'],first:['t','M12 1c5 7 7 10.300 7 14a7 7 0 0 1-14 0c0-3.700 2-7 7-14zM8 15a4 4 0 0 0 4 4v-2a2 2 0 0 1-2-2z'],
  crew:['t','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.700a7.300 7.300 0 0 1 7 5.300H5a7.300 7.300 0 0 1 7-5.300zM4.800 12.700 9 13.500l1.500 5.600a7.300 7.300 0 0 1-5.700-6.400zm8.700 6.400L15 13.500l4.200-.8a7.300 7.300 0 0 1-5.700 6.400z'],tur:['t','radar'],ram:['t','auto'],veh:['t','auto'],
  wreck:['t','M12 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500.300 1.500 1 2.300 2 2.500C9.500 7.500 10.500 4 12 1zM4 21h16v2H4z'],
  guard:['t','M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm-5 11h10c-.500-3-2.500-4-5-4s-4.500 1-5 4z'],stop:['t','M2 6l5 4 5-7 5 7 5-4-2 11H4zM4 19h16v2.500H4z'],
  c2:['g','×2'],c3:['g','×3'],c4:['g','×4'],c5:['g','×5'],r5:['g','5'],r10:['g','10'],r15:['g','15']};
const PAL=[['#f3cda2','#b87840','#5a3216','#2a1509'],['#ffffff','#a9b8bf','#4d5b63','#1b2429'],['#fff3b8','#efb526','#7d4c07','#2e1a02'],['#ffe9c2','#ff8a3a','#a11d12','#300604']];
const star=(n,R,r)=>'M'+Array.from({length:n*2},(_,i)=>{const a=Math.PI*(i/n-.5),q=i%2?r:R;return(32+Math.cos(a)*q).toFixed(1)+' '+(32+Math.sin(a)*q).toFixed(1)}).join('L')+'z';
const SH={c:'M32 5a27 27 0 1 0 0 54 27 27 0 0 0 0-54z',d:'M32 3 61 32 32 61 3 32z',h:'M32 4 55 17.500v29L32 60 9 46.500v-29z',g:star(12,29.500,23),t:'M32 3 57 10v22c0 14-10 23-25 29C17 55 7 46 7 32V10z'};
const IN={c:'M32 11a21 21 0 1 0 0 42 21 21 0 0 0 0-42z',d:'M32 11 53 32 32 53 11 32z',h:'M32 11 49 21v22L32 53 15 43V21z',g:'M32 13a19 19 0 1 0 0 38 19 19 0 0 0 0-38z',t:'M32 9.500 51 15v17c0 11-8 18-19 23-11-5-19-12-19-23V15z'};
// skrzydła dostają ruch i najtrudniejsze akcje, a krąg obrotu dwie strzałki
const WING='M8 20C-2 18-9 12-13 4c-1 8 1 13 5 17-3 0-5-.500-7-1.500 1 6 5 10 10 11-1.500.600-3 .800-4.500.700C-6 36 0 39 8 38zM56 20c10-2 17-8 21-16 1 8-1 13-5 17 3 0 5-.500 7-1.500-1 6-5 10-10 11 1.500.600 3 .800 4.500.700C70 36 64 39 56 38z';
const ARR='M32 1a31 31 0 0 1 28.500 19l4-1-6 10-9-7 4.500-1A25 25 0 0 0 32 7zM32 63A31 31 0 0 1 3.500 44l-4 1 6-10 9 7-4.500 1A25 25 0 0 0 32 57z';
// cztery metale wspólne dla wszystkich medali: gradient w ukrytym (display:none) elemencie nie działa, więc leży osobno
const defs=()=>{if(document.getElementById('mdls'))return;const e=document.createElement('div');e.id='mdls';e.style.cssText='position:absolute;width:0;height:0;overflow:hidden';e.innerHTML=`<svg width="0" height="0" aria-hidden="true"><defs>${PAL.map(([a,b,c],i)=>`<linearGradient id="mdl${i}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs></svg>`;document.body.append(e)};
const C={};
export const lvl=v=>v>=3?3:v>=2?2:v>=.5?1:0;
export function badge(k,v=0){defs();const L=lvl(v),key=k+L,q=G[k]||['t','star'];if(!C[key]){const[a,b,c,d]=PAL[L],s=q[0],g=q[1],w=s==='h'||L>1&&s!=='c',txt=/^[×\d]+$/.test(g);
    const mid=txt?`<text x="32" y="${g.length>3?38.500:40}" text-anchor="middle" font-size="${g.length>3?17:g.length>2?21:24}" font-weight="900" font-family="var(--d,sans-serif)" fill="${a}">${g}</text>`:g[0]==='M'?`<path transform="translate(${s==='d'?20.5:18.5} ${s==='t'?16.5:s==='d'?20.5:18.5}) scale(${s==='d'?.96:1.12})" d="${g}" fill="${a}" fill-rule="evenodd"/>`:`<g transform="translate(18.500 17)" color="${a}">${ic(g).replace('<svg ','<svg width="27" height="27" ')}</g>`;
    C[key]=`<svg class="bdg" viewBox="-14 -1 92 66" aria-hidden="true">${w?`<path d="${WING}" fill="url(#mdl${L})" stroke="${d}" stroke-width="1.200"/>`:''}${s==='c'?`<path d="${ARR}" fill="url(#mdl${L})" stroke="${d}"/>`:''}<path d="${SH[s]}" ${s==='c'?'transform="translate(5.800 5.800) scale(.82)" ':''}fill="url(#mdl${L})" stroke="${d}" stroke-width="2"/><path d="${IN[s]}" fill="${d}" stroke="${a}" stroke-opacity=".55" stroke-width="1.200"/>${mid}</svg>`}return C[key]}
// rząd medali u góry ekranu: najtrudniejsze pierwsze, na telefonie najwyżej trzy
export function showMedals(root,l,touch){const n=touch?3:4;l=l.slice().sort((a,b)=>b.v-a.v||b.p-a.p).slice(0,n);l.forEach((q,i)=>{const e=document.createElement('div');e.className='md_ l'+lvl(q.v);e.style.animationDelay=i*.09+'s';e.innerHTML=`${badge(q.k,q.v)}<b>${esc(q.t)}</b><span>${q.d?esc(q.d):''}${q.p?` <em>+${q.p}</em>`:''}</span>`;root.append(e);setTimeout(()=>e.remove(),2900+i*90)});while(root.children.length>n)root.firstChild.remove()}
