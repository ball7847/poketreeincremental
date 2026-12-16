import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {freshState,production,tick,buy,cost,UPGRADE_DEFS,serialize,deserialize} from "../web-game/src/game.js";
test("1e1000 remains finite and supports add/multiply/serialize",()=>{
  const a=D.from("1e1000");const b=a.mul("3");
  assert.equal(a.toString(),"1.00000000000000e+1000");
  assert.equal(b.compare(a)>0,true);
  assert.equal(a.add(a).compare(D.from("2e1000")),0);
  assert.equal(D.from(a.toString()).compare(a),0);
  assert.match(a.format(),/e1000/);
});
test("extreme decimal rejects overflow and invalid values",()=>{
  assert.throws(()=>D.from("1e999999999999999999999999"),/Exponent/);
  assert.throws(()=>D.from("-1"));
  assert.throws(()=>D.from("Infinity"));
  assert.throws(()=>D.from("1e1000").sub("2e1000"));
});
test("demo production, buying, persistence and conservation",()=>{
  let s=tick(freshState(),1);
  assert.equal(s.growth.compare(D.from(1)),0);
  s={...s,growth:D.from("1e1000"),lifetime:D.from("1e1000")};
  let r=buy(s,"leaves");
  assert.equal(r.bought,true);
  assert.equal(r.state.levels.leaves,1);
  assert.equal(production(r.state).compare(2),0);
  assert.equal(deserialize(serialize(r.state)).growth.compare(r.state.growth),0);
  assert.equal(cost(UPGRADE_DEFS[0],0).compare(10),0);
});
test("corrupted saves rejected",()=>{
  assert.throws(()=>deserialize('{"version":1,"growth":"1","lifetime":"0","levels":{"leaves":0,"trunk":0}}'));
  assert.throws(()=>deserialize('{"version":1,"growth":"1e1000","lifetime":"1e1000","levels":{"leaves":-1,"trunk":0}}'));
});
