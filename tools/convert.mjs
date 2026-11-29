// 把上传的 PPTX / DOCX / XLSX / KEY 转成站内能翻页看的 PDF + 逐页图
// 由 .github/workflows/convert.yml 在 uploads/raw/ 变更时调用。
// 本地跑需要 soffice 和 pdftoppm；没有就只打印待办，不动任何文件。

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, "uploads/index.json");
const OUT_ROOT = path.join(ROOT, "files/preview/up");

const CONVERTIBLE = new Set(["deck", "doc", "sheet", "slides"]);
const PDF_KINDS = new Set(["pdf"]);

function have(bin) {
  try {
    execFileSync("which", [bin], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

function sh(bin, args) {
  execFileSync(bin, args, { stdio: "pipe", timeout: 180000 });
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const items = Array.isArray(manifest.items) ? manifest.items : [];

const needs = (it) => !(it.preview && it.preview.src);
const todo = items.filter((it) => (CONVERTIBLE.has(it.kind) || PDF_KINDS.has(it.kind)) && needs(it));
if (!todo.length) {
  console.log("没有待转换的文件");
  process.exit(0);
}

const needSoffice = todo.some((it) => CONVERTIBLE.has(it.kind));
if (!have("pdftoppm") || (needSoffice && !have("soffice"))) {
  console.log(`待转换 ${todo.length} 个，但本机没有 soffice / pdftoppm：`);
  for (const it of todo) console.log("  -", it.title, `(${it.ext})`);
  process.exit(0);
}

let changed = false;
for (const it of todo) {
  const src = path.join(ROOT, "uploads/raw", it.file);
  if (!fs.existsSync(src)) {
    console.log("源文件不在，跳过：", it.file);
    continue;
  }
  const outDir = path.join(OUT_ROOT, it.id);
  fs.mkdirSync(outDir, { recursive: true });

  try {
    let pdf;
    if (PDF_KINDS.has(it.kind)) {
      // 已经是 PDF：原样用，只生成逐页图
      pdf = src;
      fs.copyFileSync(pdf, path.join(outDir, `${it.id}.pdf`));
      pdf = path.join(outDir, `${it.id}.pdf`);
    } else {
      sh("soffice", ["--headless", "--convert-to", "pdf", "--outdir", outDir, src]);
      pdf = path.join(outDir, `${it.id}.pdf`);
      if (!fs.existsSync(pdf)) throw new Error("没生成 PDF");
    }
    sh("pdftoppm", ["-png", "-r", "100", pdf, path.join(outDir, "p")]);
    const pages = fs.readdirSync(outDir).filter((f) => /^p-?\d+\.png$/.test(f));
    if (!pages.length) throw new Error("没生成页面图");

    it.preview = {
      kind: "pdf",
      src: `files/preview/up/${it.id}/${it.id}.pdf`,
      fallback: { dir: `files/preview/up/${it.id}`, count: pages.length }
    };
    changed = true;
    console.log(`转好了：${it.title}（${pages.length} 页）`);
  } catch (err) {
    console.log(`转换失败：${it.title} — ${err.message}`);
  }
}

if (changed) {
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + "\n");
  console.log("清单已更新");
} else {
  console.log("没有需要写回的变化");
}
