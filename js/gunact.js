// Praca broni przy strzale: odrzut w rękach, cykl zamka i części, które się ruszają (suwadło, lufa, kurek).
import {keys} from './util.js';
import {fill} from './arms.js';
// a = podbicie lufy w radianach, z = cofnięcie, y = uniesienie, r = przechył; pary to [z biodra, przy celowaniu]
// t = [szczyt, początek opadania, koniec] w sekundach, h = ile zostaje w chwili opadania, u = dobicie w dół po powrocie
// c = zamek: [cofnięty, rusza do przodu, zamknięty], tr = droga zamka w metrach, brl = droga lufy
export const KICK=fill({
  rifle:{a:[.062,.0045],z:[.034,.018],y:.005,r:[.030,.012],t:[.016,.036,.150],h:.80,u:.10,c:[.014,.032,.060],tr:.053},
  smg:{a:[.042,.0035],z:[.024,.012],y:.004,r:[.026,.010],t:[.014,.028,.115],h:.80,u:.08,c:[.012,.026,.050],tr:.053},
  lmg:{a:[.058,.0050],z:[.044,.022],y:.006,r:[.034,.013],t:[.018,.042,.180],h:.82,u:.10,c:[.016,.040,.072],tr:.056},
  dmr:{a:[.140,.0140],z:[.054,.030],y:.012,r:[.050,.018],t:[.020,.060,.260],h:.84,u:.14,c:[.016,.050,.100],tr:.053},
  sniper:{a:[.215,.0400],z:[.062,.040],y:.016,r:[.070,.020],t:[.026,.090,.420],h:.86,u:.10},
  shotgun:{a:[.230,.0600],z:[.095,.048],y:.014,r:[.060,.022],t:[.024,.060,.300],h:.84,u:.12},
  launcher:{a:[.190,.0450],z:[.080,.040],y:.010,r:[.050,.018],t:[.030,.080,.340],h:.84,u:.10,brl:.015,bt:[.022,.060,.240]},
  coil:{a:[.120,.0140],z:[.060,.030],y:.008,r:[.040,.014],t:[.026,.080,.320],h:.84,u:.08,c:[.030,.130,.280],tr:.050,brl:.030,bt:[.018,.080,.300]},
  bazooka:{a:[.150,.0450],z:[.070,.036],y:.012,r:[.060,.020],t:[.040,.120,.460],h:.86,u:.10}},{
  mp:{a:[.080,.011],z:[.026,.014],y:.005,r:[.032,.012],t:[.012,.024,.110],h:.80,u:.10,c:[.010,.022,.046],tr:.040},
  mk:{a:[.052,.0050],z:[.022,.012],t:[.012,.022,.095],c:[.010,.020,.040],tr:.030},pm:{a:[.040,.0032],c:[.012,.028,.056],tr:.012},pp:{a:[.040,.0034],tr:.052},
  sd:{a:[.180,.0480],z:[.080,.042],t:[.022,.056,.260],c:[.018,.050,.095],tr:.060},db:{a:[.290,.0800],z:[.110,.055],r:[.080,.030],t:[.026,.075,.360]},
  ks:{a:[.072,.0058],z:[.040,.022],t:[.017,.038,.165],c:[.015,.034,.066],tr:.060},bp:{a:[.048,.0034],z:[.028,.015],tr:.020},kt:{a:[.044,.0034],z:[.030,.016],t:[.013,.026,.110],c:[.011,.024,.046],tr:.045},zb:{a:[.088,.0066],z:[.046,.025],t:[.018,.044,.185],c:[.016,.040,.078],tr:.055},
  sl:{a:[.150,.0280],z:[.048,.032],t:[.022,.070,.330]},sw:{a:[.270,.0550],z:[.090,.058],y:.020,t:[.030,.110,.500],c:[.022,.070,.140],tr:.080},km:{a:[.066,.0060],z:[.050,.026],t:[.020,.048,.200]}});
// krzywa odrzutu od wartości zastanej f0: przy ogniu ciągłym kolejny strzał podrywa broń z miejsca, w którym akurat jest
export const kickAt=(K,q,f0)=>{const[a,b,c]=K.t;return keys(q,[[0,f0],[a,1],[b,K.h],[c,-K.u],[c*1.45,0]])};
export const boltAt=(c,q,b0)=>keys(q,[[0,b0],[c[0],1],[c[1],1],[c[2],0]]);
// suwadło z lewej strony komory: [środek okienka, wysokość, skala w przekroju]
export const CARR={rifle:[.066,.0130,1],smg:[.093,.0190,.92],lmg:[.083,.0180,1.12],dmr:[.064,.0135,.96]};
// zakresy trójkątów w siatce korpusu, które są osobną bryłą: kurek rewolweru, lufa karabinu cewkowego i granatnika
export const PART={revolver:{crn:[6436,6841],ham:[6842,7497]},coil:{brl:[1939,4737]},launcher:{brl:[2149,3048]}};
// bęben rewolweru: oś ramienia [y, z], trójkąty samego bębna i jednego naboju
export const CYL={p:[-.027,-.008],b:2202,r:384};
export const HAM=[-.032,.007];
