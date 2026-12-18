import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES} from "../web-game/src/pokemon.js";
import {freshState,influence} from "../web-game/src/game.js";
import {POKEDEX,spriteUrl,pokemonInfo,ownedPokemon,hasOwnedPokemon} from "../web-game/src/pokemon-ui.js";
test("approved 41 species/forms have distinct IDs and valid sprites",()=>{
 assert.equal(SPECIES.length,41);
 assert.deepEqual(Object.keys(POKEDEX).sort(),SPECIES.map(s=>s.id).sort());
 assert.equal(new Set(Object.values(POKEDEX)).size,38); // 3 form pairs share a National Dex number
 assert.equal(spriteUrl("zigzagoon_galar"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10174.png");
 assert.equal(spriteUrl("linoone_galar"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10175.png");
 assert.equal(spriteUrl("oinkologne_female"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10254.png");
 assert.equal(POKEDEX.oinkologne_female,916);
 assert.equal(spriteUrl("bellsprout"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/69.png");
 assert.equal(spriteUrl("pikachu"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png");
 assert.equal(spriteUrl("eevee"),"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/133.png");
 assert.throws(()=>spriteUrl("unknown"));
});
test("details show current owned quantity, requirement, effect, and lottery status",()=>{
 const species=SPECIES.find(s=>s.id==="rattata");
 const start=freshState(),locked=pokemonInfo(species,start,influence(start));
 assert.equal(locked.count,0);
 assert.equal(locked.active,false);
 assert.equal(locked.canArrive,false);
 assert.equal(locked.chance,0);
 const eligible={...start,levels:{...start.levels,tree:8}};
 const ready=pokemonInfo(species,eligible,influence(eligible));
 assert.equal(ready.canArrive,true);
 assert.equal(ready.chance,100);
 assert.match(ready.effect,/LP/);
 assert.match(ready.condition,/TL 8/);
 const caught={...eligible,pokemon:{rattata:8}};
 const info=pokemonInfo(species,caught,influence(caught));
 assert.equal(info.count,8);
 assert.equal(info.active,true);
 assert.equal(info.types,"노말");
});
test("collection excludes all unowned species, including species eligible but not caught",()=>{
 const empty=freshState();
 assert.deepEqual(ownedPokemon(SPECIES,empty),[]);
 const eligibleOnly={...empty,levels:{...empty.levels,tree:8}};
 assert.deepEqual(ownedPokemon(SPECIES,eligibleOnly),[]);
 const owned={...eligibleOnly,pokemon:{rattata:3,eevee:1,pidgey:0}};
 assert.deepEqual(ownedPokemon(SPECIES,owned).map(s=>s.id),["rattata","eevee"]);
 const reset={...owned,pokemon:{}};
 assert.deepEqual(ownedPokemon(SPECIES,reset),[]);
});

test("Pokemon navigation unlocks after first catch and relocks on reset",()=>{
 const start=freshState();
 assert.equal(hasOwnedPokemon(start),false);
 assert.equal(hasOwnedPokemon({...start,levels:{...start.levels,tree:8}}),false);
 assert.equal(hasOwnedPokemon({...start,pokemon:{rattata:0}}),false);
 assert.equal(hasOwnedPokemon({...start,pokemon:{rattata:1}}),true);
 assert.equal(hasOwnedPokemon({...start,pokemon:{rattata:0,eevee:2}}),true);
 assert.equal(hasOwnedPokemon(freshState()),false);
});

test("Bellsprout detail shows LL10, Grass/Poison and first-catch LP +10%",()=>{
 const bellsprout=SPECIES.find(s=>s.id==="bellsprout");
 const state={...freshState(),levels:{tree:1,leaves:10,root:0}};
 const info=pokemonInfo(bellsprout,state,influence(state));
 assert.equal(info.canArrive,true);
 assert.equal(info.types,"풀 / 독");
 assert.match(info.condition,/LL 10/);
 assert.equal(info.effect,"LP 획득량 +10%");
});
