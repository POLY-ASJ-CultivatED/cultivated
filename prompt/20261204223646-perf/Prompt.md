# 任务：给 CultivatED 站点做一次只读性能体检，产出数字基线

只读仓库，唯一允许写入：notes/perf-baseline.md（自己创建 notes/ 目录）。
不许改 site/、tools/、CHANGELOG.md，不许跑 deploy / build。

背景：用户报「网页每次切换都先出现中文再出现英文，而且很卡」。Lead 已定位语言闪烁
（静态 HTML 写中文 + 默认英文 + JS 换文）。你要做的是把「卡」的其余来源量化。

必须回答（每条都要 file:line 或命令输出支撑）：
1. 每个页面首屏要下载多少：HTML + CSS + JS 的字节数（分页面列，按 gzip 前后都行，注明口径）。
   重点：每页都加载的公共部分有多大（shared/content/data/catalogue/app/session），
   哪些页面还额外吃 charts/review/toc-rail/motion。
2. 字体：assets/fonts 总大小、首屏用到几个字重、有没有 preload，字体 swap 会不会导致二次重排。
3. 布局抖动（CLS）：`<img>` 缺 width/height 的数量，容器有没有 aspect-ratio。
4. 缓存：15 个页面 head 里的 `Cache-Control: no-store` 元标签来源与影响
   （会不会让回退/前进不能用 bfcache）。给证据，不要下结论说「应该删」。
5. 转场：motion.css 里 `@view-transition { navigation: auto; }` 的作用范围，
   普通 tab 切换会不会走视图过渡、代价是什么。
6. 首屏阻塞链：style.css(89KB) + motion.css(29KB) 是渲染阻塞的；脚本有没有 defer/async。

产出格式：一页 markdown，先给一张「每页字节数」表，再给「按影响排序的 5 个卡顿来源」，
每条带证据位置和一句话建议（不要动手改）。数字必须能复现：把用的命令写在文件末尾。
