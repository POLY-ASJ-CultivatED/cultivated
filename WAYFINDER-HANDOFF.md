# 徽章笔记阶段切换 · 交接文档

> 写于 2026-11-30。给接手的新会话/新代理看：这份文档说清「这件事走到哪了、定了什么、还剩什么、别踩什么坑」。
> 这是 wayfinder 地图的交接，不是站点代码交接；站点代码看 `HANDOFF.md`。

---

## 1. 一句话现状

用 `/wayfinder` 给「徽章笔记从 Our Climate 转入 Our Food」画了地图，地图和 5 张票建在 **GitHub 私有仓库 `ShawnSun-debug/cultivated-progress`**（不是 CultivatED 主仓库）。两张票已关（研究票、挑活动票），当前前线是两张对话票：站点页面形式（#4）、书面方案衔接（#5）；第 6 张笔记结构票被 #5 挡着。

站点本身一切正常：线上 200、版本 v83、最新提交 `1180778`。

---

## 2. 地图和票的状态（2026-11-30 实测）

追踪器：GitHub Issues，私有仓库 `ShawnSun-debug/cultivated-progress`。`gh` 已登录，标签已建好（wayfinder:map / research / prototype / grilling / task）。
子 issue API 在这个仓库返回 404，所以改用「地图正文任务列表 + 票正文 `Part of #1`」；原生 issue dependencies 能用。

| 编号 | 票 | 类型 | 状态 | 挡住它的票 |
|---|---|---|---|---|
| #1 | 徽章笔记：Our Climate → Our Food 阶段切换 | map | open | — |
| #2 | 清点 Our Climate 封存时的数字缺口 | research | **closed** | — |
| #3 | 挑定 Our Food 的第三个自选活动 | grilling | **closed** | — |
| #4 | 站点 Our Food 页放在哪、做成什么形式 | grilling | open，**已认领**（@me） | 无 → 前线 |
| #5 | 书面方案里 Climate → Food 的衔接逻辑怎么写 | grilling | open，未认领 | 无 → 前线 |
| #6 | 徽章笔记第五章改成什么结构 | grilling | open，未认领 | #5 |

地图链接：https://github.com/ShawnSun-debug/cultivated-progress/issues/1

> 注意：#4 已被认领（assignee = ShawnSun-debug），接手时若要解它，先确认这是你的会话；不然按规矩应该跳过已认领的票，去拿 #5。

---

## 3. 已经拍板的事（别再问第二遍）

1. **终点**：把整个阶段切换理顺——Our Climate 封存 + Our Food 启动，成果落到三处：徽章笔记第五章、12.18 书面方案一节、站点 Our Food 页。
2. **本地食材**：不加回来，只写手册出处，不算你们做过的行动。
3. **数字**：Our Food 的实践数字先留空位，不补数、不猜数；Our Climate 写清缺什么就封存。
4. **Our Food 自选三项**：无垃圾午餐＋自带水杯餐具（已做，归入不用重做）、过度包装＋购物清单（光盘行动挂靠，手册没有「光盘」原词，别写成手册要求）、本地市场调查（去市场认本地/进口食物，找可替代的多余物品）。堆肥箱、窗台种香料、冰箱节能、L3 图表、灾害地图、食物权漫画都没选。
5. **入门必做**（规则定死不用挑）：看食品标签找运输最远/最耗水的食物 + 查自来水能否直饮。
6. **手册三大板块 ≠ 站点四阶段**，两套东西别混；`story.html` 的四阶段不动。

---

## 4. 研究票 #2 的结论（完整版在 issue #2 第二条评论）

**已有（可直接写）**：8 人名单与分工；14 天窗口 11.09–11.22（只有窗口，无逐日数据）；素材 17:43；11 月账本 22 笔 ¥211.66（低碳 16 笔 ¥60.20，打车 6 笔 ¥151.46 单列，10 月对照 ¥788.51）；交通裁图 4 段 106 条；骑行截图 60 张（28 张可辨日期）；−69% 打车支出；步数 10 月均 5,095 / 11 月均 6,504；M9 六张过程图 + 8 页双语 PPT；关键日期 11.05 / 11.29 / 12.18 / 2027.05–06。

**可算但需用户点头才可写**：可辨日期骑行 28/60≈46.7%（别写「60 张都可查」）；低碳笔数 16/22≈72.7%、金额 ¥60.20/¥211.66≈28.4%（笔数金额别混）；10→11 月步数总量差 24,145；10 月步数达标率 16/31≈51.6%（11 月只有「连续 5 天」，算不出总天数）。

**缺（写清缺，不补不猜）**：★M10「减少百分比」——绝不能拿 −69% 顶（那是打车支出）；★14 天每日计数一个都没有；Level 3 碳足迹数值 + 30 天原始记录；电表/水表读数；M9 成品照片 + 反思；M10 调查范围/基线/行动后日均；M14 带日期照片 + 本地接收类别与投放规则；四项任务书面材料里的真实数字；11 月步数达标总天数；三段自拍的分段时长对不上（总 17:43 已有，别自行推第三段）。

**口径冲突（并列写，不合并不统一）**：10 月交通对照 ¥788.51 / ¥854.39 / ¥503 三个数并存但总额 ¥909 一致；11 月交通总额 ¥211.66（账本）vs ¥351.56/¥352（站点·PPT）；¥73.10 是骑行金额，站点 stats 却写「57 次骑行」，bikeRecords 是 60 张截图、transport 11 月骑行 24 笔，三处对不上。明规则：不得自行统一或编造，需用户拍板。

---

## 5. 站点与 PPT 现状（2026-11-30）

- 线上：https://shawnsun-debug.github.io/cultivated/ → HTTP 200
- 版本：页面 `?v=83`，`tools/.build-number` = 83
- 部署仓库：`/root/workspace/cultivated-site`，main @ `1180778`，工作区干净，线上与远端一致
- 源目录：`/sdcard/CultivatED/site/`，`node tools/ce.mjs check` 通过
- **发布坑**：`ce.mjs` 的 `LOCAL_ONLY` 排除表（在 `copyTree` 的 `fs.cpSync` filter 里生效）排除了 `assets/pdfjs/build/pdf.worker.mjs`、`files/videos`、`files/OurWorld-...-2026.11.22.*`。不要误排整个 `assets/pdfjs/build`（`pdf.mjs/pdf.renderer.mjs/pdf.sandbox.mjs` 是 PDF 预览要用的）。
- PPT 流水线：Leo 再生纸 `paper-deck/build_deck.py en|zh`（8 页 × 2 版）；main deck 预告版 `deck_teaser/build.py → render.cjs`（英 6 / 中 7，中文 `.cn` 专属 CSS，`page()` 给中文页加 `<body class="cn">`，render.cjs 的 body 正则是 `<body[^>]*>`）；中文简读版 `/root/workspace/asj/deck.py → render.py → build_pptx.py`。
- Leo 作品条目在 `site/assets/data.js` 用 `locales` 做中英切换，预览 `files/preview/leo-andrew-paper-{en,zh}/`，封面 `paper-leo-andrew-{en,zh}.jpg`；旧文件 `OurWorld-M9-Recycled-Paper-Leo-Andrew-2026.11.29.*` 仍存档但站点不引用。
- **后端源码未同步**：线上 Netlify 已是新的 `/api/*` 函数，手机 `netlify/functions/` 还是旧的；改后端前先从电脑同步。

---

## 6. 还没定的 / 下一步

1. **「重构现有结构」已澄清**（2026-11-30 用户确认）：指**站点导航/页面结构**，不是 wayfinder 票、不是笔记章节、不是文档格式。Our Food 的位置要通过重新组织现有导航解决，而不是新开一个孤立页面。**具体怎么重构仍未定（第 4 号票待解）；接手时先跟用户敲定方案再动站点。**
2. **#4 站点 Our Food 页**（已认领 @me，**暂缓未解**）：用户 2026-11-30 明确说「先不急我换个会话」，所以这张票认领了但没写 resolution、没关票。已知方向：重构站点导航/页面结构来容纳 Our Food；具体导航方案（换成徽章三大板块 / 加第四个标签 / 成果库分类页签 / 首页板块）我刚问了，用户没选就换会话了。**接手会话：先确认是接着解 #4（继续问导航方案），还是把认领释放回前线；别假装它已定。**
3. **#5 书面方案衔接**：Climate → Food 怎么写、自带水杯/光盘移动怎么不算改口、占位数字怎么标注。
4. **#6 笔记第五章结构**：被 #5 挡着，等 #5 关了再动。
5. **每会话最多解一张票**（research 除外）；解票流程：认领 → 写 resolution comment → 关票 → 地图 Decisions so far 加一行 gist+链接 → 任务列表勾掉 → 检查新前线。

---

## 7. 关键路径

- 徽章笔记（源）：`/sdcard/CultivatED/Food-Security-Climate-Change-Badge-中文笔记.md`（253 行）
- 同一份副本：`/sdcard/CultivatED/progress-repo/reports/04-BADGE-NOTES.md`
- 进度源：`/sdcard/CultivatED/progress-repo/reports/02-PROGRESS.md`
- 证据清单：`/sdcard/CultivatED/progress-repo/reports/03-EVIDENCE.md`
- 站点数据：`/sdcard/CultivatED/site/assets/data.js`
- 活动菜单草稿：`/sdcard/CultivatED/.badge-menu.md`（给「介绍全部 badge」那次用的）
- 站点交接：`/sdcard/CultivatED/HANDOFF.md`

---

## 8. 红线

- 数字、日期、金额必须来自已有证据，不得凑整或编造。
- 人脸打码；只公开交通记录裁图。
- 两套/三套口径并存时并列写「待用户拍板」，不擅自统一。
- 只改 `/sdcard/CultivatED/site/`；`cultivated-site` 是拷贝产物。
- 改完不部署等于没改；部署只用一个命令 `node tools/ce.mjs deploy "说明"`。
- 干活前先问用户（改动/写代码/删数据都要确认）；只读探查可以自主做。
