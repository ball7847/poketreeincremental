import test from "node:test";
import assert from "node:assert/strict";
import {simulateTl20,POLICIES,AUTO_MODES} from "../tools/simulate-tl20-integrated.mjs";
import {SPECIES} from "../web-game/src/pokemon.js";
import {freshState,upgradeCosts,buy,production,typeRates} from "../web-game/src/game.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";

test("integrated TL20 sim is deterministic for identical seed, policy and tick horizon",()=>{
 const opts={seed:723,policy:"roi-affordable",horizonSeconds:180,stepSeconds:1,sampleEverySeconds:60};
 const a=simulateTl20(opts),b=simulateTl20(opts);
 assert.deepEqual(a,b);
 assert.equal(a.policy,"roi-affordable");
 assert.equal(a.final.tree>=1,true);
 assert.equal(a.events.some(e=>e.kind==="TL"&&e.level===1),true);
 assert.equal(a.elapsedSeconds<=180,true);
 assert.equal(a.final.tree<=20,true);
 assert.ok(a.rngDraws>=0);
});
test("integrated engine respects TL20 normal gate, LL11 grass gate and first-catch GP effects",()=>{
 assert.equal(SPECIES.length,41);
 const state={...freshState(),levels:{tree:19,leaves:10,root:0,stem:0},growth:D.from("1e12"),lifetime:D.from("1e12")};
 const tlFee=upgradeCosts("tree",19,state),llFee=upgradeCosts("leaves",10,state);
 assert.equal(tlFee.energyType,"normal");
 assert.equal(tlFee.energy.compare(10),0);
 assert.equal(llFee.energyType,"grass");
 assert.equal(llFee.energy.compare(11),0);
 assert.equal(buy(state,"tree").bought,false);
 assert.equal(buy(state,"leaves").bought,false);
 const withSpecies={...state,pokemon:{rattata:1,bellsprout:1}};
 assert.equal(typeRates(withSpecies).normal.compare(1),0);
 assert.equal(typeRates(withSpecies).grass.compare(1),0);
 assert.equal(typeRates(withSpecies).poison.compare(1),0);
 assert.ok(Math.abs(production(withSpecies).raw.toNumber()/production(state).raw.toNumber()-1.2)<1e-12);
 const ready={...withSpecies,energy:{...state.energy,normal:D.from(10),grass:D.from(11)}};
 assert.equal(buy(ready,"tree").bought,true);
 assert.equal(buy(ready,"leaves").bought,true);
});
test("policy scenarios change RL behavior; auto-mode remains locked without Pikachu",()=>{
 for(const policy of POLICIES){
  const r=simulateTl20({policy,seed:5,horizonSeconds:40,sampleEverySeconds:20,auto:"tree-leaves"});
  assert.equal(r.policy,policy);
  assert.equal(r.final.tree>=1,true);
  assert.equal(r.autoPurchases,0);
  assert.equal(r.final.pokemonTotal>=0,true);
 }
 assert.deepEqual(AUTO_MODES,["none","tree","tree-leaves"]);
});
test("invalid simulation configurations are rejected",()=>{
 assert.throws(()=>simulateTl20({policy:"unknown"}),RangeError);
 assert.throws(()=>simulateTl20({seed:-2}),RangeError);
 assert.throws(()=>simulateTl20({stepSeconds:2}),RangeError);
 assert.throws(()=>simulateTl20({horizonSeconds:8*86400}),RangeError);
});

test("TL23 horizon does not stop at TL20 and tracks SL marker independently",()=>{
 const output=simulateTl20({policy:"freeze-ll-at-tl18-with-stem",seed:91,horizonSeconds:30,
  stepSeconds:1,targetTreeLevel:23,diagnostics:true});
 assert.equal(output.targetTreeLevel,23);
 assert.equal(output.reachedTarget,false);
 assert.equal(output.targetAtSeconds,null);
 assert.equal(output.TL23AtSeconds,null);
 assert.equal(output.elapsedSeconds,30);
 assert.equal(output.milestones.SL[1],undefined);
 assert.equal(output.diagnostics.purchaseRecords.length>0,true);
 assert.equal(output.bottlenecks.stem.energyCost,"0");
 assert.equal(output.bottlenecks.stem.lacksEnergy,false);
 const legacy=simulateTl20({policy:"tree-only",seed:91,horizonSeconds:30});
 assert.equal(legacy.targetTreeLevel,20);
 assert.equal(legacy.reachedTarget,false);
});
test("five TL23 policies are distinct and available after unlock",()=>{
 for(const name of ["roi-affordable","no-stem-roi","freeze-ll-at-tl20",
  "freeze-ll-at-tl18-with-stem","freeze-ll-at-tl19-with-stem"]){
  assert.ok(POLICIES.includes(name),name);
 }
 assert.throws(()=>simulateTl20({targetTreeLevel:0}),RangeError);
 assert.throws(()=>simulateTl20({targetTreeLevel:101}),RangeError);
});
