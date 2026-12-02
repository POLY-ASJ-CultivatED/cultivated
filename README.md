# CultivatED 工作区

这是 ASJ 琶洲校区 Our World 主任务的减碳证据站，外加它的发布工具和三套 PPT 流水线。
仓库里既能找到上线的静态站，也能找到生成 PPT、校验配额、把改动推到 GitHub Pages 的脚本。

线上地址：<https://poly-asj-cultivated.github.io/cultivated/>
本文写作时线上版本是 v183，数字取自 `tools/.build-number`，会随发布变化。

## 接手先跑这三件事

```bash
node tools/progress-read.mjs          # 私有归档有没有新进度
node tools/ce.mjs check               # 站点自检
python3 -m http.server 8917           # 然后打开 http://127.0.0.1:8917/site/
```

`progress-read` 输出 `UNCHANGED` 表示归档没变，直接干活；输出 `CHANGED` 就先读完它打印的内容。
`check` 通过时只打一行：版本一致、链接完整、JS 语法、CSS 配平、文案无残留。
本地预览在仓库根起服务、访问 `/site/`，或者直接在 `site/` 里起服务访问 `/`，两种都能打开页面。页面里的资源引用是相对路径，跟着入口走。

## 目录

| 路径 | 是什么 | 能不能改 |
| --- | --- | --- |
| `site/` | 站点源目录，13 个 html 页面加 26 个 assets 文件 | 唯一该编辑的地方 |
| `/root/workspace/cultivated-site/` | 部署副本，推送用的独立 git 仓库 | 不要手改，下次发布覆盖 |
| `tools/` | 发布、校验、词表、截图脚本 | 可改，但不上线 |
| `paper-deck/` | 再生纸 PPT 流水线，`build_deck.py` | 可改，走 `DECKS.md` 的规矩 |
| `deck_tokens.py` | 三套 PPT 共用的配色与字号来源 | 改配色只改这里 |
| `netlify/` | 上传与反馈的后端 functions，9 个入口加 `_lib` | 只在需要改上传逻辑时动 |
| `worker/` | Cloudflare Worker `cultivated-upload`，见 `wrangler.toml` | 同上，不是站点托管 |
| `site/files/` | 字体、PDF、视频、图片和上传产物 | 大文件，不进归档仓库 |

仓库根还有几份文档：[AGENTS.md](AGENTS.md) 是给代理的导航和发布规则，[DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) 定颜色字号间距，[DECKS.md](DECKS.md) 讲三条 PPT 流水线，[CODING_STANDARDS.md](CODING_STANDARDS.md) 讲代码约定，[CONTEXTS.md](CONTEXTS.md) 记术语口径，[CHANGELOG.md](CHANGELOG.md) 记每个版本改了什么。

## 发布

发布只用一个命令，它会自己升版本号、跑 check、拷到部署仓库、提交、推送、等线上生效：

```bash
node tools/ce.mjs deploy "一句话说明这次改了什么"
```

发布前有四道硬门槛，任何一道不过都不升版本号：

1. 说明至少 6 个字，不能是 fix、更新 这类空话。
2. 部署仓库没有未提交改动，`uploads/` 和 `files/preview/up/` 例外。
3. `node --test tools/tests/*.test.mjs` 全过。
4. `CHANGELOG.md` 里有本版本条目，站点页面与资源完全没变时豁免。

发布前想看会动哪些文件：

```bash
node tools/ce.mjs pending
```

当前输出：`没有未发布改动：副本与源目录一致（忽略版本号差异）`。
版本号被别的会话顶掉时用 `node tools/ce.mjs changelog --renumber v177`，这条我只验了不带参数时会打印下一个版本号，重排本身没跑过。
`node tools/ce.mjs changelog` 当前输出：`下一个版本：v184`。

部署只发 `site/`。仓库根的工具和文档不上线，别拿发布去验证工具改动。

## 校验命令

下面每条都在写作时实际跑过：

| 命令 | 结果 |
| --- | --- |
| `node tools/progress-read.mjs` | `UNCHANGED  progress.md 未变化（远端 3a7c31d）` |
| `node tools/ce.mjs check` | `✓ check 通过` |
| `node --test tools/tests/*.test.mjs` | 64 项全过，0 失败 |
| `node tools/check-design.mjs` | 设计 token 全部合格，共 122 个 |
| `python3 tools/check_decks.py` | 三套稿子全部合格，共 11 个原语 |

`node tools/verify-decks.mjs` 会重写 `site/files/` 里的对照图，属于写操作，这次没有跑。
`node tools/ce.mjs shoot` 依赖 playwright；本仓库不装，脚本会自动去 `/root/workspace/ce-tools/` 找那一份，没有时才需要补。

## 内容规模（写作时的实测）

- 作品 7 件：4 件已完成、1 件进行中、2 件待做。
- 任务 4 项：手工再生纸、校园纸张调查、社区回收物、减碳足迹（本组主任务）。
- 团队 8 人，证据条目 8 条，证据文件 4 个。
- 站点 13 个 html 页面，`site/assets/content.js` 共 2872 行中英词表。

## 事实口径

- 英文版是主版本，中文版是简读版；站点默认语言是英文。
- 证据里出现人脸必须打码。
- 部署只有 GitHub Pages 一处，别的地址都是过期信息。
- 文案由 `site/assets/content.js` 统一管理，改词用 `node tools/i18n-set.mjs k1294 --zh "中文" --en "English"`，不要手改近三千行的词表，也不要只改一种语言。

## 已知的坑

- 预览端口别用 8765 和 8899，实测被占过，服务起不来只报一行 `OSError`。换个端口即可，比如 8917。
- 关服务别用 `pkill -f "http.server 8765"`，它会匹配到自己的命令，静默不执行；写成 `pkill -f "[h]ttp.server 8917"` 或按 PID 关。
- 版本号、行数、文件个数都会变，本文的数字是写作时的快照，别当成常量断言。

## 这份说明不适合谁

只想看站点长什么样的人，读 `site/` 里的说明就够，根目录的工具和三套 PPT 流水线都不用碰。
不打算发布、只改样式的人，也只需要看 `DESIGN-SYSTEM.md` 和 `site/`。
