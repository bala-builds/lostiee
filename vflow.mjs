import puppeteer from "puppeteer";
const b = await puppeteer.launch({ args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") errs.push(m.text());
});
await p.goto("http://localhost:3100/cases", { waitUntil: "networkidle0" });
const cases = await p.$$eval('a[href^="/case/"]', (as) => as.map((a) => a.getAttribute("href")));
await p.goto("http://localhost:3100" + cases[0], { waitUntil: "networkidle0" });
const body = await p.$eval("body", (e) => e.innerText.slice(0, 200));
await p.screenshot({ path: "/downloads/shots/after-refactor-case.png" });
console.log(JSON.stringify({ cases: cases.length, first: cases[0], body, errs: errs.slice(0, 3) }));
await b.close();
