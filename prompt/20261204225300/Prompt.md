# 任务：CultivatED 站点机械检测（Assessment B）

对一个已上线的静态站点跑一遍**机械检查**。只读，不改站点文件；只报事实和数字，不报审美、不给改法。

## 要跑的检查
1. **设计检测器**：先 `/root/.dsh/skills/impeccable/scripts/impeccable detect --help` 看用法，
   再对 `/sdcard/CultivatED/site` 跑 `detect --json`（桌面 1440x900 与手机 390x844 各一遍）。
   命中原样记录，标明规则名与文件行号。
2. **仓库自带检查**：`cd /sdcard/CultivatED && node tools/check-design.mjs --help` 看有没有只读模式；
   **只跑只读模式**。任何会写文件的参数（`--write` / `--sync-doc` / `--accept` 之类）一律不跑，
   改为在报告里写「没跑，原因」。
3. **浏览器实测**（playwright 在 `/root/workspace/ce-tools/node_modules/playwright/index.mjs`，
   Chromium 在 `~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`；
   **必须 `chromium.launch({ args: ['--no-sandbox'] })`**，否则起不来。
   本地预览服务已在 `http://127.0.0.1:8791/site/` 运行。
   可参考现成脚本 `/sdcard/CultivatED/.scratch/critique-20261204224203/shoot.mjs`（只读它，别改它）：
   - **触达尺寸**：可见可交互元素里盒尺寸 < 44×44 CSS px 的数量，列前 15 个（选择器 + 尺寸 + 页）。
   - **对比度**：正文与主要文字对背景的对比度，低于 WCAG AA（正文 4.5:1 / 大字 3:1）的列前 15 个
     （选择器 + 前景/背景色 + 比值）。
   - **减弱动态**：`prefers-reduced-motion: reduce` 下逐页统计仍在跑的 CSS animation / transition
     （选择器 + 属性 + 时长）。
   - **hover 门控**：CSS 里没有包在 `@media (hover: hover)` 内的 `:hover` 规则（列选择器）。
   - **语义与可访问性**：缺 alt 的 img、无可访问名称的 button/link、标题层级跳级、重复 id、
     缺 lang、缺 viewport meta。
   - **横向溢出**：390 宽度下 `documentElement.scrollWidth > innerWidth` 的页面与溢出元素。
   - **滚动后仍隐藏的元素**：逐页滚到底再回顶部，列出 `opacity < 0.05` 且占位面积 > 0 的元素
     （选择器 + 文本前 40 字 + 位置），并判断它属于「未激活的 tab/面板」还是「真丢内容」。
4. **动效清点**：`site/assets/motion.css`、`motion.js` 与各页 CSS 里实际生效的 animation / transition /
   keyframes 清单（选择器 → 属性 → 时长缓动），标出用字面量而不是 `--m-*` token 的写法。

## 硬规矩
- 只读，不改 `site/` 任何文件；不部署、不 git、不装包。
- **不要读 `.scratch/design-audit/`，不要读任何 `A-*.md`**（另一份评估，你必须独立）。
- 只报事实与数字，不写审美判断、不给改法。
- 本地 `/api/*` 会 404（本地没有后端），不要当缺陷，只记一句「本地无后端」。
- 分批落盘：每跑完一类检查就把结果写进输出文件，不要攒到最后。

## 交付
输出：`/sdcard/CultivatED/.scratch/critique-20261204224203/B-detector.md`
写完按 acceptance.md 自检，回报只说：各类检查的命中数量一行 + 输出文件路径 + 没跑成的检查及原因。
