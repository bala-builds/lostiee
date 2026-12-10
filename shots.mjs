import puppeteer from 'puppeteer-core';
import fs from 'fs';
const BASE = process.argv[2] || 'http://localhost:3000';
const OUT = process.argv[3] || '/downloads/shots/after';
const PROFILE = process.argv[4] || '/tmp/trace-shots-after';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: PROFILE,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto(BASE + '/', { waitUntil: 'networkidle0' });
await sleep(2200);
await page.screenshot({ path: `${OUT}/1-home.png` });

await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.door')].find(el => el.textContent.includes('I found something'));
  if (a) a.click();
});
await page.waitForFunction(() => location.pathname.includes('/report/'), { timeout: 10000 });
await sleep(900);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.chip')].find(el => el.textContent.includes('Wallet at the library'));
  if (b) b.click();
});
await sleep(2500);
await page.screenshot({ path: `${OUT}/2-report.png`, fullPage: true });
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Log it found'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/match/'), { timeout: 30000 });
await sleep(3500);
await page.screenshot({ path: `${OUT}/3-match.png`, fullPage: true });

await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Prove it is mine'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 12000 });
await sleep(2600);
await page.screenshot({ path: `${OUT}/4-verify.png` });
const answers = ['dark brown leather', 'a 500 rupee note', 'a scratch on the back panel bottom left'];
for (const a of answers) {
  await page.waitForFunction(() => {
    const i = document.querySelector('.composer input');
    return i && !i.disabled;
  }, { timeout: 20000 });
  await page.type('.composer input', a, { delay: 10 });
  await page.evaluate(() => document.querySelector('.composer .send')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await sleep(1500);
}
await page.waitForFunction(() => document.body.innerText.includes('Claim'), { timeout: 25000 });
await sleep(1200);
await page.screenshot({ path: `${OUT}/5-verdict.png`, fullPage: true });
await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.btn.primary')].find(el => el.textContent.includes('handover'));
  if (a) a.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/handover/'), { timeout: 12000 });
await sleep(2200);
await page.screenshot({ path: `${OUT}/6-handover.png`, fullPage: true });
console.log('ERRORS', JSON.stringify(errors.slice(0, 6)));
await browser.close();
