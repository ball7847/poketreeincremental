import {freshState,UPGRADE_DEFS,cost,upgradeCosts,production,tick,buy,serialize,deserialize,influence,typeRates,toggleAutoBuy} from "./game.js";
import {influenceAreaKm2,milestonesReached} from "./balance-model.js";
import {SPECIES,TYPE_IDS,eligibleSpecies,arrivalIntervalSeconds} from "./pokemon.js";
import {BALANCE} from "./balance-config.js";
import {owns} from "./pokemon-effects.js";
import {pokemonInfo,spriteUrl,ownedPokemon,hasOwnedPokemon} from "./pokemon-ui.js";
const STORAGE_KEY="poketree.incremental.demo.v1";
const el=id=>document.getElementById(id);
let state=freshState();
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)state=deserialize(raw);}
catch(error){el("status").textContent="저장 데이터 읽기 실패: "+error.message;}
function save(silent=false){try{localStorage.setItem(STORAGE_KEY,serialize(state));if(!silent)el("status").textContent="브라우저에 저장했습니다.";}catch{el("status").textContent="저장 실패: 저장 공간을 확인하세요.";}}
const controls=UPGRADE_DEFS.map(def=>{
 const row=document.createElement("article");row.className="upgrade";
 const head=document.createElement("div");head.className="upgrade-heading";
 const icon=document.createElement("span");icon.className="upgrade-icon";icon.setAttribute("aria-hidden","true");icon.textContent=def.id==="tree"?"🌳":def.id==="leaves"?"🍃":"🌱";
 const info=document.createElement("div");const name=document.createElement("h3");name.textContent=def.name;const level=document.createElement("span");level.className="upgrade-level";
 const description=document.createElement("p");description.textContent=def.description;info.append(name,level,description);head.append(icon,info);
 const foot=document.createElement("div");foot.className="upgrade-footer";const priceWrap=document.createElement("div");priceWrap.className="upgrade-price";const caption=document.createElement("small");caption.textContent="다음 강화 비용";const priceValue=document.createElement("strong");priceWrap.append(caption,priceValue);
 const button=document.createElement("button");button.type="button";button.className="btn";button.textContent="강화하기";button.setAttribute("aria-label",def.name+" 구매");
 button.addEventListener("click",()=>{const outcome=buy(state,def.id);if(!outcome.bought)return;state=outcome.state;save(true);render();el("status").textContent=def.name+" 강화 완료";});
 const autoButton=document.createElement("button");autoButton.type="button";autoButton.className="btn secondary auto-toggle";autoButton.setAttribute("aria-label",def.name+" 자동구매");
 autoButton.addEventListener("click",()=>{state=toggleAutoBuy(state,def.id);save(true);render();});
 const actions=document.createElement("div");actions.className="upgrade-actions";actions.append(button,autoButton);
 foot.append(priceWrap,actions);row.append(head,foot);el("upgrades").append(row);return {def,level,priceValue,button,autoButton};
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
const ENERGY_PAGE_SIZE=6;
let energyPage=0;
function changeEnergyPage(delta){energyPage=Math.max(0,Math.min(Math.ceil(energyRows.length/ENERGY_PAGE_SIZE)-1,energyPage+delta));render();}
el("energy-prev").addEventListener("click",()=>changeEnergyPage(-1));
el("energy-next").addEventListener("click",()=>changeEnergyPage(1));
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
 el("rate").textContent="+ "+production(state).format()+" GP/초";
 el("lifetime").textContent=state.lifetime.format();
 el("tree-level").textContent="TL "+state.levels.tree.toLocaleString("ko-KR");
 el("leaf-level").textContent="LL "+state.levels.leaves.toLocaleString("ko-KR");
 const radius=influence(state);el("influence").textContent=radius.toFixed(3)+" km";
 el("area").textContent=influenceAreaKm2(radius).toFixed(2)+" km²";
 el("region-radius").textContent=radius.toFixed(3)+" km";
 el("root-level").textContent="RL "+state.levels.root.toLocaleString("ko-KR");
 el("population").textContent=Object.values(state.pokemon).reduce((a,b)=>a+b,0).toLocaleString("ko-KR")+"마리";
 const reached=milestonesReached(radius);el("milestones").textContent=reached.length?reached.map(x=>x+"km").join(", "):"없음";
 const candidates=eligibleSpecies(SPECIES,state,radius);const interval=arrivalIntervalSeconds(radius);
 el("arrival").textContent=candidates.length?Math.max(0,interval-state.arrivalElapsed).toFixed(2)+"초 / "+interval.toFixed(2)+"초":"대기 (등장 가능 0종)";
 const rates=typeRates(state);
 
 energyRows.forEach(({row},i)=>{row.hidden=Math.floor(i/ENERGY_PAGE_SIZE)!==energyPage;});

 el("energy-pager").textContent=(energyPage+1)+" / "+Math.ceil(energyRows.length/ENERGY_PAGE_SIZE);
 const owned=ownedPokemon(SPECIES,state);
 const unlocked=hasOwnedPokemon(state);
 const pokemonTab=document.querySelector('.nav-tab[data-tab="pokemon"]');
 pokemonTab.disabled=!unlocked;
 pokemonTab.setAttribute("aria-disabled",String(!unlocked));
 pokemonTab.title=unlocked?"보유 포켓몬 보기":"포켓몬을 처음 획득하면 열립니다";
 if(!unlocked&&document.getElementById("tab-pokemon").classList.contains("active"))selectTab("tree");
 el("pokemon-page-label").textContent=owned.length+"종 보유";
 el("pokemon-empty").hidden=owned.length>0;


 el("energy-prev").disabled=energyPage===0;
 el("energy-next").disabled=(energyPage+1)*ENERGY_PAGE_SIZE>=energyRows.length;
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
 for(const ctl of controls){
  const lvl=state.levels[ctl.def.id];ctl.autoButton.textContent=owns(state,"pikachu")?(state.autoBuy[ctl.def.id]?"자동 ON":"자동 OFF"):"자동 🔒";
  ctl.autoButton.disabled=!owns(state,"pikachu");
  ctl.autoButton.classList.toggle("enabled",Boolean(state.autoBuy[ctl.def.id]&&owns(state,"pikachu")));
  ctl.autoButton.setAttribute("aria-label",ctl.def.name+" "+(owns(state,"pikachu")?"자동구매 "+(state.autoBuy[ctl.def.id]?"켜짐":"꺼짐"):"피카츄 획득 후 자동구매 해금"));
  ctl.autoButton.setAttribute("aria-pressed",String(Boolean(state.autoBuy[ctl.def.id])));ctl.level.textContent="Lv. "+lvl.toLocaleString("ko-KR");
  if(lvl>=BALANCE.maxUpgradeLevel){ctl.priceValue.textContent="최대 레벨";ctl.button.disabled=true;continue;}
  const fee=upgradeCosts(ctl.def.id,lvl,state);
  const names={normal:"노말",grass:"풀",ground:"땅"};
  ctl.priceValue.textContent=fee.growth.format()+" GP"+(fee.energy.compare(0)>0?" + "+fee.energy.format()+" "+names[fee.energyType]+" 에너지":"");
  ctl.button.disabled=state.growth.compare(fee.growth)<0||state.energy[fee.energyType].compare(fee.energy)<0;
 }
}
el("save").addEventListener("click",()=>save());
el("reset").addEventListener("click",()=>{if(!window.confirm("이 브라우저의 테스트 진행 상황을 초기화할까요?"))return;state=freshState();save(true);selectTab("tree");render();el("status").textContent="테스트 진행이 초기화되었습니다.";});
let last=performance.now(),autosave=0;
function frame(now){
 const seconds=Math.max(0,Math.min((now-last)/1000,1));last=now;
 try{state=tick(state,seconds);render();autosave+=seconds;if(autosave>=15){save(true);autosave=0;}}
 catch(error){el("status").textContent="수치 처리 오류: "+error.message;return;}
 window.setTimeout(()=>requestAnimationFrame(frame),120);
}
render();requestAnimationFrame(frame);
