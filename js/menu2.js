// Nowe menu startowe: na starcie tylko tryb, mapa i zasady wybranej gry, a każdy wybór ma własny ekran.
// Stare przyciski zostają w dokumencie i dalej robią całą robotę; klasa m2 na body decyduje, który układ widać, więc w Ustawieniach można wrócić do poprzedniego menu.
const $=i=>document.getElementById(i),art=k=>`--m:url(${new URL(`assets/ui/map_${k}.jpg`,document.baseURI).href})`;
// grupy trybów: [nagłówek, [[klucz, jedno zdanie, zdjęcie]]]
const GR=[['Z drużyną',[['team','Niebiescy kontra czerwoni','osiedle'],['dom','Trzymaj punkty A, B i C','port'],['bomb','Podłóż albo rozbrój, rundy i sklep','medyna'],['tags','Punkt dopiero za zebrany znaczek','browar']]],
['Wielkie bitwy',[['br','Skok z samolotu, wygrywa ostatni żywy','dzungla'],['des','Barki, plaża i cztery sektory','desant'],['conq','Flagi, bilety i pojazdy','lotnisko'],['chaos','Co chwilę losuje się nowe zdarzenie','atom']]],
['Zombie, fale i trening',[['zom','Punkty, zastrzyki, bossowie i ewakuacja','zmiasto'],['waves','Odeprzyj coraz mocniejsze oddziały','baza'],['sandbox','Trening bez przeciwników','kompleks']]],
['Bez drużyny',[['ffa','Każdy bot to wróg','metro'],['duel','Pojedynki na małych arenach','ksiezyc'],['snip','Tylko karabiny snajperskie','klasztor'],['pist','Tylko pistolet i rewolwer','kopalnia'],['gg','Zabójstwo daje następną broń, ostatnia to nóż','port']]]];
const PIC=Object.fromEntries(GR.flatMap(g=>g[1]).map(q=>[q[0],q[2]])),TIT={tryb:'Tryb',mapa:'Mapa',zasady:'Zasady'};
export class Menu2{
  constructor(g){this.g=g;this.m=$('menu');const c=this.c=this.m.querySelector('.col');
    const add=(h,at)=>{const t=document.createElement('template');t.innerHTML=h.trim();const e=t.content.firstChild;c.insertBefore(e,at);return e};
    add(`<div id="m2s" class="m2_"><button data-m2="home"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>Wróć</button><h2></h2></div>`,c.children[1]);
    add(`<div id="m2h" class="m2_"><button id="m2mode" data-m2="tryb"><strong></strong><span class="m2x">Zmień tryb</span></button><p id="m2d"></p><button id="m2map" data-m2="mapa"><strong></strong><span class="m2x">Zmień mapę</span></button><button id="m2rul" data-m2="zasady"><b>Zasady</b><span></span><span class="m2x">Zmień</span></button></div>`,$('bk').nextSibling);
    add(`<div id="m2t" class="m2_">${GR.map(([t,l])=>`<section class="m2g"><h3>${t}</h3><div>${l.map(([k,d,p])=>`<button data-m2k="${k}" style="${art(p)}"><strong>${c.querySelector(`[data-mode=${k}]`).textContent}</strong><small>${d}</small></button>`).join('')}</div></section>`).join('')}</div>`,$('m2h').nextSibling);
    this.m.addEventListener('click',e=>{const b=e.target.closest('[data-m2],[data-m2k]');if(b){if(b.dataset.m2)this.tick(),this.go(b.dataset.m2);else{c.querySelector(`[data-mode=${b.dataset.m2k}]`).click();this.go('home')}return}
      // wybrana mapa od razu wraca na start
      if(this.s==='mapa'&&e.target.closest('[data-map],[data-zmap]'))this.go('home')});
    addEventListener('keydown',e=>{if(e.key==='Escape'&&!this.m.hidden&&this.on&&this.s!=='home'){e.preventDefault();e.stopPropagation();this.go('home')}},true);
    const r=document.createElement('div');r.className='seg';r.id='m2set';r.setAttribute('role','group');r.setAttribute('aria-label','Menu startowe');r.innerHTML='<button data-m2v="0">Stare menu</button><button data-m2v="1">Nowe menu</button>';$('setb').after(r);
    r.addEventListener('click',e=>{const b=e.target.closest('[data-m2v]');if(!b)return;this.tick();g.set.newmenu=b.dataset.m2v==='1';g.save();this.use()});c.querySelector('.duo').style.setProperty('--lp',JSON.stringify($('diffs').getAttribute('aria-label')));this.go('home');this.use()}
  get on(){return!!this.g.set.newmenu}
  tick(){this.g.audio.start?.();this.g.audio.uiTick?.()}
  // karnet stoi w nowym układzie nad uzbrojeniem, w starym wraca na swoje miejsce
  use(){document.body.classList.toggle('m2',this.on);const k=$('bkar'),w=this.m.querySelector('.kitw');if(this.on)w.prepend(k);else this.m.insertBefore(k,$('licz'));document.querySelectorAll('[data-m2v]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.m2v==='1')===this.on));this.draw()}
  go(s){const was=this.s;this.s=s;this.m.dataset.s=s;this.m.scrollTop=0;if(s!=='home')$('m2s').lastChild.textContent=TIT[s];this.draw();
    if(was&&was!==s&&!this.g.in?.touch)(s==='home'?this.m.querySelector(`#m2h [data-m2=${was}]`):$('m2s').firstChild)?.focus({preventScroll:true})}
  draw(){const c=this.c,md=this.g.set.mode,tx=c.querySelector(`[data-mode=${md}]`)?.textContent||'',e=$('m2mode').firstChild,L=Math.max(...tx.split(' ').map(w=>w.length));if(!e)return;e.textContent=tx;
    // najdłuższe słowo ma się zmieścić w kolumnie
    const W=c.clientWidth||Math.min(540,innerWidth*.44),low=innerHeight<=660;e.style.setProperty('--fs',Math.round(Math.min(low?58:innerWidth<=700?60:innerWidth<=1180?72:112,W/(L*.50))));
    const d=$('mdesc').textContent,i=d.search(/[.!?] [A-ZĄĆĘŁŃÓŚŹŻ]/),sh=md==='zom'||this.g.rk?.want?'':$('m2t').querySelector(`[data-m2k=${md}] small`)?.textContent;$('m2d').textContent=sh?sh+'.':i>30?d.slice(0,i+1):d;
    const pick=!$('maps').hidden||!$('zmaps').hidden,q=$('m2map'),on=!$('maps').hidden?c.querySelector('#maps [aria-pressed=true]:not([hidden])'):!$('zmaps').hidden?c.querySelector('#zmaps [aria-pressed=true]:not([hidden])'):null,own=on&&(on.dataset.map||on.dataset.zmap),rk=this.g.rk?.want;
    q.style=art(own||PIC[md]);q.disabled=!pick;q.firstChild.textContent=own?(on.querySelector('span')||on).textContent.trim():rk&&md!=='br'?'Losowa mapa':md==='br'?'Wyspa 512 na 512 m':md==='duel'?'Pięć aren':'';
    const S=[];for(const k of['rks','zmos','bsizes','dsizes','brts','zsqs','sizes','goals','diffs','tods']){const s=$(k);if(!s||s.hidden||s.parentElement.hidden)continue;const b=s.querySelector('[aria-pressed=true]:not([hidden])');if(b?.textContent.trim())S.push(k==='tods'?b.dataset.tod==='zmiana'?'zmienna pora dnia':b.textContent.toLowerCase():k==='diffs'?'poziom: '+b.textContent.toLowerCase():S.length?b.textContent[0].toLowerCase()+b.textContent.slice(1):b.textContent)}
    $('m2rul').children[1].textContent=S.join(', ');for(const b of $('m2t').querySelectorAll('[data-m2k]'))b.setAttribute('aria-pressed',b.dataset.m2k===md)}
}
