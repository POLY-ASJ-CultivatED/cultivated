const { chromium } = require('/root/workspace/ce-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = '/sdcard/CultivatED/deck_teaser';
const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'cn']) {
    const dir = path.join(ROOT, 'html', lang);
    const files = fs.readdirSync(dir).filter(f => /^s\d+\.html$/.test(f)).sort();
    // 1) 逐页 PNG（给 pptx）
    if (!process.env.PDF_ONLY) for (const f of files) {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
      await p.goto('file://' + path.join(dir, f), { waitUntil: 'networkidle' });
      await p.waitForTimeout(120);
      const png = path.join(OUT, `${lang}-${f.replace('.html', '.png')}`);
      await p.screenshot({ path: png });
      await p.close();
    }
    // 2) 合并成带文字层的 PDF
    const bodies = files.map(f => {
      const html = fs.readFileSync(path.join(dir, f), 'utf8');
      return html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
    });
    // 页面样式（字号、衬线、页脚贴底、表格边框）都在每页 <head> 的 <style> 里。
    // 只抠 <body> 拼合页 → PDF 丢 CSS，标题掉成默认 32px 无衬线、内容挤在左上角。
    // 所以把页面 CSS 整块带进来，再在后面覆盖「整页 = 一张幻灯片」需要改的那几条。
    const pageCSS = (fs.readFileSync(path.join(dir, files[0]), 'utf8').match(/<style>([\s\S]*?)<\/style>/) || [null, ''])[1];
    const combined = `<!doctype html><html><head><meta charset="utf-8"><style>${pageCSS}
      @page { size: 1280px 720px; margin: 0; }
      html, body { width: auto; height: auto; overflow: visible; padding: 0; margin: 0; background: var(--paper); }
      body { display: block; }
      .page { width: 1280px; height: 720px; box-sizing: border-box; overflow: hidden;
              padding: 64px 72px; display: flex; flex-direction: column; page-break-after: always;
              background: var(--paper); color: var(--ink);
              font: 18px/1.55 -apple-system,"PingFang SC","Noto Sans SC",system-ui,sans-serif; }
      .page:last-child { page-break-after: auto; }
    </style></head><body>${bodies.map(x => `<div class="page">${x}</div>`).join('')}</body></html>`;
    const cpath = path.join(OUT, `${lang}-all.html`);
    fs.writeFileSync(cpath, combined);
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.goto('file://' + cpath, { waitUntil: 'networkidle' });
    await p.pdf({ path: path.join(OUT, `${lang}.pdf`), width: '1280px', height: '720px', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    await p.close();
    console.log(lang, '页面图', files.length, '张 + PDF 一份');
  }
  await b.close();
})();
