# 读哪里 / 写哪里（Assessment A）

## 读（只读）
- **截图**（已渲染、含 JS、整页）：`/sdcard/CultivatED/.scratch/critique-20261204224203/shots/<页名>-1440.png` 与 `<页名>-390.png`
  页名清单 = 同目录 `console.json` 的键。优先看：`index`、`evidence`、`artifacts_our-climate`、
  `team`、`story-our-climate`、`changelog`、`feedback`、`artifacts`。
- 站点源文件：`/sdcard/CultivatED/site/**/*.html`、`/sdcard/CultivatED/site/assets/*.css`、`*.js`
- 现行设计体系（判「是否跑偏」的尺子）：`/sdcard/CultivatED/DESIGN-SYSTEM.md`
- 现行动效对照表：`/sdcard/CultivatED/docs/motion-map.md`、`site/assets/motion.css`、`site/assets/motion.js`
- 评分尺子：`/root/.dsh/skills/impeccable/reference/critique.md`、`/root/.dsh/skills/impeccable/reference/critique-rubric.md`

## 写（唯一可写路径）
- `/sdcard/CultivatED/.scratch/critique-20261204224203/A-design-review.md`

## 不要碰
- `site/` 下任何文件（只读）
- `.scratch/design-audit/`（上一轮审计）
- 任何 `B-*.md`（另一份评估，你不能看）
- 部署、git、装包
