#!/usr/bin/env node
// 一次输出每个页面的"事实底稿"，替代临时手搓的正则扫描。
// 用法：node tools/page-facts.mjs [--json]
import fs from "node:fs";
import path from "node:path";

const SITE = "site";
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!["assets", "files", "_partials"].includes(e.name)) walk(p); }
    else if (e.name.endsWith(".html")) pages.push(p);
  }
})(SITE);

const strip = (s) => s.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const hrefs = (s) => [...s.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !/^(https?:|mailto:|#|javascript:)/.test(h));
const baseOf = (s) => (s.match(/<base[^>]*href="([^"]*)"/i) || [null, "./"])[1];
// 干净地址要回落到磁盘上的真实页面：x -> x.html 或 x/index.html
const resolvePage = (target) => {
  if (target.endsWith(".html")) return target;
  if (fs.existsSync(path.join(SITE, target + ".html"))) return target + ".html";
  if (fs.existsSync(path.join(SITE, target, "index.html"))) return path.join(target, "index.html");
  return null;
};

const rows = [];
const inbound = new Map();
for (const file of pages) {
  const src = fs.readFileSync(file, "utf8");
  const rel = file.replace(/^site\//, "");
  const base = baseOf(src);
  for (const h of hrefs(src)) {
    const raw = h.split("#")[0].split("?")[0];
    if (!raw) continue;
    const joined = path.normalize(path.join(path.dirname(rel), base, raw)).replace(/^\.\//, "");
    const target = resolvePage(joined);
    if (target) inbound.set(target, (inbound.get(target) || 0) + 1);
  }
  const title = (src.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1];
  const h1 = (src.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  const heroMatch = src.match(/<section[^>]*class="([^"]*(?:hero|page-head)[^"]*)"/);
  const bodyText = strip(src.replace(/<header[\s\S]*?<\/header>/, "").replace(/<footer[\s\S]*?<\/footer>/, ""));
  rows.push({
    page: rel,
    title: title ? strip(title).slice(0, 30) : "(无)",
    h1: h1 ? strip(h1).slice(0, 26) : "(无)",
    hero: heroMatch ? heroMatch[1].split(/\s+/).slice(0, 2).join(".") : "(无 hero)",
    breadcrumb: /class="crumb"/.test(src),
    noJsText: bodyText.length,
    jsRendered: bodyText.length < 400,
  });
}

for (const r of rows) r.inbound = inbound.get(r.page) || 0;

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  const pad = (s, n) => String(s).padEnd(n);
  console.log(pad("页面", 28) + pad("H1", 28) + pad("hero", 22) + pad("面包屑", 8) + pad("入链", 6) + pad("无JS字数", 10) + "JS渲染");
  for (const r of rows) {
    console.log(pad(r.page, 28) + pad(r.h1, 28) + pad(r.hero, 22) + pad(r.breadcrumb ? "有" : "-", 8) + pad(r.inbound, 6) + pad(r.noJsText, 10) + (r.jsRendered ? "是" : "-"));
  }
  const orphans = rows.filter((r) => r.inbound === 0).map((r) => r.page);
  if (orphans.length) console.log("\n零入链：" + orphans.join("、"));
}
