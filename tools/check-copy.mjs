#!/usr/bin/env node
// 文案校验：数字不变 + 禁用句式清零
// 用法：node tools/check-copy.mjs [基准文件]
// 基准缺省时用 /tmp/content.v163.backup.js，没有则只查禁用句式。
import { readFileSync, existsSync } from 'node:fs';
import { BAD, EXEMPT, nums } from './lib/copy-rules.mjs';

const CUR = 'site/assets/content.js';
const BASE = process.argv[2] || 'tools/copy-baseline.js';

function load(file) {
  const s = readFileSync(file, 'utf8');
  const i = s.indexOf('{', s.indexOf('window.CE_CONTENT'));
  return JSON.parse(s.slice(i).trim().replace(/;$/, ''));
}



const cur = load(CUR);
const hasBase = existsSync(BASE);
const base = hasBase ? load(BASE) : {};

let problems = 0;
const report = [];

// 1. 数字不变
if (hasBase) {
  for (const [k, v] of Object.entries(cur)) {
    const b = base[k];
    if (!b) continue; // 新增条目不算问题
    for (const lang of ['zh', 'en']) {
      const a = nums(b[lang]).sort().join(',');
      const c = nums(v[lang]).sort().join(',');
      if (a !== c) {
        problems++;
        report.push(`数字变化 ${k}.${lang}\n    原: ${b[lang]}\n    新: ${v[lang]}`);
      }
    }
  }
  const gone = Object.keys(base).filter((k) => !cur[k]);
  for (const k of gone) { problems++; report.push(`条目丢失 ${k}`); }
} else {
  console.log('（无基准文件，只查禁用句式）');
}

// 2. 禁用句式
const hits = [];
for (const [k, v] of Object.entries(cur)) {
  const joined = v.zh + ' ' + v.en;
  if (EXEMPT.some((e) => joined.includes(e))) continue;
  for (const [name, re] of BAD) {
    for (const lang of ['zh', 'en']) {
      const m = v[lang].match(re);
      if (m) hits.push(`${name} ${k}.${lang}  «${m[0]}»  ${v[lang].slice(0, 60)}`);
    }
  }
}
problems += hits.length;

console.log(`条目 ${Object.keys(cur).length}｜问题 ${problems}`);
if (report.length) { console.log('\n--- 数字/结构 ---'); report.slice(0, 60).forEach((r) => console.log('  ' + r)); }
if (hits.length) { console.log('\n--- 禁用句式 ---'); hits.slice(0, 60).forEach((r) => console.log('  ' + r)); }
process.exit(problems ? 1 : 0);
