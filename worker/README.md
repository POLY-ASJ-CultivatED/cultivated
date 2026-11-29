> **已弃用（2026-11-29）**：`*.workers.dev` 在国内被 DNS 污染，手机打不开。
> 实际在用的是 `netlify/`。这份保留作参考，不再维护。

# 上传通道（Cloudflare Worker + R2）

零成本：不需要域名、不需要服务器。上线后地址形如
`https://cultivated-upload.<你的账户>.workers.dev`。

## 文件在哪

| 路径 | 作用 |
|---|---|
| `src/index.js` | 全部后端逻辑（登录 / 上传 / 文件 / 清单） |
| `public/index.html` | 上传页（和站点同款纸面样式） |
| `wrangler.toml` | Worker 配置：R2 绑定、仓库名、本地开发用邀请码 |

## 上线步骤（一次性，约 5 分钟）

```bash
cd worker
npx wrangler login                      # 浏览器里点 Allow
npx wrangler r2 bucket create cultivated-uploads

# 三个机密，都不是明文写进代码
npx wrangler secret put SESSION_SECRET   # 随便一串 40 位以上随机字符
npx wrangler secret put GITHUB_TOKEN     # fine-grained token，只给这一个仓库 Contents: Read/Write
npx wrangler secret put MEMBERS          # 邀请码名单，JSON，见下

npx wrangler deploy
```

### 邀请码名单格式

一次给 8 个人发码，一人一个，作废某人就删掉他那一条再重新 `secret put`：

```json
{
  "A7F2-9K3Q": "Shawn",
  "B3M8-2LQP": "Kellie",
  "C9X4-7RTN": "Leo",
  "D2V6-5HYJ": "Andrew",
  "E5K1-8WZP": "Nathalie",
  "F8R3-4QMC": "Sunny",
  "G4T7-6NBX": "Dora",
  "H6Y9-1PLC": "Ann"
}
```

生成新码：

```bash
node -e "const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const g=()=>Array.from({length:4},()=>c[Math.floor(Math.random()*c.length)]).join('');console.log(g()+'-'+g())"
```

## 上传之后发生了什么

- **图片 / PDF / PPTX / DOCX / XLSX / ZIP（≤24MB）**：提交进仓库 `uploads/raw/`，
  网站同源可直接读，后面也能让 CI 做转换和缩略图。
- **视频 / 超过 24MB 的文件**：进 R2，用 `/f/<文件>` 提供，仓库不会被撑大。
- 每条都会写进仓库根目录的 `uploads/index.json`，网站读它来生成卡片。

## 安全边界（说清楚）

- 邀请码就是钥匙。泄露了要立刻 `secret put MEMBERS` 换一套。
- 每次上传都记了是谁（`by` 字段）和什么时候（`at`），出问题能定位到人。
- 大小上限 200MB，扩展名白名单写在 `src/index.js` 的 `ALLOWED`。
- 没有邮箱验证（那需要域名 + Cloudflare Access），所以码看得比密码还紧。

## 本地怎么测

Worker 运行时在本机跑不起来（proot 限制了地址空间，workerd 会 OOM）。
逻辑用 Node 直接测：

```bash
node /tmp/wtest.mjs      # 登录、上传、白名单、R2、取文件 全链路
```

## 后面还能加

- pptx → pdf 自动转封面（在 GitHub Action 里跑 `soffice`，先看 `probe-tools` 工作流的结果）
- 上传后的缩略图生成
- 站点上给"上传"一个入口链接
