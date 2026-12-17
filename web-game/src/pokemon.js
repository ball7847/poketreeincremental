// User-approved initial roster and monotonic unlocking requirements (2026-12-16).
// A species joins the global arrival lottery only once every required condition is satisfied.
// No Pokemon are eligible in a new run until an unlock condition is met.
export const TYPE_IDS=Object.freeze(["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"]);
export const SPECIES=Object.freeze([
 {id:"rattata",name:"꼬렛",types:["normal"],requires:{tree:8}},
 {id:"pidgey",name:"구구",types:["normal","flying"],requires:{tree:8,leaves:10}},
 {id:"bellsprout",name:"모다피",types:["grass","poison"],requires:{leaves:10}},
 {id:"mankey",name:"망키",types:["fighting"],requires:{radius:1}},
 {id:"spearow",name:"깨비참",types:["normal","flying"],requires:{pokemonAny:{weedle:1,caterpie:1}}},
 {id:"weedle",name:"뿔충이",types:["bug","poison"],requires:{lifetimeGP:"2000"}},
 {id:"caterpie",name:"캐터피",types:["bug"],requires:{lifetimeGP:"2000"}},
 {id:"kakuna",name:"딱충이",types:["bug","poison"],requires:{pokemon:{weedle:5}}},
 {id:"metapod",name:"단데기",types:["bug"],requires:{pokemon:{caterpie:5}}},
 {id:"geodude",name:"꼬마돌",types:["rock","ground"],requires:{root:10}},
 {id:"bulbasaur",name:"이상해씨",types:["grass","poison"],requires:{tree:16}},
 {id:"charmander",name:"파이리",types:["fire"],requires:{tree:16}},
 {id:"squirtle",name:"꼬부기",types:["water"],requires:{tree:16}},
 {id:"pikachu",name:"피카츄",types:["electric"],requires:{pokemon:{bulbasaur:1,charmander:1,squirtle:1}}},
 {id:"eevee",name:"이브이",types:["normal"],requires:{pokemon:{bulbasaur:1,charmander:1,squirtle:1}}}
]);
export const POKEMON_ROSTER_EXPERIMENTAL=false;
export function weightForCount(count) {
 if(!Number.isSafeInteger(count)||count<0)throw new RangeError("Invalid Pokemon count");
 if(count===0)return 1;
 if(count===1)return 2;
 if(count===2)return 5;
 return 5+Math.floor(Math.sqrt(count-2));
}
export function eligibleSpecies(species,state,radius) {
 return species.filter(s=>{
  const q=s.requires||{};
  return (q.tree===undefined||state.levels.tree>=q.tree)&&
   (q.leaves===undefined||state.levels.leaves>=q.leaves)&&
   (q.root===undefined||state.levels.root>=q.root)&&
   (q.radius===undefined||radius>=q.radius)&&
   (q.lifetimeGP===undefined||state.lifetime.compare(q.lifetimeGP)>=0)&&
   (q.region===undefined||(state.regions||[]).includes(q.region))&&
   (q.pokemon===undefined||Object.entries(q.pokemon).every(([id,n])=>(state.pokemon[id]||0)>=n))&&
   (q.pokemonAny===undefined||Object.entries(q.pokemonAny).some(([id,n])=>(state.pokemon[id]||0)>=n));
 });
}
export function describeRequirements(species){
 const q=species.requires||{};
 const terms=[];
 if(q.tree!==undefined)terms.push("TL "+q.tree);
 if(q.leaves!==undefined)terms.push("LL "+q.leaves);
 if(q.root!==undefined)terms.push("RL "+q.root);
 if(q.radius!==undefined)terms.push("영향력 "+q.radius+"km");
 if(q.lifetimeGP!==undefined)terms.push("누적 GP "+q.lifetimeGP);
 if(q.pokemon!==undefined)for(const [id,n] of Object.entries(q.pokemon))terms.push((SPECIES.find(s=>s.id===id)?.name||id)+" "+n+"마리");
 if(q.pokemonAny!==undefined)terms.push("("+Object.entries(q.pokemonAny).map(([id,n])=>(SPECIES.find(s=>s.id===id)?.name||id)+" "+n+"마리 이상").join(" 또는 ")+")");
 if(q.region!==undefined)terms.push("지역 "+q.region);
 return terms.length?terms.join(" 그리고 ")+" 이상":"조건 없음";
}
export function arrivalIntervalSeconds(radius,startingRadius=Math.sqrt(0.12)) {
 if(!Number.isFinite(radius)||radius<0||!Number.isFinite(startingRadius)||startingRadius>=10)throw new RangeError("Invalid influence radius");
 return 60*Math.exp(-Math.log(60)*(radius-startingRadius)/(10-startingRadius));
}
export function drawSpecies(species,counts,randomValue) {
 if(!species.length)return null;
 if(typeof randomValue!=="number"||randomValue<0||randomValue>=1)throw new RangeError("Invalid random draw");
 const weights=species.map(s=>weightForCount(counts[s.id]||0));
 const total=weights.reduce((a,b)=>a+b,0);
 let pick=randomValue*total;
 for(let i=0;i<species.length;i++){pick-=weights[i];if(pick<0)return species[i].id;}
 return species[species.length-1].id;
}
export function advanceArrival(state,seconds,radius,species=SPECIES,rng=Math.random) {
 if(!Number.isFinite(seconds)||seconds<0)throw new RangeError("Invalid elapsed time");
 if(!eligibleSpecies(species,state,radius).length)return {...state};
 const period=arrivalIntervalSeconds(radius);
 let elapsed=state.arrivalElapsed+seconds;
 if(!Number.isFinite(elapsed))throw new RangeError("Arrival clock overflow");
 const nextCounts={...state.pokemon};
 let events=0;
 while(elapsed+1e-10>=period){
  if(events++>=100000)throw new RangeError("Arrival simulation budget exceeded");
  elapsed-=period;
  const candidates=eligibleSpecies(species,{...state,pokemon:nextCounts},radius);
  if(!candidates.length)break;
  const id=drawSpecies(candidates,nextCounts,rng());
  const n=nextCounts[id]||0;
  if(!Number.isSafeInteger(n+1))throw new RangeError("Pokemon count exceeds safe precision");
  nextCounts[id]=n+1;
 }
 return {...state,arrivalElapsed:Math.max(0,elapsed),pokemon:nextCounts};
}
