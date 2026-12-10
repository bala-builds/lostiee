import puppeteer from 'puppeteer';
const b=await puppeteer.launch({args:['--no-sandbox']});
const p=await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:2});
for (const s of ['temple','refugee','comms']){
  await p.goto('http://localhost:3100/v/'+s,{waitUntil:'networkidle0'});
  await p.screenshot({path:'/downloads/shots/v-'+s+'.png'});
}
await b.close();
