import test from "node:test";
import assert from "node:assert/strict";
import {weightForCount,arrivalIntervalSeconds,drawSpecies,eligibleSpecies,advanceArrival,SPECIES} from "../web-game/src/pokemon.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {freshState,rootCosts,tick,buy,serialize,deserialize,influence,typeRates} from "../web-game/src/game.js";
test("new population weights and exact 10km calibration",()=>{
 for(const [n,w] of [[0,1],[1,2],[2,5],[3,6],[4,6],[6,7],[18,9],[102,15]])assert.equal(weightForCount(n),w);
 assert.equal(arrivalIntervalSeconds(Math.sqrt(0.12)),60);
 assert.ok(Math.abs(arrivalIntervalSeconds(10)-1)<1e-10);
 assert.ok(arrivalIntervalSeconds(12)<1);
 assert.throws(()=>weightForCount(-1));
});
test("weighted selection and unlocked candidate pool",()=>{
 const five=Array.from({length:5},(_,i)=>({id:String(i)}));
 assert.equal(drawSpecies(five,{},0.19),"0");
 assert.equal(drawSpecies(five,{"0":2},0.5),"0");
 assert.equal(drawSpecies(five,{"0":2},0.56),"1");
 const s=freshState();
 assert.deepEqual(eligibleSpecies(SPECIES,s,influence(s)).map(x=>x.id),["bulbasaur"]);
});
test("candidate-free clock halts, preserved elapsed seconds after radius change",()=>{
 let s={...freshState(),levels:{tree:0,leaves:0,root:0}};
 const noSpecies=advanceArrival(s,60,influence(s),[],()=>0);
 assert.equal(noSpecies.arrivalElapsed,0);
 s=advanceArrival(s,40,influence(s),SPECIES,()=>0);
 assert.equal(s.arrivalElapsed,40);
 const radius=10;
 s=advanceArrival(s,0,radius,SPECIES,()=>0);
 assert.equal(s.arrivalElapsed,0);
 assert.equal(s.pokemon.bulbasaur,40);
});
test("RL20 requires both GP and exactly 10 Grass; RL21 unpriced",()=>{
 assert.equal(rootCosts(18).grass.compare(0),0);
 assert.equal(rootCosts(19).grass.compare(10),0);
 assert.equal(rootCosts(20),null);
 const state={...freshState(),growth:D.from("1e1000"),lifetime:D.from("1e1000"),levels:{tree:0,leaves:0,root:19}};
 assert.equal(buy(state,"root").bought,false);
 const rich={...state,energy:{...state.energy,grass:D.from(10)}};
 const result=buy(rich,"root");
 assert.equal(result.bought,true);
 assert.equal(result.state.levels.root,20);
 assert.equal(result.state.energy.grass.compare(0),0);
 assert.ok(influence(result.state)>influence(state));
 assert.equal(buy(result.state,"root").bought,false);
});
test("species arrival and energy accrue, save v3 survives and v1/v2 migrate",()=>{
 const s=advanceArrival(freshState(),60,Math.sqrt(.12),SPECIES,()=>0);
 assert.equal(s.pokemon.bulbasaur,1);
 const t=tick(s,1,()=>0);
 assert.equal(t.energy.grass.compare(1),0);
 assert.equal(t.energy.poison.compare(1),0);
 assert.deepEqual(deserialize(serialize(t)).pokemon,t.pokemon);
 assert.equal(deserialize(serialize(t)).energy.grass.compare(1),0);
 for(const version of [1,2]){
  const lv=version===1?{trunk:2,leaves:1}:{tree:2,leaves:1};
  const old=deserialize(JSON.stringify({version,levels:lv,growth:"50",lifetime:"50"}));
  assert.equal(old.levels.root,0);
  assert.equal(old.arrivalElapsed,0);
 }
 assert.throws(()=>deserialize(JSON.stringify({...JSON.parse(serialize(t)),pokemon:{bulbasaur:-1}})));
});

test("chain unlocks another species during the same arrival batch",()=>{
 const roster=[{id:"first",requires:{}},{id:"second",requires:{pokemon:{first:1}}}];
 const result=advanceArrival(freshState(),120,Math.sqrt(0.12),roster,()=>0.99);
 assert.equal(result.pokemon.first,1);
 assert.equal(result.pokemon.second,1);
});
