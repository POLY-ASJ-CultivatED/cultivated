/**
 * 未发布改动检测：源目录 vs 部署副本。
 *
 * 两棵树的形态本来就不一样，直接 diff 永远是一堆差异：
 *   - 部署副本里每页的资源引用带 ?v=NNN（源目录不带）
 *   - _partials 只服务构建，不进副本
 *   - 副本里还有 tools/、worker/、AGENTS.md 这类跟着走的文件
 *
 * 所以这里做两件事：比较前把 ?v=NNN 归一化，比较时跳过只在副本里存在的东西。
 * 纯本地、不联网，回答一个问题：现在部署会改动哪些文件。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// 这些后缀按文本处理（要归一化版本号）；其余按二进制比字节
const TEXT_EXT = new Set([
  ".html", ".htm", ".css", ".js", ".mjs", ".json", ".md", ".txt",
  ".xml", ".svg", ".yml", ".yaml", ".py", ".toml", ".csv"
]);

// 版本号归一化：发布时会给资源引用补 ?v=NNN，源目录没有。
// 所以把整个 v 参数删掉再比，而不是替换成占位符。
export function normalizeVersion(text) {
  return text.replace(/([?&])v=\d+(&?)/g, (_m, sep, tail) => (tail ? sep : ""));
}

export function isText(rel) {
  return TEXT_EXT.has(path.extname(rel).toLowerCase());
}

function digest(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

// 相对路径用 / 分隔，跨平台比较才稳定
export function toRel(root, abs) {
  return path.relative(root, abs).split(path.sep).join("/");
}

/** 收集一棵树里的所有文件（相对路径数组）。 */
export function collectFiles(root) {
  const out = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const abs = path.join(dir, e.name);
      if (e.isDirectory()) walk(abs);
      else if (e.isFile()) out.push(toRel(root, abs));
    }
  };
  walk(root);
  return out.sort();
}

/**
 * 单文件内容摘要。文本文件先归一化版本号再算，
 * 这样「只差一个 ?v=」不会被当成改动。
 */
export function fileSummary(root, rel) {
  const abs = path.join(root, rel);
  const raw = fs.readFileSync(abs);
  if (!isText(rel)) return { hash: digest(raw), size: raw.length };
  const text = normalizeVersion(raw.toString("utf8"));
  return { hash: digest(text), size: Buffer.byteLength(text) };
}

/**
 * 比较源目录与副本。
 *
 * @param {string} sourceDir  源目录
 * @param {string} targetDir  副本
 * @param {object} opts
 * @param {(rel:string)=>boolean} opts.include  源目录里哪些文件参与比较（用于跳过 _partials）
 * @param {(rel:string)=>boolean} opts.ignoreCopyOnly 副本里哪些路径是副本独有、不该报警
 * @returns {{added:string[], changed:string[], removed:string[]}}
 */
export function diffTrees(sourceDir, targetDir, { include = () => true, ignoreCopyOnly = () => false } = {}) {
  const sourceFiles = collectFiles(sourceDir).filter(include);
  const sourceSet = new Set(sourceFiles);

  const added = [];
  const changed = [];
  for (const rel of sourceFiles) {
    const src = fileSummary(sourceDir, rel);
    let dst;
    try {
      dst = fileSummary(targetDir, rel);
    } catch {
      added.push(rel); // 副本里没有：本次会新增
      continue;
    }
    if (src.hash !== dst.hash) changed.push(rel);
  }

  const removed = collectFiles(targetDir).filter((rel) => !sourceSet.has(rel) && !ignoreCopyOnly(rel));

  return { added, changed, removed };
}

/** 给终端看的汇总；没有改动时返回 null。 */
export function summarize(diff) {
  const total = diff.added.length + diff.changed.length + diff.removed.length;
  if (!total) return null;
  const lines = [];
  if (diff.changed.length) lines.push("修改 " + diff.changed.length + " 个：" + diff.changed.slice(0, 12).join("、") + (diff.changed.length > 12 ? " …" : ""));
  if (diff.added.length) lines.push("新增 " + diff.added.length + " 个：" + diff.added.slice(0, 12).join("、") + (diff.added.length > 12 ? " …" : ""));
  if (diff.removed.length) lines.push("线上有、源目录已无 " + diff.removed.length + " 个（发布时会删掉）：" + diff.removed.slice(0, 12).join("、") + (diff.removed.length > 12 ? " …" : ""));
  return { total, lines };
}
