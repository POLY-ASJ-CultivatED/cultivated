import { chromium } from '/root/workspace/ce-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [,, deck, outdir, port] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const b = await chromium.launch({ args:['--no-sandbox'] });
const p = await b.newPage({ viewport:{width:1600,height:900}, deviceScaleFactor:2 });
await p.goto(`http://127.0.0.1:${port}/${deck}/index.html`, {waitUntil:'networkidle', timeout:45000});
await p.waitForTimeout(2800);
const n = await p.evaluate(()=>document.querySelectorAll('section.slide').length);
for (let i=1;i<=n;i++){
  if(i>1){ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); }
  await p.screenshot({ path: `${outdir}/${String(i).padStart(2,'0')}.png` });
}
const notes = await p.evaluate(()=>window.__SPEAKER_NOTES__ || []);
fs.writeFileSync(`${outdir}/notes.json`, JSON.stringify(notes));
console.log(deck, 'captured', n, 'notes', notes.length);
await b.close();
