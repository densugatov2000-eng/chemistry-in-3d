import * as C from '../core/chemistry.mjs';
export const ORBITALS=Object.freeze({s:Object.freeze(['s']),p:Object.freeze(['px','py','pz']),d:Object.freeze(['dxy','dxz','dyz','dx2-y2','dz2'])});
export const LABELS=Object.freeze({s:'s',px:'pₓ',py:'pᵧ',pz:'p_z',dxy:'dₓᵧ',dxz:'dₓ_z',dyz:'dᵧ_z','dx2-y2':'dₓ²₋ᵧ²',dz2:'d_z²'});
export const allowed=(mode)=>C.listElements().filter(a=>mode==='oge'?a.Z<=20:mode==='ege');
export const initial=()=>({mode:'ege',symbol:'P',level:3,subshell:'3p',orbital:0,all:false,empty:false,formula:'both'});
export function normalize(s={}){
 if(s===null||typeof s!=='object'||Array.isArray(s))s={};
 const mode=s.mode==='oge'?'oge':'ege';const atom=allowed(mode).find(a=>a.symbol===s.symbol)||C.getElement(mode==='oge'?'Ca':'P');const p=C.describeParticle(atom.symbol);
 const level=Number.isInteger(s.level)&&s.level>=1&&s.level<=p.outerLevel&&p.shells[s.level-1]>0?s.level:p.outerLevel;
 const empty=mode==='ege'&&s.empty===true,all=mode==='ege'&&s.all===true;
 const rows=C.orbitalDiagram(p.occupancy,{level,includeEmpty:empty});const subshell=rows.some(r=>r.key===s.subshell)?s.subshell:rows.at(-1).key;
 const orbital=Number.isInteger(s.orbital)&&s.orbital>=0&&s.orbital<ORBITALS[subshell[1]].length?s.orbital:0;
 return {mode,symbol:p.symbol,level,subshell,orbital,all,empty,formula:['both','full','short'].includes(s.formula)?s.formula:'both'};
}
export function reduce(state,event){const s=normalize(state);if(!event||typeof event!=='object')return s;switch(event.type){
 case 'mode':if(!['oge','ege'].includes(event.value)||event.value===s.mode)return s;return normalize({...s,mode:event.value,level:undefined,subshell:undefined,orbital:0});
 case 'element':return allowed(s.mode).some(a=>a.symbol===event.value)?normalize({...s,symbol:event.value,level:undefined,subshell:undefined,orbital:0}):s;
 case 'level':return normalize({...s,level:event.value,subshell:undefined,orbital:0});
 case 'subshell':{const k=event.value;if(!C.SUBSHELLS.includes(k))return s;const n=Number(k[0]);const p=C.describeParticle(s.symbol);if(n>p.outerLevel||(!p.occupancy[k]&&!s.empty))return s;return normalize({...s,level:n,subshell:k,orbital:event.orbital??0});}
 case 'empty':return normalize({...s,empty:!!event.value});case 'all':return normalize({...s,all:!!event.value});case 'formula':return normalize({...s,formula:event.value});default:return s;
}}
export function view(s){s=normalize(s);const p=C.describeParticle(s.symbol);let rows=C.orbitalDiagram(p.occupancy,{level:s.all?undefined:s.level});if(s.empty){const selected=C.orbitalDiagram(p.occupancy,{level:s.level,includeEmpty:true});rows=s.all?[...rows.filter(r=>r.n!==s.level),...selected].sort((a,b)=>C.SUBSHELLS.indexOf(a.key)-C.SUBSHELLS.indexOf(b.key)):selected;}
 const valence=p.valence;return {state:s,p,rows,levelCount:p.shells[s.level-1],theoreticalCapacity:2*s.level*s.level,domainCapacity:C.SUBSHELLS.filter(k=>Number(k[0])===s.level).reduce((a,k)=>a+C.capacity(k),0),shape:ORBITALS[s.subshell[1]][s.orbital],valence};}
