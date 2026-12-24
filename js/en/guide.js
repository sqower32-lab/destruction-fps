// Dwa ekrany: Sekrety (plan mapy z symbolami, nagrody, znacznik w grze) i Ulepszenia Areny (które zasady się losują).
import {MAPS} from './maps.js';
import {SECMAP} from './secmap.js';
import {SKINS} from './skins.js';
import {REWARD} from './secrets.js';
import {COILN,maps5} from './loadout.js';
import {BOON} from './boons.js';
import {EVENTS,ICO,evAll} from './events.js';
import {ic} from './icons.js';
import {clamp} from './util.js';
const $=i=>document.getElementById(i),IDS=Object.keys(MAPS).filter(k=>SECMAP[k]&&!MAPS[k].hid);
export class Guide{
  constructor(g){this.g=g;this.id=IDS[0];
    $('secl').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){g.audio.start();g.audio.uiTick();this.id=b.dataset.s;this.draw()}});
    $('secon').addEventListener('click',()=>{g.audio.uiTick();g.set.secon=!g.set.secon;g.save();this.draw()});
    $('evl').addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;if(b.classList.contains('lkd')){g.audio.uiTick(240);return}g.audio.uiTick();g.resume();if(b.dataset.e==='grav'){if(g.sec.an<=0)g.sec.anomaly();return}b.dataset.e==='stop'?g.ev.stop():g.ev.start(b.dataset.e)});
    $('bol').addEventListener('change',e=>{const k=e.target.dataset.b,s=g.set;if(!k)return;g.audio.uiTick();if(k==='att')s.noatt=!e.target.checked;else{const o=new Set(this.off());e.target.checked?o.delete(k):o.add(k);s.noup=[...o]}g.save();this.count()});
    for(const[id,v]of[['bon1',0],['bon0',1]])$(id).addEventListener('click',()=>{g.audio.uiTick();g.set.noup=v?Object.keys(BOON):[];g.save();this.boons()})}
  // --- wydarzenia na Poligonie ---
  events(){const g=this.g,c=g.ev.cur;$('evl').innerHTML=(c?`<button data-e="stop"><b>Exit: ${EVENTS[c.k].t.toLowerCase()}</b></button>`:'')+evAll(g.w.map).filter(k=>k!=='drop'&&(k!=='fire'||g.w.houses?.length||g.w.map.box)).map(k=>`<button data-e="${k}">${ic(ICO[k])}<span><b>${EVENTS[k].t}</b><small>${EVENTS[k].sub}</small></span></button>`).join('');const n=g.sec.s.f.length;$('evl').innerHTML+=`<button data-e="grav"${n<5?' class="lkd"':''}>${ic(n<5?'lock':'eye')}<span><b>Gravity anomaly</b><small>${n<5?`Locked. Find the symbols on this map: ${n} of 5`:"Almost no gravity for 20 seconds"}</small></span></button>`}
  // --- ulepszenia Areny ---
  off(){const o=this.g.set.noup;return Array.isArray(o)?o.filter(k=>BOON[k]):[]}
  label(){const n=Object.keys(BOON).length,k=n-this.off().length;return k||!this.g.set.noatt?`Upgrades: ${k===n&&!this.g.set.noatt?"all":k?`${k} of ${n}`:"attachments only"}`:"Upgrades: none"}
  count(){const n=Object.keys(BOON).length-this.off().length;$('bod').textContent=(n>1?`Each round picks one or two rules out of ${n} enabled ones, the same for both players.`:n?"One rule is enabled and it applies in every round.":this.g.set.noatt?"Everything is off. You still get a random weapon and grenades.":"Rules are off. You still get a random weapon with attachments and grenades.")+(this.g.state==='pause'?" Changes apply from the next round.":'')}
  boons(){const o=this.off(),row=(k,t,d,on)=>`<label class="row"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" class="sw" data-b="${k}"${on?' checked':''}></label>`;$('bol').innerHTML=row('att',"Random attachments","Sights, barrels, magazines and ammo",!this.g.set.noatt)+Object.entries(BOON).map(([k,[t,d]])=>row(k,t,d,!o.includes(k))).join('');this.count()}
  // --- sekrety ---
  found(id){const f=this.g.set.sec?.[id]?.f;return Array.isArray(f)?f.filter(i=>i>=0&&i<5):[]}
  open(){const g=this.g,m=g.w?.map.id;this.id=g.state==='pause'?IDS.includes(m)?m:this.id:IDS.includes(g.set.map)?g.set.map:this.id;$('secgo').hidden=g.state==='pause';this.draw()}
  draw(){const g=this.g,id=this.id,S=SECMAP[id],F=this.found(id),full=F.length>=5,sum=IDS.reduce((a,k)=>a+this.found(k).length,0),T=IDS.filter(k=>this.found(k).length>=5).length;
    $('secd').innerHTML=`Every map has five glowing symbols on its walls. Up close you can hear them beep quietly. Stand next to a symbol and ${g.in?.touch||document.body.classList.contains('touch')?"tap the door button":"press F"}. <b>You have ${sum} of ${IDS.length*5}.</b>`;
    $('secl').innerHTML=IDS.map(k=>{const f=this.found(k);return`<button data-s="${k}" aria-pressed="${k===id}"><span>${MAPS[k].t}</span><i>${[0,1,2,3,4].map(i=>`<u class="${i<f.length?'on':''}"></u>`).join('')}</i></button>`}).join('');
    const at=(q,c,h)=>`<i class="${c}" style="left:${(q[0]/10).toFixed(1)}%;top:${(q[1]/10).toFixed(1)}%">${h}</i>`,p=g.pl,b=g.w?.map.b,n=g.w?.nav,me=g.state==='pause'&&g.w.map.id===id&&p?at([clamp((p.p.x-b.x0+.25)/(n.NX*.5))*1000,clamp((p.p.z-b.z0+.25)/(n.NZ*.5))*1000],'me',`<svg viewBox="0 0 24 24" style="transform:rotate(${(-p.yaw*57.3).toFixed(0)}deg)"><path d="M12 2l7 18-7-4-7 4z"/></svg>`):'';
    $('secp').innerHTML=`<h3>${MAPS[id].t}</h3><p>${full?`Complete. You have the “${SKINS[REWARD[id]].t}” skin`:`Reward for the set: the “${SKINS[REWARD[id]].t}” skin and 300 coins`}</p><div class="plan" style="aspect-ratio:${S.r};background-image:url(${new URL(`assets/ui/plan_${id}.png`,document.baseURI).href})">${S.s.map((q,i)=>at(q,F.includes(i)?'ok':'',i+1)).join('')}${full?at(S.c,'con','K'):''}${me}</div><ul>${S.s.map((q,i)=>`<li class="${F.includes(i)?'ok':''}"><b>${i+1}</b>${F.includes(i)?"found":`${q[3]?"in a building":"outside"}${q[2]?", upstairs":''}`}</li>`).join('')}${full?"<li class=\"con\"><b>K</b>hidden console</li>":''}</ul>`;
    $('secon').textContent=g.set.secon?"In-game marker: on":"In-game marker: off";$('secon').setAttribute('aria-pressed',!!g.set.secon);
    $('secr').innerHTML=[["Five symbols","A secret skin, 300 coins and a hidden console on the same map."],["Hidden console","It appears only after you find all five. It nearly switches off gravity for 20 seconds, then recharges for 2.5 minutes."],[`Complete on ${COILN} maps`,`The X-7 “Spark” coil rifle, which shoots through walls. You have ${Math.min(T,COILN)} of ${COILN}.`],["Bunker at the Refinery","It opens only during a sandstorm. Inside stands the “Titan” with a plasma cannon."]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
}
