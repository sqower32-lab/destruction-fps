// Pełny ekran: przycisk w menu i w pauzie oraz klawisz O. Tam, gdzie przeglądarka na to nie pozwala, przyciski znikają.
import {ic} from './icons.js';
const d=document,on=()=>!!(d.fullscreenElement||d.webkitFullscreenElement);
export function fullscreen(g){
  const B=[...d.querySelectorAll('[data-full]')],e=d.documentElement,req=e.requestFullscreen||e.webkitRequestFullscreen,ok=!!req&&(d.fullscreenEnabled??d.webkitFullscreenEnabled??true);
  const draw=()=>{const f=on();for(const b of B){b.hidden=!ok;b.setAttribute('aria-pressed',f);b.querySelector('.i').innerHTML=ic(f?'unfull':'full');b.querySelector('.lb').textContent=f?'Zamknij pełny ekran':'Pełny ekran'}};
  const flip=async()=>{if(!ok)return;try{if(on()){await(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}await req.call(e,{navigationUI:'hide'});
      // Esc ma wtedy włączać pauzę, a nie zamykać pełny ekran
      navigator.keyboard?.lock?.(['Escape','KeyW'])?.catch?.(()=>{})}catch(x){g.ui.toast('Przeglądarka nie pozwoliła na pełny ekran');for(const b of B)if(!on())b.title='Przeglądarka nie pozwoliła na pełny ekran'}};
  for(const b of B)b.addEventListener('click',()=>{g.audio.start();g.audio.uiTick();flip()});
  addEventListener('keydown',k=>{if(g.in?.keys.tr(k.code)==='KeyO'&&!k.repeat&&!k.ctrlKey&&!k.metaKey&&!k.altKey&&!/INPUT|TEXTAREA|SELECT/.test(k.target?.tagName||''))flip()});
  for(const n of['fullscreenchange','webkitfullscreenchange'])d.addEventListener(n,draw);draw()}
