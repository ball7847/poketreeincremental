// Extended observational study to TL40 using the live game engine.
import {simulateTl20} from "./simulate-tl20-integrated.mjs";
import {SPECIES} from "../web-game/src/pokemon.js";
import {POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
const seed=Number(process.argv[2]??20261217);
const policy=process.argv[3]??"freeze-ll-at-tl18-with-stem";
const target=Number(process.argv[4]??40);
const output=simulateTl20({policy,seed,targetTreeLevel:target,horizonSeconds:604800,
 stepSeconds:1,auto:"none",diagnostics:false,sampleEverySeconds:3600});
const walls=Array.from({length:target-1},(_,i)=>{
 const from=i+1,to=from+1;
 const start=output.milestones.TL[from],end=output.milestones.TL[to];
 return start===undefined||end===undefined?null:{from,to,seconds:end-start};
}).filter(Boolean).sort((a,b)=>b.seconds-a.seconds);
const summary={policy,seed,targetTreeLevel:target,reachedTarget:output.reachedTarget,
 elapsedSeconds:output.elapsedSeconds,TL32AtSeconds:output.milestones.TL[32]??null,
 TL36AtSeconds:output.milestones.TL[36]??null,
 TL40AtSeconds:output.milestones.TL[40]??null,TL42AtSeconds:output.milestones.TL[42]??null,
 finalRL:output.final.root,finalInfluenceMeters:output.final.influenceMeters,
 firstCaughtCount:Object.keys(output.milestones.firstCatch).length,
 topWallIntervals:walls.slice(0,10),
 final:output.final,
 limitations:"Single seeded policy, no player latency, region, reincarnation or offline progress. Censored if target TL not reached."};
console.log("TL40_SUMMARY "+JSON.stringify(summary));
for(const species of SPECIES){
 const eligible=output.milestones.firstEligible?.[species.id]??null;
 const caught=output.milestones.firstCatchDetails?.[species.id]??null;
 console.log("TL40_CATCH "+JSON.stringify({id:species.id,name:species.name,
  effect:POKEMON_EFFECTS[species.id]?.label??null,
  eligibleTL:eligible?.TL??null,eligibleAtSeconds:eligible?.atSeconds??null,
  caughtTL:caught?.TL??null,caughtAtSeconds:caught?.atSeconds??null,
  delaySeconds:caught&&eligible?caught.atSeconds-eligible.atSeconds:null,
  immediateRateMultiplier:caught?.immediateRateMultiplier??null}));
}
