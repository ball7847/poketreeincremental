// Pokemon effects v0.4: one-time unlock at the first owned individual.
// Count-scaling effects are active once unlocked, with live owned counts.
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
 eevee:{kind:"amplify",target:"all-energy",value:1.08,label:"모든 타입 에너지 생산량 ×1.08"},
 raticate:{"kind":"amplify","target":"gp","value":1.1,"label":"GP 획득량 ×1.10"},
 sentret:{"kind":"increase","target":"gp","value":0.2,"label":"GP 획득량 +20%"},
 furret:{"kind":"amplify","target":"gp","value":1.1,"label":"GP 획득량 ×1.10"},
 zigzagoon:{"kind":"increase","target":"gp","value":0.3,"label":"GP 획득량 +30%"},
 linoone:{"kind":"amplify","target":"gp","value":1.1,"label":"GP 획득량 ×1.10"},
 zigzagoon_galar:{"kind":"increase","target":"gp","value":-0.3,"label":"GP 획득량 -30% (증가 합산항)"},
 linoone_galar:{"kind":"amplify","target":"gp","value":1.2,"label":"GP 획득량 ×1.20"},
 obstagoon:{"kind":"count-amplify","target":"gp","ids":["zigzagoon","zigzagoon_galar","linoone","linoone_galar","obstagoon"],"label":"GP ×(1+지그제구리·직구리·가로막구리 총 개체수/100)"},
 bidoof:{"kind":"increase","target":"gp","value":0.4,"label":"GP 획득량 +40%"},
 bibarel:{"kind":"discount","target":"stem","value":0.03,"label":"SL GP 비용 3% 감소"},
 patrat:{"kind":"increase","target":"gp","value":0.5,"label":"GP 획득량 +50%"},
 watchog:{"kind":"amplify","target":"gp","value":1.24,"label":"GP 획득량 ×1.24"},
 lillipup:{"kind":"increase","target":"gp","value":0.5,"label":"GP 획득량 +50%"},
 herdier:{"kind":"increase","target":"normal","value":0.5,"label":"노말 에너지 생산량 +50%"},
 stoutland:{"kind":"count-amplify","target":"normal","ids":["lillipup","herdier","stoutland"],"label":"노말 에너지 ×(1+요테리·하데리어·바랜드 총 개체수/100)"},
 bunnelby:{"kind":"increase","target":"gp","value":0.6,"label":"GP 획득량 +60%"},
 diggersby:{"kind":"increase","target":"gp","value":10,"label":"GP 획득량 +1000%"},
 yungoos:{"kind":"increase","target":"gp","value":0.7,"label":"GP 획득량 +70%"},
 gumshoos:{"kind":"count-amplify","target":"gp","ids":["rattata","raticate"],"label":"GP ×(1+꼬렛·레트라 총 개체수/100)"},
 skwovet:{"kind":"amplify","target":"gp","value":1.8,"label":"GP 획득량 ×1.80"},
 greedent:{"kind":"pending","target":"normal","value":null,"label":"보류: 나무열매 종류당 노말 에너지 ×(1+0.1×종류 수)"},
 wooloo:{"kind":"increase","target":"gp","value":0.8,"label":"GP 획득량 +80%"},
 dubwool:{"kind":"amplify","target":"gp","value":1.8,"label":"GP 획득량 ×1.80"},
 lechonk:{"kind":"increase","target":"gp","value":0.9,"label":"GP 획득량 +90%"},
 oinkologne_female:{"kind":"compound","components":[{"kind":"amplify","target":"gp","value":1.5},{"kind":"arrival-interval","value":0.95}],"label":"GP 획득량 ×1.50 · 포켓몬 유입 간격 -5% (더 자주 등장)"},
 oinkologne_male:{"kind":"compound","components":[{"kind":"amplify","target":"gp","value":1.5},{"kind":"discount","target":"root","value":0.1}],"label":"GP 획득량 ×1.50 · RL 비용 10% 감소"}
});
export const owns=(state,id)=>(state.pokemon?.[id]??0)>=1;
export function pokemonModifiers(state){
 const result={gpIncrease:0,gpAmplify:1,radiusIncrease:0,arrivalIntervalMultiplier:1,discount:{tree:1,leaves:1,root:1,stem:1},energyIncrease:{},energyAmplify:{}};
 for(const [id,e] of Object.entries(POKEMON_EFFECTS)){
  if(!owns(state,id)||e.kind==="unlock"||e.kind==="pending")continue;
  for(const effect of (e.kind==="compound"?e.components:[e])){
   if(effect.kind==="discount"){
    for(const target of effect.target.split(","))result.discount[target]*=1-effect.value;
   }else if(effect.kind==="increase"){
    if(effect.target==="gp")result.gpIncrease+=effect.value;
    else if(effect.target==="radius")result.radiusIncrease+=effect.value;
    else result.energyIncrease[effect.target]=(result.energyIncrease[effect.target]??0)+effect.value;
   }else if(effect.kind==="amplify"||effect.kind==="count-amplify"){
    const factor=effect.kind==="count-amplify"
     ?1+effect.ids.reduce((n,species)=>n+(state.pokemon?.[species]??0),0)/100:effect.value;
    if(effect.target==="gp")result.gpAmplify*=factor;
    else result.energyAmplify[effect.target]=(result.energyAmplify[effect.target]??1)*factor;
   }else if(effect.kind==="arrival-interval"){
    result.arrivalIntervalMultiplier*=effect.value;
   }
  }
 }
 return result;
}
export function energyEffectMultiplier(modifiers,type){
 return (1+(modifiers.energyIncrease[type]??0))*
  (modifiers.energyAmplify[type]??1)*(modifiers.energyAmplify["all-energy"]??1);
}
