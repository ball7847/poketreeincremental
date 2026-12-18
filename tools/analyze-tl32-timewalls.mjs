// TL32 integrated 41-Pokemon time-wall report using the *actual* game engine.
// Usage: node tools/analyze-tl32-timewalls.mjs --policy=roi-affordable --seed=20261217 --horizon=86400
import {simulateTl20,POLICIES} from "./simulate-tl20-integrated.mjs";
import {treeCost} from "../web-game/src/balance-model.js";
import {SPECIES} from "../web-game/src/pokemon.js";
import {POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
const opt=Object.fromEntries(process.argv.slice(2).map(a=>{const m=/^--([a-z-]+)=(.*)$/.exec(a);if(!m)throw Error("Invalid argument");return [m[1],m[2]];}));
for(const k of Object.keys(opt))if(!["policy","seed","horizon","step","auto"].includes(k))throw Error("Unexpected argument "+k);
const policy=opt.policy??"roi-affordable",seed=Number(opt.seed??20261217),horizonSeconds=Number(opt.horizon??86400),stepSeconds=Number(opt.step??1),auto=opt.auto??"none";
if(!POLICIES.includes(policy))throw Error("Invalid policy");
const output=simulateTl20({policy,seed,targetTreeLevel:32,horizonSeconds,stepSeconds,auto,diagnostics:true,sampleEverySeconds:900});
const endTL=output.final.tree;
const allTL=Array.from({length:33},(_,level)=>{
 const seconds=level===0?0:(output.milestones.TL[level]??null);
 const prior=level<=1?0:(output.milestones.TL[level-1]??null);
 const initial=prior==null?null:prior;
 const wait=seconds==null||initial==null?null:seconds-initial;
 const stat=output.diagnostics.wallStats[level-1]??{};
 const lower=initial??Infinity,upper=seconds??(level===endTL+1?output.elapsedSeconds:-Infinity);
 const purchases=output.diagnostics.purchaseRecords.filter(p=>p.atSeconds>=lower&&p.atSeconds<upper);
 const sumFor=id=>purchases.filter(p=>p.kind===id).reduce((a,p)=>a+Number(p.LPcost),0);
 return {level,atSeconds:seconds,waitSeconds:wait,
  ...((level>0&&initial!==null)?{lpBlockedSeconds:stat.lpShort??0,energyBlockedSeconds:stat.energyShort??0,
   bothBlockedSeconds:stat.bothShort??0,affordableSeconds:stat.affordable??0}:{}),
  LLspent:sumFor("leaves"),SLspent:sumFor("stem"),RLspent:sumFor("root"),
  leafBuys:purchases.filter(p=>p.kind==="leaves").map(p=>p.level),
  stemBuys:purchases.filter(p=>p.kind==="stem").map(p=>p.level),
  nextTreeLP:level>0&&level<=32?treeCost(level-1).toString():null};
});
const wallList=allTL.filter(x=>x.waitSeconds!==null&&x.level>=2).sort((a,b)=>b.waitSeconds-a.waitSeconds).slice(0,12);
const catches=Object.fromEntries(SPECIES.map(s=>[s.name,output.milestones.firstCatch[s.id]??null]));
const firstAt=Object.fromEntries(["raticate","sentret","furret","zigzagoon","zigzagoon_galar","linoone","linoone_galar","obstagoon","bidoof","bibarel","patrat","watchog","lillipup","herdier","stoutland","bunnelby","diggersby","yungoos","gumshoos","skwovet"].map(id=>[id,output.milestones.firstCatch[id]??null]));
const summary={policy,seed,horizonSeconds,elapsedSeconds:output.elapsedSeconds,
 reachedTL32:output.reachedTarget,TL32AtSeconds:output.targetAtSeconds,
 finalTL:output.final.tree,finalLL:output.final.leaves,finalRL:output.final.root,
 finalSL:output.final.stem,totalPokemon:output.final.pokemonTotal,
 TL20AtSeconds:output.TL20AtSeconds,TL23AtSeconds:output.TL23AtSeconds,
 topWalls:wallList.map(x=>({from:x.level-1,to:x.level,seconds:x.waitSeconds,
 lpBlocked:x.lpBlockedSeconds,energyBlocked:x.energyBlockedSeconds,bothBlocked:x.bothBlockedSeconds,
 LLspent:x.LLspent,SLspent:x.SLspent,leafBuys:x.leafBuys,stemBuys:x.stemBuys})),
 importantCatches:firstAt,
 finalNextTL:output.bottlenecks.tree};
const catchRows=SPECIES.map(species=>{
 const eligibility=output.milestones.firstEligible?.[species.id]??null;
 const catchDetail=output.milestones.firstCatchDetails?.[species.id]??null;
 return {id:species.id,name:species.name,effect:POKEMON_EFFECTS[species.id]?.label??null,
  eligibleAtSeconds:eligibility?.atSeconds??null,eligibleTL:eligibility?.TL??null,
  caughtAtSeconds:catchDetail?.atSeconds??null,caughtTL:catchDetail?.TL??null,
  delayAfterEligibilitySeconds:catchDetail&&eligibility?catchDetail.atSeconds-eligibility.atSeconds:null,
  immediateRateMultiplier:catchDetail?.immediateRateMultiplier??null};
});
console.log("TL32_SUMMARY "+JSON.stringify(summary));
for(const row of catchRows)console.log("TL32_CATCH "+JSON.stringify(row));
for(const row of allTL)console.log("TL32_LEVEL "+JSON.stringify(row));
console.log("TL32_FULL_JSON_START");
console.log(JSON.stringify({metadata:{kind:"TL32 41-Pokemon full engine simulation",policy,seed,horizonSeconds,stepSeconds,auto,
 limitations:["All arrivals/LP/energy/type effects use actual game tick and buy in one-second intervals","This strategy is not a global-optimal policy and zero human response delay is assumed","No region, offline, prestige or berry synergy","Censored runs report TL32AtSeconds:null; this does not mean the horizon is the finish time"],
 speciesCount:SPECIES.length},summary,levels:allTL,firstCatch:catches,
 pokemonMilestones:output.milestones,catchRows,final:output.final,
 purchases:output.diagnostics.purchaseRecords,events:output.events,samples:output.samples},null,2));
