// Approved school model, 04.12.2026, pp. 3–4. Not a spectroscopic level list.
import {getElement} from '../core/chemistry.mjs';
const plans={Be:[['2s','2p']],B:[['2s','2p']],C:[['2s','2p']],Mg:[['3s','3p']],Al:[['3s','3p']],Si:[['3s','3p']],P:[['3s','3d']],S:[['3p','3d'],['3s','3d']],Cl:[['3p','3d'],['3p','3d'],['3s','3d']]};
const valencies={P:[3,5],S:[2,4,6],Cl:[1,3,5,7]};
export const EXCITED_SYMBOLS=Object.freeze(Object.keys(plans));
export const EXCITED=Object.freeze(EXCITED_SYMBOLS.flatMap(symbol=>{let occ={...getElement(symbol).occupancy};return plans[symbol].map(([from,to],i)=>{const prev=Object.freeze({...occ});occ={...occ,[from]:occ[from]-1,[to]:(occ[to]||0)+1};return Object.freeze({symbol,id:`school-${symbol}-${i+1}`,step:i+1,previous:i?`school-${symbol}-${i}`:null,from,to,previousOccupancy:prev,occupancy:Object.freeze({...occ}),valency:valencies[symbol]?.[i+1]??null,groundValency:valencies[symbol]?.[0]??null});});}));
export const examplesFor=symbol=>EXCITED.filter(x=>x.symbol===symbol);
export function getExcited(id){const x=EXCITED.find(x=>x.id===id);if(!x)throw Error('Нет такой школьной схемы.');return x;}
