/**
 * DESIGN-SYSTEM.md 里 token 表格的生成器。
 *
 * 表格由 CSS 的 :root 实际定义生成，文档正文只写「表格之外的解释」。
 * check-design.mjs --verify-doc 会重新生成并比对，所以文档不可能和代码漂开。
 */
export const BEGIN = "<!-- TOKENS:BEGIN 以下表格由 tools/lib/design-doc.mjs 生成，勿手改 -->";
export const END = "<!-- TOKENS:END -->";

const GROUPS = [
  ["颜色 · 基底", (n) => /^--(bg|paper|surface|surface-2|ink|ink-soft|ink-quiet|muted|faint|line|line-strong|line-input)$/.test(n)],
  ["颜色 · 强调与数据", (n) => /^--(accent|accent-deep|accent-ink|accent-soft|clay|ok-green|data-)/.test(n)],
  ["颜色 · 审核台", (n) => /^--ce-/.test(n)],
  ["字号", (n) => /^--fs-/.test(n)],
  ["行高", (n) => /^--lh-/.test(n)],
  ["间距", (n) => /^--sp-/.test(n)],
  ["圆角", (n) => /^--(r-|radius)/.test(n)],
  ["动效 · 时长", (n) => /^--(d-|m-|stagger|rise)/.test(n) && !/ease/.test(n)],
  ["动效 · 曲线", (n) => /ease/.test(n)],
  ["布局与字体栈", (n) => /^--(max|head-h|rail-h|fade-h|anchor-offset|mono|sans|serif|pv-bar-h)/.test(n)]
];

export function renderTokenTables(tokens) {
  const seen = new Set();
  const out = [];
  for (const [title, match] of GROUPS) {
    const rows = [...tokens.entries()].filter(([n]) => match(n) && !seen.has(n));
    if (!rows.length) continue;
    for (const [n] of rows) seen.add(n);
    out.push("### " + title + "（" + rows.length + " 个）\n");
    out.push("| Token | 值 |");
    out.push("| --- | --- |");
    for (const [n, v] of rows.sort((a, b) => a[0].localeCompare(b[0]))) {
      out.push("| `" + n + "` | `" + v.replace(/\|/g, "\\|") + "` |");
    }
    out.push("");
  }
  const rest = [...tokens.keys()].filter((n) => !seen.has(n));
  if (rest.length) {
    out.push("### 其它（" + rest.length + " 个）\n");
    out.push("| Token | 值 |");
    out.push("| --- | --- |");
    for (const n of rest.sort()) out.push("| `" + n + "` | `" + tokens.get(n) + "` |");
    out.push("");
  }
  return out.join("\n");
}

export function replaceBlock(doc, rendered) {
  const i = doc.indexOf(BEGIN);
  const j = doc.indexOf(END);
  if (i < 0 || j < 0) throw new Error("DESIGN-SYSTEM.md 里找不到 TOKENS 标记");
  return doc.slice(0, i + BEGIN.length) + "\n\n" + rendered + "\n" + doc.slice(j);
}
