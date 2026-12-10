import puppeteer from 'puppeteer-core';
const BASE = process.argv[2] || 'http://localhost:3100';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/trace-test2', args: ['--no-sandbox','--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const text = () => page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));

async function postItem({ role, title, desc, place, photo, answers }) {
  await page.goto(`${BASE}/report/${role}`, { waitUntil: 'networkidle0' });
  await sleep(700);
  const input = await page.$('input[type=file]');
  await input.uploadFile(photo);
  await sleep(900);
  await page.type('input.input', title, { delay: 5 });
  await page.type('textarea.textarea', desc, { delay: 3 });
  await page.select('select.select', place);
  if (answers) {
    const boxes = await page.$$('input[placeholder="What only the owner would say"]');
    for (let i = 0; i < answers.length && i < boxes.length; i++) {
      await boxes[i].type(answers[i], { delay: 3 });
    }
  }
  const before = page.url();
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button.btn.primary')].pop();
    b.click();
  });
  await page.waitForFunction((u) => location.href !== u && !location.pathname.includes('/report/'), { timeout: 30000 }, before);
  await sleep(1500);
  return page.url();
}

// 1. seeded board should already hold a match
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await sleep(2200);
const home = await text();
console.log('HOME', home.slice(0, 200));

// 2. post a found wallet with the wrong private answers, then fail the claim
const matchUrl = await postItem({
  role: 'found',
  title: 'Black leather wallet, found',
  desc: 'Black leather wallet found on a chair in the Central Library reading room, worn at the fold.',
  place: 'library',
  photo: '/downloads/lostfound/public/samples/wallet-found.jpg',
  answers: ['dark brown leather', 'a folded five hundred rupee note', 'a deep scratch on the back panel bottom left'],
});
console.log('POSTED ->', matchUrl);
await page.goto(matchUrl, { waitUntil: 'networkidle0' });
await sleep(2500);
console.log('MATCH', (await text()).slice(0, 180));

await page.evaluate(() => {
  const b = [...document.querySelectorAll('button.btn.primary')].find(x => x.textContent.includes('Prove it is mine'));
  b.click();
});
await page.waitForFunction(() => location.pathname.startsWith('/verify/'), { timeout: 12000 });
await sleep(2200);
for (const a of ['green plastic', 'nothing at all', 'no marks anywhere']) {
  await page.waitForFunction(() => { const i = document.querySelector('.composer input'); return i && !i.disabled; }, { timeout: 20000 });
  await page.type('.composer input', a, { delay: 5 });
  await page.evaluate(() => document.querySelector('.composer .send').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await sleep(1400);
}
await sleep(1500);
console.log('REJECTED', (await text()).slice(-260));

const caseHref = await page.evaluate(() => {
  const a = [...document.querySelectorAll('a.btn')].find(x => x.textContent.includes('See the attempt'));
  return a ? a.getAttribute('href') : '';
});
await page.goto(BASE + caseHref, { waitUntil: 'networkidle0' });
await sleep(1600);
console.log('CASE LOG', (await text()).slice(-300));

await page.goto(`${BASE}/log`, { waitUntil: 'networkidle0' });
await sleep(1500);
console.log('LOG PAGE', (await text()).slice(0, 320));
// watchlist: a lost item with no match today, then a later find that matches it
const lostUrl = await postItem({
  role: 'lost',
  title: 'Casio calculator, name scratched on the back',
  desc: 'Casio FX-991 calculator, my name scratched on the back panel. Left in the exam hall after the DAA test.',
  place: 'exam-hall',
  photo: '/downloads/lostfound/public/samples/keys-lost.jpg',
});
console.log('LOST ->', lostUrl);
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await sleep(1800);
console.log('HOME AFTER LOST', (await text()).slice(0, 160));

const foundUrl = await postItem({
  role: 'found',
  title: 'Casio calculator found in the exam hall',
  desc: 'Casio FX-991 calculator found under a desk in the exam hall, a name scratched on the back panel.',
  place: 'exam-hall',
  photo: '/downloads/lostfound/public/samples/keys-found.jpg',
  answers: ['a name in blue marker', 'the slide cover', 'the equals key is worn'],
});
console.log('FOUND ->', foundUrl);
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await sleep(2200);
const homeAfter = await text();
console.log('NOTICE', homeAfter.includes('matched a report you are watching') || homeAfter.includes('reports you are watching') ? 'PRESENT' : 'MISSING');
console.log('HOME TAIL', homeAfter.slice(0, 260));

console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
await browser.close();
