// CHANGELOG.md 的结构守卫。
// 版本号是对外显示的 0.x.y（由构建号换算），每条标题独立成行。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// 部署仓库和 CI 副本不带 CHANGELOG.md，那里跳过这些结构检查
const SRC = join(ROOT, 'CHANGELOG.md');
const TEXT = existsSync(SRC) ? readFileSync(SRC, 'utf8') : '';
const LINES = TEXT.split('\n');
const skip = TEXT ? false : '没有 CHANGELOG.md（部署仓库/CI 副本）';

const HEAD_RE = /^## (\d+\.\d+\.\d+) — \d{4}-\d{2}-\d{2}\s*$/;
const weight = (v) => v.split('.').map(Number).reduce((sum, n) => sum * 100 + n, 0);

test('版本标题独立成行，格式是「## 0.x.y — YYYY-MM-DD」', { skip }, () => {
  const bad = [];
  LINES.forEach((line, i) => {
    if (!line.includes('## ')) return;
    if (HEAD_RE.test(line)) return;
    bad.push(`第 ${i + 1} 行：${line.slice(0, 60)}`);
  });
  assert.deepEqual(bad, [], '版本标题格式不对：\n' + bad.join('\n'));
});

test('第一条版本条目之前只有说明文字，说明里不出现字面的版本标题', { skip }, () => {
  const firstHeading = LINES.findIndex((l) => HEAD_RE.test(l));
  assert.ok(firstHeading > 0, '没找到版本条目');
  const intro = LINES.slice(0, firstHeading).join('\n');
  assert.ok(!/^## \d+\.\d+\.\d+ /m.test(intro), '说明区里出现了字面的「## 0.x.y」，改号命令会被它骗到');
});

test('最新的一版必须排在最前', { skip }, () => {
  const vs = LINES.map((l) => (l.match(/^## (\d+\.\d+\.\d+) — /) || [])[1]).filter(Boolean);
  assert.ok(vs.length > 0, '没有版本条目');
  const top = vs.reduce((a, b) => (weight(a) >= weight(b) ? a : b));
  assert.equal(vs[0], top, `最前是 ${vs[0]}，但文件里最大的是 ${top}：新条目必须加在最前面`);
});

test('版本号只能一路往下走，同名条目必须挨在一起', { skip }, () => {
  const vs = LINES.map((l) => (l.match(/^## (\d+\.\d+\.\d+) — /) || [])[1]).filter(Boolean);
  let prev = null;
  const seen = new Set();
  const problems = [];
  for (const v of vs) {
    if (prev !== null && weight(v) > weight(prev)) problems.push(`${v} 排在了 ${prev} 后面`);
    if (v !== prev && seen.has(v)) problems.push(`${v} 的条目没连在一起`);
    seen.add(v);
    prev = v;
  }
  assert.deepEqual(problems, [], problems.join('；'));
});
