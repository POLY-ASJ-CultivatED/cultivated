# CultivatED 站点性能基线（只读体检）

> 口径：文件字节 = 本地 `site/` 源文件实际大小；gzip = `gzip -c9` 压缩后大小（近似线上传输，未计 HTTP 头与 brotli 差异）。
> 页面数实际 **10** 个（简报写 15，已过期）。所有数字见文末命令，可直接复现。

## 一、每页首屏下载量

| 页面 | HTML | CSS | JS | 合计（raw） | 合计（gzip） |
|---|---:|---:|---:|---:|---:|
| admin.html | 1,960 | 90,452 | 151,630 | 244,042 | 75,560 |
| artifacts.html | 10,371 | 120,018 | 225,306 | 355,695 | 109,066 |
| changelog.html | 14,987 | 122,925 | 210,698 | 348,610 | 106,927 |
| evidence.html | 15,673 | 120,018 | 227,601 | 363,292 | 112,889 |
| feedback.html | 9,000 | 120,018 | 219,278 | 348,296 | 107,654 |
| index.html | 11,094 | 120,018 | 225,306 | 356,418 | 109,351 |
| mission.html | 7,586 | 135,401 | 246,886 | 389,873 | 118,699 |
| preview.html | 1,884 | 126,700 | 158,689 | 287,273 | 88,892 |
| story-our-climate.html | 33,499 | 121,935 | 237,553 | 392,987 | 122,110 |
| team.html | 10,661 | 120,018 | 213,110 | 343,789 | 105,899 |

**JS 是最大头**：每页 151–247 KB（gzip 39–63 KB），比 CSS 多一倍以上。

### 公共部分（哪几页都吃）

| 文件 | raw | gzip | 出现页数 |
|---|---:|---:|---:|
| style.css | 90,452 | 21,175 | 10/10 |
| content.js | 104,943 | 37,814 | 10/10 |
| shared.js | 4,087 | 1,990 | 10/10 |
| data.js | 10,142 | 2,555 | 10/10 |
| session.js | 23,142 | 8,002 | 9/10（preview 没有） |
| app.js | 49,198 | 13,902 | 9/10（admin/preview 没有） |
| motion.css | 29,566 | 8,357 | 9/10（admin 没有） |
| motion.js | 19,186 | 7,057 | 9/10，全部 defer |
| catalogue.js | 2,412 | 1,263 | 7/10 |

- 最小公共核心 `style+shared+content+data` = **209,624 B raw / 63,723 B gzip**。
- 完整公共集 `style+motion+shared+content+data+catalogue+app+session` = **313,942 B raw / 95,148 B gzip**，
  占普通页 gzip 总量（feedback 107,654 B）的 **~88%**。

### 各页额外吃到的按页脚本

| 按页资源 | raw | gzip | 出现在 |
|---|---:|---:|---|
| charts.js | 9,517 | 3,597 | evidence / mission / story-our-climate |
| review.js + review.css | 12,196 + 18,876 | 3,646 + 3,993 | index / artifacts |
| toc-rail.js | 4,974 | 2,118 | evidence（defer） |
| story-rail.js / story-timeline.js | 9,239 / 5,687 | 3,516 / 2,606 | story-our-climate（defer） |
| mission.js / missions-data.js | 17,662 / 9,009 | 5,582 / 2,160 | mission |
| preview.js / preview.css | 17,919 / 6,682 | 5,626 / 2,112 | preview |

> `motion.js` 全站 9 页都吃（gzip 7,057），不是「部分页才有的动效」。

## 二、字体：582 KB，比全部 CSS+JS 的 gzip 还大

- `site/assets/fonts/` 共 **5 个 woff2，581,916 B（568 KB）**：
  `cultivated-serif-400.woff2` 159,412 / `cultivated-serif-700.woff2` 164,412 /
  `cultivated-sans-400.woff2` 124,632 / `cultivated-sans-700.woff2` 127,408 / `cultivated-mono-400.woff2` 6,052。
- 10 个页面的 head **一个 `rel=preload` 都没有，也没有 preconnect**（`grep preload site/*.html` 空）。
  字体要等 CSS 下载+解析完才发现，首屏文字必然晚一步。
- 全部 5 个 `@font-face` 都是 `font-display: swap`（`style.css:8-41`）→ 先画回退字体、字体到位再换，
  **换字体那一刻会二次排版**（swap 的定义行为），中文长文尤其明显。
- 字重映射是「两段式」：`300–599` 落 `cultivated-*-400.woff2`，`600–900` 落 `cultivated-*-700.woff2`。
  而 CSS 里实际用到 6 档（`font-weight` 出现次数：500×30、600×21、700×3、650×3、400×3、300×2）。
  所以正文 + 一个 600 档小标题就会跨两个文件：**sans-400 + serif-400 + sans-700 ≈ 411 KB**；
  标题加粗时再加 `cultivated-serif-700.woff2` → 上限 **575,864 B**。

## 三、CLS：10 张 `<img>` 缺宽高，aspect-ratio 只盖住 2 页

- 全站 HTML 的 `<img>`：evidence 1 张、index 1 张、story-our-climate 8 张，**10/10 都没有 `width`/`height`**。
- 有 `aspect-ratio` 兜底（`style.css:1147-1153` 的 `.figure img`），但 story 页的图是裸
  `<figure ><img ...>`（`story-our-climate.html:146-148`），**没有 `class="figure"`**，规则不命中；
  `class="figure"` 全站只在 evidence、index 各出现 1 次。
- 结论：由于 8 张图既无尺寸也无 `aspect-ratio`，图片解码后会把下方内容顶下去——这是目前唯一的确定性 CLS 来源。

## 四、缓存：`no-store` 元标签 10/10 页，且它不是有效的 HTTP 缓存指令

- 每个页面第 6 行都是
  `<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">`，第 7 行 `Pragma: no-cache`
  （`grep -n 'no-store' site/*.html` 命中 10 个文件的第 6 行，**来源是模板统一加的，不是个别页**）。
- 证据事实：HTML 规范里 `http-equiv` 只认一小撮 pragma（content-type / default-style / refresh / CSP 等），
  **`Cache-Control` 与 `Pragma` 不在其中**，浏览器没有义务执行；而 Chromium 的 bfcache（后退/前进秒开）
  判定看的是 HTTP 响应头里的 `Cache-Control: no-store`，不读 meta。
- 本站托管在 GitHub Pages（静态站，无法加自定义响应头），也就是说「想禁缓存」只能靠这条 meta，
  而这条 meta 恰恰是规范不认的路径——**留下了一个「写了但可能不生效」的空档**。
- 不下「应该删」的结论：要判定它到底有没有影响 bfcache，得在真机 DevTools 里看
  Application → Back/forward cache 的 blocking reason，本次只做只读静态体检，未做浏览器实测。
- 相关联动：`app.js:736-745` 在 idle 时用 `link[rel=prefetch]` 预取 5 个页面（story/evidence/artifacts/team/feedback），
  但只预取 **HTML 文档**、不预取它们的 CSS/JS；配合 no-store，跨页跳转的收益被削掉一层。

## 五、转场：`@view-transition{ navigation: auto; }` 管不到 tab 切换，真正的开销在 JS 侧

- CSS 里这条声明出现 **两次**（`motion.css:379`、`motion.css:652`，重复）。
- 它的作用范围是**跨文档导航**（MPA），且要求新旧两个文档都声明；站内 tab 切换是同文档操作，
  **不走这条规则**。
- 真正让 tab 切换走视图过渡的是显式 JS 调用（6 处）：`app.js:99-104`（切语言）、
  `app.js:387-395`（卡片筛选 chip）、`preview.js:47-49`（预览分页）。
- 代价：`app.js:392-393` 在快照前给**每一张卡片**逐个设 `viewTransitionName = "work-card-"+i`，
  等于每次点 chip 都要对 N 张卡各做一次快照 + 根快照；再加上 `motion.css:302-303` 的
  `::view-transition-old/new(*)` 给每个组都套 120 ms（`--m-feedback`）/200 ms（`--m-move`）动画。
  卡片越多，这一下越卡；`prefers-reduced-motion` 时走 `apply(key)` 直接切换，反而是最快路径。

## 六、首屏阻塞链：64/76 个脚本同步且顺序执行

- 10 个页面合计 **76 个外链 `<script>`，其中 64 个没有 `defer`/`async`**，12 个带 defer，0 个 async，0 个 type=module。
- 脚本全在 `<body>` 里（各页 `</head>` 都在第 15 行，首个 `<script>` 在 128–305 行），
  所以不是「head 阻塞」，而是**解析到页面中部就被同步脚本打断**，且这些脚本按顺序互相依赖
  （shared → content → data → catalogue → app → session）。
- 渲染阻塞的样式只有 2 个：`style.css`（90 KB）与 `motion.css`（29 KB），
  都是普通 `<link rel="stylesheet">`，没有 `media` 条件、没有内联关键 CSS。
- 叠加语言闸门（`style.css:44-64`）：
  `html:not([data-i18n-ready]) [data-i18n] { visibility: hidden; }`，
  全站 **648 个 `data-i18n` 节点**在 `app.js` 换完文之前一律不可见，CSS 兜底要等到 `1.2s`。
  也就是说：**首屏先是一片「有版式没文字」的空白，等 64 个同步脚本跑完才出字。**
  这是「卡」最直接的可解释来源，也解释了为什么换语言那一下特别重。

## 七、按影响排序的 5 个卡顿来源

| # | 来源 | 证据 | 一句话建议（不动手） |
|---|---|---|---|
| 1 | **首屏文字被语言闸门藏住，等全部同步 JS 跑完才显示** | `style.css:44-64`（648 个节点 hidden，1.2s 兜底）+ 64/76 同步脚本 | 首屏 hero/导航改成英文静态直写，闸门只罩真正需要换文的区域，让 LCP 不依赖 JS |
| 2 | **JS 体积与同步执行**：每页 151–247 KB（gzip 39–63 KB），`content.js` 单文件 105 KB / 743 个 key 先于 `app.js` 执行 | 见第一节表 + 第六节 64/76 | 非首屏脚本加 `defer`，`content.js` 按页面切子集（只发当前页用得到的 key） |
| 3 | **字体 582 KB 且无 preload**，`swap` 导致字体到位时二次排版 | `fonts/` 5 文件合计 581,916 B；`grep preload` 空；`style.css:8-41` | 正文只留 sans-400、标题 serif-400，`serif-700`/`sans-700` 延迟加载；给首屏 woff2 加 `preload` |
| 4 | **tab 切换的视图过渡开销随卡片数线性增长** | `app.js:392-393` 每卡一个 `viewTransitionName` + `motion.css:302-303` 每组 120–200ms | 只在卡片少/`pointer:fine` 时启用，移动端或大列表直接 `apply(key)` |
| 5 | **story 页 8 张图无尺寸无 `aspect-ratio`**（唯一确定性 CLS） | `story-our-climate.html:146-148`（裸 `<figure>`）+ 全站 10/10 img 缺宽高 | 给这些 `figure` 补 `class="figure"` 或直接写 `width`/`height`，让占位先于解码 |

> 补充观察（不计入前五）：`motion.js` 全站 9 页都加载（gzip 7,057）；`@view-transition` 声明重复两份
> （`motion.css:379`、`:652`），可去重；`admin.html`/`preview.html` 是唯一两个没吃满公共集的页面。

## 复现命令（仓库根目录，只读）

```sh
# 页面清单
ls -1 site/*.html | wc -l

# 单资产 raw / gzip
for f in site/assets/*.js site/assets/*.css; do
  echo "$(stat -c%s "$f") $(gzip -c9 "$f" | wc -c) $f"; done | sort -rn | head -40

# 每页字节表（HTML+CSS+JS 及 gzip 合计）
python3 - <<'EOF'
import re,os,gzip,glob
c={}
def sz(p):
    if p not in c: c[p]=len(open(p,'rb').read()), len(gzip.compress(open(p,'rb').read(),9))
    return c[p]
for page in sorted(glob.glob('site/*.html')):
    h=open(page,encoding='utf-8').read(); hr=len(h.encode()); hg=len(gzip.compress(h.encode(),9))
    a=[os.path.join('site',u) for u in dict.fromkeys(re.findall(r'<(?:link|script)[^>]*(?:href|src)="(assets/[^"]+)"',h))]
    jr=jg=cr=cg=0
    for x in a:
        r,g=sz(x)
        if x.endswith('.js'): jr+=r; jg+=g
        elif x.endswith('.css'): cr+=r; cg+=g
    print(f"{page:30}{hr:7}{cr:8}{jr:8}{hr+cr+jr:9}{hg+cg+jg:9}")
EOF

# 字体
du -sb site/assets/fonts; ls -l site/assets/fonts
grep -n "font-face\|font-display" site/assets/style.css | head

# 有无 preload / preconnect
grep -rn "preload\|preconnect" site/*.html || echo none

# 字重分布
grep -o "font-weight:\s*[0-9]*" site/assets/*.css | sed 's/.*font-weight:\s*//' | sort | uniq -c | sort -rn

# img 缺宽高
for p in site/*.html; do
  n=$(grep -o "<img[^>]*>" "$p" | wc -l)
  w=$(grep -o "<img[^>]*>" "$p" | grep -vc "width=")
  echo "$p total=$n missing_width=$w"; done
grep -rn "aspect-ratio" site/assets/*.css

# 缓存元标签
grep -rn "no-store" site/*.html | wc -l

# 转场
grep -n "view-transition" site/assets/motion.css | head -30
grep -rn "startViewTransition" site/assets/*.js

# 脚本阻塞
grep -o "<script[^>]*>" site/*.html | wc -l
grep -o "<script[^>]*defer" site/*.html | wc -l

# 语言闸门
sed -n '44,64p' site/assets/style.css
grep -o 'data-i18n' site/*.html | wc -l
```
