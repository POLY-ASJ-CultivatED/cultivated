#!/usr/bin/env node
/**
 * progress-read.mjs — 私有归档仓库 progress.md 变更探测
 *
 * 用途：每次被触发（每个新对话 / 每轮开始时）跑一次。
 *   远端 progress.md 没变 → 只输出一行 UNCHANGED，几乎零成本（一次 ls-remote）。
 *   变了 → 输出 CHANGED + 最新内容，供助手读取后再干活。
 *
 * 用法：
 *   node tools/progress-read.mjs           # 探测，变了就打印内容
 *   node tools/progress-read.mjs --force   # 忽略缓存，强制重新拉取并打印
 *   node tools/progress-read.mjs --quiet   # 只在变化时输出（适合塞进启动流程）
 *
 * 退出码：0 正常（无论变没变）；2 网络/仓库异常（不等于「没变化」，别当成没事）
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const PROJECT = "/sdcard/CultivatED";
const REPO = path.join(PROJECT, "progress-repo");
const STATE = path.join(PROJECT, "tools", ".progress-seen.json");
const REMOTE = "origin";
const BRANCH = "main";
const FILE = "progress.md";

const argv = new Set(process.argv.slice(2));
const FORCE = argv.has("--force");
const QUIET = argv.has("--quiet");

function say(msg) {
  if (!QUIET) console.log(msg);
}

function git(args, opts = {}) {
  return spawnSync("git", args, {
    cwd: REPO,
    encoding: "utf8",
    timeout: 60000,
    ...opts,
  });
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE, "utf8"));
  } catch {
    return {};
  }
}

function writeState(obj) {
  fs.writeFileSync(STATE, JSON.stringify(obj, null, 2) + "\n");
}

function fail(msg) {
  console.error("PROGRESS_READ_ERROR " + msg);
  process.exit(2);
}

/* 0. 前置检查 */
if (!fs.existsSync(path.join(REPO, ".git"))) fail("归档仓库不存在：" + REPO);

/* 1. 先只问远端 HEAD，成本最低 */
const ls = git(["ls-remote", REMOTE, "refs/heads/" + BRANCH]);
if (ls.status !== 0) fail("无法访问远端（网络？凭据？）：" + (ls.stderr || "").trim().slice(0, 200));
const remoteSha = (ls.stdout || "").trim().split(/\s+/)[0] || "";
if (!remoteSha) fail("远端没有 " + BRANCH + " 分支");

const state = readState();
if (!FORCE && state.sha === remoteSha && state.hash) {
  say("UNCHANGED  progress.md 未变化（远端 " + remoteSha.slice(0, 7) + "）");
  process.exit(0);
}

/* 2. 确实变了，才拉取内容 */
const f = git(["fetch", REMOTE, BRANCH, "--depth", "1"]);
if (f.status !== 0) fail("拉取失败：" + (f.stderr || "").trim().slice(0, 200));

const show = git(["show", "FETCH_HEAD:" + FILE]);
if (show.status !== 0) fail("远端缺少 " + FILE + "：" + (show.stderr || "").trim().slice(0, 200));
const content = show.stdout || "";
const hash = crypto.createHash("sha256").update(content).digest("hex").slice(0, 16);

if (!FORCE && state.hash === hash) {
  writeState({ ...state, sha: remoteSha, hash, checkedAt: new Date().toISOString() });
  say("UNCHANGED  progress.md 内容未变化（提交变过但文件没变）");
  process.exit(0);
}

/* 3. 输出变更与内容 */
const lines = content.split("\n");
const MAX = 120;
console.log("CHANGED  progress.md 已更新");
console.log("  远端提交: " + remoteSha.slice(0, 7) + (state.sha ? "（上次 " + state.sha.slice(0, 7) + "）" : "（首次读取）"));
console.log("  内容指纹: " + hash);
console.log("  行数: " + lines.length + (lines.length > MAX ? "（下面只给前 " + MAX + " 行，完整内容读文件）" : ""));
console.log("---- progress.md 开始 ----");
console.log(lines.slice(0, MAX).join("\n"));
console.log("---- progress.md 结束 ----");

writeState({ sha: remoteSha, hash, checkedAt: new Date().toISOString() });
