// PokeTree experimental economy v0.4 (2026-12-16).
// NUMBERS REMAIN PROVISIONAL. Measured calibration target: tree Lv.10 at 300 s
// under synthetic 0.25-second ROI-affordable purchase-check policy.
export const BALANCE = Object.freeze({
  id:"poketree-experimental-0.4",
  goal:Object.freeze({
    treeLevel:10, targetGameSeconds:300,toleranceGameSeconds:5,
    policy:"roi-affordable",purchaseCheckIntervalSeconds:0.25
  }),
  baseGrowthPerSecond:"1",
  maxUpgradeLevel:100000,
  tree:Object.freeze({
    baseCost:"10",geometric:"1.76",quadratic:"1.012",
    productionPower:1.35
  }),
  leaves:Object.freeze({
    baseCost:"80",geometric:"1.85",quadratic:"1.01",
    additiveBonusPerLevel:"0.35"
  }),
  root:Object.freeze({
    // Type choice not yet approved. Numeric formula only: not purchasable in UI.
    costEnergyType:"grass",
    baseCost:"12",geometric:"1.42",quadratic:"1.01"
  }),
  influence:Object.freeze({
    basePower:0.12,treePower:0.014,rootPower:0.025,synergy:0.00025,
    populationDensityPerKm2:0.9
  }),
  regionMilestonesKm:Object.freeze([1,2,4,7,12,20]),
  exampleTypeBuffMultiplier:"1.5"
});
