import {LargeNumber as D} from "./large-number.js";
import {BALANCE} from "./balance-config.js";
import {treeCost,leafCost,rootCost,stemCost,growthPerSecond,legacyInfluenceRadiusKm,influenceExpansionPerSecond,advanceInfluenceMeters,milestoneRatePower,typeEnergyPerSecond} from "./balance-model.js";
import {SPECIES,TYPE_IDS,advanceArrival} from "./pokemon.js";
import {owns,pokemonModifiers,energyEffectMultiplier} from "./pokemon-effects.js";
export const UPGRADE_DEFS=Object.freeze([
 {id:"tree",name:"나무레벨 (TL)",description:"생명력(LP) 생산량 증가 · TL20부터 노말 에너지 추가",resource:"growth"},
 {id:"leaves",name:"잎레벨 (LL)",description:"TL2 해금 · 잎 보너스 단계당 +12%p 합연산 · LL11부터 풀 에너지(목표 레벨만큼) 추가",resource:"growth"},
 {id:"root",name:"뿌리레벨 (RL)",description:"TL10 해금 · 영향력 확장 속도 증가 · RL20부터 땅 에너지 추가",resource:"growth"},
 {id:"stem",name:"줄기레벨 (SL)",description:"TL20 해금 · LL 효과를 LL^(1+SL/20)으로 증폭",resource:"growth"}
]);
export const SAVE_VERSION=6;
const ZERO=D.from(0);
const emptyEnergy=()=>Object.fromEntries(TYPE_IDS.map(t=>[t,ZERO]));
function validLevel(n){return Number.isSafeInteger(n)&&n>=0&&n<=BALANCE.maxUpgradeLevel;}
function validCount(n){return Number.isSafeInteger(n)&&n>=0;}
export function freshState(){return {growth:D.from(10),lifetime:ZERO,levels:{tree:0,leaves:0,root:0,stem:0},pokemon:{},energy:emptyEnergy(),arrivalElapsed:0,influenceMeters:0,influenceRatePower:BALANCE.influence.ratePower,influenceMilestone:null,playSeconds:0,regions:[],autoBuy:{tree:false,leaves:false,root:false,stem:false}};}
export const unlockTreeLevel=id=>BALANCE.unlockTreeLevel[id];
export const isUpgradeUnlocked=(state,id)=>Number.isSafeInteger(unlockTreeLevel(id))&&state.levels.tree>=unlockTreeLevel(id);
export function cost(def,level,state=null){
 const base=def.id==="tree"?treeCost(level):def.id==="leaves"?leafCost(level):def.id==="root"?rootCost(level):def.id==="stem"?stemCost(level):null;
 if(!base)throw new RangeError("Unknown upgrade");
 // Apply discounts first, then floor the actual LP purchase price.
 return (state?base.mul(pokemonModifiers(state).discount[def.id]??1):base).floor();
}
// Only energy type and level threshold are approved; amounts use experimental tuning.
export function upgradeCosts(id,level,state=null){
 if(!["tree","leaves","root","stem"].includes(id)||!validLevel(level)||level>=BALANCE.maxUpgradeLevel)throw new RangeError("Invalid upgrade");
 const growth=cost({id},level,state);
 const target=level+1,energyType=BALANCE.energyGate.types[id]??null;
 const energy=id==="stem"?ZERO:id==="leaves"
   ?(target>=BALANCE.energyGate.leavesStartTargetLevel?D.from(target):ZERO)
   :(target>=BALANCE.energyGate.startTargetLevel
     ?D.from(BALANCE.energyGate.baseCost).mul(D.from(BALANCE.energyGate.geometric).powInt(target-BALANCE.energyGate.startTargetLevel)).floor():ZERO);
 return {growth,energyType,energy};
}
export function rootCosts(level){
 const fee=upgradeCosts("root",level);
 return {growth:fee.growth,ground:fee.energy};
}
export function production(state){const mod=pokemonModifiers(state);return growthPerSecond(state.levels.tree,state.levels.leaves,[],state.levels.stem??0).mul(1+mod.gpIncrease).mul(mod.gpAmplify);}
export function influence(state){return state.levels.tree===0?0:state.influenceMeters/1000*(1+pokemonModifiers(state).radiusIncrease);}
export function influenceMeters(state){return influence(state)*1000;}
export function influenceRate(state){
 if(state.levels.tree===0)return 0;
 return influenceExpansionPerSecond(state.influenceMeters,state.levels.tree,state.levels.root,state.influenceRatePower)*
  (1+pokemonModifiers(state).radiusIncrease);
}
function withFirstInfluenceMilestone(state){
 if(state.influenceMilestone||state.levels.tree<10||state.levels.root<10)return state;
 const power=milestoneRatePower(state.influenceMeters,state.levels.tree,state.levels.root);
 return {...state,influenceRatePower:power||state.influenceRatePower,
  influenceMilestone:{atSeconds:state.playSeconds,startMeters:state.influenceMeters,
    power:power||state.influenceRatePower,tree:state.levels.tree,root:state.levels.root}};
}
export function typeRates(state){
 const types=Object.fromEntries(SPECIES.map(s=>[s.id,s.types]));
 const base=typeEnergyPerSecond(state.pokemon,types),modifiers=pokemonModifiers(state);
 return Object.fromEntries(Object.entries(base).map(([type,rate])=>[type,rate.mul(energyEffectMultiplier(modifiers,type))]));
}
export function tick(state,seconds,rng=Math.random){
 if(!Number.isFinite(seconds)||seconds<0||seconds>1)throw new RangeError("Invalid tick");
 const gain=production(state).mul(seconds);
 const rates=typeRates(state);
 const energy={...state.energy};
 for(const type of TYPE_IDS)energy[type]=energy[type].add((rates[type]||ZERO).mul(seconds));
 const nextMeters=state.levels.tree===0?0:advanceInfluenceMeters(state.influenceMeters,state.levels.tree,state.levels.root,seconds,state.influenceRatePower);
 const updated={...state,growth:state.growth.add(gain),lifetime:state.lifetime.add(gain),energy,
  influenceMeters:nextMeters,playSeconds:state.playSeconds+seconds};
 const arrived=advanceArrival(updated,seconds,influence(updated),SPECIES,rng,counts=>pokemonModifiers({...updated,pokemon:counts}).arrivalIntervalMultiplier);
 return runAutoBuy(arrived);
}
export function buy(state,id){
 const def=UPGRADE_DEFS.find(x=>x.id===id);
 if(!def)throw new RangeError("Unknown upgrade");
 const level=state.levels[id];
 if(level>=BALANCE.maxUpgradeLevel)return {state,bought:false};
 // Prevent spending the 10 LP starter grant on non-producing upgrades before TL1.
 if(!isUpgradeUnlocked(state,id))return {state,bought:false};
 const fee=upgradeCosts(id,level,state),held=state.energy[fee.energyType];
 if(state.growth.compare(fee.growth)<0||(fee.energy.compare(0)>0&&(!held||held.compare(fee.energy)<0)))return {state,bought:false};
 return {state:withFirstInfluenceMilestone({...state,growth:state.growth.sub(fee.growth),
  energy:fee.energy.compare(0)>0?{...state.energy,[fee.energyType]:held.sub(fee.energy)}:state.energy,
  levels:{...state.levels,[id]:level+1}}),bought:true};
}

// A toggle is only available after Pikachu is owned; existing purchase costs apply.
// One purchase of each enabled category per simulation tick avoids unbounded loops.
export function toggleAutoBuy(state,id){
 if(!["tree","leaves","root","stem"].includes(id))throw new RangeError("Unknown automation");
 if(!owns(state,"pikachu")||!isUpgradeUnlocked(state,id))return state;
 return {...state,autoBuy:{...state.autoBuy,[id]:!state.autoBuy[id]}};
}
export function runAutoBuy(state){
 if(!owns(state,"pikachu"))return state;
 let next=state;
 for(const id of ["tree","leaves","root","stem"]){
  if(next.autoBuy?.[id])next=buy(next,id).state;
 }
 return next;
}

export function serialize(state){
 return JSON.stringify({version:SAVE_VERSION,balanceId:BALANCE.id,life:state.growth.toString(),lifetimeLife:state.lifetime.toString(),levels:{...state.levels,stem:state.levels.stem??0},pokemon:state.pokemon,energy:Object.fromEntries(TYPE_IDS.map(t=>[t,state.energy[t].toString()])),arrivalElapsed:state.arrivalElapsed,
 influenceMeters:state.influenceMeters,influenceRatePower:state.influenceRatePower,
 influenceMilestone:state.influenceMilestone,playSeconds:state.playSeconds,
 regions:state.regions,autoBuy:{...state.autoBuy,stem:state.autoBuy.stem??false}});
}
export function deserialize(json){
 const raw=JSON.parse(json);
 if(!raw||![1,2,3,4,5,6].includes(raw.version)||!raw.levels||typeof raw.levels!=="object")throw new Error("Unsupported save");
 const state=freshState();
 const levels=raw.version===1?{tree:raw.levels.trunk,leaves:raw.levels.leaves,root:0,stem:0}:{tree:raw.levels.tree,leaves:raw.levels.leaves,root:raw.version>=3?raw.levels.root:0,stem:raw.levels.stem??0};
 if(!Object.values(levels).every(validLevel))throw new Error("Corrupt levels");
 // v1–v4 used growth/lifetime; v5 writes life/lifetimeLife with identical values.
 const growth=D.from(raw.version>=5?raw.life:raw.growth),lifetime=D.from(raw.version>=5?raw.lifetimeLife:raw.lifetime);
 // The 10 LP starter grant is not earned and is excluded from lifetime LP.
 if(growth.compare(lifetime.add(10))>0)throw new Error("Corrupt save balance");
 if(raw.version<3)return {...state,growth,lifetime,levels,
  influenceMeters:levels.tree===0?0:legacyInfluenceRadiusKm(levels.tree,levels.root)*1000};
 if(!raw.pokemon||typeof raw.pokemon!=="object"||Array.isArray(raw.pokemon))throw new Error("Corrupt Pokemon");
 const known=new Set(SPECIES.map(s=>s.id));
 for(const [id,n] of Object.entries(raw.pokemon))if(!known.has(id)||!validCount(n))throw new Error("Corrupt Pokemon count");
 if(!raw.energy||typeof raw.energy!=="object"||Array.isArray(raw.energy))throw new Error("Corrupt energy");
 const energy={};
 for(const type of TYPE_IDS)energy[type]=D.from(raw.energy[type]);
 if(!Number.isFinite(raw.arrivalElapsed)||raw.arrivalElapsed<0)throw new Error("Corrupt arrival timer");
 if(!Array.isArray(raw.regions)||raw.regions.length!==0)throw new Error("Unsupported region data");
 let autoBuy=state.autoBuy;
 if(raw.version>=4){
  if(!raw.autoBuy||typeof raw.autoBuy!=="object"||Array.isArray(raw.autoBuy)||
    !["leaves,root,tree","leaves,root,stem,tree"].includes(Object.keys(raw.autoBuy).sort().join(","))||
    !Object.values(raw.autoBuy).every(v=>typeof v==="boolean"))throw new Error("Corrupt automation");
  autoBuy={...state.autoBuy,...raw.autoBuy};
  if(!raw.pokemon.pikachu)autoBuy={tree:false,leaves:false,root:false,stem:false};
 }
 let influenceMetersValue,influenceRatePowerValue=BALANCE.influence.ratePower,
  influenceMilestone=null,playSeconds=0;
 if(raw.version===6){
  if(!Number.isFinite(raw.influenceMeters)||raw.influenceMeters<0||
    !Number.isFinite(raw.influenceRatePower)||raw.influenceRatePower<=0||
    !Number.isFinite(raw.playSeconds)||raw.playSeconds<0)throw new Error("Corrupt influence state");
  influenceMetersValue=levels.tree===0?0:raw.influenceMeters;influenceRatePowerValue=raw.influenceRatePower;playSeconds=raw.playSeconds;
  if(raw.influenceMilestone!==null){
   const m=raw.influenceMilestone;
   if(!m||typeof m!=="object"||!Number.isFinite(m.atSeconds)||m.atSeconds<0||
    m.atSeconds>playSeconds||!Number.isFinite(m.startMeters)||m.startMeters<0||
    !Number.isFinite(m.power)||m.power<=0||
    !validLevel(m.tree)||!validLevel(m.root)||m.tree<10||m.root<10)throw new Error("Corrupt influence milestone");
   influenceMilestone={atSeconds:m.atSeconds,startMeters:m.startMeters,power:m.power,tree:m.tree,root:m.root};
  }
 }else{
  // Historical snapshots had no accumulated influence. Preserve their effective
  // legacy base radius at load; future seconds use new accumulated growth.
  influenceMetersValue=levels.tree===0?0:legacyInfluenceRadiusKm(levels.tree,levels.root)*1000;
 }
 const migrated={...state,growth,lifetime,levels,pokemon:{...raw.pokemon},energy,arrivalElapsed:raw.arrivalElapsed,autoBuy,
  influenceMeters:influenceMetersValue,influenceRatePower:influenceRatePowerValue,
  influenceMilestone,playSeconds};
 return raw.version===6?migrated:withFirstInfluenceMilestone(migrated);
}
