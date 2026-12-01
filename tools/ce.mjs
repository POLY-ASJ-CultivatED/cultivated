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
const PAGES = ["index.html", "story.html", "evidence.html", "works.html", "team.html", "feedback.html", "preview.html"];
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
  for (const page of PAGES) {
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

function versionOf(dir) {
  const found = new Set();
  for (const page of PAGES) {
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
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html"));
    for (const page of files) {
      const html = fs.readFileSync(path.join(dir, page), "utf8");
      for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const ref = m[1];
        if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(ref)) continue;
        const clean = ref.split("?")[0].split("#")[0];
        if (!clean) continue;
        if (!fs.existsSync(path.join(dir, clean))) missing.push(page + " → " + ref);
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
    for (const must of ["index.html", "evidence.html", "works.html"]) {
      if (!html.includes('href="' + must + '"')) return "index.html 导航缺少 " + must;
    }
    if (!html.includes('class="about-link" href="team.html"')) return "index.html 页脚缺少 About us 入口";
    return null;
  }
];

function check(dir) {
  const problems = [];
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
  ok("check 通过：版本一致 / 链接完整 / JS 语法 / CSS 配平 / 文案无残留");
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
        spawnSync("git", ["rebase", "--abort"], { cwd: PUBLISH });
        fail("远端与本地冲突，无法自动合并：请先到部署仓库手动处理，再重新 deploy");
      }
      continue;
    }
    console.log("… 推送第 " + i + " 次失败，8 秒后重试");
    execFileSync("sleep", ["8"]);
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
    execFileSync("sleep", ["10"]);
  }
  fail("推送未被远端确认，别当成功");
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
    execFileSync("sleep", ["10"]);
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
