// Sterowanie po swojemu: klawisze i przyciski myszy oraz układ przycisków na ekranie telefonu.
// Reszta gry pyta o domyślne kody (np. KeyF = użyj), a tutaj zamieniamy na nie to, co gracz naprawdę nacisnął.
import {esc,clamp} from './util.js';
const $=i=>document.getElementById(i);
export const BIND=[
  ['Ruch',[['KeyW','Do przodu','Dwa szybkie naciśnięcia i przytrzymanie włączają sprint'],['KeyS','Do tyłu'],['KeyA','W lewo'],['KeyD','W prawo'],['ShiftLeft','Sprint','Starcza na żółty pasek pod zdrowiem. Przez lunetę wstrzymuje oddech na 3 sekundy'],['Space','Skok i wspinanie','Trzymaj, żeby skakać bez utraty pędu'],['KeyC','Kucanie i ślizg','Ślizg w biegu, kucanie w miejscu. Skok ze ślizgu przyspiesza'],['KeyQ','Wychylenie w lewo'],['KeyE','Wychylenie w prawo']]],
  ['Walka',[['Mouse0','Strzał'],['Mouse2','Celowanie'],['KeyR','Przeładowanie'],['KeyV','Poprzednia broń','Rolka też zmienia broń'],['Digit1','Broń 1','W pojeździe: miejsce 1'],['Digit2','Broń 2','W pojeździe: miejsce 2'],['Digit3','Broń 3','W pojeździe: miejsce 3'],['KeyG','Rzut granatem','Przytrzymaj, żeby wycelować'],['KeyH','Zmiana granatu','Odłamkowy, błyskowy, dymny'],['KeyX','Ładunek wybuchowy'],['KeyT','Nagroda za serię','W Battle Royale stawia znacznik dla drużyny, tak samo jak wciśnięta rolka'],['KeyL','Latarka','Po ciemku widać z nią dalej, ale wrogowie też widzą Ciebie'],['KeyI','Oglądanie broni']]],
  ['Pozostałe',[['KeyZ','Rozkaz dla drużyny','Wybierasz cyfrą. Dwa razy szybko: atakujcie tam, gdzie patrzysz'],['KeyJ','Emotki','Wybierasz cyfrą, a ruch przerywa. Poza Bombą, Areną 1v1 i rankingiem'],['KeyF','Użyj','Drzwi, konsole, broń z ziemi, wyłamywanie, cios, wsiadanie i wysiadanie. W Bombie przytrzymaj, żeby podłożyć albo rozbroić'],['KeyB','Sklep','W Bombie przez pierwsze 15 sekund rundy, w Zarażeniu przy regale. Jako zombie wybierasz nim klasę'],['Tab','Tabela wyników'],['KeyO','Pełny ekran'],['KeyK','Mikrofon','Trzymaj, żeby mówić. Gdy mikrofon działa cały czas, wycisza go i włącza'],['Enter','Pisanie na czacie','W grze z kolegą. Tab w trakcie pisania zmienia drużynę na wszystkich']]]];
const ALL=BIND.flatMap(([,l])=>l.map(r=>r[0])),NAME=Object.fromEntries(BIND.flatMap(([,l])=>l.map(r=>[r[0],r[1]])));
const N={Space:'Spacja',ShiftLeft:'Shift',ShiftRight:'Prawy Shift',ControlLeft:'Ctrl',ControlRight:'Prawy Ctrl',AltLeft:'Alt',AltRight:'Prawy Alt',Tab:'Tab',CapsLock:'Caps Lock',Enter:'Enter',Backspace:'Backspace',ArrowUp:'Strzałka w górę',ArrowDown:'Strzałka w dół',ArrowLeft:'Strzałka w lewo',ArrowRight:'Strzałka w prawo',Mouse0:'Lewy przycisk',Mouse1:'Wciśnięta rolka',Mouse2:'Prawy przycisk',Mouse3:'Boczny przycisk 1',Mouse4:'Boczny przycisk 2',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backslash:'\\',Comma:',',Period:'.',Slash:'/',Backquote:'`',IntlBackslash:'\\',Insert:'Insert',Delete:'Delete',Home:'Home',End:'End',PageUp:'Page Up',PageDown:'Page Down'};
const SH={Mouse0:'LPM',Mouse1:'Rolka',Mouse2:'PPM',Mouse3:'M4',Mouse4:'M5',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
export const keyName=(c,s)=>s&&SH[c]||N[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
export class Keys{
  constructor(set){this.set=set;this.build()}
  get b(){const b=this.set.binds;return b&&typeof b==='object'?b:{}}
  build(){this.rev={};this.off=new Set();for(const d of ALL){const c=this.b[d];if(typeof c==='string'&&c!==d){this.rev[c]=d;this.off.add(d)}}}
  // naciśnięty klawisz zamieniony na domyślny kod czynności; null = klawisz oddany innej czynności
  tr(c){return this.rev[c]??(this.off.has(c)?null:c)}
  cur(d){return this.b[d]||d}
  put(d,c){const b={...this.b},old=b[d]||d,o=ALL.find(x=>x!==d&&(b[x]||x)===c);b[d]=c;if(o)b[o]=old;for(const k in b)if(b[k]===k)delete b[k];this.set.binds=b;this.build();return o?NAME[o]:null}
  clear(){this.set.binds={};this.build()}
  nm(d){return keyName(this.cur(d),1)}
}
// --- ekran sterowania i układ dotykowy ---
export function keysUI(g){
  const K=g.in.keys,S=g.set;let wait=null;
  const labels=()=>{for(const e of document.querySelectorAll('[data-k]'))e.textContent=K.nm(e.dataset.k)};
  const draw=(msg='')=>{$('kbl').innerHTML=BIND.map(([t,l])=>`<h3>${t}</h3><div class="kb">${l.map(([d,n,x])=>`<div><span>${n}${x?`<small>${x}</small>`:''}</span><button class="b${wait===d?' go':''}${K.cur(d)!==d?' ch':''}" data-d="${d}">${wait===d?'Naciśnij klawisz':esc(keyName(K.cur(d)))}</button></div>`).join('')}</div>`).join('');$('kbm').textContent=msg||'Kliknij klawisz po prawej, a potem naciśnij nowy. Działają też przyciski myszy. Esc przerywa.';$('kbr').disabled=!Object.keys(K.b).length;labels()};
  const stop=m=>{wait=null;draw(m)};
  const take=c=>{const d=wait;if(c==='Escape'){stop();return}if(c==='KeyP'||/^F\d+$/.test(c)||/^Meta|^OS|^ContextMenu/.test(c)){draw(c==='KeyP'?'P to pauza, wybierz inny klawisz.':'Tego klawisza używa przeglądarka albo system. Wybierz inny.');return}const o=K.put(d,c);g.save();stop(`${NAME[d]}: ${keyName(c)}.${o?` ${o} dostaje dotychczasowy klawisz.`:''}${/^Control/.test(c)?' Uwaga: Ctrl razem z W zamyka kartę przeglądarki.':''}`)};
  addEventListener('keydown',e=>{if(!wait)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)take(e.code)},true);
  addEventListener('mousedown',e=>{if(!wait)return;e.preventDefault();e.stopImmediatePropagation();take('Mouse'+e.button);if(!e.button){const eat=q=>{q.preventDefault();q.stopImmediatePropagation()};addEventListener('click',eat,{capture:true,once:true});addEventListener('mouseup',()=>setTimeout(()=>removeEventListener('click',eat,true),60),{once:true})}},true);
  $('controls').addEventListener('contextmenu',e=>e.preventDefault());
  $('kbl').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||wait)return;g.audio.uiTick();wait=b.dataset.d;draw()});
  $('kbr').addEventListener('click',()=>{g.audio.uiTick();K.clear();g.save();stop('Wszystkie klawisze są znowu domyślne.')});
  $('cback').addEventListener('click',()=>{wait=null});
  // telefon: przeciąganie przycisków, rozmiar i powrót do domyślnego układu
  const T=$('touch'),B=[...T.querySelectorAll('[data-a]')],get=a=>S.tl?.[a]||[0,0,1];let sel=null,dr=null;
  const lay=()=>{for(const b of B){const[x,y,s]=get(b.dataset.a);b.style.translate=x||y?`${x*100}vw ${y*100}vh`:'';b.style.scale=s!==1?s:''}};
  const pick=b=>{sel=b;for(const q of B)q.classList.toggle('pk',q===b);$('tsz').disabled=!b;$('tsz').value=b?get(b.dataset.a)[2]:1;$('tnm').textContent=b?b.getAttribute('aria-label'):'Rozmiar'};
  const setb=(b,v)=>{S.tl={...S.tl,[b.dataset.a]:v};lay()};
  const edit=on=>{document.body.classList.toggle('tedit',on);$('tbar').hidden=!on;if(on)for(const s of document.querySelectorAll('.scr'))s.hidden=true;else g.ui.show('controls');pick(null)};
  T.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('tedit'))return;const b=e.target.closest('[data-a]');e.preventDefault();pick(b);if(!b)return;const v=get(b.dataset.a);dr={b,x:e.clientX,y:e.clientY,v,r:b.getBoundingClientRect()};T.setPointerCapture(e.pointerId)});
  T.addEventListener('pointermove',e=>{if(!dr)return;const r=dr.r,dx=clamp(e.clientX-dr.x,4-r.left,innerWidth-4-r.right),dy=clamp(e.clientY-dr.y,4-r.top,innerHeight-4-r.bottom);setb(dr.b,[+(dr.v[0]+dx/innerWidth).toFixed(4),+(dr.v[1]+dy/innerHeight).toFixed(4),dr.v[2]])});
  const up=()=>{if(dr){dr=null;g.save()}};T.addEventListener('pointerup',up);T.addEventListener('pointercancel',up);
  $('tsz').addEventListener('input',()=>{if(!sel)return;const v=get(sel.dataset.a);setb(sel,[v[0],v[1],+$('tsz').value]);g.save()});
  $('trst').addEventListener('click',()=>{g.audio.uiTick();S.tl={};lay();g.save();pick(null)});$('tok').addEventListener('click',()=>{g.audio.uiTick();edit(false)});$('ted').addEventListener('click',()=>{g.audio.uiTick();edit(true)});
  g.keysDraw=()=>draw();lay();draw()}
