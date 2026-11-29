# CultivatED 站点 · 给代理的导航

改东西之前先读这三条，别的都不用记：

1. **源目录**是 `/sdcard/CultivatED/site/`（唯一可编辑的地方）。
   部署仓库 `/root/workspace/cultivated-site/` 是**拷贝产物**，不要直接改，改了下次部署会被覆盖。
2. **发布只用一个命令**：`node tools/ce.mjs deploy "改了啥"` —— 它自己 build 版本号、跑 check、拷贝、提交、推送、等线上生效。
   改完不部署等于没改；只部署不 check 会被 pre-commit 拦住。
3. **PPT 有两条独立流水线**（改 PPT 前看 `DECKS.md`）：
   中文 `/root/workspace/asj/deck.py → render.py → build_pptx.py`；英文 `/sdcard/CultivatED/deck_en.py → build_en.py`。

事实口径（别再从记忆里推）：英文版是**主版本**、中文版是给同学/中文老师的简读版；网站默认语言英文；
证据里出现人脸必须打码；部署只有 GitHub Pages 一处（`https://shawnsun-debug.github.io/cultivated/`）。
