import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {simulate} from "../tools/simulate-initial-balance.mjs";
import {treeCost,leafCost,growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
test("growth simulation is exploratory, with no mandatory TL10 timestamp",()=>{
 assert.equal(BALANCE.goal,undefined);
 const result=simulate("roi-affordable",600);
 assert.ok(result.treeLevel>0&&result.leafLevel>=0);
 assert.ok(result.events.every(x=>x.level!==10));
});
test("baseline costs and LL additive bonus remain valid",()=>{
 assert.equal(BALANCE.id,"poketree-experimental-0.4");
 assert.equal(treeCost(0).compare(10),0);
 assert.equal(leafCost(0).compare(80),0);
 assert.equal(growthPerSecond(0,0).compare(0),0);
 assert.equal(growthPerSecond(0,10).compare(0),0);
 assert.ok(Math.abs(growthPerSecond(1,10).raw.toNumber()/growthPerSecond(1,0).raw.toNumber()-4.5)<1e-9);
 assert.ok(Math.abs(growthPerSecond(2,5,["2"]).raw.toNumber()-growthPerSecond(2,0).raw.toNumber()*2.75*2)<1e-8);
 for(let n=1;n<40;n++){assert.ok(treeCost(n).compare(treeCost(n-1))>0);assert.ok(leafCost(n).compare(leafCost(n-1))>0);}
 assert.ok(Math.abs(influenceRadiusKm(20,20)-1)<1e-12);
});
