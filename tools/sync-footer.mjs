#!/usr/bin/env node
/**
 * 页脚同步：全站页脚只有一份来源 site/_partials/footer.html。
 *
 *   node tools/sync-footer.mjs          把每个页面的 <!-- FOOT:BEGIN -->…<!-- FOOT:END --> 刷成最新
 *   node tools/sync-footer.mjs --check  只比对不写盘，有漂移就 exit 1（给 ce.mjs check 用）
 *
 * 相对路径规则：页面带 <base href="..."> 时链接相对 base 根解析，不再加前缀；
 * 没有 base 的深目录页面自动补 ../。模板里的 {{root}} 就是这个前缀。
 * 老页面没有标记时，会就地把已有的 <footer class="site-foot"> 包上标记（一次性迁移）。
 */
import fs from "node:fs";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const PROJECT = path.resolve(HERE, "..");
const SITE = path.join(PROJECT, "site");
const PARTIAL = path.join(SITE, "_partials", "footer.html");
const SKIP_DIRS = new Set(["assets", "_partials", "uploads", "files", "node_modules", ".git", "tools"]);
const BEGIN = "<!-- FOOT:BEGIN -->";
const END = "<!-- FOOT:END -->";
const FOOT = /<footer class="site-foot">[\s\S]*?<\/footer>/;

const checkOnly = process.argv.includes("--check");

function pages(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(p);
      } else if (e.name.endsWith(".html")) {
        out.push(path.relative(SITE, p).split(path.sep).join("/"));
      }
    }
  })(dir);
  return out.sort();
}

function prefixFor(rel, html) {
  if (/<base\s[^>]*href\s*=/i.test(html)) return ""; // 有 base：链接已经是相对站点根的
  const depth = rel.split("/").length - 1;
  return depth ? "../".repeat(depth) : "";
}

function render(rel, html) {
  const tpl = fs.readFileSync(PARTIAL, "utf8").trimEnd();
  return tpl.replace(/\{\{root\}\}/g, prefixFor(rel, html));
}

if (!fs.existsSync(PARTIAL)) {
  console.error("✗ 找不到页脚来源：" + PARTIAL);
  process.exit(1);
}

const changed = [];
const skipped = [];
const errors = [];

for (const rel of pages(SITE)) {
  const file = path.join(SITE, rel);
  const before = fs.readFileSync(file, "utf8");
  const block = render(rel, before);
  let after;

  if (before.includes(BEGIN) && before.includes(END)) {
    after = before.replace(
      new RegExp(BEGIN.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\s\\S]*?" + END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      BEGIN + "\n" + block + "\n" + END
    );
  } else if (FOOT.test(before)) {
    after = before.replace(FOOT, BEGIN + "\n" + block + "\n" + END);
  } else {
    skipped.push(rel);
    continue;
  }

  if (after === before) continue;
  changed.push(rel);
  if (!checkOnly) fs.writeFileSync(file, after);
}

if (checkOnly) {
  if (changed.length) {
    console.error("✗ 页脚与 _partials/footer.html 不同步：" + changed.length + " 个页面");
    for (const c of changed.slice(0, 10)) console.error("  - " + c);
    if (changed.length > 10) console.error("  … 另外 " + (changed.length - 10) + " 个");
    console.error("  跑 node tools/sync-footer.mjs 修好再部署");
    process.exit(1);
  }
  console.log("✓ 页脚全站一致（" + pages(SITE).length + " 个页面，跳过 " + skipped.length + " 个无页脚页）");
} else {
  console.log("✓ 页脚已同步：" + changed.length + " 个页面更新" + (skipped.length ? "，跳过 " + skipped.length + " 个（无 site-foot，如 preview）" : ""));
  for (const s of skipped) console.log("  · 跳过 " + s);
}
