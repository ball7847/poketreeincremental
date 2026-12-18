import test from "node:test";
import assert from "node:assert/strict";
import {BALANCE} from "../web-game/src/balance-config.js";
import {growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
import {freshState,production,influence,influenceRate,tick} from "../web-game/src/game.js";
test("LL adds 12 percentage points per level, not compounding",()=>{
 assert.equal(BALANCE.leaves.additiveBonusPerLevel,"0.12");
 for(const [ll,multiplier] of [[0,1],[1,1.12],[5,1.6],[10,2.2],[20,3.4]]){
  const base=growthPerSecond(5,0).raw.toNumber();
  const actual=growthPerSecond(5,ll).raw.toNumber();
  assert.ok(Math.abs(actual/base-multiplier)<1e-10,"LL "+ll);
 }
 assert.equal(growthPerSecond(0,20).compare(0),0);
});
test("RL expands faster with unchanged stored influence; growing distance reduces speed",()=>{
 const base={...freshState(),influenceMeters:500,levels:{tree:20,leaves:10,root:0,stem:0}};
 const rooted={...base,levels:{...base.levels,root:20}};
 assert.equal(influence(base),.5);
 assert.equal(influence(rooted),.5);
 assert.ok(influenceRate(rooted)>influenceRate(base));
 assert.ok(influenceRate({...rooted,influenceMeters:900})<influenceRate(rooted));
 const next=tick(rooted,1,()=>0.5);
 assert.ok(influence(next)>influence(rooted));
 assert.ok(Math.abs(production(rooted).raw.toNumber()/growthPerSecond(20,0).raw.toNumber()-2.2)<1e-10);
});
test("Mankey gives 5 percent more effective influence without rewriting stored meters",()=>{
 const base={...freshState(),influenceMeters:900,levels:{tree:20,leaves:0,root:20,stem:0}};
 const monkey={...base,pokemon:{mankey:1}};
 assert.equal(monkey.influenceMeters,base.influenceMeters);
 assert.ok(Math.abs(influence(monkey)/influence(base)-1.05)<1e-12);
 assert.ok(Math.abs(influenceRate(monkey)/influenceRate(base)-1.05)<1e-12);
});
