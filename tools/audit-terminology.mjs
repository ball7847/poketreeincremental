// Separate (second-pass) release audit for UI labels and safe GP -> LP rename.
// This scans source AND the built player bundle, independently of unit tests.
import {readFileSync,existsSync,readdirSync} from "node:fs";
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
 check(src.includes("생명력(LP)")&&src.includes("누적 LP")&&src.includes("<h1 class=\"app-wordmark\">POKETREE</h1>"),path+" LP labels missing");
 check(!bad.test(src),path+" still shows old currency");
}
check(!/GP\/초|기본 GP|현재 GP|성장력/.test(js),"main.js UI still renders old currency");
check(js.includes("formatLifeRate")&&js.includes("formatLife(fee.growth.format())"),"main.js LP formatting missing");
if(bundle){
 check(!/GP\/초|기본 GP|현재 GP|GP 획득량|누적 GP/.test(bundle),"built app still contains legacy player labels");
 check(bundle.includes("LP"),"bundle missing LP currency marker");
}
for(const def of UPGRADE_DEFS)check(!bad.test(def.description),"upgrade "+def.id+" has old currency label");
for(const [id,e] of Object.entries(POKEMON_EFFECTS))check(!bad.test(e.label),"Pokemon "+id+" has old currency label");
for(const s of SPECIES)check(!bad.test(describeRequirements(s)),"Pokemon "+s.id+" has old requirement label");
check(SPECIES.length===41,"Pokemon roster count changed");
const start=freshState(),save=serialize(start),raw=JSON.parse(save),restored=deserialize(save);
check(raw.version===6&&raw.life==="10"&&raw.lifetimeLife==="0","v6 save or initial amount changed");
check(raw.growth===undefined&&raw.lifetime===undefined&&raw.essence===undefined&&raw.seedUpgrades===undefined,"unapproved save schema fields");
check(serialize(restored)===save,"v6 restore/roundtrip incompatible");
check(production(start).compare(0)===0,"TL0 LP should not produce");
check(upgradeCosts("tree",0,start).growth.compare(10)===0,"TL1 price changed");
check(POKEMON_EFFECTS.oinkologne_female.components[1].value===0.95,"female Oinkologne 0.95x interval changed");
// Verify every active simulator/analysis entrypoint uses LP public data keys.
const simulatorPaths=[
 "tools/simulate-initial-balance.mjs","tools/simulate-tl10-optimal.mjs",
 "tools/simulate-tl20-integrated.mjs","tools/simulate-tl20-batch.mjs",
 "tools/analyze-tl20-timewalls.mjs","tools/analyze-tl23-timewalls.mjs",
 "tools/analyze-tl32-timewalls.mjs"
];
for(const path of simulatorPaths){
 const source=read(path);
 check(!/\bGP\b|GPcost|GPperSecond|GPBlockedSeconds|GPBasePerSecond|gpShort|gpBlockedSeconds|nextTreeGP|LLGP|SLGP/.test(source),path+" contains retired GP output naming");
}
// Recursive source audit: player-visible words and retired simulator JSON keys.
// Do not flag stable engine APIs (growth, lifetime, gpIncrease, lifetimeGP), or
// historical documentation/reports, which must remain readable for migrations.
function collectSources(dir){
 const out=[];
 for(const entry of readdirSync(new URL("../"+dir+"/",import.meta.url),{withFileTypes:true})){
  const rel=dir+"/"+entry.name;
  if(entry.isDirectory())out.push(...collectSources(rel));
  else if(/\.(?:js|mjs|html)$/.test(entry.name))out.push(rel);
 }
 return out;
}
const playerPaths=collectSources("web-game/src").concat(["web-game/index.html"]);
const forbiddenPlayerText=new RegExp(String.raw`(?:성장력|Growth Points|\bGP\s*(?:/초|획득량|비용|생산|보너스)|(?:누적|기본|현재)\s+GP\b)`,"i");
for(const path of playerPaths){
 const source=read(path);
 // Only legacy player labels are prohibited, not internal field names.
 check(!forbiddenPlayerText.test(source),path+" contains old visible currency text");
}
const allSimulatorPaths=collectSources("tools").filter(path=>
 /(?:simulate|analyze)-.*\.mjs$/.test(path));
const oldOutputKeys=/\b(?:GPcost|GPperSecond|GPBlockedSeconds|GPBasePerSecond|gpShort|gpBlockedSeconds|nextTreeGP|LLGP|SLGP)\b/;
for(const path of allSimulatorPaths){
 check(!oldOutputKeys.test(read(path)),path+" exports retired GP keys");
}
const codeChecks=read("web-game/src/game.js");
check(codeChecks.includes("export const SAVE_VERSION=6"),"active save version must be v5");
check(codeChecks.includes("life:state.growth.toString()"),"v5 life field missing");
check(codeChecks.includes("lifetimeLife:state.lifetime.toString()"),"v5 lifetimeLife field missing");
check(codeChecks.includes("raw.version>=5?raw.life:raw.growth"),"v1-v4 growth migration missing");
const saveCodeSource=read("web-game/src/save-code.js");
check(saveCodeSource.includes('SAVE_CODE_PREFIX="POKETREE6:"'),"current code prefix is not version 5");
check(saveCodeSource.includes('PREVIOUS_SAVE_CODE_PREFIX="POKETREE5:"'),"v5 save import no longer supported");
check(saveCodeSource.includes('LEGACY_SAVE_CODE_PREFIX="POKETREE4:"'),"legacy save code import no longer supported");
if(errors.length){for(const e of errors)console.error("FAIL",e);process.exitCode=1;}
else console.log("PASS independent terminology release audit: LP UI, 41 Pokemon, saved v5 economy, reserved LE/reincarnation names, built bundle"+(bundle?" checked":" not present"));
