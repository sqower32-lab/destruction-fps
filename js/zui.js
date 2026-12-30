// Ekran Apokalipsy: numer fali, punkty, zastrzyki, wzmocnienia, drużyna, pasek bossa, tajna misja, znaczniki.
import * as THREE from 'three';
import {PERK,POW} from './zstuff.js';
import {clamp,esc} from './util.js';
import {Known} from './zznacz.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),_p=V();
const svg=(d,c)=>`<svg viewBox="0 0 24 24"${c?` style="fill:${c}"`:''}><path d="${d}"/></svg>`;
const PIC={mag:'M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z',czacha:'M12 2a9 9 0 0 1 9 9c0 3-1.500 5-3 6v4h-3v-2h-1.500v2h-3v-2H9v2H6v-4c-1.500-1-3-3-3-6a9 9 0 0 1 9-9zM8.500 9.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',x2:'M3 6l5 6-5 6h3.500L10 14l3.500 4H17l-5-6 5-6h-3.500L10 10 6.500 6zM18 6h4v2l-2 2h2v2h-4v-2l2-2h-2z',bomba:'M12 1l2.500 7L21 5l-3 6.500 6 2.500-6.500 1.500L20 22l-6-3.500L12 24l-2-5.500L4 22l2.500-6.500L0 14l6-2.500L3 5l6.500 3z',mlot:'M3 7l5-4h6l3 3-3 3-2-2-2 2 9 9-3 3-9-9-2 2z',mina:'M2 15h20l-2.200 6H4.200zM6.500 10.500h11V13.500h-11zM10 7.500h4v2h-4zM11 .500h2V5h-2zM4.200 3.400l1.500-1.300 2.700 3.100-1.500 1.300zM19.800 3.400l-1.500-1.300-2.700 3.100 1.500 1.300z'};
const roman=n=>n;
export class ZUI{
  constructor(Z){this.Z=Z;this.g=Z.g;this.c={};const e=this.e=document.createElement('div');e.id='zh';e.innerHTML=`<div id="zwv"><small>Fala</small><b>0</b><span></span></div><div id="zbs" hidden></div><div id="zpt"><b>0</b><i></i></div><ul id="zpk"></ul><ul id="zpw"></ul><div id="zbg"><span></span><b></b><p></p></div><div id="zus" hidden><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" pathLength="100"/></svg><span></span></div><div id="zwr"></div><div id="zmn">${svg(PIC.mina)}<b>0</b><small>Miny${this.g.in.touch?'':' ('+this.g.in.keys.nm('KeyT')+')'}</small></div>`;$('hud').append(e);this.wv=$('zwv');this.pt=$('zpt').firstChild;this.pl=$('zpt').lastChild;
    const l=this.l=document.createElement('div');l.id='zlf';l.innerHTML='<div id="ztm"></div><div id="zqs" hidden></div>';$('left').append(l);this.tm=l.firstChild;this.qs=l.lastChild;const m=this.m=document.createElement('div');m.id='zmk';m.innerHTML=Array.from({length:14},()=>'<div><i></i><span></span></div>').join('');$('hud').prepend(m);this.mk=[...m.children];this.perks();
    document.querySelectorAll('#touch [data-a=streak]').forEach(b=>{b.hidden=false;b.innerHTML=svg(PIC.mina)});if(Z.sq<2)this.tm.hidden=true;this.kn=Z.inf||Z.inf0?null:new Known(this)}
  end(){this.kn?.end();this.e.remove();this.l.remove();this.m.remove()}
  // przyrost punktów wyskakuje obok licznika
  pts(n){if(!n)return;const t=performance.now();if(this.lp&&t-this.lp.t<180&&n>0&&this.lp.n>0){this.lp.n+=n;this.lp.e.textContent='+'+this.lp.n;return}const e=document.createElement('u');e.textContent=(n>0?'+':'')+n;if(n<0)e.className='m';e.style.setProperty('--y',(Math.random()*2-1).toFixed(2));this.pl.append(e);this.lp={e,n,t};setTimeout(()=>e.remove(),900);while(this.pl.children.length>7)this.pl.firstChild.remove()}
  // komunikat nowej fali: ciemny pas przez cały ekran i wielki numer
  wave(n,s){const e=$('zbg');e.innerHTML=`<span>Fala</span><b>${n}</b><p>${esc(s||'')}</p>`;e.className='';void e.offsetWidth;e.className='on'}
  big(t,k){const e=document.createElement('div');e.className='zpu';e.innerHTML=`${svg(PIC[k]||PIC.mag)}<b>${esc(t)}</b>`;this.e.append(e);setTimeout(()=>e.remove(),2600)}
  warn(t){const e=$('zwr');if(this.c.wr===t&&performance.now()-this.wrT<900){this.wrT=performance.now();return}this.c.wr=t;this.wrT=performance.now();e.textContent=t;e.className='';void e.offsetWidth;e.className='on'}
  perks(nw){$('zpk').innerHTML=this.Z.perks.map(k=>`<li style="--c:${PERK[k].c}" class="${k===nw?'new':''}" title="${esc(PERK[k].t)}">${svg(PERK[k].ic)}</li>`).join('')}
  quest(Q){const e=this.qs;e.hidden=!Q?.known||!Q.s;if(e.hidden)return;const s=Q.s;e.innerHTML=`<b>${esc(Q.D.t)}</b><span>${esc(s.t)}${Q.n>1&&s.k!=='gens'?` <em>${Q.c}/${Q.n}</em>`:s.k==='gens'?` <em>${this.Z.S.gens}/${this.Z.S.gn}</em>`:''}</span>`}
  // finał misji zastępuje jej opis: co robić, ile jeszcze i pasek postępu
  final(F){const q=F.text(),k=q?q.join('|'):'';if(this.c.fz===k)return;this.c.fz=k;const e=this.qs;e.hidden=!q;if(q)e.innerHTML=`<b>${esc(q[0])}</b><span>${esc(q[1])}${q[2]?` <em>${esc(q[2])}</em>`:''}</span>${F.on&&F.D.k!=='baza'&&F.ph===2?`<i class="zfb${F.D.k==='reaktor'?F.v>65?' z':'':F.D.k!=='pociag'&&F.v<35?' z':''}" style="--v:${Math.round(F.v)}%"></i>`:''}`}
  set(k,v,f){if(this.c[k]===v)return;this.c[k]=v;f(v)}
  mark(i,p,d,c,t,op=1){const e=this.mk[i];if(!e)return i;if(this.g.ui.proj(p,e,true)){const k=d+c;if(e.dataset.k!==k){e.dataset.k=k;e.firstChild.innerHTML=svg(d,c)}if(e.dataset.t!==t){e.dataset.t=t;e.lastChild.textContent=t}e.style.opacity=op}return i+1}
  frame(){const Z=this.Z,g=this.g,y=Z.you,pl=g.pl,X=Z.exit;this.kn?.frame();this.set('w',Z.wvn??Z.wave,v=>{this.wv.children[1].textContent=v||'–'});
    const s=Z.wvs?Z.wvs():X.on?X.st==='call'?`Śmigłowiec za ${Math.ceil(X.t)} s`:X.st==='land'?`W kręgu ${X.inn||0} z ${X.of||1}, odlot za ${Math.max(0,Math.ceil(X.t))} s`:'Odlot':Z.st_==='break'?`Następna za ${Math.max(0,Math.ceil(Z.bt))} s`:Z.left?`Zostało ${Z.left}`:'';this.set('s',s,v=>this.wv.children[2].textContent=v);this.set('br',X.on?'ex':Z.st_,v=>this.wv.className=v);
    this.set('p',y.pts,v=>this.pt.textContent=v);this.set('mn',Z.mines,v=>{$('zmn').querySelector('b').textContent=v;$('zmn').classList.toggle('z',!v)});
    const pw=[['x2',Z.x2],['czacha',Z.czT],...(Z.pots?.()||[])].filter(q=>q[1]>0).map(q=>[q[0],Math.ceil(q[1]),q[2],q[3]]);this.set('pw',pw.map(q=>q[0]+q[1]).join(),()=>{$('zpw').innerHTML=pw.map(([k,t,d,c])=>`<li class="${t<6?'end':''}"${c?` style="color:${c}"`:''}>${svg(d||PIC[k],c)}<b>${t}</b></li>`).join('')});
    // boss
    const B=Z.boss.list,bs=$('zbs');this.set('bn',B.map(z=>z.id+':'+z.fz).join(),()=>{bs.hidden=!B.length;bs.innerHTML=B.map(z=>`<div><b>${esc(z.name)}</b><i></i></div>`).join('')});B.forEach((z,i)=>{const e=bs.children[i]?.lastChild,v=(clamp(z.hp/z.max)*100).toFixed(1);if(e&&e.dataset.v!==v){e.dataset.v=v;e.style.setProperty('--v',v+'%')}});
    // zajęte ręce
    const u=Z.use||Z.lift(),ue=$('zus');if(ue.hidden!==!u)ue.hidden=!u;if(u){ue.firstChild.lastChild.style.strokeDashoffset=100-u.v*100;ue.classList.toggle('lift',!!u.pas);if(u.pas)ue.style.setProperty('--v',(u.v*100).toFixed(1)+'%');this.set('un',u.n||'',v=>ue.lastChild.textContent=v)}
    if(Z.quest?.known&&Z.quest.s?.k==='gens')this.set('qg',Z.S.gens,()=>this.quest(Z.quest));
    if(!Z.inf&&(this.tt=(this.tt||0)-1)<=0){this.tt=9;if(Z.sq>1){const h=Z.all.map(b=>{const hp=b.me?pl.hp/Z.maxHp:b.e?.alive?b.e.hp/b.e.max:0;return`<div class="${b.alive?b.dn?'d':'':'x'}"><span>${esc(b.name)}</span><small>${b.pts}</small><i style="--v:${b.alive?b.dn?(b.bl/45*100).toFixed(0):(clamp(hp)*100).toFixed(0):0}%"></i></div>`}).join('');this.set('tm',h,v=>this.tm.innerHTML=v)}}
    // znaczniki: koledzy, ranni, lądowisko, ostatnie zombie, wzmocnienia, cel misji
    let i=0;
    // w Zarażeniu zawsze widać najbliższy regał z zaopatrzeniem
    if(Z.inf&&!Z.you.inf&&pl.alive){let q=null,bd=70;for(const o of Z.S.L)if(o.k==='shop'){const l=o.p.distanceTo(pl.eye);if(l<bd){bd=l;q=o}}if(q&&bd>3.5&&i<14){_p.copy(q.p);_p.y+=1.35;i=this.mark(i,_p,PIC.mag,'#8dff9a',Math.round(bd)+' m',.8)}}
    // rannemu ocalałemu ekran pokazuje automat z Regeneracją
    if(Z.inf&&!Z.you.inf&&pl.alive&&pl.hp<Z.maxHp*.7&&!Z.perks.includes('reg')&&i<14){const o=Z.S.L.find(o=>o.id==='reg');if(o){const l=o.p.distanceTo(pl.eye);if(l>3.5){_p.copy(o.p);_p.y+=1.1;i=this.mark(i,_p,PERK.reg.ic,PERK.reg.c,Math.round(l)+' m',.85)}}}
    const DN='M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',PT='M12 20L4 6h16z',FL='M5 2h2v20H5zM8 3h12l-4 5 4 5H8z';const EN=Z.inf&&Z.you.inf;for(const b of Z.bots)if(b.e?.alive&&i<12){if(Z.inf&&!!b.inf!==!!EN||EN&&b.inf){if(!EN||b.inf)continue;_p.set(b.e.p.x,b.e.p.y+2.15,b.e.p.z);const l=_p.distanceTo(pl.eye);if(l<70)i=this.mark(i,_p,PIC.czacha,'#ff8a6a',Math.round(l)+' m',.85);continue}_p.set(b.e.p.x,b.e.p.y+(b.dn?1.1:2.15),b.e.p.z);const d=_p.distanceTo(pl.eye);if(b.dn)i=this.mark(i,_p,DN,'#ff5a45',`${b.name} ${Math.round(d)} m`);else if(d<40)i=this.mark(i,_p,PT,'#5bb8ff',d<14?b.name:'',.85)}
    if(X.on&&X.st!=='go'){_p.copy(X.lz);_p.y+=2.4;i=this.mark(i,_p,FL,'#5dffa8',Math.round(_p.distanceTo(pl.eye))+' m')}
    for(const d of Z.S.drops)if(i<14){_p.copy(d.g.position);_p.y+=.7;const l=_p.distanceTo(pl.eye);if(l>4)i=this.mark(i,_p,PIC[d.k],'#8dff9a',Math.round(l)+' m')}
    if(Z.st_==='run'&&!X.on&&Z.left>0&&Z.left<=2)for(const z of Z.H.L)if(z.alive&&i<14){_p.set(z.p.x,z.p.y+2.1*z.sc,z.p.z);const l=_p.distanceTo(pl.eye);if(l>9)i=this.mark(i,_p,PIC.czacha,'#ff8a6a',Math.round(l)+' m',.8)}
    if(Z.fz?.ph){this.final(Z.fz);for(const q of Z.fz.marks())if(i<14){_p.copy(q);_p.y+=1.6;const l=_p.distanceTo(pl.eye);if(l>3.5)i=this.mark(i,_p,FL,'#5dffa8',Math.round(l)+' m')}}
    const Q=Z.quest;if(Q?.known&&Q.s&&(Q.s.k==='use'||Q.s.k==='soul')&&Q.close){const a=Q.s.at;_p.set(a[0],a[1]+(Q.s.k==='soul'?2.2:.7),a[2]);const l=_p.distanceTo(pl.eye);if(l>5&&i<14)i=this.mark(i,_p,'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z','#d6a2ff',Math.round(l)+' m',.8)}
    if(Z.x)i=Z.x.marks(i,this);
    for(;i<14;i++)if(this.mk[i].style.opacity!=='0')this.mk[i].style.opacity=0}
}
