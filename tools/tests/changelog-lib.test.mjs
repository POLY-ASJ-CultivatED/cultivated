import test from "node:test";
import assert from "node:assert/strict";
import { split, normalize, renumber } from "../lib/changelog.mjs";

const base =
  "# 更新记录\n\n说明。\n\n" +
  "## 0.7.6 — 2026-12-03\n\n一。\n\n" +
  "## 0.7.5 — 2026-12-02\n\n二。\n\n" +
  "## 0.7.3 — 2026-12-02\n\n三。\n";

test("split 认出三个条目", () => {
  const entries = split(base);
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.map((e) => e.v), ["0.7.6", "0.7.5", "0.7.3"]);
});

test("normalize 去掉一模一样的重复条目并按版本降序", () => {
  const dup = base.replace("## 0.7.5 — 2026-12-02\n\n二。", "## 0.7.5 — 2026-12-02\n\n二。\n\n## 0.7.5 — 2026-12-02\n\n二。");
  const out = normalize(dup);
  assert.equal((out.match(/^## 0.7.5 /gm) || []).length, 1);
  assert.ok(out.indexOf("## 0.7.6") < out.indexOf("## 0.7.5"));
  assert.ok(out.indexOf("## 0.7.5") < out.indexOf("## 0.7.3"));
});

test("renumber 改号并置顶", () => {
  const out = renumber(base, "0.7.5", "0.7.7", "2026-12-04");
  assert.match(out, /## 0\.7\.7 — 2026-12-04/);
  assert.ok(!/^## 0\.7\.5 /m.test(out));
  assert.ok(out.indexOf("## 0.7.7") < out.indexOf("## 0.7.6"));
});

test("目标版本已存在且内容不同时拒绝改号", () => {
  const dup = base + "\n## 0.7.7 — 2026-12-03\n\n别的内容。\n";
  assert.throws(() => renumber(dup, "0.7.5", "0.7.7", "2026-12-04"), /已经存在/);
});

test("找不到要改的版本时抛错", () => {
  assert.throws(() => renumber(base, "0.7.1", "0.7.2", "2026-12-04"), /找不到/);
});

test("改号后结构仍然严格降序", () => {
  const out = renumber(base, "0.7.5", "0.7.7", "2026-12-04");
  const vs = [...out.matchAll(/^## (\d+\.\d+\.\d+) /gm)].map((m) => m[1].split(".").map(Number));
  for (let i = 1; i < vs.length; i += 1) {
    const [a1, a2, a3] = vs[i - 1];
    const [b1, b2, b3] = vs[i];
    assert.ok(a1 * 10000 + a2 * 100 + a3 >= b1 * 10000 + b2 * 100 + b3, "应当降序");
  }
});
