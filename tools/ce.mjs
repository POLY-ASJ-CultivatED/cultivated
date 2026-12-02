#!/usr/bin/env node
/**
 * CultivatED site tool — one entry, four verbs.
 *
 *   node tools/ce.mjs build          版本号 +1，写进所有 HTML 的资源引用
 *   node tools/ce.mjs check          版本一致 / 链接存在 / JS 语法 / CSS 配平 / 违禁文案
 *   node tools/ce.mjs deploy [msg]   build → check → 拷贝到部署树 → 提交 → 推送（带重试）→ 线上验证
 *   node tools/ce.mjs shoot          出 390 / 1440 截图（需要 playwright，没有就提示）
 *
 * 接口只有这四个动词和退出码（0 通过，非 0 失败）。
 * 内部实现：版本盖章、若干校验器、发布器、截图器，都可以随便换，调用方不需要知道。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const PROJECT = path.resolve(HERE, "..");
const SOURCE = path.join(PROJECT, "site");
const PUBLISH = "/root/workspace/cultivated-site";
const LIVE = "https://poly-asj-cultivated.github.io/cultivated";
const LOCAL = "http://127.0.0.1:8899/site";
const BUILD_FILE = path.join(HERE, ".build-number");
// 页面名单改成自动扫描：site 下所有 .html（含 artifacts/ 等子目录）都算一页。
// 2026-12-02 踩过坑——手写名单只登记 7 个，artifacts/ 子页和漏登记的根页面没盖章，
// 全站资源版本号一度新旧混杂（149 和 150 并存）。
const PAGE_SKIP = ["uploads", "files", "node_modules", ".git", "assets", "_partials"];
function pages(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!PAGE_SKIP.includes(e.name)) walk(p);
      } else if (e.name.endsWith(".html")) {
        out.push(path.relative(dir, p).split(path.sep).join("/"));
      }
    }
  })(dir);
  return out.sort();
}
// 只存在本机、永远不随站点上线的素材（整棵拷贝会误公开，2026-11-30 实测踩到）
const LOCAL_ONLY = [
  "assets/pdfjs/build/pdf.worker.mjs",                      // 旧版 pdf.js worker，已被 lib/ 替代
  "files/videos",                                           // 拍摄素材 mp4，不进公开仓库
  "files/OurWorld-MainMission-Progress-and-Evidence-2026.11.22.pptx",
  "files/OurWorld-主任务-进度与成果构想-2026.11.22.pdf",
  "files/OurWorld-主任务-进度与成果构想-2026.11.22.pptx"
];
function isLocalOnly(rel) {
  return LOCAL_ONLY.some((p) => rel === p || rel.startsWith(p + "/"));
}

/* ------------------------------------------------------------------ */
/* 并发锁与运行日志                                                     */
/* ------------------------------------------------------------------ */
const LOCK_FILE = path.join(HERE, ".deploy.lock");
const LOG_FILE = path.join(HERE, ".deploy.log");

// 两个会话同时 deploy 会互相踩（往同一棵部署树写文件、抢 git 索引），2026-11 真实踩到过
function acquireLock() {
  if (fs.existsSync(LOCK_FILE)) {
    const raw = fs.readFileSync(LOCK_FILE, "utf8").trim();
    const [pidRaw, atRaw] = raw.split(/\s+/);
    const pid = Number(pidRaw);
    const age = Date.now() - Number(atRaw || 0);
    let alive = false;
    try {
      if (pid > 0 && pid !== process.pid) {
        process.kill(pid, 0);
        alive = true;
      }
    } catch {
      alive = false;
    }
    if (alive && age < 2 * 60 * 60 * 1000) {
      fail("另一个部署正在跑（PID " + pid + "）：等它结束，或确认它已经没了再删掉 " + LOCK_FILE);
    }
    console.log("… 接管过期锁（PID " + pid + " 已不在）");
  }
  fs.writeFileSync(LOCK_FILE, process.pid + " " + Date.now());
}

function releaseLock() {
  try {
    if (!fs.existsSync(LOCK_FILE)) return;
    const pid = Number(fs.readFileSync(LOCK_FILE, "utf8").trim().split(/\s+/)[0]);
    if (pid === process.pid) fs.rmSync(LOCK_FILE, { force: true });
  } catch {
    /* 锁清不掉不影响结果 */
  }
}
process.on("exit", releaseLock);

// 输出同时落盘：出问题时能回看，不用再靠手动重定向
function startLog() {
  try {
    if (fs.existsSync(LOG_FILE) && fs.statSync(LOG_FILE).size > 512 * 1024) {
      fs.renameSync(LOG_FILE, LOG_FILE + ".1");
    }
    const stream = fs.createWriteStream(LOG_FILE, { flags: "a" });
    const stamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);
    const wrap = (fn) => (...args) => {
      try {
        stream.write(stamp() + "  " + args.map((a) => String(a)).join(" ") + "\n");
      } catch {
        /* 写不进日志也不能影响部署 */
      }
      return fn(...args);
    };
    console.log = wrap(console.log.bind(console));
    console.error = wrap(console.error.bind(console));
    console.log("===== ce.mjs " + process.argv.slice(2).join(" ") + " =====");
  } catch {
    /* 日志系统失败静默降级 */
  }
}

/* ------------------------------------------------------------------ */
/* 树定位：同一个工具既能跑源目录，也能跑部署仓库                          */
/* ------------------------------------------------------------------ */
function tree() {
  if (fs.existsSync(path.join(SOURCE, "index.html"))) return SOURCE;
  if (fs.existsSync(path.join(process.cwd(), "index.html"))) return process.cwd();
  fail("找不到站点目录（既没有 site/index.html，当前目录也没有 index.html）");
}

function fail(msg) {
  console.error("✗ " + msg);
  process.exit(1);
}

function ok(msg) {
  console.log("✓ " + msg);
}

/* ------------------------------------------------------------------ */
/* 版本盖章                                                            */
/* ------------------------------------------------------------------ */
function readVersion() {
  try {
    return parseInt(fs.readFileSync(BUILD_FILE, "utf8").trim(), 10) || 0;
  } catch {
    return 0;
  }
}

function writeVersion(n) {
  fs.writeFileSync(BUILD_FILE, String(n));
}

function stampVersion(dir, n) {
  let touched = 0;
  for (const page of pages(dir)) {
    const file = path.join(dir, page);
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, "utf8");
    const after = before.replace(/(\?v=)\d+/g, "$1" + n);
    if (after !== before) {
      fs.writeFileSync(file, after);
      touched++;
    }
  }
  return touched;
}

// 构建/部署前先把全站页脚刷成 site/_partials/footer.html 的版本
function syncFooter() {
  const r = spawnSync(process.execPath, [path.join(PROJECT, "tools", "sync-footer.mjs")], {
    cwd: PROJECT,
    encoding: "utf8"
  });
  if (r.status !== 0) fail("页脚同步失败：\n" + (r.stderr || r.stdout || ""));
  const first = (r.stdout || "").trim().split("\n")[0];
  if (first) console.log("  " + first);
}

function versionOf(dir) {
  const found = new Set();
  for (const page of pages(dir)) {
    const file = path.join(dir, page);
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, "utf8");
    for (const m of html.matchAll(/\?v=(\d+)/g)) found.add(m[1]);
  }
  return [...found];
}

/* ------------------------------------------------------------------ */
/* 校验器集合（check 只是把它们跑一遍）                                   */
/* ------------------------------------------------------------------ */
const validators = [
  function versionsAgree(dir) {
    const vs = versionOf(dir);
    if (vs.length === 0) return "页面里没有 ?v= 版本号（不需要就当通过）";
    if (vs.length > 1) return "版本号不一致：" + vs.join(" / ") + "（先跑 build）";
    return null;
  },

  function localLinksExist(dir) {
    const missing = [];
    // 子目录页面（artifacts/ 等）以前从没被扫过，坏链一直活着：这里按 pages() 全量走
    for (const page of pages(dir)) {
      const file = path.join(dir, page);
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, "utf8");
      // 带 <base href="../"> 的页面，base 先相对页面目录求解，再拼链接（不能直接 base+ref）
      const baseM = html.match(/<base\s[^>]*href="([^"]*)"/i);
      const base = baseM ? baseM[1] : "";
      const pageDir = path.posix.dirname(page) === "." ? "" : path.posix.dirname(page);
      const baseDir = base ? path.posix.normalize(path.posix.join(pageDir || ".", base)) : pageDir;
      for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const ref = m[1];
        if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(ref)) continue;
        const clean = ref.split("?")[0].split("#")[0];
        if (!clean) continue;
        const target = path.posix.normalize(path.posix.join(baseDir || ".", clean));
        if (!fs.existsSync(path.join(dir, target))) missing.push(page + " → " + ref);
      }
    }
    return missing.length ? "引用了不存在的文件：\n    " + missing.slice(0, 8).join("\n    ") : null;
  },

  function jsParses(dir) {
    const assets = path.join(dir, "assets");
    if (!fs.existsSync(assets)) return null;
    for (const f of fs.readdirSync(assets).filter((f) => f.endsWith(".js"))) {
      const r = spawnSync(process.execPath, ["--check", path.join(assets, f)], { encoding: "utf8" });
      if (r.status !== 0) return f + " 语法错误：" + (r.stderr || "").split("\n").slice(0, 3).join(" ");
    }
    return null;
  },

  function cssBalanced(dir) {
    const file = path.join(dir, "assets", "style.css");
    if (!fs.existsSync(file)) return null;
    const css = fs.readFileSync(file, "utf8");
    let depth = 0;
    for (const ch of css) {
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      if (depth < 0) return "style.css 多了一个 }";
    }
    if (depth !== 0) return "style.css 括号不配平（缺 " + depth + " 个 }）";
    // 只删了选择器、留下空壳的坏块：`foo, }` 或 `{ }`
    const leftover = css.match(/[^{}]\{[^{}]*$/);
    if (leftover) return "style.css 末尾有未闭合的规则块";
    if (/,\s*\}/.test(css)) return "style.css 里有空的逗号选择器（`..., }`），多半是删代码删坏了";
    return null;
  },

  function noStaleClaim(dir) {
    // 只看页面；规则文档里提到这个词是用来禁它的，不算残留
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
    for (const f of files) {
      const text = fs.readFileSync(path.join(dir, f), "utf8");
      if (/Cloudflare Pages/.test(text)) return f + " 里还写着 Cloudflare Pages（已迁到 GitHub Pages）";
    }
    return null;
  },

  function navComplete(dir) {
    const file = path.join(dir, "index.html");
    const html = fs.readFileSync(file, "utf8");
    for (const must of ["index.html", "evidence.html", "artifacts.html"]) {
      if (!html.includes('href="' + must + '"')) return "index.html 导航缺少 " + must;
    }
    if (!html.includes('class="about-link" href="team.html"')) return "index.html 页脚缺少 About us 入口";
    return null;
  },

  // 页脚只有 site/_partials/footer.html 一份来源：谁单独改了某页页脚，这里就拦下
  function footerSynced() {
    if (!fs.existsSync(path.join(PROJECT, "site", "_partials", "footer.html"))) return null;
    const r = spawnSync(process.execPath, [path.join(PROJECT, "tools", "sync-footer.mjs"), "--check"], {
      cwd: PROJECT,
      encoding: "utf8"
    });
    if (r.status !== 0) return (r.stderr || r.stdout || "").trim().split("\n").slice(0, 12).join("\n    ");
    return null;
  }
];

// 本地等待：不依赖系统 sleep 命令，node 自带就能等
function pause(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(200, Math.max(1, end - Date.now())));
    } catch {
      break;
    }
  }
}

function check(dir) {
  const problems = [];
  // 孤儿资源先报：就算版本/链接有问题也让人看到哪些资源没人用
  const orphans = orphanAssets(dir);
  if (orphans.length) {
    console.log("⚠ 没人引用的资源 " + orphans.length + " 个（不拦部署，确认没用就删掉）：");
    for (const o of orphans.slice(0, 12)) console.log("  - " + o);
    if (orphans.length > 12) console.log("  … 另外 " + (orphans.length - 12) + " 个");
  }
  for (const v of validators) {
    let r;
    try {
      r = v(dir);
    } catch (e) {
      r = "校验器抛错：" + e.message;
    }
    if (r) problems.push(v.name + "：" + r);
  }
  if (problems.length) {
    console.error("✗ check 失败（" + problems.length + " 项）");
    for (const p of problems) console.error("  - " + p);
    process.exit(1);
  }
  ok("check 通过：版本一致 / 链接完整 / JS 语法 / CSS 配平 / 文案无残留" + (orphans.length ? "（孤儿资源 " + orphans.length + " 个已提示）" : ""));
}

// 扫 assets/ 下有没有文件从未被任何 HTML/CSS/JS 提到过
function orphanAssets(dir) {
  const assetsDir = path.join(dir, "assets");
  if (!fs.existsSync(assetsDir)) return [];
  const corpus = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (!["uploads", "node_modules", ".git"].includes(e.name)) walk(p);
      } else if (/\.(html|css|js|mjs|json|svg|xml|txt)$/.test(e.name)) {
        try {
          corpus.push(fs.readFileSync(p, "utf8"));
        } catch {
          /* 读不动就跳过 */
        }
      }
    }
  })(dir);
  const text = corpus.join("\n");
  const orphans = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!text.includes(e.name)) orphans.push(path.relative(dir, p).split(path.sep).join("/"));
    }
  })(assetsDir);
  return orphans.sort();
}

/* ------------------------------------------------------------------ */
/* 发布                                                                */
/* ------------------------------------------------------------------ */
function copyTree() {
  fs.mkdirSync(PUBLISH, { recursive: true });

  // 组员上传的东西只存在于发布仓库：源目录里 uploads/ 只是占位。
  // 部署前先搬走，否则每次发布都会把已收的素材和清单清空。
  const KEEP = ["uploads", "files/preview/up"];
  const stash = fs.mkdtempSync(path.join(os.tmpdir(), "ce-keep-"));
  for (const rel of KEEP) {
    const src = path.join(PUBLISH, rel);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(stash, rel.replace(/\//g, "__")), { recursive: true });
    }
  }

  // 只清内容，保留 .git（否则历史被删、后面的 commit 全部失败）
  for (const entry of fs.readdirSync(PUBLISH)) {
    if (entry === ".git") continue;
    fs.rmSync(path.join(PUBLISH, entry), { recursive: true, force: true });
  }
  fs.cpSync(SOURCE, PUBLISH, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(SOURCE, src).split(path.sep).join("/");
      if (rel === "_partials" || rel.startsWith("_partials/")) return false; // 页脚模板只服务构建，不上线
      return rel === "" || !isLocalOnly(rel);
    }
  });

  // 把上传目录放回去；没有就留个空清单占位
  for (const rel of KEEP) {
    const from = path.join(stash, rel.replace(/\//g, "__"));
    const to = path.join(PUBLISH, rel);
    if (fs.existsSync(from)) {
      fs.rmSync(to, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.cpSync(from, to, { recursive: true });
    }
  }
  fs.mkdirSync(path.join(PUBLISH, "uploads/raw"), { recursive: true });
  if (!fs.existsSync(path.join(PUBLISH, "uploads/index.json"))) {
    fs.writeFileSync(path.join(PUBLISH, "uploads/index.json"), '{\n "items": []\n}\n');
  }
  // 工具与文档跟着走，让部署仓库自带检查能力（CI / hook 都要用）
  fs.cpSync(path.join(PROJECT, "tools"), path.join(PUBLISH, "tools"), { recursive: true });
  // 上传通道的 Worker 源码跟着仓库走（部署 Cloudflare 时从这里读）
  if (fs.existsSync(path.join(PROJECT, "worker"))) {
    fs.cpSync(path.join(PROJECT, "worker"), path.join(PUBLISH, "worker"), {
      recursive: true,
      filter: (src) => !src.includes("node_modules")
    });
  }
  for (const doc of ["AGENTS.md", "CODING_STANDARDS.md"]) {
    const f = path.join(PROJECT, doc);
    if (fs.existsSync(f)) fs.copyFileSync(f, path.join(PUBLISH, doc));
  }
  writeCi();
  installHook();
}

function writeCi() {
  const dir = path.join(PUBLISH, ".github", "workflows");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "check.yml"),
    [
      "name: site-check",
      "on: [push, pull_request]",
      "jobs:",
      "  check:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - uses: actions/setup-node@v4",
      "        with: { node-version: 20 }",
      "      - run: node tools/ce.mjs check"
    ].join("\n") + "\n"
  );
  // 上传的 PPTX/DOCX 自动转 PDF + 逐页图，卡片就能翻页看
  fs.writeFileSync(
    path.join(dir, "convert.yml"),
    [
      "name: convert-uploads",
      "on:",
      "  push:",
      "    paths:",
      '      - "uploads/raw/**"',
      "  workflow_dispatch:",
      "permissions:",
      "  contents: write",
      "concurrency:",
      "  group: convert-uploads",
      "  cancel-in-progress: false",
      "jobs:",
      "  convert:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - name: 装 LibreOffice 和 PDF 工具",
      "        run: |",
      "          sudo apt-get update -qq",
      "          sudo apt-get install -y -qq --no-install-recommends libreoffice-impress libreoffice-writer poppler-utils",
      "      - name: 转换",
      "        run: node tools/convert.mjs",
      "      - name: 提交结果",
      "        run: |",
      '          git config user.name "ce-bot"',
      '          git config user.email "bot@users.noreply.github.com"',
      "          git add -A uploads/index.json",
      "          if [ -d files/preview/up ]; then git add -A files/preview/up; fi",
      "          git diff --cached --quiet || git commit -m 'chore: 自动转换上传文件'",
      "          for i in 1 2 3; do",
      "            git pull --rebase --autostash origin main || true",
      "            git push && break || sleep 8",
      "          done"
    ].join("\n") + "\n"
  );

  fs.writeFileSync(
    path.join(dir, "probe-tools.yml"),
    [
      "name: probe-tools",
      "on: workflow_dispatch",
      "jobs:",
      "  probe:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - name: 看看构建机上有什么",
      "        run: |",
      "          (soffice --version || echo 'no-soffice') 2>&1",
      "          (ffmpeg -version | head -1 || echo 'no-ffmpeg') 2>&1",
      "          (convert -version | head -1 || echo 'no-imagemagick') 2>&1",
      "          (pdftoppm -v || echo 'no-poppler') 2>&1"
    ].join("\n") + "\n"
  );
}

function installHook() {
  const hooks = path.join(PUBLISH, ".git", "hooks");
  if (!fs.existsSync(hooks)) return;
  const hook = path.join(hooks, "pre-commit");
  fs.writeFileSync(
    hook,
    "#!/bin/sh\ncd \"$(git rev-parse --show-toplevel)\" || exit 1\nnode tools/ce.mjs check || exit 1\n"
  );
  fs.chmodSync(hook, 0o755);
}

function git(args, opts = {}) {
  return execFileSync("git", args, {
    cwd: PUBLISH,
    encoding: "utf8",
    stdio: opts.quiet ? "pipe" : "inherit",
    timeout: 600000
  });
}

function publish(message) {
  git(["add", "-A"]);
  const dirty = spawnSync("git", ["status", "--porcelain"], { cwd: PUBLISH, encoding: "utf8" }).stdout.trim();
  if (!dirty) {
    ok("没有改动需要提交");
    return;
  }
  const commit = spawnSync("git", ["commit", "-q", "-m", message], { cwd: PUBLISH, encoding: "utf8" });
  if (commit.status !== 0) {
    fail("提交失败（pre-commit 检查没过）：\n" + (commit.stdout || "") + (commit.stderr || ""));
  }
  let pushed = false;
  for (let i = 1; i <= 4; i++) {
    const r = spawnSync("git", ["push", "origin", "main"], { cwd: PUBLISH, timeout: 600000 });
    if (r.status === 0) {
      pushed = true;
      break;
    }
    // 被远端拒绝（另一个会话/电脑端推过）时先对齐再推，别当成网络问题死等
    const msg = ((r.stderr || "") + (r.stdout || "")).toString();
    if (/non-fast-forward|rejected|fetch first|behind/i.test(msg)) {
      console.log("… 远端有新提交，先对齐再推（第 " + i + " 次）");
      spawnSync("git", ["fetch", "origin"], { cwd: PUBLISH, timeout: 300000 });
      const rb = spawnSync("git", ["rebase", "origin/main"], { cwd: PUBLISH, timeout: 300000 });
      if (rb.status !== 0) {
        printConflictDetail();
        spawnSync("git", ["rebase", "--abort"], { cwd: PUBLISH });
        fail("远端与本地冲突，无法自动合并：明细见上，去部署仓库处理后再 deploy");
      }
      continue;
    }
    console.log("… 推送第 " + i + " 次失败，8 秒后重试");
    pause(8000);
  }
  if (!pushed) fail("推送失败：4 次都没成功（若提示 conflict，说明远端有冲突提交）");
  // 退出码 0 不等于真的上去了：再问一次远端到底有没有这个提交
  const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: PUBLISH, encoding: "utf8" }).stdout.trim();
  for (let i = 1; i <= 3; i++) {
    const remote = spawnSync("git", ["ls-remote", "origin", "refs/heads/main"], {
      cwd: PUBLISH,
      encoding: "utf8",
      timeout: 90000
    }).stdout.trim().split(/\s+/)[0];
    if (remote === head) {
      ok("已推送并被远端确认（" + head.slice(0, 7) + "）");
      return;
    }
    console.log("… 远端还没看到这次提交，重推（" + i + "/3）");
    spawnSync("git", ["push", "origin", "main"], { cwd: PUBLISH, timeout: 300000 });
    pause(10000);
  }
  fail("推送未被远端确认，别当成功");
}

// 冲突时把「远端多了什么、哪些文件打起来」打出来，别只丢一句「去手动处理」
function printConflictDetail() {
  const q = (args) => String(spawnSync("git", args, { cwd: PUBLISH, encoding: "utf8" }).stdout || "").trim();
  const conflicted = q(["diff", "--name-only", "--diff-filter=U"]);
  const remoteCommits = q(["log", "--oneline", "-10", "HEAD..origin/main"]);
  const remoteFiles = q(["diff", "--name-status", "HEAD...origin/main"]);
  const indent = (l) => "    " + l;
  console.error("✗ 冲突明细");
  console.error("  远端比本地多的提交：");
  console.error(remoteCommits ? remoteCommits.split("\n").map(indent).join("\n") : "    （读不到，可能正处在 rebase 中途）");
  console.error("  远端带来的文件改动（最多 20 条）：");
  console.error(remoteFiles ? remoteFiles.split("\n").slice(0, 20).map(indent).join("\n") : "    （读不到）");
  console.error("  本次冲突文件：");
  console.error(conflicted ? conflicted.split("\n").map(indent).join("\n") : "    （git 没报冲突文件，更像对齐失败而不是内容冲突）");
}

function waitLive(version, dir) {
  const page = fs.existsSync(path.join(dir, "index.html"))
    ? fs.readFileSync(path.join(dir, "index.html"), "utf8")
    : "";
  const needle = version ? "?v=" + version : (page.match(/motion\.js[^"]*/) || [""])[0];
  for (let i = 1; i <= 12; i++) {
    // 带上 no-cache 和一次性查询串，免得 CDN 把旧页面喂回来
    const url = LIVE + "/index.html?nocache=" + Date.now();
    const r = spawnSync("curl", ["-4", "-sS", "-H", "Cache-Control: no-cache", url, "--max-time", "20"], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.includes(needle)) {
      ok("线上已生效：" + LIVE + "/?v=" + version);
      return true;
    }
    console.log("… 等 CDN（" + i + "/12）");
    pause(10000);
  }
  console.error("✗ 线上 12 次轮询仍未看到版本 " + version);
  return false;
}

/* ------------------------------------------------------------------ */
/* 截图                                                                */
/* ------------------------------------------------------------------ */
async function shoot() {
  let chromium;
  const candidates = [
    "playwright",
    "/root/workspace/ce-tools/node_modules/playwright/index.mjs",
    "/root/workspace/ce-tools/node_modules/playwright/index.js"
  ];
  for (const spec of candidates) {
    try {
      ({ chromium } = await import(spec));
      break;
    } catch {}
  }
  if (!chromium) {
    console.log("· 没装 playwright，跳过截图。装一次就有：cd /root/workspace/ce-tools && npm i playwright && npx playwright install chromium");
    return;
  }
  const out = "/tmp/ce-shots";
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const version = readVersion();
  for (const [label, w, h] of [["phone", 390, 844], ["desktop", 1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const p of ["index.html", "works.html", "evidence.html", "team.html"]) {
      await page.goto(LOCAL + "/" + p + "?v=" + version, { waitUntil: "networkidle" });
      await page.waitForTimeout(600);
      const file = out + "/" + label + "-" + p.replace(".html", "") + ".png";
      await page.screenshot({ path: file, fullPage: false });
      if (errors.length) console.log("  ! 控制台报错 " + p + "：" + errors.join(" | "));
    }
    await ctx.close();
  }
  await browser.close();
  ok("截图在 " + out);
}

/* ------------------------------------------------------------------ */
/* 动词分派                                                            */
/* ------------------------------------------------------------------ */
const [verb, ...rest] = process.argv.slice(2);

if (verb === "build") {
  syncFooter();
  const dir = tree();
  const next = readVersion() + 1;
  writeVersion(next);
  const touched = stampVersion(dir, next);
  ok("版本 → v" + next + "（改了 " + touched + " 个页面）");
  if (fs.existsSync(PUBLISH)) {
    const also = stampVersion(PUBLISH, next);
    if (also) console.log("  部署树同步 " + also + " 个页面");
  }
} else if (verb === "check") {
  check(tree());
} else if (verb === "deploy") {
  startLog();
  acquireLock();
  syncFooter();
  const dir = tree();
  // 每次部署都换一个新的资源版本号：既保证浏览器不吃旧的 CSS/JS 缓存，
  // 也让下面「线上到底生效没」有一个唯一可比对的标记。
  // （以前只有 build 会盖章，deploy 只读计数器，两边一不同步就永远等不到。）
  const version = Math.max(readVersion(), 0, ...versionOf(dir).map(Number).filter((n) => n > 0)) + 1;
  writeVersion(version);
  const touched = stampVersion(dir, version);
  ok("版本 → v" + version + "（盖章 " + touched + " 个页面）");
  check(dir);
  copyTree();
  const msg = rest.join(" ") || "deploy v" + version;
  publish(msg);
  const live = waitLive(version, dir);
  // 每次成功发布打一个版本标签，将来回滚能直接找到那一版
  if (live) {
    const tag = "v" + version;
    const exists = String(spawnSync("git", ["tag", "-l", tag], { cwd: PUBLISH, encoding: "utf8" }).stdout || "").trim();
    if (!exists) {
      spawnSync("git", ["tag", "-a", tag, "-m", msg], { cwd: PUBLISH });
      const tp = spawnSync("git", ["push", "origin", tag], { cwd: PUBLISH, timeout: 300000 });
      if (tp.status === 0) ok("已打版本标签 " + tag);
      else console.log("标签推送失败（不影响发布）：" + String(tp.stderr || "").trim().slice(0, 200));
    }
  }
  // 同步到私有归档仓库（失败不影响站点发布）
  try {
    const r = spawnSync("node", [path.join(PROJECT, "tools", "sync-progress.mjs"), msg], {
      cwd: PROJECT, encoding: "utf8"
    });
    if (r.status === 0) ok("归档仓库已同步");
    else console.log("归档同步失败（不影响站点发布）：" + (r.stderr || r.stdout || ""));
  } catch (e) {
    console.log("归档同步跳过：" + e.message);
  }
  // 归档先写完，再退出失败码：进度不能因为线上还没刷出来就丢
  if (!live) fail("线上还没确认 v" + version + "，稍后手动核对，别当成功");
} else if (verb === "shoot") {
  await shoot();
} else {
  console.log(`用法：node tools/ce.mjs <build|check|deploy|shoot>`);
  process.exit(1);
}
