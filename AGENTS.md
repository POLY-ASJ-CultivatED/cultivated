# CultivatED 站点 · 给代理的导航

改东西之前先读这四条，别的都不用记：

1. **源目录**是 `/sdcard/CultivatED/site/`（唯一可编辑的地方）。
   部署仓库 `/root/workspace/cultivated-site/` 是**拷贝产物**，不要直接改，改了下次部署会被覆盖。
2. **发布只用一个命令**：`node tools/ce.mjs deploy "改了啥"` —— 它自己 build 版本号、跑 check、拷贝、提交、推送、等线上生效。
   改完不部署等于没改；只部署不 check 会被 pre-commit 拦住。
   发布前有四道硬门槛，任何一道不过都不动版本号、不搭副本：说明至少 6 个字且不能是 fix/更新 这类词；
   部署仓库不能有未提交改动（uploads/ 与 files/preview/up/ 除外）；`node --test tools/tests/*.test.mjs` 必须全过；
   `CHANGELOG.md` 必须有本版本条目（站点页面与资源完全没变时豁免，发布成功后会记住站点指纹）。
   写 `CHANGELOG.md` 时用 `## v<版本> — <日期>` 加几条要点；给人看的摘要仍写在 `site/changelog.html`。
   改完页面顺手拿视觉证据：`node tools/ce.mjs shoot --baseline` 建基线、`shoot --diff` 比对（有变化就退出 1），
   本地服务端口不一样时用 `CE_SHOOT_BASE=http://127.0.0.1:<端口>/site` 指路。
   现在 `check` 还会硬拦两类以前靠人记的事：任务详情四段（原文/理解/计划/成果）缺一段、
   `assets/data.js` 或 `assets/missions-data.js` 里引用的图片 PDF 不存在——都是直接失败，不是提醒。
3. **改样式前先读 `DESIGN-SYSTEM.md`**：颜色/字号/间距/圆角/动效只能取 token 档位，
   `node tools/check-design.mjs` 会拦写死值；改完 `--sync-doc` 同步文档表格。
4. **PPT 有两条独立流水线**（改 PPT 前看 `DECKS.md`）：
   中文 `/root/workspace/asj/deck.py → render.py → build_pptx.py`；英文 `/sdcard/CultivatED/deck_en.py → build_en.py`。

事实口径（别再从记忆里推）：英文版是**主版本**、中文版是给同学/中文老师的简读版；网站默认语言英文；
证据里出现人脸必须打码；部署只有 GitHub Pages 一处（`https://poly-asj-cultivated.github.io/cultivated/`）。

## 每次被触发先做这件事（开机检查）

**每个新对话、每次接手任务的第一步**，先跑：

```
node tools/progress-read.mjs
```

- 输出 `UNCHANGED` → 归档没变化，直接干活，不要复述它的内容。
- 输出 `CHANGED` → 私有归档仓库的 `progress.md` 变了，**先把打印出来的内容读完**再动手；需要全文时读
  `/sdcard/CultivatED/progress-repo/progress.md`。
- 退出码 `2` → 网络或凭据问题，不代表「没变化」；一句话说明即可，不要吞掉。

这条已经从「靠记住」变成「机器拦」：`build` / `check` / `deploy` 一开头都会自动跑一次（`--quiet`），
归档变了会直接打印一大段提示；网络挂了只提示一行、绝不阻断发布。CI 副本里没有 `progress-repo/`，会自动跳过。

**每次 `deploy` 必须把进度写进私有仓库**：`node tools/ce.mjs deploy "..."` 已内置归档同步
（`tools/sync-progress.mjs` → `tools/gen_progress.py` 生成 `progress.md`，推到
`ShawnSun-debug/cultivated-progress`）。归档推送失败会打印原因，**不要当没发生**；
同步脚本会先 `fetch + reset --hard origin/main` 与远端对齐（远端有 Actions 定时自动提交，
不对齐必然 push 被拒）。

## 体积纪律（2026-12 瘦身后）

- 归档仓库只镜像**代码和文档**：`视频素材/`、`site/files/`、`paper-deck/`、`deck_teaser/`、`netlify/node_modules`
  以及 pptx/pdf/xlsx/jpg/png/mp4/字体都在 `tools/sync-progress.mjs` 的 `SKIP_REL`/`SKIP_EXT` 里排除。
- 大素材别往工作区根目录丢；确需留存就放 `视频素材/` 这类已被排除的目录。
- 删任何文件前先跑 `grep` 确认没被 html/js/css 引用，并核对 `realpath`；判断不了就先问。
