# CultivatED

把减碳做成看得见的证据。

这是 ASJ 琶洲校区 Our World 主任务的站点，记录进度、证据和成品。
线上地址：<https://poly-asj-cultivated.github.io/cultivated/>
源码仓库：<https://github.com/POLY-ASJ-CultivatED/cultivated>
写作时线上版本是 v183，页面引用的资源都带 `?v=183` 参数，版本号由发布脚本统一加。

## 站上有什么

作品 7 件，现状各不相同：

| 作品 | 状态 |
| --- | --- |
| 再生纸 · 从废纸到纸浆 | 已完成，PPTX |
| 主任务汇报 | 已完成，PPTX |
| 60–90 秒竖屏视频 | 进行中，视频 |
| 出行账本 · 11 月 | 已完成，数据表 |
| 自拍素材 A / B / C | 已完成，片段 |
| 四项任务书面材料 | 待做，文档 |
| Our World 书面方案 | 待做，PDF |

任务 4 项：手工再生纸、校园纸张调查、社区回收物、减碳足迹（本组主任务）。
团队 8 人，证据条目 8 条，证据文件 4 个。
整个站是 13 个 html 页面，没有登录也能看完主线。

## 页面

| 文件 | 标题 | 用来做什么 |
| --- | --- | --- |
| [index.html](index.html) | 把减碳做成看得见的证据 | 首页，从目标讲到证据 |
| [works.html](works.html) | Artifacts | 作品清单，按状态分 |
| [missions.html](missions.html) | 任务 | 四项任务的进度 |
| [mission.html](mission.html) | 任务 | 单个任务详情 |
| [evidence.html](evidence.html) | 纸迹 | 证据条目与文件 |
| [artifacts.html](artifacts.html) | 成果库 | 交付物索引 |
| [story.html](story.html) | Our Climate · Full story | 完整叙事，英文为主 |
| [story-our-climate.html](story-our-climate.html) | Our Climate · 完整故事 | 同一篇的中文入口 |
| [team.html](team.html) | 关于我们 | 团队和分工 |
| [changelog.html](changelog.html) | 更新日志 | 每个版本改了什么 |
| [feedback.html](feedback.html) | 提交反馈 | 访客留言 |
| [preview.html](preview.html) | 预览 | 素材预览 |
| [admin.html](admin.html) | 站长后台 | 站长自己用，需要登录 |

## 技术上

纯静态，html 加 css 加 js，没有构建步骤，也没有 `npm install`。改完文件刷新就是新的，克隆下来不需要装任何依赖。

- 文案：[assets/content.js](assets/content.js)，2872 行的中英对照表，键从 `k0001` 递增，页面元素挂 `data-i18n` 去取。同一句话只留一个键，两种语言一起改。
- 数据：[assets/data.js](assets/data.js) 放作品、任务、团队，[assets/missions-data.js](assets/missions-data.js) 放任务流程。
- 样式：[assets/style.css](assets/style.css) 配分页面的 css，颜色字号一律取值，不写死。
- 素材：[files/](files/) 里是 PDF、视频、图片，[assets/img/](assets/img/) 是站点用图，字体在 [assets/fonts](assets/fonts)，自托管的 woff2。
- 公共片段：[_partials](_partials) 里是每页复用的导航和页脚。

页面默认英文，页头有语言按钮能切中文。证据里出现人脸的照片都打过码。

## 本地打开

在这个目录起一个静态服务就够了：

```bash
python3 -m http.server 8917
```

打开 <http://127.0.0.1:8917/>，`index.html` 和 `works.html` 都能直接访问，用的是相对路径，不需要改 base。
端口别挑 8765 和 8899，这两个实测被占过，服务起不来只报一行 `OSError`。
关服务别用 `pkill -f "http.server 8765"`，它会匹配到执行它的那条命令，实测连自己的 shell 一起杀掉；按 PID 关，或者写成 `pkill -f "[h]ttp.server 8917"`。

## 这个站不适合谁

想找 React、Vite、Next 那种工程结构的人。这里没有组件框架，没有 API 路由，数据都是手写的 js 对象。
想要 Markdown 博客式写作流程的人，这里每页是独立 html，文案集中在词表里。

## 后台与接口

`admin.html` 需要账号，上传和反馈走的是仓库之外的接口，站点目录里没有服务端代码。
所以克隆下来只克隆了页面，后台功能不会跟着跑起来。

## 版权

仓库里没有 LICENSE 文件，也没有放开源许可证。页面文案、图片、视频和 PPT 属于本项目作者，转载或引用先问一声。
