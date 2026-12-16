import {LargeNumber as D} from "./large-number.js";
import {BALANCE} from "./balance-config.js";
import {treeCost,leafCost,rootCost,growthPerSecond,influenceRadiusKm} from "./balance-model.js";

// Experimental numeric economy. Full root, Pokemon and region content remains unimplemented.
export const UPGRADE_DEFS=Object.freeze([
  {id:"tree",name:"나무레벨",description:"성장력 생산량을 높이고 영향력에 기여",resource:"growth"},
  {id:"leaves",name:"나무 잎 강화",description:"성장력 생산량 ×1.35/단계",resource:"growth"}
]);
export const SAVE_VERSION=2;
const ZERO=D.from(0);
function validLevel(n) {return Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxUpgradeLevel;}
export function freshState(){
  return {growth:ZERO,lifetime:ZERO,levels:{tree:0,leaves:0}};
}
export function cost(def,level){
  if(def.id==="tree") return treeCost(level);
  if(def.id==="leaves") return leafCost(level);
  if(def.id==="root") return rootCost(level);
  throw new RangeError("Unknown upgrade");
}
export function production(state){
  return growthPerSecond(state.levels.tree,state.levels.leaves);
}
export function influence(state) {
  return influenceRadiusKm(state.levels.tree,0);
}
export function tick(state,seconds){
  if(!Number.isFinite(seconds)||seconds<0||seconds>1)throw new RangeError("Invalid tick");
  const gain=production(state).mul(seconds);
  return {...state,growth:state.growth.add(gain),lifetime:state.lifetime.add(gain)};
}
export function buy(state,id){
  const def=UPGRADE_DEFS.find(x=>x.id===id);
  if(!def)throw new RangeError("Unknown upgrade");
  const level=state.levels[id];
  if(level>=BALANCE.maxUpgradeLevel)return {state,bought:false};
  const price=cost(def,level);
  if(state.growth.compare(price)<0)return {state,bought:false};
  return {state:{...state,growth:state.growth.sub(price),levels:{...state.levels,[id]:level+1}},bought:true};
}
export function serialize(state){
  return JSON.stringify({version:SAVE_VERSION,balanceId:BALANCE.id,growth:state.growth.toString(),
    lifetime:state.lifetime.toString(),levels:state.levels});
}
export function deserialize(json){
  const raw=JSON.parse(json);
  if(!raw||![1,2].includes(raw.version)||!raw.levels||typeof raw.levels!=="object")
    throw new Error("Unsupported save");
  let levels;
  if(raw.version===1) {
    if(!validLevel(raw.levels.leaves)||!validLevel(raw.levels.trunk))throw new Error("Corrupt legacy levels");
    // Demo migration: old trunk levels become tree levels; old leaves levels stay.
    levels={tree:raw.levels.trunk,leaves:raw.levels.leaves};
  } else {
    if(!validLevel(raw.levels.tree)||!validLevel(raw.levels.leaves))throw new Error("Corrupt levels");
    levels={tree:raw.levels.tree,leaves:raw.levels.leaves};
  }
  const growth=D.from(raw.growth),lifetime=D.from(raw.lifetime);
  if(growth.compare(lifetime)>0)throw new Error("Corrupt save balance");
  return {growth,lifetime,levels};
}
