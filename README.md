# CultivatED 网站

> 线上：<https://poly-asj-cultivated.github.io/cultivated/>
> 源码：<https://github.com/POLY-ASJ-CultivatED/cultivated>
> 完整的本地预览、发布与排障说明在仓库根目录的 `README.md`。

纯 HTML、CSS、原生 JS，没有框架和构建步骤。

## 页面

| 文件 | 内容 |
| --- | --- |
| `index.html` | 首页：项目定位、关键数字、几件作品 |
| `evidence.html` | 纸迹：账本逐笔、交通记录、图表 |
| `works.html` | 作品库 |
| `team.html` | 八个人与四项任务 |
| `missions.html` / `mission.html` | 任务总览 / 任务详情 |
| `story-climate.html` 等 | 三份完整故事线 |
| `artifacts/` | 三项主任务的阶段页 |
| `preview.html` | 预览与阅读模式 |
| `admin.html` | 站内后台 |
| `changelog.html` | 给人看的更新摘要 |

## 怎么改内容

- 作品、团队、时间线、账本、材料：`assets/data.js`
- 任务详情四段：`assets/missions-data.js`
- 中英文案：`assets/content.js`

    node tools/i18n-set.mjs k1234 --zh "…" --en "…"

- 样式与动效：`assets/style.css`、`assets/motion.css`，取值见根目录 `DESIGN-SYSTEM.md`

## 语言

右上角按钮切中英，选择记在浏览器里。文字都从 `assets/content.js` 按 `data-i18n` 的键取，
不再写 `data-zh` / `data-en`。英文是主版本，中文是简读版。

## 发布

```bash
node tools/ce.mjs deploy "这次改了什么"
```

它会跑检查、加版本号、拷贝到部署仓、推送、等线上生效。不要手改页面里的 `?v=`，
版本号由发布自动写入。
