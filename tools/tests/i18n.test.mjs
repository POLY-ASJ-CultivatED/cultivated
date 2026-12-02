import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  parseContent,
  renderContent,
  planDedup,
  rewriteRefs,
  finalEntries,
  analyze
} from "../lib/i18n.mjs";

const SAMPLE =
  "/* x */\n" +
  "window.CE_CONTENT = {\n" +
  '"k0001": {\n"zh": "首页",\n"en": "Home"\n},\n' +
  '"k0002": {\n"zh": "首页",\n"en": "Home"\n},\n' +
  '"k0003": {\n"zh": "首页",\n"en": "Front"\n},\n' +
  '"k0004": {\n"zh": "没人用",\n"en": "unused"\n}\n};\n';

test("解析出全部词条，保留原始 zh/en", () => {
  const e = parseContent(SAMPLE);
  assert.deepEqual([...e.keys()], ["k0001", "k0002", "k0003", "k0004"]);
  assert.deepEqual(e.get("k0003"), { zh: "首页", en: "Front" });
});

test("渲染后再解析，内容不丢", () => {
  const e = parseContent(SAMPLE);
  const again = parseContent(renderContent(e));
  assert.deepEqual([...again.keys()], [...e.keys()]);
  for (const [k, v] of e) assert.deepEqual(again.get(k), v);
});

test("渲染结果是单条赋值（修掉链式重复赋值）", () => {
  const out = renderContent(parseContent(SAMPLE));
  assert.equal(out.split("\n")[2].trim(), "window.CE_CONTENT = {");
});

test("重复文案并到被引用且编号最小的键", () => {
  const entries = parseContent(SAMPLE);
  const refs = new Set(["k0002", "k0003"]); // k0001 没被引用
  const { alias, dead } = planDedup(entries, refs);
  assert.equal(alias.get("k0001"), "k0002"); // 同文案、k0001 没人引用 → 并到 k0002
  assert.equal(alias.get("k0002"), undefined); // 规范键自己不被并
  assert.ok(dead.includes("k0004"));
});

test("中文相同但英文不同的词条不会被并", () => {
  const entries = parseContent(SAMPLE);
  const { alias } = planDedup(entries, new Set(["k0001", "k0003"]));
  assert.equal(alias.get("k0001"), undefined); // 自己就是规范键
  assert.equal(alias.get("k0003"), undefined); // 英文不同，不并
  assert.equal(alias.get("k0002"), "k0001"); // 和 k0001 同文案，并过去
});

test("整组都没被引用时全部算死词", () => {
  const entries = parseContent(SAMPLE);
  const { alias, dead } = planDedup(entries, new Set());
  assert.equal(alias.size, 0);
  assert.equal(dead.length, 4);
});

test("最终词表删掉别名与死词，规范键保留", () => {
  const entries = parseContent(SAMPLE);
  const plan = planDedup(entries, new Set(["k0002", "k0003"]));
  const out = finalEntries(entries, plan);
  assert.equal(out.has("k0001"), false); // 被并掉的别名
  assert.equal(out.has("k0004"), false); // 死词
  assert.equal(out.has("k0002"), true); // 规范键
  assert.equal(out.has("k0003"), true); // 独立文案
});

test("改写引用只动键名，不动文案", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-"));
  fs.mkdirSync(path.join(d, "assets"));
  fs.writeFileSync(path.join(d, "assets", "content.js"), SAMPLE);
  fs.writeFileSync(
    path.join(d, "index.html"),
    '<h1 data-i18n="k0002"></h1><script>t("k0002")</script><p>k0002</p>'
  );
  const { changed, replaced } = rewriteRefs(d, new Map([["k0002", "k0003"]]));
  assert.deepEqual(changed, ["index.html"]);
  assert.equal(replaced, 3);
  // 三处：data-i18n、脚本里的 t()、正文里裸键，都换成规范键
  const html = fs.readFileSync(path.join(d, "index.html"), "utf8");
  assert.match(html, /data-i18n="k0003"/);
  assert.match(html, /t\("k0003"\)/);
  assert.match(html, /<p>k0003<\/p>/);
});

test("分析能报出悬空键与死词", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-"));
  fs.mkdirSync(path.join(d, "assets"));
  fs.writeFileSync(path.join(d, "assets", "content.js"), SAMPLE);
  fs.writeFileSync(path.join(d, "index.html"), '<h1 data-i18n="k0001"></h1><p data-i18n="k9999"></p>');
  const a = analyze(d);
  assert.deepEqual(a.missing, ["k9999"]);
  assert.ok(a.dead.includes("k0004"));
  assert.equal(a.dupGroups.length, 1);
});
