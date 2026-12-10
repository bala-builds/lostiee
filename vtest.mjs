import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push(String(e)));
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

const go = u => p.goto(u, { waitUntil: 'networkidle0' });

await go('http://localhost:3100/v/library');
const t1 = await p.$eval('h1', e => e.textContent);

await p.evaluate(() => [...document.querySelectorAll('.vtabs button')].find(b => b.textContent === 'Report').click());
await p.type('.vpanel input', 'black leather wallet');
await p.evaluate(() => { const s = document.querySelector('.vpanel select'); s.value = s.options[0].value; s.dispatchEvent(new Event('change', { bubbles: true })); });
await p.evaluate(() => [...document.querySelectorAll('.vbtn')].find(b => b.textContent.includes('Find my item')).click());
await new Promise(r => setTimeout(r, 700));
const matchText = await p.$eval('.vmatch', e => e.innerText).catch(() => 'NO MATCH');

await p.evaluate(() => [...document.querySelectorAll('.vbtn')].find(b => b.textContent.includes('Prove it is mine')).click());
await new Promise(r => setTimeout(r, 400));
const qs = await p.$$eval('.vmodal label', ls => ls.map(l => l.textContent.slice(0, 44)));
await p.evaluate(() => { document.querySelectorAll('.vmodal input').forEach(i => { i.value = 'zzz'; i.dispatchEvent(new Event('input', { bubbles: true })); }); });
await p.evaluate(() => [...document.querySelectorAll('.vmodal .vbtn')].find(b => b.textContent.includes('Submit')).click());
await new Promise(r => setTimeout(r, 400));
const verdict = await p.$eval('.vmodal', e => e.innerText.slice(0, 140));
await p.evaluate(() => [...document.querySelectorAll('.vmodal .vbtn')].find(b => b.textContent === 'Close').click());
await p.evaluate(() => [...document.querySelectorAll('.vtabs button')].find(b => b.textContent.startsWith('Claims')).click());
await new Promise(r => setTimeout(r, 400));
const claims = await p.$eval('section', e => e.innerText.slice(0, 180));
await p.screenshot({ path: '/downloads/shots/v-library.png' });

await go('http://localhost:3100/v/flood');
const t2 = await p.$eval('h1', e => e.textContent);
const top = await p.$eval('.vmatch', e => e.innerText.slice(0, 200));
await p.evaluate(() => [...document.querySelectorAll('.vbtn')].find(b => b.textContent.startsWith('Send')).click());
await new Promise(r => setTimeout(r, 400));
const afterAssign = await p.$eval('.vpanel.tight', e => e.innerText.slice(0, 110)).catch(() => 'NO LOG');
await p.screenshot({ path: '/downloads/shots/v-flood.png' });

await go('http://localhost:3100/v');
const all = await p.$$eval('.vhub a', as => as.map(a => a.getAttribute('href')));
const bad = [];
for (const href of all) {
  const r = await p.goto('http://localhost:3100' + href, { waitUntil: 'domcontentloaded' });
  const h1 = await p.$eval('h1', e => e.textContent).catch(() => '');
  if (!r || r.status() >= 400 || !h1) bad.push(href + ' ' + (r ? r.status() : 'x'));
}
console.log(JSON.stringify({ t1, t2, matchText, qs, verdict, claims, top, afterAssign, total: all.length, bad, errs: errs.slice(0, 4) }, null, 1));
await b.close();
