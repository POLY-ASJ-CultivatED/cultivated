/* CultivatED — site data
 *
 * 所有内容都在这里改，改完刷新页面就行，不用碰 HTML。
 * 文字用双语对象：{ zh: "中文", en: "English" }
 * status 只能是：done（已完成）/ wip（进行中）/ todo（还没开始）
 *
 * 作品库加一件作品：往 works 数组里加一项即可，cover 可以留空（显示缩写），
 * 也可以填图片路径，比如 "assets/img/poster.jpg"。
 */

window.CE_DATA = {
  /* 首页顶部四个数字 */
  stats: [
    { value: "57", label: { zh: "次骑行（9–11 月，加起来 73.10 元）", en: "rides, Sep–Nov (¥73.10 in total)" } },
    { value: "6,504", label: { zh: "步 / 天（11 月，App 估算）", en: "steps a day, Nov (app estimate)" } },
    { value: "-69%", aux: true, label: { zh: "日常打车支出（9 → 11 月，先少打车才省出这笔）", en: "daily taxi spend, Sep → Nov (the saving, not the point)" } },
    { value: "12.18", label: { zh: "Our World 书面方案截止", en: "written proposal due" } }
  ],

  /* 团队 */
  team: [
    { name: "Kellie", role: { zh: "主任务 · 视频与统筹", en: "Main mission · video & lead" }, tag: "MAIN" },
    { name: "Shawn", role: { zh: "主任务 · 汇报、素材、账本与证据", en: "Main mission · deck, clips, ledger & evidence" }, tag: "MAIN" },
    { name: "Leo", role: { zh: "Mission 9 · 手工再生纸", en: "Mission 9 · recycled paper" }, tag: "M9" },
    { name: "Andrew", role: { zh: "Mission 9 · 手工再生纸", en: "Mission 9 · recycled paper" }, tag: "M9" },
    { name: "Nathalie", role: { zh: "Mission 10 · 校园纸张调查", en: "Mission 10 · campus paper survey" }, tag: "M10" },
    { name: "Sunny", role: { zh: "Mission 10 · 校园纸张调查", en: "Mission 10 · campus paper survey" }, tag: "M10" },
    { name: "Dora", role: { zh: "Mission 14 · 社区回收", en: "Mission 14 · community recycling" }, tag: "M14" },
    { name: "Ann", role: { zh: "Mission 14 · 社区回收", en: "Mission 14 · community recycling" }, tag: "M14" }
  ],

  /* 时间线 */
  phases: [
    {
      when: "2026.11", whenSub: { zh: "打底", en: "foundation" },
      title: { zh: "启动 + 拍素材 + 记第一本账", en: "Kick off, shoot footage, start the ledger" },
      body: {
        zh: "11.05 启动会、11.09–11.11 三次户外拍摄、11.02 起逐笔记账、11.22 十四天打卡收官。",
        en: "Kickoff on 11.05, three shoots 11.09–11.11, the ledger from 11.02, and the 14-day window closing on 11.22."
      }
    },
    {
      when: "2026.12", whenSub: { zh: "定型", en: "lock down" },
      title: { zh: "12.18 交书面方案", en: "Written proposal on 12.18" },
      body: {
        zh: "问题、目标、行动、8 人分工、证据、时间线写清楚；海报主张和视频脚本出第一版。",
        en: "Problem, goal, actions, the eight roles, evidence and timeline — plus the first poster claim and video script."
      }
    },
    {
      when: "2027.01–04", whenSub: { zh: "执行", en: "run" },
      title: { zh: "确认范围，行动，复测", en: "Confirm scope, act, re-measure" },
      body: {
        zh: "1 月确认范围与基线，2–3 月行动与反馈，4 月做可比复测。",
        en: "Scope and baseline in January, action and feedback in Feb–March, and a comparable re-measure in April."
      }
    },
    {
      when: "2027.05–06", whenSub: { zh: "登台", en: "show" },
      title: { zh: "海报定稿，视频成片，跨校展示", en: "Final poster, final cut, cross-school showcase" },
      body: {
        zh: "英文讲稿与分段彩排，面向跨校来宾展示并答问。",
        en: "English script, rehearsals by section, then the showcase and Q&A with visiting schools."
      }
    }
  ],

  /* 徽章三阶段：日期只用来决定打开成果库时默认落到哪一阶段 */
  badgePhases: [
    { id: "climate", from: "2026-01-01", name: { zh: "Our Climate", en: "Our Climate" } },
    { id: "food", from: "2026-12-01", name: { zh: "Our Food", en: "Our Food" } },
    { id: "world", from: "", name: { zh: "Our World", en: "Our World" } }
  ],

  /* 作品存放地 —— 加新作品就往下复制一行 */

  /* 交通记录：只保留交通相关条目，每份 = 一张裁切拼接图 */
  evidenceFiles: [
    {
      id: "E01",
      title: { zh: "交通记录 · 第 1 段", en: "Transport records · part 1" },
      span: { zh: "2026.11.28 → 11 月初", en: "28 Nov → early Nov 2026" },
      note: { zh: "仅保留交通相关条目；非交通交易已移除，日期与金额未改。", en: "Transport entries only; non-transport transactions removed. Dates and amounts unchanged." },
      dir: "files/evidence/transport/e01", count: 1
    },
    {
      id: "E02",
      title: { zh: "交通记录 · 第 2 段", en: "Transport records · part 2" },
      span: { zh: "11 月 → 10 月", en: "Nov → Oct 2026" },
      note: { zh: "仅保留交通相关条目；非交通交易已移除，日期与金额未改。", en: "Transport entries only; non-transport transactions removed. Dates and amounts unchanged." },
      dir: "files/evidence/transport/e02", count: 1
    },
    {
      id: "E03",
      title: { zh: "交通记录 · 第 3 段", en: "Transport records · part 3" },
      span: { zh: "10 月 → 9 月", en: "Oct → Sep 2026" },
      note: { zh: "仅保留交通相关条目；非交通交易已移除，日期与金额未改。", en: "Transport entries only; non-transport transactions removed. Dates and amounts unchanged." },
      dir: "files/evidence/transport/e03", count: 1
    },
    {
      id: "E04",
      title: { zh: "交通记录 · 第 4 段", en: "Transport records · part 4" },
      span: { zh: "9 月 → 9.01", en: "Sep → 1 Sep 2026" },
      note: { zh: "仅保留交通相关条目；非交通交易已移除，日期与金额未改。", en: "Transport entries only; non-transport transactions removed. Dates and amounts unchanged." },
      dir: "files/evidence/transport/e04", count: 1
    }
  ],

  works: [
    {
      order: -1,
      title: { zh: "再生纸 · 从废纸到纸浆", en: "Recycled paper · from waste paper to pulp" },
      slug: "recycled-paper",
      phase: "climate",
      desc: {
        zh: "Leo 和 Andrew 用 6 张现场照片记录收集、浸泡、打浆、稀释清洗、抄纸与晾干；最后那张纸是原料，不是成品。",
        en: "Leo and Andrew document collecting, soaking, blending, diluting and rinsing, sheet forming, and drying. The final paper shown is raw material, not a finished sheet."
      },
      status: "done", badge: "PPTX", date: "2026.11.29", by: "Leo + Andrew", corner: "双语 · 8p",
      href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx?v=68",
      preview: {
        kind: "pdf",
        src: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pdf?v=68",
        fallback: { dir: "files/preview/leo-andrew-paper-en", count: 8 }
      },
      downloads: [
        { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx?v=68" },
        { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pdf?v=68" }
      ],
      cover: "assets/img/paper-leo-andrew-en.jpg",
      locales: [
        {
          code: "en", label: { zh: "English", en: "English" }, slides: 8,
          preview: {
            kind: "pdf",
            src: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pdf?v=68",
            fallback: { dir: "files/preview/leo-andrew-paper-en", count: 8 }
          },
          downloads: [
            { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx?v=68" },
            { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pdf?v=68" }
          ],
          cover: "assets/img/paper-leo-andrew-en.jpg"
        },
        {
          code: "zh", label: { zh: "中文", en: "Chinese" }, slides: 8,
          preview: {
            kind: "pdf",
            src: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pdf?v=68",
            fallback: { dir: "files/preview/leo-andrew-paper-zh", count: 8 }
          },
          downloads: [
            { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pptx?v=68" },
            { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pdf?v=68" }
          ],
          cover: "assets/img/paper-leo-andrew-zh.jpg"
        }
      ]
    },
    {
      order: 0,
      title: { zh: "主任务汇报", en: "Main mission deck" },
      slug: "mission-deck",
      phase: "climate",
      desc: {
        zh: "一份汇报，两个语言版本。点进去后可以随时切换：英文 6 页给评审，中文 7 页给同学和中文老师。",
        en: "One deck, two languages. Open it and switch any time between the 6-slide English copy for reviewers and the 7-slide Chinese copy for classmates."
      },
      status: "done", badge: "PPTX", date: "2026.11.29", by: "Shawn", corner: "双语",
      href: "files/OurWorld-MainMission-Trailer-2026.11.29.pptx?v=68",
      preview: {
        kind: "pdf",
        src: "files/OurWorld-MainMission-Trailer-2026.11.29.pdf?v=68",
        fallback: { dir: "files/preview/trailer-en", count: 6 }
      },
      downloads: [
        { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-MainMission-Trailer-2026.11.29.pptx?v=68" },
        { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-MainMission-Trailer-2026.11.29.pdf?v=68" }
      ],
      cover: "assets/img/deck-en.jpg",
      locales: [
        {
          code: "en", label: { zh: "English", en: "English" }, slides: 6,
          preview: {
            kind: "pdf",
            src: "files/OurWorld-MainMission-Trailer-2026.11.29.pdf?v=68",
            fallback: { dir: "files/preview/trailer-en", count: 6 }
          },
          downloads: [
            { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-MainMission-Trailer-2026.11.29.pptx?v=68" },
            { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-MainMission-Trailer-2026.11.29.pdf?v=68" }
          ],
          cover: "assets/img/deck-en.jpg"
        },
        {
          code: "zh", label: { zh: "中文", en: "Chinese" }, slides: 7,
          preview: {
            kind: "pdf",
            src: "files/OurWorld-MainMission-Trailer-CN-2026.11.29.pdf?v=68",
            fallback: { dir: "files/preview/trailer-cn", count: 7 }
          },
          downloads: [
            { label: { zh: "PPTX 原文件", en: "PPTX" }, href: "files/OurWorld-MainMission-Trailer-CN-2026.11.29.pptx?v=68" },
            { label: { zh: "PDF（可搜索）", en: "PDF (searchable)" }, href: "files/OurWorld-MainMission-Trailer-CN-2026.11.29.pdf?v=68" }
          ],
          cover: "assets/img/deck-cn.jpg"
        }
      ]
    },
    {
      title: { zh: "60–90 秒竖屏视频", en: "60–90 second vertical film" },
      slug: "vertical-film",
      phase: "climate",
      desc: {
        zh: "六段分镜已写完，素材 17 分 43 秒够剪，等粗剪。",
        en: "Six-shot storyboard is written; 17:43 of footage is enough. Waiting on a first cut."
      },
      status: "wip", badge: "VIDEO", date: { zh: "12 月粗剪", en: "rough cut in Dec" }, by: "Shawn",
      href: "", cover: "assets/img/video.jpg"
    },
    {
      title: { zh: "出行账本 · 11 月", en: "Transport ledger · November" },
      slug: "transport-ledger",
      phase: "climate",
      desc: {
        zh: "支付宝记账本中的交通记录，地铁、哈啰、骑安逐笔可查；非交通交易不公开。",
        en: "Transport records from the Alipay ledger: metro, HelloBike and Qianan, row by row; non-transport transactions are not public."
      },
      status: "done", badge: "DATA", date: "11.02–11.20", by: "Shawn",
      href: "evidence.html", cover: "assets/img/ledger.jpg"
    },
    {
      title: { zh: "自拍素材 A / B / C", en: "Self-shot clips A / B / C" },
      slug: "self-shot-clips",
      phase: "climate",
      desc: {
        zh: "三段共 17 分 43 秒；素材里有人脸，只公开打码后的封面。",
        en: "Three clips, 17:43 in total; the footage shows faces, so only blurred stills are published."
      },
      status: "done", badge: "CLIPS", date: "11.09–11.11", by: "Shawn",
      href: "assets/img/clip-a.jpg",
      cover: "assets/img/clip-a.jpg"
    },
    {
      title: { zh: "四项任务书面材料", en: "Four mission write-ups" },
      slug: "four-writeups",
      phase: "climate",
      desc: {
        zh: "M9 / M10 / M14 / Level 3 各一份，带过程、数据与反思。11.29 前要齐。",
        en: "One per mission — M9, M10, M14 and Level 3 — each with process, numbers and reflection. Due 11.29."
      },
      status: "todo", badge: "DOC", date: { zh: "11.29", en: "11.29" }, by: "Shawn",
      href: "", cover: ""
    },
    {
      title: { zh: "Our World 书面方案", en: "Our World written proposal" },
      slug: "ourworld-proposal",
      phase: "climate",
      desc: {
        zh: "最终交上去的那一份，选题在 12 月锁死。",
        en: "The document we finally hand in; the topic locks in December."
      },
      status: "todo", badge: "PDF", date: "12.18", by: "Shawn",
      href: "", cover: ""
    }
  ],

  /* 证据库 · 出行账本 */
  bikeRecords: {
    count: 60,
    dir: "files/evidence/bike/full",
    thumb: "files/evidence/bike/thumb",
    note: { zh: "60 次骑行的订单详情；状态栏和广告已裁掉，行程信息全部保留。", en: "Order pages for 60 rides; status bar and ads cropped, every trip detail kept." }
  },

  stepsInfo: {
    target: { zh: "5,000 步/天", en: "5,000 steps a day" },
    months: [
      { label: { zh: "10 月", en: "October" }, avg: "5,095", total: "157,970",
        met: { zh: "达标 16/31 天", en: "16 of 31 days met" },
        img: "files/evidence/steps/oct-daily.jpg?v=68", cal: "files/evidence/steps/oct-calendar.jpg?v=68" },
      { label: { zh: "11 月", en: "November" }, avg: "6,504", total: "182,115",
        met: { zh: "较 10 月 +1,409 步，连续 5 天达标", en: "+1,409 steps vs October, 5-day streak" },
        img: "files/evidence/steps/nov-daily.jpg?v=68", cal: "files/evidence/steps/nov-calendar.jpg?v=68" }
    ],
    note: { zh: "手表步数，目标 5,000 步/天，满圈才算达标。照片已裁掉状态栏。", en: "Watch step count, 5,000 a day; a full ring counts. Status bar cropped." }
  },

  transport: {
    total: "¥151",
    totalNote: { zh: "11 月日常打车；9 月是 ¥492，10 月 ¥503", en: "daily taxi in Nov; Sep was ¥492, Oct ¥503" },
    rows: [
      { name: { zh: "日常打车（10–100 元）", en: "Daily taxi (¥10–100)" },
        count: "18 → 21 → 6", date: "9 → 11 月", amount: "¥492 → ¥151", delta: "-¥341", dir: "down" },
      { name: { zh: "地铁 · 城市通", en: "Metro · city pass" },
        count: "10 → 11 → 33", date: "9 → 11 月", amount: "¥35 → ¥127", delta: "+¥92", dir: "up" },
      { name: { zh: "骑行（美团 / 哈啰 / 骑安）", en: "Bikes (Meituan / Hello / Qianan)" },
        count: "15 → 6 → 24", date: "9 → 11 月", amount: "¥41 → ¥73", delta: "+¥32", dir: "up" }
    ],
    aside: [
      { name: { zh: "长途打车（≥100 元，回老家与出游，不计入通勤对比）", en: "Long trips (≥¥100, trips home and outings; not in the commute comparison)" },
        count: "3 → 1 → 0", date: "9 → 11 月", amount: "¥830 → ¥0", delta: "-¥830", dir: "down" }
    ],
    monthTotal: "¥1,397 → ¥909 → ¥352",
    sum: { label: { zh: "交通总支出 9 → 11 月", en: "total transport, Sep → Nov" }, amount: "¥1,397 → ¥909 → ¥352", delta: "-¥1,045", dir: "down" },
    compare: [
      { label: { zh: "日常打车笔数 9→11 月", en: "daily taxi trips, Sep→Nov" }, value: "18 → 6", tone: "g2" },
      { label: { zh: "地铁公交笔数 9→11 月", en: "metro trips, Sep→Nov" }, value: "10 → 33", tone: "g3" },
      { label: { zh: "骑行笔数 9→11 月", en: "bike trips, Sep→Nov" }, value: "15 → 24", tone: "g2" },
      { label: { zh: "交通总支出 9→11 月", en: "total transport, Sep→Nov" }, value: "¥1,397 → ¥352", tone: "g3" }
    ]
  },



  /* 证据库 · 清单 */
  evidence: [
    { item: { zh: "启动会现场照 + 当天邮件截图", en: "Kickoff photo + the event email" }, status: "done", note: { zh: "11.05 · 已确认", en: "11.05 · confirmed" } },
    { item: { zh: "三段自拍素材", en: "Three self-shot clips" }, status: "done", note: "17:43 · 11.09–11.11" },
    { item: { zh: "11 月出行账本", en: "November transport ledger" }, status: "done", note: { zh: "22 笔 · 见上表", en: "22 rows · table above" } },
    { item: { zh: "14 天打卡原始记录", en: "Raw 14-day check-in sheets" }, status: "todo", note: { zh: "还缺：每天的计数", en: "missing: the daily counts" } },
    { item: { zh: "Mission 9 成品照片 + 反思", en: "Mission 9 photos + reflection" }, status: "todo", note: { zh: "过程 PPT 已发布；还缺：成品照片", en: "Process deck published; still missing: finished-sheet photos" } },
    { item: { zh: "Mission 10 基线日均", en: "Mission 10 paper baseline" }, status: "todo", note: { zh: "还缺：改同期对比", en: "fallback: same-period comparison" } },
    { item: { zh: "Mission 14 社区回收记录", en: "Mission 14 recycling record" }, status: "todo", note: { zh: "还缺：带日期的照片", en: "missing: dated photo" } },
    { item: { zh: "Level 3 30 天打卡数据", en: "Level 3 30-day log" }, status: "todo", note: { zh: "还缺：汇总表", en: "missing: summary sheet" } }
  ],


  /* 四项任务 —— 团队页用 */
  missions: [
    {
      code: "M9", title: { zh: "手工再生纸", en: "Handmade recycled paper" },
      who: "Leo · Andrew", status: "done",
      what: { zh: "把废纸打成浆、抄成纸，做成能用的纸品", en: "Pulp waste paper, pull sheets, make usable paper" },
      gap: { zh: "成品已出（幻灯片六步流程）；还缺：现场实拍，页面暂用幻灯片配图并已标明", en: "Deck shipped with the six-step cycle; still missing on-site photographs, so the page uses deck images and says so" }
    },
    {
      code: "M10", title: { zh: "校园纸张调查", en: "Campus paper survey" },
      who: "Nathalie · Sunny", status: "done",
      what: { zh: "数清校园一周用纸量，找出可减的环节", en: "Count a week of campus paper use and find what can be cut" },
      gap: { zh: "调查已完成；还缺：分地点明细与复测数据，补到时再填进页面", en: "Survey done; still missing the per-location breakdown and the re-measurement, to be filled in when they arrive" }
    },
    {
      code: "M14", title: { zh: "社区回收物", en: "Community recycling" },
      who: "Dora · Ann", status: "wip",
      what: { zh: "查社区回收站收哪些、怎么投、最后去哪", en: "Find what the local recycling point takes, how it is sorted and where it goes" },
      gap: { zh: "还缺：本地实际接收类别、投放规则与来源", en: "Missing: accepted categories, drop-off rules and provenance" }
    },
    {
      code: "L3", title: { zh: "减碳足迹（本组主任务）", en: "Low-carbon footprint (this deck)" },
      who: "Kellie · Shawn", status: "wip",
      what: { zh: "把上下学通勤整个换掉：早上骑车、晚上打车 → 每天骑车加地铁，交通记录逐月对比", en: "Replace the school run: bike in the morning and taxi home became bike plus metro every day, tracked by monthly transport records" },
      gap: { zh: "交通记录已补齐（9.1–11.28）；还缺：30 天打卡的原始记录、真实困难与反思", en: "Transport records are in place (1 Sep–28 Nov); still missing: the raw 30-day log, the real obstacles and a reflection" }
    }
  ],
};
