// Approved player-facing vocabulary (2026-12-18).
// Keep engine field names ("growth", "lifetime", "gpIncrease", etc.) and save
// keys stable for backwards compatibility; this module changes *labels* only.
export const GAME_TERMS=Object.freeze({
 life:Object.freeze({name:"생명력",abbr:"LP",english:"Life Points"}),
 reincarnation:Object.freeze({name:"환생",implemented:false}),
 essence:Object.freeze({name:"생명의 정수",abbr:"LE",implemented:false}),
 seedUpgrades:Object.freeze({name:"씨앗 강화",implemented:false})
});
export const formatLife=(value)=>value+" "+GAME_TERMS.life.abbr;
export const formatLifeRate=(value)=>value+" "+GAME_TERMS.life.abbr+"/초";
