import puppeteer from 'puppeteer-core';
import fs from 'fs';
const OUT = '/downloads/shots';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto('http://localhost:3000/report/found', { waitUntil: 'networkidle0' });
await sleep(1200);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.chip')].find(el => el.textContent.includes('Keys at the parking'));
  if (b) b.click();
});
await sleep(900);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Log it found'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/match/'), { timeout: 20000 });
await sleep(1200);
const matchUrl = page.url();
console.log('MATCH', matchUrl, (await page.evaluate(() => document.body.innerText)).replace(/\n+/g,' | ').slice(0, 260));

await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Prove it is mine'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 10000 });
await sleep(2000);
const wrong = ['black', 'nothing much', 'no idea sorry'];
for (const w of wrong) {
  await page.waitForFunction(() => { const i = document.querySelector('.composer input'); return i && !i.disabled; }, { timeout: 15000 });
  await page.type('.composer input', w, { delay: 10 });
  await page.evaluate(() => document.querySelector('.composer .send')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await sleep(1500);
}
await sleep(1500);
await page.screenshot({ path: `${OUT}/20-rejected.png`, fullPage: true });
console.log('REJECTED TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g,' | ').slice(-260));

const verifyUrl = page.url();
await page.goto(verifyUrl, { waitUntil: 'networkidle0' });
await sleep(2500);
await page.screenshot({ path: `${OUT}/21-blocked.png`, fullPage: true });
console.log('BLOCKED TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g,' | ').slice(0, 400));

await page.goto('http://localhost:3000/trust', { waitUntil: 'networkidle0' });
await sleep(900);
await page.screenshot({ path: `${OUT}/22-trust.png`, fullPage: true });
console.log('TRUST TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g,' | ').slice(0, 300));
console.log('ERRORS', JSON.stringify(errors.slice(0, 6)));
await browser.close();
