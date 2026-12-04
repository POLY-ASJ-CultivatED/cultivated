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
  const seen = new Set();
  return split(text)
    .map((part, i) => ({ ...part, i }))
    .filter((part) => {
      if (seen.has(part.body)) return false;
      seen.add(part.body);
      return true;
    })
    .sort((a, b) => cmpVersion(b.v, a.v) || a.i - b.i)
    .map((part) => part.body)
    .join("");
}

export function renumber(text, from, next, today) {
  const parts = split(text);
  const part = parts.find((p) => p.v === from);
  if (!part) throw new Error(`CHANGELOG.md 里找不到 ${from}`);
  const clash = parts.find((p) => p.v === next);
  if (clash) throw new Error(`${next} 已经存在，改号会撞车`);
  const replaced = part.body.replace(/^## \d+\.\d+\.\d+ — .*$/m, `## ${next} — ${today}`);
  return normalize(text.replace(part.body, replaced));
}
