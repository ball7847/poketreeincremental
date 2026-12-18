import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {treeCost,leafCost,rootCost,growthPerSecond} from "../web-game/src/balance-model.js";
import {freshState,cost,upgradeCosts,buy,serialize,deserialize,production} from "../web-game/src/game.js";
test("TL base GP exactly follows TL*(2^TL-TL^1.1), with TL0 inactive",()=>{
 for(const level of [0,1,2,3,5,10,16,20,100]){
  const expected=level===0?0:level*(Math.pow(2,level)-Math.pow(level,1.1));
  const actual=growthPerSecond(level,0).raw.toNumber();
  assert.ok(Math.abs(actual-expected)<=1e-10*Math.max(1,expected),`TL ${level}: ${actual} vs ${expected}`);
 }
 assert.equal(growthPerSecond(1,0).compare(1),0);
 assert.equal(growthPerSecond(0,12).compare(0),0);
 assert.ok(growthPerSecond(16,5).compare(growthPerSecond(16,0))>0);
});
test("TL starter costs 10 and 17, then floor(10*3.5^(TL-1))",()=>{
 const expected=[10,17,35,122,428,1500,5252,18382];
 for(let n=0;n<expected.length;n++)assert.equal(treeCost(n).raw.toNumber(),expected[n],`TL ${n}`);
 assert.equal(treeCost(16).compare(D.from(Math.floor(10*Math.pow(3.5,15)))),0);
});
test("all three upgrade costs are floored, including discounted GP and energy gates",()=>{
 for(const id of ["tree","leaves","root"]){
  for(const n of [0,1,2,3,4,5,10,19,20,21,22]){
   const value=cost({id},n);
   assert.equal(value.compare(value.floor()),0,`${id} GP ${n}`);
   const costs=upgradeCosts(id,n);
   assert.equal(costs.growth.compare(costs.growth.floor()),0);
   assert.equal(costs.energy.compare(costs.energy.floor()),0);
  }
 }
 assert.equal(leafCost(1).compare(65),0);
 assert.equal(rootCost(1).compare(17),0);
 assert.equal(upgradeCosts("tree",19).energy.compare(10),0);
 assert.equal(upgradeCosts("tree",20).energy.compare(15),0);
 assert.equal(upgradeCosts("tree",21).energy.compare(22),0);
 // A discounted price is floored only AFTER the discount is applied.
 const discounted={...freshState(),pokemon:{weedle:1}};
 const raw=leafCost(1).raw.toNumber();
 assert.equal(cost({id:"leaves"},1,discounted).compare(Math.floor(raw*.97)),0);
});
test("10 starter GP buys TL1 and save v4 roundtrip keeps new economics",()=>{
 const fresh=freshState();
 const purchased=buy(fresh,"tree");
 assert.equal(purchased.bought,true);
 assert.equal(purchased.state.growth.compare(0),0);
 assert.equal(purchased.state.levels.tree,1);
 assert.equal(production(purchased.state).compare(1),0);
 const restored=deserialize(serialize(purchased.state));
 assert.equal(restored.levels.tree,1);
 assert.equal(production(restored).compare(1),0);
});

test("TL0 cannot spend starter GP on LL/RL and block GP production",()=>{
 const start=freshState();
 assert.equal(buy(start,"leaves").bought,false);
 assert.equal(buy(start,"root").bought,false);
 assert.equal(start.growth.compare(10),0);
 const grown=buy(start,"tree").state;
 assert.equal(buy({...grown,growth:D.from(30),lifetime:D.from(30)},"leaves").bought,false);
 assert.equal(buy({...grown,levels:{...grown.levels,tree:5},growth:D.from(30),lifetime:D.from(30)},"leaves").bought,true);
});

test("LL pricing uses linear baseline with 1.4 scaling only above LL10",()=>{
 for(const n of [0,1,2,5,9,10,11,12,15,19,20,21,25,30]){
  const expected=Math.floor((10+55*n)*Math.pow(1.4,Math.max(0,n-10)));
  assert.equal(leafCost(n).compare(expected),0,"LL "+n);
 }
 assert.equal(leafCost(0).compare(10),0);
 assert.equal(leafCost(10).compare(560),0);
 assert.equal(leafCost(20).compare(32107),0);
});
test("Grass energy is required beginning on LL10 to LL11 and equals target level",()=>{
 for(const current of [0,8,9,10,11,18,19,20,29]){
  const fee=upgradeCosts("leaves",current);
  const target=current+1;
  assert.equal(fee.energyType,"grass");
  assert.equal(fee.energy.compare(target>=11?target:0),0);
 }
 assert.equal(upgradeCosts("tree",18).energy.compare(0),0);
 assert.equal(upgradeCosts("tree",19).energy.compare(10),0);
 assert.equal(upgradeCosts("root",19).energy.compare(10),0);
 const state={...freshState(),levels:{tree:5,leaves:9,root:0},
  growth:D.from(1e9),lifetime:D.from(1e9)};
 const toTen=buy(state,"leaves");
 assert.equal(toTen.bought,true);
 assert.equal(toTen.state.levels.leaves,10);
 assert.equal(toTen.state.energy.grass.compare(0),0);
 assert.equal(buy(toTen.state,"leaves").bought,false);
 const ready={...toTen.state,energy:{...toTen.state.energy,grass:D.from(11)}};
 const purchased=buy(ready,"leaves");
 assert.equal(purchased.bought,true);
 assert.equal(purchased.state.levels.leaves,11);
 assert.equal(purchased.state.energy.grass.compare(0),0);
});
