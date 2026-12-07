#!/usr/bin/env node
/**
 * 设计值守卫：把「没走 token 的写死值」找出来。
 *
 *   node tools/check-design.mjs                  报告超出基线的违规（基线不存在时全部算错）
 *   node tools/check-design.mjs --update-baseline 把当前状态记成基线（收尾清零后删掉它=改硬拦）
 *   node tools/check-design.mjs --json           机器可读
 *
 * 规则与例外见 tools/lib/design-guard.mjs 顶部注释；档位表见 DESIGN-SYSTEM.md。
 */
import fs from "node:fs";
import path from "node:path";
import { collectProject, excessOverBaseline, makeBaseline } from "./lib/design-guard.mjs";
import { renderTokenTables, replaceBlock, BEGIN, END } from "./lib/design-doc.mjs";

const PROJECT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const siteDir = path.join(PROJECT, "site");
const baselineFile = path.join(PROJECT, "tools", ".design-baseline.json");
const docFile = path.join(PROJECT, "DESIGN-SYSTEM.md");
const args = process.argv.slice(2);
const json = args.includes("--json");

const { byFile, tokens } = collectProject(siteDir);

// 文档同步：把 token 表重新生成进 DESIGN-SYSTEM.md，或只校验两者一致
if (args.includes("--sync-doc") || args.includes("--verify-doc")) {
  if (!fs.existsSync(docFile)) {
    console.error("✗ 找不到 DESIGN-SYSTEM.md");
    process.exit(1);
  }
  const doc = fs.readFileSync(docFile, "utf8");
  const next = replaceBlock(doc, renderTokenTables(tokens));
  if (args.includes("--sync-doc")) {
    fs.writeFileSync(docFile, next);
    console.log("✓ token 表已写进 DESIGN-SYSTEM.md（" + tokens.size + " 个定义）");
    process.exit(0);
  }
  if (next !== doc) {
    console.error("✗ DESIGN-SYSTEM.md 的 token 表与 CSS 不一致，跑 node tools/check-design.mjs --sync-doc");
    process.exit(1);
  }
  console.log("✓ DESIGN-SYSTEM.md 的 token 表与 CSS 一致（" + tokens.size + " 个定义）");
  process.exit(0);
}

/* 悬停门控（票 06）：触屏点一下会卡住假高亮，所以 :hover 只能活在
   @media (hover: hover) 或 (pointer: fine) 的设备门里；
   触屏专用块（hover: none / pointer: coarse）和 prefers-reduced-motion 的复位不算违规。 */
function scanHoverGate(dir) {
  const bad = [];
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".css"))) {
    const file = path.join(dir, name);
    const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const safe = [];
    const reMedia = /@media[^{]*\{/g;
    let m;
    while ((m = reMedia.exec(src))) {
      if (!/(hover:\s*hover|pointer:\s*fine|hover:\s*none|pointer:\s*coarse|prefers-reduced-motion)/.test(m[0])) continue;
      let i = m.index + m[0].length;
      let depth = 1;
      while (i < src.length && depth > 0) {
        if (src[i] === "{") depth++;
        else if (src[i] === "}") depth--;
        i++;
      }
      safe.push([m.index, i]);
    }
    const reHover = /:hover(?![-a-zA-Z0-9_])/g;
    let h;
    while ((h = reHover.exec(src))) {
      if (safe.some((g) => h.index >= g[0] && h.index < g[1])) continue;
      bad.push({ file: path.relative(PROJECT, file), line: src.slice(0, h.index).split("\n").length });
    }
  }
  return bad;
}

const hoverBad = scanHoverGate(path.join(siteDir, "assets"));
if (hoverBad.length) {
  console.error("✗ 有 " + hoverBad.length + " 处 :hover 没有设备门控（触屏会卡住假高亮）：");
  for (const b of hoverBad) console.error("    " + b.file + ":" + b.line);
  console.error("  包进 @media (hover: hover) and (pointer: fine) 里再提交。");
  process.exit(1);
}

const total = Object.values(byFile).reduce((n, l) => n + l.length, 0);

if (args.includes("--update-baseline")) {
  fs.writeFileSync(baselineFile, JSON.stringify(makeBaseline(byFile), null, 2) + "\n");
  console.log("✓ 基线已更新：" + total + " 处（" + Object.keys(byFile).length + " 个文件）→ " + path.relative(PROJECT, baselineFile));
  console.log("  收干净后删掉这个文件，check 就会改成硬拦。");
  process.exit(0);
}

const hasBaseline = fs.existsSync(baselineFile);
const baseline = hasBaseline ? JSON.parse(fs.readFileSync(baselineFile, "utf8")) : {};
const excess = excessOverBaseline(byFile, baseline);
const excessTotal = Object.values(excess).reduce((n, l) => n + l.length, 0);

if (json) {
  console.log(JSON.stringify({ total, hardMode: !hasBaseline, excess }, null, 2));
  process.exit(hasBaseline || total === 0 ? 0 : 1);
}

if (!hasBaseline) {
  if (!total) {
    console.log("✓ 设计值全部走 token（" + tokens.size + " 个 token 定义）");
    process.exit(0);
  }
  console.error("✗ 有 " + total + " 处写死的设计值，且没有基线（硬拦模式）：");
} else if (!excessTotal) {
  console.log("✓ 没有新增写死值（基线内 " + total + " 处待收，见 .design-baseline.json）");
  process.exit(0);
} else {
  const remaining = total - excessTotal;
  console.error("✗ 新增 " + excessTotal + " 处写死值（基线内还有 " + remaining + " 处待收）：");
}

const shown = hasBaseline ? excess : byFile;
for (const [file, list] of Object.entries(shown)) {
  console.error("\n  " + file);
  for (const v of list.slice(0, 30)) {
    console.error("    " + String(v.line).padStart(4) + "  " + v.kind.padEnd(8) + " " + v.value);
  }
  if (list.length > 30) console.error("    … 另外 " + (list.length - 30) + " 处");
}
console.error("\n  取值见 DESIGN-SYSTEM.md 的档位表；确有必要的例外，在行尾写 /* token-ok: 理由 */");
process.exit(1);
