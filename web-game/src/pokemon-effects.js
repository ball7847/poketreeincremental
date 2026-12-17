// Pokemon effects v0.4: one-time unlock at the first owned individual.
// Future count-based upgrades are intentionally NOT part of this module.
export const POKEMON_EFFECTS=Object.freeze({
 rattata:{kind:"increase",target:"gp",value:0.10,label:"GP 획득량 +10%"},
 pidgey:{kind:"increase",target:"gp",value:0.10,label:"GP 획득량 +10%"},
 bellsprout:{kind:"increase",target:"gp",value:0.10,label:"GP 획득량 +10%"},
 mankey:{kind:"increase",target:"radius",value:0.05,label:"영향력 반지름 +5%"},
 spearow:{kind:"increase",target:"gp",value:0.10,label:"GP 획득량 +10%"},
 weedle:{kind:"discount",target:"leaves",value:0.03,label:"LL GP 비용 3% 감소"},
 caterpie:{kind:"discount",target:"leaves",value:0.03,label:"LL GP 비용 3% 감소"},
 kakuna:{kind:"discount",target:"leaves,root",value:0.03,label:"LL·RL GP 비용 3% 감소"},
 metapod:{kind:"discount",target:"leaves,root",value:0.03,label:"LL·RL GP 비용 3% 감소"},
 geodude:{kind:"increase",target:"ground",value:0.10,label:"땅 에너지 생산량 +10%"},
 bulbasaur:{kind:"amplify",target:"grass",value:1.2,label:"풀 에너지 생산량 ×1.2"},
 charmander:{kind:"amplify",target:"fire",value:1.2,label:"불꽃 에너지 생산량 ×1.2"},
 squirtle:{kind:"amplify",target:"water",value:1.2,label:"물 에너지 생산량 ×1.2"},
 pikachu:{kind:"unlock",target:"automation",value:null,label:"TL·LL·RL·SL 자동구매 해금"},
 eevee:{kind:"amplify",target:"all-energy",value:1.08,label:"모든 타입 에너지 생산량 ×1.08"}
});
export const owns=(state,id)=>(state.pokemon?.[id]??0)>=1;
export function pokemonModifiers(state){
 const result={gpIncrease:0,radiusIncrease:0,discount:{tree:1,leaves:1,root:1},energyIncrease:{},energyAmplify:{}};
 for(const [id,e] of Object.entries(POKEMON_EFFECTS)){
  if(!owns(state,id)||e.kind==="unlock")continue;
  if(e.kind==="discount"){
   for(const target of e.target.split(","))result.discount[target]*=1-e.value;
  }else if(e.kind==="increase"){
   if(e.target==="gp")result.gpIncrease+=e.value;
   else if(e.target==="radius")result.radiusIncrease+=e.value;
   else result.energyIncrease[e.target]=(result.energyIncrease[e.target]??0)+e.value;
  }else if(e.kind==="amplify"){
   result.energyAmplify[e.target]=(result.energyAmplify[e.target]??1)*e.value;
  }
 }
 return result;
}
export function energyEffectMultiplier(modifiers,type){
 return (1+(modifiers.energyIncrease[type]??0))*
  (modifiers.energyAmplify[type]??1)*(modifiers.energyAmplify["all-energy"]??1);
}
