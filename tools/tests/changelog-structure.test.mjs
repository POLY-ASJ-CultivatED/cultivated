// CHANGELOG.md 的结构守卫。
// 起因：说明句里写了字面的「## v<版本>」，改号命令把标题塞回那句话里，连修了两次。
// 这条测试只认行首、后面跟数字加破折号加日期的版本标题。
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

test('CHANGELOG 的版本标题都独立成行，格式是「## v<数字> — <YYYY-MM-DD>」', { skip }, () => {
  const bad = [];
  LINES.forEach((line, i) => {
    if (!line.includes('## v')) return;
    if (/^## v\d+ — \d{4}-\d{2}-\d{2}\s*$/.test(line)) return;
    // 只允许出现在反引号或引号里的示例，且必须带「版本」字样
    if (/`[^`]*## v[^`]*`/.test(line) && /版本/.test(line)) return;
    bad.push(`第 ${i + 1} 行：${line.slice(0, 60)}`);
  });
  assert.deepEqual(bad, [], '版本标题格式不对：\n' + bad.join('\n'));
});

test('第一条版本条目之前只有说明文字，且说明里不出现字面的「## v」', { skip }, () => {
  const firstHeading = LINES.findIndex((l) => /^## v\d+ — /.test(l));
  assert.ok(firstHeading > 0, '没找到版本条目');
  const intro = LINES.slice(0, firstHeading).join('\n');
  assert.ok(!/## v\d/.test(intro), '说明区里出现了字面的「## v…」，改号命令会被它骗到');
});

test('最新的一版必须排在最前（历史遗留的乱序不再追究）', { skip }, () => {
  const nums = LINES.map((l) => (l.match(/^## v(\d+) — /) || [])[1]).filter(Boolean).map(Number);
  assert.ok(nums.length > 0, '没有版本条目');
  assert.equal(nums[0], Math.max(...nums),
    `最前是 v${nums[0]}，但文件里最大的版本是 v${Math.max(...nums)}：新条目必须加在最前面`);
});

test('同一版本号只能出现一次', { skip }, () => {
  const nums = LINES.map((l) => (l.match(/^## v(\d+) — /) || [])[1]).filter(Boolean);
  const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
  assert.deepEqual(dup, [], '重复的版本号：' + [...new Set(dup)].join('、'));
});
