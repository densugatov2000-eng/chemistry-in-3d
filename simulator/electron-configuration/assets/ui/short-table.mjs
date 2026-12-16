import {listElements} from '../core/chemistry.mjs';
export const GROUPS=Object.freeze(['I','II','III','IV','V','VI','VII','VIII']);
// CSS grid: first column labels, 7 ordinary groups + 3 positions for VIII.
export function shortPosition(a){
 const g=a.group,n=a.period;let traditional=g===18?8:g>=13?g-10:g>=8&&g<=10?8:g>=11?g-10:g;
 const subgroup=g>=3&&g<=12?'Б':'А';
 const row=n<4?n+1: g>=11?6:5;
 const column=traditional===8?(g===18?9:g+1):traditional+1;
 return {row,column,traditional,subgroup,span:g===18?3:1};
}
export function tableEntries(){return listElements().map(a=>({...shortPosition(a),atom:a}));}
