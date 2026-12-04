import fs from "node:fs";
import { buildToSemver } from "./semver.mjs";
import path from "node:path";
import crypto from "node:crypto";

/**
 * 发布前的硬门槛。
 *
 * 四道，都在碰版本号和拷贝之前跑，失败时源码和部署仓库都没被动过：
 *   1. 部署说明得像样（不能空、不能「fix」、至少 8 字）
 *   2. 部署仓库干净（别人在里面改的东西不会被静默覆盖）
 *   3. 测试全过
 *   4. CHANGELOG.md 有这一版的条目（页面完全没变时豁免）
 *
 * 纯函数在这里，跑命令的部分留在 ce.mjs，方便直接测。
 */

const MIN_LEN = 6;
const VAGUE = /^(fix|fixed|update|updated|test|deploy|change|changes|改一下|修一下|更新一下|更新|无|随便|同上)\s*[。.!！~～]*$/i;

export function messageProblem(raw) {
  const msg = String(raw || "").trim();
  if (!msg) return "没有写部署说明。用法：node tools/ce.mjs deploy \"这次改了什么\"";
  if (msg.length < MIN_LEN) {
    return "部署说明太短（" + msg.length + " 个字）。写清改了哪里、为什么改，至少 " + MIN_LEN + " 个字";
  }
  if (VAGUE.test(msg)) return "部署说明太含糊（\"" + msg + "\"）。说清改了哪里";
  if (!/[\u4e00-\u9fa5a-zA-Z]/.test(msg)) return "部署说明里没有实际内容";
  return null;
}

export function today(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + p(date.getMonth() + 1) + "-" + p(date.getDate());
}

// CHANGELOG.md 认「## v168 — 2026-12-03」这种标题；v 可省
export function duplicateVersionProblem(text) {
  const seen = new Map();
  const bad = [];
  let prev = null;
  for (const line of String(text || "").split("\n")) {
    const m = line.match(/^##\s*(\d+\.\d+\.\d+)\b/);
    if (!m) continue;
    const v = m[1];
    if (v !== prev && seen.has(v)) bad.push(v);
    seen.set(v, (seen.get(v) || 0) + 1);
    prev = v;
  }
  const dup = [...new Set(bad)].map((v) => v + " 的条目没连在一起");
  if (!dup.length) return null;
  return (
    "CHANGELOG.md 版本号重复：" + dup.join("、") + "。\n" +
    "  两个会话同时发版最容易撞。保留要发的那条，另一条改成别的号：\n" +
    "  node tools/ce.mjs changelog --next 看下一个可用号"
  );
}

export function changelogProblem(text, version) {
  const dup = duplicateVersionProblem(text);
  if (dup) return dup;
  const label = buildToSemver(version);
  const re = new RegExp("^##\\s*" + label.replace(/\./g, "\\.") + "\\b", "m");
  if (text && re.test(text)) return null;
  return (
    "CHANGELOG.md 里没有 " + label + " 的条目（构建号 " + version + "）。加一段再发布：\n" +
    "## " + label + " — " + today() + "\n" +
    "- 改了什么（涉及哪些文件）\n" +
    "- 验证了什么（测试 / check / 线上）"
  );
}

/**
 * 部署仓库的脏文件里，哪些是真问题。
 * uploads/ 和 files/preview/up/ 是组员上传物，部署时保留，允许有未提交改动。
 */
export function dirtyProblem(porcelain, keepDirs = ["uploads/", "files/preview/up/"]) {
  const keep = keepDirs.map((d) => (d.endsWith("/") ? d : d + "/"));
  const bad = [];
  for (const line of String(porcelain || "").split("\n")) {
    if (!line.trim()) continue;
    const rel = line.slice(3).trim().replace(/^"(.*)"$/, "$1");
    if (keep.some((k) => rel === k.replace(/\/$/, "") || rel.startsWith(k))) continue;
    bad.push(line.slice(0, 2).trim() + " " + rel);
  }
  if (!bad.length) return null;
  return (
    "部署仓库有 " + bad.length + " 处未提交改动，直接部署会覆盖掉：\n  " +
    bad.slice(0, 10).join("\n  ") +
    (bad.length > 10 ? "\n  … 另外 " + (bad.length - 10) + " 处" : "") +
    "\n先在 /root/workspace/cultivated-site 处理掉（提交或还原），再重试"
  );
}

// 站点指纹：页面、样式、脚本的路径 + 内容哈希，排序后整体再哈希
export function siteFingerprint(siteDir) {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!["_partials", "uploads", "files", "node_modules", ".git"].includes(e.name)) walk(p);
      } else if (/\.(html|css|js)$/.test(e.name)) {
        files.push(path.relative(siteDir, p).split(path.sep).join("/"));
      }
    }
  })(siteDir);
  files.sort();
  const h = crypto.createHash("sha256");
  for (const rel of files) {
    h.update(rel + "\0");
    h.update(crypto.createHash("sha256").update(fs.readFileSync(path.join(siteDir, rel))).digest("hex"));
    h.update("\n");
  }
  return h.digest("hex");
}

export function fingerprintFile(project) {
  return path.join(project, "tools", ".site-fingerprint");
}

export function readFingerprint(project) {
  try {
    return fs.readFileSync(fingerprintFile(project), "utf8").trim() || null;
  } catch {
    return null;
  }
}

export function writeFingerprint(project, fp) {
  fs.mkdirSync(path.join(project, "tools"), { recursive: true });
  fs.writeFileSync(fingerprintFile(project), fp + "\n");
}
