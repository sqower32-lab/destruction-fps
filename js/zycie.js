// Życie strony w tle i po awariach: ekran, który nie gaśnie, pełny ekran w poziomie, utrata karty graficznej i powrót do przerwanego meczu.
import {mapOf} from './maps.js';
import {MATCH} from './modes.js';
const KEY='dfps-mecz',$=i=>document.getElementById(i),d=document,wait=t=>new Promise(r=>setTimeout(r,t));
const SET=['mode','map','bmap','dmap','zmap','zmo','diff','size','goal','bsize','dsize','brt','novh','tod','q'],LIVE=new Set(['team','ffa','tags','dom','snip','pist','gg']);
export class Life{
  constructor(g){this.g=g;this.wl=null;this.rd=0;this.me=null;this.keep=this.read();
    setInterval(()=>this.tick(),2500);d.addEventListener('visibilitychange',()=>{if(d.hidden)this.snap();else this.light()});addEventListener('pagehide',()=>this.snap());
    const cv=$('gl');cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost()});
    $('bkgo').addEventListener('click',()=>{g.audio.start();g.audio.uiTick();this.back()});$('bkno').addEventListener('click',()=>{g.audio.uiTick();this.drop();$('bk').hidden=true})}
  get playing(){const s=this.g.state;return s==='play'||s==='pause'}
  tick(){if(this.lo)return;this.light();this.slow();if(this.g.state==='play')this.snap();else if(this.g.state==='end'||this.g.state==='menu'&&!this.keep)this.drop()}
  // gdy nawet najniższa rozdzielczość nie pomaga przez dłuższy czas, następny mecz ma lżejszy profil (o ile gracz nie wybrał go sam)
  slow(){const g=this.g,s=g.set,r=g.rend;if(s.touched||!s.adapt)return;if(g.state==='play'){this.bad=Math.max(0,(this.bad||0)+(r.dyn<=.52&&r.ft>34?1:-1));return}if((this.bad||0)<10||g.state!=='end'&&g.state!=='menu')return;this.bad=0;const q={ultra:'high',high:'medium',medium:'low'}[s.q];if(!q)return;s.q=q;s.lite=1;r.setQuality(q);g.dirty=true;g.save();g.gfxUI();g.ui.toast('Zmniejszyłem jakość grafiki, żeby gra była płynniejsza')}
  // telefon nie przygasza ekranu w trakcie meczu
  async light(){const on=this.playing||this.g.state==='replay';if(!on){this.wl?.release?.().catch(()=>{});this.wl=null;return}if(this.wl||d.hidden||!navigator.wakeLock||this.wb)return;this.wb=1;try{const l=this.wl=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(this.wl===l)this.wl=null})}catch(e){}this.wb=0}
  // wołane zaraz po dotknięciu „Graj”, bo tylko wtedy przeglądarka pozwala na pełny ekran
  full(){const g=this.g,e=d.documentElement,on=d.fullscreenElement||d.webkitFullscreenElement;if(!g.phone_||!g.set.tfull||window.__TEST)return;const turn=()=>{if(g.set.tland)try{screen.orientation?.lock?.('landscape')?.catch?.(()=>{})}catch(x){}};if(on){turn();return}try{const p=(e.requestFullscreen||e.webkitRequestFullscreen)?.call(e,{navigationUI:'hide'});p?.then?.(turn,()=>{})}catch(x){}}
  // --- zapis trwającego meczu ---
  snap(){const g=this.g,a=g.arena,N=g.net;if(this.lo>1||!this.playing||!a||a.done||a.fin||g.rk?.on)return;let r={v:1,t:Date.now()};const y=a.you;
    if(N?.on){const c=N.L.rtc?.code;if(!N.guest||!c)return;r.net=c;r.you=[y.kills,y.ass,y.deaths,y.pts];r.n=N.nameOf?.(N.hostId)||'';r.mid=N.cfg?.mid;this.me={t:r.t,c,you:r.you,mid:r.mid}}
    else{r.set={};const s=N?.bak?{...g.set,...N.bak}:g.set;for(const k of SET)if(s[k]!==undefined)r.set[k]=s[k];r.set.q=g.set.q;r.map=g.w.map.id;if(LIVE.has(a.mode)){r.team=[...a.team];r.time=a.time;r.you=[y.kills,y.ass,y.deaths,y.pts]}}
    this.put(r)}
  put(r){try{localStorage.setItem(KEY,JSON.stringify(r))}catch(e){}}
  read(){try{const r=JSON.parse(localStorage.getItem(KEY)||'null');return r&&r.v===1&&Date.now()-r.t<15*6e4?r:null}catch(e){return null}}
  drop(){this.keep=null;try{localStorage.removeItem(KEY)}catch(e){}}
  // karta graficzna zabrała obraz: lżejsze ustawienia, wczytanie od nowa i powrót do tego samego meczu
  lost(){const g=this.g;if(window.failed||this.lo)return;this.lo=1;if(g.phone_){const s=g.set;s.q=s.q==='high'?'medium':'low';s.size=Math.min(s.size||5,10);s.lite=1;g.save()}let n=[];try{n=JSON.parse(sessionStorage.getItem('dfps-gl')||'[]').filter(t=>Date.now()-t<18e4)}catch(e){}
    if(n.length>1){window.fail('urządzeniu zabrakło pamięci na grafikę'+(g.phone_?'. Ustawiłem niską jakość i drużyny najwyżej 10 na 10':''));return}n.push(Date.now());try{sessionStorage.setItem('dfps-gl',JSON.stringify(n))}catch(e){}
    this.snap();const r=this.playing&&this.read();if(r){r.auto=1;r.t=Date.now();if(r.set)r.set.q=g.set.q;this.put(r)}this.lo=2;
    for(const s of d.querySelectorAll('.scr'))s.hidden=s.id!=='busy';d.body.className='menu';$('busyt').textContent=r?'Karta graficzna zresetowała obraz. Wracam do meczu':'Karta graficzna zresetowała obraz. Wczytuję grę od nowa';$('busy').hidden=false;setTimeout(()=>location.reload(),1200)}
  // po wczytaniu gry: propozycja powrotu albo powrót od razu
  offer(){const r=this.read();if(!r||/^#[A-Z0-9]{5}$/i.test(location.hash)){this.drop();return}this.keep=r;if(r.auto){delete r.auto;this.back();return}const t=r.net?`Mecz kolegi${r.n?' ('+r.n+')':''} jeszcze trwa`:`${MATCH[r.set.mode]?.t||'Mecz'}, ${mapOf(r.map).t}${r.team&&r.set.mode!=='ffa'?', '+r.team.join(':'):''}`;$('bkt').textContent=t;$('bk').hidden=false}
  async back(){const g=this.g,r=this.keep;$('bk').hidden=true;if(!r)return;this.keep=null;
    if(r.net){this.me={t:Date.now(),c:r.net,you:r.you,mid:r.mid};this.drop();for(let i=0;i<60&&g.net?.L?.st!=='on';i++)await wait(150);if(g.net){g.net.open();this.redial(r.net)}return}
    Object.assign(g.set,r.set);g.pickUI();this.full();await g.start();const a=g.arena;if(!a||!r.you)return;const y=a.you;[y.kills,y.ass,y.deaths,y.pts]=r.you;if(r.team){a.team[0]=r.team[0];a.team[1]=r.team[1];a.time=Math.max(20,Math.min(a.time,r.time))}}
  // --- gość wraca do meczu po zerwanym połączeniu ---
  async redial(c,host){if(this.rd)return;const N=this.g.net,id=this.rd=Date.now();for(let i=1;i<=6;i++){const m=`Łączę ponownie z meczem, próba ${i} z 6`;N.note=m;N.view?.();await wait(i===1?900:3500);if(this.rd!==id||N.on||N.hosting||N.hostOf)break;if(N.L.rtc){await N.byCode(c);if(N.hostOf)break}else if(N.L.peers.get(host)?.d?.g){N.joinTo(host);break}}if(this.rd!==id)return;this.rd=0;if(!N.hostOf&&!N.on){N.note='Nie udało się wrócić do meczu';N.view?.()}}
  // wynik gościa sprzed zerwania: tylko w tym samym meczu, bo następna gra w tym pokoju zaczyna się od zera
  mine(a,c){const m=this.me;this.me=null;if(!m||!a?.you||Date.now()-m.t>3e5||c&&m.c&&m.c!==c||!m.mid||m.mid!==this.g.net?.cfg?.mid)return;[a.you.kills,a.you.ass,a.you.deaths,a.you.pts]=m.you}
}
