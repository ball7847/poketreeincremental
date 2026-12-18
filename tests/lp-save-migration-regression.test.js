import test from "node:test";
import assert from "node:assert/strict";
import {freshState, serialize, deserialize, production, upgradeCosts} from "../web-game/src/game.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {SPECIES, TYPE_IDS} from "../web-game/src/pokemon.js";
import {encodeSaveCode, decodeSaveCode, parseSaveCode, SAVE_CODE_PREFIX, LEGACY_SAVE_CODE_PREFIX} from "../web-game/src/save-code.js";

// Regression contract: rename GP -> LP without changing a single economy value.
function populatedState(){
 const s=freshState();
 return {...s, growth:D.from("1e1000"), lifetime:D.from("1e1000"),
  levels:{tree:32,leaves:40,root:20,stem:5},
  pokemon:Object.fromEntries(SPECIES.map((p,i)=>[p.id,i+1])),
  energy:Object.fromEntries(TYPE_IDS.map((id,i)=>[id,D.from(String((i+1)*1000))])),
  arrivalElapsed:12.5,
  autoBuy:{tree:true,leaves:false,root:true,stem:true}};
}
function expectPreserved(a,b){
 assert.equal(a.growth.compare(b.growth),0,"LP balance");
 assert.equal(a.lifetime.compare(b.lifetime),0,"lifetime LP");
 assert.deepEqual(a.levels,b.levels);
 assert.deepEqual(a.pokemon,b.pokemon);
 for(const t of TYPE_IDS)assert.equal(a.energy[t].compare(b.energy[t]),0,t);
 assert.equal(a.arrivalElapsed,b.arrivalElapsed);
 assert.deepEqual(a.autoBuy,b.autoBuy);
}
test("v5 LP save and all 41 Pokemon / 18 energies roundtrip",()=>{
 const before=populatedState();
 assert.equal(SPECIES.length,41);
 assert.equal(TYPE_IDS.length,18);
 const json=serialize(before),raw=JSON.parse(json);
 assert.equal(raw.version,5);
 assert.equal(raw.life,"1e1000");
 assert.equal(raw.lifetimeLife,"1e1000");
 assert.equal(Object.hasOwn(raw,"growth"),false);
 assert.equal(Object.hasOwn(raw,"lifetime"),false);
 assert.equal(Object.hasOwn(raw,"essence"),false);
 assert.equal(Object.hasOwn(raw,"seedUpgrades"),false);
 expectPreserved(deserialize(json),before);
 const code=encodeSaveCode(json);
 assert.ok(code.startsWith(SAVE_CODE_PREFIX));
 expectPreserved(parseSaveCode(code).state,before);
});
test("v3 and v4 GP saves migrate 1:1 to v5 LP, preserving other fields",()=>{
 const before=populatedState(),v5=JSON.parse(serialize(before));
 for(const version of [3,4]){
  const old={...v5,version,growth:v5.life,lifetime:v5.lifetimeLife};
  delete old.life;delete old.lifetimeLife;
  if(version===3)delete old.autoBuy;
  const imported=deserialize(JSON.stringify(old));
  assert.equal(imported.growth.compare(before.growth),0);
  assert.equal(imported.lifetime.compare(before.lifetime),0);
  assert.deepEqual(imported.levels,before.levels);
  assert.deepEqual(imported.pokemon,before.pokemon);
  for(const type of TYPE_IDS)assert.equal(imported.energy[type].compare(before.energy[type]),0,type);
  assert.equal(imported.arrivalElapsed,before.arrivalElapsed);
  assert.deepEqual(imported.autoBuy,version===4?before.autoBuy:freshState().autoBuy);
  const migrated=JSON.parse(serialize(imported));
  assert.equal(migrated.version,5);
  assert.equal(migrated.life,old.growth);
  assert.equal(migrated.lifetimeLife,old.lifetime);
  assert.equal(Object.hasOwn(migrated,"growth"),false);
  assert.equal(Object.hasOwn(migrated,"lifetime"),false);
 }
});
test("real legacy POKETREE4 code imports as POKETREE5 with same state",()=>{
 const before=populatedState(),raw=JSON.parse(serialize(before));
 raw.version=4;raw.growth=raw.life;raw.lifetime=raw.lifetimeLife;
 delete raw.life;delete raw.lifetimeLife;
 const current=encodeSaveCode(JSON.stringify(raw));
 const oldCode=LEGACY_SAVE_CODE_PREFIX+current.slice(SAVE_CODE_PREFIX.length);
 assert.equal(decodeSaveCode(oldCode),JSON.stringify(raw));
 const converted=parseSaveCode(oldCode);
 expectPreserved(converted.state,before);
 assert.equal(JSON.parse(converted.json).version,5);
 assert.ok(encodeSaveCode(converted.json).startsWith(SAVE_CODE_PREFIX));
});
test("v1-v2 legacy balance survives conversion, initial LP economics unchanged",()=>{
 for(const version of [1,2]){
  const levels=version===1?{trunk:2,leaves:3}:{tree:2,leaves:3};
  const s=deserialize(JSON.stringify({version,levels,growth:"100",lifetime:"200"}));
  assert.equal(s.growth.compare(100),0);
  assert.equal(s.lifetime.compare(200),0);
  assert.deepEqual(s.levels,{tree:2,leaves:3,root:0,stem:0});
  assert.equal(JSON.parse(serialize(s)).life,"100");
 }
 const start=freshState();
 assert.equal(start.growth.compare(10),0);
 assert.equal(start.lifetime.compare(0),0);
 assert.equal(production(start).compare(0),0);
 assert.equal(upgradeCosts("tree",0,start).growth.compare(10),0);
});
