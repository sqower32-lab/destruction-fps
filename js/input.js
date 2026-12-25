// Wejście: klawiatura + mysz (pointer lock z awaryjnym przeciąganiem) oraz pełne sterowanie dotykowe.
import {clamp,onPhone} from './util.js';
import {Keys} from './keys.js';
const KEYS={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
const ACT={Space:'jump',KeyR:'reload',KeyG:'grenade',KeyX:'charge',KeyF:'bash',KeyV:'quick',KeyT:'streak',KeyZ:'streak',Digit1:'w1',Digit2:'w2',Digit3:'w3',Digit4:'w4',Digit5:'w5',Digit6:'w6',Digit7:'w7',Digit8:'w8',KeyC:'crouch',KeyN:'spawn',KeyM:'mark',KeyI:'inspect',KeyL:'torch',KeyB:'shop',KeyH:'nsel',KeyJ:'emo',Digit8:'w8',Digit9:'w9'};
export class Input{
  constructor(el,set){this.el=el;this.set=set;this.keys=new Keys(set);this.k={};this.now=new Set();this.dx=this.dy=0;this.lx=this.ly=0;this.mx=this.mz=0;this.fire=this.ads=false;this.crouch=false;this.lean=0;this.wheel=0;this.locked=false;this.phone=onPhone();this.tt=-1e9;this.kl=[];this.pc=0;this.touch=this.phone;this.active=false;this.tl={};this.stick=null;this.look=null;this.jumpHeld=false;this.sprintT=false;
    addEventListener('keydown',e=>{if(!this.active)return;if(e.code==='Escape'||e.code==='KeyP'){this.onPause?.();return}if(['Space','ArrowUp','ArrowDown','Tab'].includes(e.code)||this.keys.rev[e.code])e.preventDefault();if(e.repeat)return;const c=this.keys.tr(e.code);if(!c)return;this.kb(c,e);this.press(c)});
    addEventListener('keyup',e=>{this.k[e.code]=0;const c=this.keys.tr(e.code);if(c)this.release(c)});for(const n of['mouseup','auxclick'])addEventListener(n,e=>{if(this.active&&e.button>2)e.preventDefault()});
    for(const n of['touchstart','touchmove','touchend'])addEventListener(n,()=>this.tc(),{passive:true,capture:true});addEventListener('pointerdown',e=>{if(e.pointerType==='touch')this.tc()},{passive:true,capture:true});
    addEventListener('blur',()=>{this.k={};this.dash=false;this.fire=this.ads=false});
    document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===el;if(this.locked&&!l&&this.active)this.onPause?.();this.locked=l});
    addEventListener('mousemove',e=>{if(!this.active||this.touch)return;if(this.locked||this.drag){this.dx+=clamp(e.movementX,-220,220)*.0021;this.dy+=clamp(e.movementY,-220,220)*.0021}});
    el.addEventListener('mousedown',e=>{if(!this.active)return;if(this.touch&&e.pointerType!=='mouse'&&!e.isTrusted)return;if(!this.locked&&!this.touch){this.lock();this.drag=true}if(this.touch)return;if(e.button)e.preventDefault();const c=this.keys.tr('Mouse'+e.button);if(c)this.press(c)});
    addEventListener('mouseup',e=>{this.drag=false;if(this.touch)return;const c=this.keys.tr('Mouse'+e.button);if(c)this.release(c)});
    el.addEventListener('contextmenu',e=>e.preventDefault());el.addEventListener('wheel',e=>{if(this.active){e.preventDefault();if(!this.wt||performance.now()-this.wt>130){this.wt=performance.now();this.wheel=Math.sign(e.deltaY)}}},{passive:false});
    this.bind()}
  // c to domyślny kod czynności, niezależnie od tego, co gracz do niej przypisał
  press(c){if(c==='Mouse0'){this.fire=true;this.now.add('fire');return}if(c==='Mouse2'){this.ads=this.set.toggleAds?!this.ads:true;return}if(c==='Mouse1'){this.now.add('quick');this.now.add('mid');return}if(KEYS[c]==='f'){const t=performance.now();if(t-(this.wT||0)<280)this.dash=true;this.wT=t}if(c==='Tab')this.board=true;this.k[c]=1;const a=ACT[c];if(a){if(a==='crouch'){if(this.set.holdCrouch){this.crouch=true;this.now.add('crouch')}else{this.crouch=!this.crouch;if(this.crouch)this.now.add('crouch')}}else this.now.add(a)}}
  release(c){if(c==='Mouse0'){this.fire=false;return}if(c==='Mouse2'){if(!this.set.toggleAds)this.ads=false;return}this.k[c]=0;if(KEYS[c]==='f')this.dash=false;if(c==='Tab')this.board=false;if(c==='KeyC'&&this.set.holdCrouch)this.crouch=false}
  tc(){this.tt=performance.now();if(!this.touch){this.touch=true;document.body.classList.add('touch')}}
  // telefon wysyła też klawisze głośności, słuchawek i systemu: dotyk wyłącza dopiero klawisz z gry, gdy nikt nie trzyma ekranu
  // Na telefonie przyciski znikają dopiero wtedy, gdy ktoś naprawdę pisze na podłączonej klawiaturze: trzy różne klawisze w kilka sekund, bez dotykania ekranu
  kb(c,e){if(!this.touch||!(KEYS[c]||ACT[c]))return;if(this.phone){const t=performance.now(),k=e?.key||'';if(this.stick||Object.keys(this.tl).length||t-this.tt<8000||!(k.length===1||/^(Arrow|Shift|Tab)/.test(k))){this.kl=[];return}this.kl=this.kl.filter(q=>t-q[1]<5000&&q[0]!==c);this.kl.push([c,t]);if(this.kl.length<3)return}this.kl=[];this.touch=false;document.body.classList.remove('touch')}
  lock(){try{const p=this.el.requestPointerLock?.();p?.catch?.(()=>{})}catch(e){}}
  unlock(){try{document.exitPointerLock?.()}catch(e){}}
  hit(a){return this.now.has(a)}
  uncrouch(){if(this.set.holdCrouch&&!this.touch)return;this.crouch=false;document.querySelectorAll('[data-a=crouch]').forEach(b=>b.classList.remove('sel'))}
  // --- dotyk ---
  bind(){const pad=document.getElementById('touch'),st=document.getElementById('stick'),nub=st.firstElementChild;
    const on=(e)=>{if(!this.active)return;this.tc();for(const t of e.changedTouches){const b=t.target.closest?.('[data-a]');if(b){const a=b.dataset.a;b.classList.add('on');this.tl[t.identifier]={b,a,x:t.clientX,y:t.clientY};if(a==='fire'){this.fire=true;this.now.add('fire')}else if(a==='ads'){this.ads=!this.ads;b.classList.toggle('sel',this.ads)}else if(a==='crouch'){this.crouch=!this.crouch;if(this.crouch)this.now.add('crouch');b.classList.toggle('sel',this.crouch)}else if(a==='ll'||a==='lr'){const v=a==='ll'?-1:1;this.lt=this.lt===v?0:v;document.querySelectorAll('[data-a=ll],[data-a=lr]').forEach(q=>q.classList.toggle('sel',q.dataset.a==='ll'&&this.lt===-1||q.dataset.a==='lr'&&this.lt===1))}else if(a==='pause')this.onPause?.();else{this.now.add(a);if(a==='jump')this.jumpHeld=true}}
        else if(t.target===pad){if(t.clientX<innerWidth*.45&&!this.stick){this.stick={id:t.identifier,x:t.clientX,y:t.clientY};st.style.left=t.clientX+'px';st.style.top=t.clientY+'px';st.classList.add('on')}else this.tl[t.identifier]={a:'look',x:t.clientX,y:t.clientY}}}e.preventDefault()};
    const mv=e=>{for(const t of e.changedTouches){if(this.stick?.id===t.identifier){let x=(t.clientX-this.stick.x)/52,y=(t.clientY-this.stick.y)/52;const l=Math.hypot(x,y);this.sprintT=l>1.2&&y/l<-.7;if(l>1){x/=l;y/=l}this.mxT=x;this.mzT=-y;nub.style.transform=`translate(${x*38}px,${y*38}px)`;st.classList.toggle('run',this.sprintT)}const q=this.tl[t.identifier];if(q&&(q.a==='look'||q.a==='fire'||q.a==='ads')){const k=.0052,dx=t.clientX-q.x,dy=t.clientY-q.y,ac=1+Math.min(1.1,Math.hypot(dx,dy)*.035);this.dx+=dx*k*ac;this.dy+=dy*k*ac*.85;q.x=t.clientX;q.y=t.clientY}}e.preventDefault()};
    const up=e=>{for(const t of e.changedTouches){if(this.stick?.id===t.identifier){this.stick=null;this.mxT=this.mzT=0;this.sprintT=false;nub.style.transform='';st.classList.remove('on','run')}const q=this.tl[t.identifier];if(q){q.b?.classList.remove('on');if(q.a==='fire')this.fire=false;if(q.a==='jump')this.jumpHeld=false;delete this.tl[t.identifier]}}};
    pad.addEventListener('touchstart',on,{passive:false});pad.addEventListener('touchmove',mv,{passive:false});pad.addEventListener('touchend',up);pad.addEventListener('touchcancel',up)}
  reset(){this.k={};this.dash=false;this.now.clear();this.fire=this.ads=this.crouch=false;this.lt=0;this.stick=null;this.tl={};this.mxT=this.mzT=0;this.sprintT=false;document.querySelectorAll('#touch .sel,#touch .on').forEach(b=>b.classList.remove('sel','on'))}
  // wywoływane raz na klatkę
  poll(assist){if(++this.pc%30===0&&document.body.classList.contains('touch')!==this.touch)document.body.classList.toggle('touch',this.touch);const s=this.set.sens*(this.touch?1:1),k=this.k,ax=(a,b)=>(KEYS_(k,a)?1:0)-(KEYS_(k,b)?1:0);this.lx=this.dx*s*(assist||1);this.ly=this.dy*s*(assist||1)*(this.set.invert?-1:1);this.dx=this.dy=0;
    if(this.touch){this.mx=this.mxT||0;this.mz=this.mzT||0;this.sprint=this.sprintT;this.lean=this.lt||0}else{this.mx=ax('r','l');this.mz=ax('f','b');this.sprint=!!(k.ShiftLeft||k.ShiftRight||this.dash);this.lean=(k.KeyE?1:0)-(k.KeyQ?1:0);this.jumpHeld=!!k.Space}}
  end(){this.now.clear()}
}
const KEYS_=(k,a)=>{for(const c in KEYS)if(KEYS[c]===a&&k[c])return true;return false};
