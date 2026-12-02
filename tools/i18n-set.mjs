#!/usr/bin/env node
/**
 * 词表单条写入：一次写中英两条，写之前先按全站文案规则验一遍。
 *
 * 为什么单独做一个命令：site/assets/content.js 快三千行，
 * 靠字符串匹配去改它，锚点差一个空格就失败，失败位置不对还会留下半成品。
 *
 *   node tools/i18n-set.mjs k1294 --zh "市场调查怎么记" --en "How the market survey is recorded"
 *   node tools/i18n-set.mjs k1294 --zh "改过的中文" --en "changed english"   # 已存在则覆盖
 */
import fs from "node:fs";
import path from "node:path";
import { ENTRY_RE } from "./lib/i18n.mjs";
import { badPhrases } from "./lib/copy-rules.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const FILE = process.env.CE_CONTENT_FILE || path.join(HERE, "..", "site", "assets", "content.js");

function fail(msg) {
  console.error("✗ " + msg);
  process.exit(1);
}

const [key, ...rest] = process.argv.slice(2);
if (!key || !/^k\d{4,5}$/.test(key)) fail("用法：node tools/i18n-set.mjs k1294 --zh \"中文\" --en \"English\"");

const opts = {};
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a === "--zh" || a === "--en") {
    const v = rest[i + 1];
    if (v === undefined) fail(a + " 后面要跟文案");
    opts[a.slice(2)] = v;
    i++;
  } else {
    fail("不认识的参数：" + a);
  }
}
if (!opts.zh || !opts.en) fail("中英文都要给：--zh \"…\" --en \"…\"");

// 先按全站文案规则验，违反就不写盘
const hits = badPhrases(opts.zh, opts.en, key);
if (hits.length) {
  for (const h of hits) console.error("✗ " + h.name + " " + h.lang + "  «" + h.match + "»");
  fail("文案没过规则，未写入（规则见 tools/lib/copy-rules.mjs）");
}

const text = fs.readFileSync(FILE, "utf8");
const dup = (text.match(new RegExp('"' + key + '"\\s*:', "g")) || []).length;
if (dup > 1) fail(key + " 在词表里出现 " + dup + " 次，先手工合并重复键");

const entry = '"' + key + '": {\n"zh": ' + JSON.stringify(opts.zh) + ',\n"en": ' + JSON.stringify(opts.en) + "\n}";
let next;
if (dup === 1) {
  // 整条替换：保留原有位置，只换 zh / en 的值
  const re = new RegExp('"' + key + '"\\s*:\\s*\\{\\s*"zh"\\s*:\\s*"(?:[^"\\\\]|\\\\.)*"\\s*,\\s*"en"\\s*:\\s*"(?:[^"\\\\]|\\\\.)*"\\s*\\}');
  if (!re.test(text)) fail(key + " 的结构和预期不一样（不是 zh/en 两条），先手工看一下");
  next = text.replace(re, entry);
} else {
  // 新键：插在最后一个条目后面，保持递增顺序和文件收尾
  const tail = text.lastIndexOf("};");
  if (tail < 0) fail("content.js 的结尾结构变了，找不到最后的 };");
  next = text.slice(0, tail).replace(/\s*$/, "\n") + ",\n" + entry + "\n" + text.slice(tail);
}

// 写盘前确认整份文件还是合法 JSON 对象
const body = next.slice(next.indexOf("{", next.indexOf("window.CE_CONTENT"))).trim().replace(/;$/, "");
try {
  JSON.parse(body);
} catch (e) {
  fail("改完之后整份词表不是合法 JSON，未写入：" + e.message);
}

fs.writeFileSync(FILE, next);
console.log("✓ " + key + " 已写入（" + (dup ? "覆盖" : "新增") + "）：" + opts.zh);
