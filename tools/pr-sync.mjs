#!/usr/bin/env node
// 工作树要合进 source 时，主干可能已经被别的会话推进过。
// 这个脚本只做一件事：把「本会话改过的东西」重放到最新主干上，主干自己的改动留给主干。
//
//   node tools/pr-sync.mjs            # 落后就同步，不落后就什么都不做
//   node tools/pr-sync.mjs --dry-run  # 只看会动哪些文件，不改任何东西
//
// 和 git merge / rebase 的区别：
//   - merge/rebase 会把主干的新提交卷进你的分支，PR 里就混进了别人的改动；
//   - 这个脚本只取 `merge-base..HEAD` 这一段（也就是你改过的），
//     用 `git apply --3way` 贴到最新主干上，PR 永远只有你自己的改动。
//   - 同一个文件两边都改过时，粘贴会失败：脚本列出文件就停（退出码 2），
//     不自动挑一边——整页重写的仓库里，"没冲突"不代表真没冲突。
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const baseIdx = args.indexOf("--base");
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : "origin/source";

function fail(msg, code = 1) {
  console.error("✗ " + msg);
  process.exit(code);
}

function run(argv, opts = {}) {
  const r = spawnSync("git", argv, { encoding: "utf8", ...opts });
  return { ok: r.status === 0, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() };
}

function must(argv, what, opts = {}) {
  const r = run(argv, opts);
  if (!r.ok) fail(what + "：\n" + (r.err || r.out));
  return r.out;
}

async function main() {
const repo = must(["rev-parse", "--show-toplevel"], "这里不是 git 仓库");
process.chdir(repo);

const branch = must(["rev-parse", "--abbrev-ref", "HEAD"], "读不到当前分支");
if (branch === "source" || branch === "main") {
  fail("别在主干分支上跑这个：先开工作树、在自己的 session 分支里改，再同步。");
}
if (must(["status", "--porcelain"], "读不到工作区状态")) {
  fail("工作区有未提交的改动，先提交再同步（不然重放的时候会漏掉它们）。");
}

must(["fetch", "--no-tags", "origin", BASE.split("/")[1] || "source"], "拉不到远端主干（网络问题？稍后重试）");
const remoteSha = must(["rev-parse", BASE], "远端主干不存在：" + BASE);
const headSha = must(["rev-parse", "HEAD"], "读不到当前提交");
const mergeBase = must(["merge-base", "HEAD", BASE], "找不到和主干的共同祖先");

const changed = must(["diff", "--name-status", mergeBase + "..HEAD"], "算不出本会话的改动")
  .split("\n")
  .filter(Boolean);

if (mergeBase === remoteSha) {
  console.log("✓ 主干没动过，不用同步（" + headSha.slice(0, 7) + "）。");
  process.exit(0);
}
if (headSha === mergeBase) {
  console.log("✓ 本会话还没有提交，没什么可重放的。");
  process.exit(0);
}

console.log(
  "主干在你们分开之后又走了 " +
    must(["rev-list", "--count", mergeBase + ".." + BASE], "算不出主干新提交数") +
    " 个提交（" + mergeBase.slice(0, 7) + " → " + remoteSha.slice(0, 7) + "）。"
);
console.log("本会话改了 " + changed.length + " 个文件：");
for (const line of changed.slice(0, 20)) console.log("  " + line.replace("\t", "  "));
if (changed.length > 20) console.log("  …还有 " + (changed.length - 20) + " 个");

const upstreamChanged = new Set(
  must(["diff", "--name-only", mergeBase + ".." + BASE], "算不出主干改了什么")
    .split("\n")
    .filter(Boolean)
);
const touched = new Set(changed.map((l) => l.split("\t").pop()));
const overlap = [...touched].filter((p) => upstreamChanged.has(p));

if (DRY) {
  if (overlap.length) console.log("\n两边都改过、会被拦下的文件：" + overlap.join("、"));
  else console.log("\n干跑：把这些改动重放到最新主干不会冲突。");
  process.exit(0);
}

const patch = must(["diff", "--binary", mergeBase + "..HEAD"], "生成本会话改动失败") + "\n";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pr-sync-"));
const tree = path.join(tmp, "tree");
let ok = false;
try {
  must(["worktree", "add", "--detach", tree, remoteSha], "建临时工作树失败");
  const applied = run(["apply", "--3way", "--whitespace=nowarn"], { cwd: tree, input: patch });
  if (!applied.ok) {
    console.error("✗ 有文件两边都改过，没法自动重放。这些文件需要人看一眼：");
    for (const p of overlap.length ? overlap : touched) console.error("  - " + p);
    console.error("\n提示：在同一份代码上手工解一次，或把冲突文件拆成小改动再提；脚本不会替你选边。");
    process.exitCode = 2;
    return;
  }
  must(["add", "-A"], "暂存失败", { cwd: tree });
  must(
    ["-c", "user.name=pr-sync", "-c", "user.email=pr-sync@localhost", "commit", "-m", "同步：" + branch + " 的改动重放到最新 " + BASE],
    "提交失败",
    { cwd: tree }
  );
  const newSha = must(["rev-parse", "HEAD"], "读不到新提交", { cwd: tree });
  must(["push", "--force-with-lease", "origin", newSha + ":refs/heads/" + branch], "推送失败", {
    cwd: tree,
  });
  must(["reset", "--hard", newSha], "更新本地分支失败");
  ok = true;
  console.log("\n✓ 已把本会话的改动重放到最新主干上：" + newSha.slice(0, 7));
  console.log("  远端 " + branch + " 已更新，PR 会自动刷新；主干的改动没被卷进来。");
} finally {
  run(["worktree", "remove", "--force", tree], { cwd: repo });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!ok && process.exitCode === undefined) process.exitCode = 1;
}
}

main().catch((e) => {
  console.error("✗ " + (e && e.message ? e.message : e));
  process.exit(1);
});
