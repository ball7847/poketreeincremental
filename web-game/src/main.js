import {freshState,UPGRADE_DEFS,cost,production,tick,buy,serialize,deserialize,influence} from "./game.js";
import {influenceAreaKm2,provisionalPokemonCapacity,milestonesReached} from "./balance-model.js";
import {BALANCE} from "./balance-config.js";
const STORAGE_KEY="poketree.incremental.demo.v1"; // Legacy key retained for migration.
const el=id=>document.getElementById(id);
let state=freshState();
try{
  const raw=localStorage.getItem(STORAGE_KEY);
  if(raw)state=deserialize(raw);
}catch(error){el("status").textContent="저장 데이터 읽기 실패: "+error.message;}
function save(){
  try{localStorage.setItem(STORAGE_KEY,serialize(state));el("status").textContent="브라우저에 저장했습니다.";}
  catch {el("status").textContent="저장 실패: 저장 공간을 확인하세요.";}
}
function render(){
  el("growth").textContent=state.growth.format();
  el("rate").textContent="+ "+production(state).format()+" /초";
  el("lifetime").textContent="누적 생산량: "+state.lifetime.format();
  const radius=influence(state);
  el("influence").textContent=radius.toFixed(3)+" km (반지름)";
  el("area").textContent=influenceAreaKm2(radius).toFixed(2)+" km²";
  el("capacity").textContent=provisionalPokemonCapacity(radius).toLocaleString("ko-KR")+"마리 (가상 수용량)";
  el("milestones").textContent=milestonesReached(radius).join(", ")||"아직 없음";
  el("upgrades").replaceChildren(...UPGRADE_DEFS.map(def=>{
    const row=document.createElement("div");row.className="upgrade";
    const info=document.createElement("div");
    const h=document.createElement("h3");h.textContent=def.name+" · Lv."+state.levels[def.id];
    const p=document.createElement("p");p.textContent=def.description;
    info.append(h,p);
    const button=document.createElement("button");
    const price=cost(def,state.levels[def.id]);
    button.textContent="구매 · "+price.format();
    button.disabled=state.growth.compare(price)<0 || state.levels[def.id]>=BALANCE.maxUpgradeLevel;
    button.addEventListener("click",()=>{
      const r=buy(state,def.id);state=r.state;
      if(r.bought){save();render();}
    });
    row.append(info,button);return row;
  }));
}
el("save").addEventListener("click",save);
el("reset").addEventListener("click",()=>{
  if(!window.confirm("브라우저에 저장된 현재 테스트 진행을 초기화하시겠습니까?"))return;
  state=freshState();save();render();
});
let previous=performance.now(),autosave=0;
function frame(now){
  const seconds=Math.max(0,Math.min((now-previous)/1000,1));previous=now;
  try{
    state=tick(state,seconds);
    render();autosave+=seconds;
    if(autosave>=15){save();autosave=0;}
  }catch(error){el("status").textContent="수치 처리 오류: "+error.message;return;}
  window.setTimeout(()=>requestAnimationFrame(frame),100);
}
render();requestAnimationFrame(frame);
