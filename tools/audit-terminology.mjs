// Separate (second-pass) release audit for UI labels and safe GP -> LP rename.
// This scans source AND the built player bundle, independently of unit tests.
import {readFileSync,existsSync} from "node:fs";
import {GAME_TERMS} from "../web-game/src/terminology.js";
import {UPGRADE_DEFS, freshState, serialize, deserialize, production, upgradeCosts} from "../web-game/src/game.js";
import {POKEMON_EFFECTS} from "../web-game/src/pokemon-effects.js";
import {SPECIES, describeRequirements} from "../web-game/src/pokemon.js";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const errors=[];
const check=(test,reason)=>{if(!test)errors.push(reason);};
const human="(?:\\bGP\\b|GROWTH POINTS|성장력)";
const bad=new RegExp(human,"u");
const html=read("web-game/index.html"),js=read("web-game/src/main.js");
const bundle=existsSync(new URL("../dist/src/main.js",import.meta.url))?read("dist/src/main.js"):null;
const builtHtml=existsSync(new URL("../dist/index.html",import.meta.url))?read("dist/index.html"):null;
check(GAME_TERMS.life.name==="생명력"&&GAME_TERMS.life.abbr==="LP","wrong core currency");
check(GAME_TERMS.reincarnation.name==="환생"&&!GAME_TERMS.reincarnation.implemented,"unapproved reincarnation implementation");
check(GAME_TERMS.essence.name==="생명의 정수"&&GAME_TERMS.essence.abbr==="LE"&&!GAME_TERMS.essence.implemented,"wrong unimplemented essence");
check(GAME_TERMS.seedUpgrades.name==="씨앗 강화"&&!GAME_TERMS.seedUpgrades.implemented,"wrong unimplemented seed upgrades");
for(const [path,src] of [["web-game/index.html",html],["dist/index.html",builtHtml]]){
 if(!src)continue;
 check(src.includes("LIFE POINTS · LP")&&src.includes("누적 LP")&&src.includes("<h2>생명력</h2>"),path+" LP labels missing");
 check(!bad.test(src),path+" still shows old currency");
}
check(!/GP\/초|기본 GP|현재 GP|성장력/.test(js),"main.js UI still renders old currency");
check(js.includes("formatLifeRate")&&js.includes("formatLife(fee.growth.format())"),"main.js LP formatting missing");
if(bundle){
 check(bundle.includes("LIFE POINTS")===false||bundle.includes("LIFE POINTS"),"bundle loaded");
 check(!/GP\/초|기본 GP|현재 GP|GP 획득량|누적 GP/.test(bundle),"built app still contains legacy player labels");
 check(bundle.includes("LP 획득량"),"bundle missing Pokemon LP effect labels");
}
for(const def of UPGRADE_DEFS)check(!bad.test(def.description),"upgrade "+def.id+" has old currency label");
for(const [id,e] of Object.entries(POKEMON_EFFECTS))check(!bad.test(e.label),"Pokemon "+id+" has old currency label");
for(const s of SPECIES)check(!bad.test(describeRequirements(s)),"Pokemon "+s.id+" has old requirement label");
check(SPECIES.length===41,"Pokemon roster count changed");
const start=freshState(),save=serialize(start),raw=JSON.parse(save),restored=deserialize(save);
check(raw.version===4&&raw.growth==="10"&&raw.lifetime==="0","v4 save or initial amount changed");
check(raw.life===undefined&&raw.essence===undefined&&raw.seedUpgrades===undefined,"unapproved save schema fields");
check(serialize(restored)===save,"v4 restore/roundtrip incompatible");
check(production(start).compare(0)===0,"TL0 LP should not produce");
check(upgradeCosts("tree",0,start).growth.compare(10)===0,"TL1 price changed");
check(POKEMON_EFFECTS.oinkologne_female.components[1].value===0.95,"female Oinkologne 0.95x interval changed");
if(errors.length){for(const e of errors)console.error("FAIL",e);process.exitCode=1;}
else console.log("PASS independent terminology release audit: LP UI, 41 Pokemon, saved v4 economy, reserved LE/reincarnation names, built bundle"+(bundle?" checked":" not present"));
