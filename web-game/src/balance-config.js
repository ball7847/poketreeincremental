// PokeTree experimental economy v0.4 (updated 2026-12-17).
// LL price calibrated to the exploratory 360-second TL10 ROI-policy simulation goal (no Pokemon).
export const BALANCE = Object.freeze({
  id:"poketree-experimental-0.4",
  simulation:Object.freeze({purchaseCheckIntervalSeconds:0.25,tree10TargetSeconds:360}),
  baseGrowthPerSecond:"1",
  maxUpgradeLevel:100000,
  tree:Object.freeze({
    baseCost:"10",geometric:"3.5",
    productionBase:"2",productionSubtractionPower:1.1
  }),
  leaves:Object.freeze({
    baseCost:"1",geometric:"1.29",quadratic:"1.034",
    additiveBonusPerLevel:"0.12"
  }),
  root:Object.freeze({
    // GP root price is experimental; Ground energy is required from target RL20.
    baseCost:"12",geometric:"1.42",quadratic:"1.01"
  }),
  // Energy types and level 20 gates are approved; numeric energy costs are provisional.
  energyGate:Object.freeze({startTargetLevel:20,baseCost:"10",geometric:"1.5",types:Object.freeze({tree:"normal",leaves:"grass",root:"ground"})}),
  influence:Object.freeze({
    basePower:0.12,treePower:0.014,rootPower:0.025,synergy:0.00025,
    populationDensityPerKm2:0.9
  }),
  regionMilestonesKm:Object.freeze([1,2,4,7,12,20]),
  exampleTypeBuffMultiplier:"1.5"
});
