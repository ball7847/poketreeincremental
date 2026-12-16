// PokeTree experimental economy v0.1, 2026-12-16.
// ALL NUMERIC VALUES below are provisional, NOT user-approved final balance.
// They are independent proposals inspired by incrementalheesoo's methodological
// guidance (cost curves, ROI, milestone and policy comparison), not transplanted
// figures from an original game.
export const BALANCE = Object.freeze({
  id:"poketree-experimental-0.1",
  baseGrowthPerSecond:"1",
  maxUpgradeLevel:100000,
  tree:Object.freeze({
    baseCost:"10",geometric:"1.32",quadratic:"1.012",
    productionPower:1.35
  }),
  leaves:Object.freeze({
    baseCost:"75",geometric:"1.85",quadratic:"1.01",
    productionMultiplier:"1.35"
  }),
  root:Object.freeze({
    // Type choice is temporary until the user selects the required energy type.
    costEnergyType:"grass",
    baseCost:"12",geometric:"1.42",quadratic:"1.01",
  }),
  influence:Object.freeze({
    // Derived radius in km: sqrt(base + tree*factor + root*factor
    //                             + tree*root*synergy + otherPower).
    basePower:0.12,treePower:0.095,rootPower:0.65,synergy:0.015,
    populationDensityPerKm2:0.9
  }),
  // Trial milestone coordinates only; the region system is not live yet.
  regionMilestonesKm:Object.freeze([1,2,4,7,12,20]),
  // Example only, not registered region or Pokemon content.
  exampleTypeBuffMultiplier:"1.5"
});
