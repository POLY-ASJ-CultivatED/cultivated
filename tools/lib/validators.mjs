import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pages, versionOf } from "./site-model.mjs";

/**
 * 站的六类「不对劲」，每条校验器只回答一句话：
 *   有问题 → 描述字符串；没问题 → null。
 * 校验器不打印、不退出，收集与退出交给调用方（ce.mjs）。
 */

const validators = [
  function versionsAgree(dir, ctx = {}) {
    const vs = versionOf(dir);
    const need = ctx.requireVersion;
    // 源码本来就不带版本号，没号不是问题；部署副本则要求「有且只有一个指定版本」
    if (vs.length === 0) return need ? "副本里没有 ?v= 版本号（盖章没生效）" : null;
    if (vs.length > 1) return "版本号不一致：" + vs.join(" / ") + "（先跑 build）";
    if (need && String(vs[0]) !== String(need)) return "版本号是 v" + vs[0] + "，应为 v" + need;
    return null;
  },

  function localLinksExist(dir) {
    const missing = [];
    // 子目录页面（artifacts/ 等）以前从没被扫过，坏链一直活着：这里按 pages() 全量走
    for (const page of pages(dir)) {
      const file = path.join(dir, page);
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, "utf8");
      // 带 <base href="../"> 的页面，base 先相对页面目录求解，再拼链接（不能直接 base+ref）
      const baseM = html.match(/<base\s[^>]*href="([^"]*)"/i);
      const base = baseM ? baseM[1] : "";
      const pageDir = path.posix.dirname(page) === "." ? "" : path.posix.dirname(page);
      const baseDir = base ? path.posix.normalize(path.posix.join(pageDir || ".", base)) : pageDir;
      for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const ref = m[1];
        if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(ref)) continue;
        const clean = ref.split("?")[0].split("#")[0];
        if (!clean) continue;
        const target = path.posix.normalize(path.posix.join(baseDir || ".", clean));
        if (!fs.existsSync(path.join(dir, target))) missing.push(page + " → " + ref);
      }
    }
    return missing.length ? "引用了不存在的文件：\n    " + missing.slice(0, 8).join("\n    ") : null;
  },

  function jsParses(dir) {
    const assets = path.join(dir, "assets");
    if (!fs.existsSync(assets)) return null;
    for (const f of fs.readdirSync(assets).filter((f) => f.endsWith(".js"))) {
      const r = spawnSync(process.execPath, ["--check", path.join(assets, f)], { encoding: "utf8" });
      if (r.status !== 0) return f + " 语法错误：" + (r.stderr || "").split("\n").slice(0, 3).join(" ");
    }
    return null;
  },

  function cssBalanced(dir) {
    const file = path.join(dir, "assets", "style.css");
    if (!fs.existsSync(file)) return null;
    const css = fs.readFileSync(file, "utf8");
    let depth = 0;
    for (const ch of css) {
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      if (depth < 0) return "style.css 多了一个 }";
    }
    if (depth !== 0) return "style.css 括号不配平（缺 " + depth + " 个 }）";
    // 只删了选择器、留下空壳的坏块：`foo, }` 或 `{ }`
    const leftover = css.match(/[^{}]\{[^{}]*$/);
    if (leftover) return "style.css 末尾有未闭合的规则块";
    if (/,\s*\}/.test(css)) return "style.css 里有空的逗号选择器（`..., }`），多半是删代码删坏了";
    return null;
  },

  function noStaleClaim(dir) {
    // 只看页面；规则文档里提到这个词是用来禁它的，不算残留
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
    for (const f of files) {
      const text = fs.readFileSync(path.join(dir, f), "utf8");
      if (/Cloudflare Pages/.test(text)) return f + " 里还写着 Cloudflare Pages（已迁到 GitHub Pages）";
    }
    return null;
  },

  function navComplete(dir) {
    const file = path.join(dir, "index.html");
    const html = fs.readFileSync(file, "utf8");
    for (const must of ["index.html", "evidence.html", "artifacts.html"]) {
      if (!html.includes('href="' + must + '"')) return "index.html 导航缺少 " + must;
    }
    if (!html.includes('class="about-link" href="team.html"')) return "index.html 页脚缺少 About us 入口";
    return null;
  },

  // 页脚只有 site/_partials/footer.html 一份来源：谁单独改了某页页脚，这里就拦下
  function footerSynced(dir, ctx = {}) {
    const project = ctx.project;
    if (!project) return null;
    if (!fs.existsSync(path.join(project, "site", "_partials", "footer.html"))) return null;
    const r = spawnSync(process.execPath, [path.join(project, "tools", "sync-footer.mjs"), "--check"], {
      cwd: project,
      encoding: "utf8"
    });
    if (r.status !== 0) return (r.stderr || r.stdout || "").trim().split("\n").slice(0, 12).join("\n    ");
    return null;
  }
];

export { validators };

// 跑一遍全部校验器，返回 ["名字：问题", ...]；空数组表示干净
export function validate(dir, ctx = {}) {
  const problems = [];
  for (const v of validators) {
    let r;
    try {
      r = v(dir, ctx);
    } catch (e) {
      r = "校验器抛错：" + e.message;
    }
    if (r) problems.push(v.name + "：" + r);
  }
  return problems;
}
