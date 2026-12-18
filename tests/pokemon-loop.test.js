import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {weightForCount,arrivalIntervalSeconds,drawSpecies,eligibleSpecies,advanceArrival,SPECIES,describeRequirements} from "../web-game/src/pokemon.js";
import {freshState,upgradeCosts,tick,buy,serialize,deserialize,influence} from "../web-game/src/game.js";
const eligible=state=>eligibleSpecies(SPECIES,state,influence(state)).map(s=>s.id);
const stateWith=(patch={})=>({...freshState(),...patch,levels:{...freshState().levels,...patch.levels}});
test("approved roster has exactly 41 unique species; no Pokemon at start",()=>{
 assert.equal(SPECIES.length,41);
 assert.equal(new Set(SPECIES.map(s=>s.id)).size,41);
 assert.deepEqual(eligible(freshState()),[]);
 const inactive=tick(freshState(),1);
 assert.equal(inactive.arrivalElapsed,0);
 assert.deepEqual(inactive.pokemon,{});
});
test("TL8 and TL8 + LL10 species unlock separately",()=>{
 assert.deepEqual(eligible(stateWith({levels:{tree:7}})),[]);
 assert.deepEqual(eligible(stateWith({levels:{tree:8}})),["rattata"]);
 assert.deepEqual(eligible(stateWith({levels:{tree:8,leaves:10}})),["rattata","pidgey","bellsprout"]);
});
test("Mankey requires only 1km IR, independent of TL",()=>{
 const s=stateWith({levels:{tree:0}});
 assert.ok(!eligibleSpecies(SPECIES,s,0.9999).some(x=>x.id==="mankey"));
 assert.ok(eligibleSpecies(SPECIES,s,1).some(x=>x.id==="mankey"));
 assert.ok(eligibleSpecies(SPECIES,s,1.1).some(x=>x.id==="mankey"));
});
test("Spearow unlocks with one Weedle OR one Caterpie",()=>{
 const s=stateWith({pokemon:{weedle:1}});
 assert.ok(eligible(s).includes("spearow"));
 assert.ok(eligible(stateWith({pokemon:{caterpie:1}})).includes("spearow"));
 assert.ok(!eligible(freshState()).includes("spearow"));
});
test("lifetime GP unlocks both insects without spending sensitivity",()=>{
 const low=stateWith({growth:D.from(0),lifetime:D.from("1999.999")});
 const high=stateWith({growth:D.from(0),lifetime:D.from("2000")});
 for(const id of ["weedle","caterpie"]){
  assert.ok(!eligible(low).includes(id));
  assert.ok(eligible(high).includes(id));
 }
 assert.match(describeRequirements(SPECIES.find(s=>s.id==="weedle")),/누적 LP 2000/);
});
test("five Weedle unlock Kakuna; five Caterpie unlock Metapod",()=>{
 const s=stateWith({pokemon:{weedle:5,caterpie:4},lifetime:D.from(2000)});
 assert.ok(eligible(s).includes("kakuna"));
 assert.ok(!eligible(s).includes("metapod"));
 const upgraded=stateWith({pokemon:{weedle:5,caterpie:5},lifetime:D.from(2000)});
 assert.ok(eligible(upgraded).includes("metapod"));
});
test("RL10 unlocks Geodude; TL16 unlocks three starters, Pikachu/Eevee need all three",()=>{
 assert.ok(eligible(stateWith({levels:{root:10}})).includes("geodude"));
 const tree=stateWith({levels:{tree:16}});
 for(const id of ["bulbasaur","charmander","squirtle"])assert.ok(eligible(tree).includes(id));
 for(const id of ["pikachu","eevee"])assert.ok(!eligible(tree).includes(id));
 const almost=stateWith({pokemon:{bulbasaur:1,charmander:1}});
 assert.ok(!eligible(almost).includes("eevee"));
 const ready=stateWith({pokemon:{bulbasaur:1,charmander:1,squirtle:1}});
 assert.ok(eligible(ready).includes("pikachu"));
 assert.ok(eligible(ready).includes("eevee"));
});
test("weights, 60s initial and 1s at 10km remain unchanged",()=>{
 for(const [n,w] of [[0,1],[1,2],[2,5],[3,6],[6,7],[18,9],[102,15]])assert.equal(weightForCount(n),w);
 assert.equal(arrivalIntervalSeconds(0),60);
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
 // Buying RL no longer teleports influence or alters elapsed arrival time.
 const faster={...state,levels:{...state.levels,root:20}};
 assert.equal(influence(faster),influence(state));
 state=advanceArrival(faster,10,influence(faster),SPECIES,()=>0);
 assert.ok(state.pokemon.rattata>=1);
});
test("chain unlock adds Kakuna after fifth Weedle, with Spearow already eligible",()=>{
 const s=stateWith({lifetime:D.from(2000),pokemon:{weedle:4,caterpie:0}});
 const first=eligibleSpecies(SPECIES,s,influence(s));
 assert.ok(first.some(x=>x.id==="spearow"));
 const next=advanceArrival(s,60,influence(s),SPECIES,()=>0.3);
 assert.equal(next.pokemon.weedle,5);
 assert.ok(eligible(next).includes("kakuna"));
 assert.equal(next.pokemon.kakuna,undefined);
});
test("TL and RL energy gates begin at 20, LL Grass energy begins at 11",()=>{
 for(const [id,type] of [["tree","normal"],["leaves","grass"],["root","ground"]]){
  const fee19=upgradeCosts(id,18),fee20=upgradeCosts(id,19),fee21=upgradeCosts(id,20);
  if(id==="leaves")assert.equal(fee19.energy.compare(19),0);
  else assert.equal(fee19.energy.compare(0),0);
  assert.equal(fee20.energyType,type);
  assert.ok(fee20.energy.compare(0)>0);
  assert.ok(fee21.energy.compare(fee20.energy)>0);
  const state=stateWith({growth:D.from("1e1000"),lifetime:D.from("1e1000"),levels:{tree:19,[id]:19}});
  assert.equal(buy(state,id).bought,false);
  const ready={...state,energy:{...state.energy,[type]:fee20.energy}};
  const result=buy(ready,id);
  assert.equal(result.bought,true);
  assert.equal(result.state.levels[id],20);
  assert.equal(result.state.energy[type].compare(0),0);
 }
 const restored=deserialize(serialize(stateWith({pokemon:{bulbasaur:3,pidgey:2}})));
 assert.equal(restored.pokemon.bulbasaur,3);
 const old=deserialize(JSON.stringify({version:2,levels:{tree:2,leaves:1},growth:"20",lifetime:"20"}));
 assert.equal(old.levels.root,0);
});

test("LL10 unlocks Bellsprout without TL16 or Grass energy and starts Grass production after catch",()=>{
 const before=stateWith({levels:{tree:1,leaves:9}});
 const unlocked=stateWith({levels:{tree:1,leaves:10}});
 assert.ok(!eligible(before).includes("bellsprout"));
 assert.ok(eligible(unlocked).includes("bellsprout"));
 assert.equal(upgradeCosts("leaves",9).energy.compare(0),0);
 assert.equal(upgradeCosts("leaves",10).energy.compare(11),0);
 const caught={...unlocked,pokemon:{bellsprout:1}};
 const advanced=tick(caught,1,()=>0);
 assert.equal(advanced.energy.grass.compare(1),0);
 assert.equal(advanced.energy.poison.compare(1),0);
 const restored=deserialize(serialize(advanced));
 assert.equal(restored.pokemon.bellsprout,1);
 assert.equal(restored.energy.grass.compare(1),0);
});
