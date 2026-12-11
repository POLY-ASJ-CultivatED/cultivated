# CultivatED 工作区 · 交接文档（2026-12-03 · v182）

- **交接时间**：2026-12-03
- **工作区**：`/sdcard/CultivatED`
- **线上版本**：**v182**，`https://poly-asj-cultivated.github.io/cultivated/` 返回 200，页面盖章 `?v=182`
- **部署仓库**：`/root/workspace/cultivated-site`，main @ `cc00f1b`，工作区干净
- **本文替代**：2026-11-30 的 v88 版（那一版里的旧域名 `shawnsun-debug.github.io`、v88 状态、旧工具清单都已过时）

> **读法**：先读 §0§1 知道现状；动站点读 §3–§6；要发布读 §7（顺序错了会发出旧内容）；跟用户沟通读 §10。

---

## 0. 30 秒知道这是什么

**ASJ 琶洲校区初中组**参加 **OurWorld 全球挑战**（减碳主题）的**证据档案站 + 交付材料生产线**。

一句话：把减碳做成别人能自己查的证据。一张 A1 海报、一支 60–90 秒竖屏视频，共用一个「来宾能自己查」的数据内核；网站是这套证据的公开门面。

工作区里同时有四套交付物：

1. **静态网站**（`site/`，纯 HTML/CSS/原生 JS，无框架无构建）→ GitHub Pages。
2. **英文主稿 PPT**（9 页）与**中文简读稿**（12 张渲染页）。
3. **再生纸组员作品 PPT**（Leo + Andrew，中英各 8 页）。
4. **预告片 PPT**（HTML 排版 → 截图合页，英 6 / 中 7 页）。

另有 **Netlify 后端**（`netlify/`）：组员上传通道 + 公开/私下分离的反馈流 + 站长后台。2026-12-03 实测 `https://cultivated-upload.netlify.app/` 返回 200。

**关键日期**：2026-12-18 交 OurWorld 书面方案；2027 年 5–6 月跨校登台。

**用户**：初二学生 Shawn，不写代码，靠 AI 做项目。要求：说人话、动手前先讲清要改什么、改或删文件前先确认、别碰支付类 App。

---

## 1. 当前状态（2026-12-03 逐项实测）

| 检查项 | 结果 | 怎么验的 |
|---|---|---|
| 线上站点 | **200**，盖章 `?v=182` | `curl` 首页与页面 |
| `tools/.build-number` | **182** | `cat` |
| 部署仓库 | main @ `cc00f1b`，工作区干净 | `git log` / `git status --porcelain` |
| 未发布改动 | **0** | `node tools/ce.mjs pending` |
| `ce check` | **通过**（版本/链接/JS 语法/CSS 配平/文案规则） | `node tools/ce.mjs check` |
| 设计检查 | **通过**，写死值会被拦（硬模式，无基准文件） | `node tools/check-design.mjs` |
| 单测 | **64 条全过** | `node --test tools/tests/*.test.mjs` |
| 三份稿子画面 | 与基准一致（9 + 12 + 16 张） | `node tools/verify-decks.mjs` |
| 稿子 token 检查 | 通过（11 个受保护原语一致 + 无写死颜色字号） | `python3 tools/check_decks.py` |
| 站内页面 | 13 个顶栏页 + 5 个成果库子页 | `ls site/*.html site/artifacts/*.html` |
| 组员上传 | `uploads/index.json` 的 items 为空（当前 0 条） | 读文件 |
| Netlify 后端 | **200** | `curl` |

**徽章进度**：`Our Climate`（11 月）已做完并封存；**12 月转入 `Our Food`**；`Our World` 未开始（站上是灰位）。

**两套阶段维度不可混**：徽章三板块决定成果库与故事页；项目四阶段（打底 / 定型 / 执行 / 登台）只出现在故事页和团队页。

---

## 2. 这一轮（12-01 → 12-03）做了什么

站点从 v88 走到 v182，共 94 个版本。近期 20 版按时间倒序：

| 版本 | 内容 |
|---|---|
| v182 | 这一轮的坑改成机器检查：pending / 版本改号 / 词表写入 / 稿子画面校验 |
| v181 | 动效第二波：补齐第一轮没覆盖的 12 处交互 |
| v180 | **Our Food 板块落地第一步**：故事页加「市场调查怎么记」记录格，三项自选按实情标注 |
| v179 | 几条「靠记性」的规矩改成机器拦，修掉一处陈年补丁 |
| v178 | 语言切换与阅读模式转场统一到 `var(--m-move)` |
| v177 | **再生纸稿接入设计 token**（浅色主题），三份稿子共用来源 |
| v176 | 卡片进详情页改成真正的共享标题转场 |
| v175 | **演示稿接入设计系统**：配色统一「墨底反相」，`deck_tokens.py` 成为唯一来源 |
| v174 | 交互回执层：全站可交互元素补按压/悬停反馈 |
| v173 | **设计系统固化** + 全站 CSS 收干净 + 站点专用 skill |
| v172 | 清掉英文模式下冒中文的几处，补齐公共取词 |
| v171 | 中央文案表整并：1286 → 698 条，130.3 → 91.9 KB |
| v170 | 任务卡整张可点，任务详情重排成四段（原文 / 理解 / 计划 / 成果） |
| v169 | 前端公共小工具收成 `site/assets/shared.js`（`esc` / `auth` / `when`） |
| v168 | **发布四道硬门槛**，落在 `tools/lib/release-gates.mjs` |
| v167 | `site/changelog.html` 补齐 v143–v166 |
| v166 | **整站文案改写**：首页、纸迹、任务、成果库、故事页、团队、反馈 |
| v165 | 11 个页面的顶栏收成 `site/_partials/nav.html` 单一来源 |
| v164 | deck 画图原语加漂移检查（AST 比对 11 个受保护原语） |
| v163 | 语言系统重构：PPT 五条流水线改为客观陈述；站点词表重建 |

完整记录在 `CHANGELOG.md`（稠密版，给人看的摘要仍在 `site/changelog.html`）。

---

## 3. 站点结构

```
site/
├─ index.html        首页
├─ works.html        成果库（三阶段枢纽，按日期自动定位当前阶段）
├─ evidence.html     证据库
├─ story.html        三份故事的总入口
├─ story-our-climate.html   已封存阶段的故事
├─ missions.html / mission.html   任务列表与详情
├─ team.html / feedback.html / changelog.html
├─ admin.html / preview.html / artifacts.html
├─ artifacts/        成果库子页（our-climate / our-food / our-world / story-food / story-world）
├─ _partials/        nav.html、footer.html（只服务构建，不进副本）
└─ assets/           style.css、content.js（词表）、data.js、shared.js、motion.css
```

当前阶段定位规则在 `site/assets/data.js` 的 `badgePhases`：Climate 从 2026-01-01、**Food 从 2026-12-01**、World 无日期（灰位）。阶段页各自独立，不再用 `?phase=` 参数；成果库默认高亮按日期算出的当前阶段，「跳到当前阶段」按钮滚到那张卡。

作品 7 条，全部 `phase: "climate"`。数字口径有三套并存（站点 stats / 账本核定 / PPT），**这是已知问题，改之前必须问用户，不要自己统一**。

---

## 4. 改文案与界面

- **别手改 `site/assets/content.js`**（近三千行）。用：
  `node tools/i18n-set.mjs k1294 --zh "中文" --en "English"`。
  一次写中英两条，重复键、破折号、第一人称、含糊词会被当场拒绝；整份文件的 JSON 合法性也会在写盘前复核。
- 文案禁用规则只有一份：`tools/lib/copy-rules.mjs`，`check-copy` 与 `i18n-set` 共用，别再抄第二份。
- 顶栏与页脚是 `site/_partials/` 单一来源，改完跑同步脚本（`tools/sync-partials.mjs`）再发布。
- 公共小工具在 `site/assets/shared.js`（`esc` / `auth` / `when`），16 个页面都先引它。
- 站点样式只能取 token：颜色、字号、间距、圆角、动效时长都走 CSS 变量，`node tools/check-design.mjs` 会拦写死值。
- 改样式前先读 `DESIGN-SYSTEM.md`（含配色规则、字号档位、动效选择表、反模式清单）。

---

## 5. 设计系统与动效

- **`DESIGN-SYSTEM.md`**：审美三原则、使用顺序、颜色/字号/间距/圆角规则、动效选择表、组件配方、反模式，外加自动同步的 token 表格。
- **校验**：`node tools/check-design.mjs` 默认出报告；`--update-baseline` 更新基线；`--sync-doc` 同步文档表格；`--verify-doc` 检查文档与代码是否一致。
- **硬模式**：`tools/.design-baseline.json` 不在时，任何写死值直接失败（当前就是硬模式）。
- **动效**：`site/assets/motion.css` + `--m-*` 变量；图标切换、卡片进详情、语言切换、阅读模式、灯箱等都已接入统一时长与曲线。
- 站点专用 skill 已安装（`~/.agents/skills/cultivated/`），改这个仓库时优先走它。

---

## 6. 演示稿（三条流水线）

| 稿子 | 链路 | 产物 |
|---|---|---|
| 英文主稿 | `deck_en.py` → `build_en.py` | 9 页 PNG + PDF（`site/files/`） |
| 中文简读稿 | `/root/workspace/asj/deck.py → render.py → build_pptx.py` | 12 张渲染页 + PPTX |
| 再生纸稿 | `paper-deck/build_deck.py en|zh` | 中英各 8 页 PPTX/PDF + 渲染图 |

- **配色与字号唯一来源**：仓库根目录 `deck_tokens.py`。主稿用深色主题（墨底反相：底色 31,30,29 / 字 250,249,245 / 陶土 194,96,60），再生纸稿用 `LIGHT` 浅色主题。
- **改配色只改 `deck_tokens.py`**，三份稿子同时生效。
- `python3 tools/check_decks.py`：AST 比对 11 个受保护原语（两条主链必须一致）+ 拦写死颜色与裸字号。
- `node tools/verify-decks.mjs`：重新渲染三份稿子，与基准逐字节比，画面变了退出 1；`--accept` 更新基准（基准只存哈希，`tools/.deck-baseline.json`）。注意它会顺带重写 `site/files/` 里的 pptx/pdf。
- 详细约定在 `DECKS.md`。

---

## 7. 发布流程（顺序不能错）

```bash
cd /sdcard/CultivatED
node tools/ce.mjs check                    # 先看干净不干净
node tools/ce.mjs pending                  # 看这次会动哪些文件
node tools/ce.mjs deploy "这次改了什么"     # 构建版本号 → 四道门槛 → 换树 → 推送 → 等线上
```

**四道硬门槛**（任何一道不过都不动版本号、不搭副本）：

1. 说明至少 6 个字，且不能是 fix / 更新 / 改一下 这类词；
2. 部署仓库不能有未提交改动（`uploads/`、`files/preview/up/` 除外）；
3. `node --test tools/tests/*.test.mjs` 必须全过；
4. `CHANGELOG.md` 必须有本版本条目（站点完全没变时按指纹豁免）。

**辅助命令**：

- `node tools/ce.mjs changelog --next` → 下一个版本号。
- `node tools/ce.mjs changelog --renumber v177` → 版本号被并发会话顶掉时，把写好的条目改成当前版本并挪到最前。
- `node tools/ce.mjs pending` → 按发布规则比源目录与副本，`?v=` 后缀不算改动。

**部署范围**：只发 `site/`。仓库根目录的工具、文档、`deck_tokens.py` 不上线，别用发布来验证工具改动。

**归档**：每次 deploy 自动同步私有归档仓库（`progress-repo/` → `ShawnSun-debug/cultivated-progress`）。归档变了会打印提示，按提示读完再动手；推送失败会打印原因，不要当没发生。

**多会话并发**：同一仓库常有别的会话同时在改，版本号会被顶掉。发布前重新读 `tools/.build-number` 和 `CHANGELOG.md`，撞号就 `--renumber`。

---

## 8. 验证清单（动完跑一遍）

```bash
node --test tools/tests/*.test.mjs         # 单元测试
node tools/ce.mjs check                    # 版本/链接/语法/配平/文案
node tools/check-design.mjs                # 写死值
python3 tools/check_decks.py               # 稿子原语与 token
node tools/verify-decks.mjs                # 三份稿子画面
node tools/ce.mjs shoot --diff             # 页面截图比对（可选）
```

截图基线在本地，需要时 `shoot --baseline` 重建；本地服务端口不同时用 `CE_SHOOT_BASE`。

---

## 9. 还没做完的

1. **Our Food 真实数据**：故事页第 04 节的记录格还空着（日期/地点/商品/产地/本地或进口/价格与包装/照片编号 + 三个记录位）。要真去市场看、拍照，再把数字填回去。页面自己写着「数字先留空，做了什么写什么」。
2. **三项自选只定了市场调查**；无垃圾午餐、过度包装与购物清单两项等小组讨论，页面上已按此标注。
3. **Our World** 尚未开始。
4. **12-18 书面方案**：`PROPOSAL-2026-12-18.md` 有初稿，需要继续推进。
5. **三套数字口径**待统一，属内容决策，先问用户。
6. 动效与设计系统已固化，后续新元素直接套 token 即可，无需再做一次性调整。

---

## 10. 规矩与红线

- 源目录只有 `site/` 可编辑；部署仓库是拷贝产物，不要手改。
- 改或删文件前先确认；只读探索不用批准。
- 证据里出现人脸必须打码。
- 英文版是主版本，中文版是给同学和中文老师的简读版；网站默认英文。
- 不碰支付、银行、钱包类 App。
- 回复用户时先给结论、说人话，不贴代码与日志；数字用卡片，不堆表格。

---

## 11. 环境与已知坑

- **别用会匹配到自己的 pkill 模式**：`pkill -f "http.server 8765"` 会把执行它的那条命令一起杀掉，表现为命令静默不执行。用 `pkill -f "[h]ttp.server 8765"` 或按 PID。
- **开机检查**：每个新会话先跑 `node tools/progress-read.mjs`；输出 CHANGED 就先读归档内容，再动手。
- **上传物只在部署仓库**：`uploads/`、`files/preview/` 在源目录是占位，判读「文件不存在」前先看部署仓库。
- **部署有延迟**：线上生效通常 1–5 分钟，`deploy` 会轮询等待；超时不一定失败，手动 `curl` 复核。
- **并发会话**：计数器和 CHANGELOG 会被别人推进，发布前重新核对。
- 命令行启动的 dsh 读不到 App 写的凭据文件；需要凭据时由用户侧提供。

---

## 12. 目录地图

```
/sdcard/CultivatED/
├─ site/                唯一可编辑的站点源目录
├─ tools/               ce.mjs、检查器、同步器、单测（tests/）
├─ paper-deck/          再生纸稿流水线
├─ deck_en.py           英文主稿
├─ deck_tokens.py       三份稿子的配色/字号唯一来源
├─ netlify/             上传后端
├─ progress-repo/       私有归档仓库（由 deploy 自动同步）
├─ docs/                ADR 决策记录与规则草稿
├─ AGENTS.md            给代理的四条导航
├─ DESIGN-SYSTEM.md     设计系统
├─ DECKS.md             演示稿约定
├─ CHANGELOG.md         稠密版更新记录
├─ PROPOSAL-2026-12-18.md   书面方案
├─ Food-Security-Climate-Change-Badge-中文笔记.md  徽章手册中文摘要
└─ HANDOFF.md           本文
```

---

## 13. 接手第一步

1. `node tools/progress-read.mjs` → 归档有变化就先读完。
2. `cat tools/.build-number`、`node tools/ce.mjs pending` → 知道版本与有没有未发布的改动。
3. `node tools/ce.mjs check` → 确认基线是干净的。
4. 跟用户确认这条线：**Our Food 真实数据**、**12.18 书面方案**、还是**站点/设计调整**。
5. 没得到确认前：不要 push、不要动部署仓库、不要重装依赖。

---

## 14. 速查

| 项 | 值 |
|---|---|
| 线上站点 | `https://poly-asj-cultivated.github.io/cultivated/`（200，v182） |
| 部署仓库 | `/root/workspace/cultivated-site`，main @ `cc00f1b` |
| Netlify 后端 | `https://cultivated-upload.netlify.app`（200） |
| 当前版本 | `tools/.build-number` = 182 |
| 检查 | `node tools/ce.mjs check` |
| 未发布检测 | `node tools/ce.mjs pending` |
| 版本改号 | `node tools/ce.mjs changelog --renumber vNNN` |
| 写词表 | `node tools/i18n-set.mjs k1294 --zh "…" --en "…"` |
| 设计检查 | `node tools/check-design.mjs` |
| 稿子检查 | `python3 tools/check_decks.py` / `node tools/verify-decks.mjs` |
| 截图 | `node tools/ce.mjs shoot`（`--baseline` / `--diff`） |
| 徽章阶段 | Climate 已封存 → **Food 进行中** → World 未开始 |
| 作品数 | 7 条，全部 `phase: "climate"` |
| 8 人 | Kellie、Shawn、Leo、Andrew、Nathalie、Sunny、Dora、Ann |
| 老师 | George |

---

*写完这份文档时：线上 v182 正常，`ce check` 通过，`pending` 报告无未发布改动，三份稿子画面与基准一致。
剩下的事不在代码里：Our Food 的记录格要真的去市场填，填之前它一直是空的。*
