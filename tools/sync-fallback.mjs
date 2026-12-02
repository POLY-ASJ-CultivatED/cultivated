// 把页面里 data-i18n 元素的行内中文，同步成词表 site/assets/content.js 的当前值。
// 用法：
//   node tools/sync-fallback.mjs --check   # 只报告漂移，有漂移退出 1
//   node tools/sync-fallback.mjs --write   # 就地同步（会改 site/*.html 与 site/artifacts/*.html）
//
// 只处理「行内只有纯文本」的节点；带内联标签（<strong>、<br> 等）的节点跳过并报数，
// 因为剥标签再回填很容易吃掉标签，宁可让人看一眼。
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { acquireLock, releaseLock } from './lib/lock.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'site');
const TOOLS = join(ROOT, 'tools');
const CONTENT = join(SITE, 'assets', 'content.js');
const WRITE = process.argv.includes('--write');
const BACKUP = join(ROOT, '.scratch', 'fallback-backup');

// 整文件改写会碰别人刚改过的页面：--write 必须持锁，且写完前后做属性指纹对比。
// 2026-12-03 真实踩过：顶栏高亮用的 data-active 属性被整文件改写吞掉，部署时才发现。
if (WRITE) {
  const lock = acquireLock(TOOLS, '兜底同步');
  if (!lock.ok) {
    console.error('✗ ' + lock.message);
    process.exit(1);
  }
  process.on('exit', () => releaseLock(TOOLS));
}

const attrList = (s) =>
  [...s.matchAll(/(\bdata-[a-z0-9-]+|\baria-[a-z0-9-]+)\s*=\s*"([^"]*)"/gi)]
    .map((m) => m[1] + '="' + m[2] + '"')
    .sort();

const lostAttrs = (before, after) => {
  const pool = attrList(after);
  return attrList(before).filter((item) => {
    const i = pool.indexOf(item);
    if (i >= 0) {
      pool.splice(i, 1);
      return false;
    }
    return true;
  });
};

const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function loadContent() {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(CONTENT, 'utf8'), sandbox);
  return sandbox.window.CE_CONTENT || sandbox.CE_CONTENT;
}

function htmlFiles() {
  const out = [];
  for (const f of readdirSync(SITE).filter((x) => x.endsWith('.html'))) out.push(join(SITE, f));
  try {
    const sub = join(SITE, 'artifacts');
    for (const f of readdirSync(sub).filter((x) => x.endsWith('.html'))) out.push(join(sub, f));
  } catch {}
  return out;
}

// 找出所有带 data-i18n* 属性的元素，返回 { key, innerStart, innerEnd }
function scanElements(html) {
  const els = [];
  const re = /<([a-z0-9]+)\b([^>]*?\sdata-i18n(?:-[a-z-]+)?="([^"]+)"[^>]*)>/gi;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    const key = m[3];
    const innerStart = re.lastIndex;
    const close = html.indexOf('</' + tag + '>', innerStart);
    if (close === -1) continue;
    els.push({ key, innerStart, innerEnd: close });
    re.lastIndex = close + tag.length + 3;
  }
  return els;
}

const content = loadContent();
let drift = 0;
let violation = 0;
let withTags = 0;
const files = [];

for (const file of htmlFiles()) {
  const lang = 'zh'; // 全站页面的行内兜底都跟词表的中文一致（JS 生效后再按语言换）
  let html = readFileSync(file, 'utf8');
  const edits = [];
  for (const el of scanElements(html)) {
    const inner = html.slice(el.innerStart, el.innerEnd);
    const v = content[el.key];
    if (!v) continue;
    if (/<[a-zA-Z/]/.test(inner)) {
      withTags++;
      continue;
    }
    if (norm(inner) === norm(v[lang])) continue;
    drift++;
    console.log('  漂移 ' + el.key + ' [' + lang + '] ' + file.replace(SITE + '/', '') + '：' + norm(inner).slice(0, 40) + ' → ' + norm(v[lang]).slice(0, 40));
    const parts = inner.match(/^(\s*)([\s\S]*?)(\s*)$/) || ['', '', inner, ''];
    edits.push({ start: el.innerStart, end: el.innerEnd, text: parts[1] + esc(v[lang]) + parts[3] });
  }
  if (WRITE && edits.length) {
    let next = html;
    for (const e of edits.sort((a, b) => b.start - a.start)) {
      next = next.slice(0, e.start) + e.text + next.slice(e.end);
    }
    const lost = lostAttrs(html, next);
    if (lost.length) {
      console.error('✗ ' + file.replace(SITE + '/', '') + ' 改写会丢掉这些属性：' + lost.join('、'));
      violation++;
      continue;
    }
    mkdirSync(BACKUP, { recursive: true });
    copyFileSync(file, join(BACKUP, file.slice(SITE.length + 1).replace(/[\\/]/g, '_')));
    writeFileSync(file, next);
    files.push(file.slice(SITE.length + 1) + `（${edits.length} 处）`);
  }
}

const summary = { 漂移: drift, 含内联标签跳过: withTags, 写入文件: files.length };
if (WRITE) {
  console.log(JSON.stringify(summary));
  if (files.length) console.log('已改：' + files.join('、'));
  if (violation) {
    console.error('✗ 有文件被跳过（改写会丢属性），修好后重跑；本次没有写坏文件。');
    process.exit(1);
  }
  process.exit(0);
} else {
  console.log(JSON.stringify(summary));
  if (drift) console.log('跑 node tools/sync-fallback.mjs --write 可以修这几处。');
  process.exit(drift ? 1 : 0);
}
