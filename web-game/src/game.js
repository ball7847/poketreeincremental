import { LargeNumber as D } from "./large-number.js";

// DEMO ONLY: prices/effects have not been mined, balanced or user-approved.
export const UPGRADE_DEFS = Object.freeze([
  {id:"leaves",name:"잎 성장",description:"생장력 생산 ×2",base:"10",scale:"1.5"},
  {id:"trunk",name:"줄기 강화",description:"생장력 생산 ×3",base:"100",scale:"1.8"}
]);
export const SAVE_VERSION = 1;
const ZERO = D.from(0);
const MAX_LEVEL = 100000;
export function freshState() {
  return {growth:ZERO, lifetime:ZERO, levels:{leaves:0,trunk:0}};
}
export function cost(def,level) {
  if (!Number.isSafeInteger(level) || level<0 || level>MAX_LEVEL) throw new RangeError("Invalid upgrade level");
  return D.from(def.base).mul(D.from(def.scale).powInt(level));
}
export function production(state) {
  return D.from(1).mul(D.from(2).powInt(state.levels.leaves)).mul(D.from(3).powInt(state.levels.trunk));
}
export function tick(state,elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds)||elapsedSeconds<0||elapsedSeconds>1) throw new RangeError("Invalid tick length");
  const gain=production(state).mul(elapsedSeconds);
  return {...state,growth:state.growth.add(gain),lifetime:state.lifetime.add(gain)};
}
export function buy(state,id) {
  const def=UPGRADE_DEFS.find(x=>x.id===id);
  if (!def) throw new RangeError("Unknown upgrade");
  const level=state.levels[id];
  if (level>=MAX_LEVEL) return {state,bought:false};
  const price=cost(def,level);
  if (state.growth.compare(price)<0) return {state,bought:false};
  return {state:{...state,growth:state.growth.sub(price),levels:{...state.levels,[id]:level+1}},bought:true};
}
export function serialize(state) {
  return JSON.stringify({version:SAVE_VERSION,growth:state.growth.toString(),lifetime:state.lifetime.toString(),levels:state.levels});
}
export function deserialize(json) {
  const raw=JSON.parse(json);
  if (!raw || raw.version!==SAVE_VERSION || typeof raw.levels!=="object" || raw.levels===null) throw new Error("Unsupported save");
  const levels={};
  for (const def of UPGRADE_DEFS) {
    const level=raw.levels[def.id];
    if (!Number.isSafeInteger(level)||level<0||level>MAX_LEVEL) throw new Error("Corrupt level");
    levels[def.id]=level;
  }
  const growth=D.from(raw.growth),lifetime=D.from(raw.lifetime);
  if (growth.compare(lifetime)>0) throw new Error("Corrupt save");
  return {growth,lifetime,levels};
}
