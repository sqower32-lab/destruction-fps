// HUD i menu.
import {thumb} from './skins.js';
import * as THREE from 'three';
import {WEAPONS,QUALITY,DIFF} from './config.js';
import {clamp,angDiff,esc,el} from './util.js';
import {ic,sil,fillIcons,coin} from './icons.js';
const $=el,_v=new THREE.Vector3();
export class UI{
  constructor(g){this.g=g;this.c={};this.subT=0;this.toT=0;this.hitT=0;
    $('dmg').innerHTML=Array.from({length:6},()=>'<i></i>').join('');$('marks').innerHTML=Array.from({length:16},()=>'<i></i>').join('');this.dm=[...$('dmg').children];this.mk=[...$('marks').children];this.sl=[];this.nm=Array.from({length:12},()=>{const e=document.createElement('i');$('nums').append(e);return{e,t:0,p:new THREE.Vector3()}});this.ni=0;
    fillIcons();$('hpi').innerHTML=ic('hp');$('eqf').insertAdjacentHTML('afterbegin',ic('frag'));$('eqc').insertAdjacentHTML('afterbegin',ic('chg'));$('eqb').innerHTML=ic('flash');$('eqs').innerHTML=ic('smk')}
  // liczby obrażeń nad trafionym; kolejne trafienia tego samego celu sumują się
  num(e,d,o){let n=this.nm.find(n=>n.k===e&&n.t>.35);if(!n){n=this.nm[this.ni=(this.ni+1)%12];n.k=e;n.v=0;n.sx=(Math.random()-.5)*.5}n.v+=d;n.t=.85;n.p.set(e.p.x+n.sx,e.p.y+e.hop+1.95,e.p.z);n.e.textContent=Math.round(n.v);n.e.className=e.hp<=0?'kill':o.part==='head'?'head':''}
  // licznik monet z bieżącej gry
  coins(n,sum){const e=$('wal');e.hidden=!sum;if(!sum)return;e.innerHTML=coin(sum)+(n?`<i>+${n}</i>`:'');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');if(n)this.g.audio.coin(n)}
  slots(b){$('slots').innerHTML=b.length>3?'':b.map((k,i)=>`<li data-w="${k}"><b>${i+1}</b>${sil(k)}</li>`).join('');this.many=b.length>3;this.sl=[...$('slots').children];this.c.cur=null}
  set(k,v){if(this.c[k]===v)return;this.c[k]=v;const e=$(k);if(e)e.textContent=v}
  show(id){for(const s of document.querySelectorAll('.scr'))s.hidden=s.id!==id;document.body.classList.toggle('play',id===null);document.body.classList.toggle('menu',id!==null)}
  toast(t){$('toast').textContent=t;$('toast').classList.add('on');this.toT=2.6}
  sub(t){$('sub').textContent='— '+t;$('sub').classList.add('on');this.subT=2.4}
  hit(kill,head){const e=$('hm');e.className='';void e.offsetWidth;e.className='on'+(kill?' kill':'')+(head?' head':'')}
  // odblokowany skin: karta z bronią w nowym kolorze, kolejne czekają na swoją kolej
  unlock(w,s,t,n,lv){(this.uq=this.uq||[]).push([w,s,t,n,lv]);if(!this.ub)this.nextUn()}
  nextUn(){const q=this.uq.shift(),e=$('unl');this.ub=!!q;if(!q){e.hidden=true;return}e.innerHTML=`<em><i class="sil" style="--w:url(${new URL(`assets/ui/${q[0]}.png`,document.baseURI).href})"></i></em><p><b>${q[4]?esc(q[4])+': '+esc(q[2]):'Skin odblokowany: '+esc(q[2])}</b><span>${esc(q[3])}</span></p>`;if(q[1])thumb(q[1]).then(v=>{if(v)e.querySelector('.sil').style.background=v[0]==='#'?v:v+' center/cover'}).catch(()=>{});e.hidden=false;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');this.g.audio.trick(2,false);clearTimeout(this.ut);this.ut=setTimeout(()=>this.nextUn(),3800)}
  banner(t,s=''){$('ban').innerHTML=`<b>${esc(t)}</b>${s?`<span>${esc(s)}</span>`:''}`;$('ban').classList.remove('on');void $('ban').offsetWidth;$('ban').classList.add('on')}
  // pasek pod celownikiem: postęp przeładowania albo ostrzeżenie o amunicji
  action(wp,a,d,lw){let t='',v=0,w=0;if(wp.st==='reload'&&!this.g.pl.veh){t='Przeładowanie';v=d.rtype==='mag'?clamp(wp.rt||0):a.mag/d.mag}else if(this.g.pl.alive&&!this.g.pl.veh&&wp.st==='idle'){if(!a.mag&&!a.res){t='Brak amunicji';w=1}else if(lw&&a.res>0&&wp.ads<.5){t=this.g.in.touch?'Przeładuj':'<kbd>R</kbd>Przeładuj';w=1}}const k=t+w;if(this.c.act!==k){this.c.act=k;const e=$('act');e.hidden=!t;$('actt').innerHTML=t;e.classList.toggle('warn',!!w)}if(v)$('actb').style.setProperty('--v',(v*100).toFixed(0)+'%')}
  // rzutowanie punktu na ekran, z przyklejeniem do krawędzi
  proj(p,el,edge){const c=this.g.rend.cam;_v.copy(p).project(c);const w=innerWidth,h=innerHeight;let x=(_v.x*.5+.5)*w,y=(-_v.y*.5+.5)*h;const beh=_v.z>1;if(beh||x<0||y<0||x>w||y>h){if(!edge){el.style.opacity=0;return false}let dx=x-w/2,dy=y-h/2;if(beh){dx=-dx;dy=-dy}const k=Math.min((w/2-38)/Math.abs(dx||1),(h/2-86)/Math.abs(dy||1));x=w/2+dx*k;y=h/2+dy*k}el.style.opacity=1;el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;return true}
  frame(dt){
    const g=this.g,wp=g.wp,pl=g.pl,d=wp.d,a=wp.a;this.set('mag',a.mag);this.set('res',wp.inf?'∞':a.res);this.set('wn',d.name);this.set('wk',d.kind);this.set('fr',wp.inf?'∞':wp.frag);this.set('ch',wp.inf?'∞':wp.chg);const hp=Math.ceil(pl.hp);this.set('hpn',hp);if(this.c.hpw!==hp){this.c.hpw=hp;$('hpb').style.width=hp+'%';$('hp').classList.toggle('low',hp<35)}
    if(this.c.cur!==wp.cur){this.c.cur=wp.cur;if(this.many){$('slots').innerHTML=`<li data-w="${wp.cur}">${sil(wp.cur)}</li>`;this.sl=[...$('slots').children]}this.sl.forEach(s=>s.classList.toggle('sel',s.dataset.w===wp.cur));document.querySelectorAll('[data-a=next]').forEach(e=>e.innerHTML=sil(wp.cur));this.c.pk=null}const lw=a.mag<=d.mag*.25;$('mag').classList.toggle('low',lw);
    // magazynek w kreskach, po jednej na nabój
    const pk=a.mag+'/'+d.mag;if(this.c.pk!==pk){this.c.pk=pk;const e=$('pips');e.style.setProperty('--n',Math.max(d.mag,a.mag));e.style.setProperty('--k',a.mag);e.style.setProperty('--gap',d.mag>45?'1px':d.mag>20?'2px':'4px');e.classList.toggle('low',lw)}if(this.c.eq!==wp.frag+'/'+wp.chg){this.c.eq=wp.frag+'/'+wp.chg;$('eqf').classList.toggle('z',!wp.frag);$('eqc').classList.toggle('z',!wp.chg)}{const q=wp.nk+wp.flash+wp.smk;if(this.c.nq!==q){this.c.nq=q;$('eqb').classList.toggle('z',!wp.flash);$('eqs').classList.toggle('z',!wp.smk);for(const[i,k]of[['eqf','frag'],['eqb','flash'],['eqs','smk']])$(i).classList.toggle('sel',wp.nk===k);document.querySelectorAll('#touch [data-a=grenade]').forEach(b=>b.innerHTML=ic(wp.nk))}}this.action(wp,a,d,lw);
    const st_=Math.round(pl.stam*50);if(this.c.stm!==st_){this.c.stm=st_;$('stb').style.width=st_*2+'%';$('stb').parentElement.classList.toggle('on',st_<50)}if(this.c.stx!==pl.stX){this.c.stx=pl.stX;$('stb').parentElement.classList.toggle('x',!!pl.stX)}
    const ar_=Math.ceil(pl.armor||0);if(this.c.arm!==ar_){this.c.arm=ar_;$('arb').style.width=ar_/.75+'%';$('arb').parentElement.hidden=!ar_}const sc_=wp.scoped?wp.d.scope:0;if(sc_){const b=Math.round(wp.br*100),q=wp.brX?2:wp.brOn?1:0;if(this.c.br!==b){this.c.br=b;$('brb').style.width=b+'%'}if(this.c.brq!==q){this.c.brq=q;$('brt').textContent=q===2?'Łapiesz oddech':q?'Wstrzymujesz oddech':'Wstrzymaj oddech';$('breath').dataset.q=q;document.querySelector('[data-a=breath]').classList.toggle('sel',q===1)}}if(this.c.sc!==sc_){this.c.sc=sc_;$('scope').hidden=!wp.scoped;$('scope').classList.toggle('x3',wp.d.scope===3);document.body.classList.toggle('scoped',!!sc_)}
    // celownik odzwierciedla rozrzut
    const mv=clamp(Math.hypot(pl.v.x,pl.v.z)/6),sp=wp.hip(),px=Math.tan(sp)/Math.tan(g.rend.cam.fov*Math.PI/360)*innerHeight/2,x=$('xh');x.style.setProperty('--g',clamp(px,3,90).toFixed(1)+'px');x.style.opacity=pl.veh?(pl.veh.d.gun==='boost'||!g.veh.guns(pl.veh,pl.seat).length?0:.85):g.set.cross&&pl.alive?1-clamp(wp.ads*2)-wp.spr*.7:0;if(pl.veh){x.style.setProperty('--g','9px');g.veh.hud()}else $('vaim').style.opacity=0;this.marker(g,pl);
    // kierunek obrażeń
    this.dm.forEach((e,i)=>{const q=pl.dirs[i];if(!q){e.style.opacity=0;return}const an=Math.atan2(-(q.x-pl.p.x),-(q.z-pl.p.z));e.style.opacity=clamp(q.t);e.style.transform=`rotate(${(-angDiff(pl.yaw,an)*180/Math.PI).toFixed(1)}deg)`});
    if(this.subT>0&&(this.subT-=dt)<=0)$('sub').classList.remove('on');if(this.toT>0&&(this.toT-=dt)<=0)$('toast').classList.remove('on');
    // cel misji
    const o=g.target();const om=$('om');if(o){_p.set(o.x,o.y+1.3,o.z);this.proj(_p,om,true);this.set('omd',Math.round(_p.distanceTo(pl.eye))+' m')}else om.style.opacity=0;
    for(const n of this.nm)if(n.t>0){n.t-=dt;n.p.y+=dt*.7;if(n.t<=0||!this.proj(n.p,n.e,false))n.e.style.opacity=0;else n.e.style.opacity=clamp(n.t*3)}
    let k=0;const ar=g.arena,du=!!ar?.md?.duel;for(const e of g.ai.list.length>24?g.ai.list.slice().sort((a,b)=>a.p.distanceToSquared(pl.p)-b.p.distanceToSquared(pl.p)):g.ai.list){if(k>=16)break;if(e.veh)e.hop=1.1;const al=e.team===g.pl.team,fr=e.net&&e.prof.hu&&!du;if(e.alive&&(al||fr&&e.on&&_p.copy(e.p).setY(e.p.y+1.2).sub(pl.eye).normalize().dot(pl.fwd)>.995||ar?.radar>0||!du&&wp.pk.track&&e.p.distanceToSquared(pl.p)<196||g.set.marks&&e.aw>=1&&(ar?e.on&&g.w.time-e.shotT<2:e.lost<3))){_p.set(e.p.x,e.p.y+e.hop+2.05,e.p.z);if(this.proj(_p,this.mk[k],false)){const m=this.mk[k],n=fr?e.name:'';m.className=al?'al':'';if(m.dataset.n!==n)m.dataset.n=n;k++}}}for(;k<16;k++)this.mk[k].style.opacity=0;ar?.md?.hud();g.sec?.hud();g.ev?.hud();
    g.dev.hud();
    // podpowiedź interakcji
    this.pt=(this.pt||0)-dt;if(this.pt<=0){this.pt=.15;const h=pl.veh||g.dev.ctl?null:g.w.ray(pl.eye,pl.fwd,2.1),nv=g.dev.ctl?null:g.veh.near(),dh=g.dev.ctl?null:ar?.md?.hint()||g.sec?.hint()||g.dev.hint();let t='';if(dh)t=dh.t;else if(nv&&!(h?.data.t==='p'&&h.data.p.door))t=g.veh.hint(nv);else if(h?.data.t==='p'){const p=h.data.p;if(p.door&&!p.door.broken)t=Math.abs(p.door.to)>.2?'zamknij drzwi':'otwórz drzwi';else if(p.m==='wood'||p.m==='drywall')t='wyłam';else if(wp.chg>0)t='X'}let gh=0;if(!t||t==='X'||t==='wyłam'){const q=g.gr.hint();if(q){t=q;gh=1}}this.hint=t;const e=$('hint');e.hidden=!t;e.classList.toggle('v',!!nv||!!dh);this.tb=this.tb||document.querySelector('#touch [data-a=bash]');this.tb.classList.toggle('hot',!!nv||!!dh?.k||!!gh);if(t)e.innerHTML=t==='X'?(g.in.touch?'Ładunek na ścianę':'<kbd>X</kbd>Załóż ładunek'):(g.in.touch||dh&&!dh.k?'':'<kbd>F</kbd>')+t[0].toUpperCase()+t.slice(1)}
    if(g.set.fps){this.ft=(this.ft||0)+dt;this.fn=(this.fn||0)+1;if(this.ft>.5){this.set('fpsc',Math.round(this.fn/this.ft)+' FPS · '+Math.round(g.rend.dyn*100)+'% · '+g.rend.r.info.render.calls+' DC · '+g.w.debris.live.length+' odł.');this.ft=this.fn=0}}}
  // najbliższy wolny pojazd: ikona nad dachem, dopóki gracz idzie pieszo
  marker(g,pl){const e=$('vmk');let b=null,bd=34;if(pl.alive&&!pl.veh)for(const v of g.veh.list){if(v.team!==2&&(!g.veh.can(v)||v.crew.every(Boolean))||v.dead||v.gone)continue;const d=v.p.distanceTo(pl.p);if(d<bd&&d>2.6){bd=d;b=v}}if(!b){e.style.opacity=0;return}if(this.c.vmk!==b.k){this.c.vmk=b.k;$('vmi').innerHTML=ic(b.k)}_p.set(b.p.x,b.p.y+b.h+.55,b.p.z);if(this.proj(_p,e,false)){this.set('vmd',Math.round(bd)+' m');e.style.opacity=bd>26?(34-bd)/8*.9:.9}}
  obj(list){$('obj').innerHTML=list.map(o=>`<li class="${o.done?'done':''}">${esc(o.t)}</li>`).join('')}
}
const _p=new THREE.Vector3();
// Ustawienia: opis pól -> kontrolki
export function buildSettings(g){
  const S=g.set,row=(id,l,c)=>`<label class="row" for="s_${id}"><span>${l}</span>${c}</label>`,rg=(id,l,a,b,s,f)=>row(id,l,`<span class="rg"><input type="range" id="s_${id}" min="${a}" max="${b}" step="${s}" value="${S[id]}"><output id="s_${id}_o">${f(S[id])}</output></span>`),ck=(id,l)=>row(id,l,`<input type="checkbox" class="sw" id="s_${id}" ${S[id]?'checked':''}>`);
  const pc=v=>Math.round(v*100)+'%',F={sens:v=>(+v).toFixed(2),fov:v=>v+'°',master:pc,fx:pc,amb:pc,music:pc};
  $('setb').innerHTML=`<fieldset><legend>Szczegóły obrazu</legend>${row('q','Dokładny profil',`<select id="s_q">${Object.entries(QUALITY).map(([k,v])=>`<option value="${k}" ${k===S.q?'selected':''}>${v.label}</option>`).join('')}</select>`)}${rg('fov','Pole widzenia',60,95,1,F.fov)}${ck('mb','Rozmycie ruchu')}${ck('dof','Głębia ostrości przy celowaniu')}${ck('adapt','Dynamiczna rozdzielczość')}${ck('fps','Licznik wydajności')}</fieldset>
  <fieldset><legend>Dźwięk</legend>${rg('master','Głośność ogólna',0,1,.05,pc)}${rg('fx','Efekty',0,1,.05,pc)}${rg('amb','Otoczenie',0,1,.05,pc)}${rg('music','Muzyka w meczu',0,1,.05,pc)}${ck('horn','Klakson za trudne triki')}</fieldset>
  <fieldset><legend>Sterowanie</legend>${rg('sens','Czułość',.2,3,.05,F.sens)}${ck('autosprint','Sprint włącza się sam')}${ck('invert','Odwrócona oś Y')}${ck('toggleAds','Celowanie przełączane (mysz)')}${ck('holdCrouch','Kucanie po przytrzymaniu (klawiatura)')}${ck('assist','Wspomaganie celowania (dotyk)')}${ck('auto','Automatyczny strzał (dotyk)')}</fieldset>
  <fieldset><legend>Interfejs</legend>${ck('cross','Celownik')}${ck('nums','Liczby obrażeń')}${ck('marks','Znaczniki przeciwników')}${ck('bobbing','Kołysanie kamery')}${ck('shake','Wstrząsy kamery')}${ck('replay','Powtórka najlepszej akcji po meczu')}</fieldset>`;
  $('setb').addEventListener('input',e=>{const t=e.target,k=t.id.slice(2);if(!(k in S))return;S[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;const o=$('s_'+k+'_o');if(o)o.textContent=F[k](S[k]);g.applySettings(k)});
}
