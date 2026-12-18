import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {BALANCE} from "../web-game/src/balance-config.js";
import {advanceInfluenceMeters,influenceExpansionPerSecond} from "../web-game/src/balance-model.js";
import {freshState,tick,buy,influence,influenceMeters,influenceRate,serialize,deserialize} from "../web-game/src/game.js";
import {eligibleSpecies,SPECIES,arrivalIntervalSeconds} from "../web-game/src/pokemon.js";
import {encodeSaveCode,parseSaveCode,PREVIOUS_SAVE_CODE_PREFIX,SAVE_CODE_PREFIX} from "../web-game/src/save-code.js";
const wealthy=()=>({...freshState(),growth:D.from("1e50"),lifetime:D.from("1e50")});
function advance(state,seconds){for(let i=0;i<seconds;i++)state=tick(state,1,()=>0.5);return state;}
test("TL and RL increase speed; higher influence decreases instantaneous speed",()=>{
 const r=123;
 const base=influenceExpansionPerSecond(r,3,2);
 assert.ok(influenceExpansionPerSecond(r,4,2)>base);
 assert.ok(influenceExpansionPerSecond(r,3,3)>base);
 assert.ok(influenceExpansionPerSecond(r+100,3,2)<base);
 assert.ok(advanceInfluenceMeters(0,3,2,1)>0);
 assert.ok(advanceInfluenceMeters(0,3,2,1)<advanceInfluenceMeters(0,4,2,1));
});
test("incremental influence integrates consistently across .25 and 1-second ticks",()=>{
 const s={...freshState(),levels:{...freshState().levels,tree:10,root:9}};
 const one=advanceInfluenceMeters(s.influenceMeters,10,9,1);
 let quarter=s.influenceMeters;
 for(let i=0;i<4;i++)quarter=advanceInfluenceMeters(quarter,10,9,0.25);
 assert.ok(Math.abs(one-quarter)<1e-9);
 let after=tick(s,1,()=>0.5);
 assert.ok(Math.abs(after.influenceMeters-one)<1e-9);
});
test("TL10 + RL10 acquisition milestone reaches 1000m in exactly 600s if levels stay fixed",()=>{
 const s={...wealthy(),levels:{tree:10,leaves:0,root:9,stem:0},influenceMeters:120,playSeconds:730};
 const acquired=buy(s,"root");
 assert.equal(acquired.bought,true);
 assert.equal(acquired.state.levels.root,10);
 assert.equal(acquired.state.influenceMilestone.atSeconds,730);
 assert.equal(acquired.state.influenceMilestone.startMeters,120);
 const near=advance(acquired.state,599);
 assert.ok(influenceMeters(near)<1000);
 const done=tick(near,1,()=>0.5);
 assert.ok(Math.abs(done.influenceMeters-1000)<1e-7,done.influenceMeters);
 assert.equal(done.playSeconds,1330);
 const saved=deserialize(serialize(done));
 assert.ok(Math.abs(saved.influenceMeters-1000)<1e-7);
 assert.deepEqual(saved.influenceMilestone,done.influenceMilestone);
});
test("TL10 reached second also triggers one-time 600-second milestone",()=>{
 const s={...wealthy(),levels:{tree:9,leaves:0,root:10,stem:0},influenceMeters:400};
 const a=buy(s,"tree");
 assert.equal(a.bought,true);
 assert.equal(a.state.influenceMilestone.tree,10);
 assert.equal(a.state.influenceMilestone.root,10);
 assert.ok(Math.abs(advanceInfluenceMeters(a.state.influenceMeters,10,10,600,a.state.influenceRatePower)-1000)<1e-7);
 const b=buy(a.state,"tree");
 assert.equal(b.bought,true);
 assert.equal(b.state.influenceMilestone.atSeconds,a.state.influenceMilestone.atSeconds);
 assert.ok(influenceRate(b.state)>influenceRate(a.state));
});
test("Mankey requires accumulated 1000m and 10000m yields 1s arrivals",()=>{
 const s=wealthy();
 assert.equal(eligibleSpecies(SPECIES,s,0.999999).some(x=>x.id==="mankey"),false);
 assert.equal(eligibleSpecies(SPECIES,s,1).some(x=>x.id==="mankey"),true);
 assert.equal(arrivalIntervalSeconds(0),60);
 assert.ok(Math.abs(arrivalIntervalSeconds(10)-1)<1e-12);
 assert.equal(arrivalIntervalSeconds(12),1);
});
test("v5 save and code migrate legacy km to meter state; v6 preserves rate and timer",()=>{
 let s={...wealthy(),levels:{tree:10,leaves:0,root:10,stem:0},pokemon:{rattata:2},
  arrivalElapsed:25.5};
 const original=JSON.parse(serialize(s));
 const legacy={...original,version:5};
 for(const key of ["influenceMeters","influenceRatePower","influenceMilestone","playSeconds"])delete legacy[key];
 const code=PREVIOUS_SAVE_CODE_PREFIX+encodeSaveCode(JSON.stringify(legacy)).slice(SAVE_CODE_PREFIX.length);
 const restored=parseSaveCode(code).state;
 assert.ok(restored.influenceMeters>0);
 assert.equal(restored.arrivalElapsed,25.5);
 assert.equal(restored.pokemon.rattata,2);
 assert.equal(restored.influenceMilestone.tree,10);
 assert.equal(restored.influenceMilestone.root,10);
 const v6=deserialize(serialize(restored));
 assert.equal(v6.influenceMeters,restored.influenceMeters);
 assert.equal(v6.influenceRatePower,restored.influenceRatePower);
 assert.equal(v6.arrivalElapsed,restored.arrivalElapsed);
 assert.deepEqual(v6.influenceMilestone,restored.influenceMilestone);
});
test("corrupt v6 influence and milestone metadata are rejected",()=>{
 const raw=JSON.parse(serialize(freshState()));
 for(const bad of [-1,NaN,Infinity,"1000"]){
  assert.throws(()=>deserialize(JSON.stringify({...raw,influenceMeters:bad})));
 }
 assert.throws(()=>deserialize(JSON.stringify({...raw,influenceRatePower:0})));
 assert.throws(()=>deserialize(JSON.stringify({...raw,playSeconds:-1})));
 assert.throws(()=>deserialize(JSON.stringify({...raw,influenceMilestone:{atSeconds:500,startMeters:0,power:1,tree:10,root:10}})));
});

test("TL0 never acquires influence even after time; TL1 begins expanding",()=>{
 let s=freshState();
 assert.equal(influence(s),0);
 assert.equal(influenceRate(s),0);
 assert.equal(influenceExpansionPerSecond(0,0,0),0);
 assert.equal(advanceInfluenceMeters(0,0,0,1),0);
 for(let i=0;i<100;i++)s=tick(s,1,()=>0.5);
 assert.equal(s.influenceMeters,0);
 assert.equal(influenceMeters(s),0);
 assert.equal(influenceRate(s),0);
 assert.equal(s.arrivalElapsed,0);
 const purchased=buy(s,"tree");
 assert.equal(purchased.bought,true);
 assert.equal(purchased.state.levels.tree,1);
 assert.equal(purchased.state.influenceMeters,0);
 s=tick(purchased.state,1,()=>0.5);
 assert.ok(influence(s)>0);
 assert.ok(influenceRate(s)>0);
});
test("LL is locked at TL0-1 and available at TL2",()=>{
 const start=wealthy();
 assert.equal(buy(start,"leaves").bought,false);
 const tl1={...start,levels:{...start.levels,tree:1}};
 assert.equal(buy(tl1,"leaves").bought,false);
 const tl2={...start,levels:{...start.levels,tree:2}};
 assert.equal(buy(tl2,"leaves").bought,true);
});
test("legacy TL0 snapshots load with zero influence meters",()=>{
 const base=JSON.parse(serialize(freshState()));
 for(const version of [5,6]){
  const raw={...base,version};
  if(version===5)for(const key of ["influenceMeters","influenceRatePower","influenceMilestone","playSeconds"])delete raw[key];
  else raw.influenceMeters=346.4101615;
  const restored=deserialize(JSON.stringify(raw));
  assert.equal(restored.influenceMeters,0);
  assert.equal(influence(restored),0);
  assert.equal(influenceRate(restored),0);
 }
});
