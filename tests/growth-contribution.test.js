import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
import {freshState,production,influence} from "../web-game/src/game.js";
test("LL adds 12 percentage points per level, not compounding",()=>{
 assert.equal(BALANCE.leaves.additiveBonusPerLevel,"0.12");
 for(const [ll,multiplier] of [[0,1],[1,1.12],[5,1.6],[10,2.2],[20,3.4]]){
  const base=growthPerSecond(5,0).raw.toNumber();
  const actual=growthPerSecond(5,ll).raw.toNumber();
  assert.ok(Math.abs(actual/base-multiplier)<1e-10,"LL "+ll);
 }
 assert.equal(growthPerSecond(0,20).compare(0),0);
});
test("RL contributes a TL-dependent and diminishing increase in radius",()=>{
 const r=(t,rl)=>influenceRadiusKm(t,rl);
 assert.ok(Math.abs(r(20,20)-1)<1e-12);
 const first=r(20,1)-r(20,0);
 const last=r(20,20)-r(20,19);
 assert.ok(first>last);
 assert.ok(Math.abs(first-(Math.sqrt(.43)-Math.sqrt(.4)))<1e-12);
 assert.ok(Math.abs(last-(1-Math.sqrt(.97)))<1e-12);
 const state={...freshState(),levels:{tree:20,leaves:10,root:20}};
 const zero={...state,levels:{...state.levels,root:0}};
 assert.ok(Math.abs((influence(state)-influence(zero))-(1-Math.sqrt(.4)))<1e-12);
 assert.ok(Math.abs(production(state).raw.toNumber()/growthPerSecond(20,0).raw.toNumber()-2.2)<1e-10);
});
test("Mankey influence bonus changes total and RL contribution by same multiplier",()=>{
 const state={...freshState(),levels:{tree:20,leaves:0,root:20},pokemon:{mankey:1}};
 const zero={...state,levels:{...state.levels,root:0}};
 const increase=influence(state)-influence(zero);
 assert.ok(Math.abs(increase-(1-Math.sqrt(.4))*1.05)<1e-12);
});
