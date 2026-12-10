# 读哪里 / 写哪里（Assessment B）

## 读（只读）
- 站点源文件：`/sdcard/CultivatED/site/**/*.html`、`/sdcard/CultivatED/site/assets/*.css`、`*.js`
- 现有截图与控制台记录：`/sdcard/CultivatED/.scratch/critique-20261204224203/shots/`（`console.json` + `*.png`）
- 可参考的截图脚本（只读，别改）：`/sdcard/CultivatED/.scratch/critique-20261204224203/shoot.mjs`
- 现行设计体系：`/sdcard/CultivatED/DESIGN-SYSTEM.md`；动效对照表：`/sdcard/CultivatED/docs/motion-map.md`
- 检测器：`/root/.dsh/skills/impeccable/scripts/impeccable`
- 本地预览：`http://127.0.0.1:8791/site/`（已在跑，不要重启或关掉它）

## 写（唯一可写路径）
- `/sdcard/CultivatED/.scratch/critique-20261204224203/B-detector.md`
- 你自己的临时脚本：`/sdcard/CultivatED/.scratch/critique-20261204224203/B-*.mjs`（或放 `/tmp`）

## 不要碰
- `site/` 下任何文件（只读）
- `.scratch/design-audit/`（上一轮审计）
- 任何 `A-*.md`（另一份评估）
- 别人的脚本 `shoot.mjs`、部署、git、装包
