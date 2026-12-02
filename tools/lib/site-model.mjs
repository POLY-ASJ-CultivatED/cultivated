import fs from "node:fs";
import path from "node:path";

/**
 * 站点模型：这片 HTML 目录长什么样、版本号是多少、哪些资源没人引用。
 *
 * 全部函数只吃「目录」或「文件」参数，不读全局常量——所以给一个 fixture 目录就能测，
 * 不用先把整个站点搬过来。
 */

// 这些目录里不会有需要盖章的页面（上传素材、静态资源、模板片段）
export const PAGE_SKIP = ["uploads", "files", "node_modules", ".git", "assets", "_partials"];

// 只存在本机、永远不随站点上线的素材（整棵拷贝会误公开，2026-11-30 实测踩到）
export const LOCAL_ONLY = [];

export function isLocalOnly(rel) {
  return LOCAL_ONLY.some((p) => rel === p || rel.startsWith(p + "/"));
}

// 页面名单自动扫描：所有 .html（含 artifacts/ 之类子目录）都算一页。
// 以前手写名单只登记 7 个，artifacts 子页和漏登记的根页面没盖章，
// 全站资源版本号一度新旧混杂（149 和 150 并存）。
export function pages(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!PAGE_SKIP.includes(e.name)) walk(p);
      } else if (e.name.endsWith(".html")) {
        out.push(path.relative(dir, p).split(path.sep).join("/"));
      }
    }
  })(dir);
  return out.sort();
}

export function readVersion(buildFile) {
  try {
    return parseInt(fs.readFileSync(buildFile, "utf8").trim(), 10) || 0;
  } catch {
    return 0;
  }
}

export function writeVersion(buildFile, n) {
  fs.writeFileSync(buildFile, String(n));
}

// 把 ?v=N 盖进所有页面，返回改了几个
export function stampVersion(dir, n) {
  let touched = 0;
  for (const page of pages(dir)) {
    const file = path.join(dir, page);
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, "utf8");
    const after = before.replace(/(\?v=)\d+/g, "$1" + n);
    if (after !== before) {
      fs.writeFileSync(file, after);
      touched++;
    }
  }
  return touched;
}

// 目录里出现过的所有版本号（去重）
export function versionOf(dir) {
  const found = new Set();
  for (const page of pages(dir)) {
    const file = path.join(dir, page);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    for (const m of html.matchAll(/\?v=(\d+)/g)) found.add(m[1]);
  }
  return [...found];
}

// 扫 assets/ 下有没有文件从未被任何 HTML/CSS/JS 提到过
export function orphanAssets(dir) {
  const assetsDir = path.join(dir, "assets");
  if (!fs.existsSync(assetsDir)) return [];
  const corpus = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!["uploads", "node_modules", ".git"].includes(e.name)) walk(p);
      } else if (/\.(html|css|js|mjs|json|svg|xml|txt)$/.test(e.name)) {
        try {
          corpus.push(fs.readFileSync(p, "utf8"));
        } catch {
          /* 读不动就跳过 */
        }
      }
    }
  })(dir);
  const text = corpus.join("\n");
  const orphans = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!text.includes(e.name)) orphans.push(path.relative(dir, p).split(path.sep).join("/"));
    }
  })(assetsDir);
  return orphans.sort();
}

// 同一个工具既能跑源目录，也能跑部署仓库：先看 source，再看当前目录
export function findTree({ source, cwd }) {
  if (fs.existsSync(path.join(source, "index.html"))) return source;
  if (fs.existsSync(path.join(cwd, "index.html"))) return cwd;
  return null;
}
