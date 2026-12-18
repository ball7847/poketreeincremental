// Diagnostic companion for the seeded integrated-game TL20 model.
// Computes EACH TL upgrade interval rather than only TL10/16/20 summaries.
import {simulateTl20,POLICIES} from "./simulate-tl20-integrated.mjs";
import {treeCost,leafCost,growthPerSecond} from "../web-game/src/balance-model.js";
const parseArgs=()=>{
 const args=Object.fromEntries(process.argv.slice(2).map(v=>{
  const m=/^--([a-z-]+)=(.*)$/.exec(v);if(!m)throw new Error("Expected --key=value");
  return [m[1],m[2]];
 }));
 for(const k of Object.keys(args))if(!["seeds","policies","horizon"].includes(k))throw new Error("Unknown option: "+k);
 const seeds=(args.seeds??"20261217,20261218,20261219").split(",").map(Number);
 const policies=(args.policies??"roi-affordable,tree-only,root10-roi,freeze-ll-at-tl18,freeze-ll-at-tl19").split(",");
 const horizonSeconds=Number(args.horizon??21600);
 if(!seeds.length||seeds.length>100||!seeds.every(s=>Number.isSafeInteger(s)&&s>=0&&s<=4294967295))throw new Error("Invalid seeds");
 if(!policies.length||!policies.every(p=>POLICIES.includes(p)))throw new Error("Invalid policies");
 return {seeds,policies,horizonSeconds};
};
function describe(result){
 const rows=[];
 for(let target=1;target<=20;target++){
  const at=result.milestones.TL[target];
  if(at===undefined)continue;
  const previous=target===1?0:(result.milestones.TL[target-1]??null);
  const next=target<20?(result.milestones.TL[target+1]??null):null;
  const leafAt=Object.entries(result.milestones.LL).filter(([,t])=>t<=at).reduce((max,[level])=>Math.max(max,Number(level)),0);
  const sample=result.samples.reduce((best,item)=>item.atSeconds<=at?item:best,null);
  rows.push({level:target,atSeconds:at,
   waitSincePrevious:previous===null?null:at-previous,
   leafLevelReached:leafAt,
   nextTLBaseCost:target<20?treeCost(target).toString():null,
   LPBasePerSecond:growthPerSecond(target,leafAt).toString(),
   followingWait:next===null?null:next-at,
   nearestEarlierSample:sample?.atSeconds??null});
 }
 const intervalCauses=rows.filter(r=>r.level>=2).map(r=>{
  const lv=r.level-1,start=result.milestones.TL[lv];
  const until=r.atSeconds;
  const llBuys=(result.diagnostics?.purchaseRecords??[]).filter(p=>p.kind==="leaves"&&p.atSeconds>=start&&p.atSeconds<=until);
  const wait=result.diagnostics?.wallStats[lv]??null;
  const spend=llBuys.reduce((sum,p)=>sum+Number(p.LPcost),0);
  return {from:lv,to:r.level,seconds:r.waitSincePrevious,
   leafPurchases:llBuys.length,leafLPSpent:spend,
   leafUpgradeLevels:llBuys.map(p=>p.level),
   LPBlockedSeconds:wait?.lpShort??null,
   normalEnergyBlockedSeconds:wait?.energyShort??null,
   blockedBothSeconds:wait?.bothShort??null,
   affordableSeconds:wait?.affordable??null};
 });
 const waits=rows.filter(r=>r.waitSincePrevious!==null).sort((a,b)=>b.waitSincePrevious-a.waitSincePrevious);
 const firstCatch=result.milestones.firstCatch;
 const highLevel=rows.filter(r=>r.level>=10);
 return {policy:result.policy,seed:result.seed,reachedTL20:result.reachedTL20,
  TL20AtSeconds:result.TL20AtSeconds,finalTL:result.final.tree,
  topWaits:waits.slice(0,8),perTL:rows,intervalCauses,
  waitsPostTL16:highLevel.filter(r=>r.level>16).reduce((sum,r)=>sum+r.waitSincePrevious,0),
  firstCatch:{
   rattata:firstCatch.rattata??null,pidgey:firstCatch.pidgey??null,
   bellsprout:firstCatch.bellsprout??null,spearow:firstCatch.spearow??null,
   bulbasaur:firstCatch.bulbasaur??null,charmander:firstCatch.charmander??null,
   squirtle:firstCatch.squirtle??null,pikachu:firstCatch.pikachu??null},
  final:{tree:result.final.tree,leaves:result.final.leaves,root:result.final.root,
   LPperSecond:result.final.LPperSecond,
   normalPerSecond:result.final.normalPerSecond,grassPerSecond:result.final.grassPerSecond,
   pokemonTotal:result.final.pokemonTotal},
  lastSamples:result.samples.slice(-8)};
}
const {seeds,policies,horizonSeconds}=parseArgs();
const records=[];
for(const policy of policies)for(const seed of seeds){
 const result=simulateTl20({policy,seed,horizonSeconds,stepSeconds:1,sampleEverySeconds:120,diagnostics:true});
 records.push(describe(result));
}
const comparisons=policies.map(policy=>{
 const members=records.filter(r=>r.policy===policy);
 const intervals=[];
 for(let level=2;level<=20;level++){
  const observed=members.map(r=>r.perTL.find(x=>x.level===level)?.waitSincePrevious).filter(x=>x!==undefined);
  if(observed.length)intervals.push({from:level-1,to:level,observed:observed.length,minSeconds:Math.min(...observed),
   maxSeconds:Math.max(...observed),averageSeconds:observed.reduce((a,b)=>a+b,0)/observed.length});
 }
 intervals.sort((a,b)=>b.averageSeconds-a.averageSeconds);
 return {policy,longestIntervals:intervals.slice(0,10),intervals:intervals.sort((a,b)=>a.to-b.to)};
});
console.log(JSON.stringify({kind:"TL20-timewall-diagnostics",horizonSeconds,seeds,policies,
 caveats:["uses actual game engine and fixed purchasing policy, no offline/human reaction times",
  "level intervals include any LL/RL purchases, RNG and resource delays; not pure LP wait",
  "Wait classification is based on state at each tick start, not a causal counterfactual of alternative purchases"],comparisons,records},null,2));
