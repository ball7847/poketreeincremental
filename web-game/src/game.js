import {LargeNumber as D} from "./large-number.js";
import {BALANCE} from "./balance-config.js";
import {treeCost,leafCost,rootCost,growthPerSecond,influenceRadiusKm,typeEnergyPerSecond} from "./balance-model.js";
import {SPECIES,TYPE_IDS,advanceArrival} from "./pokemon.js";
export const UPGRADE_DEFS=Object.freeze([
 {id:"tree",name:"나무레벨 (TL)",description:"GP 생산량 증가 · 영향력 확장",resource:"growth"},
 {id:"leaves",name:"잎레벨 (LL)",description:"잎 보너스 단계당 +35%p 합연산",resource:"growth"},
 {id:"root",name:"뿌리레벨 (RL)",description:"GP로 영향력 확장 · RL20부터 풀 에너지 추가",resource:"growth"}
]);
export const SAVE_VERSION=3;
const ZERO=D.from(0);
const emptyEnergy=()=>Object.fromEntries(TYPE_IDS.map(t=>[t,ZERO]));
function validLevel(n){return Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxUpgradeLevel;}
function validCount(n){return Number.isSafeInteger(n)&&n>=0;}
export function freshState(){return {growth:ZERO,lifetime:ZERO,levels:{tree:0,leaves:0,root:0},pokemon:{},energy:emptyEnergy(),arrivalElapsed:0,regions:[]};}
export function cost(def,level){
 if(def.id==="tree")return treeCost(level);
 if(def.id==="leaves")return leafCost(level);
 if(def.id==="root")return rootCost(level);
 throw new RangeError("Unknown upgrade");
}
export function rootCosts(level){
 if(!validLevel(level)||level>=BALANCE.maxUpgradeLevel)throw new RangeError("Invalid root level");
 const target=level+1;
 // GP curve is experimental. Only the grass energy requirement at target RL20=10 is user approved.
 if(target>20)return null; // Do not invent RL21+ prices.
 return {growth:rootCost(level),grass:D.from(target===20?10:0)};
}
export function production(state){return growthPerSecond(state.levels.tree,state.levels.leaves);}
export function influence(state){return influenceRadiusKm(state.levels.tree,state.levels.root);}
export function typeRates(state){
 const types=Object.fromEntries(SPECIES.map(s=>[s.id,s.types]));
 return typeEnergyPerSecond(state.pokemon,types);
}
export function tick(state,seconds,rng=Math.random){
 if(!Number.isFinite(seconds)||seconds<0||seconds>1)throw new RangeError("Invalid tick");
 const gain=production(state).mul(seconds);
 const rates=typeRates(state);
 const energy={...state.energy};
 for(const type of TYPE_IDS)energy[type]=energy[type].add((rates[type]||ZERO).mul(seconds));
 const updated={...state,growth:state.growth.add(gain),lifetime:state.lifetime.add(gain),energy};
 return advanceArrival(updated,seconds,influence(updated),SPECIES,rng);
}
export function buy(state,id){
 const def=UPGRADE_DEFS.find(x=>x.id===id);
 if(!def)throw new RangeError("Unknown upgrade");
 const level=state.levels[id];
 if(level>=BALANCE.maxUpgradeLevel)return {state,bought:false};
 if(id==="root"){
  const costs=rootCosts(level);
  if(!costs||state.growth.compare(costs.growth)<0||state.energy.grass.compare(costs.grass)<0)return {state,bought:false};
  return {state:{...state,growth:state.growth.sub(costs.growth),energy:{...state.energy,grass:state.energy.grass.sub(costs.grass)},levels:{...state.levels,root:level+1}},bought:true};
 }
 const price=cost(def,level);
 if(state.growth.compare(price)<0)return {state,bought:false};
 return {state:{...state,growth:state.growth.sub(price),levels:{...state.levels,[id]:level+1}},bought:true};
}
export function serialize(state){
 return JSON.stringify({version:SAVE_VERSION,balanceId:BALANCE.id,growth:state.growth.toString(),lifetime:state.lifetime.toString(),levels:state.levels,pokemon:state.pokemon,energy:Object.fromEntries(TYPE_IDS.map(t=>[t,state.energy[t].toString()])),arrivalElapsed:state.arrivalElapsed,regions:state.regions});
}
export function deserialize(json){
 const raw=JSON.parse(json);
 if(!raw||![1,2,3].includes(raw.version)||!raw.levels||typeof raw.levels!=="object")throw new Error("Unsupported save");
 const state=freshState();
 const levels=raw.version===1?{tree:raw.levels.trunk,leaves:raw.levels.leaves,root:0}:{tree:raw.levels.tree,leaves:raw.levels.leaves,root:raw.version===3?raw.levels.root:0};
 if(!Object.values(levels).every(validLevel))throw new Error("Corrupt levels");
 const growth=D.from(raw.growth),lifetime=D.from(raw.lifetime);
 if(growth.compare(lifetime)>0)throw new Error("Corrupt save balance");
 if(raw.version!==3)return {...state,growth,lifetime,levels};
 if(!raw.pokemon||typeof raw.pokemon!=="object"||Array.isArray(raw.pokemon))throw new Error("Corrupt Pokemon");
 const known=new Set(SPECIES.map(s=>s.id));
 for(const [id,n] of Object.entries(raw.pokemon))if(!known.has(id)||!validCount(n))throw new Error("Corrupt Pokemon count");
 if(!raw.energy||typeof raw.energy!=="object"||Array.isArray(raw.energy))throw new Error("Corrupt energy");
 const energy={};
 for(const type of TYPE_IDS)energy[type]=D.from(raw.energy[type]);
 if(!Number.isFinite(raw.arrivalElapsed)||raw.arrivalElapsed<0)throw new Error("Corrupt arrival timer");
 if(!Array.isArray(raw.regions)||raw.regions.length!==0)throw new Error("Unsupported region data");
 return {...state,growth,lifetime,levels,pokemon:{...raw.pokemon},energy,arrivalElapsed:raw.arrivalElapsed};
}
