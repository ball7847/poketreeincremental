import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {weightForCount,arrivalIntervalSeconds,drawSpecies,eligibleSpecies,advanceArrival,SPECIES,describeRequirements} from "../web-game/src/pokemon.js";
import {freshState,rootCosts,tick,buy,serialize,deserialize,influence} from "../web-game/src/game.js";
const eligible=state=>eligibleSpecies(SPECIES,state,influence(state)).map(s=>s.id);
const stateWith=(patch={})=>({...freshState(),...patch,levels:{...freshState().levels,...patch.levels}});
test("approved roster has exactly 14 unique species; no Pokemon at start",()=>{
 assert.equal(SPECIES.length,14);
 assert.equal(new Set(SPECIES.map(s=>s.id)).size,14);
 assert.deepEqual(eligible(freshState()),[]);
 const inactive=tick(freshState(),1);
 assert.equal(inactive.arrivalElapsed,0);
 assert.deepEqual(inactive.pokemon,{});
});
test("TL8 and TL8 + LL10 species unlock separately",()=>{
 assert.deepEqual(eligible(stateWith({levels:{tree:7}})),[]);
 assert.deepEqual(eligible(stateWith({levels:{tree:8}})),["rattata"]);
 assert.deepEqual(eligible(stateWith({levels:{tree:8,leaves:10}})),["rattata","pidgey"]);
});
test("TL10/radius 0.5 Mankey and TL10/LL13 Spearow",()=>{
 const noRadius=stateWith({levels:{tree:10,leaves:12}});
 assert.ok(!eligibleSpecies(SPECIES,noRadius,0.49).some(s=>s.id==="mankey"));
 assert.ok(!eligible(noRadius).includes("spearow"));
 assert.ok(eligibleSpecies(SPECIES,noRadius,0.5).some(s=>s.id==="mankey"));
 // With the v0.4 influence formula, TL10 already gives ~0.510km at RL0.
 assert.ok(eligible(noRadius).includes("mankey"));
 const withLeaves=stateWith({levels:{tree:10,leaves:13}});
 assert.ok(eligible(withLeaves).includes("spearow"));
});
test("lifetime GP unlocks both insects without spending sensitivity",()=>{
 const low=stateWith({growth:D.from(0),lifetime:D.from("1999.999")});
 const high=stateWith({growth:D.from(0),lifetime:D.from("2000")});
 for(const id of ["weedle","caterpie"]){
  assert.ok(!eligible(low).includes(id));
  assert.ok(eligible(high).includes(id));
 }
 assert.match(describeRequirements(SPECIES.find(s=>s.id==="weedle")),/누적 GP 2000/);
});
test("five Weedle unlock Kakuna; five Caterpie unlock Metapod",()=>{
 const s=stateWith({pokemon:{weedle:5,caterpie:4},lifetime:D.from(2000)});
 assert.ok(eligible(s).includes("kakuna"));
 assert.ok(!eligible(s).includes("metapod"));
 const upgraded=stateWith({pokemon:{weedle:5,caterpie:5},lifetime:D.from(2000)});
 assert.ok(eligible(upgraded).includes("metapod"));
});
test("RL10 unlocks Geodude; TL16 unlocks five starter-group species",()=>{
 const roots=stateWith({levels:{root:10}});
 assert.ok(eligible(roots).includes("geodude"));
 const tree=stateWith({levels:{tree:16}});
 const ids=eligible(tree);
 for(const id of ["bulbasaur","charmander","squirtle","pikachu","eevee"])assert.ok(ids.includes(id));
 const before=stateWith({levels:{tree:15}});
 for(const id of ["bulbasaur","charmander","squirtle","pikachu","eevee"])assert.ok(!eligible(before).includes(id));
});
test("weights, 60s initial and 1s at 10km remain unchanged",()=>{
 for(const [n,w] of [[0,1],[1,2],[2,5],[3,6],[6,7],[18,9],[102,15]])assert.equal(weightForCount(n),w);
 assert.equal(arrivalIntervalSeconds(Math.sqrt(.12)),60);
 assert.ok(Math.abs(arrivalIntervalSeconds(10)-1)<1e-10);
 const five=Array.from({length:5},(_,i)=>({id:String(i)}));
 assert.equal(drawSpecies(five,{"0":2},0.56),"1");
});
test("no available species freezes clock; first unlocked species starts fresh",()=>{
 let state=freshState();
 state=advanceArrival(state,1000,influence(state),SPECIES,()=>0);
 assert.equal(state.arrivalElapsed,0);
 state={...state,levels:{...state.levels,tree:8}};
 state=advanceArrival(state,50,influence(state),SPECIES,()=>0);
 assert.equal(state.pokemon.rattata,undefined);
 assert.equal(state.arrivalElapsed,50);
 const faster={...state,levels:{...state.levels,root:20}};
 state=advanceArrival(faster,0,influence(faster),SPECIES,()=>0);
 assert.ok(state.pokemon.rattata>=1);
});
test("chain unlock requires five of a real species, not evolution",()=>{
 const s=stateWith({lifetime:D.from(2000),pokemon:{weedle:4,caterpie:0}});
 const next=advanceArrival(s,60,influence(s),SPECIES,()=>0);
 assert.equal(next.pokemon.weedle,5);
 assert.ok(eligible(next).includes("kakuna"));
 assert.equal(next.pokemon.kakuna,undefined);
});
test("RL20 requires GP + grass10; old save data remains readable",()=>{
 assert.equal(rootCosts(19).grass.compare(10),0);
 assert.equal(rootCosts(20),null);
 const rich={...freshState(),growth:D.from("1e1000"),lifetime:D.from("1e1000"),levels:{tree:0,leaves:0,root:19},energy:{...freshState().energy,grass:D.from(10)}};
 assert.equal(buy(rich,"root").state.levels.root,20);
 const restored=deserialize(serialize(stateWith({pokemon:{bulbasaur:3,pidgey:2}})));
 assert.equal(restored.pokemon.bulbasaur,3);
 const old=deserialize(JSON.stringify({version:2,levels:{tree:2,leaves:1},growth:"20",lifetime:"20"}));
 assert.equal(old.levels.root,0);
});
