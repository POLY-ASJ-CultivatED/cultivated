#!/usr/bin/env node
// 文案校验：数字不变 + 禁用句式清零
// 用法：node tools/check-copy.mjs [基准文件]
// 基准缺省时用 /tmp/content.v163.backup.js，没有则只查禁用句式。
import { readFileSync, existsSync } from 'node:fs';

const CUR = 'site/assets/content.js';
const BASE = process.argv[2] || '/tmp/content.v163.backup.js';

function load(file) {
  const s = readFileSync(file, 'utf8');
  const i = s.indexOf('{', s.indexOf('window.CE_CONTENT'));
  return JSON.parse(s.slice(i).trim().replace(/;$/, ''));
}

// 抽取数字：金额、小数、百分比、日期、整数。顺序与重复都保留。
function nums(s) {
  return (s.match(/(?:¥\s*)?\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/\s+/g, ''));
}

const BAD = [
  ['zh-对比', /不是[^。！？；\n<>"]{0,30}(?:而是|，是|是)/],
  ['zh-第一人称', /我们|咱们|(?<!们)我(?![国午])/],
  ['zh-不止', /不只是|不仅仅是|不光是|不止是|不靠/],
  ['zh-破折号', /——|(?<![\w\d])[—–](?![\w\d])/],
  ['zh-省略号', /…|\.\.\./],
  ['zh-含糊', /等等|之类的|或者类似|比如说|什么的/],
  ['en-对比', /\bnot\b[^.;:!?\n<>"]{0,60}?\bbut\b/i],
  ['en-否定副词', /\bnot (?:just|only|merely|a|the)\b/i],
  ['en-第一人称', /\b(I|we|We|my|My|me|Me|us|Us|our|Our)\b/],
  ['en-破折号', /(?<![\w\d])[—–](?![\w\d])/],
  ['en-省略号', /…|\.\.\./],
  ['en-含糊', /\betc\b|and so on|kind of|sort of|rather than/i],
];

// 界面固定词、栏目名、专有名词：豁免
const EXEMPT = [
  'Our Climate', 'Our Food', 'Our World', 'CULTIVATED',
  '关于我们', 'About us', '对我们反馈', 'Feedback',
  'Mission', 'Level', 'ASJ', 'Alipay', 'Leo', 'Andrew', 'GitHub', 'Netlify',
  'QR', 'CSV', 'PPTX', 'PPT', 'PDF', 'ISBN',
  '我们的理解', '我们的计划', '我们的',
];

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
