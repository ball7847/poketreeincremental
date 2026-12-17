// Compare Pokemon RNG seeds and purchase policies without hiding censored runs.
// Example: node tools/simulate-tl20-batch.mjs --seeds=5,6,7 --policies=roi-affordable,tree-only --horizon=21600
import {simulateTl20,POLICIES} from "./simulate-tl20-integrated.mjs";
const arg=Object.fromEntries(process.argv.slice(2).map(a=>{
 const m=/^--([a-z-]+)=(.*)$/.exec(a);
 if(!m)throw new RangeError("Expected --key=value");
 return [m[1],m[2]];
}));
const allowed=new Set(["seeds","policies","horizon","step","auto"]);
for(const k of Object.keys(arg))if(!allowed.has(k))throw new RangeError("Unknown option "+k);
const seeds=(arg.seeds??"20261217,20261218,20261219").split(",").map(Number);
const policies=(arg.policies??"roi-affordable,tree-only,root10-roi").split(",");
const horizon=Number(arg.horizon??21600),step=Number(arg.step??1),auto=arg.auto??"none";
if(!seeds.length||seeds.length>100||new Set(seeds).size!==seeds.length||
 !seeds.every(s=>Number.isSafeInteger(s)&&s>=0&&s<=4294967295)||
 !policies.length||policies.length>3||new Set(policies).size!==policies.length||
 !policies.every(p=>POLICIES.includes(p)))throw new RangeError("Invalid seeds or policies");
const runs=[];
for(const policy of policies)for(const seed of seeds){
 const result=simulateTl20({seed,policy,horizonSeconds:horizon,stepSeconds:step,auto,sampleEverySeconds:1800});
 runs.push({policy,seed,TL10AtSeconds:result.TL10AtSeconds,TL16AtSeconds:result.TL16AtSeconds,
  TL20AtSeconds:result.TL20AtSeconds,reachedTL20:result.reachedTL20,
  finalTL:result.final.tree,finalLL:result.final.leaves,finalRL:result.final.root,
  pokemon:result.final.pokemonTotal,firstBellsprout:result.milestones.firstCatch.bellsprout??null,
  firstNormalProducer:Math.min(...["rattata","pidgey","spearow","eevee"].map(id=>result.milestones.firstCatch[id]??Infinity)),
  manualPurchases:result.manualPurchases,autoPurchases:result.autoPurchases});
}
for(const run of runs)if(!Number.isFinite(run.firstNormalProducer))run.firstNormalProducer=null;
const groups=policies.map(policy=>{
 const items=runs.filter(r=>r.policy===policy);
 const completed=items.filter(r=>r.reachedTL20);
 const times=completed.map(r=>r.TL20AtSeconds).sort((a,b)=>a-b);
 return {policy,totalRuns:items.length,reachedTL20:completed.length,
   censoredAtHorizon:items.length-completed.length,
   observedMinimumSeconds:times[0]??null,
   observedMedianSeconds:times.length?times[Math.floor((times.length-1)/2)]:null,
   observedMaximumSeconds:times.at(-1)??null};
});
console.log(JSON.stringify({
 kind:"tl20-integrated-seeded-batch",seeds,policies,horizon,step,auto,
 caveat:"Statistics describe only completed runs. Non-completions are censored; observed median is NOT a population median when censoring occurs.",
 groups,runs
},null,2));
