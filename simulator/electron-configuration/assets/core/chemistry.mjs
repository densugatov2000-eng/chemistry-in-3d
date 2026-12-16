import atomData from './atoms.mjs';
import ionData from './ions.mjs';

// Only the s/p/d educational domain, n<=4. 4d can be shown empty; 4f is outside scope.
export const SUBSHELLS = Object.freeze(['1s','2s','2p','3s','3p','3d','4s','4p','4d']);
export const FILL_ORDER = Object.freeze(['1s','2s','2p','3s','3p','4s','3d','4p','4d']);
export const CAPACITY = Object.freeze({s:2,p:6,d:10});
export const PROGRESS_KEY = 'chemistry3d:electron-configuration:v1';
export const VERSION = '1.0.0';
const fail=(code,message)=>{throw Object.assign(new Error(message),{code});};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const validInteger=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const plain=x=>x!==null&&typeof x==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
function checkedOptions(input,allowed){
 if(input===undefined)return {};
 if(!plain(input))fail('OPTION','Настройки должны быть объектом');
 for(const k of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,k);if(typeof k!=='string'||!allowed.includes(k)||!d||!own(d,'value')||!d.enumerable)fail('OPTION','Недопустимая настройка');}
 return input;
}
function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x);}return x;}
export function capacity(key){if(!SUBSHELLS.includes(key))fail('SUBSHELL','Недопустимый подуровень в рамках тренажёра');return CAPACITY[key[1]];}
export function normalizeOccupancy(input,options){
 const {allowZero=false}=checkedOptions(options,['allowZero']);if(typeof allowZero!=='boolean')fail('OPTION','Некорректная настройка allowZero');
 if(!plain(input))fail('CONFIG_TYPE','Ожидается объект заселённостей');
 const result={};
 for(const k of Reflect.ownKeys(input)){
  if(typeof k!=='string'||!SUBSHELLS.includes(k))fail('SUBSHELL','Недопустимый подуровень');
  const desc=Object.getOwnPropertyDescriptor(input,k);
  if(!desc||!own(desc,'value')||!desc.enumerable)fail('CONFIG_TYPE','Недопустимое свойство');
  const v=desc.value;
  if(!validInteger(v,allowZero?0:1,capacity(k)))fail('CAPACITY','Недопустимая заселённость '+k);
 }
 for(const k of SUBSHELLS)if(own(input,k)&&input[k]>0)result[k]=input[k];
 if(!Object.keys(result).length)fail('EMPTY','Пустая электронная конфигурация вне учебной базы');
 if(sum(Object.values(result))>36)fail('ELECTRON_COUNT','Вне диапазона 1–36 электронов');
 return result;
}
export function electronCount(config){return sum(Object.values(normalizeOccupancy(config)));}
export function calculateCharge(Z,electrons){if(!validInteger(Z,1,36)||!validInteger(electrons,0,36))fail('RANGE','Z или число электронов вне диапазона');return Z-electrons;}
export function validateOccupancy(config,expectedElectrons){try{const occupancy=normalizeOccupancy(config);const count=sum(Object.values(occupancy));if(expectedElectrons!==undefined&&(!validInteger(expectedElectrons,1,36)||count!==expectedElectrons))fail('ELECTRON_COUNT','Неверное число электронов');return {ok:true,occupancy,count};}catch(e){if(!e.code)throw e;return {ok:false,code:e.code,message:e.message};}}
export function sameConfiguration(a,b){const x=normalizeOccupancy(a),y=normalizeOccupancy(b);return SUBSHELLS.every(k=>(x[k]||0)===(y[k]||0));}
const atomsBySymbol=new Map(),atomsByZ=new Map(),ionsById=new Map();
function validateDatabase(){
 for(const a of atomData){
  if(!/^[A-Z][a-z]?$/.test(a.symbol)||typeof a.name!=='string'||!validInteger(a.Z,1,36)||!validInteger(a.period,1,4)||!validInteger(a.group,1,18)||!['s','p','d'].includes(a.block)||atomsBySymbol.has(a.symbol)||atomsByZ.has(a.Z))fail('DATABASE','Некорректная запись атома');
  if(electronCount(a.occupancy)!==a.Z)fail('DATABASE','Число электронов атома '+a.symbol);
  if(Math.max(...Object.keys(a.occupancy).map(k=>Number(k[0])))!==a.period)fail('DATABASE','Период атома '+a.symbol);
  const row=freeze({...a,charge:0,id:a.symbol,kind:'atom',state:'ground',occupancy:normalizeOccupancy(a.occupancy)});atomsBySymbol.set(a.symbol,row);atomsByZ.set(a.Z,row);
 }
 if(atomsByZ.size!==36)fail('DATABASE','Ожидается 36 атомов');
 for(const a of ionData){const parent=atomsBySymbol.get(a.symbol);if(!parent||!validInteger(a.charge,-2,4)||a.charge===0)fail('DATABASE','Некорректный ион');const id=ionId(a.symbol,a.charge);if(ionsById.has(id)||electronCount(a.occupancy)!==parent.Z-a.charge)fail('DATABASE','Некорректный ион '+id);
  const row=freeze({...a,Z:parent.Z,name:parent.name,period:parent.period,group:parent.group,block:parent.block,id,kind:'ion',state:a.model==='formal-monatomic-in-compounds'?'formal':'ground',occupancy:normalizeOccupancy(a.occupancy)});ionsById.set(id,row);
 }
 if(ionsById.size!==22)fail('DATABASE','Ожидается 22 иона');
}
export function ionId(symbol,charge){if(typeof symbol!=='string'||!/^[A-Z][a-z]?$/.test(symbol)||!validInteger(charge,-36,36)||charge===0)fail('ION_ID','Некорректный символ или заряд');return symbol+(charge>0?'+':'')+charge;}
validateDatabase();
export function getElement(key){const a=typeof key==='number'?atomsByZ.get(key):atomsBySymbol.get(key);if(!a)fail('ELEMENT','Неизвестный элемент');return a;}
export function getIon(symbol,charge){const a=ionsById.get(ionId(symbol,charge));if(!a)fail('ION','Ион отсутствует в утверждённой базе');return a;}
export function getParticle(id){if(typeof id!=='string')fail('PARTICLE','Некорректный ID частицы');const a=atomsBySymbol.get(id)||ionsById.get(id);if(!a)fail('PARTICLE','Частица отсутствует в базе');return a;}
export const listElements=()=>Array.from(atomsByZ.values());
export const listIons=()=>Array.from(ionsById.values());
export function searchElements(query){if(typeof query!=='string')fail('QUERY','Некорректный поисковый запрос');const q=query.trim().toLocaleLowerCase('ru');return listElements().filter(a=>a.symbol.toLowerCase().includes(q)||a.name.toLocaleLowerCase('ru').includes(q)||String(a.Z)===q);}
export function shellDistribution(config){const a=normalizeOccupancy(config),shells=[0,0,0,0];for(const [k,v] of Object.entries(a))shells[Number(k[0])-1]+=v;while(shells.at(-1)===0)shells.pop();return shells;}
const supers='⁰¹²³⁴⁵⁶⁷⁸⁹';
const exponent=(n,style)=>style==='unicode'?String(n).replace(/\d/g,d=>supers[Number(d)]):style==='caret'?'^'+n:String(n);
function formatOptions(options){const {style='unicode',order='shell'}=checkedOptions(options,['style','order','allowExactCore']);if(!['unicode','plain','caret'].includes(style)||!['shell','fill'].includes(order))fail('FORMAT','Неизвестный стиль записи');return {style,keys:order==='shell'?SUBSHELLS:FILL_ORDER};}
export function fullFormula(config,options){options=checkedOptions(options,['style','order']);const a=normalizeOccupancy(config),{style,keys}=formatOptions(options);return keys.filter(k=>own(a,k)).map(k=>k+exponent(a[k],style)).join(' ');}
const NOBLES=Object.freeze(['Kr','Ar','Ne','He']);
export function shortFormula(config,options){
 options=checkedOptions(options,['style','order','allowExactCore']);const a=normalizeOccupancy(config),{style,keys}=formatOptions(options);const {allowExactCore=false}=options;if(typeof allowExactCore!=='boolean')fail('FORMAT','Некорректная настройка ядра');
 const n=electronCount(a);for(const s of NOBLES){const core=getElement(s).occupancy;const e=electronCount(core);if(e>n||(!allowExactCore&&e===n)||!Object.entries(core).every(([k,v])=>a[k]===v))continue;
 const rest=keys.filter(k=>own(a,k)&&!own(core,k)).map(k=>k+exponent(a[k],style));return '['+s+']'+(rest.length?' '+rest.join(' '):'');}
 return fullFormula(a,{style,order:options.order});
}
export function particleFormulas(id,options){options=checkedOptions(options,['style','order']);const p=getParticle(id);return {full:fullFormula(p.occupancy,options),short:shortFormula(p.occupancy,{...options,allowExactCore:p.kind==='ion'})};}
export function parseFormula(input,options){
 const {allowShort=false}=checkedOptions(options,['allowShort']);
 if(typeof input!=='string'||input.length>256)fail('SYNTAX','Некорректный ввод');if(typeof allowShort!=='boolean')fail('FORMAT','Некорректная настройка');
 let text=input.trim();if(!text)fail('EMPTY','Введите формулу');const result={};
 const core=text.match(/^\[(He|Ne|Ar|Kr)\]/);if(core){if(!allowShort)fail('SHORT_NOT_ALLOWED','Требуется полная запись');Object.assign(result,getElement(core[1]).occupancy);text=text.slice(core[0].length);}
 // Do not strip internal whitespace indiscriminately: 2 p 4 is malformed.
 while(text.trim().length){text=text.trimStart();const m=text.match(/^([1-4][spd])(?:\^([1-9][0-9]?)|([1-9][0-9]?)|([¹²³⁴⁵⁶⁷⁸⁹][⁰¹²³⁴⁵⁶⁷⁸⁹]?))(?=\s|[1-4][spd]|$)/u);if(!m)fail('SYNTAX','Не удалось прочитать формулу');
  const k=m[1];if(own(result,k))fail('DUPLICATE','Повтор подуровня '+k);const n=Number(m[2]||m[3]||(m[4]||'').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g,d=>String(supers.indexOf(d))));
  if(!validInteger(n,1,capacity(k)))fail('CAPACITY','Превышена вместимость '+k);result[k]=n;text=text.slice(m[0].length);
 }
 return normalizeOccupancy(result);
}
export function checkFormula(input,id,options){try{const expected=getParticle(id).occupancy;const actual=parseFormula(input,options);if(electronCount(actual)!==electronCount(expected))return {ok:false,code:'ELECTRON_COUNT'};return sameConfiguration(actual,expected)?{ok:true,occupancy:actual}:{ok:false,code:'STATE_MISMATCH'};}catch(e){if(!e.code)throw e;return {ok:false,code:e.code,message:e.message};}}
export function orbitals(key,count){const cap=capacity(key),n=cap/2;if(!validInteger(count,0,cap))fail('CAPACITY','Недопустимое заполнение');return Array.from({length:n},(_,i)=>i>=count?[]:i<count-n?['↑','↓']:['↑']);}
export function orbitalDiagram(config,options){const {level,includeEmpty=false}=checkedOptions(options,['level','includeEmpty']);const a=normalizeOccupancy(config);if(level!==undefined&&!validInteger(level,1,4))fail('LEVEL','Недопустимый уровень');if(typeof includeEmpty!=='boolean')fail('OPTION','Некорректная настройка');if(includeEmpty&&level===undefined)fail('LEVEL','Для раскрытия пустых подуровней укажите уровень');return SUBSHELLS.filter(k=>(level===undefined||Number(k[0])===level)&&(includeEmpty||own(a,k))).map(k=>({key:k,n:Number(k[0]),type:k[1],count:a[k]||0,cells:orbitals(k,a[k]||0)}));}
export function checkOrbitalCells(key,count,cells){try{const expected=orbitals(key,count);if(!Array.isArray(cells)||cells.length!==expected.length)fail('CELL_COUNT','Неверное число ячеек');
 let n=0,pairs=0,singles=[];for(let i=0;i<cells.length;i++){const c=cells[i];if(!Array.isArray(c)||c.length>2||Array.from(c).some(s=>s!=='↑'&&s!=='↓'))fail('CELL','Некорректная ячейка');if(c.length===2){if(c[0]===c[1])fail('PAULI','Два одинаковых спина');pairs++;}else if(c.length===1)singles.push(c[0]);n+=c.length;}
 if(n!==count)fail('ELECTRON_COUNT','Неверное количество электронов');if(pairs!==expected.filter(c=>c.length===2).length||new Set(singles).size>1)fail('HUND','Нарушение правила Хунда');return {ok:true};}catch(e){if(!e.code)throw e;return {ok:false,code:e.code,message:e.message};}}
export function configurationCharacteristics(config){const a=normalizeOccupancy(config),shells=shellDistribution(a),outerLevel=shells.length;const outerOccupancy=Object.fromEntries(Object.entries(a).filter(([k])=>Number(k[0])===outerLevel));const types={s:0,p:0,d:0};let unpaired=0,pairs=0;
 for(const [k,v] of Object.entries(a)){types[k[1]]+=v;for(const c of orbitals(k,v)){if(c.length===1)unpaired++;if(c.length===2)pairs++;}}
 return {electronCount:sum(shells),shells,occupiedLevels:shells.filter(x=>x>0).length,outerLevel,outerElectrons:shells.at(-1),outerOccupancy,outerFormula:fullFormula(outerOccupancy),types,unpaired,paired:pairs*2,pairs};}
export function valenceInfo(symbol){const a=getElement(symbol);const all=Object.keys(a.occupancy);const keys=all.filter(k=>Number(k[0])===a.period||(a.block==='d'&&k===String(a.period-1)+'d'));
 const occupancy=Object.fromEntries(keys.map(k=>[k,a.occupancy[k]]));const ambiguous=a.block==='d'&&a.occupancy['3d']===10;const noble=a.group===18;
 return {convention:'school-outer-plus-d-v1',keys,occupancy,count:sum(Object.values(occupancy)),alternativeOuterCount:configurationCharacteristics(a.occupancy).outerElectrons,requiresExplicitConvention:a.block==='d'||noble,ambiguousFilledD:ambiguous,closedShell:noble,allowUnqualifiedPractice:a.block!=='d'&&!noble,explanation:ambiguous?'Формально учитываются ns и (n−1)d; полностью заполненный d-подуровень не означает участия всех его электронов в связях.':noble?'Число электронов заполненной внешней оболочки, не валентность.':a.block==='d'?'Учебный подсчёт ns + (n−1)d; не число связей.':'Учебный подсчёт электронов внешнего уровня.'};}
export function describeParticle(id){const p=getParticle(id);return {...p,...configurationCharacteristics(p.occupancy),formulas:particleFormulas(id),valence:p.kind==='atom'?valenceInfo(p.symbol):null};}
export function compareConfigurations(a,b){const x=normalizeOccupancy(a),y=normalizeOccupancy(b);const changes=SUBSHELLS.filter(k=>(x[k]||0)!==(y[k]||0)).map(k=>({key:k,before:x[k]||0,after:y[k]||0,delta:(y[k]||0)-(x[k]||0)}));return {same:changes.length===0,electronDelta:electronCount(y)-electronCount(x),changes};}
export function compareIon(symbol,charge){const atom=getElement(symbol),ion=getIon(symbol,charge);return {atom:describeParticle(atom.id),ion:describeParticle(ion.id),...compareConfigurations(atom.occupancy,ion.occupancy)};}
export function isoelectronic(id1,id2){return sameConfiguration(getParticle(id1).occupancy,getParticle(id2).occupancy);}
export function isoelectronicWith(id,options){const {includeSelf=false}=checkedOptions(options,['includeSelf']);const p=getParticle(id);if(typeof includeSelf!=='boolean')fail('OPTION','Некорректная настройка');return [...listElements(),...listIons()].filter(q=>(includeSelf||q.id!==id)&&sameConfiguration(p.occupancy,q.occupancy)).map(q=>q.id);}
export function validateGroundConfiguration(config,id){try{const a=normalizeOccupancy(config);const p=getParticle(id);return sameConfiguration(a,p.occupancy)?{ok:true}:{ok:false,code:electronCount(a)===electronCount(p.occupancy)?'STATE_MISMATCH':'ELECTRON_COUNT'};}catch(e){if(!e.code)throw e;return {ok:false,code:e.code,message:e.message};}}
// A-R01: same electron count is distinct from equality of subshell occupations.
export function sameElectronCount(id1,id2){return electronCount(getParticle(id1).occupancy)===electronCount(getParticle(id2).occupancy);}
