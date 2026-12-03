// PR 归档条目的渲染与读写：给 tools/pr-progress.mjs 和测试共用。
// 一条记录三块：改了什么、失败原因（踩过的坑）、经验教训。重复写同一个 PR 会覆盖，不重复追加。

export const LOG_PATH = "reports/06-PR-LOG.md";

const HEADER = `# PR 记录（主站 cultivated → source）

> 每次向主站仓库开 PR 时由 \`node tools/pr-progress.mjs\` 写入：改了什么、失败过什么、学到什么。
> 只记 PR，不替代 \`02-PROGRESS.md\` 的阶段进度。

`;

export function renderEntry({ num, title, url, date, files = [], failures, lessons, body }) {
  const lines = [];
  lines.push(`## PR #${num} · ${date} · ${title}`);
  lines.push("");
  lines.push(`- 链接：${url}`);
  if (files.length) {
    lines.push(`- 改动文件（${files.length}）：`);
    for (const f of files.slice(0, 30)) lines.push(`  - \`${f.path}\`${f.additions || f.deletions ? `（+${f.additions || 0} / -${f.deletions || 0}）` : ""}`);
    if (files.length > 30) lines.push(`  - …还有 ${files.length - 30} 个`);
  } else {
    lines.push("- 改动文件：无（或没取到）");
  }
  lines.push(`- 失败原因：${(failures || "无").trim()}`);
  lines.push(`- 经验教训：${(lessons || "无").trim()}`);
  const extra = (body || "").trim();
  if (extra) {
    lines.push("");
    lines.push("### PR 描述");
    lines.push("");
    lines.push(extra);
  }
  lines.push("");
  return lines.join("\n");
}

// 用新条目替换同号旧条目，其余按 PR 号从大到小排；文件头补上，空文件也能用。
export function upsertLog(existing, entry) {
  const text = existing || HEADER;
  const blocks = [];
  const re = /^## PR #\d+[ ][\s\S]*?(?=^## PR #\d+ |\s*$)/gm;
  for (const m of text.matchAll(re)) blocks.push(m[0].trimEnd());

  const headerEnd = text.indexOf("## PR #");
  const head = (headerEnd >= 0 ? text.slice(0, headerEnd) : text).trimEnd() + "\n\n";

  const numOf = (b) => Number((b.match(/^## PR #(\d+)/) || [])[1] || 0);
  const fresh = entry.trimEnd();
  const freshNum = numOf(fresh);
  const kept = blocks.filter((b) => numOf(b) !== freshNum);
  kept.push(fresh);
  kept.sort((a, b) => numOf(b) - numOf(a));

  const header = head.includes("# PR 记录") ? head : HEADER + head;
  return header + kept.join("\n\n") + "\n";
}
