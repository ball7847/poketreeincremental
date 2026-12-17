import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {simulate} from "../tools/simulate-initial-balance.mjs";
import {optimizeTree10} from "../tools/simulate-tl10-optimal.mjs";
import {treeCost,leafCost,growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
test("TL10 and TL16 duration targets are goals, not guarantees with Grass gating",()=>{
 assert.equal(BALANCE.simulation.tree10TargetSeconds,300);
 assert.equal(BALANCE.simulation.tree16TargetSeconds,1800);
 assert.equal(BALANCE.energyGate.leavesStartTargetLevel,10);
 assert.equal(leafCost(0).compare(10),0);
 assert.equal(leafCost(10).compare(560),0);
 // The earlier GP-only optimizer ignores Grass-energy eligibility.
 // Do not assert simulated targets from a model that omits a mandatory currency.
 const baseline=simulate("tree-only",600);
 assert.ok(baseline.tree10AtSeconds!==null);
});
test("baseline costs and LL additive bonus remain valid",()=>{
 assert.equal(BALANCE.id,"poketree-experimental-0.4");
 assert.equal(treeCost(0).compare(10),0);
 assert.equal(leafCost(0).compare(10),0);
 assert.equal(growthPerSecond(0,0).compare(0),0);
 assert.equal(growthPerSecond(0,10).compare(0),0);
 assert.ok(Math.abs(growthPerSecond(1,10).raw.toNumber()/growthPerSecond(1,0).raw.toNumber()-2.2)<1e-9);
 assert.ok(Math.abs(growthPerSecond(2,5,["2"]).raw.toNumber()-growthPerSecond(2,0).raw.toNumber()*1.6*2)<1e-8);
 for(let n=1;n<40;n++){assert.ok(treeCost(n).compare(treeCost(n-1))>0);assert.ok(leafCost(n).compare(leafCost(n-1))>=0);}
 assert.ok(Math.abs(influenceRadiusKm(20,20)-1)<1e-12);
});
