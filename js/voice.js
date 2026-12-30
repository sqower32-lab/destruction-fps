// Rozmowa w grze przez link: dźwięk idzie prosto między przeglądarkami i nigdzie się nie zapisuje.
// Mikrofon jest wyłączony, dopóki gracz sam go nie włączy na ekranie „Graj z kolegą” albo w Ustawieniach.
import {clamp} from './util.js';
const $=i=>document.getElementById(i),now=()=>performance.now();
export class Voice{
  constructor(N){this.N=N;this.g=N.g;this.m=0;this.st=this.tx=null;this.key=0;this.kt=-1e9;this.op=-1e9;this.lv=0;this.hush=0;this.test=0;this.au=0;this.out=new Map();this.inn=new Map();this.said={};this.mut=new Set();this.devs=[];this.err='';const typ=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')&&!/^(range|checkbox)$/.test(e.target.type),me=e=>e.code===this.g.in?.keys.cur('KeyK');
    addEventListener('keydown',e=>{if(!typ(e)&&me(e)&&!e.repeat)this.press()});addEventListener('keyup',e=>{if(me(e))this.free()});addEventListener('blur',()=>this.free());navigator.mediaDevices?.addEventListener?.('devicechange',()=>this.list());setInterval(()=>this.tick(),200)}
  get s(){return this.g.set}
  get can(){return!!this.N.L.rtc&&!!navigator.mediaDevices?.getUserMedia}
  // co wybrano w ustawieniach; na telefonie nie ma klawisza do trzymania
  get want(){const k=+this.s.vm||0;return k===1&&this.g.in.touch?2:k}
  press(){if(this.m===2){if(this.g.state==='play'&&!this.g.np)this.flip()}else if(this.m===1){this.key=1;this.gate()}else if(this.N.on&&this.can&&this.g.state==='play'&&!this.g.np)this.g.ui.toast('Mikrofon jest wyłączony. Włączysz go w Ustawieniach')}
  free(){if(!this.key)return;this.key=0;this.kt=now()}
  // przycisk na telefonie i klawisz w trybie „cały czas”: wycisza i odcisza bez zamykania mikrofonu
  flip(){if(!this.m){this.set(2);return}this.hush^=1;this.gate();this.g.ui.toast(this.hush?'Mikrofon wyciszony':'Mikrofon włączony');this.show()}
  // 0 = wyłączony, 1 = pod klawiszem, 2 = cały czas
  async set(k,auto){this.hush=0;if(!auto){this.s.vm=k;this.g.save()}this.m=k;await this.sync();if(this.err&&k&&!this.st){this.m=0;this.s.vm=0;this.g.save()}this.tick();this.N.view?.();this.ui()}
  async check(on){if(!!on===!!this.test)return;this.test=on?1:0;await this.sync();if(!this.st)this.test=0;this.ui()}
  // otwiera mikrofon tylko wtedy, gdy jest potrzebny, a potem go zamyka
  async sync(){const need=()=>!!(this.m||this.test);if(!need()){this.shut();return}if(this.st||this.ask)return this.ask;this.err='';this.ask=(async()=>{try{const d=this.s.vdev,st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(d?{deviceId:{ideal:d}}:{})}});this.st=st;
        // wysyłamy kopię, żeby wyciszona nadal pozwalała mierzyć głośność oryginału
        this.tx=new MediaStream(st.getAudioTracks().map(t=>t.clone()));for(const t of this.tx.getTracks())t.enabled=false;for(const t of st.getTracks())t.addEventListener('ended',()=>{if(this.st!==st)return;this.shut();this.test=0;if(this.m){this.m=0;this.err='Mikrofon się odłączył';this.g.ui.toast('Mikrofon się odłączył')}this.N.view?.();this.ui()});
        try{const X=this.cx();this.src=X.createMediaStreamSource(st);this.an=X.createAnalyser();this.an.fftSize=1024;this.ab=new Float32Array(1024);this.src.connect(this.an)}catch(e){this.an=null}this.lt=setInterval(()=>this.gate(),40);this.list()}
      catch(e){this.err=e?.name==='NotFoundError'?'Nie widzę żadnego mikrofonu':'Przeglądarka nie pozwoliła użyć mikrofonu. Zezwól na niego przy adresie strony'}this.ask=null;if(!need())this.shut()})();return this.ask}
  shut(){if(!this.st)return;clearInterval(this.lt);for(const s of[this.st,this.tx])for(const t of s.getTracks())t.stop();this.src?.disconnect();this.st=this.tx=this.an=this.src=null;this.lv=0;this.live=false;this.hang()}
  hang(){for(const c of this.out.values())c.c.close();this.out.clear()}
  cx(){const X=this.ctx??=new(window.AudioContext||window.webkitAudioContext)();X.resume?.();return X}
  async list(){try{this.devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.label&&!/^(default|communications)$/.test(d.deviceId));this.ui()}catch(e){}}
  // co 40 ms: głośność mikrofonu i decyzja, czy teraz coś wysyłać
  gate(){if(!this.st)return;const t=now(),s=this.s,ok=this.an&&this.ctx.state==='running';let v=0;if(ok){this.an.getFloatTimeDomainData(this.ab);let q=0;for(const x of this.ab)q+=x*x;v=clamp((10*Math.log10(q/this.ab.length+1e-9)+60)/50)}this.lv=Math.max(v,this.lv-.05);if(v>=(+s.vg||0))this.op=t;
    // końcówki słów: po puszczeniu klawisza i po ucichnięciu mikrofon działa jeszcze chwilę
    const live=!this.hush&&(this.m===2&&(!(+s.vg)||!ok||t-this.op<700)||this.m===1&&(!!this.key||t-this.kt<180));for(const x of this.tx.getAudioTracks())if(x.enabled!==live)x.enabled=live;if(live!==this.live){this.live=live;this.show()}
    if(this.mt?.offsetParent)this.mt.style.setProperty('--l',(this.lv*100).toFixed(0)+'%')}
  // mój zespół czy przeciwnik; w menu i trybach każdy na każdego nie ma podziału
  mate(id){const N=this.N;if(!N.on||!N.ready||['ffa','duel','gg'].includes(N.cfg?.m))return true;const p=Object.values(N.pf||{}).find(p=>p.w===id&&p.hu);return p?p.team===(N.cfg.zi?this.g.pl.team:0):false}
  hear(id,all){return this.s.vi!==false&&!this.mut.has(id)&&(all||this.mate(id))}
  near(id){const N=this.N;return N.hosting?N.guests.has(id):!!N.hostOf&&(id===N.hostOf||N.L.peers.get(id)?.d?.j?.h===N.hostOf)}
  hook(p){if(p.dfpsV)return;p.dfpsV=1;p.on('call',c=>{const id=String(c.metadata?.i||'').slice(0,16);if(!this.N.L.peers.has(id)){c.close();return}c.answer();c.on('stream',s=>this.play(id,s,c));c.on('close',()=>this.drop(id,c));c.on('error',()=>this.drop(id,c))})}
  play(id,s,c){this.drop(id);const a=new Audio();a.srcObject=s;a.autoplay=true;a.muted=true;a.play?.().catch(()=>{});let an=null;try{const X=this.cx();an=X.createAnalyser();an.fftSize=512;X.createMediaStreamSource(s).connect(an)}catch(e){}this.inn.set(id,{a,an,c,b:new Uint8Array(512)});this.tick()}
  drop(id,c){const q=this.inn.get(id);if(!q||c&&q.c!==c)return;q.a.srcObject=null;this.inn.delete(id)}
  talks(id){return now()-(this.said[id]||-1e9)<450}
  tick(){const N=this.N,L=N.L,s=this.s,p=L.rtc?.peer,on=!!p&&!p.destroyed&&!!p.open;if(on)this.hook(p);const pk=on&&N.lobby?p.id:null,va=this.m&&+s.vw?1:null;if((L.pr.pk||null)!==pk||(L.pr.va||null)!==va)L.put({pk,va});
    if(!N.lobby){this.au=0;if(this.m){this.m=0;this.sync()}for(const id of[...this.inn.keys()])this.drop(id);this.duck(0);this.show();return}
    // mikrofon włączony w ustawieniach startuje razem ze wspólną grą
    if(on&&!this.au&&this.can){this.au=1;if(this.want&&!this.m)this.set(this.want,1)}
    if(this.m&&this.tx&&on)for(const q of L.peers.values()){const k=q.d?.pk,o=this.out.get(q.id);if(!k||!this.near(q.id)){if(o){o.c.close();this.out.delete(q.id)}continue}if(o&&o.k===k)continue;o?.c.close();const c=p.call(k,this.tx,{metadata:{i:L.me}});if(!c)continue;const n={c,k};this.out.set(q.id,n);const off=()=>{if(this.out.get(q.id)===n)this.out.delete(q.id)};c.on('close',off);c.on('error',off)}
    else if(!this.m&&this.out.size)this.hang();
    const v=clamp(+(s.vv??.9));let tk=0;for(const[id,q]of this.inn){const ok=this.hear(id,!!L.peers.get(id)?.d?.va);q.a.muted=!ok;q.a.volume=v;if(!ok){delete this.said[id];continue}if(!q.an)continue;q.an.getByteTimeDomainData(q.b);let m=0;for(const x of q.b)m=Math.max(m,Math.abs(x-128));if(m>7)this.said[id]=now();if(this.talks(id))tk=1}
    this.duck(tk&&s.vduck!==false&&v>0&&this.g.state==='play'?1:0);this.show()}
  duck(on){if(this.dk===on)return;this.dk=on;this.g.audio?.duck?.(on)}
  // znaczek mikrofonu i przycisk na telefonie
  show(){const e=$('mic'),s=this.m&&this.st&&this.g.state==='play'?this.live?'on':'off':'';if(e&&e.className!==s)e.className=s;for(const b of this.bt??=document.querySelectorAll('[data-a=mic]')){const h=!(this.N.on&&this.can);if(b.hidden!==h)b.hidden=h;const c=this.m&&!this.hush;if(b.classList.contains('sel')!==!!c)b.classList.toggle('sel',!!c);b.classList.toggle('lv',!!this.live)}}
  // --- ustawienia ---
  apply(k){const s=this.s;if(k==='vm'){if(this.N.lobby)this.set(+s.vm);else{this.err='';this.ui()}}else if(k==='vdev'&&this.st){const m=this.m,t=this.test;this.m=this.test=0;this.shut();this.m=m;this.test=t;this.sync().then(()=>{this.tick();this.ui()})}else if(k==='vg')this.ui();else if(['vw','vi','vv','vduck'].includes(k))this.tick()}
  ui(){const b=$('talk');if(!b)return;const s=this.s,can=this.can,T=this.g.in.touch;this.mt??=$('vmt');for(const e of b.querySelectorAll('.vox'))e.hidden=!can;const m=$('s_vm'),k=this.want,h=[[0,'Wyłączony'],...(T?[[2,'Włączony']]:[[1,'Pod klawiszem '+this.g.in.keys.nm('KeyK')],[2,'Cały czas']])].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');if(m.dataset.h!==h){m.innerHTML=h;m.dataset.h=h}m.value=k;
    const d=$('s_vdev');d.replaceChildren(new Option('Domyślny',''),...this.devs.map(q=>new Option(q.label.slice(0,60),q.deviceId)));d.value=s.vdev||'';if(d.selectedIndex<0)d.value='';d.closest('.row').hidden=!can||this.devs.length<2;$('s_vg').closest('.row').hidden=!can||k!==2;$('s_vt').textContent=this.test?'Zakończ':'Sprawdź';this.mt.style.setProperty('--p',(k===2?(+s.vg||0)*100:0)+'%');this.mt.classList.toggle('on',!!this.st);
    $('tkn').textContent=!can?'Rozmowa głosowa działa w grze ze strony sqower32-lab.github.io/destruction-fps. Tutaj możecie do siebie pisać.':this.err?this.err+'.':this.test?'Powiedz coś. Pasek pokazuje, jak głośno Cię słychać.':k&&!this.N.lobby?'Mikrofon włączy się sam, gdy zagrasz z kolegą. Rozmowy nigdzie się nie zapisują.':'Rozmowa i czat działają w grze z kolegą. Rozmowy nigdzie się nie zapisują.'}
}
