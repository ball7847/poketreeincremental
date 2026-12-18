// Repeatable early-game synthetic growth comparison.
// Game-time progression under discrete 0.25-second purchase checks.
// No player reaction time, actual offline earnings, Pokemon, root, or region actions.
import assert from "node:assert/strict";
import {treeCost,leafCost,growthPerSecond,advanceInfluenceMeters} from "../web-game/src/balance-model.js";
import {BALANCE} from "../web-game/src/balance-config.js";

const DT=BALANCE.simulation.purchaseCheckIntervalSeconds;
const HORIZON=3600;
export const POLICY_NAMES=["roi-affordable","tree-only","leaves-only"];
export function simulate(mode, horizon=HORIZON){
  if(!POLICY_NAMES.includes(mode))throw new RangeError("Unknown purchase policy");
  if(!Number.isFinite(horizon)||horizon<=0)throw new RangeError("Invalid simulation horizon");
  let t=0,l=0,balance=10,spent=0,purchases=0,influenceMeters=0; // Starting grant makes TL1 purchasable at zero production.
  const events=[];
  const rate=(tree,leaves)=>growthPerSecond(tree,leaves).raw.toNumber();
  for(let step=1;step<=Math.ceil(horizon/DT);step++){
    balance+=rate(t,l)*DT;
    influenceMeters=advanceInfluenceMeters(influenceMeters,t,0,DT);
    for(let k=0;k<30;k++){
      const candidates=[];
      if(mode!=="leaves-only"){
        const price=treeCost(t).raw.toNumber();
        if(price<=balance)candidates.push({id:"tree",price,gain:rate(t+1,l)-rate(t,l)});
      }
      // This simulator has no Pokemon; no Grass energy is available before TL16.
      if(mode!=="tree-only" && l < BALANCE.energyGate.leavesStartTargetLevel-1){
        const price=leafCost(l).raw.toNumber();
        if(price<=balance)candidates.push({id:"leaves",price,gain:rate(t,l+1)-rate(t,l)});
      }
      if(!candidates.length)break;
      const best=candidates.reduce((a,b)=>a.price/a.gain<=b.price/b.gain?a:b);
      balance-=best.price;spent+=best.price;purchases++;
      if(best.id==="tree"){
        t++;
        if([1,5,10,20].includes(t))events.push({atSeconds:step*DT,event:"tree",level:t});
      } else {
        l++;
        if([1,5,20].includes(l))events.push({atSeconds:step*DT,event:"leaves",level:l});
      }
    }
  }
  return {policy:mode,simulationSeconds:horizon,stepSeconds:DT,
    tree10AtSeconds:events.find(x=>x.event==="tree"&&x.level===10)?.atSeconds??null,
    treeLevel:t,leafLevel:l,LPperSecond:Number(rate(t,l).toFixed(4)),
    influenceMeters:Number(influenceMeters.toFixed(4)),
    remainingLP:Number(balance.toFixed(2)),
    spentLP:Number(spent.toFixed(2)),purchases,events};
}
const direct=process.argv[1] && import.meta.url.endsWith("/"+process.argv[1].replaceAll("\\","/").split("/").pop());
if(direct){
  const results=POLICY_NAMES.map(policy=>simulate(policy));
  console.log(JSON.stringify({
    kind:"synthetic-early-game-only",
    limits:["0.25-second purchase polling","comparison of selected policies, not global optimum",
      "no Pokemon/root/region/automation/offline/prestige","LL capped at 10 because no Grass energy is produced",
      "does not predict human elapsed time","TL10 360s target is strategy-dependent; Pokemon effects excluded"],results
  },null,2));
}
