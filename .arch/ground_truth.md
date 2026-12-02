<!-- arch-grower：本文件由 .arch/records.json 生成，请勿手改；用 arch verify / open / rescope / legacy 等命令维护 -->
# 已验证现实事实与硬约束 (Ground Truth)

## 作用域 · global

- [GT-01] 字号变量 --fs-* 使用 190 次、间距变量 --sp-* 使用 97 次，但全站定义数为 0，实际渲染全部来自 var() 内联兜底，排版与间距没有真实尺度体系 -> 架构约束：改排版前必须先补齐 --fs-*/--sp-* 的真实定义，否则调任何值都是逐个硬改
  - 来源：assets/style.css · 日期：2026-12-01
- [GT-02] assets/motion-tokens.css 定义 36 个 --m-* token，但 12 个页面引用数为 0，且被 [data-motion=claude] 门控；motion.css 只定义 --d-* 四个时长，其余 --m-* 全走内联兜底 -> 架构约束：动效统一必须先决定是接入 motion-tokens.css 还是并入 motion.css，不能两套并存
  - 来源：assets/motion-tokens.css · 日期：2026-12-01
- [GT-03] 已有 21 处 prefers-reduced-motion 处理、6 处 IntersectionObserver 滚动触发，动效不是从零起步 -> 架构约束：升级只能在现有 motion.js 上增量改造，不推倒重来
  - 来源：assets/motion.js · 日期：2026-12-01
- [GT-04] 字号 6 档（12/13/15/17/22/28px）各变量兜底值唯一，字号层实际已一致，只是未声明 -> 架构约束：补 --fs-* 声明时按现有值原样写入，不产生视觉变化
  - 来源：assets/style.css · 日期：2026-12-01
- [GT-05] 间距是真乱处：布局属性 282 处声明中 211 处硬编码 px，值含 2/4/6/8/10/12/14/16/18/20/22/26px 两套步进并存；line-height 共 10 种取值 -> 架构约束：间距与行高必须先定基数再全站吸附，否则无法形成垂直节奏
  - 来源：assets/style.css · 日期：2026-12-01
- [GT-06] 间距体系采用严格 4px 网格（4/8/12/16/24/32/48/64），现有 2/6/10/14/18/22/26px 等随手值全部吸附到最近档，接受少量像素位移 -> 架构约束：任何新增间距只能取网格档位；行高另行收档（拟 4 档）
  - 来源：用户决策 2026-12 · 日期：2026-12-01
- [GT-07] 行高现有 10 种取值（1/1.12/1.25/1.3/1.4/1.45/1.5/1.55/1.6/1.7），缺统一节奏 -> 架构约束：行高收成固定档位并与字号档位配套使用
  - 来源：assets/style.css · 日期：2026-12-01
- [GT-08] 动效参数采用并入方案：36 个 --m-* token 搬进 motion.css 顶部并去掉 [data-motion=claude] 门控，删除无人引用的 motion-tokens.css，保留 --d-* 到 --m-* 的别名映射 -> 架构约束：动效只允许存在一套 token 来源，不得两文件并存或依赖隐藏开关
  - 来源：用户决策 2026-12 · 日期：2026-12-01
- [GT-09] 行高收为 4 档：1.1 展示级 / 1.3 小标题 / 1.6 正文 / 1.7 长段落 -> 架构约束：新增行高只能取这 4 个值
  - 来源：用户决策 2026-12 · 日期：2026-12-01
- [GT-10] 设计系统已落地 v93：字号 6 / 间距 22 / 行高 4 / 动效 37 个 token 全部有真实定义并被引用（校验 827 处引用，0 处缺定义）；全站 line-height 只剩 4 个 token 值 -> 架构约束：新增任何尺寸或时长只能取既有 token 档位
  - 来源：assets/style.css, assets/motion.css · 日期：2026-12-01
- [GT-11] 版本计数器 tools/.build-number 曾落后于页面（页面 v90、计数器 88），导致 build 产出 v89 倒退；已把计数器对齐到 90 并重建 -> 架构约束：手工改页面版本号时必须同步递增 tools/.build-number，否则 build 会倒退
  - 来源：tools/.build-number · 日期：2026-12-01
- [GT-12] 动效编排已落地：motion.js 新增 choreograph 模块，自动给每屏静态内容挂 .reveal 并分配 --i 错峰（单屏上限 8），首屏按 eyebrow→h1→正文→按钮→图 分层，非首屏仅在视口外才挂进场（避免先显示再消失的闪烁），2.5 秒安全网强制兜底显示 -> 架构约束：静态内容进场必须靠 JS 自动挂载，不得往 HTML 里手写 reveal 标记；已在视口内的块不许中途挂进场
  - 来源：assets/motion.js · 日期：2026-12-01
- [GT-13] 归档同步失败的根因是私有仓库 progress.yml 每 30 分钟自动提交 progress.md，本地永久落后一格，push 必被拒；已在 tools/sync-progress.mjs 拷贝前加 fetch + reset --hard origin/main 对齐，并在推送重试时打 stderr、先 pull --rebase -X ours -> 架构约束：任何往 cultivated-progress 的推送必须先与 origin/main 对齐，不能直接 push
  - 来源：tools/sync-progress.mjs · 日期：2026-12-01
- [GT-14] 新增 tools/progress-read.mjs：先用 git ls-remote 比对远端 main 的 sha（低成本），变了才 fetch 并打印 progress.md 前 120 行；状态存 tools/.progress-seen.json；退出码 2 表示网络/仓库异常而非无变化 -> 架构约束：每次被触发先跑该脚本；UNCHANGED 不复述内容，CHANGED 必须先读完再动手
  - 来源：tools/progress-read.mjs, AGENTS.md · 日期：2026-12-01
- [GT-15] data-motion="claude" 开关已彻底移除：motion.css 30 处门控选择器改为直接生效（独立块转 :root，视口过渡转 :root:not(.lang-vt):not(.reader-vt)），12 个 HTML 页面删除该属性，线上残留 0 -> 架构约束：动效默认全站启用，不再引入任何页面级开关；降级只靠 prefers-reduced-motion 与 ce-motion 类
  - 来源：assets/motion.css · 日期：2026-12-01
- [GT-16] 顶栏与次顶栏改为真磨砂：.site-head 底色 78% + blur(18px) saturate(150%)；.toc-rail/.story-rail 82% + blur(16px)；两者 ::after 加 20px 渐隐模糊带；手机顶栏 60→52px，同断点下发 --head-h:52px 兜底 -> 架构约束：吸顶栏必须有 backdrop-filter，且下缘不能硬切；手机顶栏高度不再回到 60px
  - 来源：assets/style.css · 日期：2026-12-01
- [GT-17] 吸顶栏留空统一为三变量：--head-h（桌面 60 / 手机 52）、--rail-h（JS 实测写入）、--fade-h（20px 渐隐带）；scroll-padding-top 与 section[id] 的 scroll-margin-top 均按三者之和 + 16px 计算，锚点不会被栏遮住 -> 架构约束：改动任何吸顶栏高度只改这三个变量，不要再写 60px/52px 字面量
  - 来源：assets/style.css, assets/motion.css · 日期：2026-12-01

## 作用域 · core_transform

- [GT-18] 页脚已收成单一来源：site/_partials/footer.html + tools/sync-footer.mjs（页内 <!-- FOOT:BEGIN/END --> 标记区；带 <base> 的页面 root 前缀为空，否则按目录深度补 ../），14 个页面已刷新，preview/admin 与两个过渡壳跳过 -> 架构约束：改页脚只改 _partials/footer.html 再跑同步脚本；直接编辑页面里的 footer 会被下一次同步覆盖，ce.mjs check 的 footerSynced 校验器会拦下
  - 来源：tools/sync-footer.mjs · 日期：2026-12-02
- [GT-19] artifacts/ 五个子页靠 <base href="../"> 解析相对链接；ce.mjs 的 localLinksExist 原先只扫根目录 *.html（readdirSync 非递归），子页从未被链接检查覆盖，现已改为 pages() 全量遍历 + 先按页面目录求解 base 再拼链接 -> 架构约束：新增子目录页面：要么带 <base href> 保持链接相对站点根，要么写 ../；链接校验一律按 base 语义判定，不要再假设相对页面目录
  - 来源：tools/ce.mjs · 日期：2026-12-02
- [GT-20] 页脚内链去掉两个过渡跳转：works.html→artifacts.html、story.html→story-our-climate.html；ce.mjs 的 navComplete 校验口径同步从 works.html 改为 artifacts.html，过渡壳页保留给旧链接 -> 架构约束：页脚与顶栏内链直接指向真实页面，不再串一层 noindex 跳转壳
  - 来源：tools/ce.mjs · 日期：2026-12-02
- [GT-21] CSS 色板与动效时长已收进 token：组件规则里非 token 颜色从 58 处降到 5 处（只剩纯黑 #000：2 处 mask 渐变必须字面量 + 3 处深底），时长裸值全部并档（.2s 归 --m-move，140/220/420ms 归 --d-fast/base/slow，45ms 归 --stagger），官方线上 v155 -> 架构约束：颜色/时长只在 :root 定义里写字面量；组件规则一律 var()，纯黑仅限遮罩与深底。无档位的特殊值保留：1.6s 微光、.8s 出场、90ms 错峰步长、0/.01ms 降级覆盖
  - 来源：site/assets/style.css · 日期：2026-12-02
- [GT-22] 批量替换 token 时把 40 处 :root 定义改成了自引用（如 --ink: var(--ink)），会整站失色并让动效失效；已从备份逐行还原定义后重新校验，线上自引用 0 处 -> 架构约束：批量改 CSS token 必须跳过自定义属性定义行（^\s*--x:），替换后要跑自引用检测：^\s*(--x)\s*:\s*var\(\1\)
  - 来源：tools/ce.mjs · 日期：2026-12-02
- [GT-23] 补了 4 个此前缺失/未定义的 token：--clay（阅读进度条 #c2603c，一直被引用却从未定义，一直在吃回退值）、--ink-quiet #56514a、--accent-deep #7a3a20、--ok-green #2f7d4f；线上 var 引用 101 个，未定义只剩 JS 内联写入的 --i -> 架构约束：新增颜色 token 才需要加定义；--i 由 JS 写 inline，不要在 CSS 里补定义
  - 来源：site/assets/style.css · 日期：2026-12-02
- [GT-24] 站点孤儿资源审计必须识别动态目录：data.js 用 dir:/thumb:/fallback: 加序号拼接图片路径（如 files/evidence/bike/full/01.jpg），按文件名或 basename 判定会把 120 张在用图片误判为孤儿；此外 ce.mjs 的 orphanAssets 只覆盖 assets/，files/ 长期没有被审计，本轮清出 25 个真孤儿（23.7M） -> 架构约束：判定孤儿前先把 dir:/thumb:/fallback:/srcDir: 的值当目录前缀排除，并只报「文件名在全部 html/css/js/mjs/json 文本里零出现」的文件；删站内文件前跑 ce.mjs check（会拦坏链）
  - 来源：tools/ce.mjs · 日期：2026-12-02
- [GT-25] v156 按「类名是否出现在 html/js 文本」批量删了 318 行 CSS，把仍在生效的规则一并删掉，导致图标尺寸失控（SVG 变 300x150 巨大黑箭头）、阶段卡描边与点击区消失、整页横向溢出；v157 已按 v155 提交 3d1dc4d 逐字节回滚 7 个 CSS 文件（线上 style.css 82973 字节 md5 一致） -> 架构约束：禁止用静态文本命中率批量删除 CSS 规则：渲染出的 DOM 可能来自 JS/data 拼装，文本里查不到不等于没在用。要删 CSS 必须逐条确认 + 在浏览器里对照删前删后；没有可视验证条件时不要删样式
  - 来源：site/assets/style.css · 日期：2026-12-02
- [GT-26] 站点孤儿资源清理里，assets/pdfjs/web（74 文件 1.06M）与 files/ 下 25 个被新版取代的 deck/预览图（23.7M）经确认确实无引用且与本次事故无关，保留在 v157 中已删除的状态 -> 架构约束：今后清站点文件只清「整文件确定无引用」的产物；不碰样式规则与脚本函数，除非逐条核实
  - 来源：tools/ce.mjs · 日期：2026-12-02
