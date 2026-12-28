// Drop po meczu: trzy wylosowane osoby dostają monety, skrzynkę albo skin. Szanse są jawne i widać je pod kartami.
// We wspólnej grze losowanie wychodzi z ustawień meczu, więc wszyscy widzą te same trzy osoby i te same rzeczy.
import {POOL,RAR,skin} from './skins.js';
import {BOXES,one,STP,pickW} from './vault.js';
import {isKnife,KNIVES} from './noze.js';
import {ic,coin} from './icons.js';
import {fill} from './loadout.js';
import {rng} from './util.js';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// co wypada i jak często, w procentach; suma daje 100
export const TAB=[['ul',.01],['le',.1],['ep',1],['gold',1],['rz',7],['steel',9],['charm',15],['zw',16],['coin',20.89],['wood',30]];
const pickR=(R,l)=>l[Math.min(l.length-1,R()*l.length|0)],hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
export function item(R){let x=R()*100,k='wood';for(const[q,p]of TAB)if((x-=p)<0){k=q;break}const r=RAR.findIndex(q=>q.k===k);if(r>=0){const id=pickR(R,POOL[r]);const wp=one(id)?pickW(R):undefined;return{k,r,id,wp,stt:wp&&R()*100<STP?1:0}}if(k==='coin')return{k,r:0,n:Math.round((60+R()*R()*340)/10)*10};return{k,r:{wood:0,charm:1,steel:1,gold:3}[k]}}
export function roll(g,a,win){if(g.pm==='sandbox'||(g.stat?.t||0)<60)return null;const N=g.net?.on||g.net?.cfg?g.net:null,cfg=N?.cfg&&a?.nt?N.cfg:null,R=cfg?rng(hash(JSON.stringify(cfg))):Math.random,me=a?.you||{me:1,name:'Ty'},mix=l=>{const o=l.slice();for(let i=o.length-1;i>0;i--){const j=R()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}return o};let L;
  if(!a){if(!win)return null;L=[me]}
  else if(cfg){const id=b=>b.me?N.pid:b.pid??999,all=[me,...a.bots].filter(b=>id(b)<200).sort((x,y)=>id(x)-id(y)),hu=all.filter(b=>b.me||b.hu);L=[...mix(hu),...mix(all.filter(b=>!hu.includes(b)))].slice(0,3)}
  else{const T=a.bots.filter(b=>(b.team??1)===(me.team??0)),al=win?T.length>1?T:a.bots:a.bots;L=win?[me,...mix(al).slice(0,2)]:mix([...mix(a.bots).slice(0,3),...(Math.random()<.25?[me]:[])]).slice(-3);if(!L.length)return null}
  return L.map(b=>({me:!!b.me,name:b.me?'Ty':b.name,...item(R)}))}
// moja część trafia do sejfu; powtórka skina zamienia się w monety
function give(g,i){const V=g.vault,v=V.v,b=BOXES.findIndex(q=>q.k===i.k);if(b>=0)v.box[b]++;else if(i.k==='coin')v.coin+=i.n;else if(i.wp?V.has(i.id,i.wp):V.all(i.id)){i.dup=RAR[i.r].dup;v.coin+=i.dup}else v.own.push(i.wp?i.id+'@'+i.wp:i.id);if(i.stt&&i.id&&!v.st[i.id+'@'+i.wp])v.st[i.id+'@'+i.wp]={n:0,on:1};g.save()}
export function show(g,L){let e=$('drop');if(!e){e=document.createElement('div');e.id='drop';$('stats').after(e)}clearTimeout(e.t_);e.hidden=!L;if(!L)return;const m=L.find(i=>i.me);if(m)give(g,m);
  const txt=i=>i.k==='coin'?coin(i.n):i.id?esc(skin(i.id).t):`Skrzynka ${BOXES.find(b=>b.k===i.k).t.toLowerCase()}`,sub=i=>i.dup?`Masz już, w zamian ${coin(i.dup)}`:i.id?`${RAR[i.r].t} ${isKnife(i.wp)?`nóż „${KNIVES[i.wp].t}”`:'skin'}${i.stt?', StatTrak':''}`:i.k==='coin'?'Monety':'Do rozbicia w menu',pc=v=>String(v).replace('.',',')+'%',ch=k=>TAB.find(q=>q[0]===k)[1],box=TAB.filter(([k])=>BOXES.some(b=>b.k===k)).reduce((s,[,p])=>s+p,0);
  e.innerHTML=`<h3>Drop po meczu</h3><ul>${L.map(i=>`<li class="${i.me?'me ':''}r${i.r}" style="--r:${RAR[i.r].c}"><i ${i.id?`data-s="${i.id}"`:''}>${i.id?'':ic(i.k)}</i><b>${esc(i.name)}</b><strong>${txt(i)}</strong><small>${sub(i)}</small></li>`).join('')}</ul><p>Szanse: ultralegendarny skin ${pc(ch('ul'))}, legendarny ${pc(ch('le'))}, epicki ${pc(ch('ep'))}, rzadki ${pc(ch('rz'))}, zwykły ${pc(ch('zw'))}, skrzynka ${pc(box)}, monety ${pc(ch('coin'))}</p>`;
  for(const q of e.querySelectorAll('[data-s]'))fill(q,q.dataset.s);const C=[...e.querySelectorAll('li')];let n=0;const next=()=>{if(e.hidden||n>=C.length)return;const i=L[n];C[n].classList.add('on');g.audio?.chime?.(i.r>1?1:0);if(i.me&&g.state==='end'){$('low').innerHTML=`Masz teraz ${coin(g.vault.v.coin)}`;$('bcr2').hidden=!g.vault.boxes}n++;e.t_=setTimeout(next,650)};e.t_=setTimeout(next,700)}
