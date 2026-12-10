# 路径

## 读

- 页面（逐个读完 HTML）：
  - `site/artifacts/our-climate.html`
  - `site/artifacts/our-food.html`
  - `site/artifacts/our-world.html`
- `site/assets/style.css` —— 全站主样式，动效与 token 都在这里
- `site/assets/motion.css` —— `--m-*` 动效 token 与缓动定义
- `site/assets/app.js` —— 页面级交互脚本

- `DESIGN-SYSTEM.md` —— 设计档位表（颜色/字号/间距/圆角/动效）
- `docs/motion-map.md` —— 可交互元素 → 动效对照表与判定门槛

## 写

- 只写这一份：`.scratch/design-audit/20261204184054/04-output.md`

## 不许碰

- `site/` 下任何文件（这是只读审计）
- `/root/workspace/cultivated-site/`（部署副本）
- `CHANGELOG.md`、`tools/`、`prompt/`
- 其它人写的报告文件（每人在 .scratch/design-audit/20261204184054 下有自己的独占文件）
