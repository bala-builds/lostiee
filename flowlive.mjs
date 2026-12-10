import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = '/downloads/shots/live';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  userDataDir: '/tmp/trace-live-profile',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto('https://trace-lostfound.vercel.app/', { waitUntil: 'networkidle0' });
await sleep(1200);
await page.screenshot({ path: `${OUT}/01-home.png` });

// found door
const clicked = await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.door')].find(el => el.textContent.includes('I found something'));
  if (a) { a.click(); return true; }
  return false;
});
if (!clicked) throw new Error('found door not found');
await page.waitForFunction(() => location.pathname.includes('/report/'), { timeout: 8000 });
await sleep(800);
await page.screenshot({ path: `${OUT}/02-report-empty.png` });

// use the sample wallet
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.chip')].find(el => el.textContent.includes('Wallet at the library'));
  if (b) b.click();
});
await sleep(1200);
await page.screenshot({ path: `${OUT}/03-report-filled.png`, fullPage: true });

// submit
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Log it found'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/match/'), { timeout: 20000 });
await sleep(1500);
await page.screenshot({ path: `${OUT}/04-match.png`, fullPage: true });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(600);
await page.screenshot({ path: `${OUT}/04b-match-bottom.png` });
console.log('MATCH OVERLAP', JSON.stringify(await page.evaluate(() => {
  const nav = document.querySelector('.nav-inner')?.getBoundingClientRect();
  const btn = [...document.querySelectorAll('button.btn.primary')].pop()?.getBoundingClientRect();
  return { navTop: Math.round(nav?.top ?? -1), btnBottom: Math.round(btn?.bottom ?? -1), clear: !!(btn && nav && btn.bottom < nav.top) };
})));
console.log('MATCH URL', page.url());
console.log('MATCH TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 600));

// verify
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Prove it is mine'));
  if (b) b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 10000 });
await sleep(2200);
await page.screenshot({ path: `${OUT}/05-verify-q1.png` });

const answers = ['dark brown leather', 'a 500 rupee note', 'a scratch on the back panel bottom left'];
for (let i = 0; i < answers.length; i++) {
  await page.waitForFunction(() => {
    const input = document.querySelector('.composer input');
    return input && !input.disabled;
  }, { timeout: 15000 });
  await page.type('.composer input', answers[i], { delay: 12 });
  await page.screenshot({ path: `${OUT}/06-answer-${i + 1}.png` });
  await page.evaluate(() => document.querySelector('.composer .send')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await sleep(1600);
}
await page.waitForFunction(() => document.body.innerText.includes('matched') || document.body.innerText.includes('Claim'), { timeout: 20000 });
await sleep(1200);
await page.screenshot({ path: `${OUT}/07-verdict.png`, fullPage: true });
console.log('VERDICT TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(-500));

// handover
await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.btn.primary')].find(el => el.textContent.includes('handover'));
  if (a) a.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/handover/'), { timeout: 10000 });
await sleep(2000);
await page.screenshot({ path: `${OUT}/08-handover.png`, fullPage: true });
const code = await page.evaluate(() => document.querySelector('.claim-code')?.textContent || '');
console.log('CLAIM CODE', code);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.chip')].find(el => el.textContent.includes('4:00'));
  if (b) b.click();
});
await sleep(500);
await page.screenshot({ path: `${OUT}/09-handover-slot.png`, fullPage: true });

// finder scan
await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.btn')].find(el => el.textContent.includes('Finder'));
  if (a) a.click();
});
await page.waitForFunction(() => location.pathname === '/scan', { timeout: 10000 });
await sleep(600);
await page.type('.input.mono', code.trim(), { delay: 15 });
await page.screenshot({ path: `${OUT}/10-scan.png` });
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Look up'));
  if (b) b.click();
});
await sleep(1200);
await page.screenshot({ path: `${OUT}/11-scan-found.png`, fullPage: true });
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Hand the item over'));
  if (b) b.click();
});
await sleep(1200);
await page.screenshot({ path: `${OUT}/12-closed.png`, fullPage: true });
console.log('CLOSED TEXT', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 300));

// LIVE checks: persistence across reload, PWA on the deployed origin, nav clearance
await page.goto('https://trace-lostfound.vercel.app/cases', { waitUntil: 'networkidle0' });
await sleep(1500);
await page.screenshot({ path: `${OUT}/14-cases.png`, fullPage: true });
const board = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
console.log('CASES TEXT', board.slice(0, 400));

await page.reload({ waitUntil: 'networkidle0' });
await sleep(1500);
const afterReload = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
console.log('PERSIST SAME', afterReload.slice(0, 400) === board.slice(0, 400));

const pwa = await page.evaluate(async () => {
  const href = document.querySelector('link[rel="manifest"]')?.getAttribute('href');
  const res = href ? await fetch(href) : null;
  const json = res ? await res.json() : null;
  const regs = await navigator.serviceWorker.getRegistrations();
  return { href, status: res?.status, name: json?.name, short: json?.short_name, icons: json?.icons?.length, display: json?.display, sw: regs.length };
});
console.log('PWA', JSON.stringify(pwa));

await page.goto('https://trace-lostfound.vercel.app/trust', { waitUntil: 'networkidle0' });
await sleep(900);
await page.screenshot({ path: `${OUT}/22-trust.png`, fullPage: true });
await page.goto('https://trace-lostfound.vercel.app/', { waitUntil: 'networkidle0' });
await sleep(1200);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(600);
await page.screenshot({ path: `${OUT}/bottom-home.png` });
console.log('HOME OVERLAP', JSON.stringify(await page.evaluate(() => {
  const nav = document.querySelector('.nav-inner')?.getBoundingClientRect();
  const last = [...document.querySelectorAll('a.case-row, .case-row')].pop()?.getBoundingClientRect();
  return { navTop: Math.round(nav?.top ?? -1), lastBottom: Math.round(last?.bottom ?? -1), clear: !!(last && nav && last.bottom < nav.top) };
})));
console.log('ERRORS', JSON.stringify(errors.slice(0, 10)));
await browser.close();
