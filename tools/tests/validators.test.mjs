import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validate } from "../lib/validators.mjs";
import { stampVersion } from "../lib/site-model.mjs";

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
      '<a href="./">Home</a>',
      '<a href="paper-trail">Paper trail</a>',
      '<a href="artifacts">Artifacts</a>',
      '<a class="about-link" href="team">About us</a>',
      '<link rel="stylesheet" href="assets/style.css">',
      '<script src="assets/app.js"></script>'
    ].join("\n")
  );
  for (const p of ["paper-trail.html", "artifacts.html", "team.html"]) {
    write(path.join(dir, p), '<link rel="stylesheet" href="assets/style.css">');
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

test("源码不带版本号也算干净（版本只在部署副本上盖）", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  assert.deepEqual(validate(f.dir, { project: f.project }), []);
});

test("部署副本：必须带且只带本次发布的版本号", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());

  // 还没盖章 → 拦下
  let problems = validate(f.dir, { project: f.project, requireVersion: 162 });
  assert.deepEqual(names(problems), ["versionsAgree"]);
  assert.match(problems[0], /盖章没生效/);

  // 盖成 162 → 通过
  stampVersion(f.dir, 162);
  assert.deepEqual(validate(f.dir, { project: f.project, requireVersion: 162 }), []);

  // 要求别的号 → 拦下
  problems = validate(f.dir, { project: f.project, requireVersion: 161 });
  assert.match(problems[0], /应为 v161/);
});

test("引用了不存在的文件会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  fs.appendFileSync(path.join(f.dir, "paper-trail.html"), '\n<a href="nope.html">dead</a>');
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["localLinksExist"]);
  assert.match(problems[0], /nope\.html/);
});

test("数据文件里指向不存在页面的链接会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(
    path.join(f.dir, "assets", "missions-data.js"),
    'window.CE = { missionDetail: { l3: { links: [{ href: "story-our-climate", label: "k1164" }] } } };\n'
  );
  const problems = validate(f.dir, { project: f.project });
  const hit = problems.find((p) => p.startsWith("dataLinksExist"));
  assert.ok(hit, "应报 dataLinksExist，实际：" + problems.join(" | "));
  assert.match(hit, /story-our-climate/);
});

test("带 <base> 的子目录页面按 base 语义解析链接", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  const sub = path.join(f.dir, "audit");
  write(
    path.join(sub, "report.html"),
    ['<base href="../">', '<link rel="stylesheet" href="assets/style.css">'].join("\n")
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
  fs.writeFileSync(idx, fs.readFileSync(idx, "utf8").replace('href="paper-trail"', 'href="./"'));
  const problems = validate(f.dir, { project: f.project });
  assert.ok(names(problems).includes("navComplete"));
  assert.match(problems.find((p) => p.startsWith("navComplete")), /缺少 纸迹/);
});

test("页脚/顶栏不与 _partials 同源会被拦下（用假项目目录验证接线）", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.project, "site", "_partials", "footer.html"), "<footer>x</footer>");
  // 假项目里没有 tools/sync-footer.mjs，子进程必然失败 → 校验器应把它当问题报出来
  const problems = validate(f.dir, { project: f.project });
  assert.deepEqual(names(problems), ["partialsSynced"]);
});

test("任务详情缺一段会被拦下（四段结构）", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(
    path.join(f.dir, "assets", "missions-data.js"),
    'window.CE = window.CE || {};\nwindow.CE.missionDetail = {"l3":{"handbook":{"en":"a","zh":"b"},"understanding":"c"}};\n'
  );
  const problems = validate(f.dir, { project: f.project });
  assert.ok(names(problems).includes("missionSectionsComplete"));
  assert.match(problems.find((p) => p.startsWith("missionSectionsComplete")), /03 计划/);
  assert.match(problems.find((p) => p.startsWith("missionSectionsComplete")), /04 成果/);
});

test("任务详情四段齐全时不报错", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(
    path.join(f.dir, "assets", "missions-data.js"),
    'window.CE = window.CE || {};\nwindow.CE.missionDetail = {"l3":{"handbook":{"en":"a","zh":"b"},"understanding":"c","plan":{"text":"d"},"results":{"links":[]}}};\n'
  );
  const problems = validate(f.dir, { project: f.project });
  assert.ok(!names(problems).includes("missionSectionsComplete"));
});

test("数据文件引用了不存在的图会被拦下", (t) => {
  const f = fixture();
  t.after(() => f.cleanup());
  write(path.join(f.dir, "assets", "data.js"), 'window.CE_DATA = { cover: "assets/img/gone.jpg" };\n');
  const problems = validate(f.dir, { project: f.project });
  assert.ok(names(problems).includes("dataRefsExist"));
  assert.match(problems.find((p) => p.startsWith("dataRefsExist")), /gone\.jpg/);
});
