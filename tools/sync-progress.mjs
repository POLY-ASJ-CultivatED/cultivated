import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const PROJECT = "/sdcard/CultivatED";
const DEST = path.join(PROJECT, "progress-repo");
const MSG = process.argv[2] || "sync: 归档更新";

const SKIP_DIR = new Set(["node_modules", "__pycache__", ".git", ".github", ".wrangler", ".netlify", ".cache"]);
// 归档只镜像代码与文档：素材、成片、生成物、依赖都在别处有源，不进归档（2026-12 瘦身）
const SKIP_REL = ["site/files", "视频素材", "paper-deck", "deck_teaser", "netlify/node_modules"];
const SKIP_EXT = new Set([".pyc", ".zip", ".log", ".tmp", ".swp", ".pptx", ".pdf", ".xlsx", ".jpg", ".jpeg", ".png", ".mp4", ".webm", ".woff", ".woff2", ".ttf"]);
const SKIP_NAME = /(^|\/)(\.env|\.DS_Store|.*token.*|.*secret.*|hosts\.yml)$/i;

function skip(rel) {
  if (SKIP_REL.some((p) => rel === p || rel.startsWith(p + "/"))) return true;
  const parts = rel.split("/");
  if (parts.some((p) => SKIP_DIR.has(p))) return true;
  const base = parts[parts.length - 1];
  if (SKIP_EXT.has(path.extname(base).toLowerCase())) return true;
  if (SKIP_NAME.test(base)) return true;
  return false;
}

function walk(src, dst, prefix) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src)) {
    const rel = prefix ? prefix + "/" + e : e;
    if (skip(rel)) continue;
    const s = path.join(src, e);
    const d = path.join(dst, e);
    const st = fs.statSync(s);
    if (st.isDirectory()) walk(s, d, rel);
    else if (st.isFile()) fs.copyFileSync(s, d);
  }
}

fs.mkdirSync(DEST, { recursive: true });

// 与远端对齐：私有仓库的 progress.yml 会定时自动提交，本地不先重置就永远推不上去
function rawGit(args){ return spawnSync("git", args, { cwd: DEST, encoding: "utf8" }); }
if (fs.existsSync(path.join(DEST, ".git"))) {
  rawGit(["fetch", "origin", "--prune"]);
  if (rawGit(["rev-parse", "--verify", "origin/main"]).status === 0) {
    const rs = rawGit(["reset", "--hard", "origin/main"]);
    console.log(rs.status === 0 ? "… 已与远端对齐" : "… 对齐失败：" + (rs.stderr || ""));
  }
}
for (const e of fs.readdirSync(DEST)) {
  if ([".git", "reports", ".github"].includes(e)) continue;
  fs.rmSync(path.join(DEST, e), { recursive: true, force: true });
}
for (const e of fs.readdirSync(PROJECT)) {
  if (e === "progress-repo" || skip(e)) continue;
  const s = path.join(PROJECT, e), d = path.join(DEST, e);
  const st = fs.statSync(s);
  if (st.isDirectory()) walk(s, d, e);
  else if (st.isFile()) fs.copyFileSync(s, d);
}

const wfDir = path.join(DEST, ".github", "workflows");
fs.mkdirSync(wfDir, { recursive: true });
// 归档仓库只保留自己的定时任务，别的 workflow 在这里跑不通
for (const e of fs.readdirSync(wfDir)) {
  if (e !== "progress.yml") fs.rmSync(path.join(wfDir, e), { recursive: true, force: true });
}
fs.writeFileSync(path.join(wfDir, "progress.yml"), [
  "name: progress-sync",
  "on:",
  "  schedule:",
  "    - cron: '0 16 * * *'",
  "  workflow_dispatch:",
  "permissions:",
  "  contents: write",
  "concurrency:",
  "  group: progress-sync",
  "  cancel-in-progress: false",
  "jobs:",
  "  sync:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      - uses: actions/checkout@v4",
  "        with: { fetch-depth: 0 }",
  "      - uses: actions/setup-python@v5",
  "        with: { python-version: '3.11' }",
  "      - name: 生成进度与变更日志",
  "        run: python3 tools/gen_progress.py",
  "      - name: 提交",
  "        run: |",
  '          git config user.name "ce-bot"',
  '          git config user.email "bot@users.noreply.github.com"',
  "          git add progress.md CHANGELOG.md",
  "          if git diff --cached --quiet; then",
  '            echo "没有变化"',
  "          else",
  '            git commit -m "chore: 自动更新进度与变更日志"',
  "            git push",
  "          fi"
].join("\n") + "\n");

// 每次同步都重新生成进度与变更日志（清理时它们会被删掉）
const gen = spawnSync("python3", [path.join(DEST, "tools", "gen_progress.py")], {
  cwd: DEST, encoding: "utf8"
});
if (gen.status !== 0) console.log("生成进度文件失败：" + (gen.stderr || ""));

function git(args) {
  return spawnSync("git", args, { cwd: DEST, encoding: "utf8" });
}
git(["add", "-A"]);
const st = git(["status", "--porcelain"]).stdout.trim();
if (!st) { console.log("归档无改动"); process.exit(0); }
const c = git(["commit", "-q", "-m", MSG]);
if (c.status !== 0) { console.log("归档提交失败：" + (c.stderr || "")); process.exit(1); }

// 提交后再生成一次并 amend：让 progress.md 里记的「最新提交」就是这次提交本身，而不是慢一拍
{
  const regen = spawnSync("python3", [path.join(DEST, "tools", "gen_progress.py")], { cwd: DEST, encoding: "utf8" });
  if (regen.status === 0 && git(["status", "--porcelain"]).stdout.trim()) {
    git(["add", "-A"]);
    git(["commit", "--amend", "--no-edit", "-q"]);
  }
}
for (let i = 1; i <= 4; i++) {
  const r = git(["push", "origin", "main"]);
  if (r.status === 0) { console.log("归档已推送：" + MSG); process.exit(0); }
  console.log("… 归档推送第 " + i + " 次失败：" + (r.stderr || r.stdout || "").split("\n").filter(Boolean).slice(0,3).join(" / "));
  git(["pull", "--rebase", "-X", "ours", "origin", "main"]);
  spawnSync("sleep", ["8"]);
}
console.log("归档推送失败（重试 4 次）");
process.exit(1);
