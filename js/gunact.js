// Praca broni przy strzale: odrzut w rękach, cykl zamka i części, które się ruszają (suwadło, lufa, kurek).
import {keys} from './util.js';
// a = podbicie lufy w radianach, z = cofnięcie, y = uniesienie, r = przechył; pary to [z biodra, przy celowaniu]
// t = [szczyt, początek opadania, koniec] w sekundach, h = ile zostaje w chwili opadania, u = dobicie w dół po powrocie
// c = zamek: [cofnięty, rusza do przodu, zamknięty], tr = droga zamka w metrach, brl = droga lufy
export const KICK={
  rifle:{a:[.062,.0045],z:[.034,.018],y:.005,r:[.030,.012],t:[.016,.036,.150],h:.80,u:.10,c:[.014,.032,.060],tr:.053},
  smg:{a:[.042,.0035],z:[.024,.012],y:.004,r:[.026,.010],t:[.014,.028,.115],h:.80,u:.08,c:[.012,.026,.050],tr:.053},
  lmg:{a:[.058,.0050],z:[.044,.022],y:.006,r:[.034,.013],t:[.018,.042,.180],h:.82,u:.10,c:[.016,.040,.072],tr:.056},
  dmr:{a:[.140,.0140],z:[.054,.030],y:.012,r:[.050,.018],t:[.020,.060,.260],h:.84,u:.14,c:[.016,.050,.100],tr:.053},
  sniper:{a:[.215,.0400],z:[.062,.040],y:.016,r:[.070,.020],t:[.026,.090,.420],h:.86,u:.10},
  shotgun:{a:[.230,.0600],z:[.095,.048],y:.014,r:[.060,.022],t:[.024,.060,.300],h:.84,u:.12},
  launcher:{a:[.190,.0450],z:[.080,.040],y:.010,r:[.050,.018],t:[.030,.080,.340],h:.84,u:.10,brl:.015,bt:[.022,.060,.240]},
  coil:{a:[.120,.0140],z:[.060,.030],y:.008,r:[.040,.014],t:[.026,.080,.320],h:.84,u:.08,c:[.030,.130,.280],tr:.050,brl:.030,bt:[.018,.080,.300]},
  bazooka:{a:[.150,.0450],z:[.070,.036],y:.012,r:[.060,.020],t:[.040,.120,.460],h:.86,u:.10}};
// krzywa odrzutu od wartości zastanej f0: przy ogniu ciągłym kolejny strzał podrywa broń z miejsca, w którym akurat jest
export const kickAt=(K,q,f0)=>{const[a,b,c]=K.t;return keys(q,[[0,f0],[a,1],[b,K.h],[c,-K.u],[c*1.45,0]])};
export const boltAt=(c,q,b0)=>keys(q,[[0,b0],[c[0],1],[c[1],1],[c[2],0]]);
// suwadło z lewej strony komory: [środek okienka, wysokość, skala w przekroju]
export const CARR={rifle:[.066,.0130,1],smg:[.093,.0190,.92],lmg:[.083,.0180,1.12],dmr:[.064,.0135,.96]};
// zakresy trójkątów w siatce korpusu, które są osobną bryłą: kurek rewolweru, lufa karabinu cewkowego i granatnika
export const PART={revolver:{ham:[3055,3318]},coil:{brl:[1939,4737]},launcher:{brl:[2149,3048]}};
export const HAM=[-.032,.007];
