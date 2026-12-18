import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D,LARGE_NUMBER_ENGINE} from "../web-game/src/large-number.js";
import {BALANCE} from "../web-game/src/balance-config.js";
import {treeCost,leafCost,rootCost,growthPerSecond,influenceRadiusKm,influenceAreaKm2,
provisionalPokemonCapacity,milestonesReached,typeEnergyPerSecond} from "../web-game/src/balance-model.js";
import {freshState,production,tick,buy,cost,UPGRADE_DEFS,serialize,deserialize,influence} from "../web-game/src/game.js";
test("layered magnitude parsing and serialization",()=>{
  assert.match(LARGE_NUMBER_ENGINE,/break_eternity/);
  for(const v of ["1e1000","ee1000","eee1000"]){
    const d=D.from(v);
    assert.equal(D.from(d.toString()).compare(d),0,v);
    assert.equal(d.compare(1)>0,true);
  }
  assert.throws(()=>D.from("-1"));
  assert.throws(()=>D.from("Infinity"));
  assert.throws(()=>D.from("1e9999999999999999999999999999"));
});
test("economic baseline, prices and production grow monotonically",()=>{
  assert.equal(BALANCE.id,"poketree-experimental-0.4");
  for(const [level,expected] of [[0,10],[1,17],[2,35],[3,122],[4,428],[5,1500],[6,5252],[7,18382]]){
    assert.equal(treeCost(level).compare(expected),0,"TL "+level+" -> "+(level+1)+" cost");
  }

  assert.equal(leafCost(0).compare(10),0);
  assert.equal(rootCost(0).compare(12),0);
  assert.equal(growthPerSecond(0,0).compare(0),0);
  for(let level=1;level<=100;level++){
    assert.ok(treeCost(level).compare(treeCost(level-1))>0);
    assert.ok(leafCost(level).compare(leafCost(level-1))>=0);
    assert.ok(rootCost(level).compare(rootCost(level-1))>0);
    assert.ok(growthPerSecond(level,0).compare(growthPerSecond(level-1,0))>0);
    assert.equal(growthPerSecond(0,level).compare(0),0);
  }
  assert.ok(treeCost(1000).compare(D.from("1e500"))>0);
  assert.throws(()=>treeCost(-1));
});
test("radius is km not diameter, decreases marginally for linear power",()=>{
  assert.ok(influenceRadiusKm(1,0)>influenceRadiusKm(0,0));
  assert.ok(influenceRadiusKm(0,1)>influenceRadiusKm(0,0));
  const r0=influenceRadiusKm(0,0),r1=influenceRadiusKm(1,0),r2=influenceRadiusKm(2,0);
  assert.ok(r1-r0>r2-r1);
  assert.ok(Math.abs(influenceAreaKm2(5)-Math.PI*25)<1e-10);
  assert.ok(provisionalPokemonCapacity(5)>provisionalPokemonCapacity(1));
  assert.deepEqual(milestonesReached(3),[1,2]);
  assert.ok(influenceRadiusKm(20,5)>influenceRadiusKm(20,0));
});
test("dual types contribute one full unit each, buffs multiply",()=>{
  const counts={bulbasaur:20,charmander:10,squirtle:5};
  const types={bulbasaur:["grass","poison"],charmander:["fire"],squirtle:["water"]};
  const base=typeEnergyPerSecond(counts,types);
  assert.equal(base.grass.compare(20),0);
  assert.equal(base.poison.compare(20),0);
  assert.equal(base.fire.compare(10),0);
  assert.equal(base.water.compare(5),0);
  const buffed=typeEnergyPerSecond({squirtle:"100"},{squirtle:["water"]},{water:["1.5","2","1.2"]});
  assert.equal(buffed.water.compare(360),0);
  const huge=typeEnergyPerSecond({bulbasaur:"1e1000"},{bulbasaur:["grass","poison"]});
  assert.equal(huge.grass.compare(D.from("1e1000")),0);
  assert.equal(huge.poison.compare(D.from("1e1000")),0);
});
test("v2 purchase and legacy save migration retain player resources",()=>{
  const s=tick(freshState(),1);
  assert.equal(s.growth.compare(10),0);
  const rich={...s,growth:D.from("1e1000"),lifetime:D.from("1e1000")};
  const purchased=buy(rich,"tree");
  assert.equal(purchased.bought,true);
  assert.equal(purchased.state.levels.tree,1);
  assert.equal(production(purchased.state).compare(1),0);
  assert.equal(influence(purchased.state),influence(rich)); // upgrades change future expansion, not stored distance
  const restored=deserialize(serialize(purchased.state));
  assert.deepEqual(restored.levels,purchased.state.levels);
  const old=deserialize(JSON.stringify({version:1,growth:"100",lifetime:"100",levels:{leaves:2,trunk:3}}));
  assert.deepEqual(old.levels,{tree:3,leaves:2,root:0,stem:0});
  assert.equal(old.growth.compare(100),0);
  assert.throws(()=>deserialize(JSON.stringify({version:2,growth:"11",lifetime:"0",levels:{tree:0,leaves:0}})));
  assert.ok(cost(UPGRADE_DEFS[0],0).compare(10)===0);
});

test("new influence target RL20 TL20 equals 1km and remains monotonic",()=>{
 const r=influenceRadiusKm(20,20);
 assert.ok(Math.abs(r-1)<1e-12);
 assert.ok(influenceRadiusKm(20,0)<r);
 assert.ok(influenceRadiusKm(0,20)<r);
 assert.ok(influenceRadiusKm(21,20)>r);
});
