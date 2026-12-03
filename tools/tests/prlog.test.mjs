import test from "node:test";
import assert from "node:assert/strict";
import { renderEntry, upsertLog, LOG_PATH } from "../lib/prlog.mjs";

const entry = (num, title = "标题") =>
  renderEntry({
    num,
    title,
    url: `https://github.com/x/y/pull/${num}`,
    date: "2026-12-03",
    files: [{ path: "AGENTS.md", additions: 3, deletions: 0 }],
    failures: "第一次推送 TLS 断了",
    lessons: "重要命令加重试",
  });

test("条目三块齐全", () => {
  const e = entry(3);
  assert.match(e, /## PR #3 · 2026-12-03 · 标题/);
  assert.match(e, /改动文件（1）/);
  assert.match(e, /失败原因：第一次推送 TLS 断了/);
  assert.match(e, /经验教训：重要命令加重试/);
});

test("空日志也能写，带上文件头", () => {
  const out = upsertLog("", entry(1));
  assert.match(out, /# PR 记录/);
  assert.match(out, /## PR #1/);
  assert.ok(LOG_PATH.endsWith("06-PR-LOG.md"));
});

test("同一个 PR 重写会覆盖而不是重复", () => {
  const once = upsertLog("", entry(2, "旧标题"));
  const twice = upsertLog(once, entry(2, "新标题"));
  assert.equal((twice.match(/^## PR #2/gm) || []).length, 1);
  assert.match(twice, /新标题/);
  assert.ok(!twice.includes("旧标题"));
});

test("多个 PR 按号降序", () => {
  let out = upsertLog("", entry(1));
  out = upsertLog(out, entry(3));
  out = upsertLog(out, entry(2));
  const nums = [...out.matchAll(/^## PR #(\d+)/gm)].map((m) => Number(m[1]));
  assert.deepEqual(nums, [3, 2, 1]);
});
