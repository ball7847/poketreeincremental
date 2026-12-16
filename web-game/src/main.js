import { freshState,UPGRADE_DEFS,cost,production,tick,buy,serialize,deserialize } from "./game.js";
const STORAGE_KEY="poketree.incremental.demo.v1";
const el=id=>document.getElementById(id);
let state=freshState();
try {
  const saved=localStorage.getItem(STORAGE_KEY);
  if (saved) state=deserialize(saved);
} catch (error) { el("status").textContent="저장 데이터를 불러오지 못해 새 게임을 시작했습니다."; }
function save() {
  try { localStorage.setItem(STORAGE_KEY,serialize(state)); el("status").textContent="이 브라우저에 저장했습니다."; }
  catch { el("status").textContent="저장 실패: 브라우저 저장 공간을 확인하세요."; }
}
function render() {
  el("growth").textContent=state.growth.format();
  el("rate").textContent="+ "+production(state).format()+" /초";
  el("lifetime").textContent="누적 생산량: "+state.lifetime.format();
  el("upgrades").replaceChildren(...UPGRADE_DEFS.map(def=>{
    const row=document.createElement("div");row.className="upgrade";
    const info=document.createElement("div");
    const h=document.createElement("h3");h.textContent=def.name+" · Lv."+state.levels[def.id];
    const p=document.createElement("p");p.textContent=def.description;
    info.append(h,p);
    const button=document.createElement("button");
    const price=cost(def,state.levels[def.id]);
    button.textContent="구매 · "+price.format();
    button.disabled=state.growth.compare(price)<0 || state.levels[def.id]>=100000;
    button.addEventListener("click",()=>{
      const outcome=buy(state,def.id);state=outcome.state;
      if(outcome.bought) {save();render();}
    });
    row.append(info,button);
    return row;
  }));
}
el("save").addEventListener("click",save);
el("reset").addEventListener("click",()=>{
  if (!window.confirm("이 브라우저의 데모 진행 상황을 초기화할까요?")) return;
  state=freshState();save();render();
});
let previous=performance.now();
let autosave=0;
function frame(now) {
  // Cap elapsed frame to one second. No offline accrual or uncontrolled catch-up.
  const seconds=Math.max(0,Math.min((now-previous)/1000,1));
  previous=now;
  try {
    state=tick(state,seconds);
    render();autosave+=seconds;
    if(autosave>=15) {save();autosave=0;}
  } catch(error) {
    el("status").textContent="수치 처리 오류: "+error.message;
    return;
  }
  window.setTimeout(()=>requestAnimationFrame(frame),100);
}
render();
requestAnimationFrame(frame);
