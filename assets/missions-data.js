/* Mission 详情数据：正文、步骤与成果。
   与 data.js 里的 missions 简表对应，这里放页面要用的完整内容。
   缺来源的地方写「待补」，不编。 */
window.CE = window.CE || {};
window.CE.missionDetail = {
  l3: {
    code: "L3",
    tag: "MAIN",
    phase: "climate",
    status: "wip",
    title: { zh: "减碳足迹", en: "Low-carbon footprint" },
    subtitle: { zh: "本组主任务：把日常的碳排一笔笔记下来", en: "The main mission: keep a carbon ledger of ordinary days" },
    who: "Kellie · Shawn",
    lede: {
      zh: "想知道一个学校的日常到底排多少碳，先得把每一天记下来：怎么来、吃什么、用多少电。主任务做的不是结论，是账本——每一条都能追到原始记录。",
      en: "To know what a school day actually emits, you first have to write the day down: how you travelled, what you ate, how much power you used. The main mission is not a conclusion but a ledger — every line traceable to a record."
    },
    sections: [
      {
        h: { zh: "为什么做这个", en: "Why this mission" },
        p: {
          zh: "气候议题最容易停在口号上。我们换了个顺序：先记账，再说话。只有先有可核对的数字，讨论减排才有意义；否则谁都可以说「我们很环保」。",
          en: "Climate talk easily stops at slogans. We reversed the order: keep the books first, speak second. Numbers you can check make the argument about cutting emissions meaningful; without them anyone can claim to be green."
        }
      },
      {
        h: { zh: "记了什么", en: "What we logged" },
        p: {
          zh: "交通是最大的一块：每趟出行的时间、方式、花费，按天并入账本。除此之外还记了餐食与用电。所有条目只保留与碳相关的那部分，非相关的交易已经从记录里移除，日期与金额一个都没改。",
          en: "Travel is the biggest block: time, mode and cost of every trip, folded into the daily ledger. Meals and electricity are logged too. Only carbon-relevant entries are kept — unrelated transactions were removed, with dates and amounts left untouched."
        }
      },
      {
        h: { zh: "怎么保证可信", en: "How we keep it honest" },
        p: {
          zh: "证据页放的是原始截图与账目，不做二次加工；折算系数单独列，方便别人换一套系数重算。看的人可以不同意我们的结论，但能同意这些数字确实存在。",
          en: "The evidence page carries the raw screenshots and ledger entries without reworking them, and the conversion factors are listed separately so anyone can recompute with their own. A reader may disagree with our conclusion, but not with whether the numbers exist."
        }
      }
    ],
    outputs: [
      {
        img: "files/preview/ledger.png",
        caption: { zh: "幻灯片配图 · 01 原料", en: "Deck image · 01 raw material" }
      }
    ],
    links: [
      { href: "evidence.html", label: { zh: "看证据库 →", en: "Open the evidence library →" } },
      { href: "story.html", label: { zh: "读完整故事 →", en: "Read the full story →" } }
    ]
  },

  m9: {
    code: "M9",
    tag: "OPTIONAL",
    phase: "climate",
    status: "done",
    title: { zh: "手工再生纸", en: "Handmade recycled paper" },
    subtitle: { zh: "废纸 → 纸浆 → 新纸：一个能亲手走完的循环", en: "Waste paper → pulp → new paper: a loop you can do by hand" },
    who: "Leo · Andrew",
    lede: {
      zh: "把用过的纸重新变成纸。六张照片，一条循环：收集、浸泡、打浆、抄纸、压水、晾干。没有神秘配方，只有耐心。",
      en: "Turning used paper back into paper. Six photographs, one cycle: collect, soak, blend, form, press, dry. No secret recipe — just patience."
    },
    sections: [
      {
        h: { zh: "为什么是纸", en: "Why paper" },
        p: {
          zh: "纸是校园里最容易看见、也最容易被当成垃圾的东西。它其实只是「放错位置的材料」：纤维还在，只是被我们扔掉了。把这个循环走一遍，比任何标语都更能说明什么叫循环。",
          en: "Paper is the most visible thing on a campus and the easiest to treat as rubbish. It is really material in the wrong place: the fibres are still there, we just threw them out. Walking the loop once says more about circularity than any slogan."
        }
      },
      {
        h: { zh: "六步流程", en: "The six steps" },
        p: {
          zh: "① 原料：收干净的废纸，去掉胶带、塑料膜和订书钉，撕成小块。② 浸泡：完全没入水中，揉到变软，撕一角看纤维有没有散开。③ 打浆：先放纸再加水，水略多于纸，打到没有整块。④ 稀释冲洗：太稀抄不起来就再加纸浆，冲掉杂质。⑤ 抄纸压水：纸浆铺在网框上让水漏走，纤维留下，轻压挤掉余水。⑥ 晾干揭纸：平放彻底晾干，慢慢从网框上揭下，修边。",
          en: "① Raw material: collect clean waste paper, strip tape, film and staples, tear it small. ② Soak: keep every scrap under water, rub until soft, tear a corner to check the fibres have opened. ③ Blend: paper first, then water slightly in excess, until no chunks remain. ④ Dilute and rinse: if it is too thin to lift, add pulp back; rinse out debris. ⑤ Form and press: spread pulp on a screen, let water fall, press gently. ⑥ Dry and peel: dry flat and completely, then peel slowly off the screen and trim the edges."
        }
      },
      {
        h: { zh: "我们学到的", en: "What we learned" },
        p: {
          zh: "第一次抄出来的纸一碰就碎，原因是浆太稀；加浆之后才立得住。也试过用勺子搅，不如用手。第 05、06 步（抄纸、晾干）在幻灯片里用的是示意图而不是照片——当时手上全是浆，没人能腾出手拍。",
          en: "The first sheet fell apart at a touch because the pulp was too thin; adding pulp fixed it. A spoon stirred worse than fingers. Steps 05 and 06 — forming and drying — are shown in the deck as diagrams rather than photographs: everyone's hands were covered in pulp at that point."
        }
      }
    ],
    outputNote: {
      zh: "以下是 M9 幻灯片里的图，其中几张是示意配图而非现场实拍；补齐实拍后会逐张替换，替换掉一张就删一条说明。",
      en: "The images below come from the M9 deck; several are illustrative rather than on-site photographs. They will be replaced with real shots one by one, and this note removed as that happens."
    },
    outputs: [
      { img: "assets/img/missions/m9-01.jpg", caption: { zh: "幻灯片配图 · 02 浸泡", en: "Deck image · 02 soak" } },
      { img: "assets/img/missions/m9-02.jpg", caption: { zh: "幻灯片配图 · 03 打浆", en: "Deck image · 03 blend" } },
      { img: "assets/img/missions/m9-05.jpg", caption: { zh: "幻灯片配图 · 04 稀释", en: "Deck image · 04 dilute" } },
      { img: "assets/img/missions/m9-06.jpg", caption: { zh: "幻灯片配图 · 04 冲洗", en: "Deck image · 04 rinse" } },
      { img: "assets/img/missions/m9-07.jpg", caption: { zh: "幻灯片封面图", en: "Deck cover image" } },
      { img: "assets/img/missions/m9-03.jpg", caption: { zh: "幻灯片配图 · 07 总结", en: "Deck image · 07 closing" } },
      { img: "assets/img/missions/m9-04.jpg", caption: { zh: "07 总结：材料只是放错了地方", en: "07 Closing: material in the wrong place" } }
    ],
    links: [
      { href: "files/OurWorld-M9-Recycled-Paper-EN-2026.11.29.pptx", label: { zh: "下载完整幻灯片（EN）", en: "Download the full deck (EN)" } },
      { href: "files/OurWorld-M9-Recycled-Paper-CN-2026.11.29.pptx", label: { zh: "下载完整幻灯片（中文）", en: "Download the full deck (ZH)" } }
    ]
  },

  m10: {
    code: "M10",
    tag: "OPTIONAL",
    phase: "food",
    status: "done",
    title: { zh: "校园纸张调查", en: "Campus paper survey" },
    subtitle: { zh: "数清一周用纸量，找出真正能减的环节", en: "Count a week of paper use and find what can actually be cut" },
    who: "Nathalie · Sunny",
    lede: {
      zh: "减排要先知道量在哪。我们数了一周校园的用纸：打印、作业、通知、纸巾，分开记，再回头看哪一块最值得动。",
      en: "Cutting first means knowing where the volume is. We counted a week of campus paper — printing, homework, notices, tissue — kept separate, then looked at which block is worth moving."
    },
    sections: [
      {
        h: { zh: "怎么数", en: "How we counted" },
        p: {
          zh: "按地点分：打印室、教室、办公室、洗手间。按用途分：一次性打印、双面打印、手写作业、通知单。每天固定时间记一次，避免凭印象补数。",
          en: "By place — print room, classrooms, offices, washrooms — and by use — single-sided printing, double-sided, handwritten homework, notices. Counted at a fixed time each day so nothing was reconstructed from memory."
        }
      },
      {
        h: { zh: "发现了什么", en: "What we found" },
        p: {
          zh: "最大的一块不是学生作业，是通知与打印：同一份通知常常既贴又发还印。真正能减的是「重复的一次性打印」，而不是让大家少写字。",
          en: "The biggest block was not student homework but notices and printing: the same notice often gets posted, sent and printed. What can be cut is the duplicated single-use print, not anyone's handwriting."
        }
      },
      {
        h: { zh: "接下来", en: "What comes next" },
        p: {
          zh: "把「双面默认」提给学校，并在一周后复测同一批地点。复测数据待补。",
          en: "Proposing double-sided as the default to the school, then re-measuring the same locations a week later. The re-measurement is still pending."
        }
      }
    ],
    outputs: [],
    links: []
  },

  m14: {
    code: "M14",
    tag: "OPTIONAL",
    phase: "world",
    status: "wip",
    title: { zh: "社区回收物", en: "Community recycling" },
    subtitle: { zh: "查清社区回收站收什么、怎么投、最后去哪", en: "What the local recycling point takes, how to drop it off, where it goes" },
    who: "Dora · Ann",
    lede: {
      zh: "回收这件事，最怕「投进去了但没被回收」。我们去问了两类人：在社区里管回收的老师，和每天往那儿投东西的同学。",
      en: "The risk with recycling is dropping something in and assuming it was recycled. We asked two kinds of people: the teacher who runs the community point, and the students who use it every day."
    },
    sections: [
      {
        h: { zh: "采访计划", en: "Interview plan" },
        p: {
          zh: "老师一侧问三件事：这里实际收哪几类、哪些常被投错、收走之后去哪。同学一侧问三件事：平时投什么、看不看分类标识、遇到不确定会怎么办。每个问题都留了追问：为什么。",
          en: "On the teacher's side: which categories are actually accepted, what gets dropped wrong most often, and where it goes afterwards. On the student side: what they drop off, whether they read the labels, and what they do when unsure. Each question keeps one follow-up: why."
        }
      },
      {
        h: { zh: "已经问到的", en: "What we have so far" },
        p: {
          zh: "老师提到最难处理的是「看起来能回收、其实不能」的复合包装；同学则普遍以为只要投进桶里就算完成。两边的落差本身就是结论：回收站缺的不是桶，是投放前那一步的判断。",
          en: "The teacher's hardest case is composite packaging that looks recyclable but is not; students generally assume the bin is the end of the job. That gap is itself the finding: what the point lacks is not bins but the judgement made before dropping things in."
        }
      },
      {
        h: { zh: "待补", en: "Still missing" },
        p: {
          zh: "采访原文与逐字稿：待补。等整理完会把问答贴在这里，而不是只留我们的转述。",
          en: "The interview transcripts: still pending. Once written up, the questions and answers will be posted here rather than only our paraphrase."
        }
      }
    ],
    outputs: [],
    links: []
  }
};
