import test from "node:test";
import assert from "node:assert/strict";
import {simulate} from "../tools/simulate-initial-balance.mjs";

test("synthetic early-game simulator exports only LP public amounts",()=>{
 const result=simulate("roi-affordable",2);
 assert.equal(typeof result.LPperSecond,"number");
 assert.equal(typeof result.remainingLP,"number");
 assert.equal(typeof result.spentLP,"number");
 for(const obsolete of ["growthPerSecond","remainingGrowth","spentGrowth","GP","GPcost","GPperSecond"]){
  assert.equal(Object.hasOwn(result,obsolete),false,obsolete);
 }
});
