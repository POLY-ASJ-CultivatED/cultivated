#!/usr/bin/env node
/**
 * 三份演示稿的「画面有没有变」检测。
 *
 * 改配色、换字体、收 token 之后，最怕的是页面悄悄变了样。
 * 这个命令重新渲染，再和上次确认过的基准逐字节比；不一样就退出 1。
 *
 *   node tools/verify-decks.mjs            # 全部三份
 *   node tools/verify-decks.mjs en zh      # 只验主稿
 *   node tools/verify-decks.mjs --accept   # 确认没问题后更新基准
 *
 * 基准只存哈希（tools/.deck-baseline.json），不往仓库里塞图片。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.join(HERE, "..");
const BASELINE = path.join(HERE, ".deck-baseline.json");

const TARGETS = {
  en: {
    label: "英文主稿",
    cwd: REPO,
    cmd: ["python3", "deck_en.py"],
    dir: "/root/workspace/asj/out_en",
    match: /^s\d+\.png$/
  },
  zh: {
    label: "中文主稿",
    cwd: "/root/workspace/asj",
    cmd: ["python3", "render.py"],
    dir: "/root/workspace/asj/out",
    match: /^s\d+\.png$/
  },
  paper: {
    label: "再生纸稿",
    cwd: path.join(REPO, "paper-deck"),
    cmd: [["python3", "build_deck.py", "en"], ["python3", "build_deck.py", "zh"]],
    dir: path.join(REPO, "paper-deck", "out"),
    match: /pdf\d+\.jpg$/,
    recursive: true
  }
};

const argv = process.argv.slice(2);
const accept = argv.includes("--accept");
const names = argv.filter((a) => !a.startsWith("--"));
const picked = names.length ? names : Object.keys(TARGETS);

for (const n of picked) {
  if (!TARGETS[n]) {
    console.error("不认识的稿子：" + n + "（可选：" + Object.keys(TARGETS).join(" / ") + "）");
    process.exit(2);
  }
}

function run(cmds, cwd) {
  for (const cmd of cmds) {
    const r = spawnSync(cmd[0], cmd.slice(1), { cwd, encoding: "utf8", stdio: "pipe" });
    if (r.status !== 0) {
      console.error("✗ 渲染失败：" + cmd.join(" ") + "\n" + (r.stderr || r.stdout || "").slice(-800));
      process.exit(1);
    }
  }
}

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) walk(abs, base, out);
    else if (e.isFile()) out.push(path.relative(base, abs).split(path.sep).join("/"));
  }
  return out;
}

function collect(t) {
  if (!fs.existsSync(t.dir)) return {};
  const files = t.recursive ? walk(t.dir) : fs.readdirSync(t.dir);
  const out = {};
  for (const f of files) {
    const name = t.recursive ? f : path.basename(f);
    if (!t.match.test(name)) continue;
    out[name] = crypto.createHash("sha256").update(fs.readFileSync(path.join(t.dir, f))).digest("hex");
  }
  return out;
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, "utf8")) : {};
const fresh = {};
let problems = 0;

for (const name of picked) {
  const t = TARGETS[name];
  console.log("● " + t.label + "：渲染中…");
  run(Array.isArray(t.cmd[0]) ? t.cmd : [t.cmd], t.cwd);
  const now = collect(t);
  const files = Object.keys(now).sort();
  if (!files.length) {
    console.error("✗ " + t.label + " 没有产出图片，检查渲染脚本");
    process.exit(1);
  }
  const prev = baseline[name] || {};
  const changed = files.filter((f) => prev[f] && prev[f] !== now[f]);
  const added = files.filter((f) => !prev[f]);
  const removed = Object.keys(prev).filter((f) => !(f in now));

  if (!Object.keys(prev).length) {
    console.log("  （首次，建立基准）" + files.length + " 张");
  } else if (changed.length || added.length || removed.length) {
    problems++;
    const bits = [];
    if (changed.length) bits.push("变了 " + changed.length + " 张：" + changed.slice(0, 6).join("、"));
    if (added.length) bits.push("新增 " + added.length + " 张");
    if (removed.length) bits.push("少了 " + removed.length + " 张");
    console.log((accept ? "  更新基准： " : "  ✗ ") + bits.join("；"));
  } else {
    console.log("  ✓ " + files.length + " 张与基准一致");
  }
  fresh[name] = now;
}

const merged = accept ? { ...baseline, ...fresh } : baseline;
if (accept) {
  fs.writeFileSync(BASELINE, JSON.stringify(merged, null, 2) + "\n");
  console.log("\n✓ 基准已更新：" + path.relative(REPO, BASELINE));
  process.exit(0);
}

if (problems) {
  console.log("\n画面有变化。确认是想要的效果后：node tools/verify-decks.mjs --accept");
  process.exit(1);
}
console.log("\n✓ 三份稿子的画面都没变");
