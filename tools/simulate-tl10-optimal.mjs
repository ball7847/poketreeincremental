// Event-driven, 0.25-second-quantized early economy purchase planner.
// Each state consists of (TL,LL,LP,time). Prune states dominated by
// an earlier-or-equal state with equal-or-greater remaining LP.
// This is a bounded optimization model, NOT a claim about human play.
import {treeCost,leafCost,growthPerSecond} from "../web-game/src/balance-model.js";
import {BALANCE} from "../web-game/src/balance-config.js";

export function optimizeTree10({
 targetTree=10,maxLeaf=10,maxSeconds=600,
 stepSeconds=BALANCE.simulation.purchaseCheckIntervalSeconds,
 maxLabelsPerPair=500
}={}){
 if(!Number.isSafeInteger(targetTree)||targetTree<1||targetTree>25||
    !Number.isSafeInteger(maxLeaf)||maxLeaf<0||maxLeaf>100||
    !Number.isFinite(maxSeconds)||maxSeconds<=0||
    !Number.isFinite(stepSeconds)||stepSeconds<=0||
    !Number.isSafeInteger(maxLabelsPerPair)||maxLabelsPerPair<1)
   throw new RangeError("Invalid TL optimization settings");
 const rate=(t,l)=>growthPerSecond(t,l).raw.toNumber();
 const rates=Array.from({length:targetTree+1},(_,t)=>
   Array.from({length:maxLeaf+1},(_,l)=>rate(t,l)));
 const treePrices=Array.from({length:targetTree},(_,n)=>treeCost(n).raw.toNumber());
 const leafPrices=Array.from({length:maxLeaf},(_,n)=>leafCost(n).raw.toNumber());
 let current=new Map([["0:0",[{tree:0,leaves:0,seconds:0,lp:10,parent:null,purchase:null}]]]);
 let best=null;
 let statesVisited=0,pruned=0;
 for(let depth=0;depth<=targetTree+maxLeaf&&current.size;depth++){
  const next=new Map();
  for(const labels of current.values()){
   for(const state of labels){
    statesVisited++;
    const {tree,leaves,seconds,lp}=state;
    if(tree===targetTree){
     if(!best||seconds<best.seconds)best=state;
     continue;
    }
    for(const id of ["tree","leaves"]){
     if(id==="tree"&&tree>=targetTree)continue;
     if(id==="leaves"&&(tree===0||leaves>=maxLeaf||leaves>=BALANCE.energyGate.leavesStartTargetLevel-1))continue;
     const price=id==="tree"?treePrices[tree]:leafPrices[leaves];
     const r=rates[tree][leaves];
     if(r===0&&lp<price)continue;
     const waiting=Math.max(0,price-lp)/Math.max(r,Number.MIN_VALUE);
     const steps=Math.max(0,Math.ceil(waiting/stepSeconds-1e-9));
     const newTime=seconds+steps*stepSeconds;
     if(newTime>maxSeconds||(best&&newTime>=best.seconds))continue;
     const newLp=lp+steps*stepSeconds*r-price;
     if(newLp<-1e-5)throw new Error("Negative currency after optimized purchase");
     const candidate={
      tree:tree+(id==="tree"?1:0),
      leaves:leaves+(id==="leaves"?1:0),
      seconds:newTime,lp:Math.max(0,newLp),parent:state,purchase:id
     };
     const key=candidate.tree+":"+candidate.leaves;
     if(!next.has(key))next.set(key,[]);
     next.get(key).push(candidate);
    }
   }
  }
  current=new Map();
  for(const [key,labels] of next){
   labels.sort((a,b)=>a.seconds-b.seconds||b.lp-a.lp);
   const frontier=[];
   let highestLp=-Infinity;
   for(const label of labels){
    if(label.lp>highestLp+1e-7){
     frontier.push(label);
     highestLp=label.lp;
    }else pruned++;
   }
   current.set(key,frontier.slice(0,maxLabelsPerPair));
  }
 }
 if(!best)return {targetTree,tree10AtSeconds:null,policy:"bounded-optimized-purchases",statesVisited,pruned};
 const sequence=[];
 for(let p=best;p?.parent;p=p.parent)sequence.push({
  atSeconds:p.seconds,upgrade:p.purchase,tree:p.tree,leaves:p.leaves
 });
 sequence.reverse();
 return {
  targetTree,tree10AtSeconds:best.seconds,leafLevel:best.leaves,
  policy:"bounded-optimized-purchases",stepSeconds,
  statesVisited,pruned,sequence
 };
}
const direct=process.argv[1]&&import.meta.url.endsWith("/"+process.argv[1].replaceAll("\\","/").split("/").pop());
if(direct)console.log(JSON.stringify(optimizeTree10(),null,2));
