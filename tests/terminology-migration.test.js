import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {GAME_TERMS,formatLife,formatLifeRate} from "../web-game/src/terminology.js";
import {SPECIES,describeRequirements} from "../web-game/src/pokemon.js";
import {POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
import {freshState,serialize,deserialize,production,upgradeCosts,UPGRADE_DEFS,SAVE_VERSION,tick} from "../web-game/src/game.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";

test("canonical resource vocabulary and no invented reincarnation balance",()=>{
 assert.deepEqual(GAME_TERMS.life,{name:"생명력",abbr:"LP",english:"Life Points"});
 assert.deepEqual(GAME_TERMS.reincarnation,{name:"환생",implemented:false});
 assert.deepEqual(GAME_TERMS.essence,{name:"생명의 정수",abbr:"LE",implemented:false});
 assert.deepEqual(GAME_TERMS.seedUpgrades,{name:"씨앗 강화",implemented:false});
 assert.equal(formatLife("12"),"12 LP");
 assert.equal(formatLifeRate("12"),"12 LP/초");
 const s=freshState();
 assert.equal(s.growth.compare(10),0);
 assert.equal(s.lifetime.compare(0),0);
 assert.equal(production(s).compare(0),0);
 assert.equal(SAVE_VERSION,6);
 assert.equal(s.essence,undefined); // no unfinished economic functionality
 assert.equal(s.seedUpgrades,undefined);
 assert.equal(s.reincarnation,undefined);
});
test("first and second-pass checks: no GP/growth wording in player-facing assets",()=>{
 const html=readFileSync(new URL("../web-game/index.html",import.meta.url),"utf8");
 const ui=readFileSync(new URL("../web-game/src/main.js",import.meta.url),"utf8");
 assert.match(html,/LIFE POINTS · LP/);
 assert.match(html,/<h2>생명력<\/h2>/);
 assert.match(html,/누적 LP/);
 assert.doesNotMatch(html,/GROWTH POINTS|성장력|\bGP\b/);
 assert.doesNotMatch(ui,/["'\x60][^"'\x60\n]*\bGP\b/);
 assert.doesNotMatch(ui,/성장력/);
 for(const def of UPGRADE_DEFS)assert.doesNotMatch(def.description,/\bGP\b|성장력/);
 for(const [id,eff] of Object.entries(POKEMON_EFFECTS)){
  assert.ok(eff.label,"missing label for "+id);
  assert.doesNotMatch(eff.label,/\bGP\b|성장력/,id);
 }
 for(const s of SPECIES)assert.doesNotMatch(describeRequirements(s),/\bGP\b|성장력/);
});
test("save v6 life/lifetimeLife and legacy growth migration without currency inflation",()=>{
 const s=freshState();
 const raw=serialize(s);
 const json=JSON.parse(raw);
 assert.equal(json.version,6);
 assert.equal(json.life,"10");
 assert.equal(json.lifetimeLife,"0");
 assert.ok(!Object.hasOwn(json,"growth"));
 assert.ok(!Object.hasOwn(json,"LP"));
 assert.ok(!Object.hasOwn(json,"essence"));
 assert.deepEqual(serialize(deserialize(raw)),raw);
 const old={...json,version:4,growth:json.life,lifetime:json.lifetimeLife};delete old.life;delete old.lifetimeLife;
 assert.equal(deserialize(JSON.stringify(old)).growth.compare(10),0);
 const started={...s,growth:D.from("12345"),lifetime:D.from("12345"),levels:{tree:20,leaves:10,root:10,stem:2},pokemon:{rattata:7,weedle:2}};
 const restored=deserialize(serialize(started));
 assert.equal(restored.growth.compare(started.growth),0);
 assert.equal(restored.lifetime.compare(started.lifetime),0);
 assert.equal(production(restored).compare(production(started)),0);
 for(const id of ["tree","leaves","root","stem"]){
  const current=upgradeCosts(id,started.levels[id],started);
  const migrated=upgradeCosts(id,restored.levels[id],restored);
  assert.equal(migrated.growth.compare(current.growth),0,id+" LP cost");
  assert.equal(migrated.energy.compare(current.energy),0,id+" type energy cost");
 }
 const t=tick(restored,1,()=>0);
 assert.ok(t.growth.compare(restored.growth)>0);
});
