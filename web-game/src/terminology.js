// Approved player-facing vocabulary (2026-12-18).
// Current v5 saves use life/lifetimeLife, while internal engine field names
// remain stable. Legacy v1-v4 saves and POKETREE4 codes migrate on load.
export const GAME_TERMS=Object.freeze({
 life:Object.freeze({name:"생명력",abbr:"LP",english:"Life Points"}),
 reincarnation:Object.freeze({name:"환생",implemented:false}),
 essence:Object.freeze({name:"생명의 정수",abbr:"LE",implemented:false}),
 seedUpgrades:Object.freeze({name:"씨앗 강화",implemented:false})
});
export const formatLife=(value)=>value+" "+GAME_TERMS.life.abbr;
export const formatLifeRate=(value)=>value+" "+GAME_TERMS.life.abbr+"/초";
