import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/trace-profile', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

async function rejectOnce(matchUrl) {
  await page.goto(matchUrl, { waitUntil: 'networkidle0' });
  await sleep(1200);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Prove it is mine'));
    if (b) b.click();
  });
  await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 10000 });
  await sleep(2200);
  for (const w of ['black', 'nothing', 'no idea']) {
    await page.waitForFunction(() => { const i = document.querySelector('.composer input'); return i && !i.disabled; }, { timeout: 15000 });
    await page.type('.composer input', w, { delay: 8 });
    await page.evaluate(() => document.querySelector('.composer .send')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await sleep(1400);
  }
  await sleep(1200);
  return page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(-160));
}

await page.goto('http://localhost:3000/report/found', { waitUntil: 'networkidle0' });
await sleep(1000);
await page.evaluate(() => [...document.querySelectorAll('button.chip')].find(el => el.textContent.includes('Keys at the parking'))?.click());
await sleep(800);
await page.evaluate(() => [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Log it found'))?.click());
await page.waitForFunction(() => location.pathname.startsWith('/match/'), { timeout: 20000 });
await sleep(1000);
const matchUrl = page.url();
console.log('run1', await rejectOnce(matchUrl));
console.log('run2', await rejectOnce(matchUrl));
await page.goto(matchUrl, { waitUntil: 'networkidle0' });
await sleep(1200);
await page.evaluate(() => [...document.querySelectorAll('button.btn.primary')].find(el => el.textContent.includes('Prove it is mine'))?.click());
await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 10000 });
await sleep(2500);
await page.screenshot({ path: '/downloads/shots/23-blocked.png', fullPage: true });
console.log('third visit:', await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | ').slice(0, 420)));
await browser.close();
