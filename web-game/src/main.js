import {freshState,UPGRADE_DEFS,cost,upgradeCosts,production,tick,buy,serialize,deserialize,influence,influenceMeters,influenceRate,typeRates,toggleAutoBuy,isUpgradeUnlocked,unlockTreeLevel} from "./game.js";
import {influenceAreaKm2,milestonesReached,growthPerSecond,effectiveLeafLevel} from "./balance-model.js";
import {SPECIES,TYPE_IDS,eligibleSpecies,arrivalIntervalSeconds} from "./pokemon.js";
import {BALANCE} from "./balance-config.js";
import {GAME_TERMS,formatLife,formatLifeRate} from "./terminology.js";
import {owns,pokemonModifiers} from "./pokemon-effects.js";
import {pokemonInfo,spriteUrl,ownedPokemon,hasOwnedPokemon} from "./pokemon-ui.js";
import {encodeSaveCode,parseSaveCode,validateLocalSave,MAX_CODE_CHARS} from "./save-code.js";
const STORAGE_KEY="poketree.incremental.demo.v1";
const el=id=>document.getElementById(id);
let state=freshState();
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)state=deserialize(raw);}
catch(error){el("status").textContent="저장 데이터 읽기 실패: "+error.message;}
function save(silent=false){
 try{localStorage.setItem(STORAGE_KEY,serialize(state));if(!silent)el("status").textContent="로컬 저장 완료";return true;}
 catch{el("status").textContent="저장 실패: 저장 공간을 확인하세요.";return false;}
}
const controls=UPGRADE_DEFS.map(def=>{
 const row=document.createElement("article");row.className="upgrade";
 const head=document.createElement("div");head.className="upgrade-heading";
 const icon=document.createElement("span");icon.className="upgrade-icon";icon.setAttribute("aria-hidden","true");icon.textContent=def.id==="tree"?"🌳":def.id==="leaves"?"🍃":def.id==="root"?"🌱":"🪵";
 const info=document.createElement("div");const name=document.createElement("h3");name.textContent=def.name;const level=document.createElement("span");level.className="upgrade-level";
 const description=document.createElement("p");description.textContent=def.description;const currentEffect=document.createElement("p");currentEffect.className="upgrade-current-effect";currentEffect.setAttribute("data-upgrade-effect",def.id);info.append(name,level,description,currentEffect);head.append(icon,info);
 const foot=document.createElement("div");foot.className="upgrade-footer";const priceWrap=document.createElement("div");priceWrap.className="upgrade-price";const caption=document.createElement("small");caption.textContent="다음 강화 비용";const priceValue=document.createElement("strong");priceWrap.append(caption,priceValue);
 const button=document.createElement("button");button.type="button";button.className="btn";button.textContent="성장";button.setAttribute("aria-label",def.name+" 성장");
 button.addEventListener("click",()=>{const outcome=buy(state,def.id);if(!outcome.bought)return;state=outcome.state;save(true);render();el("status").textContent=def.name+" 강화 완료";});
 const autoButton=document.createElement("button");autoButton.type="button";autoButton.className="btn secondary auto-toggle";autoButton.setAttribute("aria-label",def.name+" 자동구매");
 autoButton.addEventListener("click",()=>{state=toggleAutoBuy(state,def.id);save(true);render();});
 const actions=document.createElement("div");actions.className="upgrade-actions";actions.append(button,autoButton);
 foot.append(priceWrap,actions);row.append(head,foot);el("upgrades").append(row);return {def,level,priceValue,button,autoButton,currentEffect};
});
let selectedPokemon=null,previousPokemonFocus=null;
const pokemonRows=SPECIES.map(s=>{
 const button=document.createElement("button");button.type="button";button.className="pokemon-tile";button.setAttribute("aria-haspopup","dialog");
 const image=document.createElement("img");image.alt="";image.loading="lazy";
 image.addEventListener("error",()=>{image.hidden=true;fallback.hidden=false;});
 const fallback=document.createElement("span");fallback.textContent="🐾";fallback.hidden=true;
 const badge=document.createElement("span");badge.className="pokemon-count";
 const imageWrap=document.createElement("span");imageWrap.className="pokemon-image";imageWrap.append(image,fallback,badge);
 const name=document.createElement("span");name.className="pokemon-label";name.textContent=s.name;
 button.append(imageWrap,name);button.addEventListener("click",()=>openPokemon(s.id,button));
 el("pokemon-list").append(button);return {s,button,badge};
});
function openPokemon(id,source){selectedPokemon=id;previousPokemonFocus=source;el("pokemon-dialog").hidden=false;renderPokemonDetails();el("pokemon-dialog-close").focus();}
function closePokemon(){el("pokemon-dialog").hidden=true;selectedPokemon=null;if(previousPokemonFocus?.isConnected)previousPokemonFocus.focus();}
el("pokemon-dialog-close").addEventListener("click",closePokemon);
el("pokemon-dialog").addEventListener("click",e=>{if(e.target===el("pokemon-dialog"))closePokemon();});
document.addEventListener("keydown",e=>{if(el("pokemon-dialog").hidden)return;if(e.key==="Escape"){e.preventDefault();closePokemon();}else if(e.key==="Tab"){e.preventDefault();el("pokemon-dialog-close").focus();}});
function renderPokemonDetails(){
 if(!selectedPokemon)return;
 const species=SPECIES.find(s=>s.id===selectedPokemon);if(!species)return;
 const p=pokemonInfo(species,state,influence(state));
 el("pokemon-dialog-title").textContent=p.name+" · No."+String(p.pokedex).padStart(3,"0");
 el("pokemon-dialog-image").src=p.sprite;
 el("pokemon-dialog-image").alt=p.name;
 el("pokemon-dialog-types").textContent=p.types;
 el("pokemon-dialog-count").textContent=p.count.toLocaleString("ko-KR")+"마리";
 el("pokemon-dialog-condition").textContent=p.condition;
 el("pokemon-dialog-effect").textContent=p.effect;
 el("pokemon-dialog-effect-status").textContent=p.active?"활성화":"미활성화 (최초 1마리 획득 시 활성화)";
 el("pokemon-dialog-availability").textContent=p.canArrive?"유입 가능 · 현재 추첨 확률 "+p.chance.toFixed(2)+"%":"등장 조건 미충족";
}
const energyRows=TYPE_IDS.map(type=>{
 const row=document.createElement("div");row.className="fact";const title=document.createElement("span");title.textContent=type;const value=document.createElement("strong");row.append(title,value);el("energy-list").append(row);return {type,value,row};
});
function selectTab(id){
 if(id==="pokemon"&&!hasOwnedPokemon(state))return;
 for(const button of document.querySelectorAll(".nav-tab")){
  const active=button.dataset.tab===id;
  button.classList.toggle("active",active);
  button.setAttribute("aria-selected",String(active));
 }
 for(const section of document.querySelectorAll(".tab-panel")){
  const active=section.id==="tab-"+id;
  section.classList.toggle("active",active);
  section.hidden=!active;
 }
 if(!el("pokemon-dialog").hidden)closePokemon();
}
const overlayIds=["influence-dialog","settings-dialog"];
let returnFocus=null;
function syncUtilityDialogState(){
 for(const id of overlayIds){
  const trigger=el(id==="influence-dialog"?"influence-open":"settings-open");
  trigger.setAttribute("aria-expanded",String(!el(id).hidden));
 }
}
function closeUtilityDialog(){
 const open=overlayIds.find(id=>!el(id).hidden);
 if(!open)return;
 el(open).hidden=true;
 syncUtilityDialogState();
 const focusTarget=returnFocus;returnFocus=null;
 if(focusTarget?.isConnected)focusTarget.focus();
}
function openUtilityDialog(id,trigger){
 if(!el("pokemon-dialog").hidden)closePokemon();
 closeUtilityDialog();
 returnFocus=trigger;el(id).hidden=false;
 syncUtilityDialogState();
 el(id==="influence-dialog"?"influence-close":"settings-close").focus();
}
// The entire influence stat, including its live numeric value, is an interactive button.
el("influence-open").addEventListener("click",event=>{event.preventDefault();openUtilityDialog("influence-dialog",el("influence-open"));});
el("settings-open").addEventListener("click",()=>openUtilityDialog("settings-dialog",el("settings-open")));
syncUtilityDialogState();
for(const [id,close] of [["influence-dialog","influence-close"],["settings-dialog","settings-close"]]){
 el(close).addEventListener("click",closeUtilityDialog);
 el(id).addEventListener("click",event=>{if(event.target===el(id))closeUtilityDialog();});
}
document.addEventListener("keydown",event=>{
 const open=overlayIds.find(id=>!el(id).hidden);
 if(!open)return;
 if(event.key==="Escape"){event.preventDefault();closeUtilityDialog();}
 if(event.key==="Tab"){
  const elements=Array.from(el(open).querySelectorAll("button:not(:disabled)"));
  const index=elements.indexOf(document.activeElement);
  if(event.shiftKey&&index<=0){event.preventDefault();elements[elements.length-1].focus();}
  else if(!event.shiftKey&&index===elements.length-1){event.preventDefault();elements[0].focus();}
 }
});
for(const button of document.querySelectorAll(".nav-tab"))button.addEventListener("click",()=>selectTab(button.dataset.tab));
selectTab("tree");
function render(){
 el("growth").textContent=state.growth.format();
 el("rate").textContent="+ "+formatLifeRate(production(state).format());
 el("lifetime").textContent=state.lifetime.format();
 el("tree-level").textContent="TL "+state.levels.tree.toLocaleString("ko-KR");
 el("leaf-level").textContent="LL "+state.levels.leaves.toLocaleString("ko-KR");
 const radius=influence(state);
 const meters=influenceMeters(state);
 const speed=influenceRate(state);
 el("influence").textContent=meters.toFixed(3)+" m";
 el("influence-speed").textContent="영향력 확장: +"+speed.toFixed(6)+" m/s";
 el("area").textContent=influenceAreaKm2(radius).toFixed(2)+" km²";
 el("region-radius").textContent=meters.toFixed(3)+" m";
 el("root-level").textContent="RL "+state.levels.root.toLocaleString("ko-KR");
 el("stem-level").textContent="SL "+(state.levels.stem??0).toLocaleString("ko-KR");
 el("population").textContent=Object.values(state.pokemon).reduce((a,b)=>a+b,0).toLocaleString("ko-KR")+"마리";
 const reached=milestonesReached(radius);el("milestones").textContent=reached.length?reached.map(x=>(x*1000).toLocaleString("ko-KR")+"m").join(", "):"없음";
 const candidates=eligibleSpecies(SPECIES,state,radius);const interval=arrivalIntervalSeconds(radius)*pokemonModifiers(state).arrivalIntervalMultiplier;
 el("arrival").textContent=candidates.length?Math.max(0,interval-state.arrivalElapsed).toFixed(2)+"초 / "+interval.toFixed(2)+"초":"대기 (등장 가능 0종)";
 const rates=typeRates(state);
 

 const owned=ownedPokemon(SPECIES,state);
 const unlocked=hasOwnedPokemon(state);
 const pokemonTab=document.querySelector('.nav-tab[data-tab="pokemon"]');
 pokemonTab.disabled=!unlocked;
 pokemonTab.setAttribute("aria-disabled",String(!unlocked));
 pokemonTab.title=unlocked?"보유 포켓몬 보기":"포켓몬을 처음 획득하면 열립니다";
 if(!unlocked&&document.getElementById("tab-pokemon").classList.contains("active"))selectTab("tree");
 el("pokemon-page-label").textContent=owned.length+"종 보유";
 el("pokemon-empty").hidden=owned.length>0;


 for(const {s,button,badge} of pokemonRows){
  const count=state.pokemon[s.id]||0;
  button.hidden=count===0;
  if(!count)continue;
  const image=button.querySelector("img");
  if(!image.getAttribute("src"))image.src=spriteUrl(s.id);
  badge.textContent=count.toLocaleString("ko-KR");
  button.setAttribute("aria-label",s.name+" "+count+"마리, 정보 보기");
 }
 renderPokemonDetails();
 for(const {type,value} of energyRows)value.textContent=state.energy[type].format()+" (+"+(rates[type]||{format:()=> "0"}).format()+"/초)";
 const baseGp=growthPerSecond(state.levels.tree,0);
 const effLeaves=effectiveLeafLevel(state.levels.leaves,state.levels.stem??0);
 const leafBonus=effLeaves.mul(BALANCE.leaves.additiveBonusPerLevel);
 const leafExtra=baseGp.mul(leafBonus);
 const rootZeroState={...state,levels:{...state.levels,root:0}};
 const rootRadiusContribution=Math.max(0,influence(state)-influence(rootZeroState));
 for(const ctl of controls){
  if(ctl.def.id==="tree")ctl.currentEffect.textContent="기본 "+GAME_TERMS.life.abbr+" 생산: "+baseGp.format()+" "+GAME_TERMS.life.abbr+"/초";
  if(ctl.def.id==="leaves")ctl.currentEffect.textContent="현재 "+GAME_TERMS.life.abbr+" 증가: +"+leafBonus.mul(100).format()+"% (+"+leafExtra.format()+" "+GAME_TERMS.life.abbr+"/초)";
  if(ctl.def.id==="root")ctl.currentEffect.textContent="영향력 확장: +"+influenceRate(state).toFixed(6)+" m/s · RL 기여 "+rootSpeedIncrease.toFixed(6)+" m/s";
  if(ctl.def.id==="stem")ctl.currentEffect.textContent="LL 유효 레벨: "+effLeaves.format()+" · 지수 ^"+(1+(state.levels.stem??0)/20).toFixed(2);
  const lvl=state.levels[ctl.def.id];const available=isUpgradeUnlocked(state,ctl.def.id);
  ctl.autoButton.textContent=owns(state,"pikachu")&&available?(state.autoBuy[ctl.def.id]?"자동 ON":"자동 OFF"):"자동 🔒";
  ctl.autoButton.disabled=!owns(state,"pikachu")||!available;
  ctl.autoButton.classList.toggle("enabled",Boolean(state.autoBuy[ctl.def.id]&&owns(state,"pikachu")));
  ctl.autoButton.setAttribute("aria-label",ctl.def.name+" "+(owns(state,"pikachu")?"자동구매 "+(state.autoBuy[ctl.def.id]?"켜짐":"꺼짐"):"피카츄 획득 후 자동구매 해금"));
  ctl.autoButton.setAttribute("aria-pressed",String(Boolean(state.autoBuy[ctl.def.id])));ctl.level.textContent="Lv. "+lvl.toLocaleString("ko-KR");
  if(!available){ctl.priceValue.textContent="TL "+unlockTreeLevel(ctl.def.id)+" 해금";ctl.button.disabled=true;continue;}
  if(lvl>=BALANCE.maxUpgradeLevel){ctl.priceValue.textContent="최대 레벨";ctl.button.disabled=true;continue;}
  const fee=upgradeCosts(ctl.def.id,lvl,state);
  const names={normal:"노말",grass:"풀",ground:"땅"};
  ctl.priceValue.textContent=formatLife(fee.growth.format())+(fee.energy.compare(0)>0?" + "+fee.energy.format()+" "+names[fee.energyType]+" 에너지":"");
  ctl.button.disabled=!available||state.growth.compare(fee.growth)<0||(fee.energy.compare(0)>0&&state.energy[fee.energyType].compare(fee.energy)<0);
 }
}
const saveInput=el("save-code-input");
const fileInput=el("save-file-input");
function saveMessage(message){el("save-feedback").textContent=message;}
function applySave(json,source){
 let candidate;
 try{candidate=validateLocalSave(json);}
 catch(error){saveMessage("불러오기 실패: "+error.message);return false;}
 if(!window.confirm(source+" 세이브로 현재 진행을 교체할까요? 현재 진행은 덮어써집니다.")){
  saveMessage("불러오기를 취소했습니다.");return false;
 }
 try{localStorage.setItem(STORAGE_KEY,serialize(candidate));}
 catch{saveMessage("저장 공간 오류: 기존 진행을 유지했습니다.");return false;}
 state=candidate;selectTab("tree");render();
 saveMessage(source+" 불러오기 완료");
 el("status").textContent=source+" 세이브를 불러왔습니다.";
 return true;
}
function importCode(value,source){
 try{return applySave(parseSaveCode(value).json,source);}
 catch(error){saveMessage("불러오기 실패: "+error.message);return false;}
}
el("save").addEventListener("click",()=>{if(save())saveMessage("로컬 저장 완료");else saveMessage("로컬 저장 실패");});
el("local-load").addEventListener("click",()=>{
 try{
  const raw=localStorage.getItem(STORAGE_KEY);
  if(!raw)throw new Error("로컬 저장 데이터가 없습니다.");
  applySave(raw,"로컬");
 }catch(error){saveMessage("불러오기 실패: "+error.message);}
});
el("clipboard-save").addEventListener("click",async()=>{
 const value=encodeSaveCode(serialize(state));
 saveInput.value=value;
 try{
  if(!navigator.clipboard?.writeText)throw new Error("클립보드 사용 불가");
  await navigator.clipboard.writeText(value);
  saveMessage("세이브 코드 복사 완료");
 }catch{saveInput.focus();saveInput.select();saveMessage("클립보드 권한 없음: 아래 코드를 직접 복사하세요.");}
});
el("clipboard-read").addEventListener("click",async()=>{
 try{
  if(!navigator.clipboard?.readText)throw new Error("클립보드 읽기 권한 없음");
  const value=await navigator.clipboard.readText();
  if(value.length>MAX_CODE_CHARS)throw new Error("세이브 코드가 너무 큽니다.");
  saveInput.value=value;importCode(value,"클립보드");
 }catch(error){saveMessage("자동 읽기 실패: "+error.message+" 입력창에 붙여넣어 불러오세요.");saveInput.focus();}
});
el("clipboard-import").addEventListener("click",()=>importCode(saveInput.value,"클립보드"));
el("file-save").addEventListener("click",()=>{
 try{
  const code=encodeSaveCode(serialize(state));
  const blob=new Blob([code+"\n"],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;
  const d=new Date(),pad=n=>String(n).padStart(2,"0");
  a.download="PokeTree_Save_"+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+"_"+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())+".txt";
  document.body.append(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  saveMessage("TXT 다운로드 요청 완료");
 }catch(error){saveMessage("파일 내보내기 실패: "+error.message);}
});
el("file-load").addEventListener("click",()=>fileInput.click());
fileInput.addEventListener("change",async()=>{
 const file=fileInput.files?.[0];
 if(!file)return;
 try{
  if(file.size>MAX_CODE_CHARS)throw new Error("파일 크기가 허용 범위를 넘었습니다.");
  if(!/\.txt$/i.test(file.name))throw new Error("TXT 파일만 불러올 수 있습니다.");
  importCode(await file.text(),"TXT 파일");
 }catch(error){saveMessage("파일 불러오기 실패: "+error.message);}
 finally{fileInput.value="";}
});
el("reset").addEventListener("click",()=>{if(!window.confirm("이 브라우저의 테스트 진행 상황을 초기화할까요?"))return;state=freshState();save(true);selectTab("tree");render();el("status").textContent="테스트 진행이 초기화되었습니다.";});
let last=performance.now(),autosave=0;
function frame(now){
 const seconds=Math.max(0,Math.min((now-last)/1000,1));last=now;
 try{state=tick(state,seconds);render();autosave+=seconds;if(autosave>=15){save(true);autosave=0;}}
 catch(error){el("status").textContent="수치 처리 오류: "+error.message;return;}
 window.setTimeout(()=>requestAnimationFrame(frame),120);
}
render();requestAnimationFrame(frame);
