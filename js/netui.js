// Ekran „Graj z kolegą”: kto jest na stronie, zaproszenia i ustawienia wspólnego meczu.
import {esc} from './util.js';
import {MAPS,mapOf} from './maps.js';
import {MATCH} from './modes.js';
import {NMODE,MAXH,hasVeh} from './net.js';
import {ffaOf} from './arena.js';
const $=i=>document.getElementById(i),NAME={team:'Drużynowy',dom:'Dominacja',ffa:'Każdy na każdego',duel:'Arena 1v1',conq:'Podbój',bomb:'Bomba',tags:'Nieśmiertelniki',obr:'Fale',snip:'Snajperki',pist:'Pistolety'};
const INV='W claude.ai kliknij „Udostępnij” i wpisz e-mail kolegi. Potem niech otworzy grę na swoim koncie Claude.';
export function netUI(g){
  const N=g.net,L=N.L,s=g.set;let key='';
  const big=(o,b)=>{const n=Math.min(30,Math.max(b|0,o.hn|0));return`${n} na ${n}`};
  const desc=o=>o.m==='obr'?`Fale, ${mapOf(MAPS[o.map]?o.map:'kompleks').t}, wszyscy razem, ${o.goal|0} fal`:o.m==='duel'?`Arena 1v1, ${o.b?'10 graczy z botami':'tylko my'}, do ${o.goal|0} pkt`:[NAME[o.m]||'Mecz',mapOf(MAPS[o.map]?o.map:'kompleks').t,...(o.m==='ffa'?[]:[o.vs?'przeciwko sobie':'razem']),o.b?o.m==='ffa'?`${ffaOf(o.b)||8} graczy`:`${big(o,o.b)} z botami`:'bez botów',(o.m==='conq'?'bilety: ':'do ')+(o.goal|0)+(o.m==='bomb'?' rund':'')].join(', ');
  const seg=(id,l,cur)=>$(id).innerHTML=l.map(([k,t,off])=>`<button data-v="${k}" aria-pressed="${String(k)===String(cur)}"${off?' class="far"':''}>${t}</button>`).join('');
  const link=()=>location.href.split('#')[0]+'#'+L.rtc.code;
  N.view=()=>{const R=L.rtc,P=[...L.peers.values()].filter(q=>q.d),inv=P.filter(q=>q.d.g&&q.d.g.st==='lobby'||q.d.g?.st==='play'),b=$('bnet');b.textContent=inv.length&&!N.lobby?'Dołącz: '+N.nameOf(inv[0].id):'Z kolegą';b.classList.toggle('inv',inv.length>0&&!N.lobby);if($('net').hidden)return;
    const st=L.st,ho=N.hosting,jo=N.hostOf,H=jo&&L.peers.get(jo)?.d?.g,note=N.note;$('nnick').disabled=st==='off';if(document.activeElement!==$('nnick'))$('nnick').value=s.nick;
    $('nst').textContent=R?.busy?R.busy===1?'Zakładam mecz.':'Łączę z kolegą. To potrwa kilka sekund.':st==='off'?'Tutaj nie da się połączyć graczy. Obaj musicie być zalogowani na claude.ai, a kolega musi dostać zaproszenie na e-mail. Sam publiczny link nie wystarczy.':st==='wait'?'Łączę się z innymi graczami. To potrwa kilka sekund.':jo?H?.st==='play'?`${N.nameOf(jo)} już gra, zaraz dołączysz.`:`Czekasz, aż ${N.nameOf(jo)} zacznie.${H?' '+desc(H)+'.':''}`:ho?N.guests.size?`Możecie zaczynać. Graczy: ${N.guests.size+1} z ${MAXH}.`:R&&!P.length?'Mecz założony. Wyślij koledze ten link. Gdy go otworzy, dołączy sam.':P.length?'Mecz założony. Kolega widzi teraz zaproszenie i musi kliknąć „Dołącz”.':'Mecz założony. '+INV:note?note+'.':P.length?'Załóż mecz albo dołącz do kolegi.':R?'Załóż mecz i wyślij koledze link. Możesz też wpisać kod, który dostałeś.':'Nikogo tu jeszcze nie ma. '+INV;
    $('nrt').hidden=!R||!!R.busy||!!jo;if(R){$('nlk').hidden=!ho;$('ncd').hidden=ho;if(ho&&R.code)$('nurl').textContent=link()}
    // lista ludzi
    $('nls').classList.toggle('many',P.length>3);$('nls').innerHTML=st==='on'?P.map(q=>{const n=esc(N.nameOf(q.id))+(q.mine?' <small>Twoje drugie urządzenie</small>':''),o=q.d.g,me=q.d.j?.h===L.me;return`<li class="${ho&&me||jo===q.id?'on':''}"><b>${n}</b><span>${ho?me?N.guests.has(q.id)?'gotowy':'brak miejsca':'w menu':jo===q.id?'gospodarz':o?esc(desc(o))+(o.st==='play'?', trwa':''):q.d.j?'czeka na mecz':'w menu'}</span>${!ho&&!jo&&o?`<button class="b" data-j="${esc(q.id)}">Dołącz</button>`:''}</li>`}).join(''):'';
    $('nop').hidden=!ho;const o=N.offer();
    if(ho){const du=o.m==='duel',ffa=o.m==='ffa'||du;$('nmp').hidden=du;seg('nmo',NMODE.map(k=>[k,NAME[k]]),o.m);if(!$('nmp').children.length)$('nmp').innerHTML=Object.entries(MAPS).filter(([,m])=>!m.hid).map(([k,m])=>`<button data-v="${k}" style="--m:url(${new URL(`assets/ui/map_${k}.jpg`,document.baseURI).href})"><span>${m.t}</span></button>`).join('');for(const b of $('nmp').children)b.setAttribute('aria-pressed',b.dataset.v===o.map);$('nvs').hidden=ffa||o.m==='obr';$('nbo').hidden=o.m==='obr';const hv=hasVeh(o.m,o.map);$('nvh').hidden=!hv;if(hv)seg('nvh',[[1,'Pojazdy'],[0,'Bez pojazdów']],o.vh);seg('nvs',[[0,'Razem'],[1,'Przeciwko sobie']],o.vs?1:0);seg('nbo',du?[[0,'Tylko my'],[5,'10 graczy z botami']]:[[0,'Bez botów',!ffa&&!o.vs],...(o.m==='bomb'?[2,5,6].filter(b=>b>=Math.min(6,o.hn)):[5,10,15].filter(b=>b<15?b>5||ffa||o.hn<10:MAPS[o.map].big)).map(b=>[b,ffa?`${ffaOf(b)} graczy`:big(o,b)])],o.b);seg('ngl',N.goals(o.m,o.b).map(k=>[k,o.m==='conq'?`${k} biletów`:o.m==='bomb'?`Do ${k} wygranych rund`:o.m==='obr'?`${k} fal`:'Do '+k]),o.goal);seg('ndf',[['easy','Łatwe boty'],['normal','Normalne'],['hard','Trudne']],o.df);$('ndf').hidden=!o.b}
    const go=$('ngo');go.hidden=st!=='on'||!!jo||!!R?.busy;go.textContent=ho?'Zacznij':'Załóż mecz';go.disabled=ho&&!N.guests.size;$('nback').textContent=ho?'Zamknij mecz':jo?'Wyjdź':'Wróć'};
  const tick=f=>()=>{g.audio.start();g.audio.uiTick();N.note=null;f()};
  $('bnet').addEventListener('click',tick(()=>N.open()));$('ngo').addEventListener('click',tick(()=>N.hosting?N.startHost():N.create()));
  $('nback').addEventListener('click',tick(()=>{if(N.lobby){N.exit();N.view();return}g.ui.show('menu');g.pickUI()}));
  $('nls').addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(b)tick(()=>N.joinTo(b.dataset.j))()});
  const set=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)tick(()=>{f(b.dataset.v);g.save();N.say()})()});
  set('nmo',v=>s.nmode=v);set('nmp',v=>s.map=v);set('nvs',v=>{s.nvs=+v;if(!+v&&!s.nbots&&s.nmode!=='ffa'&&s.nmode!=='duel')s.nbots=5});set('nvh',v=>s.nveh=+v);set('nbo',v=>{s.nbots=+v;if(!+v&&s.nmode!=='ffa'&&s.nmode!=='duel')s.nvs=1});set('ngl',v=>s.ngoal=+v);set('ndf',v=>s.diff=v);
  $('ncp').addEventListener('click',tick(async()=>{let ok=false;try{await navigator.clipboard.writeText(link());ok=true}catch(e){const r=document.createRange();r.selectNodeContents($('nurl'));const s=getSelection();s.removeAllRanges();s.addRange(r)}$('ncp').textContent=ok?'Skopiowano':'Zaznaczone';setTimeout(()=>$('ncp').textContent='Kopiuj link',1800)}));
  const cd=$('ncode'),jc=()=>{const c=cd.value.trim();if(c.length>3)N.byCode(c.split('#').pop())};$('ncj').addEventListener('click',tick(jc));cd.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){cd.blur();jc()}});
  // wejście z linku z kodem: od razu do meczu kolegi
  if(/^#[A-Z0-9]{5}$/i.test(location.hash)){const c=location.hash.slice(1);const w=setInterval(()=>{if(L.st==='off')clearInterval(w);if(L.st!=='on'||!L.rtc||g.state!=='menu')return;clearInterval(w);history.replaceState(null,'',location.pathname+location.search);N.open();N.byCode(c)},150)}
  const nk=$('nnick');nk.addEventListener('input',()=>N.nick(nk.value));nk.addEventListener('blur',()=>{nk.value=s.nick});nk.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')nk.blur()});
  N.view()}
