// Chaos jako dodatek do zwykłych trybów. Tu jest tylko spis, który efekt pasuje do którego trybu: resztę robi ta sama klasa Chaos (chaos.js) z włączonym polem `add`.
import {REG} from './cx.js';
// skąd biorą się efekty: 0 wyłączony, 1 losowo, 2 głosowanie, 3 ręcznie
export const HOWS=[0,1,2,3],howOf=c=>c.man?3:c.vote?2:1,setHow=(c,h)=>{c.man=h===3?1:0;c.vote=h===2?1:0};
// tryby bez areny (Fale, Poligon) zostają bez Chaosu
export const CXM=['team','dom','ffa','duel','conq','des','bomb','tags','obr','snip','pist','br','zom'];
const S=(m,t)=>{for(const k of t.split(' '))(LET[k]??=new Set()).add(m)},LET={};
// T zmienia drużyny, P daje punkty drużynie, G narzuca broń, S przenosi po mapie, M wypuszcza stwory, L ogranicza życia, Q wymaga trafień żołnierzy
S('T','rndteams allenemy shhealth alliance teamswap ffa wanted infected hideseek lastman');
S('P','tdm knifefight pistolduel sniperduel koth ctf bounty wanted boss zombies infected hideseek lastman challenge dblpts protect killlead revenge shscore arenaportal duel1 duel2');
S('G','rndweapon roulette shotguns snipers pistols rndspawngun pistolduel sniperduel weaponcrate');
S('S','teleport swap2 rndspawn portals tpkill tphit roulportal together scatter elevation safezone swaptimer revspawn escape leader arenaportal evac duel1 duel2 telepads');
S('M','boss zombies');S('L','onelife lastman sudden');
const NO={team:'',snip:'G',pist:'G',ffa:'TP',tags:'T',dom:'T',conq:'TP',des:'TPSML',bomb:'TPGSML',duel:'TPGSML',obr:'TPML'};
// na wielkiej wyspie i w Zombie tylko to, co działa na gracza, broń, pogodę i obraz
const WIDE=new Set(('mini giant bighead tinyhead bighands bigfeet longlegs shortlegs lowgrav highgrav superjump moonjump speed slowmo revctl glow clones rndscale slideall supersprint nosprint bhop rndmove '+
  'explosive bouncy paint hugebul tinybul rndrecoil norecoil bigrecoil fastreload slowreload infammo onebullet firemode dbldmg lowdmg ricochet gunbig gunsmall revaim noads '+
  'zerograv supergrav quake windstorm slippery sticky lowfriction highfriction gravflip bouncybooms '+
  'hsnow lsnow hrain fog colorfog sandstorm redsky night daylight flashing neon underwater heat heavywind rainbow eclipse '+
  'vhs pixel bw invert toon thermal nightvis motionblur fisheye mirror camshake lowfov highfov retro glitch grain rndmusic comedy horror announcer stepecho giantsound lowvoice highvoice dramatic '+
  'nohud minhud rndhud bighud tinyhud ammohud invmouse sensroul vibrate keyswap delay crossshuf bigcross nocross rndvoice disco freeze').split(' '));
const BR_=new Set('night daylight nohud bouncybooms'.split(' ')),ZOM_=new Set('infammo onebullet nohud glow lowdmg'.split(' '));
export const fitsMode=(E,m)=>{if(m==='br')return WIDE.has(E.id)&&!BR_.has(E.id);if(m==='zom')return WIDE.has(E.id)&&!ZOM_.has(E.id);for(const k of NO[m]||'')if(LET[E.id]?.has(k))return false;return true};
export const countIn=m=>{let n=0;for(const E of REG.values())if(E.ra<5&&fitsMode(E,m))n++;return n};
// kto liczy zabójstwa: w tych trybach wynik drużyny to zabójstwa, więc podwójne punkty i inne nagrody mogą go zmieniać
export const KILLS=new Set(['team','snip','pist']);
