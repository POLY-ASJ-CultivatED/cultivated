import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validate } from "../lib/validators.mjs";

const nav = ({ active = "2", current = 2 } = {}) =>
  `<div class="nav-tabs" data-nav-tabs${active === null ? "" : ` data-active="${active}"`}>\n` +
  `  <div class="nav-indicator"></div>\n` +
  `  <a class="nav-tab" href="index.html">首页</a>\n` +
  `  <a class="nav-tab" href="evidence.html"${current === 1 ? ' aria-current="page"' : ""}>纸迹</a>\n` +
  `  <a class="nav-tab" href="artifacts.html"${current === 2 ? ' aria-current="page"' : ""}>成果库</a>\n` +
  `  <a class="nav-tab" href="missions.html">任务</a>\n` +
  `</div>`;

function fixture({ navHtml = nav(), css = '[data-active="2"]{--active:2}', extra = {}, files = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nav-check-"));
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  fs.writeFileSync(path.join(dir, "assets", "style.css"), css);
  fs.writeFileSync(path.join(dir, "assets", "content.js"), "window.CE = {};");
  fs.writeFileSync(path.join(dir, "index.html"), `<!doctype html><html><body>${navHtml}${extra}</body></html>`);
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

const navProblems = (dir) => validate(dir).filter((p) => /nav-tabs|data-active=|档位规则/.test(p));
const labelProblems = (dir) => validate(dir).filter((p) => p.includes("的标签还是"));

test("高亮索引与 aria-current 一致时通过", () => {
  assert.deepEqual(navProblems(fixture()), []);
});

test("缺 data-active 会报错（无 JS 时会停在首页）", () => {
  assert.ok(navProblems(fixture({ navHtml: nav({ active: null }) })).some((p) => p.includes("没有 data-active")));
});

test("data-active 与 aria-current 对不上会报错", () => {
  assert.ok(navProblems(fixture({ navHtml: nav({ active: "2", current: 0 }) })).some((p) => p.includes("data-active=2")));
});

test("没有对应 tab 的页面用 none 通过", () => {
  assert.deepEqual(navProblems(fixture({ navHtml: nav({ active: "none", current: -1 }) })), []);
});

test("style.css 缺档位规则会报错", () => {
  assert.ok(navProblems(fixture({ css: '[data-active="1"]{--active:1}' })).some((p) => p.includes("档位规则")));
});

test("EVIDENCE 可见标签残留会被抓到", () => {
  const dir = fixture({ extra: '<span class="eyebrow">EVIDENCE</span>' });
  assert.ok(labelProblems(dir).some((p) => p.includes("EVIDENCE")));
});

test("更新日志里的历史标签放行", () => {
  const dir = fixture({ files: { "changelog.html": '<span class="eyebrow">EVIDENCE</span>' } });
  assert.deepEqual(labelProblems(dir), []);
});
