import { chromium } from '/root/workspace/ce-tools/node_modules/playwright/index.mjs';
const [,, deck, out] = process.argv;
const b = await chromium.launch({ args:['--no-sandbox'] });
const p = await b.newPage({ viewport:{width:1600,height:900} });
await p.goto(`http://127.0.0.1:8870/${deck}/index.html`, {waitUntil:'networkidle', timeout:40000});
await p.waitForTimeout(2500);
// 打印模式：直接改 DOM inline style（优先级高于任何 CSS / @media）
await p.evaluate(()=>{
  const d=document.getElementById('deck');
  d.style.cssText='position:static;display:block;width:auto;height:auto;transform:none;transition:none;overflow:visible';
  document.querySelectorAll('section.slide').forEach((el,i)=>{
    el.style.cssText='position:relative;inset:auto;width:1920px;height:1080px;display:flex;transform:none;opacity:1;visibility:visible;page-break-after:always;break-after:page';
    el.querySelectorAll('*').forEach(c=>{c.style.animation='none';c.style.transition='none';c.style.opacity='1';});
  });
  const bg=document.querySelector('.ascii-bg'); if(bg) bg.style.opacity='.22';
  document.querySelectorAll('#nav,.nav-hint').forEach(e=>e.style.display='none');
  document.body.style.margin='0';
});
await p.waitForTimeout(1200);
await p.pdf({ path: out, width:'1920px', height:'1080px', printBackground:true, pageRanges:`1-${process.argv[4]||60}` });
const n = await p.evaluate(()=>document.querySelectorAll('section.slide').length);
console.log(deck,'slides=',n,'->',out);
await b.close();
