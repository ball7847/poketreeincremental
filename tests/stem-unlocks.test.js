import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {stemCost,effectiveLeafLevel,growthPerSecond} from "../web-game/src/balance-model.js";
import {freshState,buy,cost,production,serialize,deserialize,isUpgradeUnlocked,upgradeCosts,toggleAutoBuy,runAutoBuy} from "../web-game/src/game.js";

test("SL cost starts at 1e5 with x10 every level; GP only",()=>{
 for(const [lv,expected] of [[0,100000],[1,1000000],[2,10000000],[3,100000000],[5,10000000000]]){
  assert.equal(stemCost(lv).compare(expected),0);
  assert.equal(upgradeCosts("stem",lv).energy.compare(0),0);
  assert.equal(cost({id:"stem"},lv).compare(expected),0);
 }
 assert.equal(upgradeCosts("stem",0).energyType,null);
});
test("SL exponent is 1+SL/20 and amplifies only LL effect",()=>{
 for(const sl of [0,1,2,5,10,20]){
  const expected=Math.pow(20,1+sl/20);
  assert.ok(Math.abs(effectiveLeafLevel(20,sl).raw.toNumber()-expected)<1e-8);
  const ratio=growthPerSecond(20,20,[],sl).raw.toNumber()/growthPerSecond(20,0).raw.toNumber();
  assert.ok(Math.abs(ratio-(1+0.12*expected))<1e-8);
 }
 assert.equal(effectiveLeafLevel(0,10).compare(0),0);
 assert.equal(effectiveLeafLevel(1,20).compare(1),0);
 assert.equal(growthPerSecond(0,20,[],10).compare(0),0);
 assert.equal(growthPerSecond(20,20).compare(growthPerSecond(20,20,[],0)),0);
 assert.throws(()=>stemCost(-1),RangeError);
 assert.throws(()=>growthPerSecond(20,20,[],1.1),RangeError);
});
test("LL2 RL10 SL20 unlocked strictly at those TLs",()=>{
 const start=freshState();
 assert.deepEqual(start.levels,{tree:0,leaves:0,root:0,stem:0});
 assert.equal(isUpgradeUnlocked(start,"tree"),true);
 for(const [id,tl] of [["leaves",2],["root",10],["stem",20]]){
  const before={...start,levels:{...start.levels,tree:tl-1},growth:D.from(1e10),lifetime:D.from(1e10)};
  const after={...before,levels:{...before.levels,tree:tl}};
  assert.equal(isUpgradeUnlocked(before,id),false);
  assert.equal(buy(before,id).bought,false);
  assert.equal(isUpgradeUnlocked(after,id),true);
  const purchased=buy(after,id);
  assert.equal(purchased.bought,true);
  assert.equal(purchased.state.levels[id],1);
 }
});
test("SL first purchase changes GP/s at TL20 with LL, no consumption of type energy",()=>{
 const base={...freshState(),levels:{tree:20,leaves:20,root:0,stem:0},growth:D.from(1e8),lifetime:D.from(1e8)};
 const before=production(base);
 const bought=buy(base,"stem");
 assert.equal(bought.bought,true);
 assert.equal(bought.state.levels.stem,1);
 assert.equal(bought.state.growth.compare(D.from(1e8).sub(100000)),0);
 assert.deepEqual(bought.state.energy,base.energy);
 assert.ok(production(bought.state).compare(before)>0);
});
test("old v1/v4 save migrates to stem 0, v4 roundtrip retains stem and Pikachu automation",()=>{
 const legacy=deserialize(JSON.stringify({version:1,levels:{trunk:5,leaves:2},growth:"100",lifetime:"100"}));
 assert.equal(legacy.levels.stem,0);
 const old={...JSON.parse(serialize(freshState())),levels:{tree:20,leaves:20,root:10},
  autoBuy:{tree:false,leaves:false,root:false}};
 const migrated=deserialize(JSON.stringify(old));
 assert.equal(migrated.levels.stem,0);
 assert.equal(migrated.autoBuy.stem,false);
 const enhanced={...migrated,pokemon:{pikachu:1}};
 const active=toggleAutoBuy(enhanced,"stem");
 assert.equal(active.autoBuy.stem,true);
 const upgraded=deserialize(serialize({...active,levels:{...active.levels,stem:3}}));
 assert.equal(upgraded.levels.stem,3);
 assert.equal(upgraded.autoBuy.stem,true);
 assert.equal(runAutoBuy({...active,growth:D.from(1e8),lifetime:D.from(1e8)}).levels.stem,1);
 assert.equal(toggleAutoBuy({...active,levels:{...active.levels,tree:19},autoBuy:{...active.autoBuy,stem:false}},"stem").autoBuy.stem,false);
});
