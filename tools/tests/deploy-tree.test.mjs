import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { materializeTree } from "../lib/deploy-tree.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ce-tree-"));
const write = (p, s) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, s);
};
const stagingLeft = (dir) => fs.readdirSync(dir).filter((n) => n.startsWith(".ce-stage-"));
const backupsLeft = (dir) => fs.readdirSync(dir).filter((n) => n.includes(".old-"));

test("目标目录不存在时直接搭起来，filter 生效", (t) => {
  const parent = tmp();
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const source = path.join(parent, "site");
  write(path.join(source, "index.html"), "<html>");
  write(path.join(source, "assets", "style.css"), "body{}");
  write(path.join(source, "_partials", "footer.html"), "不该上线");
  const dest = path.join(parent, "publish");

  const r = materializeTree({
    source,
    dest,
    filter: (p) => !p.includes("_partials")
  });

  assert.equal(r.swapped, true);
  assert.equal(fs.readFileSync(path.join(dest, "index.html"), "utf8"), "<html>");
  assert.ok(fs.existsSync(path.join(dest, "assets", "style.css")));
  assert.equal(fs.existsSync(path.join(dest, "_partials")), false);
  assert.deepEqual(stagingLeft(parent), []);
});

test("已有目录：新树整体替换，.git 与上传素材保住，旧文件消失", (t) => {
  const parent = tmp();
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const source = path.join(parent, "site");
  write(path.join(source, "new.html"), "new");
  const dest = path.join(parent, "publish");
  write(path.join(dest, ".git", "config"), "[core]");
  write(path.join(dest, "old.html"), "old");
  write(path.join(dest, "uploads", "index.json"), '{"items":[]}');

  materializeTree({
    source,
    dest,
    prepare: (stage) => {
      fs.cpSync(path.join(dest, "uploads"), path.join(stage, "uploads"), { recursive: true });
    },
    afterSwap: (d) => write(path.join(d, ".github", "check.yml"), "name: check")
  });

  assert.equal(fs.readFileSync(path.join(dest, ".git", "config"), "utf8"), "[core]");
  assert.equal(fs.readFileSync(path.join(dest, "new.html"), "utf8"), "new");
  assert.equal(fs.readFileSync(path.join(dest, "uploads", "index.json"), "utf8"), '{"items":[]}');
  assert.equal(fs.existsSync(path.join(dest, "old.html")), false);
  assert.ok(fs.existsSync(path.join(dest, ".github", "check.yml")));
  assert.deepEqual(backupsLeft(parent), []);
  assert.deepEqual(stagingLeft(parent), []);
});

test("搭新树的中途出错：目标目录原样保留，不留下半成品", (t) => {
  const parent = tmp();
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const source = path.join(parent, "site");
  write(path.join(source, "new.html"), "new");
  const dest = path.join(parent, "publish");
  write(path.join(dest, "old.html"), "old");
  write(path.join(dest, ".git", "config"), "[core]");

  assert.throws(
    () =>
      materializeTree({
        source,
        dest,
        prepare: () => {
          throw new Error("有人上传目录读不了");
        }
      }),
    /读不了/
  );

  assert.equal(fs.readFileSync(path.join(dest, "old.html"), "utf8"), "old");
  assert.equal(fs.readFileSync(path.join(dest, ".git", "config"), "utf8"), "[core]");
  assert.deepEqual(stagingLeft(parent), []);
  assert.deepEqual(backupsLeft(parent), []);
});
