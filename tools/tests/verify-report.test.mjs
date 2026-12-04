// 反向测试：断言核对器必须真的抓得住假断言，也必须不冤枉真报告。
// 2026-12 的设计审计报告里出现过 `.verdict` 这种"仓库里根本没有、只在记忆里存在"的结论，
// 当时是靠人肉发现的。这个测试锁住行为，防止工具哪天悄悄失效。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TOOL = join(ROOT, 'tools', 'verify-report.mjs');

function run(content) {
  const dir = mkdtempSync(join(tmpdir(), 'vr-'));
  const f = join(dir, 'r.md');
  writeFileSync(f, content);
  const r = spawnSync(process.execPath, [TOOL, f], { encoding: 'utf8' });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

test('核对器存在且能跑', () => {
  assert.ok(existsSync(TOOL), 'tools/verify-report.mjs 不见了');
  const { code } = run('# 空报告\n\n没有反引号断言。\n');
  assert.equal(code, 0);
});

test('抓得住不存在的类名和文案键', () => {
  const { code, out } = run('结论段是 `.definitely-not-a-real-class`，文案键 `k9999`。\n');
  assert.equal(code, 1, '假断言应该退出 1');
  assert.match(out, /definitely-not-a-real-class/);
  assert.match(out, /k9999/);
});

test('不冤枉真类名', () => {
  const { code } = run('卡片用 `.pm-top`，动效变量 `--m-ease-settle`。\n');
  assert.equal(code, 0);
});

test('说了"不存在"的句子不报错', () => {
  // 报告本来就在说这个东西没有，不该反过来被当成假断言
  const { code } = run('全站搜不到 `.ghost-element`，这个类不存在。\n');
  assert.equal(code, 0);
});
