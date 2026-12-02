import fs from "node:fs";
import path from "node:path";

/**
 * 设计值守卫：找出「没走 token 的写死值」。
 *
 * 四类：颜色、时长、圆角、间距。判定靠 CSS 里 :root 的实际定义，不靠另一份清单——
 * 所以新增 token 后自动生效，文档与代码不会漂。
 *
 * 合理例外（不算违规）：
 *   - 全透明/全白/全黑的 rgba()（阴影与遮罩常用）
 *   - 0、auto、inherit、50% 这类无单位或无意义值
 *   - 1px 细线与 1px 描边（视觉重量靠真实像素，token 化反而更难读）
 *   - 行尾写 `/* token-ok: 理由 *\/` 明确豁免
 *
 * 存量收敛靠基线文件：基线里记「文件 + 类别 + 值」的次数，超出才算新增违规。
 * 基线文件不存在时，所有违规都算错——这就是「改硬拦」的开关。
 */

export const KINDS = ["color", "duration", "radius", "space", "easing"];
const UNITLESS_OK = new Set(["0", "0px", "0ms", "0s", "auto", "inherit", "initial", "unset", "none", "50%", "100%"]);

// 从 CSS 文本里抽出 :root 的 token 定义
export function parseTokens(text) {
  const tokens = new Map();
  const rootBlocks = text.match(/:root\s*\{[^}]*\}/g) || [];
  for (const block of rootBlocks) {
    for (const m of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
      tokens.set(m[1], m[2].trim());
    }
  }
  return tokens;
}

const norm = (v) =>
  v
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/^0+\./, ".");

function tokenValuesOf(tokens, test) {
  const set = new Set();
  for (const v of tokens.values()) {
    const inner = v.match(/^var\((--[a-z0-9-]+)\)$/);
    if (inner) continue;
    for (const part of v.split(/[\s,/]+/)) {
      if (test(part)) set.add(norm(part));
    }
  }
  return set;
}

const isHex = (s) => /^#[0-9a-f]{3,8}$/i.test(s);
const isRgb = (s) => /^rgba?\(/i.test(s);
const isDur = (s) => /^\d+(?:\.\d+)?m?s$/i.test(s);
const isPx = (s) => /^\d+(?:\.\d+)?px$/i.test(s);

// 把 CSS 里的颜色写法归一到可比较的形式
function normalizeColor(raw) {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (isHex(s)) {
    if (s.length === 4) return "#" + s.slice(1).split("").map((c) => c + c).join("");
    if (s.length === 5) return s.slice(0, 7);
    return s;
  }
  const m = s.match(/^rgba?\(([^)]*)\)$/);
  if (!m) return s;
  const parts = m[1].split(/[,\/]/).map((x) => x.trim());
  return "rgb(" + parts.slice(0, 3).join(",") + ")";
}

function isNeutralRgba(s) {
  const m = s.match(/^rgba\(([^)]*)\)$/);
  if (!m) return false;
  const parts = m[1].split(",").map((x) => x.trim());
  const [r, g, b] = parts;
  if (parts.length < 4) return false;
  const neutral = [r, g, b].every((c) => c === "0" || c === "255");
  return neutral;
}

/** 去掉注释与 :root 定义，避免把 token 定义本身算成违规 */
function stripDefinitions(text) {
  const keepLines = (m) => "\n".repeat(m.split("\n").length - 1);
  return (
    text
      // 注释不参与扫描（token-ok 的豁免由原行判断，这里整段丢掉）
      .replace(/\/\*[\s\S]*?\*\//g, (m) => (m.includes("token-ok") ? "" : keepLines(m)))
      // token 定义：不管写在 :root 还是媒体查询里，都是定义不是使用
      .replace(/:root\s*\{[^}]*\}/g, keepLines)
      .replace(/--[a-z0-9-]+\s*:[^;{}]*;/g, keepLines)
      // var(--x, 兜底值)：兜底是文档性的，token 取不到时才生效
      .replace(/var\(\s*--[a-z0-9-]+\s*,[^()]*\)/g, (m) => " ".repeat(m.length))
  );
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

function exemptByComment(rawLine) {
  return /\/\*\s*token-ok/.test(rawLine);
}

/**
 * 扫描一段 CSS，返回违规列表。
 */
export function scanCss(text, tokens) {
  const colors = new Set();
  const rgbTokens = new Set();
  for (const v of tokens.values()) {
    const raw = v.trim();
    if (isHex(raw)) colors.add(normalizeColor(raw));
    else if (isRgb(raw)) rgbTokens.add(normalizeColor(raw));
  }
  const durs = tokenValuesOf(tokens, isDur);
  const radii = tokenValuesOf(tokens, isPx);
  const spaces = new Set([...radii]);
  // 字号与行高不是间距，单独放行
  for (const [name, v] of tokens) if (/^--(fs|lh|r-|radius|radius-lg|max|head-h|rail-h|fade-h|pv-bar-h)/.test(name)) spaces.add(norm(v));

  const lines = text.split("\n");
  const stripped = stripDefinitions(text);
  const out = [];

  const push = (idx, kind, raw) => {
    const line = lineOf(stripped, idx);
    if (exemptByComment(lines[line - 1] || "")) return;
    out.push({ line, kind, value: raw });
  };

  // 颜色
  for (const m of stripped.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    const c = normalizeColor(m[0]);
    if (!colors.has(c)) push(m.index, "color", m[0]);
  }
  for (const m of stripped.matchAll(/rgba?\([^)]*\)/g)) {
    const raw = m[0];
    if (isNeutralRgba(raw)) continue;
    if (rgbTokens.has(normalizeColor(raw))) continue;
    if (colors.has(normalizeColor(raw))) continue;
    push(m.index, "color", raw);
  }

  // 时长：只看含 transition / animation 的行
  for (const m of stripped.matchAll(/^.*(?:transition|animation)[^;{]*/gm)) {
    for (const d of m[0].matchAll(/\b\d+(?:\.\d+)?m?s\b/g)) {
      if (d[0] === "0s" || d[0] === "0ms") continue; // 零时长等于没有动效
      if (!durs.has(norm(d[0]))) push(m.index + d.index, "duration", d[0]);
    }
  }

  // 曲线：只允许 token 里出现过的曲线，或者与 token 等价的 ease / linear 关键字
  const eases = new Set();
  for (const v of tokens.values()) {
    const raw = v.trim().toLowerCase().replace(/\s+/g, "").replace(/(^|[^\d])0\./g, "$1.");
    if (/cubic-bezier\(|^ease|^linear$|^steps\(/.test(raw)) eases.add(raw);
  }
  for (const m of stripped.matchAll(/cubic-bezier\([^)]*\)/g)) {
    const v = m[0].toLowerCase().replace(/\s+/g, "").replace(/(^|[^\d])0\./g, "$1.");
    if (!eases.has(v)) push(m.index, "easing", m[0]);
  }
  for (const m of stripped.matchAll(/\bsteps\([^)]*\)/g)) {
    if (!eases.has(m[0].toLowerCase().replace(/\s+/g, ""))) push(m.index, "easing", m[0]);
  }

  // 圆角
  for (const m of stripped.matchAll(/border-radius\s*:\s*([^;}]+)/g)) {
    for (const v of m[1].split(/[\s/]+/)) {
      if (!isPx(v)) continue;
      if (radii.has(norm(v))) continue;
      push(m.index + m[0].indexOf(v), "radius", v);
    }
  }

  // 间距：只查单值 gap/margin/padding，避免多值简写误判
  for (const m of stripped.matchAll(/(?:^|[;{\s])(gap|row-gap|column-gap|margin|padding)\s*:\s*([^;}]+)/g)) {
    const value = m[2].trim();
    if (UNITLESS_OK.has(value)) continue;
    if (!isPx(value)) continue;
    if (spaces.has(norm(value))) continue;
    push(m.index + m[0].length - value.length, "space", value);
  }

  return out;
}

/** 扫描 HTML 的 style="" 属性（同样的四类规则） */
export function scanInlineStyle(text, tokens) {
  const fake = [];
  for (const m of text.matchAll(/style="([^"]*)"/g)) {
    const decl = m[1].replace(/--[a-z0-9-]+\s*:[^;]*;?/g, "");
    const line = lineOf(text, m.index);
    for (const v of scanCss("{x{" + decl + "}}", tokens)) {
      fake.push({ line, kind: v.kind, value: v.value });
    }
  }
  return fake;
}

export function baselineKey(v) {
  return v.kind + "|" + norm(v.value);
}

/** 违规列表 → 基线（按 文件 → 键 → 次数） */
export function makeBaseline(byFile) {
  const out = {};
  for (const [file, list] of Object.entries(byFile)) {
    const counts = {};
    for (const v of list) {
      const k = baselineKey(v);
      counts[k] = (counts[k] || 0) + 1;
    }
    out[file] = counts;
  }
  return out;
}

/** 与基线比较，只返回超出部分 */
export function excessOverBaseline(byFile, baseline) {
  const out = {};
  for (const [file, list] of Object.entries(byFile)) {
    const allowed = { ...(baseline[file] || {}) };
    const extra = [];
    for (const v of list) {
      const k = baselineKey(v);
      if (allowed[k] > 0) {
        allowed[k]--;
        continue;
      }
      extra.push(v);
    }
    if (extra.length) out[file] = extra;
  }
  return out;
}

export function collectProject(siteDir) {
  const byFile = {};
  const tokens = new Map();
  const cssFiles = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!["uploads", "files", "node_modules", ".git"].includes(e.name)) walk(p);
      } else if (e.name.endsWith(".css")) cssFiles.push(p);
    }
  })(siteDir);

  for (const f of cssFiles) {
    for (const [k, v] of parseTokens(fs.readFileSync(f, "utf8"))) if (!tokens.has(k)) tokens.set(k, v);
  }
  for (const f of cssFiles) {
    const rel = path.relative(siteDir, f).split(path.sep).join("/");
    const list = scanCss(fs.readFileSync(f, "utf8"), tokens);
    if (list.length) byFile[rel] = list;
  }
  return { tokens, byFile };
}
