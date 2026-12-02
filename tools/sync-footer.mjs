#!/usr/bin/env node
/**
 * 页脚同步：全站页脚只有一份来源 site/_partials/footer.html。
 *
 *   node tools/sync-footer.mjs         把每个页面的 <!-- FOOT:BEGIN -->…<!-- FOOT:END --> 刷成最新
 *   node tools/sync-footer.mjs --check 只比对不写盘，有漂移就 exit 1
 *
 * 相对路径规则：页面带 <base href="..."> 时链接相对 base 根解析，不再加前缀；
 * 没有 base 的深目录页面自动补 ../。模板里的 {{root}} 就是这个前缀。
 * 老页面没有标记时，会就地把已有的 <footer class="site-foot"> 包上标记（一次性迁移）。
 *
 * 骨架（遍历 / 幂等 / --check / 退出码）在 lib/partial-sync.mjs，这里只描述页脚的规则。
 */
import fs from "node:fs";
import path from "node:path";
import { applyBlocks, listPages, runCli } from "./lib/partial-sync.mjs";

const PROJECT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const BEGIN = "<!-- FOOT:BEGIN -->";
const END = "<!-- FOOT:END -->";
const FOOT = /<footer class="site-foot">[\s\S]*?<\/footer>/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MARK = new RegExp(esc(BEGIN) + "[\\s\\S]*?" + esc(END));

function prefixFor(rel, html) {
  if (/<base\s[^>]*href\s*=/i.test(html)) return ""; // 有 base：链接已经是相对站点根的
  const depth = rel.split("/").length - 1;
  return depth ? "../".repeat(depth) : "";
}

export function syncFooter({ siteDir = path.join(PROJECT, "site"), partialsDir, write = true } = {}) {
  const partial = path.join(partialsDir || path.join(siteDir, "_partials"), "footer.html");
  if (!fs.existsSync(partial)) {
    return { changed: [], skipped: [], errors: [{ rel: "<模板>", reason: "找不到页脚来源：" + partial }] };
  }
  const tpl = fs.readFileSync(partial, "utf8").trimEnd();

  return applyBlocks({
    siteDir,
    pages: listPages(siteDir),
    write,
    transform(rel, before) {
      const block = tpl.replace(/\{\{root\}\}/g, prefixFor(rel, before));
      if (before.includes(BEGIN) && before.includes(END)) {
        return { html: before.replace(MARK, BEGIN + "\n" + block + "\n" + END) };
      }
      if (FOOT.test(before)) {
        return { html: before.replace(FOOT, BEGIN + "\n" + block + "\n" + END) };
      }
      return { skip: true, reason: "没有 site-foot" };
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  runCli("页脚", ({ write }) => syncFooter({ write }));
}
