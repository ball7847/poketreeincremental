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
test("TL next level costs floor(10*3.5^TL)",()=>{
 const expected=[10,35,122,428,1500,5252,18382];
 for(let n=0;n<expected.length;n++)assert.equal(treeCost(n).raw.toNumber(),expected[n],`TL ${n}`);
 assert.equal(treeCost(16).compare(D.from(Math.floor(10*Math.pow(3.5,16)))),0);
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
 assert.equal(leafCost(1).compare(23),0);
 assert.equal(rootCost(1).compare(17),0);
 assert.equal(upgradeCosts("tree",19).energy.compare(10),0);
 assert.equal(upgradeCosts("tree",20).energy.compare(15),0);
 assert.equal(upgradeCosts("tree",21).energy.compare(22),0);
 // A discounted price is floored only AFTER the discount is applied.
 const discounted={...freshState(),pokemon:{weedle:1}};
 const raw=leafCost(1).raw.toNumber();
 assert.equal(cost({id:"leaves"},1,discounted).compare(Math.floor(raw*.95)),0);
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
 assert.equal(buy({...grown,growth:D.from(30),lifetime:D.from(30)},"leaves").bought,true);
});

test("LL pricing is a single 2.35 geometric curve at every level without a breakpoint",()=>{
 for(const n of [0,1,2,5,9,10,11,15,19,20,21,25,30]){
  const expected=Math.floor(10*Math.pow(2.35,n));
  assert.equal(leafCost(n).compare(expected),0,"LL "+n);
 }
 assert.equal(leafCost(0).compare(10),0);
 assert.equal(leafCost(20).compare(263850089),0);
});
