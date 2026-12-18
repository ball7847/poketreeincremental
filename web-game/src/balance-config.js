// PokeTree experimental economy v0.4 (updated 2026-12-17).
// LL: linear LP cost with added 1.4x scaling beyond LL10. Energy gate at target LL11 (LL10 -> 11).
export const BALANCE = Object.freeze({
  id:"poketree-experimental-0.4",
  simulation:Object.freeze({purchaseCheckIntervalSeconds:0.25,tree10TargetSeconds:300,tree16TargetSeconds:1800}),
  baseGrowthPerSecond:"1",
  maxUpgradeLevel:100000,
  tree:Object.freeze({
    baseCost:"10",geometric:"3.5",initialCosts:Object.freeze(["10","17"]),
    productionBase:"2",productionSubtractionPower:1.1
  }),
  leaves:Object.freeze({
    baseCost:"10",linearIncrement:"55",scalingStartLevel:10,scalingMultiplier:"1.4",
    additiveBonusPerLevel:"0.12"
  }),
  unlockTreeLevel:Object.freeze({tree:0,leaves:2,root:10,stem:20}),
  stem:Object.freeze({baseCost:"100000",geometric:"10",exponentPerLevel:"0.05"}),
  root:Object.freeze({
    // LP root price is experimental; Ground energy is required from target RL20.
    baseCost:"12",geometric:"1.42",quadratic:"1.01"
  }),
  // LL target level 11+ uses exactly the target level in Grass energy. TL/RL retain provisional target-20 gate.
  energyGate:Object.freeze({startTargetLevel:20,baseCost:"10",geometric:"1.5",leavesStartTargetLevel:11,leavesCostMode:"target-level",types:Object.freeze({tree:"normal",leaves:"grass",root:"ground"})}),
  influence:Object.freeze({
    basePower:0.12,treePower:0.014,rootPower:0.025,synergy:0.00025, // legacy v1-v5 migration only
    ratePower:8,dragMeters:100,targetMeters:1000,targetSeconds:600,
    populationDensityPerKm2:0.9
  }),
  regionMilestonesKm:Object.freeze([1,2,4,7,12,20]),
  exampleTypeBuffMultiplier:"1.5"
});
