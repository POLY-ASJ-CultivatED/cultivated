#!/usr/bin/env node
/**
 * Print an HTML file to A4 PDF with Chromium (Playwright already on this phone).
 *
 * Usage:
 *   node tools/md2pdf.cjs /tmp/proposal.html out.pdf [preview.png]
 */
const path = require("path");
const { chromium } = require("/root/workspace/ce-tools/node_modules/playwright");

const FOOTER = `<div style="width:100%;padding:0 16mm;font-family:'Noto Sans CJK SC',sans-serif;font-size:7.5pt;color:#8a8580;display:flex;justify-content:space-between;">
  <span>ASJ Panyu Campus &middot; OurWorld Level 3 &middot; Written Proposal &middot; 2026-12-18</span>
  <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
</div>`;

(async () => {
  const [, , htmlPath, pdfPath, previewPath] = process.argv;
  if (!htmlPath || !pdfPath) {
    console.error("usage: node md2pdf.cjs <in.html> <out.pdf> [preview.png]");
    process.exit(1);
  }

  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } }); // 96dpi A4

  await page.goto("file://" + path.resolve(htmlPath), { waitUntil: "load" });
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);

  await page.pdf({
    path: pdfPath,
    format: "A4",
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: "<div></div>",
    footerTemplate: FOOTER,
    margin: { top: "15mm", right: "16mm", bottom: "17mm", left: "16mm" },
  });

  if (previewPath) {
    await page.screenshot({
      path: previewPath,
      clip: { x: 0, y: 0, width: 794, height: 1123 },
    });
  }

  // 用 Chromium 自己报页数，避免靠外部 pdf 工具
  const html = await page.content();
  const pages = await page.evaluate(() => {
    const h = document.body.scrollHeight;
    return Math.ceil(h / (96 * (297 / 25.4) - 2 * 96 * (16 / 25.4)));
  });

  await browser.close();
  console.log(`pdf: ${pdfPath} | approx pages: ${pages} | html chars: ${html.length}`);
})().catch((err) => {
  console.error("FAILED:", err.message);
  process.exit(1);
});
