// Bounded, early-game-only synthetic model. This is not a whole-game prediction.
// Evaluate three policies with 0.25-second purchase checks, no root/Pokemon/regions.
// Use numbers only inside this bounded early-game analysis, not in game currency storage.
import {treeCost,leafCost,growthPerSecond,influenceRadiusKm} from "../web-game/src/balance-model.js";
const DT=0.25,HORIZON=3600;
const modes=["roi-affordable","tree-only","leaves-only"];
function simulate(mode){
  let t=0,l=0,balance=0,spent=0,purchases=0;
  const events=[];
  const rate=(tree,leaves)=>growthPerSecond(tree,leaves).raw.toNumber();
  for(let step=1;step<=HORIZON/DT;step++){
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
      if(best.id==="tree"){t++;if([1,5,10,20].includes(t))events.push({atSeconds:step*DT,event:"tree",level:t});}
      else{l++;if([1,5,10].includes(l))events.push({atSeconds:step*DT,event:"leaves",level:l});}
    }
  }
  return {policy:mode,simulationSeconds:HORIZON,stepSeconds:DT,treeLevel:t,leafLevel:l,
    growthPerSecond:Number(rate(t,l).toFixed(4)),
    radiusKm:Number(influenceRadiusKm(t,0).toFixed(4)),
    remainingGrowth:Number(balance.toFixed(2)),spentGrowth:Number(spent.toFixed(2)),
    purchases,events};
}
const results=modes.map(simulate);
console.log(JSON.stringify({kind:"synthetic-early-game-only",limits:["0.25s purchase polling",
"no Pokemon/root/region/automation/offline/prestige","not a calibrated whole-game or real-world elapsed time"],results},null,2));
