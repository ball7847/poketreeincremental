// 2026-12-18 influence v6 validation against actual game tick/buy and 41-Pokemon system.
// Runs one deterministic seeded policy, evaluates meter thresholds and the
// TL10/RL10 +600s reference holding levels and all modifiers constant.
import {simulateTl20} from "./simulate-tl20-integrated.mjs";
import {advanceInfluenceMeters} from "../web-game/src/balance-model.js";
import {BALANCE} from "../web-game/src/balance-config.js";
const seed=Number(process.argv[2]??20261217);
const policy=process.argv[3]??"root10-roi";
const horizonSeconds=Number(process.argv[4]??86400);
const targetTreeLevel=Number(process.argv[5]??30);
const sim=simulateTl20({seed,policy,targetTreeLevel,horizonSeconds,
 stepSeconds:1,auto:"none",sampleEverySeconds:300,diagnostics:true});
const m=sim.influenceMilestone;
let reference=null;
if(m){
 const after600=advanceInfluenceMeters(m.startMeters,m.tree,m.root,600,m.power);
 reference={
  atSeconds:m.atSeconds,TL:m.tree,RL:m.root,startMeters:m.startMeters,
  referenceMetersAfter600:after600,referenceErrorMeters:after600-1000,
  reached1000AtSeconds:sim.milestones.influenceMeters[1000]??null,
  actualSecondsAfterMilestone:sim.milestones.influenceMeters[1000]===undefined?null:
    sim.milestones.influenceMeters[1000]-m.atSeconds,
  levelsFixedForReference:true
 };
}
const thresholdRows=[100,500,1000,2000,5000,10000].map(meters=>({
 meters,firstReachedAtSeconds:sim.milestones.influenceMeters[meters]??null
}));
const summary={policy,seed,horizonSeconds,targetTreeLevel,
 reachedTarget:sim.reachedTarget,elapsedSeconds:sim.elapsedSeconds,
 finalTL:sim.final.tree,finalRL:sim.final.root,
 finalInfluenceMeters:sim.final.influenceMeters,
 reference,thresholdRows,
 firstMankey:sim.milestones.firstCatch.mankey??null,
 firstGeodude:sim.milestones.firstCatch.geodude??null,
 totalPokemon:sim.final.pokemonTotal,
 topTimewalls:Object.entries(sim.diagnostics.wallStats).map(([tl,w])=>({
  fromTL:Number(tl),toTL:Number(tl)+1,
  seconds:w.seconds,lpBlocked:w.lpShort,energyBlocked:w.energyShort,
  bothBlocked:w.bothShort
 })).sort((a,b)=>b.seconds-a.seconds).slice(0,8),
 limitations:[
  "Actual engine tick and Pokemon RNG with 1s sampling and zero human delay",
  "The 600s benchmark holds TL/RL and Pokemon bonuses fixed from first TL10/RL10 attainment",
  "Actual purchased levels may change during the next 600s and reach 1000m earlier",
  "Results are policy/seed specific, not player population estimates",
  "Region, offline and prestige systems are not implemented"
 ]};
if(reference&&Math.abs(reference.referenceErrorMeters)>1e-6)
 throw Error("Influence 600s calibration mismatch: "+reference.referenceErrorMeters);
console.log("INFLUENCE_V6_SUMMARY "+JSON.stringify(summary));
console.log("INFLUENCE_V6_JSON_START");
console.log(JSON.stringify({summary,samples:sim.samples,milestones:sim.milestones,
 purchases:sim.diagnostics.purchaseRecords,events:sim.events},null,2));
