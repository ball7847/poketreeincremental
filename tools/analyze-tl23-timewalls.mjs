// Reproducible TL23 timewall diagnosis with the game's actual economic engine.
// Config: TL5 LL, TL10 RL, TL20 SL, seeded Pokemon arrivals and both energies.
// No game balance changes. A single purchase policy cannot establish an optimum.
import {simulateTl20} from "./simulate-tl20-integrated.mjs";
import {treeCost} from "../web-game/src/balance-model.js";
const SEEDS=[20261217,20261218,20261219];
const POLICIES=["roi-affordable","freeze-ll-at-tl20","freeze-ll-at-tl19-with-stem","freeze-ll-at-tl18-with-stem","no-stem-roi"];
const HORIZON_SECONDS=12*3600;
const records=[];
for(const policy of POLICIES){
 for(const seed of SEEDS){
  const r=simulateTl20({policy,seed,targetTreeLevel:23,horizonSeconds:HORIZON_SECONDS,
   stepSeconds:1,sampleEverySeconds:600,diagnostics:true});
  const levels=["tree","leaves","root","stem"];
  const purchases=r.diagnostics.purchaseRecords;
  const durations=[];
  for(let from=1;from<=22;from++){
   const start=r.milestones.TL[from],end=r.milestones.TL[from+1];
   if(start==null||end==null)continue;
   const inWindow=purchases.filter(p=>p.atSeconds>=start&&p.atSeconds<end);
   const leaf=inWindow.filter(p=>p.kind==="leaves");
   const stem=inWindow.filter(p=>p.kind==="stem");
   const wall=r.diagnostics.wallStats[from]||{};
   durations.push({from,to:from+1,seconds:end-start,
    lpBlockedSeconds:wall.lpShort??0,energyBlockedSeconds:wall.energyShort??0,
    bothBlockedSeconds:wall.bothShort??0,affordableSeconds:wall.affordable??0,
    LLBuys:leaf.map(p=>p.level),LLSpent:leaf.reduce((n,p)=>n+Number(p.LPcost),0),
    SLBuys:stem.map(p=>p.level),SLSpent:stem.reduce((n,p)=>n+Number(p.LPcost),0),
    TLNextBaseLP:treeCost(from).toString()});
  }
  records.push({policy,seed,reachedTL23:r.reachedTarget,
   elapsedSeconds:r.elapsedSeconds,TL10At:r.TL10AtSeconds,TL16At:r.TL16AtSeconds,
   TL20At:r.TL20AtSeconds,TL21At:r.TL21AtSeconds,TL22At:r.TL22AtSeconds,
   TL23At:r.TL23AtSeconds,final:r.final,
   milestones:r.milestones,firstCatch:r.milestones.firstCatch,
   wallDurations:durations,
   topWalls:durations.toSorted((a,b)=>b.seconds-a.seconds).slice(0,6),
   afterTL20Purchases:purchases.filter(p=>p.atSeconds>=(r.TL20AtSeconds??Infinity)&&p.kind!=="root"),
   missingAtHorizon:r.reachedTarget?null:r.bottlenecks.tree});
 }
}
const summary=POLICIES.map(policy=>{
 const rr=records.filter(r=>r.policy===policy),ok=rr.filter(r=>r.reachedTL23);
 const completed=ok.map(r=>r.TL23At).toSorted((a,b)=>a-b);
 return {policy,completed:ok.length,total:rr.length,censored:rr.length-ok.length,
  min:completed.at(0)??null,medianCompleted:completed.length?completed[Math.floor((completed.length-1)/2)]:null,
  max:completed.at(-1)??null};
});
const compact=records.map(r=>({policy:r.policy,seed:r.seed,reachedTL23:r.reachedTL23,elapsed:r.elapsedSeconds,
 TL10:r.TL10At,TL16:r.TL16At,TL20:r.TL20At,TL21:r.TL21At,TL22:r.TL22At,TL23:r.TL23At,
 finalLevels:{TL:r.final.tree,LL:r.final.leaves,RL:r.final.root,SL:r.final.stem},
 topWalls:r.topWalls.map(x=>({interval:`TL${x.from}->${x.to}`,sec:x.seconds,lpBlocked:x.lpBlockedSeconds,
  energyBlocked:x.energyBlockedSeconds,LLLP:x.LLSpent,SLLP:x.SLSpent,SLBuys:x.SLBuys})),
 postTL20:r.afterTL20Purchases.filter(p=>p.kind==="stem").map(p=>({at:p.atSeconds,level:p.level,LPcost:p.LPcost,LPperSecondBefore:p.LPperSecondBefore})),
 missing:r.missingAtHorizon}));
console.log("TL23_SUMMARY "+JSON.stringify({kind:"TL23 integrated timewall",seeds:SEEDS,policies:POLICIES,horizon:HORIZON_SECONDS,summary}));
for(const r of compact)console.log("TL23_RUN "+JSON.stringify(r));
console.log("TL23_FULL_JSON_START");
console.log(JSON.stringify({kind:"TL23 integrated timewall diagnostics",seeds:SEEDS,policies:POLICIES,horizonSeconds:HORIZON_SECONDS,
 summary,records,limitations:["Actual game tick,buy and Pokemon RNG; manual purchases checked once each second",
 "12h horizon is a censoring limit, not an observed finish time if incomplete",
 "ROI strategy chooses only immediately affordable upgrades and is not globally optimal",
 "Pikachu automation stays off; human delay/regions/prestige/offline excluded",
 "LP blocked time is an instantaneous affordability classification, not an alternative-policy causal attribution"]},null,2));
