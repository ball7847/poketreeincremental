import {test,expect} from "@playwright/test";
const types=["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
test.use({viewport:{width:390,height:844}});
test("influence number opens and closes its modal; settings remain accessible",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 const trigger=page.locator("#influence-open");
 await expect(trigger).toBeVisible();
 await trigger.click();
 await expect(page.locator("#influence-dialog")).toBeVisible();
 await expect(trigger).toHaveAttribute("aria-expanded","true");
 await expect(page.locator("#region-radius")).toContainText("m");
 await expect(page.locator("#influence-speed")).toContainText("+");
 await expect(page.locator("#area")).toHaveCount(0);
 await expect(page.locator("#influence-dialog")).not.toContainText("영향 면적");
 await page.locator("#influence-close").click();
 await expect(page.locator("#influence-dialog")).toBeHidden();
 await expect(trigger).toHaveAttribute("aria-expanded","false");
 await page.locator("#settings-open").click();
 await expect(page.locator("#settings-dialog")).toBeVisible();
 await expect(page.locator("#save")).toBeVisible();
 await expect(page.locator("#reset")).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(page.locator("#settings-dialog")).toBeHidden();
});
test("purchase and auto-toggle are adjacent and independently operable when Pikachu is owned",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 const values={version:4,balanceId:"poketree-experimental-0.4",growth:"1000",lifetime:"1000",
  levels:{tree:20,leaves:0,root:0,stem:0},pokemon:{pikachu:1},
  energy:Object.fromEntries(types.map(type=>[type,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),values);
 await page.reload({waitUntil:"domcontentloaded"});
 const cards=page.locator(".upgrade");await expect(cards).toHaveCount(4);
 for(let i=0;i<4;i++){
  const card=cards.nth(i),purchase=card.locator(".upgrade-actions > button").first(),auto=card.locator(".auto-toggle");
  await expect(auto).toHaveText("자동 OFF");
  await expect(auto).toBeEnabled();
  const left=await purchase.boundingBox(),right=await auto.boundingBox();
  expect(left).not.toBeNull();expect(right).not.toBeNull();
  expect(right.x).toBeGreaterThanOrEqual(left.x+left.width-2);
  await auto.click();
  await expect(auto).toHaveText("자동 ON");
 }
 await page.reload({waitUntil:"domcontentloaded"});
 for(const card of await cards.all())await expect(card.locator(".auto-toggle")).toHaveText("자동 ON");
 const first=cards.first().locator(".auto-toggle");
 await first.click();await expect(first).toHaveText("자동 OFF");
});
test("auto-toggle stays disabled before Pikachu is acquired",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 for(const auto of await page.locator(".auto-toggle").all()){
  await expect(auto).toBeDisabled();
  await expect(auto).toHaveText("자동 🔒");
 }
});

test("new save starts with 10 LP, TL0 generates zero, and all upgrade buttons say 성장",async({page})=>{
 await page.goto("/");
 await expect(page.locator("#growth")).toHaveText("10");
 await expect(page.locator(".life-primary")).toContainText("생명력(LP)");
 await expect(page.locator(".site-header")).toContainText("POKETREE");
 await expect(page.locator(".site-header")).not.toContainText("세계수의 영역");
 await expect(page.locator(".site-header")).not.toContainText("테스트 버전");
 await expect(page.locator(".site-header button")).toHaveCount(1);
 await expect(page.locator(".hero-foot")).toContainText("누적 LP");
 await expect(page.locator(".upgrade").first().locator(".upgrade-price")).toContainText("LP");
 await expect(page.locator("#rate")).toContainText("0 LP/s");
 await expect(page.locator(".upgrade-actions > .btn:not(.auto-toggle)")).toHaveCount(4);
 await expect(page.locator("#tab-tree .upgrade")).toHaveCount(4);
 await expect(page.locator("#tab-tree .upgrade .upgrade-icon")).toHaveCount(0);
 await expect(page.locator("#tab-tree .upgrade .upgrade-current-effect")).toHaveCount(4);
 for(const button of await page.locator(".upgrade-actions > .btn:not(.auto-toggle)").all())await expect(button).toHaveText("성장");
 await page.waitForTimeout(1300);
 await expect(page.locator("#growth")).toHaveText("10");
 await expect(page.locator("#influence")).toHaveText("0.000 m");
 await expect(page.locator("#influence-speed")).toContainText("+0.000000 m/s");
 await page.locator(".upgrade").first().locator(".upgrade-actions > .btn:not(.auto-toggle)").click();
 await expect(page.locator("#tree-level")).toContainText("TL 1");
 await expect(page.locator("#growth")).not.toHaveText("10");
});
test("all 18 energies are displayed together in a 2-column x 9-row grid",async({page})=>{
 await page.goto("/");
 await page.locator('.nav-tab[data-tab="energy"]').click();
 const grid=page.locator("#energy-list");
 await expect(grid).toBeVisible();
 await expect(grid.locator(".fact")).toHaveCount(18);
 for(const fact of await grid.locator(".fact").all())await expect(fact).toBeVisible();
 const columns=await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
 const rows=await grid.evaluate(el=>getComputedStyle(el).gridTemplateRows.split(" ").length);
 expect(columns).toBe(2);
 expect(rows).toBe(9);
 await expect(page.locator("#energy-prev")).toHaveCount(0);
 await expect(page.locator("#energy-next")).toHaveCount(0);
});

test("growth cards display TL base LP, LL +12% per level and RL influence contribution",async({page})=>{
 await page.goto("/");
 const data={version:4,balanceId:"poketree-experimental-0.4",growth:"1000",lifetime:"1000",
  levels:{tree:20,leaves:10,root:20},pokemon:{},
  energy:Object.fromEntries(types.map(t=>[t,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),data);
 await page.reload({waitUntil:"domcontentloaded"});
 const tl=page.locator('[data-upgrade-effect="tree"]');
 const ll=page.locator('[data-upgrade-effect="leaves"]');
 const rl=page.locator('[data-upgrade-effect="root"]');
 await expect(tl).toContainText("기본 생산:");
 await expect(tl).toContainText("LP/s");
 await expect(ll).toContainText("LP 증가: +120%");
 await expect(rl).toContainText("영향력: +2,000%");
});

test("LL9 to LL10 needs no Grass, LL10 to LL11 needs 11 Grass and Bellsprout boosts LP",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 const saved={version:4,balanceId:"poketree-experimental-0.4",growth:"1000000",lifetime:"1000000",
  levels:{tree:5,leaves:9,root:0},pokemon:{},
  energy:Object.fromEntries(types.map(t=>[t,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),saved);
 await page.reload({waitUntil:"domcontentloaded"});
 const leaf=page.locator(".upgrade").nth(1),buyLeaf=leaf.locator(".upgrade-actions > button").first();
 await expect(leaf.locator(".upgrade-price")).not.toContainText("풀 에너지");
 await expect(buyLeaf).toBeEnabled();
 await buyLeaf.click();
 await expect(page.locator(".upgrade").nth(1).locator(".upgrade-level")).toContainText("LL. 10");
 await expect(leaf.locator(".upgrade-price")).toContainText("11 풀 에너지");
 await expect(buyLeaf).toBeDisabled();
 saved.levels.leaves=10;
 saved.pokemon={bellsprout:1};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),saved);
 await page.reload({waitUntil:"domcontentloaded"});
 await page.locator('.nav-tab[data-tab="pokemon"]').click();
 await expect(page.locator(".pokemon-tile").filter({hasText:"모다피"})).toBeVisible();
 await page.locator(".pokemon-tile").filter({hasText:"모다피"}).click();
 await expect(page.locator("#pokemon-dialog-effect")).toHaveText("LP 획득량 +10%");
 await expect(page.locator("#pokemon-dialog-condition")).toContainText("LL 10");
 await expect(page.locator("#pokemon-dialog-types")).toContainText("풀 / 독");
});

test("LL unlocks at TL2, RL at TL10, SL at TL20; SL exponent visible",async({page})=>{
 await page.goto("/");
 const state={version:4,balanceId:"poketree-experimental-0.4",growth:"100000000000",lifetime:"100000000000",
  levels:{tree:1,leaves:0,root:0,stem:0},pokemon:{},
  energy:Object.fromEntries(types.map(type=>[type,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false,stem:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),state);
 await page.reload({waitUntil:"domcontentloaded"});
 const cards=page.locator(".upgrade");
 await expect(cards).toHaveCount(4);
 await expect(cards.nth(1).locator(".upgrade-price")).toContainText("TL 2 해금");
 await expect(cards.nth(2).locator(".upgrade-price")).toContainText("TL 10 해금");
 await expect(cards.nth(3).locator(".upgrade-price")).toContainText("TL 20 해금");
 await expect(cards.nth(1).locator(".upgrade-actions button").first()).toBeDisabled();
 state.levels.tree=2;
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),state);
 await page.reload({waitUntil:"domcontentloaded"});
 await expect(cards.nth(1).locator(".upgrade-actions button").first()).toBeEnabled();
 state.levels.tree=20;state.levels.leaves=20;
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),state);
 await page.reload({waitUntil:"domcontentloaded"});
 await expect(page.locator(".upgrade").nth(3).locator(".upgrade-level")).toContainText("SL. 0");
 await expect(cards.nth(3).locator(".upgrade-price")).toContainText("100,000");
 await cards.nth(3).locator(".upgrade-actions button").first().click();
 await expect(page.locator(".upgrade").nth(3).locator(".upgrade-level")).toContainText("SL. 1");
 await expect(page.locator('[data-upgrade-effect="stem"]')).toContainText("LL 지수증가: ^1.05");
 await expect(cards.nth(3).locator(".upgrade-price")).toContainText("1000000");
});

test("new Pokemon variants and count-based boosts appear in owned collection",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 const types=["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
 const save={version:4,balanceId:"poketree-experimental-0.4",growth:"100000000",lifetime:"100000000",
  levels:{tree:40,leaves:10,root:10,stem:3},
  pokemon:{zigzagoon:1,zigzagoon_galar:1,oinkologne_female:1,oinkologne_male:1,obstagoon:2,greedent:1},
  energy:Object.fromEntries(types.map(t=>[t,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false,stem:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),save);
 await page.reload({waitUntil:"domcontentloaded"});
 await page.locator('.nav-tab[data-tab="pokemon"]').click();
 const tiles=page.locator(".pokemon-tile");
 await expect(tiles.filter({hasText:"지그제구리(원종)"})).toBeVisible();
 await expect(tiles.filter({hasText:"지그제구리(가라르)"})).toBeVisible();
 await expect(tiles.filter({hasText:"퍼퓨돈(암컷)"})).toBeVisible();
 await expect(tiles.filter({hasText:"퍼퓨돈(수컷)"})).toBeVisible();
 await tiles.filter({hasText:"가로막구리"}).click();
 await expect(page.locator("#pokemon-dialog-effect")).toContainText("총 개체수");
 await page.locator("#pokemon-dialog-close").click();
 await tiles.filter({hasText:"요씽리스"}).click();
 await expect(page.locator("#pokemon-dialog-effect")).toContainText("보류");
 await page.locator("#pokemon-dialog-close").click();
 await page.locator('.nav-tab[data-tab="tree"]').click();
 await expect(page.locator("#arrival")).toContainText("초");
});

test("critical startup smoke test: rendering, starter purchase, LP and influence advance without JavaScript errors",async({page})=>{
 const errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/",{waitUntil:"load"});
 await expect(page.locator("#growth")).toHaveText("10");
 await expect(page.locator(".upgrade")).toHaveCount(4);
 const grow=page.locator('.upgrade').first().locator('.upgrade-actions > button').first();
 await expect(grow).toBeEnabled();
 await grow.click();
 await expect(page.locator("#tree-level")).toContainText("TL 1");
 await expect.poll(async()=>Number((await page.locator("#growth").textContent())?.replaceAll(",","")??0),{timeout:6000}).toBeGreaterThan(0);
 await expect.poll(async()=>Number((await page.locator("#influence").textContent())?.replace("m","").trim()??0),{timeout:6000}).toBeGreaterThan(0);
 expect(errors,errors.join("\n")).toEqual([]);
});
