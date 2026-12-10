import puppeteer from 'puppeteer-core';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/trace-live-profile', args: ['--no-sandbox','--disable-dev-shm-usage'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const path of ['/', '/cases', '/trust']) {
  await p.goto('https://trace-lostfound.vercel.app' + path, { waitUntil: 'networkidle0' });
  await sleep(1200);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sleep(600);
  const r = await p.evaluate(() => {
    const nav = document.querySelector('.nav-inner')?.getBoundingClientRect();
    let maxBottom = 0, worst = '';
    for (const el of document.querySelectorAll('main *')) {
      if (!el.textContent?.trim() || el.children.length) continue;
      const rc = el.getBoundingClientRect();
      if (rc.height === 0) continue;
      if (rc.bottom > maxBottom) { maxBottom = rc.bottom; worst = el.className || el.tagName; }
    }
    return { navTop: Math.round(nav?.top ?? -1), maxBottom: Math.round(maxBottom), worst, clear: maxBottom < (nav?.top ?? 0) };
  });
  console.log(path, JSON.stringify(r));
  await p.screenshot({ path: `/downloads/shots/live/nav${path.replace(/\//g,'-')||'-home'}.png` });
}
await b.close();
