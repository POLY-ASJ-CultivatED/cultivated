import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseTokens,
  scanCss,
  scanInlineStyle,
  makeBaseline,
  excessOverBaseline,
  baselineKey
} from "../lib/design-guard.mjs";

const CSS = `:root {
  --ink: #1f1e1d;
  --accent: #a94e2c;
  --d-base: 200ms;
  --r-control: 12px;
  --sp-2: 8px;
}`;

const tokens = parseTokens(CSS);

test("从 :root 抽出 token", () => {
  assert.equal(tokens.get("--ink"), "#1f1e1d");
  assert.equal(tokens.get("--d-base"), "200ms");
});

test("用了 token 同值的字面量不算违规", () => {
  assert.deepEqual(scanCss("{x{color:#1f1e1d}}", tokens), []);
  assert.deepEqual(scanCss("{x{transition:opacity 200ms}}", tokens), []);
  assert.deepEqual(scanCss("{x{border-radius:12px}}", tokens), []);
  assert.deepEqual(scanCss("{x{padding:8px}}", tokens), []);
});

test("写死的颜色、时长、圆角、间距各能抓到一个", () => {
  assert.equal(scanCss("{x{color:#ff0000}}", tokens).length, 1);
  assert.equal(scanCss("{x{color:rgba(120,40,10,.4)}}", tokens).length, 1);
  assert.equal(scanCss("{x{transition:opacity 350ms}}", tokens).length, 1);
  assert.equal(scanCss("{x{border-radius:16px}}", tokens).length, 1);
  assert.equal(scanCss("{x{padding:10px}}", tokens).length, 1);
});

test("阴影与遮罩用的中性 rgba 放行", () => {
  assert.deepEqual(scanCss("{x{box-shadow:0 1px 2px rgba(0,0,0,.2)}}", tokens), []);
  assert.deepEqual(scanCss("{x{background:rgba(255,255,255,.5)}}", tokens), []);
});

test("零值与百分比放行", () => {
  assert.deepEqual(scanCss("{x{padding:0;border-radius:50%}}", tokens), []);
});

test("token 定义本身不算违规", () => {
  assert.deepEqual(scanCss(CSS, tokens), []);
});

test("行尾 token-ok 可以豁免并留下理由", () => {
  assert.deepEqual(scanCss("{x{ color: #ff0000; }} /* token-ok: 品牌红 */", tokens), []);
});

test("内联 style 也按同样规则扫", () => {
  const html = '<p style="color:#ff0000">x</p><p style="color:#1f1e1d">y</p>';
  const found = scanInlineStyle(html, tokens);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, "color");
});

test("基线内不算新增，超出才算", () => {
  const byFile = {
    "a.css": [
      { line: 1, kind: "color", value: "#ff0000" },
      { line: 2, kind: "duration", value: "350ms" }
    ]
  };
  const baseline = makeBaseline(byFile);
  assert.equal(baselineKey(byFile["a.css"][0]), "color|#ff0000");

  // 同样的两处：没有新增
  assert.deepEqual(excessOverBaseline(byFile, baseline), {});

  // 少一处：也没有新增
  assert.deepEqual(excessOverBaseline({ "a.css": [byFile["a.css"][0]] }, baseline), {});

  // 多一处同值：算新增
  const extra = excessOverBaseline(
    { "a.css": [...byFile["a.css"], { line: 3, kind: "color", value: "#ff0000" }] },
    baseline
  );
  assert.equal(extra["a.css"].length, 1);
  assert.equal(extra["a.css"][0].line, 3);

  // 全新文件：整体算新增
  const fresh = excessOverBaseline({ "b.css": [{ line: 1, kind: "radius", value: "9px" }] }, baseline);
  assert.equal(fresh["b.css"].length, 1);
});
