// Noże: lista, nazwy i ceny. Wygląd to jedyna różnica, obrażenia, zasięg i szybkość są takie same.
export const KNIVES={n_kiel:{t:'Kieł',d:'Nóż wojskowy',i:'kiel'},n_szpon:{t:'Szpon',d:'Karambit',i:'szpon',cost:100000},n_cma:{t:'Ćma',d:'Nóż motylkowy',i:'cma',cost:100000}};
export const isKnife=k=>Object.hasOwn(KNIVES,k);
// jaka część legendarnych i ultralegendarnych skinów trafia na nóż (w procentach)
export const KNP=35;
// nazwa broni albo noża
export const nameOf=(k,W)=>KNIVES[k]?`${KNIVES[k].d} „${KNIVES[k].t}”`:W[k].name;
