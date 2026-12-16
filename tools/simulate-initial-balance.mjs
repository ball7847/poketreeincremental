// Repeatable early-game synthetic growth comparison.
// Game-time progression under discrete 0.25-second purchase checks.
// No player reaction time, actual offline earnings, Pokemon, root, or region actions.
import assert from "node:assert/strict";
import {treeCost,leafCost,growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
import {BALANCE} from "../web-game/src/balance-config.js";

const DT=BALANCE.goal.purchaseCheckIntervalSeconds;
const HORIZON=3600;
export const POLICY_NAMES=["roi-affordable","tree-only","leaves-only"];
export function simulate(mode, horizon=HORIZON){
  if(!POLICY_NAMES.includes(mode))throw new RangeError("Unknown purchase policy");
  if(!Number.isFinite(horizon)||horizon<=0)throw new RangeError("Invalid simulation horizon");
  let t=0,l=0,balance=0,spent=0,purchases=0;
  const events=[];
  const rate=(tree,leaves)=>growthPerSecond(tree,leaves).raw.toNumber();
  for(let step=1;step<=Math.ceil(horizon/DT);step++){
    balance+=rate(t,l)*DT;
    for(let k=0;k<30;k++){
      const candidates=[];
      if(mode!=="leaves-only"){
        const price=treeCost(t).raw.toNumber();
        if(price<=balance)candidates.push({id:"tree",price,gain:rate(t+1,l)-rate(t,l)});
      }
      if(mode!=="tree-only"){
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
        if([1,5,10].includes(l))events.push({atSeconds:step*DT,event:"leaves",level:l});
      }
    }
  }
  return {policy:mode,simulationSeconds:horizon,stepSeconds:DT,
    treeLevel:t,leafLevel:l,growthPerSecond:Number(rate(t,l).toFixed(4)),
    radiusKm:Number(influenceRadiusKm(t,0).toFixed(4)),
    remainingGrowth:Number(balance.toFixed(2)),
    spentGrowth:Number(spent.toFixed(2)),purchases,events};
}
export function targetTreeTime(result,level=BALANCE.goal.treeLevel){
  return result.events.find(e=>e.event==="tree"&&e.level===level)?.atSeconds??null;
}
const direct=process.argv[1] && import.meta.url.endsWith("/"+process.argv[1].replaceAll("\\","/").split("/").pop());
if(direct){
  const results=POLICY_NAMES.map(policy=>simulate(policy));
  const reference=results.find(r=>r.policy===BALANCE.goal.policy);
  const observed=targetTreeTime(reference);
  assert.ok(observed!==null,"Tree level target was not reached");
  assert.ok(Math.abs(observed-BALANCE.goal.targetGameSeconds)<=BALANCE.goal.toleranceGameSeconds,
    "Tree level pacing target outside tolerance: "+observed+"s");
  console.log(JSON.stringify({
    kind:"synthetic-early-game-only",
    goal:{...BALANCE.goal,observedGameSeconds:observed,
      absoluteErrorSeconds:Math.abs(observed-BALANCE.goal.targetGameSeconds)},
    limits:["0.25-second purchase polling","comparison of selected policies, not global optimum",
      "no Pokemon/root/region/automation/offline/prestige",
      "does not predict human elapsed time"],results
  },null,2));
}
