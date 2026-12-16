import {freshState,UPGRADE_DEFS,cost,production,tick,buy,serialize,deserialize,influence} from "./game.js";
import {influenceAreaKm2,provisionalPokemonCapacity,milestonesReached} from "./balance-model.js";
import {BALANCE} from "./balance-config.js";

const STORAGE_KEY="poketree.incremental.demo.v1"; // Existing saves remain readable.
const el=id=>document.getElementById(id);
let state=freshState();
try {
  const raw=localStorage.getItem(STORAGE_KEY);
  if(raw) state=deserialize(raw);
} catch(error) {el("status").textContent="저장 데이터 읽기 실패: "+error.message;}
function save(silent=false) {
  try {
    localStorage.setItem(STORAGE_KEY,serialize(state));
    if(!silent)el("status").textContent="브라우저에 저장했습니다.";
  } catch {el("status").textContent="저장 실패: 저장 공간을 확인하세요.";}
}
// Build upgrade controls once: do not destroy/recreate interactive buttons every tick.
const controls=UPGRADE_DEFS.map(def=>{
  const row=document.createElement("article");row.className="upgrade";
  const head=document.createElement("div");head.className="upgrade-heading";
  const icon=document.createElement("span");icon.className="upgrade-icon";icon.setAttribute("aria-hidden","true");
  icon.textContent=def.id==="tree"?"🌳":"🍃";
  const info=document.createElement("div");
  const name=document.createElement("h3");name.textContent=def.name;
  const level=document.createElement("span");level.className="upgrade-level";
  const description=document.createElement("p");description.textContent=def.description;
  info.append(name,level,description);head.append(icon,info);
  const foot=document.createElement("div");foot.className="upgrade-footer";
  const priceWrap=document.createElement("div");priceWrap.className="upgrade-price";
  const caption=document.createElement("small");caption.textContent="다음 강화 비용";
  const priceValue=document.createElement("strong");
  priceWrap.append(caption,priceValue);
  const button=document.createElement("button");button.type="button";button.className="btn";
  button.textContent="강화하기";
  button.setAttribute("aria-label",def.name+" 구매");
  button.addEventListener("click",()=>{
    const outcome=buy(state,def.id);
    if(!outcome.bought)return;
    state=outcome.state;save(true);render();
    el("status").textContent=def.name+" 강화 완료";
  });
  foot.append(priceWrap,button);row.append(head,foot);
  el("upgrades").append(row);
  return {def,level,priceValue,button};
});
function render(){
  el("growth").textContent=state.growth.format();
  el("rate").textContent="+ "+production(state).format()+" /초";
  el("lifetime").textContent=state.lifetime.format();
  el("tree-level").textContent="Lv. "+state.levels.tree.toLocaleString("ko-KR");
  el("leaf-level").textContent="Lv. "+state.levels.leaves.toLocaleString("ko-KR");
  const radius=influence(state);
  el("influence").textContent=radius.toFixed(3)+" km";
  el("area").textContent=influenceAreaKm2(radius).toFixed(2)+" km²";
  el("capacity").textContent=provisionalPokemonCapacity(radius).toLocaleString("ko-KR")+"마리";
  const reached=milestonesReached(radius);
  el("milestones").textContent=reached.length?reached.map(x=>x+"km").join(", "):"없음";
  for(const ctl of controls){
    const lvl=state.levels[ctl.def.id],price=cost(ctl.def,lvl);
    ctl.level.textContent="Lv. "+lvl.toLocaleString("ko-KR");
    ctl.priceValue.textContent=price.format();
    ctl.button.disabled=state.growth.compare(price)<0||lvl>=BALANCE.maxUpgradeLevel;
  }
}
el("save").addEventListener("click",()=>save());
el("reset").addEventListener("click",()=>{
  if(!window.confirm("이 브라우저의 테스트 진행 상황을 초기화할까요?"))return;
  state=freshState();save(true);render();el("status").textContent="테스트 진행이 초기화되었습니다.";
});
let last=performance.now(),autosave=0;
function frame(now) {
  const seconds=Math.max(0,Math.min((now-last)/1000,1));last=now;
  try {
    state=tick(state,seconds);
    render();autosave+=seconds;
    if(autosave>=15){save(true);autosave=0;}
  }catch(error){el("status").textContent="수치 처리 오류: "+error.message;return;}
  window.setTimeout(()=>requestAnimationFrame(frame),120);
}
render();requestAnimationFrame(frame);
