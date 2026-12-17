import test from "node:test";
import assert from "node:assert/strict";
import {freshState,production,buy,tick,serialize,deserialize} from "../web-game/src/game.js";
import {growthPerSecond,treeCost} from "../web-game/src/balance-model.js";
test("new game starts with 10 GP and TL0 earns no GP even with leaves",()=>{
 const initial=freshState();
 assert.equal(initial.growth.compare(10),0);
 assert.equal(initial.lifetime.compare(0),0);
 assert.equal(production(initial).compare(0),0);
 for(const ll of [0,1,10,100]){
  assert.equal(growthPerSecond(0,ll).compare(0),0);
  assert.equal(production({...initial,levels:{...initial.levels,leaves:ll}}).compare(0),0);
 }
 const after=tick(initial,1,()=>0);
 assert.equal(after.growth.compare(10),0);
 assert.equal(after.lifetime.compare(0),0);
});
test("first 10 GP purchases TL1 exactly, enabling production",()=>{
 const initial=freshState();
 assert.equal(treeCost(0).compare(10),0);
 const outcome=buy(initial,"tree");
 assert.equal(outcome.bought,true);
 assert.equal(outcome.state.levels.tree,1);
 assert.equal(outcome.state.growth.compare(0),0);
 assert.ok(production(outcome.state).compare(0)>0);
 assert.equal(deserialize(serialize(outcome.state)).levels.tree,1);
});
test("existing v1-v4 saves do not receive extra starting GP",()=>{
 const old=deserialize(JSON.stringify({version:1,growth:"0",lifetime:"0",levels:{trunk:0,leaves:0}}));
 assert.equal(old.growth.compare(0),0);
 assert.equal(old.lifetime.compare(0),0);
 const current={...freshState(),growth:freshState().growth.sub(10)};
 assert.equal(deserialize(serialize(current)).growth.compare(0),0);
});
