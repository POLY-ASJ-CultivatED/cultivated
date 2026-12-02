import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validate } from "../lib/validators.mjs";

const write = (p, s) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
};

// 一个「干净」的临时站点：导航齐、链接真、版本统一、JS/CSS 都没病
function fixture() {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "ce-val-"));
  const dir = path.join(project, "site");
  write(
    path.join(dir, "index.html"),
    [
      '<a href="index.html">Home</a>',
      '<a href="evidence.html">Evidence</a>',
      '<a href="artifacts.html">Artifacts</a>',
      '<a class="about-link" href="team.html">About us</a>',
      '<link rel="stylesheet" href="assets/style.css?v=5">',
      '<script src="assets/app.js?v=5"></script>'
    ].join("\n")
  );
  for (const p of ["evidence.html", "artifacts.html", "team.html"]) {
    write(path.join(dir, p), '<link rel="stylesheet" href="assets/style.css?v=5">');
  }
  write(path.join(dir, "assets", "style.css"), "body { color: #333; }\n");
  write(path.join(dir, "assets", "app.js"), "export const a = 1;\n");
  return { project, dir, cleanup: () => fs.rmSync(project, { recursive: true, force: true }) };
}

const names = (problems) => problems.map((p) => p.split("：")[0]);

test("干净的站点一条问题都没有", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  assert.deepEqual(validate(f.dir, { project: f.project }), []);
});

test("全站版本号不一致会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.dir, "team.html"), '<link rel="stylesheet" href="assets/style.css?v=6">');
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["versionsAgree"]);
  assert.match(problems[0], /版本号不一致/);
});

test("引用了不存在的文件会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  fs.appendFileSync(path.join(f.dir, "evidence.html"), '\n<a href="nope.html">dead</a>');
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["localLinksExist"]);
  assert.match(problems[0], /nope\.html/);
});

test("带 <base> 的子目录页面按 base 语义解析链接", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  const sub = path.join(f.dir, "audit");
  write(
    path.join(sub, "report.html"),
    ['<base href="../">', '<link rel="stylesheet" href="assets/style.css?v=5">'].join("\n")
  );
  assert.deepEqual(validate(f.dir, { project: f.project }), []);
});

test("资源 JS 语法错误会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.dir, "assets", "app.js"), "function (\n");
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["jsParses"]);
});

test("CSS 括号不配平会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.dir, "assets", "style.css"), "body {\n");
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["cssBalanced"]);
});

test("还写着 Cloudflare Pages 会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  fs.appendFileSync(path.join(f.dir, "team.html"), "\n<p>Deployed on Cloudflare Pages</p>");
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["noStaleClaim"]);
});

test("导航缺页会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  const idx = path.join(f.dir, "index.html");
  fs.writeFileSync(idx, fs.readFileSync(idx, "utf8").replace('href="evidence.html"', 'href="index.html"'));
  const problems = validate(f.dir, { project: f.project });
  assert.ok(names(problems).includes("navComplete"));
  assert.match(problems.find((p) => p.startsWith("navComplete")), /缺少 evidence\.html/);
});

test("页脚不与 _partials 同源会被拦下（用假项目目录验证接线）", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.project, "site", "_partials", "footer.html"), "<footer>x</footer>");
  // 假项目里没有 tools/sync-footer.mjs，子进程必然失败 → 校验器应把它当问题报出来
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["footerSynced"]);
});
