import fs from "node:fs";
import path from "node:path";

/**
 * partial 同步引擎：只管骨架，不管规则。
 *
 * 骨架 = 找页面、读文件、让 adapter 算出新内容、有变化才写、记录跳过与出错、
 *        给出「是否一致」这个结论。规则（页脚的标记区与 {{root}} 前缀、顶栏的高亮）
 *        由各自 adapter 通过 transform 提供。
 *
 * 这样再加一种「单一来源」（比如以后真要做的头部登记表）只需要写一个 transform，
 * 不用把幂等、--check、退出码这些语义再抄一遍。
 */

const DEFAULT_SKIP = ["assets", "_partials", "uploads", "files", "node_modules", ".git", "tools"];

export function listPages(siteDir, skipDirs = DEFAULT_SKIP) {
  const skip = new Set(skipDirs);
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!skip.has(e.name)) walk(p);
      } else if (e.name.endsWith(".html")) {
        out.push(path.relative(siteDir, p).split(path.sep).join("/"));
      }
    }
  })(siteDir);
  return out.sort();
}

/**
 * 逐页应用 transform。
 *
 * transform(rel, html) 的返回值：
 *   { html }            新内容；和原来一样就不写
 *   { skip, reason }    这页不归它管（例如没有页脚标记）
 *   { error }           adapter 自身出问题（例如模板不存在）
 */
export function applyBlocks({ siteDir, pages, transform, write = true }) {
  const changed = [];
  const skipped = [];
  const errors = [];

  for (const rel of pages) {
    const file = path.join(siteDir, rel);
    if (!fs.existsSync(file)) {
      skipped.push({ rel, reason: "文件不存在" });
      continue;
    }
    const before = fs.readFileSync(file, "utf8");
    let result;
    try {
      result = transform(rel, before);
    } catch (e) {
      errors.push({ rel, reason: e.message });
      continue;
    }
    if (!result || result.error) {
      errors.push({ rel, reason: (result && result.error) || "transform 没有返回结果" });
      continue;
    }
    if (result.skip) {
      skipped.push({ rel, reason: result.reason || "不适用" });
      continue;
    }
    if (result.html === before) continue;
    changed.push(rel);
    if (write) fs.writeFileSync(file, result.html);
  }
  return { changed, skipped, errors };
}

// 打印一段结果；返回 true 表示「没问题」（写盘模式下永远 true，除非有 error）
export function summarize(label, result, { write = true, limit = 10 } = {}) {
  const { changed, skipped, errors } = result;

  if (errors.length) {
    console.error("✗ " + label + "同步出错（" + errors.length + " 页）：");
    for (const e of errors.slice(0, limit)) console.error("  - " + e.rel + "：" + e.reason);
    if (errors.length > limit) console.error("  … 另外 " + (errors.length - limit) + " 页");
    return false;
  }

  if (!write) {
    if (changed.length) {
      console.error("✗ " + label + "与 _partials 不同步：" + changed.length + " 页");
      for (const c of changed.slice(0, limit)) console.error("  - " + c);
      if (changed.length > limit) console.error("  … 另外 " + (changed.length - limit) + " 页");
      return false;
    }
    console.log("✓ " + label + "一致" + (skipped.length ? "（跳过 " + skipped.length + " 页）" : ""));
    return true;
  }

  console.log("✓ " + label + "已同步：" + changed.length + " 页有更新" + (skipped.length ? "，跳过 " + skipped.length + " 页" : ""));
  return true;
}

// 两个 adapter 共用的命令行尾巴：--check 决定写不写，退出码跟着结论走
export function runCli(label, syncFn) {
  const checkOnly = process.argv.includes("--check");
  const result = syncFn({ write: !checkOnly });
  const ok = summarize(label, result, { write: !checkOnly });
  process.exit(ok ? 0 : 1);
}

export function runAll(adapters) {
  const checkOnly = process.argv.includes("--check");
  let ok = true;
  for (const [label, syncFn] of adapters) {
    ok = summarize(label, syncFn({ write: !checkOnly }), { write: !checkOnly }) && ok;
  }
  process.exit(ok ? 0 : 1);
}
