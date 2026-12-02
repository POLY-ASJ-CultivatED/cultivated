# CultivatED 设计与动效审计 · 改动方案

> 审计基线：线上 v87（`site/` 内各页 `?v=87`）；审计日期：2026-12（本轮）。
> 依据：`design`（骨架 A/B/C + `emil-design-eng`）、`motion`（`improve-animations` + `AUDIT.md` / `PLAN-TEMPLATE.md`）。
> 本文件**只写方案**：审计过程未修改 `site/` 下任何文件，未运行 build / check / deploy。
> 执行方按本文件改完本地文件后，由 lead 统一上传发布。**发布命令仍是 `node tools/ce.mjs deploy "说明"`**，版本号只由 `ce build` 递增。

---

## 0. 审计范围与事实底稿（recon）

| 项 | 事实 |
|---|---|
| 技术栈 | 纯 HTML/CSS/原生 JS，无框架、无动画库（ADR 0001 明令不引入） |
| 动效落点 | `assets/motion.css`（460 行）、`assets/motion-tokens.css`（53 行）、`assets/motion.js`（281 行）、`assets/story-rail.js`（38 行）、`assets/style.css` 第 1401–1500、1649–1665 行、`assets/app.js` 第 780–970、1060–1096 行 |
| 令牌体系 | 两套：`--d-*` / `--ease-*`（`motion.css:10-21`）与 `--m-*`（`motion-tokens.css:6-36`）；**所有页面 `<html data-motion="claude">`**，所以兼容层 `motion.css:379-461` 实际全程生效，不是「可选升级」 |
| 高频交互 | 顶栏三 tab（点按/键盘/手机长按 180ms 拖动）、语言按钮、Submit 二级菜单、筛选 chip、三阶段卡切换；低频：故事页阅读进度、返回顶部、跨页转场 |
| 频率结论 | 顶栏与 tab 切换属于「 tens/day 」，**必须瞬时响应**；故事进度属于持续状态指示，可用 scroll-driven，但**不能每帧写布局属性** |
| 站点气质 | 纸感米白 + 近黑字 + 单一陶土强调色的证据档案站 → 克制、清脆、无回弹；spring 只留一个时刻 |

**红线复核（全部保留，方案不触碰）**：三个磨砂胶囊 tab、手机长按约 180ms 拖动切换、键盘方向键、桌面只点按不拖动、Submit 二级菜单、语言按钮、320/360/390px 不溢出；三份 Full story 的粘性进度链与章节高亮保留并增强；英文主版本、中文简读版；不编数字/日期/金额；人脸打码；不改任何事实文案。

---

## 1. 优先级总览

| # | 类型 | 级别 | 位置 | 一句话 |
|---|---|---|---|---|
| **M1** | 动效 | **HIGH** | `motion.css:279-284, 353-360, 423-430` | `data-motion` 常开导致**每次 tab 跳转都整页交叉淡入 300ms**，与「导航要瞬时」冲突 |
| **D1** | 设计 | **HIGH** | `style.css:1705` / `app.js:1078` | 当前阶段高亮的 class 名不一致（`.is-current` vs `.current`），自动定位**没有可见结果** |
| **M2** | 动效 | **HIGH** | `story-rail.js:20-25,35` / `style.css:1653` | 阅读进度每次滚动读 `scrollHeight` + 写 `width`，触发布局抖动；改为 scroll-driven `scaleX` |
| **D2** | 设计 | MEDIUM | `style.css:1654-1657` / `story-rail.js:26-34` | 阅读链章节点命中区仅 32px（低于 44pt）；当前章节被横向滚出视野时不会自动带回 |
| **D3** | 设计 | MEDIUM | `style.css:1650,1660` / `motion.js:209-225` | 粘性进度条 top 56/64px 小于吸顶头 60/68px，顶部被压住；`--head-h` 只在有 TOC 的页测量 |
| **D4** | 设计 | MEDIUM | `story-rail.js:6,9-16` | 进度链标签写死中文、切语言不更新；英文主版本下显示中文章节名 |
| **M3** | 动效 | MEDIUM | `motion-tokens.css:38-52` / `style.css:32` | 减少动态效果把**所有**时长打成 `.01ms`，连颜色/透明度反馈一起杀掉；且 JS 未运行时 `html{scroll-behavior:smooth}` 仍生效 |
| **M4** | 动效 | MEDIUM | `motion.css:442-446` | 常开兼容层把所有交互（含 `transform`）统一成内置弱 `ease`，按压反馈起步发肉 |
| **M5** | 动效 | LOW | `motion.css:148` | 骨架微光复用 `--m-enter`，常开模式下变成 320ms 无限循环，视觉过躁 |
| **D5** | 设计 | LOW | `style.css:1706` / `works.html:81` | World 灰卡整卡 `opacity:.55`，小字对比度不足，且没有「不可点」语义 |

> 本轮建议做 **M1 / D1 / M2 / D2 / D3 / D4 / M3 / M4** 八项；M5 / D5 为低成本顺手修，若时间紧可留到下一轮。**不做**列表见第 6 节。

---

## 2. Before / After / Why（设计审查表）

| Before | After | Why |
|---|---|---|
| `[data-motion="claude"] ::view-transition-old(*){animation-duration:.3s}` 覆盖 `::view-transition-old(root){animation:none}` | 常开时显式把 root 保持 `animation:none`，仅保留 `detail-cover` 与语言切换的转场 | 每次 tab 跳转的 300ms 整页淡入让高频导航发滞；ng navigation 要瞬时 |
| `app.js` 写 `.current`，CSS 写 `.is-current` | 统一为 `.phase-card.current` | 自动定位的「当前阶段」边框从未显示，功能等于没做完 |
| `.rail-fill{width:0;transition:width .12s linear}` + 每滚动写 `style.width` | `transform:scaleX()` + `animation-timeline: scroll(root)`，百分比文本 rAF 节流 | 只动 transform；不再每次滚动读 `scrollHeight` 触发布局 |
| `.rail-list a{min-height:32px}` | `min-height:44px`，并只在芯片越界时 `scrollTo` 带回 | 44pt 触达目标；读长故事时当前章节始终可见 |
| `.story-rail{top:56px}` / `64px` | `top:var(--head-h, 60px)`，头部高度全局测量一次 | 吸顶条不再被 sticky header 压住 4px |
| rail 标签取 `data-step-label`（中文写死） | 取 `<h2 data-en>`，并监听 `ce:langchange` 重建 | 英文是主版本；不新造文案 |
| 减少动态效果：全部 `--m-*: .01ms` | 保留 120–150ms 颜色/透明度，仅把位移/尺寸归零 | 减弱 ≠ 归零；保留可理解的反馈 |
| 一条 `transition-timing-function: ease` 管 5 个属性 | 颜色用 `ease`、transform 用 `cubic-bezier(.22,1,.36,1)` | transform 起步要有劲，颜色用 `ease` 即可 |
| `.phase-card.is-grey{opacity:.55}` | 不降整卡透明度，改用 `--surface-2` 底 + `--ink-soft` 标题 + `aria-disabled` | 小字对比度与「不可点」语义 |

---

## 3. 动效项（M）

### M1 — 修掉每次导航的整页交叉淡入（HIGH）

**问题与证据**（逐行读过）：
- `motion.css:353` `@view-transition { navigation: auto; }` 让所有同源跳转都走视图过渡。
- `motion.css:356-360` 本意是 `::view-transition-old(root), ::view-transition-new(root) { animation: none; }`。
- 但 `motion.css:283-284` 的 `::view-transition-old(*) / new(*)` 与 `motion.css:423-430` 的 `[data-motion="claude"] ::view-transition-old(*) / new(*)` **写在后面且特异性更高**，`*` 包含 root，于是 root 又被赋予 `var(--m-page)` = 300ms 淡入淡出。
- 所有页面都带 `data-motion="claude"`，所以这条"兼容层"永远生效。

**目标**（在 `motion.css:430` 之后追加，不要改动 266-275 的语言转场、362-375 的 `detail-cover`）：
```css
/* root 不参与通用转场；语言/阅读器/共享封面仍各自保留 */
[data-motion="claude"]:not(.lang-vt):not(.reader-vt)::view-transition-old(root),
[data-motion="claude"]:not(.lang-vt):not(.reader-vt)::view-transition-new(root) {
  animation: none;
}
```

**验收**：桌面与手机连点三个 tab / 浏览器前进后退 → 页面瞬时切换，无整页淡雾；语言按钮仍能柔和淡入（`lang-vt` 路径未受 `:not()` 影响）；卡片→阅读器共享封面仍飞过去；`prefers-reduced-motion` 下无转场。

---

### M2 — 阅读进度改为 scroll-driven，去掉布局抖动（HIGH）

**问题与证据**：
- `story-rail.js:21` 每次滚动读 `document.documentElement.scrollHeight`；`:23` 每次写 `fill.style.width`。
- `style.css:1653` `.rail-fill{...width:0;transition:width .12s linear;}` —— `width` 触发布局 + 绘制，不是 GPU 合成属性。
- `story-rail.js:35` 裸 `window.addEventListener("scroll", progress)`，无节流。
- 现成正例：`motion.css:234-246` 的 `.scroll-progress` 已用 `animation-timeline: scroll(root)` + `@supports not` 回退，照它写即可。

**目标**（`style.css:1653`）：
```css
.rail-fill {
  height:100%; width:100%; background:var(--accent);
  transform:scaleX(0); transform-origin:left center;
}
.ce-motion .rail-fill {
  animation: rail-progress linear both;
  animation-timeline: scroll(root);
}
@supports not (animation-timeline: scroll()) {
  .ce-motion .rail-fill { animation:none; transform:scaleX(0); transition:transform 120ms linear; }
}
@keyframes rail-progress { from { transform:scaleX(0); } to { transform:scaleX(1); } }
```
（`story-rail.js`）：
- 删掉 `fill.style.width = v + "%"`，保留 `pct.textContent`。
- `progress()` 改为 rAF 节流 + 缓存高度：缓存 `max` 于变量，用 `ResizeObserver(document.documentElement)` 或 `resize` 事件重算；只有 `pct.textContent !== v+"%"` 才写 DOM。
- 回退分支（无 `animation-timeline`）里才用 `fill.style.transform = "scaleX(" + v/100 + ")"`。
- 减少动态效果下**保留进度填充**（它是状态指示，不是装饰动效），只去掉过渡。

**验收**：三份故事页从顶滚到底，进度条平滑到 100%、百分比同步；Chrome DevTools Rendering 打开 6× CPU 降速，滚动不掉帧；Performance 面板中滚动期间无 Layout 抖动（不再出现 `scrollHeight` 强制同步布局）；关闭 `animation-timeline` 支持的浏览器走回退仍能走满。

---

### M3 — 减少动态效果：保留反馈、只去掉位移（MEDIUM）

**问题与证据**：`motion-tokens.css:38-52` 把 `--m-instant / --m-feedback / --m-surface / --m-move / --m-slide / --m-open / --m-enter / --m-page / --m-swap` **全部**设为 `.01ms`；再叠加 `motion.css:287-326` 的 `transition:none !important`，颜色/透明度反馈一起消失。另外 `style.css:32` 的 `html{scroll-behavior:smooth}` 在 JS 未执行时不受 `html.ce-motion{scroll-behavior:auto}` 覆盖。

**目标**（`motion-tokens.css:38-52`）：
```css
@media (prefers-reduced-motion: reduce) {
  [data-motion="claude"] {
    --m-instant: .01ms; --m-feedback: 120ms; --m-surface: 150ms;
    --m-exit: .01ms; --m-move: .01ms; --m-slide: .01ms;
    --m-open: .01ms; --m-enter: .01ms; --m-page: .01ms;
    --m-swap: .01ms; --m-swap-gap: 0ms; --m-stagger: 0ms;
  }
}
```
（`style.css:32` 之后追加）：
```css
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
```
（`motion.css:287-326` 的 reduced 块内追加，压过常开的 `:active` 缩放）：
```css
[data-motion="claude"] :is(button, .chip, [role="tab"], .btn, .card-hit):not(:disabled):active {
  transform: none !important;
}
```

**验收**：系统开「减少动态效果」后，切换 tab / 点 chip / 切语言**仍有颜色或透明度变化**，但没有任何位移、缩放、回弹；故事进度条仍随滚动走到 100%（状态指示保留）；页面内锚点跳转是瞬移；JS 被禁用的页面也不平滑滚动。

---

### M4 — 交互反馈的 transform 用强 ease-out（MEDIUM）

**问题与证据**：`motion.css:442-446` 常开兼容层把 `color, background-color, border-color, opacity, transform` 五属性统一为 `transition-timing-function: var(--m-ease-standard)` = 内置 `ease`。内置 `ease` 起步慢，按压 `scale(.97)` 的瞬间反馈发肉；而站点已有强曲线 `--m-ease-settle: cubic-bezier(.22,1,.36,1)`（`motion-tokens.css:24`）没被用上。

**目标**（替换 `motion.css:443-445`）：
```css
  transition-property: color, background-color, border-color, opacity, transform;
  transition-duration: var(--m-feedback);
  transition-timing-function: var(--m-ease-standard), var(--m-ease-standard),
                              var(--m-ease-standard), var(--m-ease-standard),
                              var(--m-ease-settle);
```
按压时长保持 `var(--m-feedback)` = 120ms（EC 建议 100–160ms 区间内），**不新增曲线、不动 `--m-*` token 定义**。

**验收**：慢放（DevTools Animations 10%）看按钮/芯片按下 —— 缩放一开始就走、末端稳定，颜色同步；桌面 hover 位移仍走 `--ease-out`；减少动态效果时无缩放。

---

### M5 — 骨架微光固定为 1.6s（LOW，可顺手做）

**问题**：`motion.css:148` `animation: sk-shimmer var(--m-enter, 1.6s) ease-in-out infinite;`；常开模式下 `--m-enter` = 320ms，无限微光快到发躁。

**目标**：改成 `animation: sk-shimmer 1.6s ease-in-out infinite;`（不再复用会被 reduced 压缩的 token）。`motion.css:323` 已有 `.sk{animation:none!important}` 的 reduced 兜底，保留即可。

**验收**：首屏骨架微光约 1.6s 一个来回；减少动态效果时完全静止。

---

## 4. 设计项（D）

### D1 — 让「当前阶段」高亮真正显示（HIGH）

**问题与证据**：`app.js:1078` `c.classList.toggle("current", on)`；`app.js:1083` 查询 `.phase-card.current`；但 `style.css:1705` 写的是 `.phase-card.is-current`。成果库按日期自动定位 Our Food 后，**卡片的强调边框永远不会出现**，用户看不出落在哪一阶段。

**目标**：`style.css:1705` 改为
```css
.phase-card.current { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
```
（如需兼容未来命名可写 `.phase-card.current, .phase-card.is-current`，但本轮只保留前者）。`app.js` 不改。

**验收**：桌面/手机打开 `works.html` → 当前日期对应阶段卡有陶土色描边；带 `?phase=climate` / `?phase=food` 打开时高亮跟随 URL；World 灰卡不会被高亮。

---

### D2 — 阅读链触控目标与当前章节可见（MEDIUM）

**问题与证据**：`style.css:1656` `.rail-list a{min-height:32px}`，低于 44pt；`story-rail.js:26-28` 的 `activate()` 只切 `.active` class，不把芯片带回可视区。8 个章节在 320px 上横向滚动，读到后半段时当前章节在屏幕外。

**目标**：
```css
.rail-list a { min-height:44px; padding:8px 12px; /* 其余不变 */ }
```
`story-rail.js` 的 `activate()` 末尾追加（只在越界时动，不抢用户手动横滑）：
```js
var li = items.filter(function(x){ return x.classList.contains("active"); })[0];
var list = rail.querySelector(".rail-list");
if (li && list) {
  var left = li.offsetLeft, right = left + li.offsetWidth;
  if (left < list.scrollLeft || right > list.scrollLeft + list.clientWidth) {
    list.scrollTo({ left: Math.max(0, left - (list.clientWidth - li.offsetWidth) / 2),
                    behavior: reduce ? "auto" : "smooth" });
  }
}
```
其中 `reduce` 由 `matchMedia("(prefers-reduced-motion: reduce)")` 在文件顶部取一次。

**验收**：320/360/390px 三档下，点击任意章节或用 IO 滚动到第 5–8 节时，当前芯片自动滑入视野且不裁字；`.rail-list` 仍可手动横向滚动、无纵向溢出；每个芯片命中区 ≥44px；减少动态效果时回中是瞬移。

---

### D3 — 吸顶进度条贴齐头部高度（MEDIUM）

**问题与证据**：`style.css:1650` `.story-rail{top:56px}`、`:1660` 桌面改 `64px`；而 `.site-head` 高 60px（`:75`）/ 68px（`:817`），`z-index` 50 > rail 20 → 进度条顶部被压住约 4px。`motion.js:221` 虽然测量了 `--head-h`，但代码在 `setupToc()` 内，该函数 `:210-211` 遇到没有 `.toc-list` 的页面直接 return —— `story-food.html` / `story-world.html` 没有 TOC，变量从未设置，`motion.css:231` 只能吃 72px 兜底。

**目标**：
1. `motion.js`：把 `:219-225` 的 `measureHead()` / `ResizeObserver` 从 `setupToc()` 提到顶层 `DOMContentLoaded`（放在 `:248-252` 那一组里），对**所有页面**测量 `.site-head` 并写 `--head-h`；`setupToc()` 内删掉本地副本，保留 `head` 变量供 rootMargin 使用。
2. `style.css:1650` 改 `top:var(--head-h, 60px);`；`:1660` 删除 `.story-rail{top:64px}`（只留 `.rail-list{gap:8px}`）。
3. `motion.css:231` 兜底同步为 `calc(var(--head-h, 60px) + 16px)`。

**验收**：三份故事页滚到中段，进度条紧贴在吸顶头下方、不重叠也不留缝；点章节锚点后标题不被头遮住；窗口缩放时头高变化（如 320↔720px）进度条跟着变；无 TOC 的 Food/World 页也正确。

---

### D4 — 阅读链双语标签随语言切换（MEDIUM）

**问题与证据**：`story-rail.js:6` 只在初始化时读 `document.documentElement.lang` 决定「阅读进度 / Reading progress」；`:14` 标签取 `data-step-label`，三份页面的这 24 个值全是中文（如 `data-step-label="状态"`）。`app.js:76` 已派发 `ce:langchange`，但 rail 没监听 → 英文主版本下章节链显示中文。

**目标**：
- `labelOf(el)` 优先读该章节 `<h2>` 的 `data-en` / `data-zh`（三份页面全部存在，已核对：`story.html:83`、`story-food.html:66-166`、`story-world.html:66-146`），再回退到现有 `data-step-label`。**不新增任何翻译文案**。
- `data-step-when` 是中文短标签（「12 月」「规则」「待填」等），英文模式无现成对应 → **英文时不渲染 `.rail-when`**，避免编造。
- 把 `rail.innerHTML = ...` 抽成 `renderRail(lang)`，监听 `document.addEventListener("ce:langchange", function(e){ renderRail(e.detail.lang); wireActive(); })`；「阅读进度 / Reading progress」文案一起更新。
- 重建后重新执行 `activate()` 保持当前章节高亮。

**验收**：默认英文打开三份故事页 → 章节链与头文案全英文；点语言按钮切中文 → 立即变中文且当前章节仍高亮；切回英文不重复绑定事件（无重复监听导致的高亮抖动）；文案与页面 h2 一致，没有新造词。

---

### D5 — World 灰卡不用整卡降透明度（LOW，可顺手做）

**问题与证据**：`style.css:1706` `.phase-card.is-grey{opacity:.55}`；`works.html:81` 是不可点的 `<div>`。整卡 55% 透明度会把 11px 的 `.phase-meta` 小字对比度拉到 AA 以下，且没有「不可点」的语义提示。

**目标**：
```css
.phase-card.is-grey {
  opacity:1; background:var(--surface-2); border-style:dashed; cursor:default;
}
.phase-card.is-grey h3 { color:var(--ink-soft); }
.phase-card.is-grey p, .phase-card.is-grey .phase-meta { color:var(--muted); }
```
`works.html:81` 加 `aria-disabled="true"`。**不改文案、不改数字**；执行时用对比度检查确认正文 ≥4.5:1，若 `--muted` 在 `--surface-2` 上不足，则该处单独用 `--ink-soft`，不要自造新色值。

**验收**：灰卡文字清晰可读；鼠标与触屏点它都不跳转、无 hover 位移；桌面/手机视觉上明确区别于两张可点阶段卡。

---

## 5. 本地验收清单（执行方逐条打勾）

```bash
cd /sdcard/CultivatED
python3 -m http.server 8899      # 浏览器开 http://127.0.0.1:8899/site/
node tools/ce.mjs check          # 改完必须跑；本方案不要求执行方 deploy
```

**结构 / 回归（ADR 0001 不回退）**
- [ ] 三个磨砂胶囊 tab 在 6 个主页面都存在、选中态正确；桌面只点按不拖动
- [ ] 手机长按约 180ms 后拖动可切 tab，白色滑块不越界；键盘 ←/→/Home/End 可移动焦点
- [ ] Submit 二级菜单（Send feedback 站内 / Submit work 新标签）开合正常，Esc 与外部点击能关
- [ ] 语言按钮双语切换正常，来源页保留
- [ ] 320 / 360 / 390px 无横向溢出（逐页：index / works / evidence / story / story-food / story-world）

**设计项**
- [ ] `works.html` 当前阶段卡有陶土色描边；`?phase=climate/food` 深链生效；World 卡高亮不可达
- [ ] 三份故事页进度条紧贴吸顶头下方，不重叠、不留缝；锚点跳转标题不被遮住
- [ ] 阅读链芯片命中区 ≥44px；读到第 5–8 节时当前芯片自动滑入视野
- [ ] 英文默认下阅读链为英文；切中文/切回英文即时更新且高亮不丢
- [ ] World 灰卡文字达 AA，点它无跳转

**动效项**
- [ ] 连点三个 tab / 前进后退：无整页淡雾（M1）；语言切换与卡片→阅读器共享封面仍正常
- [ ] 故事进度条从 0 平滑到 100%，百分比同步；6× CPU 降速下滚动不掉帧、无 Layout 抖动
- [ ] 按钮/芯片按下后 transform 起步即走、无发肉；慢放 10% 检查各属性同步
- [ ] 骨架微光约 1.6s 一循环
- [ ] 系统开「减少动态效果」：颜色/透明度反馈仍在，位移/缩放/回弹全无；锚点瞬移；进度条仍能走到 100%；禁用 JS 时也不平滑滚动

**键盘可达**
- [ ] 只用键盘可从品牌 → 三 tab → Submit → 语言按钮 → 页内目录/阅读链 → 阶段切换按钮走完一遍，焦点圈清晰
- [ ] 阅读链、目录、阶段切换可用 Enter 激活；激活后焦点落点合理，不丢焦点
- [ ] 减少动态效果 + 键盘组合下，方向键移动焦点即时到位，无等待感

---

## 6. 明确不做（避免炫技与回退）

1. 不改 ADR 0001 已验收的交互参数（180ms 阈值、指针捕获、点击抑制、桌面只点按、滑块边界）。
2. 不引入任何框架/动画库，不新增 `@keyframes` 堆叠、marquee、鼠标跟随、视差。
3. 不改 `.nav-indicator` 的 `transform` 驱动方式（`app.js:840` 逐帧写 transform 是拖动丝滑的关键）。
4. 不动 `--m-*` token 的原始数值定义（`motion-tokens.css:6-36` 注明来源未改）；只在 `motion.css` 侧组合使用。
5. 不改任何事实文案、数字、日期、金额；不为英文标签新造翻译（取现有 `data-en`）。
6. 不碰 `/root/workspace/cultivated-site/`（部署拷贝产物）；本轮不 deploy。

---

## 7. 执行顺序与依赖

1. **D1**（1 行 CSS，立刻让已上线功能可见）
2. **M1**（去掉全局导航转场，收益最大）
3. **D3**（先全局测量 `--head-h`，后面的 rail 定位才有依据）
4. **M2** + **D2**（同改 rail 的 CSS 与 JS，一起做一起验）
5. **D4**（在 rail 结构稳定后再做双语重建）
6. **M3** + **M4**（动效口径统一，放最后避免前面改动被 reduced 规则掩盖）
7. 可选顺手：**M5**、**D5**

依赖：D3 → M2/D2/D4（头部高度变量）；M2 → M3（reduced 下进度条保留策略）；全部完成后跑一次第 5 节清单。

---

## 8. 未验证项（诚实说明）

- 本审计是**读代码 + 文档交叉核对**，未在真机上实际播放动效；交叉淡入的观感、缓动手感、滚动掉帧需执行方按第 5 节在真机上做 feel check。
- 我**没有**运行 `ce check`、没有截图、没有访问线上 v87 页面；所有「问题」均为源码级确认，不是线上实测复现。
- 两份审计技能给出的目标值（曲线、时长、触达目标）已逐字引用其规则表；未凭记忆近似。
