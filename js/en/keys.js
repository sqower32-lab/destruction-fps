// Sterowanie po swojemu: klawisze i przyciski myszy oraz układ przycisków na ekranie telefonu.
// Reszta gry pyta o domyślne kody (np. KeyF = użyj), a tutaj zamieniamy na nie to, co gracz naprawdę nacisnął.
import {esc,clamp} from './util.js';
const $=i=>document.getElementById(i);
export const BIND=[
  ["Movement",[['KeyW',"Forward","Two quick presses and a hold start a sprint"],['KeyS',"Back"],['KeyA',"Left"],['KeyD',"Right"],['ShiftLeft','Sprint',"Lasts as long as the yellow bar under your health. In a scope it holds your breath for 3 seconds"],['Space',"Jump and climb","Hold to keep jumping without losing speed"],['KeyC',"Crouch and slide","Slides while running, crouches when standing. Jumping out of a slide speeds you up"],['KeyQ',"Lean left"],['KeyE',"Lean right"]]],
  ["Combat",[['Mouse0',"Shoot"],['Mouse2',"Aim"],['KeyR',"Reload"],['KeyV',"Previous weapon","The mouse wheel also switches weapons"],['Digit1',"Weapon 1","In a vehicle: seat 1"],['Digit2',"Weapon 2","In a vehicle: seat 2"],['Digit3',"Weapon 3","In a vehicle: seat 3"],['KeyG',"Throw grenade"],['KeyH',"Switch grenade","Frag, flash, smoke"],['KeyX',"Explosive charge"],['KeyT',"Streak reward","In Battle Royale it places a marker for your team, just like pressing the wheel"],['KeyL',"Flashlight","You see farther in the dark, but enemies also see you"],['KeyI',"Inspect weapon"]]],
  ["Other",[['KeyF',"Use","Doors, consoles, weapons on the ground, breaking things, melee, getting in and out. In Bomb, hold it to plant or defuse"],['KeyB',"Bomb shop","Near your spawn for the first 15 seconds of a round"],['Tab',"Scoreboard"],['KeyO',"Full screen"],['KeyK',"Talk to your team","When you set the microphone to push-to-talk in “With friends”"]]]];
const ALL=BIND.flatMap(([,l])=>l.map(r=>r[0])),NAME=Object.fromEntries(BIND.flatMap(([,l])=>l.map(r=>[r[0],r[1]])));
const N={Space:"Space",ShiftLeft:'Shift',ShiftRight:"Right Shift",ControlLeft:'Ctrl',ControlRight:"Right Ctrl",AltLeft:'Alt',AltRight:"Right Alt",Tab:'Tab',CapsLock:'Caps Lock',Enter:'Enter',Backspace:'Backspace',ArrowUp:"Up arrow",ArrowDown:"Down arrow",ArrowLeft:"Left arrow",ArrowRight:"Right arrow",Mouse0:"Left button",Mouse1:"Wheel press",Mouse2:"Right button",Mouse3:"Side button 1",Mouse4:"Side button 2",Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Backslash:'\\',Comma:',',Period:'.',Slash:'/',Backquote:'`',IntlBackslash:'\\',Insert:'Insert',Delete:'Delete',Home:'Home',End:'End',PageUp:'Page Up',PageDown:'Page Down'};
const SH={Mouse0:"LMB",Mouse1:"Wheel",Mouse2:"RMB",Mouse3:'M4',Mouse4:'M5',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};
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
  const draw=(msg='')=>{$('kbl').innerHTML=BIND.map(([t,l])=>`<h3>${t}</h3><div class="kb">${l.map(([d,n,x])=>`<div><span>${n}${x?`<small>${x}</small>`:''}</span><button class="b${wait===d?' go':''}${K.cur(d)!==d?' ch':''}" data-d="${d}">${wait===d?"Press a key":esc(keyName(K.cur(d)))}</button></div>`).join('')}</div>`).join('');$('kbm').textContent=msg||"Click the key on the right, then press the new one. Mouse buttons work too. Esc cancels.";$('kbr').disabled=!Object.keys(K.b).length;labels()};
  const stop=m=>{wait=null;draw(m)};
  const take=c=>{const d=wait;if(c==='Escape'){stop();return}if(c==='KeyP'||/^F\d+$/.test(c)||/^Meta|^OS|^ContextMenu/.test(c)){draw(c==='KeyP'?"P is pause, pick another key.":"The browser or the system uses this key. Pick another one.");return}const o=K.put(d,c);g.save();stop(`${NAME[d]}: ${keyName(c)}.${o?` ${o} gets the previous key.`:''}${/^Control/.test(c)?" Careful: Ctrl together with W closes the browser tab.":''}`)};
  addEventListener('keydown',e=>{if(!wait)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)take(e.code)},true);
  addEventListener('mousedown',e=>{if(!wait)return;e.preventDefault();e.stopImmediatePropagation();take('Mouse'+e.button);if(!e.button){const eat=q=>{q.preventDefault();q.stopImmediatePropagation()};addEventListener('click',eat,{capture:true,once:true});addEventListener('mouseup',()=>setTimeout(()=>removeEventListener('click',eat,true),60),{once:true})}},true);
  $('controls').addEventListener('contextmenu',e=>e.preventDefault());
  $('kbl').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||wait)return;g.audio.uiTick();wait=b.dataset.d;draw()});
  $('kbr').addEventListener('click',()=>{g.audio.uiTick();K.clear();g.save();stop("All keys are back to default.")});
  $('cback').addEventListener('click',()=>{wait=null});
  // telefon: przeciąganie przycisków, rozmiar i powrót do domyślnego układu
  const T=$('touch'),B=[...T.querySelectorAll('[data-a]')],get=a=>S.tl?.[a]||[0,0,1];let sel=null,dr=null;
  const lay=()=>{for(const b of B){const[x,y,s]=get(b.dataset.a);b.style.translate=x||y?`${x*100}vw ${y*100}vh`:'';b.style.scale=s!==1?s:''}};
  const pick=b=>{sel=b;for(const q of B)q.classList.toggle('pk',q===b);$('tsz').disabled=!b;$('tsz').value=b?get(b.dataset.a)[2]:1;$('tnm').textContent=b?b.getAttribute('aria-label'):"Size"};
  const setb=(b,v)=>{S.tl={...S.tl,[b.dataset.a]:v};lay()};
  const edit=on=>{document.body.classList.toggle('tedit',on);$('tbar').hidden=!on;if(on)for(const s of document.querySelectorAll('.scr'))s.hidden=true;else g.ui.show('controls');pick(null)};
  T.addEventListener('pointerdown',e=>{if(!document.body.classList.contains('tedit'))return;const b=e.target.closest('[data-a]');e.preventDefault();pick(b);if(!b)return;const v=get(b.dataset.a);dr={b,x:e.clientX,y:e.clientY,v,r:b.getBoundingClientRect()};T.setPointerCapture(e.pointerId)});
  T.addEventListener('pointermove',e=>{if(!dr)return;const r=dr.r,dx=clamp(e.clientX-dr.x,4-r.left,innerWidth-4-r.right),dy=clamp(e.clientY-dr.y,4-r.top,innerHeight-4-r.bottom);setb(dr.b,[+(dr.v[0]+dx/innerWidth).toFixed(4),+(dr.v[1]+dy/innerHeight).toFixed(4),dr.v[2]])});
  const up=()=>{if(dr){dr=null;g.save()}};T.addEventListener('pointerup',up);T.addEventListener('pointercancel',up);
  $('tsz').addEventListener('input',()=>{if(!sel)return;const v=get(sel.dataset.a);setb(sel,[v[0],v[1],+$('tsz').value]);g.save()});
  $('trst').addEventListener('click',()=>{g.audio.uiTick();S.tl={};lay();g.save();pick(null)});$('tok').addEventListener('click',()=>{g.audio.uiTick();edit(false)});$('ted').addEventListener('click',()=>{g.audio.uiTick();edit(true)});
  g.keysDraw=()=>draw();lay();draw()}
