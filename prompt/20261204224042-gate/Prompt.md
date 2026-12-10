# 任务：给「首帧语言闸门」加一条机器硬拦的测试（1 个文件）

背景：站点默认语言是英文，但静态 HTML 正文写的是中文，app.js 用词库换文。
修法是 style.css 里的闸门 + app.js 换完文放行。刚修完，现在要防止以后有人把它改回去。

Lead 刚在 site/assets/style.css 加了（已在仓库里，照抄即可参考）：
  html:not([data-i18n-ready]) [data-i18n] { visibility: hidden; animation: ce-i18n-gate ...; }
site/assets/app.js 里加了：openI18nGate() 设 document.documentElement 的 data-i18n-ready，
applyStatic() 里用 try/finally 调它；IIFE 顶部有 1.5s 兜底 setTimeout。

你要写：tools/tests/i18n-gate.test.mjs（只这一个文件，别改 ce.mjs / validators / site/）
断言 4 条：
1. style.css 里存在选择器 `html:not([data-i18n-ready]) [data-i18n]`，且该块含 visibility: hidden。
2. app.js 里 applyStatic 体内出现 `finally` + `openI18nGate()`（或直接 setAttribute("data-i18n-ready"…)）。
3. app.js 里有一个 1500ms 的 setTimeout 兜底设置同一个属性。
4. 桩测（照着本目录 paths.md 里给的样例改）：用 node:vm 加载 site/assets/app.js，
   假 document/localStorage/window，触发 DOMContentLoaded 后断言 data-i18n-ready 被设置；
   再构造「取词抛错」的假元素，断言仍被设置（证明 finally 生效）。
   注意：app.js 是 IIFE，加载时只挂监听；truth 以「属性被设置」为准，不要断言具体文案。

风格照 tools/tests/ 里现有文件（node:test + node:assert/strict，中文测试名）。
不要引入新依赖。测试要能在 /sdcard/CultivatED 根目录直接 `node --test tools/tests/i18n-gate.test.mjs` 跑过。
