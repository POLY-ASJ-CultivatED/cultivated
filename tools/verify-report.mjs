// 核对报告里的断言：把 markdown 里反引号包着的选择器、类名、文案键、文件路径抽出来，
// 逐个回仓库找。找不到就是假断言，退出码 1。
//
// 起因：2026-12-04 的设计审计报告里，`.verdict` 这个结论段根本不存在（只在记忆里存在），
// 还有「某类没有样式」这种话是因为只 grep 了 style.css、规则其实在 missions.css。
// 这类错误机器一遍就能抓出来，不该让人肉眼发现。
//
// 用法：
//   node tools/verify-report.mjs <报告.md> [更多.md...]
//   加 --quiet 只打印结论行。
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
// 源树是 site/ 子目录；部署副本把 site/ 的内容摊在仓库根，没有 site/。
// 两种布局都要能扫，否则部署副本里一跑就 ENOENT 把发布拦住。
const SITE = existsSync(join(ROOT, 'site')) ? join(ROOT, 'site') : ROOT;
const QUIET = process.argv.includes('--quiet');
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (!files.length) {
  console.error('用法：node tools/verify-report.mjs <报告.md> [更多.md...]');
  process.exit(2);
}

const SKIP_DIR = new Set([
  'files', 'node_modules', '.git', '.scratch', 'uploads',
  'tools', 'docs', 'prompt', 'progress-repo',
  'paper-deck', 'deck_teaser', 'netlify', '视频素材',
]);

// 把站点下所有文本资产读进内存，一次遍历比反复 grep 快
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      // 扫部署副本根目录时要避开工程目录，否则测试文件里的假类名会被当成真的存在
      if (SKIP_DIR.has(name)) continue;
      walk(p, out);
    } else if (/\.(css|js|html|json|mjs|md)$/.test(name)) {
      out.push(p);
    }
  }
  return out;
}
const assets = walk(SITE).map((p) => ({ p, text: readFileSync(p, 'utf8') }));
const contentText = existsSync(join(SITE, 'assets', 'content.js'))
  ? readFileSync(join(SITE, 'assets', 'content.js'), 'utf8')
  : '';

const EXT = new Set(['.css', '.js', '.mjs', '.html', '.json', '.md', '.py', '.jpg', '.png', '.svg']);

// 报告里的"不是仓库里的东西"：判定标签、队友代号、CLI 参数、通配符。
// 这些不该被当成选择器去核对，否则全是误报。
const NOT_REPO = new Set([
  'ship', 'fix-first', 'rethink', 'ready-for-agent', 'done',
  'fast', 'quiet', 'nojs', 'accept', 'write', 'check', 'diff', 'baseline',
]);
const NEGATION = /不存在|没有|找不到|均为 0|为 0|零入链|0 张|没用|未使用|空/;
const looksLikeSelector = (t) => /^[.#][A-Za-z][\w-]*$/.test(t);
const looksLikeVar = (t) => /^--[A-Za-z][\w-]*$/.test(t);
const looksLikeKey = (t) => /^k\d{3,4}$/.test(t);
const looksLikeClass = (t) => /^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(t);
const looksLikeFile = (t) => EXT.has(extname(t)) && /[\w./-]+/.test(t);

// 整词匹配：`.verdict` 不能因为仓库里有 `ce-health-verdict` 就算存在
function foundIn(token) {
  const name = token.replace(/^\./, '');
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(?<![\\w-])' + esc + '(?![\\w-])');
  return assets.some((a) => re.test(a.text));
}

const problems = [];
let checked = 0;

for (const file of files) {
  if (!existsSync(file)) {
    problems.push(`${file}: 文件不存在`);
    continue;
  }
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/`([^`\n]{1,120})`/g)) {
      const t = m[1].trim();
      let kind = null;
      let name = null;

      if (looksLikeVar(t)) { kind = 'CSS 变量'; name = t; }
      else if (looksLikeSelector(t)) { kind = '选择器'; name = t.slice(1); }
      else if (looksLikeKey(t)) { kind = '文案键'; name = t; }
      else if (looksLikeFile(t) && t.includes('/')) { kind = '文件'; name = t; }
      else if (looksLikeClass(t)) { kind = '类名'; name = t; }
      if (!kind) continue;
      // 通配符、否定句、已知标签直接跳过
      if (/[*<>{}]/.test(t)) continue;
      if (NOT_REPO.has(t.replace(/^--/, ''))) continue;
      // 队友代号：d-*、m-*、fix-* 这类不是仓库里的类名
      if (/^(d|m|fix)-[a-z0-9]+$/.test(t)) continue;
      // 仓库自己的工具名（`verify-report` 这种）不算类名
      if (existsSync(join(ROOT, 'tools', t + '.mjs')) || existsSync(join(ROOT, 'tools', t + '.js'))) continue;
      if (NEGATION.test(line)) continue;

      checked++;
      if (kind === '文案键') {
        if (!contentText.includes(`"${t}"`)) problems.push(`${basename(file)}:${i + 1}  文案键 ${t} 在 content.js 里不存在`);
        continue;
      }
      if (kind === '文件') {
        const abs = t.startsWith('/') ? t : join(ROOT, t);
        if (!existsSync(abs) && !existsSync(join(SITE, t))) {
          problems.push(`${basename(file)}:${i + 1}  文件 ${t} 不存在`);
        }
        continue;
      }
      // 选择器 / 类名 / 变量：必须在 site/ 的 css、js 或 html 里真的出现过
      const needle = kind === 'CSS 变量' ? t : name;
      if (!foundIn(needle)) {
        problems.push(`${basename(file)}:${i + 1}  ${kind} ${t} 在 site/ 里找不到`);
      }
    }
  });
}

if (!QUIET && problems.length) {
  console.log('可疑断言（反引号里写了，但仓库里找不到）：\n');
  for (const p of problems) console.log('  ' + p);
  console.log('');
}
console.log(JSON.stringify({ 核对: checked, 可疑: problems.length }));
process.exit(problems.length ? 1 : 0);
