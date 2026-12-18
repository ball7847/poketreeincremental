import {test,expect} from "@playwright/test";
const types=["normal","fire","water","electric","grass","ice","fighting","poison","ground","flying","psychic","bug","rock","ghost","dragon","dark","steel","fairy"];
const storageKey="poketree.incremental.demo.v1";
function saveData(tree=5){return {version:4,balanceId:"poketree-experimental-0.4",growth:"100",lifetime:"100",levels:{tree,leaves:0,root:0},pokemon:{},energy:Object.fromEntries(types.map(t=>[t,"0"])),arrivalElapsed:0,regions:[],autoBuy:{tree:false,leaves:false,root:false}};}
test.use({viewport:{width:390,height:844}});
test("local load confirms and restores save, cancel preserves live progress",async({page})=>{
 await page.goto("/");
 await page.locator("#settings-open").click();
 await expect(page.locator("#settings-dialog")).toBeVisible();
 await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key:storageKey,data:saveData(7)});
 page.once("dialog",d=>d.dismiss());
 await page.locator("#local-load").click();
 await expect(page.locator("#save-feedback")).toContainText("취소");
 await page.once("dialog",d=>d.accept());
 await page.locator("#local-load").click();
 await expect(page.locator("#save-feedback")).toContainText("완료");
 await page.locator("#settings-close").click();
 await expect(page.locator("#tree-level")).toContainText("TL 7");
});
test("clipboard copy and manual paste import round trip",async({page,context})=>{
 await context.grantPermissions(["clipboard-read","clipboard-write"]);
 await page.goto("/");
 await page.locator("#settings-open").click();
 await page.locator("#clipboard-save").click();
 const code=await page.locator("#save-code-input").inputValue();
 expect(code).toMatch(/^POKETREE6:/);
 await page.locator("#save-code-input").fill("broken");
 await page.once("dialog",d=>d.accept());
 await page.locator("#clipboard-read").click();
 await expect(page.locator("#save-feedback")).toContainText("완료");
 await page.locator("#save-code-input").fill(code);
 await page.once("dialog",d=>d.accept());
 await page.locator("#clipboard-import").click();
 await expect(page.locator("#save-feedback")).toContainText("완료");
});
test("TXT export downloads code and TXT import validates before replace",async({page})=>{
 await page.goto("/");
 await page.locator("#settings-open").click();
 const downloadPromise=page.waitForEvent("download");
 await page.locator("#file-save").click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toMatch(/^PokeTree_Save_\d{8}_\d{6}\.txt$/);
 const input=page.locator("#save-file-input");
 await input.setInputFiles({name:"corrupt.txt",mimeType:"text/plain",buffer:Buffer.from("broken")});
 await expect(page.locator("#save-feedback")).toContainText("실패");
 const code=await page.locator("#save-code-input").inputValue();
 // Generate the same save code through the clipboard export action without requiring clipboard permission.
 await page.locator("#clipboard-save").click();
 const valid=await page.locator("#save-code-input").inputValue();
 expect(valid).toMatch(/^POKETREE6:/);
 page.once("dialog",d=>d.accept());
 await input.setInputFiles({name:"valid.txt",mimeType:"text/plain",buffer:Buffer.from(valid)});
 await expect(page.locator("#save-feedback")).toContainText("완료");
});

test("v4 local save is migrated to v6 LP fields on save without losing Pokemon or levels",async({page})=>{
 await page.goto("/",{waitUntil:"domcontentloaded"});
 const original={...saveData(20),growth:"1e1000",lifetime:"1e1000",levels:{tree:20,leaves:10,root:8,stem:2},
  pokemon:{rattata:3,pikachu:1,eevee:2},autoBuy:{tree:true,leaves:false,root:false,stem:false},arrivalElapsed:4.5};
 await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key:storageKey,data:original});
 await page.reload({waitUntil:"domcontentloaded"});
 await expect(page.locator("#tree-level")).toContainText("TL 20");
 await expect(page.locator(".upgrade").nth(3).locator(".upgrade-level")).toContainText("SL. 2");
 await page.locator("#settings-open").click();
 await page.locator("#save").click();
 const migrated=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
 expect(migrated.version).toBe(6);
 expect(migrated.life).toBe("1e1000");
 expect(migrated.lifetimeLife).toBe("1e1000");
 expect(migrated.growth).toBeUndefined();
 expect(migrated.lifetime).toBeUndefined();
 expect(migrated.pokemon).toEqual(original.pokemon);
 expect(migrated.levels).toEqual(original.levels);
 expect(migrated.autoBuy).toEqual(original.autoBuy);
 await page.reload({waitUntil:"domcontentloaded"});
 await expect(page.locator("#tree-level")).toContainText("TL 20");
 await expect(page.locator(".upgrade").nth(3).locator(".upgrade-level")).toContainText("SL. 2");
});
