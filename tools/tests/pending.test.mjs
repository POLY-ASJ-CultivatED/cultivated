// pending：未发布检测的两条核心行为
// 1) 发布时补的 ?v=NNN 不算改动
// 2) 真正的内容改动 / 新增 / 删除要报出来
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeVersion, diffTrees, summarize } from "../lib/pending.mjs";

function tmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test("版本号后缀不算改动", () => {
  assert.equal(
    normalizeVersion('<link href="style.css?v=180"><script src="app.js?v=180&x=1"></script>'),
    '<link href="style.css"><script src="app.js?x=1"></script>'
  );
  assert.equal(normalizeVersion("a.css?v=9"), "a.css");
});

test("内容一致时没有未发布改动", () => {
  const src = tmp("ce-src-");
  const dst = tmp("ce-dst-");
  fs.writeFileSync(path.join(src, "index.html"), '<link href="s.css">');
  fs.writeFileSync(path.join(dst, "index.html"), '<link href="s.css?v=181">');
  const sum = summarize(diffTrees(src, dst));
  assert.equal(sum, null);
});

test("改动、新增、删除都能报出来", () => {
  const src = tmp("ce-src-");
  const dst = tmp("ce-dst-");
  fs.writeFileSync(path.join(src, "a.html"), "<p>new</p>");
  fs.writeFileSync(path.join(dst, "a.html"), "<p>old</p>");
  fs.writeFileSync(path.join(src, "b.png"), Buffer.from([1, 2, 3]));
  fs.writeFileSync(path.join(dst, "gone.html"), "<p>gone</p>");
  const diff = diffTrees(src, dst);
  assert.deepEqual(diff.changed, ["a.html"]);
  assert.deepEqual(diff.added, ["b.png"]);
  assert.deepEqual(diff.removed, ["gone.html"]);
  assert.equal(summarize(diff).total, 3);
});
