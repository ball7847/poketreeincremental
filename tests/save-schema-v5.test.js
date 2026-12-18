import test from "node:test";
import assert from "node:assert/strict";
import {freshState,serialize,deserialize,production,upgradeCosts,tick} from "../web-game/src/game.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {encodeSaveCode,parseSaveCode,decodeSaveCode} from "../web-game/src/save-code.js";
import {simulateTl20} from "../tools/simulate-tl20-integrated.mjs";
const types=["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
const energy=()=>Object.fromEntries(types.map(t=>[t,"0"]));
const legacy={version:4,balanceId:"poketree-experimental-0.4",growth:"1e1000",lifetime:"1e1000",
 levels:{tree:20,leaves:13,root:9,stem:2},pokemon:{rattata:7,pikachu:1,bidoof:4},
 energy:energy(),arrivalElapsed:12.5,regions:[],autoBuy:{tree:true,leaves:false,root:false,stem:true}};
test("save v5 has LP fields and not legacy GP field names",()=>{
 const doc=JSON.parse(serialize(freshState()));
 assert.equal(doc.version,5);
 assert.equal(doc.life,"10");
 assert.equal(doc.lifetimeLife,"0");
 assert.equal(Object.hasOwn(doc,"growth"),false);
 assert.equal(Object.hasOwn(doc,"lifetime"),false);
 assert.equal(serialize(deserialize(serialize(freshState()))),serialize(freshState()));
});
test("full v4 Pokemon + 18 energies + automation + big-number save converts 1:1 to v5",()=>{
 const old=deserialize(JSON.stringify(legacy));
 const migrated=JSON.parse(serialize(old));
 assert.equal(migrated.version,5);
 assert.equal(D.from(migrated.life).compare(legacy.growth),0);
 assert.equal(D.from(migrated.lifetimeLife).compare(legacy.lifetime),0);
 assert.deepEqual(migrated.levels,legacy.levels);
 assert.deepEqual(migrated.pokemon,legacy.pokemon);
 assert.deepEqual(migrated.autoBuy,legacy.autoBuy);
 assert.deepEqual(migrated.energy,legacy.energy);
 assert.equal(migrated.arrivalElapsed,legacy.arrivalElapsed);
 const newState=deserialize(JSON.stringify(migrated));
 assert.equal(production(newState).compare(production(old)),0);
 for(const id of ["tree","leaves","root","stem"]){
  assert.equal(upgradeCosts(id,old.levels[id],old).growth.compare(upgradeCosts(id,newState.levels[id],newState).growth),0);
 }
 assert.equal(tick(newState,1,()=>0).growth.compare(tick(old,1,()=>0).growth),0);
});
test("legacy POKETREE4 save code still loads and re-exports as v5 POKETREE5",()=>{
 const oldJson=JSON.stringify(legacy);
 const input=encodeSaveCode(oldJson).replace(/^POKETREE5:/,"POKETREE4:");
 const parsed=parseSaveCode(input);
 assert.equal(parsed.state.growth.compare("1e1000"),0);
 assert.equal(JSON.parse(parsed.json).version,5);
 assert.equal(JSON.parse(parsed.json).life,legacy.growth);
 assert.match(encodeSaveCode(parsed.json),/^POKETREE5:/);
 assert.equal(decodeSaveCode(input),oldJson);
});
test("versions v1-v4 remain accepted and inconsistent resource balances are rejected",()=>{
 for(const version of [1,2,3,4]){
  if(version===1||version===2){
   const raw={version,growth:"123",lifetime:"123",levels:version===1?{trunk:2,leaves:3}:{tree:2,leaves:3}};
   assert.equal(deserialize(JSON.stringify(raw)).growth.compare(123),0);
  }else{
   const raw={...legacy,version};
   if(version===3)delete raw.autoBuy;
   assert.equal(deserialize(JSON.stringify(raw)).growth.compare("1e1000"),0);
  }
 }
 const raw=JSON.parse(serialize(freshState()));
 raw.life="11";
 assert.throws(()=>deserialize(JSON.stringify(raw)),/Corrupt save balance/);
 delete raw.life;
 assert.throws(()=>deserialize(JSON.stringify(raw)));
});
test("simulator snapshots and purchases use LP naming without old GP fields",()=>{
 const r=simulateTl20({policy:"tree-only",seed:42,horizonSeconds:80,diagnostics:true});
 assert.ok(Object.hasOwn(r.final,"LP"));
 assert.ok(Object.hasOwn(r.final,"LPperSecond"));
 assert.ok(!Object.hasOwn(r.final,"GP"));
 assert.ok(r.diagnostics.purchaseRecords.every(v=>Object.hasOwn(v,"LPcost")&&!Object.hasOwn(v,"GPcost")));
 assert.ok(Object.values(r.diagnostics.wallStats).every(v=>Object.hasOwn(v,"lpShort")&&!Object.hasOwn(v,"gpShort")));
});
