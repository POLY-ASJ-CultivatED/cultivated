#!/usr/bin/env node
/**
 * 顶栏同步：11 个「完整顶栏」页面的 header 收成 site/_partials/nav.html 单一来源。
 *
 * 为什么只收这 11 页：全站顶栏其实有 5 种形态——完整（提交菜单 + 语言开关）、
 * 只有导航（changelog / mission / missions）、极简存根（admin / preview）、
 * 以及 story / works 故意没有顶栏。一份模板铺全站会改掉这些页的定位。
 *
 * 每页只变「当前项高亮」这一处：aria-current 由页面路径决定。
 * 未列入 TARGETS 的页面完全不动。
 *
 * 用法：
 *   node tools/sync-shell.mjs          # 写回
 *   node tools/sync-shell.mjs --check  # 只检查是否同步，退出码 1 表示有差异
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SITE = path.join(ROOT, "site");
const PARTIALS = path.join(SITE, "_partials");
const TABS = ["index", "evidence", "artifacts"];

export const TARGETS = [
  "index.html",
  "evidence.html",
  "artifacts.html",
  "feedback.html",
  "team.html",
  "story-our-climate.html",
  "artifacts/our-climate.html",
  "artifacts/our-food.html",
  "artifacts/our-world.html",
  "artifacts/story-food.html",
  "artifacts/story-world.html"
];

// 当前页该点亮哪个 tab：artifacts/ 下的页面与气候故事页算「成果库」
export function activeTab(page) {
  if (page.startsWith("artifacts/") || page === "story-our-climate.html") return "artifacts";
  const base = path.posix.basename(page).replace(/\.html$/, "");
  return TABS.includes(base) ? base : "";
}

export function syncNav({ siteDir = SITE, partialsDir = PARTIALS, check = false, targets = TARGETS } = {}) {
  const navTpl = fs.readFileSync(path.join(partialsDir, "nav.html"), "utf8");
  const pending = [];

  for (const page of targets) {
    const file = path.join(siteDir, page);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    const navBlock = html.match(/<header[\s\S]*?<\/header>/);
    if (!navBlock) {
      pending.push(page + "（没有 header，跳过）");
      continue;
    }

    const active = activeTab(page);
    let nav = navTpl;
    for (const tab of TABS) {
      nav = nav.replace("{{CUR_" + tab + "}}", tab === active ? ' aria-current="page"' : "");
    }

    const next = html.replace(navBlock[0], nav);
    if (next !== html) {
      pending.push(page);
      if (!check) fs.writeFileSync(file, next);
    }
  }
  return pending;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const check = process.argv.includes("--check");
  const pending = syncNav({ check });
  if (check) {
    if (pending.length) {
      console.error("✗ 顶栏不同步（" + pending.length + " 页）：");
      for (const p of pending.slice(0, 12)) console.error("  - " + p);
      process.exit(1);
    }
    console.log("✓ 顶栏一致：" + TARGETS.length + " 页都来自 _partials/nav.html");
  } else {
    console.log("✓ 顶栏已同步：" + pending.length + " 页有更新（共 " + TARGETS.length + " 页）");
  }
}
