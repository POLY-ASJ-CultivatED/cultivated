# CultivatED 站点体验审计（使用者视角）

**审计方式**：3 个只读审计员分头查（信息架构 / 使用流程 / 观感）+ Lead 独立复核关键结论。
**判定：fix-first**——站点骨架是成立的，问题都出在「指向」和「兜底」，不需要 rethink 重做。

---

## 一、一句话结论

页面没有「进不去」的问题，但有三个真坏的地方：**反馈提交在线上会被浏览器拦掉**、**任务详情参数写错会静默显示成另一个任务**、**深层页面回不到上一级**。

---

## 二、P0（必须先修，且已复验）

### P0-1　反馈提交在线上大概率被跨域拦掉——唯一的反馈通道等于不存在
- **实测**：`OPTIONS https://cultivated-upload.netlify.app/api/feedback`（Origin 设为 `https://poly-asj-cultivated.github.io`）→ `HTTP/2 204`，响应头有 `vary: Origin`，**但没有 `access-control-allow-origin`**。`access-control-allow-methods: POST, OPTIONS` 和 `allow-headers: content-type` 都在，唯独缺最关键的放行头。
- **后果**：从 GitHub Pages 站提交时，浏览器预检不通过，请求被拦，用户看到的是一次失败。
- **证据**：`curl -X OPTIONS` 实测响应头（本文件同目录可复现）；`site/assets/feedback.js` 里接口地址为 `https://cultivated-upload.netlify.app/api/feedback`。
- **改法**：服务端返回 `Access-Control-Allow-Origin: https://poly-asj-cultivated.github.io`（或按 Origin 回显白名单）。**这是本次收益最大的一处改动。**

### P0-2　`mission.html` 参数无效时静默显示成另一个任务
- **代码**：`site/assets/mission.js:30` → `return m && CE.missionDetail[m] ? m : "m9";`
- **后果**：`?m=` 写错、任务被删、链接被截断，页面都不报错，而是**平静地显示 M9**。老师看到的是错的任务，还以为内容本来如此。
- **改法**：参数无效时显示「没找到这个任务 + 去全部任务」的兜底页，同时 `noindex`。

### P0-3　顶栏只承认 3 个内容区，另外 3 个只能从页脚进
- **现象**：`site/_partials/nav.html` 只有 首页 / 纸迹 / 成果库 三个标签；完整故事、任务、关于我们、更新日志只在 `site/_partials/footer.html`。
- **后果**：从首页进成果库看完，想去「任务」看推进过程，顶栏没有，得滚到底部；小屏下页脚很远，等于断线。
- **改法**：顶栏加「任务」；或第三格改成下拉，收编 完整故事 + 任务。

### P0-4　深层页面没有面包屑（唯一例外是反馈页）
- **现象**：逐页扫描无 `breadcrumb` / `back-link`；`artifacts/our-food.html`、`mission.html?m=…`、`story-our-climate.html` 进去后只能靠浏览器后退。
- **例外**：`feedback.html` 尾部有「先不发了，返回成果库 →」，是全站唯一一条显式退路。
- **改法**：做一个面包屑组件，所有深层页共用（`成果库 / Our Food`、`任务 / 手工再生纸`）。

---

## 三、P1（该修，影响观感与信任）

| 编号 | 问题 | 证据 | 改法 |
|---|---|---|---|
| P1-1 | 首页与「完整故事」页 H1 完全相同，点进去像没跳转 | 两页 `<h1>` 均为「把减碳做成可核对的证据」 | 故事页换成过程性标题 |
| P1-2 | 提交失败时直接把英文 `Failed to fetch` 甩给中文用户，且文案暗示内容已保留 | `site/assets/feedback.js:105` | 失败分流：网络/校验/限流三类人话提示 |
| P1-3 | 页脚「提交作品」指向 `feedback.html`，顶栏同名按钮指向外部上传站，同名不同地 | `site/_partials/footer.html:29` vs `index.html:39` | 页脚改文案为「填写反馈」 |
| P1-4 | 完整故事 11 章读完直接接页脚，没有「看证据 / 看成果 / 下一篇」 | `story-our-climate.html` 末段无出口 | 文末加三条去向卡 |
| P1-5 | 语言切换只有地球图标，无可见文字 | `site/_partials/nav.html` | 图标旁常驻 `中 / EN` |

---

## 四、P2（记着就行）

- **P2-1 重定向壳无引用**：`story.html` → `story-our-climate.html`、`works.html` → `artifacts.html`，都带 `noindex` + canonical，零入链。这是老链接兼容壳，**不是断链**，保留成本低。站点没有 `sitemap.xml` / `robots.txt`。
- **P2-2 标签不自解释**：「纸迹」「成果库」很文艺，第一次来的老师未必知道「纸迹」＝过程证据。
- **P2-3 小屏顶栏余量薄**：360px 宽下 brand + 3×48 tab + 提交图标 + 语言按钮 ≈ 340px；≤560px 时「提交」文字被隐藏只剩图标（`style.css:1864`）。320px 必挤。
- **P2-4 反馈结果条在按钮下方**，手机上提交后可能看不到。

---

## 五、页面地图（事实底稿）

18 个 HTML = 13 个顶层 + `artifacts/` 下 5 个：

| 类别 | 页面 | 入口 |
|---|---|---|
| 顶栏可达 | index 首页 / evidence 纸迹 / artifacts 成果库 | 顶栏 3 个标签 |
| 只有页脚可达 | story-our-climate / missions / mission / team / changelog / feedback | 页脚「完整故事 / 任务 / 关于」 |
| 成果子页 | artifacts/our-climate、our-food、our-world | 成果库、首页、页脚 |
| 内部·兼容 | admin、preview、story、works | team / JS 内部引用；后两个零引用 |

首页实际把任务、团队、更新日志、三个子页、反馈全推了出来，所以**全站没有不可达页面**——IA 的毛病在反向：离开首页后回不来。

---

## 六、做得好的地方（别改坏）

1. `feedback.html` 的表单设计是全站最成熟的一页：只有正文必填、3000 字计数、隐藏 `source` / `lang`、空值与超长校验带 `aria-invalid`、隐私说明具体到机制（公开 GitHub Issue / 联系方式私下存 / 90 天删）、有成功态和「先不发了」的退路。
2. 设计 token 100% 合规：`node tools/check-design.mjs` → `✓ 设计值全部走 token（122 个 token 定义）`。
3. 全站**没有内部死链**（校验只命中 `_partials/` 模板本身和 `<base>` 行）；`files/` 里引用的 PPTX 都真实存在。
4. 老链接用 noindex 跳转壳兜住，没有直接删页面。

---

## 七、观感：底子是规范的，问题是每页一套骨架

- 10 个内容页出现 **6 种 hero 类名**（`hero` / `hero-story` / `mx-hero` / `cl-hero` / `phase-hero` / `feedback-main`），`style.css` 里另有 hero / hero-grid / hero-copy / hero-actions / hero-side / hero-figure / hero-strip / hero-story / page-head 九套相关定义。**同一站不同页的「第一屏」长得不一样**，这是观感不一致的最大来源。
- 动效有**两套并存**：`motion.css` 走 `.ce-motion` 门控，`style.css` 里还有一套 `.reveal`，容易出现同一种卡片在两页动法不同。
- 页面脚本 7 种组合（基线 6 个脚本 + 按页加 1–3 个），属合理分页加载，不算缺陷。
- 顺序建议：**先统一 hero 骨架，再动单页细节**，反了会白干。

---

## 八、建议落地顺序

1. **P0-1 补 CORS 头**（一处配置，恢复唯一反馈通道）。
2. **P0-2 mission 兜底 + P1-2 失败文案分流**（同一处代码，一次做完）。
3. **P0-3 顶栏加「任务」+ P0-4 面包屑组件**（组件级，全站受益）。
4. 再谈观感统一（hero 骨架），最后才是单页细节。

---

## 九、修复状态（2026-12-03 结清）

拆成 6 张票（`.scratch/site-ux-fixes/issues/`），已全部落地并上线 **v195**：

| 票 | 内容 | 状态 |
|---|---|---|
| 01 | 反馈提交跨域放行 + 失败提示中文分类 | ✅ 已上线（含 Netlify functions 单独发布） |
| 02 | 任务详情参数无效显式兜底，不再静默回落 M9 | ✅ 已上线 |
| 03 | 顶栏加「任务」、语言按钮可见「中/EN」、修 561–680px 与 ≤400px 溢出 | ✅ 已上线 |
| 04 | 页脚「提交作品」→「填写反馈」（新 key k1309，顶栏 k0661 未动） | ✅ 已上线 |
| 05 | 故事页换 H1 + 文末三条去向卡 | ✅ 已上线 |
| 06 | 成果子页 / 任务详情 / 故事页面包屑 | ✅ 已上线 |

线上验收：顶栏 4 标签在、子页面包屑在、故事页新 H1 在、`OPTIONS /api/feedback` 对线上来源返回 `Access-Control-Allow-Origin`、陌生来源不放行。

**仍未做**：hero 骨架统一（观感那条）。它横跨 10 个页面的 hero 结构，需走「先并存、再逐页迁移、最后删旧」三步，不适合塞进这一批，留待下一轮单独开票。

---

### 第二轮：hero 骨架统一（2026-12-03，已完成，已上线 v205）

| 票 | 内容 | 状态 |
|---|---|---|
| 07 | 定 hero 骨架合同 + Our Food 试点 | ✅ |
| 08 | 成果三子页 + 故事页迁移 | ✅ |
| 09 | missions/mission/changelog/evidence/team/feedback 六页迁移 | ✅ |
| 10 | 删旧外壳 + 文档同步 | ✅ |
| 11 | netlify/public 对齐 + 发布说明 | ✅ |

最终状态：**13 个页面全部使用 `page-hero > wrap.page-head`，旧外壳 `hero-story` / `mx-hero` / `cl-hero` / `phase-hero` 在页面与线上均残留 0**。首页保留 56px 的落地页大 hero（有意差异），其余内容页 h1 统一 48px。

线上证据（v205）：13 页 `section.page-hero` 覆盖率 100%（首页除外，属设计例外）；1440 / 390 两档逐页核对横向溢出均为 0；反馈表单双栏结构未受影响；任务页无参数时仍走兜底页。

**仍遗留**：
1. 手机端（≤680px）顶栏品牌名「CultivatED」被隐藏，只剩一个红点。
2. 顶栏四个标签在桌面端也只有图标、没有文字。
3. `phase-top` / `mx-*` 等修饰类仍在使用，未随外壳一起清理（留着无害）。

---

## 十、未验证项

5 张票（`.scratch/hero-unify/issues/`）：

| 票 | 内容 | 状态 |
|---|---|---|
| 07 | 定 hero 骨架合同 + Our Food 试点 | ✅ 已上线 |
| 11 | netlify/public 与线上对齐 + 发布说明 | ✅ 已完成（未再部署） |
| 08 | 成果三子页 + 故事页迁移 | ⚠️ 三子页已上线，**故事页未迁** |
| 09 | missions/mission/changelog/evidence/team/feedback 六页迁移 | ⬜ 未开始 |
| 10 | 删旧外壳 + 文档同步 | ⬜ 未开始（依赖 08、09 完成） |

已上线部分（v200）：成果库三页统一为 `page-hero > wrap.page-head`；眉题由重复页名改为阶段标签（PHASE 01 · BASE DATA / PHASE 02 · OPTIONAL ACTIONS / PHASE 03 · NOT STARTED）；顶部 150px 死区收窄；右栏补说明卡；骨架合同写入 `DESIGN-SYSTEM.md`。

**已知遗留**：
1. 故事页（`story-our-climate.html`）仍是 `hero-story` 旧壳，尚未迁移。
2. missions / mission / changelog / evidence / team / feedback 六页仍是旧壳，全站第一屏尚未完全一致。
3. 手机端（≤680px）顶栏品牌名「CultivatED」被隐藏，只剩一个红点，用户不知是哪个站。
4. 顶栏四个标签在桌面端也只有图标、没有文字，与「纸迹/成果库 不自解释」那条审计结论叠加后更依赖图标猜测。

---

## 十、未验证项

- 没有做真机 / 窄窗截图；观感结论基于 CSS 与 HTML 源码（环境无 chromium/playwright）。
- 未在浏览器里做真实提交，CORS 结论来自 `curl -X OPTIONS` 的实际响应头。
- 外部上传站（netlify）的提交流程未走查。
- 线上部署版本与本地源码未逐页比对。
