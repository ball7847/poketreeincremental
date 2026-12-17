import {LargeNumber as D} from "./large-number.js";
import {BALANCE} from "./balance-config.js";

function integerLevel(value) {
  if (!Number.isSafeInteger(value)||value<0||value>BALANCE.maxUpgradeLevel) throw new RangeError("Invalid upgrade level");
  return value;
}
function scaledPrice(params,level) {
  const n=integerLevel(level);
  return D.from(params.baseCost)
    .mul(D.from(params.geometric).powInt(n))
    .mul(D.from(params.quadratic).powInt(n*n)).floor();
}
export const treeCost = level => {
  const n=integerLevel(level);
  return D.from(BALANCE.tree.baseCost).mul(D.from(BALANCE.tree.geometric).powInt(n)).floor();
};
export const leafCost = level => {
  const n=integerLevel(level),params=BALANCE.leaves;
  const linear=D.from(params.baseCost).add(D.from(params.linearIncrement).mul(n));
  const scaledLevels=Math.max(0,n-params.scalingStartLevel);
  return linear.mul(D.from(params.scalingMultiplier).powInt(scaledLevels)).floor();
};
export const rootCost = level => scaledPrice(BALANCE.root,level);
export const stemCost = level => D.from(BALANCE.stem.baseCost).mul(D.from(BALANCE.stem.geometric).powInt(integerLevel(level))).floor();
export function effectiveLeafLevel(leafLevel,stemLevel=0){
 integerLevel(leafLevel);integerLevel(stemLevel);
 if(leafLevel===0)return D.from(0);
 const exponent=1+stemLevel*Number(BALANCE.stem.exponentPerLevel);
 return D.from(D.from(leafLevel).raw.pow(exponent));
}

export function growthPerSecond(treeLevel,leafLevel,otherMultipliers=[],stemLevel=0) {
  integerLevel(treeLevel);integerLevel(leafLevel);integerLevel(stemLevel);
  if (!Array.isArray(otherMultipliers)) throw new TypeError("Expected multipliers array");
  if (treeLevel===0) return D.from(0);
  const exponential=D.from(BALANCE.tree.productionBase).powInt(treeLevel);
  const correction=D.from(D.from(treeLevel).raw.pow(BALANCE.tree.productionSubtractionPower));
  let result=exponential.sub(correction).mul(treeLevel).mul(BALANCE.baseGrowthPerSecond);
  result=result.mul(D.from(1).add(D.from(BALANCE.leaves.additiveBonusPerLevel).mul(effectiveLeafLevel(leafLevel,stemLevel))));
  for(const multiplier of otherMultipliers) result=result.mul(D.from(multiplier));
  return result;
}
export function influenceRadiusKm(treeLevel,rootLevel,otherPower=0) {
  integerLevel(treeLevel);integerLevel(rootLevel);
  if(!Number.isFinite(otherPower)||otherPower<0) throw new RangeError("Invalid influence bonus");
  const p=BALANCE.influence;
  const power=p.basePower + treeLevel*p.treePower + rootLevel*p.rootPower +
    treeLevel*rootLevel*p.synergy + otherPower;
  if(!Number.isFinite(power)) throw new RangeError("Influence overflow");
  return Math.sqrt(power);
}
export function influenceAreaKm2(radiusKm) {
  if(!Number.isFinite(radiusKm)||radiusKm<0) throw new RangeError("Invalid radius");
  return Math.PI*radiusKm*radiusKm;
}
export function provisionalPokemonCapacity(radiusKm) {
  // Experimental area-derived capacity, NOT automatic Pokemon settlement.
  const count=Math.floor(influenceAreaKm2(radiusKm)*BALANCE.influence.populationDensityPerKm2);
  if(!Number.isSafeInteger(count)) throw new RangeError("Population capacity exceeds safe integer; model upgrade required");
  return count;
}
export function milestonesReached(radiusKm) {
  if(!Number.isFinite(radiusKm)||radiusKm<0) throw new RangeError("Invalid radius");
  return BALANCE.regionMilestonesKm.filter(km=>radiusKm>=km);
}
export function typeEnergyPerSecond(pokemonCounts,speciesTypes,typeBuffs={}) {
  // Pokemon count is an integer or magnitude string. Species/type definitions
  // will be moved into data files in the separate content implementation phase.
  const result={};
  for (const [speciesId,quantity] of Object.entries(pokemonCounts)) {
    const types=speciesTypes[speciesId];
    if(!Array.isArray(types)||types.length<1||types.length>2||new Set(types).size!==types.length)
      throw new RangeError("Invalid species types for "+speciesId);
    const count=D.from(quantity);
    for (const type of types) {
      if (typeof type!=="string" || !/^[a-z]+$/.test(type)) throw new RangeError("Invalid type");
      result[type]=(result[type]??D.from(0)).add(count);
    }
  }
  for (const [type,multipliers] of Object.entries(typeBuffs)) {
    if(!Array.isArray(multipliers)) throw new TypeError("Type buffs must be arrays");
    if(!(type in result)) result[type]=D.from(0);
    for(const multiplier of multipliers) result[type]=result[type].mul(D.from(multiplier));
  }
  return result;
}
