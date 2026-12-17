import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {simulate} from "../tools/simulate-initial-balance.mjs";
import {treeCost,leafCost,growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
test("TL10 360-second goal is documented and simulated without Pokemon",()=>{
 assert.equal(BALANCE.simulation.tree10TargetSeconds,360);
 const result=simulate("roi-affordable",600);
 assert.ok(result.treeLevel>0&&result.leafLevel>=0);
 assert.ok(result.tree10AtSeconds!==null);
 assert.ok(Math.abs(result.tree10AtSeconds-360)<=2,"TL10 achieved at "+result.tree10AtSeconds+" s");
});
test("baseline costs and LL additive bonus remain valid",()=>{
 assert.equal(BALANCE.id,"poketree-experimental-0.4");
 assert.equal(treeCost(0).compare(10),0);
 assert.equal(leafCost(0).compare(1),0);
 assert.equal(growthPerSecond(0,0).compare(0),0);
 assert.equal(growthPerSecond(0,10).compare(0),0);
 assert.ok(Math.abs(growthPerSecond(1,10).raw.toNumber()/growthPerSecond(1,0).raw.toNumber()-2.2)<1e-9);
 assert.ok(Math.abs(growthPerSecond(2,5,["2"]).raw.toNumber()-growthPerSecond(2,0).raw.toNumber()*1.6*2)<1e-8);
 for(let n=1;n<40;n++){assert.ok(treeCost(n).compare(treeCost(n-1))>0);assert.ok(leafCost(n).compare(leafCost(n-1))>=0);}
 assert.ok(Math.abs(influenceRadiusKm(20,20)-1)<1e-12);
});
