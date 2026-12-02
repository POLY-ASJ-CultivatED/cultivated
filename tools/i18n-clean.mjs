#!/usr/bin/env node
/**
 * 中央文案表整并：把同一句话的多个键并成一个，删掉没人引用的词条。
 *
 *   node tools/i18n-clean.mjs          只报告，不改文件
 *   node tools/i18n-clean.mjs --write  真的改（先跑一次不带参数看清楚）
 *
 * 规则（见 tools/lib/i18n.mjs）：
 *   1. zh 和 en 完全一致的词条算重复，选「被引用且编号最小」的当规范键
 *   2. 引用处的键名跟着改成规范键，文案本身不动
 *   3. 整组都没被引用的词条直接删
 *   4. 不重新编号：键被 HTML 和脚本引用着，改号等于全站重写
 */
import fs from "node:fs";
import path from "node:path";
import { analyze, planDedup, rewriteRefs, finalEntries, renderContent } from "./lib/i18n.mjs";

const PROJECT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const siteDir = path.join(PROJECT, "site");
const write = process.argv.includes("--write");

const a = analyze(siteDir);
const { alias, dead, dupGroups } = planDedup(a.entries, a.refs);
const final = finalEntries(a.entries, { alias, dead });
const kb = (n) => (n / 1024).toFixed(1);

console.log("现状：词条 " + a.entries.size + " 条，" + kb(Buffer.byteLength(a.text)) + " KB；被引用 " + a.refs.size + " 条");
console.log("重复：" + dupGroups.length + " 组，可并掉 " + alias.size + " 条");
console.log("死词：" + dead.length + " 条（没人引用）");
console.log("整并后：" + final.size + " 条，约 " + kb(Buffer.byteLength(renderContent(final))) + " KB");

if (!write) {
  console.log("\n以上只是报告，没改任何文件。确认没问题后跑：node tools/i18n-clean.mjs --write");
  process.exit(0);
}

const r = rewriteRefs(siteDir, alias);
fs.writeFileSync(a.contentFile, renderContent(final));
console.log("\n✓ 已改写引用：" + r.changed.length + " 个文件，" + r.replaced + " 处");
console.log("✓ 已写入 " + path.relative(PROJECT, a.contentFile));

const after = analyze(siteDir);
if (after.missing.length) {
  console.error("✗ 改写后有 " + after.missing.length + " 个悬空键：" + after.missing.slice(0, 10).join(", "));
  process.exit(1);
}
if (after.dead.length) console.log("· 仍有死词 " + after.dead.length + " 条：" + after.dead.slice(0, 10).join(", "));
console.log("✓ 自检通过：引用全部有对应词条（" + after.entries.size + " 条）");
