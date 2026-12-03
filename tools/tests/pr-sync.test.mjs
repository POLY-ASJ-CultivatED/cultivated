import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "pr-sync.mjs");

// 提交钩子里会带 GIT_DIR / GIT_INDEX_FILE 等变量，临时仓库不能继承，否则自己的 git
// 命令会指到父仓库的 index 上（曾导致 hook 里必挂、单独跑却通过）。
const CLEAN_ENV = { ...process.env };
for (const key of Object.keys(CLEAN_ENV)) if (key.startsWith("GIT_")) delete CLEAN_ENV[key];

function sh(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env: CLEAN_ENV });
  if (r.status !== 0) throw new Error(cmd + " " + args.join(" ") + " 失败：\n" + (r.stderr || r.stdout));
  return (r.stdout || "").trim();
}

function git(cwd, args) {
  return sh("git", args, cwd);
}

function commit(cwd, msg) {
  git(cwd, ["add", "-A"]);
  git(cwd, ["-c", "user.name=test", "-c", "user.email=test@test", "commit", "-q", "-m", msg]);
}

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "prsync-"));
  const bare = path.join(root, "origin.git");
  const seed = path.join(root, "seed");
  const wt = path.join(root, "session");
  git(root, ["init", "-q", "--bare", bare]);
  fs.mkdirSync(seed);
  git(seed, ["init", "-q"]);
  git(seed, ["config", "user.name", "test"]);
  git(seed, ["config", "user.email", "test@test"]);
  fs.writeFileSync(path.join(seed, "a.txt"), "a1\n");
  fs.writeFileSync(path.join(seed, "b.txt"), "b1\n");
  commit(seed, "base");
  git(seed, ["remote", "add", "origin", bare]);
  git(seed, ["push", "-q", "origin", "HEAD:source"]);
  git(root, ["clone", "-q", bare, wt]);
  git(wt, ["config", "user.name", "test"]);
  git(wt, ["config", "user.email", "test@test"]);
  git(wt, ["checkout", "-q", "-b", "session/x", "origin/source"]);
  return { root, bare, seed, wt };
}

function upstreamCommit(seed, file, text) {
  fs.writeFileSync(path.join(seed, file), text);
  commit(seed, "upstream: " + file);
  git(seed, ["push", "-q", "origin", "HEAD:source"]);
}

function sync(wt, extra = []) {
  return spawnSync(process.execPath, [SCRIPT, ...extra], { cwd: wt, encoding: "utf8", env: CLEAN_ENV });
}

test("两边改不同文件：自动重放到最新主干，PR 只含本会话改动", () => {
  const { wt, seed } = setup();
  fs.writeFileSync(path.join(wt, "a.txt"), "a2\n");
  commit(wt, "session: a");
  upstreamCommit(seed, "b.txt", "b2\n");

  const r = sync(wt);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(path.join(wt, "a.txt"), "utf8"), "a2\n");
  assert.equal(fs.readFileSync(path.join(wt, "b.txt"), "utf8"), "b2\n");
  const head = git(wt, ["rev-parse", "HEAD"]);
  assert.equal(git(wt, ["rev-parse", "origin/session/x"]), head);
  // 只重放了本会话的改动：这次提交相对主干只动了 a.txt
  assert.deepEqual(
    git(wt, ["diff", "--name-only", "origin/source..HEAD"]).split("\n").filter(Boolean),
    ["a.txt"]
  );
});

test("两边改同一个文件：停下来报告，不改分支也不留临时工作树", () => {
  const { wt, seed } = setup();
  fs.writeFileSync(path.join(wt, "a.txt"), "a-from-session\n");
  commit(wt, "session: a");
  git(wt, ["push", "-q", "origin", "HEAD:refs/heads/session/x"]);
  upstreamCommit(seed, "a.txt", "a-from-upstream\n");
  const before = git(wt, ["rev-parse", "HEAD"]);
  const remoteBefore = git(wt, ["rev-parse", "origin/session/x"]);

  const r = sync(wt);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /两边都改过/);
  assert.equal(git(wt, ["rev-parse", "HEAD"]), before);
  assert.equal(git(wt, ["rev-parse", "origin/session/x"]), remoteBefore);
  assert.equal(git(wt, ["worktree", "list"]).split("\n").length, 1);
});

test("干跑只报会冲突的文件，不写任何东西", () => {
  const { wt, seed } = setup();
  fs.writeFileSync(path.join(wt, "a.txt"), "a2\n");
  commit(wt, "session: a");
  upstreamCommit(seed, "a.txt", "a-up\n");
  const before = git(wt, ["rev-parse", "HEAD"]);

  const r = sync(wt, ["--dry-run"]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /两边都改过/);
  assert.equal(git(wt, ["rev-parse", "HEAD"]), before);
});

test("主干没动时直接退出 0", () => {
  const { wt } = setup();
  fs.writeFileSync(path.join(wt, "a.txt"), "a2\n");
  commit(wt, "session: a");
  const r = sync(wt);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /主干没动过/);
});

test("工作区不干净时拒绝执行", () => {
  const { wt } = setup();
  fs.writeFileSync(path.join(wt, "a.txt"), "脏的\n");
  const r = sync(wt);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /未提交/);
});
