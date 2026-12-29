// Sterowanie po swojemu: klawisze i przyciski myszy oraz układ przycisków na ekranie telefonu.
// Reszta gry pyta o domyślne kody (np. KeyF = użyj), a tutaj zamieniamy na nie to, co gracz naprawdę nacisnął.
import {esc,clamp} from './util.js';
const $=i=>document.getElementById(i);
export const BIND=[
  ['Ruch',[['KeyW','Do przodu','Dwa szybkie naciśnięcia i przytrzymanie włączają sprint'],['KeyS','Do tyłu'],['KeyA','W lewo'],['KeyD','W prawo'],['ShiftLeft','Sprint','Starcza na żółty pasek pod zdrowiem. Przez lunetę wstrzymuje oddech na 3 sekundy'],['Space','Skok i wspinanie','Trzymaj, żeby skakać bez utraty pędu'],['KeyC','Kucanie i ślizg','Ślizg w biegu, kucanie w miejscu, a przytrzymanie kładzie na ziemi. Skok ze ślizgu przyspiesza'],['KeyY','Leżenie','Celniejszy strzał i trudniej Cię zauważyć. Skok albo sprint podnosi'],['KeyQ','Wychylenie w lewo'],['KeyE','Wychylenie w prawo']]],
  ['Walka',[['Mouse0','Strzał'],['Mouse2','Celowanie'],['KeyR','Przeładowanie'],['KeyV','Poprzednia broń','Rolka też zmienia broń'],['Digit1','Broń 1','W pojeździe: miejsce 1'],['Digit2','Broń 2','W pojeździe: miejsce 2'],['Digit3','Broń 3','W pojeździe: miejsce 3'],['KeyG','Rzut granatem','Przytrzymaj, żeby wycelować'],['KeyH','Zmiana granatu','Odłamkowy, błyskowy, dymny'],['KeyX','Ładunek wybuchowy'],['KeyU','Hak z liną','Battle Royale: gdy masz go w plecaku'],['KeyN','Młot','Battle Royale: gdy masz go w plecaku. W trybach drużynowych wybór miejsca odrodzenia'],['KeyT','Nagroda za serię','W Battle Royale stawia znacznik dla drużyny, tak samo jak wciśnięta rolka'],['KeyL','Latarka','Po ciemku widać z nią dalej, ale wrogowie też widzą Ciebie'],['KeyI','Oglądanie broni']]],
  ['Pozostałe',[['KeyZ','Rozkaz dla drużyny','Wybierasz cyfrą. Dwa razy szybko: atakujcie tam, gdzie patrzysz'],['KeyJ','Emotki','Wybierasz cyfrą, a ruch przerywa. Poza Bombą, Areną 1v1 i rankingiem'],['KeyF','Użyj','Drzwi, konsole, broń z ziemi, wyłamywanie, cios, wsiadanie i wysiadanie. W Bombie przytrzymaj, żeby podłożyć albo rozbroić'],['KeyB','Sklep','W Bombie przez pierwsze 15 sekund rundy, w Zarażeniu przy regale. Jako zombie wybierasz nim klasę'],['Tab','Tabela wyników'],['KeyO','Pełny ekran'],['KeyP','Ukryj albo pokaż interfejs','Czysty obraz do nagrań. Co znika na stałe, wybierasz w Ustawieniach'],['KeyK','Mikrofon','Trzymaj, żeby mówić. Gdy mikrofon działa cały czas, wycisza go i włącza'],['Enter','Pisanie na czacie','W grze z kolegą. Tab w trakcie pisania zmienia drużynę na wszystkich']]]];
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
  // gotowe układy liczone od domyślnych miejsc przycisków, więc pasują do każdego ekranu; własne przesunięcia dokładają się do nich
  const PRE={left:c=>c.a==='emo'?[c.x,c.y,1]:[c.W-c.x,c.y,1],
    big:c=>{const k={fire:1.22,ads:1.25,jump:1.25,crouch:1.2,prone:1.2,reload:1.15,grenade:1.1,next:1.1}[c.a]||1,r=c.x>c.W/2,s=r?1.17:1;return[r?c.W-(c.W-c.x)*s:c.x*s,(c.y>c.H*.34||c.a==='nsel'?c.H-(c.H-c.y)*s:c.y)-(c.a==='nsel'?18:0),k]},
    claw:c=>(c.W<c.H?{fire2:[60,c.H*.47,1.05]}:{fire2:[178,c.H*.33,1.1],fire:[c.W-78,c.H-104,.95],next:[c.W-164,c.H-112,1],bash:[c.W-42,c.H*.345,1],reload:[c.W-104,c.H*.36,1],ads:[c.W-172,c.H*.36,1.1],grenade:[c.W-240,c.H*.36,1],nsel:[c.W-240,c.H*.36-52,1],charge:[c.W-300,c.H*.36,1],jump:[c.W-42,c.H*.52,1.05],crouch:[c.W-150,c.H-36,1.05],prone:[c.W-212,c.H-36,1.05]})[c.a]||[c.x,c.y,1]};
  const lay=()=>{const p=PRE[S.tlay],W=innerWidth,H=innerHeight,C={},body=document.body.classList;body.toggle('tleft',S.tlay==='left');body.toggle('tfire2',!!S.fire2||S.tlay==='claw');body.toggle('tfix',!!S.jfix);const st=$('stick');st.style.left=st.style.top='';
    for(const b of B){b.style.translate='none';b.style.scale='none'}if(p){T.classList.add('msr');for(const b of B){const r=b.getBoundingClientRect(),z=+getComputedStyle(b).zoom||1;if(r.width)C[b.dataset.a]={a:b.dataset.a,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width/2,W,H,z}}T.classList.remove('msr')}
    for(const b of B){const[x,y,s]=get(b.dataset.a),c=C[b.dataset.a];let dx=0,dy=0,k=1;if(c&&!['pause','chat','mic'].includes(c.a)){const q=p(c),m=c.w*q[2]+4;k=q[2];dx=(clamp(q[0],m,W-m)-c.x)/c.z;dy=(clamp(q[1],m,H-m)-c.y)/c.z}b.style.translate=x||y||dx||dy?`calc(${dx.toFixed(1)}px + ${x*100}vw) calc(${dy.toFixed(1)}px + ${y*100}vh)`:'';b.style.scale=s*k!==1?(s*k).toFixed(3):''}};
  let lw=0;addEventListener('resize',()=>{clearTimeout(lw);lw=setTimeout(lay,120)});
  const seg=()=>{for(const b of $('tpre').children)b.setAttribute('aria-pressed',b.dataset.v===(S.tlay||'std'))};
  $('tpre').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;g.audio.uiTick();S.tlay=b.dataset.v;S.tl={};lay();g.save();seg();pick(null);const q=$('s_tlay');if(q)q.value=S.tlay});g.keysLay=()=>{lay();seg()};
  const pick=b=>{sel=b;for(const q of B)q.classList.toggle('pk',q===b);$('tsz').disabled=!b;$('tsz').value=b?get(b.dataset.a)[2]:1;$('tnm').textContent=b?b.getAttribute('aria-label'):'Rozmiar'};
  const setb=(b,v)=>{S.tl={...S.tl,[b.dataset.a]:v};lay()};
  const edit=on=>{document.body.classList.toggle('tedit',on);$('tbar').hidden=!on;if(on)seg();if(on)for(const s of document.querySelectorAll('.scr'))s.hidden=true;else g.ui.show('controls');pick(null)};
  T.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('tedit'))return;const b=e.target.closest('[data-a]');e.preventDefault();pick(b);if(!b)return;const v=get(b.dataset.a);dr={b,x:e.clientX,y:e.clientY,v,r:b.getBoundingClientRect()};T.setPointerCapture(e.pointerId)});
  T.addEventListener('pointermove',e=>{if(!dr)return;const r=dr.r,dx=clamp(e.clientX-dr.x,4-r.left,innerWidth-4-r.right),dy=clamp(e.clientY-dr.y,4-r.top,innerHeight-4-r.bottom);setb(dr.b,[+(dr.v[0]+dx/innerWidth).toFixed(4),+(dr.v[1]+dy/innerHeight).toFixed(4),dr.v[2]])});
  const up=()=>{if(dr){dr=null;g.save()}};T.addEventListener('pointerup',up);T.addEventListener('pointercancel',up);
  $('tsz').addEventListener('input',()=>{if(!sel)return;const v=get(sel.dataset.a);setb(sel,[v[0],v[1],+$('tsz').value]);g.save()});
  $('trst').addEventListener('click',()=>{g.audio.uiTick();S.tl={};S.tlay='std';lay();g.save();seg();pick(null)});$('tok').addEventListener('click',()=>{g.audio.uiTick();edit(false)});$('ted').addEventListener('click',()=>{g.audio.uiTick();edit(true)});
  g.keysDraw=()=>draw();lay();draw()}
