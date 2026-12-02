# CultivatED 网站

> **线上地址**：https://poly-asj-cultivated.github.io/cultivated/
> 托管在 GitHub Pages（国内直连可开）。源码仓库：https://github.com/POLY-ASJ-CultivatED/cultivated


纯 HTML + CSS + 一点原生 JS，没有框架、没有构建步骤。改完刷新浏览器就生效。

## 怎么看

在手机上打开：`http://127.0.0.1:8899/site/`

（这个地址是本机的临时预览服务。想重新开：在 `/sdcard/CultivatED` 里跑 `python3 -m http.server 8899`。）

也可以直接用文件管理器点开 `site/index.html`，离线也能看。

## 视觉体系

参照 Claude / Anthropic 的调子做，不是纯装饰，是为了「一眼知道看哪」：

- 全站只有一个强调色（陶土 `--accent`），只出现在三处：标题里的那句、章节小号数字、重要数字（比如 ¥60.20）
- 标题用衬线、正文用无衬线，靠字体本身的差异建立层级，而不是靠堆颜色
- 分隔全部用 1px 细线，不用阴影和色块；卡片圆角 12–18px，克制
- 每屏只有一个焦点：首页是大标题，证据库是合计金额，作品库是第一张卡片

## 电脑版

同一套文件，靠 CSS 断点切换布局，不用维护两份：

- 手机上：单栏，导航横滑，数字一行两个
- 电脑上（≥1080px）：首页左右两栏（标题在左、数字竖排在右），时间线横排四列，作品库三列，证据库左账本右对比（右栏滚动时吸顶）
- 超宽屏（≥1500px）：作品库四列

断点写在 `assets/style.css` 末尾的 `@media` 里。英文标题比中文长，单独给了字号，
在 `html[lang="en"]` 那一段。

## 目录

```
site/
├── index.html          首页：一句话 + 一张真照片 + 四个数字 + 三个入口
├── evidence.html       证据库：账本逐笔、交通记录裁图、柱状图、材料清单
├── works.html          作品库：所有作品 + 状态 + 封面
├── team.html           团队：八个人、四项任务、四个阶段
├── assets/
│   ├── style.css       全部样式（改颜色改这里，顶部 :root）
│   ├── data.js         所有内容（作品、团队、任务、时间线、账本、清单）
│   ├── app.js          语言切换 + 渲染 + 滚动动画
│   └── img/            照片与封面（启动会、交通账本图、PPT 首图、视频帧）
└── files/              站内材料：PPT、PDF、视频、交通记录裁图
```

每个页面只干一件事，所以不会「什么都在一页、找不到重点」：首页负责抓住人并指路，
证据库负责让人查，作品库负责摆成果，团队页负责交代人怎么分。

## 怎么加一件作品

打开 `assets/data.js`，找到 `works: [` ，照着现成的一条复制一份：

```js
{
  title: { zh: "标题", en: "Title" },
  desc:  { zh: "一句话说明", en: "One line" },
  status: "wip",              // done / wip / todo
  badge: "POSTER",            // 卡片封面上的字
  date:  "2026.12.01",
  href:  "files/xxx.pdf",     // 没做出来就留空
  cover: ""                   // 留空显示 badge 字；填 "assets/img/x.jpg" 显示图片
}
```

保存 → 刷新 → 新卡片就出来了。顺序就是数组顺序，最新的放第 1 个。

## 其它常改的地方

- 顶部四个大数字：`stats`
- 团队名单与分工：`team`
- 四个阶段：`phases`
- 出行账本与清单：`transport` / `evidence`
- 底部链接：`links`
- 颜色：`assets/style.css` 顶部的 `:root`。整套照 Claude 的体系做成纸感米白（`--bg`）、近黑字（`--ink`）、只有一个陶土色强调（`--accent`），改这一个变量全站换色

## 语言

右上角按钮切中英，选择记在浏览器里。所有文字都有 `data-zh` / `data-en` 两份：
HTML 里直接写两个属性，`data.js` 里用 `{ zh: ..., en: ... }`。新增内容记得两边都填，
只填一边也能跑，另一边会空着。

## 之后部署

整站（`site/` 目录）现在部署在 GitHub Pages：https://poly-asj-cultivated.github.io/cultivated/
`files/` 里的视频最大 9.6 MB，低于 Pages 单文件 25 MB 的限制。

## 站内预览

作品卡片点开是**完整的 PDF 阅读器**（pdf.js 官方查看器，就是 Firefox 里那个）：工具栏有页码输入、
缩放档位（放大/缩小/适应宽度/页面宽度）、旋转、缩略图侧栏、全文搜索、下载、打印、全屏。

- 阅读器在 `assets/pdfjs/`（`build/` 3.7 MB + `web/` 1.3 MB，共约 5 MB），首次打开下载、之后走缓存
- 语言包只留 `en-US` 和 `zh-CN`（`web/locale/`），要别的语种照原样再抓一个目录就行
- 预览层右上角有「图片模式」按钮：阅读器跑不动时退回逐页图片（`files/preview/cn|en/*.jpg`）
- 数据结构：`preview: { kind: "pdf", src, fallback: { dir, count } }`、`{ kind: "video", srcs: [...] }`、`{ kind: "image", src }`

- 预览用的是轻量 PDF：`files/preview/deck-cn.pdf`（1.12 MB / 13 页）、`deck-en.pdf`（0.72 MB / 8 页）；
  下载按钮给的仍是原始 PPTX/PDF（4.3 MB 那份）
- 全屏：预览层右上角 ⛶ 按钮，进过一次会记住，下次自动全屏（iOS Safari 不支持，按钮自动隐藏）
- 改完 JS/CSS 记得把页面里的 `?v=3` 递增，否则浏览器会用旧缓存
