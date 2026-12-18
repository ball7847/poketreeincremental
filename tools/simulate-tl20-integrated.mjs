// TL20 integrated simulation: exercise the actual game tick(), buy(), Pokemon
// lottery, LP effects, discounts, energy gates, radius and optional auto-buy.
// This is a deterministic *policy experiment*, not a prediction of human play.
import {freshState,tick,buy,upgradeCosts,production,influence,typeRates,toggleAutoBuy,isUpgradeUnlocked} from "../web-game/src/game.js";
import {growthPerSecond} from "../web-game/src/balance-model.js";
import {SPECIES,eligibleSpecies} from "../web-game/src/pokemon.js";
import {BALANCE} from "../web-game/src/balance-config.js";

export const POLICIES=Object.freeze(["tree-only","roi-affordable","root10-roi","root20-roi","freeze-ll-at-tl18","freeze-ll-at-tl19","no-stem-roi","freeze-ll-at-tl20","freeze-ll-at-tl18-with-stem","freeze-ll-at-tl19-with-stem"]);
export const AUTO_MODES=Object.freeze(["none","tree","tree-leaves"]);
const MARKER_LEVELS={tree:new Set([1,2,5,8,10,16,19,20,21,22,23]),leaves:new Set([1,5,10,11,20]),root:new Set([1,5,10]),stem:new Set([1,2,3,4,5,10])};
const num=value=>value.raw.toNumber();
function seededRng(seed){
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
}
function validateOptions({policy,seed,horizonSeconds,stepSeconds,auto,limitPurchasesPerStep}){
 if(!POLICIES.includes(policy))throw new RangeError("Unknown purchase policy");
 if(!AUTO_MODES.includes(auto))throw new RangeError("Unknown automation mode");
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw new RangeError("Invalid RNG seed");
 if(!Number.isSafeInteger(horizonSeconds)||horizonSeconds<1||horizonSeconds>7*86400)throw new RangeError("Invalid horizon");
 if(![1,0.5,0.25].includes(stepSeconds))throw new RangeError("Invalid tick step");
 if(!Number.isSafeInteger(limitPurchasesPerStep)||limitPurchasesPerStep<1||limitPurchasesPerStep>100)throw new RangeError("Invalid purchase limit");
}
function canBuy(state,id){
 if(!isUpgradeUnlocked(state,id))return false;
 const level=state.levels[id];
 if(level>=BALANCE.maxUpgradeLevel)return false;
 const fees=upgradeCosts(id,level,state);
 return state.growth.compare(fees.growth)>=0&&(fees.energy.compare(0)===0||state.energy[fees.energyType].compare(fees.energy)>=0);
}
function choosePurchase(state,policy){
 if(policy==="tree-only")return canBuy(state,"tree")?"tree":null;
 if(((policy==="freeze-ll-at-tl18-with-stem"&&state.levels.tree>=18)||
     (policy==="freeze-ll-at-tl19-with-stem"&&state.levels.tree>=19)||
     (policy==="freeze-ll-at-tl20"&&state.levels.tree>=20))){
  // Keep TL and SL available, but freeze LL to compare post-unlock allocation.
  const ids=["tree","stem"].filter(id=>canBuy(state,id));
  return bestImmediateRoi(state,ids);
 }
 if((policy==="freeze-ll-at-tl18"&&state.levels.tree>=18)||
    (policy==="freeze-ll-at-tl19"&&state.levels.tree>=19))
   return canBuy(state,"tree")?"tree":null;
 // root10-roi is an explicit RL10 Geodude unlocking scenario; RL gains
 // radius/Pokemon access instead of immediate LP, so ROI alone cannot rank it.
 if(policy==="root10-roi"&&state.levels.root<10&&canBuy(state,"root"))return "root";
 if(policy==="root20-roi"&&state.levels.root<20&&canBuy(state,"root"))return "root";
 const ids=policy==="no-stem-roi"?["tree","leaves"]:["tree","leaves","stem"];
 return bestImmediateRoi(state,ids.filter(id=>canBuy(state,id)));
}
function bestImmediateRoi(state,ids){
 const originalRate=num(production(state));
 const candidates=[];
 for(const id of ids){
  if(!canBuy(state,id))continue;
  const growthPrice=num(upgradeCosts(id,state.levels[id],state).growth);
  const next={...state,levels:{...state.levels,[id]:state.levels[id]+1}};
  const gain=num(production(next))-originalRate;
  const score=gain>0?growthPrice/gain:Infinity;
  candidates.push({id,score});
 }
 candidates.sort((a,b)=>a.score-b.score|| (a.id==="tree"?-1:1));
 return candidates[0]?.id??null;
}
function snapshot(state,atSeconds){
 const rates=typeRates(state);
 return {atSeconds,tree:state.levels.tree,leaves:state.levels.leaves,
  root:state.levels.root,stem:state.levels.stem??0,LP:state.growth.toString(),LPperSecond:production(state).toString(),
  grass:state.energy.grass.toString(),normal:state.energy.normal.toString(),
  grassPerSecond:(rates.grass?.toString()??"0"),
  normalPerSecond:(rates.normal?.toString()??"0"),
  influenceMeters:Number((influence(state)*1000).toFixed(5)),
  pokemonTotal:Object.values(state.pokemon).reduce((a,b)=>a+b,0)};
}
export function simulateTl20({
 policy="roi-affordable",seed=20261217,horizonSeconds=6*3600,
 stepSeconds=1,auto="none",limitPurchasesPerStep=40,
 sampleEverySeconds=300,diagnostics=false,targetTreeLevel=20
}={}){
 validateOptions({policy,seed,horizonSeconds,stepSeconds,auto,limitPurchasesPerStep});
 if(!Number.isInteger(targetTreeLevel)||targetTreeLevel<1||targetTreeLevel>100)throw new RangeError("Invalid target TL");
 if(!Number.isFinite(sampleEverySeconds)||sampleEverySeconds<=0)throw new RangeError("Invalid sampling interval");
 let state=freshState(),rng=seededRng(seed),rngDraws=0;
 const random=()=>{rngDraws++;return rng();};
 const events=[],samples=[],firstCatch={},firstEligible={},firstCatchDetails={},milestones={TL:{},LL:{},RL:{},SL:{},influenceMeters:{}};
 const influenceThresholds=[100,500,1000,2000,5000,10000];
 const recordInfluence=atSeconds=>{
  const meters=influence(state)*1000;
  for(const target of influenceThresholds){
   if(meters>=target&&milestones.influenceMeters[target]===undefined)milestones.influenceMeters[target]=atSeconds;
  }
 };
 const recordEligibility=atSeconds=>{
  for(const species of eligibleSpecies(SPECIES,state,influence(state))){
   if(firstEligible[species.id]===undefined)firstEligible[species.id]={
    atSeconds,TL:state.levels.tree,LL:state.levels.leaves,
    RL:state.levels.root,SL:state.levels.stem??0
   };
  }
 };
 const wallStats={},purchaseRecords=[];
 const trackWall=(before,dt)=>{
  if(!diagnostics || before.levels.tree>=targetTreeLevel)return;
  const lvl=before.levels.tree,fee=upgradeCosts("tree",lvl,before);
  const lp=before.growth.compare(fee.growth)>=0;
  const energy=before.energy[fee.energyType].compare(fee.energy)>=0;
  const record=wallStats[lvl]??={seconds:0,lpShort:0,energyShort:0,bothShort:0,affordable:0};
  record.seconds+=dt;
  if(!lp&&!energy)record.bothShort+=dt;
  else if(!lp)record.lpShort+=dt;
  else if(!energy)record.energyShort+=dt;
  else record.affordable+=dt;
 };
 let manualPurchases=0,autoPurchases=0,lastSample=-Infinity,elapsed=0;
 const recordUpgrade=(id,level,time,source)=>{
  const kind={tree:"TL",leaves:"LL",root:"RL",stem:"SL"}[id];
  if(MARKER_LEVELS[id].has(level))events.push({atSeconds:time,kind,level,source});
  if(milestones[kind][level]===undefined)milestones[kind][level]=time;
 };
 const compareLevels=(before,after,time,source)=>{
  for(const id of ["tree","leaves","root","stem"]){
   for(let n=before.levels[id]+1;n<=after.levels[id];n++)recordUpgrade(id,n,time,source);
  }
 };
 const purchase=atSeconds=>{
  for(let j=0;j<limitPurchasesPerStep;j++){
   const id=choosePurchase(state,policy);
   if(!id)break;
   const fee=diagnostics?upgradeCosts(id,state.levels[id],state):null;
   const result=buy(state,id);
   if(!result.bought)throw new Error("Policy chose an unaffordable upgrade");
   if(diagnostics)purchaseRecords.push({atSeconds,kind:id,level:state.levels[id]+1,
    LPcost:fee.growth.toString(),energyCost:fee.energy.toString(),
    energyType:fee.energyType,LPperSecondBefore:production(state).toString()});
   state=result.state;manualPurchases++;
   recordUpgrade(id,state.levels[id],atSeconds,"manual");
  }
 };
 // Player may buy starting TL1 immediately from the 10 LP grant.
 purchase(0);
 recordEligibility(0);
 recordInfluence(0);
 for(let step=1;step<=Math.ceil(horizonSeconds/stepSeconds);step++){
  const dt=Math.min(stepSeconds,horizonSeconds-elapsed);
  if(dt<=0)break;
  const before=state;
  trackWall(before,dt);
  state=tick(state,dt,random);elapsed=Number((elapsed+dt).toFixed(8));
  const autoDelta=["tree","leaves","root","stem"].reduce((n,id)=>n+state.levels[id]-before.levels[id],0);
  autoPurchases+=autoDelta;
  compareLevels(before,state,elapsed,"auto");
  recordEligibility(elapsed);
  recordInfluence(elapsed);
  for(const species of SPECIES){
   const beforeCount=before.pokemon[species.id]??0,afterCount=state.pokemon[species.id]??0;
   if(beforeCount===0&&afterCount>0){
    firstCatch[species.id]=elapsed;
    const without={...state,pokemon:{...state.pokemon,[species.id]:0}};
    const previousRate=production(without),currentRate=production(state);
    firstCatchDetails[species.id]={
     atSeconds:elapsed,TL:state.levels.tree,LL:state.levels.leaves,
     RL:state.levels.root,SL:state.levels.stem??0,
     firstEligible:firstEligible[species.id]??null,
     lpRateBeforeWithoutSpecies:previousRate.toString(),
     lpRateAfterWithSpecies:currentRate.toString(),
     immediateRateMultiplier:previousRate.compare(0)>0
      ?currentRate.div(previousRate).toString():null,
     effectComparison:"one-species-removed-at-catch-state"
    };
    events.push({atSeconds:elapsed,kind:"first-catch",id:species.id,name:species.name});
   }
  }
  // Pikachu unlock is game-driven; automation is player policy, never assumed.
  if(auto!=="none" && (state.pokemon.pikachu??0)>0){
   const requested=auto==="tree"?["tree"]:["tree","leaves"];
   for(const id of requested)if(!state.autoBuy[id])state=toggleAutoBuy(state,id);
  }
  purchase(elapsed);
  recordEligibility(elapsed);
  recordInfluence(elapsed);
  if(elapsed-lastSample>=sampleEverySeconds || state.levels.tree>=targetTreeLevel){
   samples.push(snapshot(state,elapsed));lastSample=elapsed;
  }
  if(state.levels.tree>=targetTreeLevel)break;
 }
 const success=state.levels.tree>=targetTreeLevel;
 const last=snapshot(state,elapsed);
 const bottlenecks={};
 for(const id of ["tree","leaves","root","stem"]){
  const fees=upgradeCosts(id,state.levels[id],state);
  bottlenecks[id]={nextLevel:state.levels[id]+1,
   LPcost:fees.growth.toString(),type:fees.energyType,
   energyCost:fees.energy.toString(),
   lacksLP:state.growth.compare(fees.growth)<0,
   lacksEnergy:fees.energy.compare(0)>0&&state.energy[fees.energyType].compare(fees.energy)<0};
 }
 return {
  kind:"integrated-game-engine-target-TL-simulation",targetTreeLevel,
  policy,seed,horizonSeconds,stepSeconds,auto,elapsedSeconds:elapsed,
  reachedTL20:milestones.TL[20]!==undefined,TL20AtSeconds:milestones.TL[20]??null,
  reachedTarget:success,targetAtSeconds:success?elapsed:null,
  TL21AtSeconds:milestones.TL[21]??null,TL22AtSeconds:milestones.TL[22]??null,TL23AtSeconds:milestones.TL[23]??null,
  TL10AtSeconds:milestones.TL[10]??null,
  TL16AtSeconds:milestones.TL[16]??null,
  rngDraws,manualPurchases,autoPurchases,
  assumptions:["runs actual tick/buy/upgradeCosts, including all 41 Pokemon species/forms, weighted arrival RNG and first-catch bonuses",
   "includes all 18 type energies and their production/multipliers, LP discounts and TL20 Normal-energy gate",
   "after TL20 the ROI policy may purchase SL; SL LP-only costs scale x10 and amplify LL by LL^(1+SL/20)",
   "root10-roi purchases RL to 10, root20-roi purchases RL to 20; both expand long-term influence",
   "manual purchases have zero reaction latency, with decisions only at each tick",
   "auto-buy flags require Pikachu and follow actual engine order/one upgrade per enabled type per tick",
   "influence meters accumulate each tick with TL/RL boosts and distance drag; no offline, region, prestige or human decision modeling",
   "single seed is NOT a mean or an optimal player result"],
  milestones:{TL:milestones.TL,LL:milestones.LL,RL:milestones.RL,SL:milestones.SL,influenceMeters:milestones.influenceMeters,firstCatch,firstEligible,firstCatchDetails},
  influenceMilestone:state.influenceMilestone,
  final:last,bottlenecks,events,samples,
  ...(diagnostics?{diagnostics:{wallStats,purchaseRecords}}:{})
 };
}
function cli(){
 const args=Object.fromEntries(process.argv.slice(2).map(a=>{
  const m=/^--([a-z-]+)=(.*)$/.exec(a);
  if(!m)throw new RangeError("Expected --name=value argument");
  return [m[1],m[2]];
 }));
 const allowed=new Set(["policy","seed","horizon","step","auto","sample","target"]);
 for(const key of Object.keys(args))if(!allowed.has(key))throw new RangeError("Unknown option "+key);
 return simulateTl20({
  policy:args.policy??"roi-affordable",
  seed:args.seed===undefined?20261217:Number(args.seed),
  horizonSeconds:args.horizon===undefined?21600:Number(args.horizon),
  stepSeconds:args.step===undefined?1:Number(args.step),
  auto:args.auto??"none",
  sampleEverySeconds:args.sample===undefined?300:Number(args.sample),
  targetTreeLevel:args.target===undefined?20:Number(args.target)
 });
}
if(process.argv[1]&&import.meta.url.endsWith("/"+process.argv[1].replaceAll("\\","/").split("/").pop())){
 console.log(JSON.stringify(cli(),null,2));
}
