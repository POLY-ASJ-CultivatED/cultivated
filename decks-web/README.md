# decks-web · 网页版 deck 生成链

这里是 2026-12 用 `guizang-ppt-skill`（瑞士国际主义版式 + Claude 字体）重做的六份网页 deck
和把它们转成 pptx / pdf 的脚本。站上 `site/files/` 下的四组登录稿就是从这里生成后拷进去的，
文件名保持不变，所以站点上的下载与 pdf.js 预览链接没有动。

- 生成脚本：`gen_en_main.py` `gen_teaser_en.py` `gen_teaser_zh.py` `gen_zh_brief.py` `gen_paper_en.py` `gen_paper_zh.py`
- 网页版：`en-main/` `teaser-en/` `teaser-zh/` `zh-brief/` `paper-en/` `paper-zh/` 下的 `index.html`
- 转换：`capture2x.mjs`（Playwright 2 倍图）→ `webdeck2pptx.py`（铺满 16:9 + 讲稿备注）→ `img2pdf.py` / `gen_pdf.mjs`

## 哪三样故意没入库

按仓库体积约定，只提交脚本与页面，下面三个目录在 `.gitignore` 里：

| 路径 | 体积 | 怎么找回来 |
|---|---|---|
| `decks-web/fonts/` | 8MB | 页面的 `@font-face` 指向这里；缺字体时自动走 `Noto Sans SC` / `PingFang SC` 回退栈，版式仍可用，字形不同 |
| `decks-web/preview/` | 1.7MB | 六张 deck 总览截图，只是给人看的，需要时重新截图 |
| `decks-web/*/images/` | 2.2MB | 与 `paper-deck/assets/*.jpg` 是同一批文件（md5 一致），需要渲染网页 deck 时从那拷过来 |

**不要为了「让 link 不红」把这三样加回 git**：字体是仓库里最大的一次性体积，图片与 paper-deck 重复。
