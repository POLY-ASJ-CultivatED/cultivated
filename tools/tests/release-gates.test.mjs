import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  messageProblem,
  changelogProblem,
  dirtyProblem,
  siteFingerprint,
  readFingerprint,
  writeFingerprint
} from "../lib/release-gates.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "gates-"));

/* ---------------- 部署说明 ---------------- */
test("空说明被拦下", () => {
  assert.match(messageProblem(""), /没有写/);
  assert.match(messageProblem("   "), /没有写/);
});

test("含糊说明被拦下", () => {
  for (const m of ["fix", "fix.", "update", "改一下", "更新", "修一下。", "无"]) {
    assert.ok(messageProblem(m), m + " 应该被拦");
  }
});

test("太短被拦下", () => {
  assert.match(messageProblem("加闸门"), /太短/);
});

test("正常的说明通过", () => {
  assert.equal(messageProblem("接入部署四道硬门槛"), null);
  assert.equal(messageProblem("修复 artifacts 子页坏链"), null);
  assert.equal(messageProblem("Add release gates to deploy"), null);
});

/* ---------------- changelog 条目 ---------------- */
test("有本版本标题就通过（v 可省）", () => {
  assert.equal(changelogProblem("## v168 — 2026-12-02\n- 改了什么", 168), null);
  assert.equal(changelogProblem("## 168 — 2026-12-02\n- 改了什么", 168), null);
});

test("没有就报出该写的格式", () => {
  const p = changelogProblem("## v167 — 2026-12-02\n- 上一版", 168);
  assert.match(p, /没有 v168 的条目/);
  assert.match(p, /## v168 — \d{4}-\d{2}-\d{2}/);
});

test("版本号不会被前缀蒙混（v16 不算 v168）", () => {
  assert.ok(changelogProblem("## v16 — 2026-12-02", 168));
  assert.ok(changelogProblem("## v1680 — 2026-12-02", 168));
});

/* ---------------- 部署仓库脏文件 ---------------- */
test("干净仓库放行", () => {
  assert.equal(dirtyProblem(""), null);
  assert.equal(dirtyProblem("\n\n"), null);
});

test("uploads 与预览上传物允许改动", () => {
  assert.equal(dirtyProblem("?? uploads/pic.png\n M files/preview/up/a.pdf"), null);
});

test("其它未提交改动被拦下并列出", () => {
  const p = dirtyProblem(" M site/index.html\n?? notes.txt");
  assert.match(p, /2 处/);
  assert.match(p, /site\/index\.html/);
  assert.match(p, /notes\.txt/);
});

/* ---------------- 站点指纹 ---------------- */
test("指纹随内容变化，与写入顺序无关", () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, "artifacts"));
  fs.mkdirSync(path.join(d, "assets"));
  fs.writeFileSync(path.join(d, "index.html"), "a");
  fs.writeFileSync(path.join(d, "artifacts", "x.html"), "b");
  fs.writeFileSync(path.join(d, "assets", "s.css"), "c");
  const fp1 = siteFingerprint(d);

  fs.writeFileSync(path.join(d, "index.html"), "a2");
  const fp2 = siteFingerprint(d);
  assert.notEqual(fp1, fp2);

  fs.writeFileSync(path.join(d, "index.html"), "a");
  assert.equal(siteFingerprint(d), fp1);
});

test("指纹记录能读回", () => {
  const d = tmp();
  assert.equal(readFingerprint(d), null);
  writeFingerprint(d, "abc123");
  assert.equal(readFingerprint(d), "abc123");
});
