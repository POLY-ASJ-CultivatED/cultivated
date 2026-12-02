import test from "node:test";
import assert from "node:assert/strict";
import { split, normalize, renumber } from "../lib/changelog.mjs";

const base =
  "# 更新记录（稠密版）\n\n说明。\n\n" +
  "## v205 — 2026-12-03\n\n一。\n\n" +
  "## v202 — 2026-12-02\n\n二。\n\n" +
  "## v196 — 2026-12-02\n\n三。\n";

test("split 认出三个条目", () => {
  const { entries } = split(base);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map((e) => e.v), [205, 202, 196]);
});

test("normalize 去掉一模一样的重复条目并按版本降序", () => {
  const dup = base.replace("## v202 — 2026-12-02\n\n二。", "## v202 — 2026-12-02\n\n二。\n\n## v202 — 2026-12-02\n\n二。");
  const out = normalize(dup);
  assert.equal((out.match(/^## v202 /gm) || []).length, 1);
  assert.ok(out.indexOf("## v205") < out.indexOf("## v202"));
  assert.ok(out.indexOf("## v202") < out.indexOf("## v196"));
});

test("renumber 改号并置顶", () => {
  const out = renumber(base, 202, 206, "2026-12-04");
  assert.match(out, /## v206 — 2026-12-04/);
  assert.ok(!/^## v202 /m.test(out));
  assert.ok(out.indexOf("## v206") < out.indexOf("## v205"));
});

test("目标版本已存在且内容不同时拒绝改号", () => {
  const dup = base + "\n## v206 — 2026-12-03\n\n别的内容。\n";
  assert.throws(() => renumber(dup, 202, 206, "2026-12-04"), /已经存在/);
});

test("找不到要改的版本时抛错", () => {
  assert.throws(() => renumber(base, 199, 200, "2026-12-04"), /找不到/);
});

test("改号后结构仍然严格降序", () => {
  const out = renumber(base, 202, 206, "2026-12-04");
  const vs = [...out.matchAll(/^## v(\d+) /gm)].map((m) => Number(m[1]));
  assert.deepEqual(vs, [...vs].sort((a, b) => b - a));
});
