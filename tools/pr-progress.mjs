#!/usr/bin/env node
// 每次向主站仓库（cultivated）开 PR，同步一条记录到归档仓库 cultivated-progress：
// 改了什么、失败过什么、学到什么。站点内容有变时另跑 tools/sync-progress.mjs 整树镜像。
//
//   node tools/pr-progress.mjs --pr 3 --failures "…" --lessons "…"
//   node tools/pr-progress.mjs --pr 3 --dry-run
//
// 失败原因/经验教训不传就写「无」；临时 PR 没合并也能记，state 会写进标题行吗？不会——保持干净，只记事实。
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderEntry, upsertLog, LOG_PATH } from "./lib/prlog.mjs";

const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = path.join(PROJECT, "progress-repo");

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const has = (name) => args.includes(name);
const PR = Number(flag("--pr"));
const DRY = has("--dry-run");
const FAILURES = flag("--failures");
const LESSONS = flag("--lessons");

function fail(msg, code = 1) {
  console.error("✗ " + msg);
  process.exit(code);
}

function run(cmd, argv, opts = {}) {
  const r = spawnSync(cmd, argv, { encoding: "utf8", ...opts });
  return { ok: r.status === 0, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() };
}

if (!Number.isInteger(PR) || PR <= 0) fail("用法：node tools/pr-progress.mjs --pr <编号> [--failures …] [--lessons …] [--dry-run]");
if (!fs.existsSync(path.join(ARCHIVE, ".git"))) fail("找不到归档仓库克隆：" + ARCHIVE);

const gh = run("gh", ["pr", "view", String(PR), "--json", "number,title,body,files,url,state,mergedAt"], { cwd: PROJECT });
if (!gh.ok) fail("读不到 PR #" + PR + "（gh 没登录或网络问题）：\n" + gh.err);

let pr;
try {
  pr = JSON.parse(gh.out);
} catch {
  fail("gh 返回的不是 JSON：" + gh.out.slice(0, 200));
}

const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
const entry = renderEntry({
  num: pr.number,
  title: pr.title,
  url: pr.url,
  date,
  files: pr.files || [],
  failures: FAILURES,
  lessons: LESSONS,
  body: pr.body,
});

const logFile = path.join(ARCHIVE, LOG_PATH);
const old = fs.existsSync(logFile) ? fs.readFileSync(logFile, "utf8") : "";
const next = upsertLog(old, entry);

if (DRY) {
  console.log(next);
  console.log("（干跑：没有写归档仓库）");
  process.exit(0);
}

// 和 sync-progress 一样先对齐远端：归档仓库有定时任务会自动提交
run("git", ["fetch", "origin", "--prune"], { cwd: ARCHIVE });
if (run("git", ["rev-parse", "--verify", "origin/main"], { cwd: ARCHIVE }).ok) {
  const rs = run("git", ["reset", "--hard", "origin/main"], { cwd: ARCHIVE });
  if (!rs.ok) fail("归档仓库对齐远端失败：\n" + rs.err);
}

fs.mkdirSync(path.dirname(logFile), { recursive: true });
fs.writeFileSync(logFile, next);

run("git", ["add", LOG_PATH], { cwd: ARCHIVE });
const c = run("git", ["-c", "user.name=pr-progress", "-c", "user.email=pr-progress@localhost", "commit", "-q", "-m", "log: PR #" + PR + " " + pr.title], {
  cwd: ARCHIVE,
});
if (!c.ok) {
  console.log("… 没有内容变化，跳过提交");
  process.exit(0);
}

let pushed = false;
for (let i = 0; i < 3 && !pushed; i++) {
  pushed = run("git", ["push", "origin", "main"], { cwd: ARCHIVE }).ok;
  if (!pushed) run("sleep", ["4"]);
}
if (!pushed) fail("归档仓库推送失败（网络？重跑一次就好）");

console.log("✓ PR #" + PR + " 已写入归档仓库 reports/06-PR-LOG.md 并推送。");
console.log("  https://github.com/ShawnSun-debug/cultivated-progress/blob/main/" + LOG_PATH);
