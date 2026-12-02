import fs from "node:fs";
import path from "node:path";

/**
 * 中央文案表（site/assets/content.js）的解析、分析与整并。
 *
 * 表格式固定：每条 5 行，只有 zh / en 两个字段，键形如 k0001 且只增不改。
 * 这里不做「重新编号」，因为键被 HTML 的 data-i18n 与脚本里的 t() 引用着，
 * 改号等于全站重写引用；只把重复文案并到其中一个键上。
 *
 * 重复文案的判断按 zh+en 完全一致分组：中文相同但英文不同的词条不会被并。
 */

export const ENTRY_RE = /"k(\d{4,5})"\s*:\s*\{\s*"zh"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"en"\s*:\s*"((?:[^"\\]|\\.)*)"\s*\}/g;
const KEY_TOKEN = /(?<![A-Za-z0-9])k\d{4,5}(?![0-9])/g;

export function parseContent(text) {
  const entries = new Map();
  for (const m of text.matchAll(ENTRY_RE)) {
    entries.set("k" + m[1], { zh: m[2], en: m[3] });
  }
  return entries;
}

export function renderContent(entries) {
  const head =
    "/* CultivatED 中央文案表：所有中英文案的唯一来源。键由 k0001 递增，勿手工改键。\n" +
    " * 整理规则见 tools/lib/i18n.mjs：同一句文案只留一个键，重复的并过来；没人引用的删掉。 */\n" +
    "window.CE_CONTENT = {\n";
  const parts = [];
  for (const [key, v] of entries) {
    parts.push('"' + key + '": {\n"zh": "' + v.zh + '",\n"en": "' + v.en + '"\n}');
  }
  return head + parts.join(",\n") + "\n};\n";
}

// 页面与脚本里引用了哪些键（content.js 自己不算引用）
export function referencedKeys(siteDir) {
  const refs = new Set();
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        // _partials 不渲染，但页脚/顶栏模板里也有 data-i18n，必须一起算引用
        if (!["uploads", "files", "node_modules", ".git"].includes(e.name)) walk(p);
      } else if (/\.(html|js)$/.test(e.name) && e.name !== "content.js") {
        files.push(p);
      }
    }
  })(siteDir);

  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    for (const m of text.matchAll(KEY_TOKEN)) refs.add(m[0]);
  }
  return { refs, files };
}

const pairOf = (v) => v.zh + "\u0000" + v.en;
const numOf = (k) => Number(k.slice(1));

/**
 * 计算整并方案。
 * 每组重复里选「被引用且编号最小」的那个当规范键；整组都没被引用就是死词。
 */
export function planDedup(entries, refs) {
  const groups = new Map(); // pair -> [keys]
  for (const [key, v] of entries) {
    const p = pairOf(v);
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(key);
  }

  const alias = new Map(); // 被合并掉的键 -> 规范键
  const dead = []; // 完全没人引用的键
  const dupGroups = [];

  for (const [, keys] of groups) {
    keys.sort((a, b) => numOf(a) - numOf(b));
    const used = keys.filter((k) => refs.has(k));
    if (!used.length) {
      dead.push(...keys);
      continue;
    }
    const canonical = used[0];
    if (keys.length > 1) dupGroups.push({ canonical, merged: keys.filter((k) => k !== canonical) });
    for (const k of keys) if (k !== canonical) alias.set(k, canonical);
  }

  return { alias, dead, dupGroups };
}

/**
 * 只改引用、不动文案：把别名键换成规范键，返回改了哪些文件。
 * 死词（无人引用）本来就不出现在页面里，不需要改引用。
 */
export function rewriteRefs(siteDir, alias, { write = true } = {}) {
  if (!alias.size) return { changed: [], replaced: 0 };
  const { files } = referencedKeys(siteDir);
  const changed = [];
  let replaced = 0;

  for (const f of files) {
    const before = fs.readFileSync(f, "utf8");
    let count = 0;
    const after = before.replace(KEY_TOKEN, (k) => {
      const to = alias.get(k);
      if (!to) return k;
      count++;
      return to;
    });
    if (after === before) continue;
    changed.push(path.relative(siteDir, f).split(path.sep).join("/"));
    replaced += count;
    if (write) fs.writeFileSync(f, after);
  }
  return { changed, replaced };
}

/**
 * 最终词表的顺序：保持原键顺序，但只留规范键与被引用键。
 */
export function finalEntries(entries, { alias, dead }) {
  const drop = new Set(dead);
  for (const k of alias.keys()) drop.add(k);
  const out = new Map();
  for (const [k, v] of entries) if (!drop.has(k)) out.set(k, v);
  return out;
}

export function analyze(siteDir) {
  const contentFile = path.join(siteDir, "assets", "content.js");
  const text = fs.readFileSync(contentFile, "utf8");
  const entries = parseContent(text);
  const { refs } = referencedKeys(siteDir);
  const missing = [...refs].filter((k) => !entries.has(k)).sort();
  const dead = [...entries.keys()].filter((k) => !refs.has(k)).sort();
  const byPair = new Map();
  for (const [k, v] of entries) {
    const p = pairOf(v);
    if (!byPair.has(p)) byPair.set(p, []);
    byPair.get(p).push(k);
  }
  const dupGroups = [...byPair.values()].filter((ks) => ks.length > 1);
  return { text, entries, refs, missing, dead, dupGroups, contentFile };
}
