// Renders every snapshot in test/output (or its -changed version when the
// snapshot test wrote one) to a PNG in visualci-out/, using Chromium.
import {readdirSync, readFileSync, mkdirSync, existsSync} from "node:fs";
import {join} from "node:path";
import {chromium} from "playwright";

const dir = "test/output";
const out = "visualci-out";
mkdirSync(out, {recursive: true});
const files = readdirSync(dir).filter((f) => /\.(svg|html)$/.test(f) && !/-changed\.(svg|html)$/.test(f)).sort();

const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: 1200, height: 800}, deviceScaleFactor: 1});
await page.route("**/*", (route) => (route.request().url().startsWith("data:") ? route.continue() : route.abort()));
let n = 0;
for (const file of files) {
  const [name, ext] = [file.replace(/\.(svg|html)$/, ""), file.split(".").pop()];
  const changed = join(dir, `${name}-changed.${ext}`);
  const source = readFileSync(existsSync(changed) ? changed : join(dir, file), "utf-8");
  await page.setContent(
    `<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{margin:0;background:#fff;color:#000;font:10px sans-serif}
      #root{display:inline-block;padding:8px}
    </style></head><body><div id="root">${source}</div></body></html>`,
    {waitUntil: "load"}
  );
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#root").screenshot({path: join(out, `${name}.png`), animations: "disabled"});
  if (++n % 100 === 0) console.log(`${n}/${files.length}`);
}
await browser.close();
console.log(`rendered ${n} snapshots`);
