import {SPECIES,eligibleSpecies,weightForCount,describeRequirements} from "./pokemon.js";
import {POKEMON_EFFECTS} from "./pokemon-effects.js";
export const POKEDEX=Object.freeze({rattata:19,pidgey:16,bellsprout:69,mankey:56,spearow:21,weedle:13,caterpie:10,kakuna:14,metapod:11,geodude:74,bulbasaur:1,charmander:4,squirtle:7,pikachu:25,eevee:133,raticate:20,sentret:161,furret:162,zigzagoon:263,linoone:264,zigzagoon_galar:263,linoone_galar:264,obstagoon:862,bidoof:399,bibarel:400,patrat:504,watchog:505,lillipup:506,herdier:507,stoutland:508,bunnelby:659,diggersby:660,yungoos:734,gumshoos:735,skwovet:819,greedent:820,wooloo:831,dubwool:832,lechonk:915,oinkologne_female:916,oinkologne_male:916});
const TYPES={normal:"노말",fire:"불꽃",water:"물",electric:"전기",grass:"풀",ice:"얼음",fighting:"격투",poison:"독",ground:"땅",flying:"비행",psychic:"에스퍼",bug:"벌레",rock:"바위",ghost:"고스트",dragon:"드래곤",dark:"악",steel:"강철",fairy:"페어리"};
// Form-specific PokeAPI Pokemon IDs differ from the National Dex numbers.
const FORM_SPRITE_IDS=Object.freeze({zigzagoon_galar:10174,linoone_galar:10175,oinkologne_female:10254});
export function spriteUrl(id){
 if(!POKEDEX[id])throw new RangeError("Unknown Pokemon");
 return "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/"+(FORM_SPRITE_IDS[id]??POKEDEX[id])+".png";
}
export function pokemonInfo(species,state,radius){
 const available=eligibleSpecies(SPECIES,state,radius);
 const total=available.reduce((n,s)=>n+weightForCount(state.pokemon[s.id]||0),0);
 const count=state.pokemon[species.id]||0;
 const canArrive=available.includes(species);
 return {id:species.id,name:species.name,pokedex:POKEDEX[species.id],sprite:spriteUrl(species.id),count,
  active:count>0,canArrive,types:species.types.map(t=>TYPES[t]||t).join(" / "),
  condition:describeRequirements(species),effect:POKEMON_EFFECTS[species.id].label,
  chance:canArrive&&total?100*weightForCount(count)/total:0};
}
// Only species with at least one owned individual appear in the collection UI.
export function ownedPokemon(species,state){
 return species.filter(s=>(state.pokemon?.[s.id]??0)>0);
}

export function hasOwnedPokemon(state){
 return Object.values(state.pokemon??{}).some(count=>count>0);
}
