// CHANGELOG.md 的版本号是语义化写法（0.8.1），按构建号换算而来。
// 页面显示、发布检查、--renumber 都走同一套：数字比较只能按 . 分段比。

const HEADING_RE = /^## (\d+\.\d+\.\d+) — /gm;

export function cmpVersion(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function split(text) {
  const marks = [...text.matchAll(HEADING_RE)].map((m) => ({ v: m[1], at: m.index }));
  return marks.map((m, i) => ({
    v: m.v,
    body: text.slice(m.at, i + 1 < marks.length ? marks[i + 1].at : text.length)
  }));
}

// 按版本从新到旧排；完全一样的内容只留一份，同号不同内容照留（三个构建共用一个版本号）。
export function normalize(text) {
  // 第一个版本标题之前是文件说明区（标题 + 使用说明），必须原样留在最前面。
  // 以前这里直接 join(part.body)，会把说明区整段吞掉——2026-12 用 --renumber
  // 时两次丢说明区，只能 git checkout 回滚。现在显式保留。
  const firstMark = text.search(HEADING_RE);
  const preamble = firstMark > 0 ? text.slice(0, firstMark) : "";
  const seen = new Set();
  const body = split(text)
    .map((part, i) => ({ ...part, i }))
    .filter((part) => {
      if (seen.has(part.body)) return false;
      seen.add(part.body);
      return true;
    })
    .sort((a, b) => cmpVersion(b.v, a.v) || a.i - b.i)
    .map((part) => part.body)
    .join("");
  return preamble + body;
}

export function renumber(text, from, next, today) {
  const parts = split(text);
  const part = parts.find((p) => p.v === from);
  if (!part) throw new Error(`CHANGELOG.md 里找不到 ${from}`);
  const clash = parts.find((p) => p.v === next);
  if (clash) throw new Error(`${next} 已经存在，改号会撞车`);
  const replaced = part.body.replace(/^## \d+\.\d+\.\d+ — .*$/m, `## ${next} — ${today}`);
  const out = normalize(text.replace(part.body, replaced));
  // 改号只应该换一个版本号，条目数量必须不变；少了就是把别人的条目吞了，宁可报错也不要写坏文件。
  const before = split(text).length;
  const after = split(out).length;
  if (after !== before) {
    throw new Error(`改号后条目数从 ${before} 变成了 ${after}，会丢内容，已中止（文件未改）`);
  }
  if (!out.includes(`## ${next} — `)) {
    throw new Error(`改号后找不到 ${next} 的标题，已中止（文件未改）`);
  }
  return out;
}
