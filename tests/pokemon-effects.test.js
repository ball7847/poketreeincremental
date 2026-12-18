import test from "node:test";
import assert from "node:assert/strict";
import {LargeNumber as D} from "../web-game/src/large-number.js";
import {SPECIES} from "../web-game/src/pokemon.js";
import {POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
import {freshState,production,influence,typeRates,upgradeCosts,buy,toggleAutoBuy,runAutoBuy,tick,serialize,deserialize} from "../web-game/src/game.js";
const withPokemon=(pokemon,patch={})=>({...freshState(),...patch,pokemon});
test("all 41 species have unique effect definitions and correct Eevee multiplier",()=>{
 assert.deepEqual(Object.keys(POKEMON_EFFECTS).sort(),SPECIES.map(s=>s.id).sort());
 assert.equal(POKEMON_EFFECTS.eevee.value,1.08);
});
test("first owned Pokemon triggers effect once irrespective of extra copies",()=>{
 const base=withPokemon({});
 const one=withPokemon({rattata:1,pidgey:1,spearow:1});
 const many=withPokemon({rattata:99,pidgey:200,spearow:33});
 assert.equal(production(one).compare(production(base).mul(1.30)),0);
 assert.equal(production(one).compare(production(many)),0);
 const monkey=withPokemon({mankey:1},{influenceMeters:500,levels:{tree:1,leaves:0,root:0,stem:0}});
 const neutral=withPokemon({},{influenceMeters:500,levels:{tree:1,leaves:0,root:0,stem:0}});
 assert.ok(Math.abs(influence(monkey)/influence(neutral)-1.05)<1e-12);
});
test("discounts multiply without reducing energy costs",()=>{
 const s=withPokemon({weedle:1,caterpie:1,kakuna:1,metapod:1},{levels:{tree:10,leaves:0,root:0}});
 const price=upgradeCosts("leaves",0,s).growth;
 assert.equal(price.compare(Math.floor(upgradeCosts("leaves",0).growth.raw.toNumber()*Math.pow(.97,4))),0);
 assert.equal(upgradeCosts("root",0,s).growth.compare(Math.floor(upgradeCosts("root",0).growth.raw.toNumber()*.97**2)),0);
 const gate=upgradeCosts("leaves",19,s),base=upgradeCosts("leaves",19);
 assert.equal(gate.energy.compare(base.energy),0);
 const rich={...s,growth:D.from("1e1000"),lifetime:D.from("1e1000")};
 assert.equal(buy(rich,"leaves").state.growth.compare(rich.growth),0); // large-number precision may swallow small costs
 const small={...s,growth:D.from(100),lifetime:D.from(100)};
 assert.equal(buy(small,"leaves").state.growth.compare(D.from(100).sub(price)),0);
});
test("type energy increase and amplification follow separate operators",()=>{
 const s=withPokemon({geodude:1,bulbasaur:1,charmander:1,squirtle:1,eevee:1});
 const rates=typeRates(s);
 assert.ok(Math.abs(rates.ground.raw.toNumber()-1.188)<1e-12);
 for(const t of ["grass","fire","water"])assert.ok(Math.abs(rates[t].raw.toNumber()-1.296)<1e-12);
 assert.ok(Math.abs(rates.poison.raw.toNumber()-1.08)<1e-12);
 assert.ok(Math.abs(rates.normal.raw.toNumber()-1.08)<1e-12);
});
test("Pikachu unlocks toggles and auto-buy uses normal GP/energy costs",()=>{
 const before=freshState();
 assert.equal(toggleAutoBuy(before,"tree"),before);
 let s=withPokemon({pikachu:1},{growth:D.from(100),lifetime:D.from(100)});
 s=toggleAutoBuy(s,"tree");
 assert.equal(s.autoBuy.tree,true);
 s=runAutoBuy(s);
 assert.equal(s.levels.tree,1);
 assert.equal(s.growth.compare(90),0);
 assert.equal(s.autoBuy.leaves,false);
 s=toggleAutoBuy(s,"tree");
 assert.equal(runAutoBuy(s).levels.tree,1);
 const target=withPokemon({pikachu:1},{growth:D.from("1e1000"),lifetime:D.from("1e1000"),levels:{tree:19,leaves:0,root:0,stem:0}});
 const auto=runAutoBuy(toggleAutoBuy(target,"tree"));
 assert.equal(auto.levels.tree,19); // required normal energy not available
 const active=toggleAutoBuy(target,"tree");
 const save=deserialize(serialize(active));
 assert.equal(save.autoBuy.tree,true);
 const noPikachu=withPokemon({},{autoBuy:{tree:true,leaves:true,root:true}});
 assert.deepEqual(deserialize(serialize(noPikachu)).autoBuy,{tree:false,leaves:false,root:false,stem:false});
 const fromOld={...JSON.parse(serialize(s)),version:3};
 fromOld.growth=fromOld.life;fromOld.lifetime=fromOld.lifetimeLife;
 delete fromOld.life;delete fromOld.lifetimeLife;delete fromOld.autoBuy;
 assert.deepEqual(deserialize(JSON.stringify(fromOld)).autoBuy,{tree:false,leaves:false,root:false,stem:false});
 assert.throws(()=>deserialize(JSON.stringify({...JSON.parse(serialize(s)),autoBuy:{tree:"yes",leaves:false,root:false}})));
});

test("Bellsprout adds +10% GP exactly once and supports Grass and Poison energy",()=>{
 const state={...freshState(),levels:{tree:4,leaves:10,root:0}};
 const one={...state,pokemon:{bellsprout:1}};
 const many={...state,pokemon:{bellsprout:10}};
 assert.ok(Math.abs(production(one).raw.toNumber()/production(state).raw.toNumber()-1.1)<1e-12);
 assert.equal(production(many).compare(production(one)),0);
 const first=typeRates(one),extra=typeRates(many);
 assert.equal(first.grass.compare(1),0);
 assert.equal(first.poison.compare(1),0);
 assert.equal(extra.grass.compare(10),0);
 assert.equal(extra.poison.compare(10),0);
 const restored=deserialize(serialize(one));
 assert.equal(restored.pokemon.bellsprout,1);
 assert.equal(production(restored).compare(production(one)),0);
});

test("Pidgey and Spearow give 10 percent GP, insects discount 3 percent per species",()=>{
 for(const id of ["pidgey","spearow"]){
  assert.equal(POKEMON_EFFECTS[id].value,.10);
  assert.equal(POKEMON_EFFECTS[id].label,"LP 획득량 +10%");
 }
 for(const id of ["weedle","caterpie","kakuna","metapod"]){
  assert.equal(POKEMON_EFFECTS[id].value,.03);
  assert.match(POKEMON_EFFECTS[id].label,/3% 감소/);
 }
 const level={tree:3,leaves:4,root:2};
 const without=withPokemon({}, {levels:level});
 const all=withPokemon({rattata:1,pidgey:1,bellsprout:1,spearow:1},{levels:level});
 assert.ok(Math.abs(production(all).raw.toNumber()/production(without).raw.toNumber()-1.4)<1e-12);
 const species={weedle:1,caterpie:1,kakuna:1,metapod:1};
 const state=withPokemon(species,{levels:level});
 for(const id of ["leaves","root"]){
  const n=id==="leaves"?4:2;
  const raw=upgradeCosts(id,0).growth.raw.toNumber();
  assert.equal(upgradeCosts(id,0,state).growth.compare(Math.floor(raw*.97**n)),0);
 }
});
