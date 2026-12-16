// Experimental species roster for mechanics testing, not approved release content.
export const TYPE_IDS=Object.freeze(["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"]);
export const SPECIES=Object.freeze([
  {id:"bulbasaur",name:"이상해씨",types:["grass","poison"],requires:{tree:0}},
  {id:"charmander",name:"파이리",types:["fire"],requires:{tree:2}},
  {id:"squirtle",name:"꼬부기",types:["water"],requires:{tree:4}},
  {id:"pidgey",name:"구구",types:["normal","flying"],requires:{radius:0.8}},
  {id:"caterpie",name:"캐터피",types:["bug"],requires:{tree:6}},
  {id:"pikachu",name:"피카츄",types:["electric"],requires:{root:4}}
]);
export const POKEMON_ROSTER_EXPERIMENTAL=true;
export function weightForCount(count) {
  if (!Number.isSafeInteger(count)||count<0) throw new RangeError("Invalid Pokemon count");
  if (count===0)return 1;
  if (count===1)return 2;
  if (count===2)return 5;
  return 5+Math.floor(Math.sqrt(count-2));
}
export function eligibleSpecies(species,state,radius) {
  return species.filter(s=>{
    const q=s.requires||{};
    return (q.tree===undefined||state.levels.tree>=q.tree)&&
      (q.root===undefined||state.levels.root>=q.root)&&
      (q.radius===undefined||radius>=q.radius)&&
      (q.region===undefined||(state.regions||[]).includes(q.region))&&
      (q.pokemon===undefined||Object.entries(q.pokemon).every(([id,n])=>(state.pokemon[id]||0)>=n));
  });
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
  // Each draw updates its species weight before the next draw.
  let elapsed=state.arrivalElapsed+seconds;
  if(!Number.isFinite(elapsed))throw new RangeError("Arrival clock overflow");
  const nextCounts={...state.pokemon};
  let events=0;
  // Deliberately finite safety budget: never silently discard arrivals on large offline jumps.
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
