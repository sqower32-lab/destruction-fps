// Czat pisany we wspólnej grze: ten sam zapis widać w poczekalni, w trakcie meczu, na pauzie i po meczu.
// Wiadomość leci jako część „obecności” gracza przez kilka sekund, więc zgubiona paczka niczego nie psuje, a numer pilnuje, żeby nie pokazać jej dwa razy.
const $=i=>document.getElementById(i),now=()=>performance.now(),MAX=120,TTL=5000,SHOW=10000;
// jedna linia, bez znaków sterujących i bez liter obwieszonych dziesiątkami znaczków
const clean=t=>Array.from(String(t??'').slice(0,600).normalize('NFC').replace(/[\p{Cc}\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/gu,' ').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(/\s+/g,' ').trim()).slice(0,MAX).join('');
const MIC='<svg viewBox="0 0 24 24"><path d="M12 2a3.500 3.500 0 0 1 3.500 3.500v6a3.500 3.500 0 0 1-7 0v-6A3.500 3.500 0 0 1 12 2zM5 11h2.200a4.800 4.800 0 0 0 9.600 0H19a7 7 0 0 1-5.900 6.900V22h-2.200v-4.100A7 7 0 0 1 5 11z"/></svg>';
export class Chat{
  constructor(N){this.N=N;this.g=N.g;this.log=[];this.q=[];this.id=Math.floor(Date.now()/1000);this.seen=new Map();this.tok=new Map();this.sc=null;this.typ=false;this.ct=-1e9;this.el=$('cht');this.in=$('chin');for(const i of['chl','chp','chw','chs','chg'])this[i+'_']=$(i);this.el.remove();this.el.hidden=false;
    N.L.onChat=(q,c)=>this.got(q,c);const I=this.in,stop=e=>e.stopPropagation();for(const n of['keyup','keypress'])I.addEventListener(n,stop);
    I.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(e.isComposing)return;this.go()}else if(e.key==='Escape'){e.preventDefault();if(this.typ){this.esc=1;this.shut()}else I.blur()}else if(e.key==='Tab'&&this.typ){e.preventDefault();this.flip()}});
    I.addEventListener('blur',()=>{if(this.typ)setTimeout(()=>{if(this.typ&&document.activeElement!==I)this.shut()},120)});
    // przyciski obok pola nie zabierają mu kursora, więc klawiatura telefonu się nie chowa
    for(const b of[this.chs_,this.chg_])b.addEventListener('pointerdown',e=>e.preventDefault());this.chs_.addEventListener('click',()=>this.flip());this.chg_.addEventListener('click',()=>this.go());
    this.chp_.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;this.g.audio.uiTick();const M=this.N.vo.mut,id=b.dataset.m;M.has(id)?M.delete(id):M.add(id);this.N.vo.tick();this.draw()});
    const g=this.g,i=g.in;i.onChat=()=>this.open();i.held=()=>this.held();i.onPad=()=>{if(this.typ)this.shut()};i.onTap=a=>{if(a==='mic')N.vo.flip();else if(now()-this.ct>700)this.open()};g.ui.onShow=id=>{this.place(id);if(id==='settings')N.vo.ui();else N.vo.check(0)};$('s_vt').addEventListener('click',()=>{g.audio.uiTick();N.vo.check(!N.vo.test)});setInterval(()=>this.tick(),200)}
  // 2 = wszyscy, 1 = tylko drużyna, 0 = wyłączony
  get v(){const v=this.g.set.chat;return v===undefined?2:+v}
  get split(){const N=this.N;return!!(N.on&&N.ready)&&!['ffa','duel','gg'].includes(N.cfg?.m)}
  // do kogo piszę: domyślnie do drużyny, jeśli jest w niej ktoś żywy
  get to(){if(!this.split)return 0;if(this.v===1)return 1;return this.sc??(this.pals().some(id=>this.N.vo.mate(id))?1:0)}
  pals(){return[...this.N.L.peers.values()].filter(q=>q.d&&this.N.vo.near(q.id)).map(q=>q.id)}
  flip(){if(this.v===1||!this.split)return;this.sc=this.to?0:1;this.face();if(this.typ)this.in.focus()}
  face(){const t=this.to,b=this.chs_;b.hidden=!this.split;b.disabled=this.v===1;b.textContent=t?'Drużyna':'Wszyscy';b.classList.toggle('tm',!!t);this.in.placeholder=t?'Napisz do drużyny':'Napisz do wszystkich'}
  // --- odbiór ---
  got(q,c){if(!Array.isArray(c))return;let l=this.seen.get(q.id)||0;if(!(c[c.length-1]?.[0]>l))return;const vo=this.N.vo;if(!vo.near(q.id))return;for(const m of c.slice(-6)){const n=m?.[0];if(!Number.isInteger(n)||n<=l)continue;l=n;this.seen.set(q.id,n);
      // najwyżej pięć wiadomości naraz, a potem jedna na sekundę
      const T=now(),k=this.tok.get(q.id)||{n:5,t:T};k.n=Math.min(5,k.n+(T-k.t)/1000);k.t=T;this.tok.set(q.id,k);if(k.n<1)continue;k.n--;
      const t=clean(m[2]),mate=vo.mate(q.id);if(!t||!this.v||vo.mut.has(q.id)||this.split&&!mate&&(m[1]===1||this.v===1))continue;this.add({n:this.N.nameOf(q.id),t,k:this.split?mate?'al':'fo':'al',tm:this.split&&m[1]===1});if(this.g.audio.on)this.g.audio.uiTick()}}
  add(m){m.at=now();this.log.push(m);if(this.log.length>40)this.log.shift();this.draw();const o=this.chl_;o.scrollTop=o.scrollHeight}
  // --- wysyłanie ---
  go(){const t=clean(this.in.value);if(!t){if(this.typ)this.shut();return}if(/^\/chaos\b/i.test(t)&&this.g.cxp){this.g.cxp.cmd(t);const r=this.g.cxp.log[0];if(r)this.g.ui.toast(r[0].slice(0,120));this.in.value='';this.shut();return}if(!this.v||!this.N.lobby)return;const T=now();this.my=(this.my||[]).filter(x=>T-x<6000);if(this.my.length>=5){this.g.ui.toast('Za dużo wiadomości naraz. Odczekaj chwilę');return}this.my.push(T);const sc=this.to;this.q.push([++this.id,sc,t,T]);this.put();this.in.value='';this.add({n:this.g.set.nick,t,k:'me',tm:!!sc});if(this.typ)this.shut();else this.in.focus()}
  put(){this.N.L.put({ct:this.q.length?this.q.slice(-5).map(m=>m.slice(0,3)):null})}
  // --- pisanie w trakcie meczu ---
  open(){const g=this.g;if(this.typ||g.state!=='play'||g.np)return;if(!this.N.on){g.ui.toast('Czat działa w grze z kolegą');return}if(!this.v){g.ui.toast('Czat pisany jest wyłączony w Ustawieniach');return}this.typ=true;this.esc=0;this.el.classList.add('ty');const i=g.in;i.k={};i.dash=i.fire=false;i.board=false;if(!g.set.toggleAds)i.ads=false;this.face();this.draw();this.in.value='';this.in.focus({preventScroll:true});this.chl_.scrollTop=1e6}
  shut(){if(!this.typ)return;this.typ=false;this.ct=now();this.el.classList.remove('ty');this.in.value='';this.in.blur();this.draw()}
  // Esc oddaje mysz przeglądarce: zamyka wtedy samo pisanie, a nie otwiera pauzy
  held(){const h=this.typ||now()-this.ct<500&&this.esc;if(this.typ)this.shut();if(h)this.g.ui.toast('Kliknij, żeby grać dalej');return h}
  // --- ekran ---
  // panel stoi tam, gdzie gracz właśnie jest: w poczekalni, w grze, na pauzie albo na ekranie końcowym
  place(id=this.scr){this.scr=id;const N=this.N,E=this.el,on=N.lobby;let p=null,b=null;if(id===null&&N.on)p=document.body;else if(on&&id==='net'){b=$('nop');p=b.parentNode}else if(on&&id==='pause'&&N.on)p=document.querySelector('#pause .col');else if(on&&id==='end'){b=document.querySelector('#end .stick');p=b.parentNode}
    if(E.parentNode!==p||p&&b&&E.nextElementSibling!==b){if(this.typ)this.shut();if(p)p.insertBefore(E,b);else E.remove();E.classList.toggle('ov',p===document.body);if(p){this.face();this.draw();setTimeout(()=>{this.chl_.scrollTop=1e6},30)}}else if(p){this.face();this.draw()}}
  draw(){const E=this.el;if(!E.isConnected)return;const ov=E.classList.contains('ov'),T=now(),L=!this.v?[]:!ov?this.log:this.typ?this.log.slice(-8):this.log.filter(m=>T-m.at<SHOW).slice(-(this.g.in.touch?3:6)),key=(ov?1:0)+'|'+L.map(m=>m.at).join();
    if(key!==this.lk){this.lk=key;this.chl_.replaceChildren(...L.map(m=>{const l=document.createElement('li');l.className=m.k;if(m.tm){const i=document.createElement('i');i.textContent='Drużyna';l.append(i,' ')}const b=document.createElement('b');b.textContent=m.n+':';l.append(b,' '+m.t);return l}))}
    const vo=this.N.vo,P=this.pals(),tk=id=>vo.talks(id),M=vo.mut,R=ov?P.filter(tk):P,pk=(ov?1:0)+R.map(id=>id+tk(id)+M.has(id)+this.N.nameOf(id)+vo.mate(id)).join();
    if(pk!==this.pk){this.pk=pk;this.chp_.replaceChildren(...R.map(id=>{const l=document.createElement('li'),n=document.createElement('b');n.textContent=this.N.nameOf(id);l.className=(tk(id)?'tk ':'')+(vo.mate(id)?'al':'fo');l.innerHTML=MIC;l.append(n);if(!ov){const b=document.createElement('button');b.className='b';b.dataset.m=id;b.setAttribute('aria-pressed',M.has(id));b.textContent=M.has(id)?'Wyciszony':'Wycisz';l.append(b)}return l}))}
    this.chl_.hidden=!L.length;this.chp_.hidden=!R.length;this.chw_.hidden=!this.v||ov&&!this.typ}
  tick(){const T=now(),N=this.N;if(this.q.length&&T-this.q[0][3]>TTL){this.q=this.q.filter(m=>T-m[3]<=TTL);this.put()}if(!N.lobby&&(this.log.length||this.seen.size)){this.log=[];this.seen.clear();this.tok.clear();this.sc=null;N.vo.mut.clear()}
    const b=this.bt??=document.querySelector('[data-a=chat]'),h=!(N.on&&this.v);if(b&&b.hidden!==h)b.hidden=h;if(this.scr!==undefined)this.place()}
  apply(){this.sc=null;this.place()}
}
