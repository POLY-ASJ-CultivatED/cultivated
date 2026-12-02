# -*- coding: utf-8 -*-
"""生成 6 页（英文）/ 7 页（中文）预告版幻灯片的 HTML。
每页 1280x720，纯文字排版；随后由 render.cjs 出 PNG（给 pptx）和带文字层的 PDF。

中文版采用独立的字号、栏宽与段落结构。
大标题用宋体宽字距并手动断句，数字改成「左一大 + 右三小」的中文节奏，
表格改成编号列表 / 纵向年表，页脚也换成中文。
"""
import os, io

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "html")

CSS = """
@font-face{font-family:"TaoTu Sans";src:url("file:///root/workspace/claude-font/open/taotu-sans-400.ttf") format("truetype");font-weight:400 700}
@font-face{font-family:"TaoTu Serif";src:url("file:///root/workspace/claude-font/open/taotu-serif-400.ttf") format("truetype");font-weight:400 700}
@font-face{font-family:"TaoTu Mono";src:url("file:///root/workspace/claude-font/open/taotu-mono-400.ttf") format("truetype");}
:root{--paper:#faf9f5;--ink:#1f1e1d;--muted:#5d564c;--faint:#8a8172;--line:#ded7c9;--accent:#a94e2c;}
*{box-sizing:border-box;margin:0}
html,body{width:1280px;height:720px;overflow:hidden}
body{background:var(--paper);color:var(--ink);
  font:18px/1.55 "TaoTu Sans",sans-serif;
  padding:64px 72px;display:flex;flex-direction:column}
.k{font:600 13px/1 "TaoTu Mono",monospace;letter-spacing:.16em;color:var(--accent);text-transform:uppercase}
h1{font-family:"TaoTu Serif",serif;font-weight:400;font-size:64px;line-height:1.1;letter-spacing:-.01em;margin:18px 0 0;max-width:20ch;text-wrap:pretty}
h2{font-family:"TaoTu Serif",serif;font-weight:400;font-size:44px;line-height:1.16;margin:10px 0 0;max-width:24ch;text-wrap:pretty}
.lead{color:var(--muted);font-size:21px;max-width:44ch;margin-top:18px}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:baseline;
  border-top:1px solid var(--line);padding-top:14px;color:var(--faint);font:13px/1.4 "TaoTu Mono",monospace}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:44px}
.grid.mid{margin-top:auto;margin-bottom:auto}
.grid.mid::after{content:"";}
.note{color:var(--faint);font-size:14.5px;margin-top:22px;max-width:60ch}
.n b{display:block;font-family:"TaoTu Serif",serif;font-weight:400;font-size:76px;line-height:1;letter-spacing:-.02em}
.n span{display:block;color:var(--muted);font-size:15px;margin-top:10px;max-width:22ch}
.n.aux b{font-size:52px;color:var(--muted)}
table{width:100%;border-collapse:collapse;margin-top:34px}
th,td{text-align:left;padding:16px 10px;border-bottom:1px solid var(--line);font-size:19px;vertical-align:top}
th{font:600 12px/1 "TaoTu Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--faint);border-bottom-color:var(--line)}
td:first-child{width:34%}
ul.lim{list-style:none;padding:0;margin-top:30px;columns:2;column-gap:56px}
ul.lim li{break-inside:avoid;margin-bottom:16px;padding-left:18px;position:relative;font-size:18px;color:var(--ink)}
ul.lim li::before{content:"—";position:absolute;left:0;color:var(--accent)}
.steps{margin-top:34px;display:grid;gap:12px}
.steps div{display:flex;gap:20px;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:12px}
.steps time{font:13px/1 "TaoTu Mono",monospace;color:var(--faint);min-width:150px}
.url{margin-top:26px;font:15px/1.5 "TaoTu Mono",monospace;color:var(--muted)}

/* ---------- 中文版专用排版：不是英文版的翻译腔 ---------- */
body.cn{padding:58px 76px}
.cn .k{font-family:"TaoTu Sans",sans-serif;font-weight:500;font-size:14px;letter-spacing:.12em}
.cn h1{font-family:"TaoTu Serif",serif;font-size:70px;line-height:1.24;letter-spacing:.06em;max-width:15ch;margin-top:22px}
.cn h2{font-family:"TaoTu Serif",serif;font-size:50px;line-height:1.26;letter-spacing:.04em;max-width:17ch;margin-top:16px}
.cn .lead{font-size:20px;line-height:1.9;max-width:34ch;margin-top:22px;letter-spacing:.02em}
.cn .foot{font-family:"TaoTu Sans",sans-serif;font-size:14px;letter-spacing:.04em}
.cn .url{font-family:"TaoTu Sans",sans-serif;font-size:15px;letter-spacing:.02em}
.cn .note{font-size:15px;line-height:1.8;max-width:52ch;margin-top:20px}
.cn .bigrow{display:flex;align-items:flex-end;gap:64px;margin-top:auto;margin-bottom:auto}
.cn .bigrow .hero b{font-family:"TaoTu Serif",serif;font-weight:400;font-size:190px;line-height:.94;letter-spacing:.01em;color:var(--accent);display:block}
.cn .bigrow .hero span{display:block;font-size:18px;color:var(--muted);margin-top:12px;letter-spacing:.06em}
.cn .bigrow .side{display:grid;gap:26px;padding-bottom:12px}
.cn .bigrow .side div{display:flex;align-items:baseline;gap:18px;border-bottom:1px solid var(--line);padding-bottom:14px}
.cn .bigrow .side b{font-family:"TaoTu Serif",serif;font-weight:400;font-size:44px;min-width:160px}
.cn .bigrow .side span{font-size:17px;color:var(--muted);line-height:1.6;max-width:26ch}
.cn .cnlist{margin-top:36px;display:grid;gap:0}
.cn .cnlist div{display:flex;align-items:baseline;gap:26px;border-bottom:1px solid var(--line);padding:17px 0}
.cn .cnlist i{font-family:"TaoTu Sans",sans-serif;font-style:normal;font-size:16px;color:var(--accent);letter-spacing:.12em;min-width:48px}
.cn .cnlist b{font-size:24px;font-weight:500;min-width:290px;letter-spacing:.03em}
.cn .cnlist span{font-size:17px;color:var(--muted);line-height:1.6;flex:1}
.cn .cnlist em{font-style:normal;font-size:16px;color:var(--accent);min-width:120px;text-align:right}
.cn .yearline{margin-top:38px;display:grid;gap:0}
.cn .yearline div{display:grid;grid-template-columns:210px 150px 1fr;align-items:baseline;gap:20px;border-bottom:1px solid var(--line);padding:18px 0}
.cn .yearline time{font-family:"TaoTu Sans",sans-serif;font-size:17px;color:var(--faint);letter-spacing:.06em}
.cn .yearline b{font-size:23px;font-weight:500;letter-spacing:.06em}
.cn .yearline span{font-size:17px;color:var(--muted);line-height:1.7}
.cn .evrows{margin-top:40px;display:grid;gap:0}
.cn .evrows div{display:grid;grid-template-columns:150px 1fr 260px;align-items:baseline;gap:24px;border-bottom:1px solid var(--line);padding:20px 0}
.cn .evrows b{font-family:"TaoTu Serif",serif;font-size:30px;font-weight:400}
.cn .evrows span{font-size:19px;color:var(--muted);line-height:1.6}
.cn .evrows code{font-family:"TaoTu Sans",sans-serif;font-size:15px;color:var(--accent)}
.cn ol.gaps{margin-top:36px;padding:0;list-style:none;counter-reset:g;display:grid;grid-template-columns:1fr 1fr;column-gap:64px}
.cn ol.gaps li{counter-increment:g;break-inside:avoid;font-size:18px;line-height:1.7;color:var(--ink);padding:13px 0 13px 40px;position:relative;border-bottom:1px solid var(--line)}
.cn ol.gaps li::before{content:counter(g,decimal-leading-zero);position:absolute;left:0;top:14px;font-family:"TaoTu Sans",sans-serif;font-size:14px;color:var(--accent)}
.cn .cnsteps{margin-top:40px;display:grid;gap:0}
.cn .cnsteps div{display:grid;grid-template-columns:250px 1fr;gap:26px;align-items:baseline;border-bottom:1px solid var(--line);padding:17px 0}
.cn .cnsteps time{font-family:"TaoTu Sans",sans-serif;font-size:17px;color:var(--faint);letter-spacing:.06em}
.cn .cnsteps span{font-size:20px;letter-spacing:.02em}
.cn .cnsteps b{color:var(--accent);font-weight:500}
"""

def page(body, idx, total, foot_left, lang="en"):
    return f"""<!doctype html><html lang="{'zh-CN' if lang == 'cn' else 'en'}"><head><meta charset="utf-8"><style>{CSS}</style></head>
<body class="{lang}">{body}
<div class="foot"><span>{foot_left}</span><span>{idx:02d} / {total:02d}</span></div>
</body></html>"""

# ---------------- 英文 6 页 ----------------
EN = [
 ("cover", """
  <p class="k">CultivatED · Our World · Main Mission</p>
  <h1>Carbon cuts, with proof anyone can check</h1>
  <p class="lead">Eight people, one month of tracked movement, and a record anyone can open.
     This deck is the trailer; the full story lives at the address below.</p>
  <p class="url">shawnsun-debug.github.io/cultivated</p>
 """),
 ("numbers", """
  <p class="k">01 · What changed</p>
  <h2>More walking and cycling; fewer taxis</h2>
  <div class="grid mid">
    <div class="n"><b style="color:var(--accent)">57</b><span>rides, Sep–Nov (¥73.10 in total)</span></div>
    <div class="n"><b>6,504</b><span>steps a day in November (app estimate)</span></div>
    <div class="n aux"><b>−69%</b><span>daily taxi spend, Sep → Nov</span></div>
    <div class="n aux"><b>12.18</b><span>written proposal due</span></div>
  </div>
  <p class="note">Taxis: 18 trips in September, 6 in November. Scope: these eight participants only.</p>
 """),
 ("changes", """
  <p class="k">02 · Three small things</p>
  <h2>None of them is hard. Thirty days of them is.</h2>
  <table>
    <tr><th>Action taken</th><th>Previous practice</th><th>Reduced?</th></tr>
    <tr><td>Clean plate</td><td>A meal without a takeaway box</td><td>Fewer boxes</td></tr>
    <tr><td>Own bottle</td><td>No more bottled water</td><td>Fewer bottles</td></tr>
    <tr><td>Lights off, metro and bike</td><td>Less power, fewer taxi trips</td><td>Lower bill</td></tr>
  </table>
 """),
 ("evidence", """
  <p class="k">03 · Where the evidence is</p>
  <h2>Three groups, every figure pointable</h2>
  <table>
    <tr><th>Group</th><th>What it proves</th><th>Open it</th></tr>
    <tr><td>Money</td><td>Two months side by side, taxi down 69%</td><td>/evidence.html#g1</td></tr>
    <tr><td>Movement</td><td>Sixty rides, one screenshot each</td><td>/evidence.html#g2</td></tr>
    <tr><td>Hand in</td><td>What can be submitted, and what is missing</td><td>/evidence.html#g3</td></tr>
  </table>
  <p class="url">Full story, method and limits: /story.html</p>
 """),
 ("gaps", """
  <p class="k">04 · What is still missing</p>
  <h2>The gaps are written down, not hidden</h2>
  <ul class="lim">
    <li>Sample: eight participants; no campus-wide claim</li>
    <li>One person keeps the ledger; consistency rests on her</li>
    <li>Step counts are app estimates, not measurements</li>
    <li>Only 28 of the 60 ride screenshots carry a readable date</li>
    <li>Some November evidence is screenshots, not raw exports</li>
    <li>The daily counts for the 14-day check-in are still missing</li>
  </ul>
 """),
 ("timeline", """
  <p class="k">05 · To 12.18</p>
  <h2>Four steps, one deadline</h2>
  <div class="steps">
    <div><time>11.29</time><span>All four evidence items handed in</span></div>
    <div><time>11.30–12.05</time><span>Poster claim locked, numbers frozen</span></div>
    <div><time>12.05–12.12</time><span>Rough cut and the proposal's spine</span></div>
    <div><time>12.12–12.18</time><span>Final pass, proofread, submit</span></div>
  </div>
  <p class="url">Everything above is checkable at shawnsun-debug.github.io/cultivated</p>
 """),
]

# ---------------- 中文 7 页：独立排版 ----------------
CN = [
 ("cover", """
  <p class="k">CultivatED · Our World · 主任务</p>
  <h1>把减碳做成<br>看得见的证据</h1>
  <p class="lead">八个人，一个月，每一笔都留下记录。<br>这份是预告，完整版在下面这个地址。</p>
  <p class="url">shawnsun-debug.github.io/cultivated</p>
 """),
 ("numbers", """
  <p class="k">01 · 变了什么</p>
  <h2>人动了，<br>打车也少了。</h2>
  <div class="bigrow">
    <div class="hero"><b>57</b><span>次骑行 · 9—11 月 · 共 ¥73.10</span></div>
    <div class="side">
      <div><b>6,504</b><span>步 / 天，11 月 App 估算</span></div>
      <div><b>−69%</b><span>日常打车支出，9 月比 11 月</span></div>
      <div><b>12.18</b><span>书面方案截止</span></div>
    </div>
  </div>
  <p class="note">打车：9 月 18 次，11 月 6 次。范围仅限这八人，不涉及全校。</p>
 """),
 ("changes", """
  <p class="k">02 · 三件小事</p>
  <h2>都不难，<br>难的是连做三十天。</h2>
  <div class="cnlist">
    <div><i>01</i><b>光盘行动</b><span>不带一次性餐盒的一餐</span><em>少了餐盒</em></div>
    <div><i>02</i><b>自带水杯</b><span>不再买瓶装水</span><em>少了塑料瓶</em></div>
    <div><i>03</i><b>随手关灯 · 地铁骑行</b><span>少用电，少打车</span><em>账单变低</em></div>
  </div>
  <p class="note">三件事从 11 月 9 日做到 22 日，十四天窗口里的每一笔都有账可查。</p>
 """),
 ("phases", """
  <p class="k">03 · 位置</p>
  <h2>四个阶段，<br>八个人。</h2>
  <div class="yearline">
    <div><time>2026.11</time><b>打底</b><span>线上启动会、三次户外拍摄、重新记账</span></div>
    <div><time>2026.12</time><b>定型</b><span>12.18 书面方案、海报主张、视频脚本</span></div>
    <div><time>2027.01—04</time><b>执行</b><span>确认范围、行动与反馈、4 月复测</span></div>
    <div><time>2027.05—06</time><b>展示</b><span>海报定稿、视频成片、跨校展示</span></div>
  </div>
  <p class="note">分工：主任务 Kellie · Shawn｜M9 Leo · Andrew｜M10 Nathalie · Sunny｜L1 Dora · Ann</p>
 """),
 ("evidence", """
  <p class="k">04 · 证据在哪</p>
  <h2>每个数字，<br>都能点开查。</h2>
  <div class="evrows">
    <div><b>钱</b><span>两个月摆在一起，打车降 69%</span><code>/evidence.html#g1</code></div>
    <div><b>出行</b><span>六十次骑行，一次一张截图</span><code>/evidence.html#g2</code></div>
    <div><b>交付</b><span>能交出去什么，还缺什么</span><code>/evidence.html#g3</code></div>
  </div>
  <p class="url">方法、口径和局限写在 /story.html</p>
 """),
 ("gaps", """
  <p class="k">05 · 还缺什么</p>
  <h2>缺口写在明处。</h2>
  <ol class="gaps">
    <li>样本只有本组八人，不能代表全校</li>
    <li>账本只有一个人记，口径靠她一个人保持</li>
    <li>步数是 App 估算值，不是实测</li>
    <li>六十张骑行截图里，只有二十八张能读出日期</li>
    <li>11 月部分证据是截图，不是原始导出</li>
    <li>十四天打卡的每日计数仍然缺</li>
  </ol>
 """),
 ("timeline", """
  <p class="k">06 · 到 12.18</p>
  <h2>四步，<br>一个截止日。</h2>
  <div class="cnsteps">
    <div><time>11.29</time><span>四项证据交齐 <b>（已完成）</b></span></div>
    <div><time>11.30—12.05</time><span>海报主张定稿，数字锁定</span></div>
    <div><time>12.05—12.12</time><span>视频粗剪 + 书面方案主线</span></div>
    <div><time>12.12—12.18</time><span>定稿、校对、提交</span></div>
  </div>
  <p class="url">上面每一条都能打开 shawnsun-debug.github.io/cultivated 查</p>
 """),
]

def build(deck, lang, total):
    d = os.path.join(OUT, lang)
    os.makedirs(d, exist_ok=True)
    foot = "CultivatED · Our World · ASJ Panyu · 2026" if lang == "en" else "CultivatED · Our World · ASJ 琶洲 · 2026"
    for i, (_, body) in enumerate(deck, 1):
        html = page(body, i, total, foot, lang)
        io.open(os.path.join(d, "s%02d.html" % i), "w", encoding="utf-8").write(html)
    print(f"{lang}: {len(deck)} 页 HTML 已写到 {d}")

if __name__ == "__main__":
    build(EN, "en", 6)
    build(CN, "cn", 7)
