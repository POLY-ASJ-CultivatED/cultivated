# netlify/ · 上传站（cultivated-upload）

这个目录只负责**上传作品用的 Netlify 站点** `https://cultivated-upload.netlify.app/`，和主站不是一套：

- 主站页面在 `/sdcard/CultivatED/site/`，走 GitHub Pages，发布用仓库根的 `node tools/ce.mjs deploy "…"`。
- 这里只有上传站的两张静态页和 feedback API，发布用 Netlify CLI。

## 目录

| 路径 | 是什么 |
| --- | --- |
| `public/index.html` | 上传页（选文件、填邮箱、拿上传码） |
| `public/admin.html` | 管理页（列表、隐藏、删除） |
| `functions/feedback.mjs` | `/api/feedback`，站点反馈接口 |
| `functions/_lib/` | feedback 用到的 Blobs 存储、限流、session 工具 |
| `tests/feedback.test.mjs` | feedback 单测：`node --test netlify/tests/*.test.mjs` |
| `netlify.toml` | `publish = "public"`、`functions = "functions"`、全站 `X-Robots-Tag: noindex` |

静态页和 functions 在同一个 Netlify 站点里，但**来源不同**：

- `public/` 的唯一可信来源是**线上快照**（去掉 Netlify 注入物之后）。仓库里没有构建流程能生成它。
- `functions/` 的源在仓库，改完仓库就是新的。

## 为什么不能拿仓库 public 整站覆盖

2026-12-03 同步时发现：仓库 `public/admin.html`（8794 B）比线上（11502 B）旧——线上管理页已经换成 `<dialog>` 确认弹窗（不支持 `showModal` 的浏览器才回退 `confirm()`）和新的错误提示，仓库还停在只有 `confirm()` 的旧版；`index.html` 实质相同，但线上带着 Netlify 注入的注释和脚本。

直接 `netlify deploy --prod` 拿仓库目录整站覆盖，会把线上管理页**回退**成旧版。所以先同步、校验，再发布。

## Netlify 会自动往 HTML 里注入东西

线上返回的 HTML 比源文件多两类注入：

1. 一段 `<!-- This site is hosted on Netlify. … -->` 注释；
2. 一条或多条 `<script async src="/.netlify/scripts/hud?...">` 脚本。

**仓库里的 `public/` 必须存去掉注入的版本**，否则每次部署都会把注入带上去、再叠一层。本次同步时线上 `index.html` 与 `admin.html` 都各带 2 条重复的 hud 脚本，就是叠出来的。

## 同步线上快照（发布前必做）

```sh
cd /sdcard/CultivatED
curl -sS https://cultivated-upload.netlify.app/ -o /tmp/live-index.html
curl -sS https://cultivated-upload.netlify.app/admin.html -o /tmp/live-admin.html
```

剥注入的规则（两条都要删到 0 命中）：

- 注释：`<!-- This site is hosted on Netlify\..*?-->\n?`（跨行，非贪婪）
- 脚本：`<script async src="/\.netlify/scripts/hud\?[^"]*"[^>]*></script>\n?`

校验口径：去掉注入后，仓库两页与线上**逐字节相同**。2026-12-03 的基线是 index `9803 B`、admin `10758 B`，两边注入残留均为 0。

## 发布

在 `netlify/` 里执行（`.netlify/state.json` 已链接 `cultivated-upload`）：

```sh
cd /sdcard/CultivatED/netlify
netlify deploy --prod --dir public --functions functions
```

### 只更新函数

Netlify CLI 没有“只发 functions”的开关：每次 deploy 都是整站快照，publish 目录里缺的文件会被删掉。所以“只更新函数”的正确姿势是：

1. 先按上面的步骤把 `public/` 与线上同步并校验逐字节一致；
2. 再执行同一条整站发布命令。

静态文件内容没变，效果上就等于只更新了函数。**不要**用一个空的或旧的 publish 目录“只发函数”，那会把上传页、管理页删掉或回退；临时没同步的话，先把线上快照抓到临时目录，再让 `--dir` 指向它。

不要从仓库根 `/sdcard/CultivatED` 执行 Netlify 命令，也不要拿 `site/` 当 publish 目录——那是主站，两套发布互不相干。

## 注意

- `functions/feedback.mjs` 的 CORS 修复已经上线；没改它就不要顺手重发旧版。真要改，先跑 `node --test netlify/tests/*.test.mjs`。
- 这个站是免费站，`X-Robots-Tag: noindex` 已在 `netlify.toml` 里全站生效。
