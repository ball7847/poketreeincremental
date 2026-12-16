import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {simulate,targetTreeTime} from "../tools/simulate-initial-balance.mjs";
import {treeCost,leafCost,growthPerSecond} from "../web-game/src/balance-model.js";

test("tree level 10 at 5 min in explicitly specified ROI policy",()=>{
  const result=simulate(BALANCE.goal.policy,600);
  const observed=targetTreeTime(result);
  assert.notEqual(observed,null);
  assert.ok(Math.abs(observed-300)<=BALANCE.goal.toleranceGameSeconds,
    "Expected Lv10 around 300s but saw "+observed);
  assert.ok(result.events.some(x=>x.event==="tree"&&x.level===1&&x.atSeconds<=15),
    "Initial reinforcement should still be available quickly");
});
test("longer tree-only policy documented, not conflated with goal",()=>{
  const result=simulate("tree-only",900);
  const observed=targetTreeTime(result);
  assert.ok(observed!==null&&observed>300);
});
test("balanced economy still monotone and rewards both investments",()=>{
  assert.equal(BALANCE.id,"poketree-experimental-0.4");
  assert.equal(treeCost(0).compare(10),0);
  assert.equal(leafCost(0).compare(75),0);
  assert.equal(growthPerSecond(0,0).compare(1),0);
  for(let n=1;n<40;n++){
    assert.ok(treeCost(n).compare(treeCost(n-1))>0);
    assert.ok(leafCost(n).compare(leafCost(n-1))>0);
  }
});

test("leaf bonuses add within LL and remain multiplicative with TL and external buffs",()=>{
 const base=growthPerSecond(0,0);
 assert.ok(Math.abs(growthPerSecond(0,2).raw.toNumber()-1.7)<1e-9);
 assert.ok(Math.abs(growthPerSecond(0,10).raw.toNumber()-4.5)<1e-9);
 assert.ok(Math.abs(growthPerSecond(1,2,["2"]).raw.toNumber()-growthPerSecond(1,0).raw.toNumber()*1.7*2)<1e-8);
 assert.equal(base.compare(1),0);
});
