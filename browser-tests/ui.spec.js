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
 await expect(page.locator("#region-radius")).toContainText("km");
 await expect(page.locator("#area")).toContainText("km²");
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
  levels:{tree:0,leaves:0,root:0},pokemon:{pikachu:1},
  energy:Object.fromEntries(types.map(type=>[type,"0"])),arrivalElapsed:0,regions:[],
  autoBuy:{tree:false,leaves:false,root:false}};
 await page.evaluate(value=>localStorage.setItem("poketree.incremental.demo.v1",JSON.stringify(value)),values);
 await page.reload({waitUntil:"domcontentloaded"});
 const cards=page.locator(".upgrade");await expect(cards).toHaveCount(3);
 for(let i=0;i<3;i++){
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
