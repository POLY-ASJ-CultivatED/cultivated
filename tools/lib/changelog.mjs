// CHANGELOG.md 的结构化操作：拆分、去重、按版本排序、改号。
//
// 为什么要有这一层：改号命令以前是「找到块 → 改名 → 插到最前面」，
// 不检查目标版本是否已存在、也不排序。两个会话同时改号就会产生
// 两条一模一样的 ## v206，线上发出去的 v205 反倒没有条目（2026-12-03 真实发生）。
// 这里把规则收成纯函数，任何入口都走同一套，并配单测。

const HEADING_RE = /^## v(\d+) — /gm;

// 返回 { intro, entries: [{ v, body }] }；body 含标题行本身。
export function split(text) {
  const marks = [...text.matchAll(HEADING_RE)].map((m) => ({ v: Number(m[1]), at: m.index }));
  if (!marks.length) return { intro: text, entries: [] };
  const intro = text.slice(0, marks[0].at);
  const entries = marks.map((m, i) => ({
    v: m.v,
    body: text.slice(m.at, i + 1 < marks.length ? marks[i + 1].at : text.length),
  }));
  return { intro, entries };
}

// 去掉完全重复的条目（正文一字不差），再按版本号从新到旧排。
export function normalize(text) {
  const { intro, entries } = split(text);
  const seen = new Set();
  const uniq = [];
  for (const e of entries) {
    const key = e.body.trim();
    if (seen.has(key)) continue;
    seen.add(key);
    uniq.push(e);
  }
  uniq.sort((a, b) => b.v - a.v);
  const tail = uniq.map((e) => e.body.trimEnd()).join("\n\n");
  return (intro.trimEnd() + "\n\n" + tail + "\n").replace(/\n{3,}/g, "\n\n");
}

// 把 from 版条目改成 next 版并置顶；已经改过（目标版本里有同正文条目）就只去重；
// 目标版本已存在但正文不同、或编号冲突时抛错，让人先合并。
export function renumber(text, from, next, today) {
  const { intro, entries } = split(text);
  const src = entries.find((e) => e.v === Number(from));
  if (!src) throw new Error("CHANGELOG.md 里找不到 v" + from + " 的条目");
  const body = src.body.trimEnd() + "\n\n";
  const targetBody = body.replace(/^## v\d+ — \S+/, "## v" + next + " — " + today).trimEnd() + "\n";
  const exist = entries.find((e) => e.v === Number(next) && e !== src);
  if (exist) {
    if (exist.body.trim() === targetBody.trim()) {
      const rest = entries.filter((e) => e !== src);
      return normalize(intro + rest.map((e) => e.body).join("\n"));
    }
    throw new Error("v" + next + " 的条目已经存在，且与要改的条目内容不同：先合并，再改号");
  }
  const rest = entries.filter((e) => e !== src);
  // 用占位版本号参与排序，避免同版本号比较时顺序抖动
  rest.push({ v: Number(next), body: targetBody });
  return normalize(intro + rest.map((e) => e.body).join("\n"));
}
