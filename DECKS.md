# PPT 流水线

| 版本 | 脚本 | 产物 | 页数 |
|---|---|---|---|
| 英文（主版本） | `/sdcard/CultivatED/deck_en.py` → `build_en.py` | `/sdcard/CultivatED/OurWorld-MainMission-*.pptx/.pdf` | 9 |
| 中文（简读版） | `/root/workspace/asj/deck.py` → `render.py` → `build_pptx.py` | `/root/workspace/OurWorld-主任务-*.pptx/.pdf` | 14 |
| Mission 9 再生纸 · 英文（主版本） | `/sdcard/CultivatED/paper-deck/build_deck.py en` | `site/files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx/.pdf` | 8 |
| Mission 9 再生纸 · 中文（简读版） | `/sdcard/CultivatED/paper-deck/build_deck.py zh` | `site/files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pptx/.pdf` | 8 |
| 预告版（HTML 渲染） | `deck_teaser/build.py` → `render.cjs` | `deck_teaser/out/{en,cn}.pdf` → `site/files/*Trailer*` | 6 / 7 |

再生纸的两版各自独立排版（中文版宋体标题、手动断句、加大行距，不用 mono 字体排中文）；站点作品条目用 `locales` 做中英切换，预览分别在 `files/preview/leo-andrew-paper-{en,zh}/`，封面 `assets/img/paper-leo-andrew-{en,zh}.jpg`。旧文件 `OurWorld-M9-Recycled-Paper-Leo-Andrew-2026.11.29.*` 仍在仓库里作存档，但已不被站点引用。

预告版是 HTML 排版 → Playwright 截图/打印。**坑：** 合页出 PDF 时必须把每页 `<head>` 里的 `<style>` 一起带上，
只抠 `<body>` 会让字号、衬线、页脚贴底、表格边框全丢，PDF 变成默认 32px 无衬线、内容挤在左上角
（站点预览页用 pdf.js 画 PDF，手机上就是这幅塌掉的样子，而 PNG 预览图是好的，很容易误判）。

Mission 9 使用 Pillow 渲染 1920×1080 页面，`python-pptx` 生成可编辑文字和图片，ReportLab 叠加隐藏中文文字层。页面图放在 `paper-deck/out/s01.png … s08.png`，站点预览图放在 `site/files/preview/leo-andrew-paper/01.jpg … 08.jpg`。

改完 PPT 要把成品、PDF、站点预览图一起更新：
`files/preview/{en,cn}/NN.jpg`、`files/preview/deck-{en,cn}.pdf`、`site/files/*.pptx|pdf`，然后 `node tools/ce.mjs deploy`。

注意：`build_en.py` 的页数应取自 `out_en/s*.png` 的数量，别再写死常量。

预告版中文页不是英文页的翻译腔：`deck_teaser/build.py` 里 `CN` 一组用 `.cn` 专属 CSS（宋体宽字距标题、左大数字右三小数字、编号列表、纵向年表），`page()` 会给中文页加 `<body class="cn">`，`render.cjs` 的 body 正则因此写成 `<body[^>]*>`。改中文版排版只动 CSS 的 `.cn` 段和 `CN` 内容。

## 中英原语漂移检查

两条流水线各自独立排版，但有 11 个语言无关的绘图原语
（`place / rule / track / sans / serif / mono / tw / sb / _f / _f2 / kick / marks`）本应逐字一致——
它们悄悄分叉，就是同一个 bug 要修两次。改完任一条流水线的原语后跑 `npm run check:decks`：

- 通过：11 个原语两边一致
- 失败：会打印哪几个漂了；要么两边同步，要么确认属语言差异、从 `tools/check_decks.py` 的 `GUARDED` 名单移出并写明原因
- 换机器时中文流水线不在默认路径，用 `DECK_ZH=/path/to/deck.py npm run check:decks`

页面配方（`s01–s09`、`head / title / para / play_card`）允许各不相同，不在检查范围内。

中文流水线的真身只有一个：`/root/workspace/asj/deck.py`。仓库根目录不要放副本（2026-12-02 已删掉一份停在 11-28 的旧拷贝）。

## 演示稿 token（两条流水线共用）

配色、字号、版心不再是稿子里的字面量，全部集中在仓库根目录 `deck_tokens.py`：

- 色板：`PAPER / INK / MOSS / ORANGE / RULE / DIM / CARD / PAPER2 / SCRIM / MOSS_LIGHT / MOSS_DIM / IMAGE_BACKING`
- 字号：`TYPE["hero"/"title"/"stat"/"section"/"label"/"lead"/"body"/"meta"]`，其余用 `fs(数字)` 取刻度
- 版心：`SPACE["margin"/"gutter"/"corner"]`，线宽 `STROKE["hair"/"rule"/"strong"]`

**改配色只改 `deck_tokens.py` 一处**，英文稿（`deck_en.py`）与中文稿（`/root/workspace/asj/deck.py`）同时生效。
中文稿通过 `sys.path.insert(0, "/sdcard/CultivatED")` 引用同一份。
再生纸稿（`paper-deck/build_deck.py`）也引用同一份，但取 `LIGHT` 浅色主题——它的卖点就是纸感，不跟主 deck 走深色。

```bash
python3 tools/check_decks.py   # 原语漂移 + token 检查（写死颜色/字号会被拦）
```

当前配色为「C · 墨底反相」：墨底 `(31,30,29)`、纸字 `(250,249,245)`、陶土强调 `(194,96,60)`。

改完稿子跑 `node tools/verify-decks.mjs`：重新渲染三份稿子，和上次确认过的基准逐字节比，画面变了就退出 1。
确认是想要的效果后 `--accept` 更新基准（只存哈希，`tools/.deck-baseline.json`）。
注意它走的是完整构建，会顺带重写 `site/files/` 里的 pptx/pdf。
