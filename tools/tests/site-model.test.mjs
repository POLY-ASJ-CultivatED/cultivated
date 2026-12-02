import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  pages,
  stampVersion,
  versionOf,
  readVersion,
  writeVersion,
  orphanAssets,
  findTree,
  isLocalOnly
} from "../lib/site-model.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ce-model-"));
const write = (p, s) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
};

test("扫描页面：跳过上传/资源/模板目录，子目录也算", (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  write(path.join(dir, "index.html"), "x");
  write(path.join(dir, "audit", "report.html"), "x");
  write(path.join(dir, "uploads", "old.html"), "x");
  write(path.join(dir, "_partials", "footer.html"), "x");
  write(path.join(dir, "assets", "a.css"), "x");
  assert.deepEqual(pages(dir), ["audit/report.html", "index.html"]);
  assert.deepEqual(pages(path.join(dir, "不存在")), []);
});

test("盖章：给本地 css/js 追加版本号，外链和图片不动", (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  write(
    path.join(dir, "a.html"),
    '<link href="style.css"><img src="logo.png"><a href="https://cdn.x/y.css">外链</a>'
  );
  write(path.join(dir, "b.html"), '<script src="app.js?v=3"></script>');
  const touched = stampVersion(dir, 7);
  assert.equal(touched, 2);
  assert.equal(
    fs.readFileSync(path.join(dir, "a.html"), "utf8"),
    '<link href="style.css?v=7"><img src="logo.png"><a href="https://cdn.x/y.css">外链</a>'
  );
  assert.equal(fs.readFileSync(path.join(dir, "b.html"), "utf8"), '<script src="app.js?v=7"></script>');
});

test("读版本：收集全站出现过的版本号", (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  write(path.join(dir, "a.html"), '?v=3 ?v=5');
  write(path.join(dir, "b.html"), "?v=3");
  assert.deepEqual(versionOf(dir).sort(), ["3", "5"]);
});

test("版本计数器：文件不存在当 0，写入能读回", (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const f = path.join(dir, ".build-number");
  assert.equal(readVersion(f), 0);
  writeVersion(f, 160);
  assert.equal(readVersion(f), 160);
});

test("孤儿资源：没被任何页面提到的 assets 文件", (t) => {
  const dir = tmp();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  write(path.join(dir, "index.html"), '<link href="assets/used.css">');
  write(path.join(dir, "assets", "used.css"), "body{}");
  write(path.join(dir, "assets", "ghost.png"), "png");
  assert.deepEqual(orphanAssets(dir), ["assets/ghost.png"]);
});

test("找树：优先源目录，其次当前目录，都没有就返回 null", (t) => {
  const root = tmp();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = path.join(root, "site");
  const cwd = path.join(root, "deploy");
  fs.mkdirSync(cwd, { recursive: true });
  assert.equal(findTree({ source, cwd }), null);
  write(path.join(cwd, "index.html"), "x");
  assert.equal(findTree({ source, cwd }), cwd);
  write(path.join(source, "index.html"), "x");
  assert.equal(findTree({ source, cwd }), source);
});

test("没人引用的本地素材清单目前为空", () => {
  assert.equal(isLocalOnly("uploads/x.png"), false);
});
