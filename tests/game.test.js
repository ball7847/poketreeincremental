import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D,LARGE_NUMBER_ENGINE} from "../web-game/src/large-number.js";
import {freshState,production,tick,buy,cost,UPGRADE_DEFS,serialize,deserialize} from "../web-game/src/game.js";
test("layered magnitudes survive parsing, arithmetic, formatting, serialization",()=>{
  assert.match(LARGE_NUMBER_ENGINE,/break_eternity/);
  for (const value of ["1e1000","ee1000","eee1000"]) {
    const d=D.from(value);
    assert.equal(D.from(d.toString()).compare(d),0, value);
    assert.equal(d.compare(1)>0,true,value);
    assert.ok(d.format().length>0);
    assert.equal(d.mul(2).compare(d)>=0,true,value); // layered numbers can round away small relative changes
    assert.equal(d.add(d).compare(d.mul(2)),0,value);
  }
  assert.equal(D.from("1e1000").div(2).compare(D.from("5e999")),0);
});
test("negative, malformed and non-finite amounts rejected",()=>{
  for (const x of ["foo","Infinity","NaN","1e1000xyz","-1","", "1e9999999999999999999999999999"])
    assert.throws(()=>D.from(x),x);
  assert.throws(()=>D.from("1e1000").sub("2e1000"));
  assert.throws(()=>D.from(1).div(0));
});
test("legacy demo save migration and gameplay",()=>{
  const legacy=JSON.stringify({version:1,growth:"1.00000000000000e+1000",lifetime:"1.00000000000000e+1000",levels:{leaves:0,trunk:0}});
  let s=deserialize(legacy);
  assert.equal(s.growth.compare(D.from("1e1000")),0);
  const r=buy(s,"leaves");assert.equal(r.bought,true);
  assert.equal(r.state.levels.leaves,1);
  assert.equal(production(r.state).compare(2),0);
  assert.equal(deserialize(serialize(r.state)).growth.compare(r.state.growth),0);
  assert.equal(cost(UPGRADE_DEFS[0],0).compare(10),0);
  assert.equal(tick(freshState(),1).growth.compare(1),0);
});
test("layered game balances round-trip and corrupt saves fail",()=>{
  const s={...freshState(),growth:D.from("ee1000"),lifetime:D.from("eee1000")};
  const loaded=deserialize(serialize(s));
  assert.equal(loaded.growth.compare(s.growth),0);
  assert.equal(loaded.lifetime.compare(s.lifetime),0);
  assert.throws(()=>deserialize('{"version":1,"growth":"1","lifetime":"0","levels":{"leaves":0,"trunk":0}}'));
  assert.throws(()=>deserialize('{"version":1,"growth":"1e1000","lifetime":"1e1000","levels":{"leaves":-1,"trunk":0}}'));
});
