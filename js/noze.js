// Noże: lista, nazwy i ceny. Wygląd to jedyna różnica, obrażenia, zasięg i szybkość są takie same.
export const KNIVES={n_kiel:{t:'Kieł',d:'Nóż wojskowy',i:'kiel'},n_szpon:{t:'Szpon',d:'Karambit',i:'szpon',cost:100000},n_cma:{t:'Ćma',d:'Nóż motylkowy',i:'cma',cost:100000},
  n_zad:{t:'Żądło',d:'Sztylet',i:'zad',cost:100000},n_tur:{t:'Tur',d:'Kukri',i:'tur',cost:100000},n_spr:{t:'Sprężyna',d:'Nóż sprężynowy',i:'spr',cost:100000},n_cze:{t:'Czekan',d:'Topór taktyczny',i:'cze',cost:100000}};
export const isKnife=k=>Object.hasOwn(KNIVES,k);
// jaka część legendarnych i ultralegendarnych skinów trafia na nóż (w procentach)
export const KNP=35;
// nazwa broni albo noża
export const nameOf=(k,W)=>KNIVES[k]?`${KNIVES[k].d} „${KNIVES[k].t}”`:W[k].name;
