import assert from "node:assert/strict";
import { launchChromium } from "./launch-chromium.mjs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const base = process.argv[2] ?? pathToFileURL("downloads/index.html").href;
const browser = await launchChromium();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base);
  const count = await page.locator(".card").count();
  const entries = await page.evaluate(()=>library.items);
  assert.equal(count, entries.length);
  assert.equal(new Set(entries.map(item=>item.id)).size,count);
  for (const item of entries) {
    const path = decodeURIComponent(item.pdf.slice(3));
    const bytes = await readFile(path);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256);
    await readFile(decodeURIComponent(item.html));
  }
  await page.evaluate(()=>Promise.all(Array.from(document.images, image=>{ image.loading="eager"; return image.decode(); })));
  for (const width of [360,390,768,1024,1440]) {
    await page.setViewportSize({width,height:870});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  for (const group of new Set(entries.map(item=>item.group))) {
    await page.getByRole("button",{name:group,exact:true}).click();
    assert.equal(await page.locator(".card").count(),entries.filter(item=>item.group===group).length);
  }
  await page.getByRole("button",{name:"All",exact:true}).click();
  await page.locator("input").fill("GenAI");
  await page.locator("select").selectOption("1");
  assert.equal(await page.locator(".card").count(),1);
  await page.locator("input").fill("no-such-edition");
  assert.equal(await page.locator(".card").count(),0);
  await page.getByRole("button",{name:"All",exact:true}).click();
  assert.equal(await page.locator(".card").count(),count);
  if (base.startsWith("http")) {
    const download = page.waitForEvent("download",{timeout:15000});
    await page.locator(".primary").click();
    const file = await download;
    assert.equal(file.suggestedFilename(),"Prakhar-Tech-2p.pdf");
    assert.deepEqual(await readFile(await file.path()),await readFile("Prakhar-Tech-2p.pdf"));
  }
  assert.deepEqual(errors,[]);
  console.log(count+" documents, images, file digests, navigation, filters and five viewport widths passed");
} finally {
  await browser.close();
}
