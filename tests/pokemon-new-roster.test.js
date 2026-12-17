import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES,eligibleSpecies,advanceArrival,arrivalIntervalSeconds,describeRequirements} from "../web-game/src/pokemon.js";
import {freshState,production,typeRates,upgradeCosts,serialize,deserialize,tick} from "../web-game/src/game.js";
import {pokemonModifiers,POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
import {LargeNumber as D} from "../web-game/src/large-number.js";
const state=(tree=0,pokemon={})=>({...freshState(),levels:{tree,leaves:0,root:0,stem:0},pokemon});
const ids=s=>eligibleSpecies(SPECIES,s,.4).map(p=>p.id);
const withGP=s=>({...s,levels:{...s.levels,tree:20}});
const gp=s=>production(s).raw.toNumber();
test("41 unique roster identities and every effect is defined",()=>{
 assert.equal(SPECIES.length,41);
 assert.equal(new Set(SPECIES.map(x=>x.id)).size,41);
 assert.deepEqual(Object.keys(POKEMON_EFFECTS).sort(),SPECIES.map(x=>x.id).sort());
 assert.ok(SPECIES.every(x=>x.types.length>0&&x.types.length<=2));
});
test("new chain thresholds and no extra evolutionary requirements",()=>{
 const names=["raticate","sentret","furret","zigzagoon","linoone","zigzagoon_galar","linoone_galar","obstagoon","bidoof","bibarel","patrat","watchog","lillipup","herdier","stoutland","bunnelby","diggersby","yungoos","gumshoos","skwovet","greedent","wooloo","dubwool","lechonk","oinkologne_female","oinkologne_male"];
 assert.equal(names.length,26);
 const levels={sentret:12,bidoof:20,patrat:20,lillipup:22,bunnelby:24,yungoos:28,skwovet:30,wooloo:32,lechonk:36};
 for(const [id,tl] of Object.entries(levels)){
  assert.ok(!ids(state(tl-1)).includes(id),id);
  assert.ok(ids(state(tl)).includes(id),id);
 }
 const chains=[
  ["raticate","rattata",20],["furret","sentret",15],["linoone","zigzagoon",20],
  ["linoone_galar","zigzagoon_galar",20],["bibarel","bidoof",15],["watchog","patrat",20],
  ["herdier","lillipup",16],["stoutland","herdier",16],["diggersby","bunnelby",20],
  ["gumshoos","yungoos",20],["greedent","skwovet",24],["dubwool","wooloo",24],
  ["oinkologne_female","lechonk",18],["oinkologne_male","lechonk",18]
 ];
 for(const [species,source,count] of chains){
  assert.ok(!ids(state(40,{[source]:count-1})).includes(species),species+" below");
  assert.ok(ids(state(40,{[source]:count})).includes(species),species+" unlock");
 }
 assert.ok(!ids(state(40,{zigzagoon_galar:34,linoone_galar:34})).includes("obstagoon"));
 for(const type of ["zigzagoon_galar","linoone_galar"])
  assert.ok(ids(state(40,{[type]:35})).includes("obstagoon"));
});
test("Zigzagoon original and Galar are exclusive only before TL40, each initially eligible",()=>{
 const start=state(16);
 assert.ok(ids(start).includes("zigzagoon"));
 assert.ok(ids(start).includes("zigzagoon_galar"));
 assert.ok(!ids(state(16,{zigzagoon_galar:1})).includes("zigzagoon"));
 assert.ok(!ids(state(16,{zigzagoon:1})).includes("zigzagoon_galar"));
 assert.ok(ids(state(40,{zigzagoon:2,zigzagoon_galar:3})).includes("zigzagoon"));
 assert.ok(ids(state(40,{zigzagoon:2,zigzagoon_galar:3})).includes("zigzagoon_galar"));
 assert.match(describeRequirements(SPECIES.find(x=>x.id==="zigzagoon")),/또는/);
 assert.match(describeRequirements(SPECIES.find(x=>x.id==="zigzagoon_galar")),/0마리/);
});
test("GP increases add first, amplifiers multiply, Galar -30pct subtracts only additive bonus",()=>{
 const base=withGP(state(20));
 const increased=withGP(state(20,{rattata:1,sentret:1,zigzagoon:1,zigzagoon_galar:1,bidoof:1}));
 // +.10+.20+.30-.30+.40 = +.70, additive only.
 assert.ok(Math.abs(gp(increased)/gp(base)-1.7)<1e-10);
 const amplified=withGP(state(20,{raticate:1,furret:1,linoone:1,linoone_galar:1,watchog:1,skwovet:1}));
 const expected=1.1*1.1*1.1*1.2*1.24*1.8;
 assert.ok(Math.abs(gp(amplified)/gp(base)-expected)<1e-9);
 const original=state(20,{zigzagoon_galar:1});
 assert.ok(Math.abs(gp(original)/gp(base)-.7)<1e-9);
 assert.equal(gp(withGP(state(20,{raticate:1}))),gp(withGP(state(20,{raticate:500}))));
});
test("GP count amplifiers use live total incl. forms and existing Obstagoon",()=>{
 const base=withGP(state(20));
 const s=withGP(state(20,{obstagoon:2,zigzagoon:7,zigzagoon_galar:8,linoone:3,linoone_galar:4,gumshoos:1,rattata:5,raticate:6}));
 const expected=(1+.1+.3-.3)*1.1*1.1*1.2*(1+.01*(2+7+8+3+4))*(1+.01*(5+6));
 assert.ok(Math.abs(gp(s)/gp(base)-expected)<1e-9);
 const bigger=withGP(state(20,{...s.pokemon,raticate:7}));
 assert.ok(gp(bigger)>gp(s));
});
test("normal energy increase and live count amplifier multiply",()=>{
 const s=withGP(state(22,{lillipup:10,herdier:6,stoutland:2,eevee:1}));
 const rates=typeRates(s);
 // 19 normal producers (including Eevee): 19 * 1.5 * 1.18 * 1.08
 assert.ok(Math.abs(rates.normal.raw.toNumber()-19*1.5*1.18*1.08)<1e-9);
 const g=withGP(state(22,{lillipup:10,herdier:6}));
 assert.ok(Math.abs(typeRates(g).normal.raw.toNumber()-16*1.5)<1e-9);
});
test("Bibarel reduces only SL cost and male Oinkologne reduces RL, not type-energy costs",()=>{
 const base=state(40),bib=state(40,{bibarel:1}),male=state(40,{oinkologne_male:1});
 assert.equal(upgradeCosts("stem",0,bib).growth.compare(97000),0);
 assert.equal(upgradeCosts("root",0,male).growth.compare(10),0);
 assert.equal(upgradeCosts("stem",0,male).growth.compare(upgradeCosts("stem",0,base).growth),0);
 assert.equal(upgradeCosts("tree",19,male).energy.compare(upgradeCosts("tree",19,base).energy),0);
 assert.equal(upgradeCosts("root",19,male).energy.compare(upgradeCosts("root",19,base).energy),0);
});
test("female Oinkologne shortens Pokemon arrival interval by 5pct and changes GP, male independently boosts GP",()=>{
 const base=withGP(state(20));
 const female=withGP(state(20,{oinkologne_female:1}));
 const both=withGP(state(20,{oinkologne_female:1,oinkologne_male:1}));
 assert.ok(Math.abs(gp(female)/gp(base)-1.5)<1e-10);
 assert.ok(Math.abs(gp(both)/gp(base)-2.25)<1e-10);
 assert.equal(pokemonModifiers(female).arrivalIntervalMultiplier,.95);
 assert.equal(pokemonModifiers(both).arrivalIntervalMultiplier,.95);
 const period=arrivalIntervalSeconds(.4);
 const pre=advanceArrival({...female,arrivalElapsed:period*.95-1},.5,.4,[],()=>0,()=>.95);
 assert.equal(pre.arrivalElapsed,period*.95-1); // no species => timer held
 const only=[SPECIES.find(x=>x.id==="rattata")];
 const arrived=advanceArrival({...female,arrivalElapsed:period*.95-.5},1,.4,only,()=>0,()=>.95);
 assert.equal(arrived.pokemon.rattata,1);
});
test("Greedent fruit synergy remains inactive pending fruit-system implementation",()=>{
 const owned=state(40,{greedent:1,skwovet:24});
 const without=state(40,{skwovet:24});
 assert.equal(typeRates(owned).normal.compare(typeRates(without).normal.add(1)),0); // own normal energy only
 assert.equal(pokemonModifiers(owned).energyAmplify.normal,undefined);
 assert.equal(POKEMON_EFFECTS.greedent.kind,"pending");
});
test("all 26 new species save and load preserving counts and source forms",()=>{
 const pokemon=Object.fromEntries(SPECIES.slice(15).map((x,i)=>[x.id,i+1]));
 const data={...freshState(),pokemon,growth:D.from(100),lifetime:D.from(100)};
 const back=deserialize(serialize(data));
 assert.deepEqual(back.pokemon,pokemon);
 assert.ok(back.pokemon.oinkologne_female>0&&back.pokemon.oinkologne_male>0);
 const advanced=tick(back,1,()=>0);
 assert.ok(advanced.energy.normal.compare(0)>0);
});
