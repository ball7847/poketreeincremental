import test from "node:test";
import assert from "node:assert/strict";
import {freshState,serialize,deserialize} from "../web-game/src/game.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {encodeSaveCode,decodeSaveCode,parseSaveCode,validateLocalSave,MAX_SAVE_BYTES} from "../web-game/src/save-code.js";
test("UTF-8 Base64 and TXT code round-trip without changing resources",()=>{
 const source={...freshState(),growth:D.from("1e1000"),lifetime:D.from("1e1000"),pokemon:{rattata:4,pikachu:1},
  levels:{tree:20,leaves:19,root:10,stem:2},autoBuy:{tree:true,leaves:false,root:true,stem:true},arrivalElapsed:12.5};
 const json=serialize(source),code=encodeSaveCode(json);
 assert.match(code,/^POKETREE4:/);
 assert.equal(decodeSaveCode(code),json);
 const state=parseSaveCode(code+"\n").state;
 assert.deepEqual(state.levels,source.levels);
 assert.deepEqual(state.pokemon,source.pokemon);
 assert.deepEqual(state.autoBuy,source.autoBuy);
 assert.equal(state.growth.compare(source.growth),0);
 assert.equal(state.arrivalElapsed,12.5);
 assert.equal(deserialize(serialize(state)).energy.normal.compare(0),0);
});
test("UTF-8 Unicode in JSON survives encoding",()=>{
 const input='{"hello":"한글🌳","v":4}';
 assert.equal(decodeSaveCode(encodeSaveCode(input)),input);
});
test("malformed, oversized and unsupported saves are rejected",()=>{
 for(const code of ["", "AAAA", "POKETREE4:a","POKETREE4:%%%%","POKETREE4:AAAA==="]){
  assert.throws(()=>decodeSaveCode(code));
 }
 assert.throws(()=>encodeSaveCode("x".repeat(MAX_SAVE_BYTES+1)));
 assert.throws(()=>decodeSaveCode("P".repeat(1500001)));
 assert.throws(()=>parseSaveCode(encodeSaveCode('{"version":99}')));
 assert.throws(()=>validateLocalSave('{"version":5}'));
});
test("legacy local v1 save migrates and current local v4 remains readable",()=>{
 const legacy=validateLocalSave(JSON.stringify({version:1,growth:"100",lifetime:"100",levels:{trunk:2,leaves:3}}));
 assert.equal(legacy.levels.tree,2);
 assert.equal(validateLocalSave(serialize(freshState())).levels.tree,0);
});
