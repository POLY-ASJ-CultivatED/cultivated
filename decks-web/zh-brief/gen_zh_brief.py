#!/usr/bin/env python3
"""中文简读版 HTML deck 生成器（guizang-ppt-skill 风格 B · 瑞士国际主义）。

只使用 template-swiss.html 里真实存在的类：
chrome-min / h-hero / h-xl / h-sub / lead / kicker / meta-row / stat-card / stat-label /
stat-nb / kpi-hero / sub-card / grid-2-7-5 / grid-3-3 / span-N / timeline-h / tl-row /
th-node / dot / label / yr / h-bar-chart / bar-row / accent-block / ink-block / num-mega /
t-cat / t-meta / t-body-sm / half / split-half / ascii-bg

内容事实源：OurWorld-摘要.md（13 页中文要点）+ deck_en.py（英文主版已核对数字）。
数字一律用英文主版的新口径：11 月交通 ¥351.56，其中低碳 ¥200.10，滴滴 6 笔 ¥151.46。
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'index.html'

TITLE = 'CultivatED · 主任务进度与成果（中文简读版）'

CLAUDE_FONTS = """
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-700.ttf') format('truetype');font-weight:700;font-display:swap}
@font-face{font-family:'Claude Sans';src:url('../fonts/claude-sans-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Anthropic Mono';src:url('../fonts/claude-mono-400.ttf') format('truetype');font-weight:400;font-display:swap}
h1,h2,h3,blockquote,.h-hero,.h-xl,.h-sub,.num-mega,.stat-nb,.yr{font-family:'Claude Serif','Noto Serif SC','Songti SC',serif!important}
p,span,div,li,body,.lead,.t-body-sm,.stat-label,.t-cat,.kicker{font-family:'Claude Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif!important}
.t-meta,.mono,code,.chrome-min{font-family:'Anthropic Mono',ui-monospace,'SF Mono',Menlo,monospace!important}
"""


# 每页 layout：14 页里必须有 ≥8 个不同 S 编号，且不能连续 3 页同结构
LAYOUTS = {
    'cover': 'SWISS-COVER-ASCII',
    'progress': 'S06',      # KPI 塔
    'route': 'S11',         # 横向时间线
    'done': 'S19',          # 四卡
    'climate': 'S16',       # 3x2 微卡
    'actions': 'S15',       # 矩阵 + 底部巨数
    'evidence': 'S07',      # 横向条形图
    'output': 'S08',        # 双列对比
    'poster': 'S13',        # 左 ink 块 + 右三卡
    'storyboard': 'S14',    # 循环四步
    'next': 'S02',          # 纵向时间线 + KPI
    'risks': 'S18',         # 三列递进 + 巨数
    'wall': 'S20',          # 堆叠账单
    'closing': 'SWISS-CLOSING-ASCII',
}

SLIDES = []


def slide(sid, animate, cls, html):
    SLIDES.append((sid, animate, cls, html.strip()))


CHROME = '<div class="chrome-min"><span>{left}</span><span>{right}</span></div>'


def ch(left, right):
    return CHROME.format(left=left, right=right)


# P1 · 封面：ASCII 点阵 + 大字 + 引言
slide('cover', 'hero', 'accent', """
<div class="canvas-card" style="background:transparent">
  <canvas class="ascii-bg" aria-hidden="true" style="opacity:.28"></canvas>
  """ + ch('ASJ 琶洲校区 · 2026', '主任务 Level 3') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4vh">
    <div class="kicker">减碳足迹 · 一所学校 · 一个学期</div>
    <h1 class="h-hero" style="font-size:min(8.2vw,15vh);font-weight:200;margin-bottom:1.2vh">我们做到哪，<br>交什么。</h1>
    <p class="lead" style="max-width:46ch;font-size:min(1.5vw,2.3vh)">这是中文简读版：只讲结论和能查的东西。每一个数字背后都有一张截图、一张照片或一笔付款记录，陌生人也能自己核一遍。</p>
    <div class="meta-row"><span class="t-meta">8 位组员 · 指导老师 George</span><span class="t-meta">2026.11.22</span></div>
  </div>
</div>
""")

# P2 · 进度：KPI 塔 + 有/缺两侧
slide('progress', 'measure-up', '', """
<div class="canvas-card">
  """ + ch('01 / 现在做到哪', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:5.8vh">
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:3vw">
      <h2 class="h-xl" style="font-size:min(4.4vw,8.4vh);font-weight:200;max-width:18ch">三件事做完两件，<br>差的是成品。</h2>
      <div class="t-meta" style="text-align:right;max-width:22ch;line-height:1.7">11 月 29 日 20:00 阶段提交<br>倒计时 7 天</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2.2vw;align-items:stretch">
      <div class="stat-card accent-top" style="display:flex;flex-direction:column;justify-content:flex-start;min-height:15vh"><div class="stat-label">组员到位</div><div class="stat-nb">8 / 8</div></div>
      <div class="stat-card accent-top" style="display:flex;flex-direction:column;justify-content:flex-start;min-height:15vh"><div class="stat-label">自拍素材</div><div class="stat-nb">17:43</div><div class="t-meta" style="margin-top:.6vh">共 3 段</div></div>
      <div class="stat-card accent-top" style="display:flex;flex-direction:column;justify-content:flex-start;min-height:15vh"><div class="stat-label">11 月交通</div><div class="stat-nb">¥351.56</div><div class="t-meta" style="margin-top:.6vh">一本账，63 趟</div></div>
    </div>
    <div class="grid-2-7-5" style="display:grid;grid-template-columns:1.05fr .95fr;gap:2.4vw;align-items:start">
      <div><div class="t-cat" style="margin-bottom:.8vh">文件夹里现在有</div><p class="t-body-sm">1 张支付宝流水 · 3 段自拍 · 2 张现场照 · 1 封启动邮件。</p></div>
      <div><div class="t-cat" style="margin-bottom:.8vh">还缺的</div><p class="t-body-sm">14 天打卡逐日数、M10 纸张基线、四项 Climate 任务的成文说明。</p></div>
    </div>
  </div>
</div>
""")

# P3 · 路线：横向时间线
slide('route', 'timeline', '', """
<div class="canvas-card">
  """ + ch('02 / 路线', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:2.6vh;padding-bottom:30px">
    <h2 class="h-xl" style="font-size:min(4vw,7.6vh);font-weight:200;max-width:22ch">四个阶段，日期以 George 最新通知为准</h2>
    <div class="timeline-h">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">11 月</div><div class="t-cat">打底</div><p class="t-body-sm">凑人、凑素材、跑通账本口径。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">12 月</div><div class="t-cat">定型</div><p class="t-body-sm">书面方案锁定选题与做法。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">1–4 月</div><div class="t-cat">执行</div><p class="t-body-sm">三项行动按 14 天窗口跑。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">5–6 月</div><div class="t-cat">登台</div><p class="t-body-sm">复测、定稿、跨校展示。</p></div></div>
      </div>
    </div>
    <p class="t-meta">手册上的日期只是建议。真正卡死我们的只有两个：11.29 阶段提交、12.18 书面方案。</p>
  </div>
</div>
""")

# P4 · 已经做到：四卡
slide('done', 'four-cards', '', """
<div class="canvas-card">
  """ + ch('03 / 已经做到', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:10.5vh">
    <h2 class="h-xl" style="font-size:min(3.8vw,7vh);font-weight:200">四件事已经落在纸上，不用靠回忆。</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="nb-corner">01</div><div class="t-cat">启动大会</div><p class="t-body-sm" style="margin-top:1vh">11.05 线上开过，主题 Growing Ideas, Nourishing Futures。</p></div>
      <div class="sub-card"><div class="nb-corner">02</div><div class="t-cat">证据</div><p class="t-body-sm" style="margin-top:1vh">当天邮件截图 + 1 张现场照，比赛照片已移除。</p></div>
      <div class="sub-card"><div class="nb-corner">03</div><div class="t-cat">账本</div><p class="t-body-sm" style="margin-top:1vh">整月交通来自同一张支付宝流水，没裁没重打。</p></div>
      <div class="sub-card"><div class="nb-corner">04</div><div class="t-cat">名单</div><p class="t-body-sm" style="margin-top:1vh">8 个人从 11.05 起都在，班级名单可查。</p></div>
    </div>
    <p class="t-meta">区分两件事：做过但没留证据，和根本没做。前者补拍，后者才叫缺口。</p>
  </div>
</div>
""")

# P5 · CLIMATE 四项任务：3x2 微卡
slide('climate', 'matrix', '', """
<div class="canvas-card">
  """ + ch('04 / CLIMATE 四项任务', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.6vh">
    <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;max-width:26ch">四条支线，各有两个人；这一页是本组主线。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.2vw">
      <div class="sub-card"><div class="t-cat">M9 手工再生纸</div><p class="t-body-sm" style="margin-top:.8vh">Leo · Andrew</p><p class="t-body-sm">废纸打浆、抄纸、晾干，出成品和步骤图。</p></div>
      <div class="sub-card"><div class="t-cat">M10 校园纸张调查</div><p class="t-body-sm" style="margin-top:.8vh">Nathalie · Sunny</p><p class="t-body-sm">数一周用纸量，找基线做前后对比。</p></div>
      <div class="sub-card"><div class="t-cat">M14 社区回收物</div><p class="t-body-sm" style="margin-top:.8vh">Dora · Ann</p><p class="t-body-sm">清点社区回收量，记录去向。</p></div>
      <div class="sub-card"><div class="t-cat">Level 3 减碳足迹</div><p class="t-body-sm" style="margin-top:.8vh">Kellie · Shawn</p><p class="t-body-sm">光盘、自带杯、节水节电 + 低碳通勤。</p></div>
      <div class="sub-card"><div class="t-cat">共同点</div><p class="t-body-sm" style="margin-top:.8vh">每条都要</p><p class="t-body-sm">一张带日期的照片 + 一个真实数字。</p></div>
      <div class="sub-card"><div class="t-cat">共同风险</div><p class="t-body-sm" style="margin-top:.8vh">口径不一</p><p class="t-body-sm">两边算法不同，数字就对不上，得先统一。</p></div>
    </div>
    <p class="t-meta">M10 那条如果拿不到第一周基线，就改同期对比，并在海报上写清局限。</p>
  </div>
</div>
""")

# P6 · 三项行动：矩阵 + 底部巨数
slide('actions', 'matrix-stat', 'dark', """
<div class="canvas-card">
  """ + ch('05 / 主任务的三项行动', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4vh">
    <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200;max-width:24ch;margin-bottom:1vh">手册要一个月，我们选了三项能在 14 天里数清的动作。</h2>
    <div style="display:grid;grid-template-columns:1.1fr 1.2fr 1fr .8fr;gap:1.2vw;align-items:start">
      <div class="t-cat" style="border-bottom:1px solid var(--line-strong);padding-bottom:.8vh">行动</div>
      <div class="t-cat" style="border-bottom:1px solid var(--line-strong);padding-bottom:.8vh">怎么记</div>
      <div class="t-cat" style="border-bottom:1px solid var(--line-strong);padding-bottom:.8vh">证明什么</div>
      <div class="t-cat" style="border-bottom:1px solid var(--line-strong);padding-bottom:.8vh">状态</div>
      <p class="t-body-sm">光盘行动</p><p class="t-body-sm">午饭后数空盘 ÷ 供餐盘数</p><p class="t-body-sm">少浪费了多少食物</p><p class="t-body-sm">逐日表，进行中</p>
      <p class="t-body-sm">自带水杯</p><p class="t-body-sm">没拿的一次性杯和餐具</p><p class="t-body-sm">避开了多少一次性用品</p><p class="t-body-sm">开始数，没总数</p>
      <p class="t-body-sm">节水节电 + 通勤</p><p class="t-body-sm">下课后关灯关空调；地铁或单车代车</p><p class="t-body-sm">省下的 kWh 和趟数</p><p class="t-body-sm">趟数有，kWh 没有</p>
    </div>
    <div style="display:flex;align-items:flex-end;gap:2vw;border-top:1px solid var(--line);padding-top:2vh">
      <div class="num-mega" style="font-size:min(6vw,11vh);font-weight:200;line-height:1">14</div>
      <p class="t-body-sm" style="max-width:52ch;padding-bottom:1vh">打卡窗口 11.09–11.22。原方案里的「选择本地食材」已删掉：没人能不靠猜就记下来，而猜比留白更糟。</p>
    </div>
  </div>
</div>
""")

# P7 · 证据样本：横向条形图
slide('evidence', 'bar-chart', '', """
<div class="canvas-card">
  """ + ch('06 / 最硬的一类证据', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.8vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200;max-width:24ch">11 月交通 ¥351.56，来自一张截图</h2>
    <div class="h-bar-chart">
      <div class="row-lbl">地铁 · 公交 · 单车</div>
      <div class="row-track"><div class="row-fill accent" style="width:57%"></div></div>
      <div class="row-val">¥200.10<span class="unit"> · 57 趟</span></div>
      <div class="row-lbl">滴滴打车</div>
      <div class="row-track"><div class="row-fill grey" style="width:43%"></div></div>
      <div class="row-val">¥151.46<span class="unit"> · 6 趟</span></div>
    </div>
    <div style="display:flex;gap:2.4vw;align-items:flex-start;border-top:1px solid var(--line);padding-top:2vh">
      <div><div class="stat-label">11 月合计</div><div class="stat-nb">¥351.56</div></div>
      <div><div class="stat-label">其中低碳</div><div class="stat-nb">¥200.10</div></div>
      <div><div class="stat-label">10 月对照</div><div class="stat-nb">¥908.99</div></div>
    </div>
    <p class="t-body-sm" style="max-width:62ch">为什么两个数都摆出来：63 趟里有 6 趟打车，却占了 43% 的钱。只报总数会以为自己很低碳。非交通条目一律不公开。</p>
  </div>
</div>
""")

# P8 · 最终成果：双列对比
slide('output', 'duo-compare', '', """
<div class="canvas-card">
  """ + ch('07 / 最终交什么', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:9.6vh">
    <h2 class="h-xl" style="font-size:min(3.8vw,7vh);font-weight:200">一个内核，两个出口。</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0;align-items:stretch">
      <div style="padding-right:2.4vw;border-right:1px solid var(--line-strong)">
        <div class="t-cat" style="margin-bottom:1.4vh">A1 竖版海报</div>
        <div class="h-sub" style="font-weight:200;font-size:min(2.2vw,3.8vh);line-height:1.2">594 × 841 mm<br>300 dpi</div>
        <p class="t-body-sm" style="margin-top:1.6vh;max-width:34ch">校内打印约 ¥30。右下角二维码指向视频，底部 8 人署名 + 校徽 + 指导老师。</p>
      </div>
      <div style="padding-left:2.4vw">
        <div class="t-cat" style="margin-bottom:1.4vh">竖���视频</div>
        <div class="h-sub" style="font-weight:200;font-size:min(2.2vw,3.8vh);line-height:1.2">60–90 秒<br>1080 × 1920</div>
        <p class="t-body-sm" style="margin-top:1.6vh;max-width:34ch">中英字幕，可离线播放。同一套数据、同一句话、同一批人，不给镜头另编内容。</p>
      </div>
    </div>
    <p class="t-meta">二维码先指向素材片段 C，成片出来后换成成片。两个文件都随这份 PDF 一起走，拷走也打得开。</p>
  </div>
</div>
""")

# P9 · 海报版式：左 ink 块 + 右三卡
slide('poster', 'three-forces', '', """
<div class="canvas-card">
  """ + ch('08 / 海报版式', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:5.4vh">
    <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200;max-width:24ch">五个要素，缺一个都不成立。</h2>
    <div style="display:grid;grid-template-columns:.92fr 1.08fr;gap:2vw;align-items:stretch">
      <div class="accent-block" style="display:flex;flex-direction:column;justify-content:center;gap:1.6vh;padding:3vh 2vw">
        <div class="kicker" style="opacity:.85">一句话主张</div>
        <div class="h-sub" style="font-weight:200;font-size:min(2.4vw,4.2vh);line-height:1.2">减碳要能<br>被陌生人查。</div>
        <p class="t-body-sm" style="max-width:26ch;opacity:.9">主张下面立刻接三条数据，每条配一行解释，不让人自己去猜。</p>
      </div>
      <div style="display:grid;grid-template-rows:repeat(3,1fr);gap:1.2vh">
        <div class="sub-card"><div class="t-cat">主视觉</div><p class="t-body-sm" style="margin-top:.6vh">真实照片，不用插画。人脸一律打码。</p></div>
        <div class="sub-card"><div class="t-cat">数据区</div><p class="t-body-sm" style="margin-top:.6vh">三条数字，各配一行「这代表什么」。</p></div>
        <div class="sub-card"><div class="t-cat">署名区</div><p class="t-body-sm" style="margin-top:.6vh">8 人署名 + 校徽 + 指导老师，右下角二维码。</p></div>
      </div>
    </div>
    <p class="t-meta">这是线框，不是终稿。打印前必须再核一次数字，海报上的数一旦印错就改不回来。</p>
  </div>
</div>
""")

# P10 · 视频分镜：四步
slide('storyboard', 'loop-steps', '', """
<div class="canvas-card">
  """ + ch('09 / 视频分镜', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:8.4vh">
    <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200;max-width:26ch">四段就够：开局给画面，中间给数，结尾给人。</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.3vw;align-items:stretch">
      <div class="sub-card"><div class="nb-corner">01</div><div class="t-cat">开场 0–5 秒</div><p class="t-body-sm" style="margin-top:.8vh">闸机「嘀」+ 打印机出纸。前 5 秒必须出画面，不许空镜。</p></div>
      <div class="sub-card"><div class="nb-corner">02</div><div class="t-cat">行动 各 6 秒</div><p class="t-body-sm" style="margin-top:.8vh">光盘、自带杯、节水节电，一项一个镜头。</p></div>
      <div class="sub-card"><div class="nb-corner">03</div><div class="t-cat">数字</div><p class="t-body-sm" style="margin-top:.8vh">账本数字滚到 ¥351.56 停住，让观众看清。</p></div>
      <div class="sub-card"><div class="nb-corner">04</div><div class="t-cat">收尾</div><p class="t-body-sm" style="margin-top:.8vh">三位组员各一句 + 海报定格 + 二维码。</p></div>
    </div>
    <div style="display:flex;gap:2.4vw;border-top:1px solid var(--line);padding-top:2vh">
      <p class="t-body-sm" style="max-width:34ch">原则一：每 10 秒换一次景别，不然看不出剪过。</p>
      <p class="t-body-sm" style="max-width:34ch">原则二：全程中英字幕。素材已有 17:43，够剪到 90 秒内。</p>
    </div>
  </div>
</div>
""")

# P11 · 接下来：纵向时间线 + KPI
slide('next', 'timeline-kpi', '', """
<div class="canvas-card">
  """ + ch('10 / 接下来七天', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:2.6vh;padding-bottom:30px">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200;max-width:22ch">七天内只做一件事：把方框变成勾。</h2>
    <div class="timeline-h">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">11.25</div><p class="t-body-sm">逐日表导成一个 CSV。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">11.26</div><p class="t-body-sm">八段素材全部到齐。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">11.27</div><p class="t-body-sm">海报文案锁死，数字定稿。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><div class="yr">11.29</div><p class="t-body-sm">20:00 前提交，剪到 90 秒。</p></div></div>
      </div>
    </div>
    <p class="t-body-sm" style="max-width:60ch;border-top:1px solid var(--line);padding-top:2vh">每一项的判据只有一条：一张带日期的照片 + 一个真实数字。缺任何一样，它就还是个方框。</p>
  </div>
</div>
""")

# P12 · 两个风险：三列递进 + 巨数
slide('risks', 'why-now', '', """
<div class="canvas-card">
  """ + ch('11 / 两个风险', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:6.6vh">
    <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;max-width:24ch">两个坑已经看见，各自的备案也备好了。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;align-items:start">
      <div>
        <div class="num-mega" style="font-size:min(3.4vw,6vh);font-weight:200;line-height:1">01</div>
        <div class="t-cat" style="margin-top:1vh">基线可能拿不到</div>
        <p class="t-body-sm" style="margin-top:.8vh">M10 若没有第一周均值，就改用同期对比，并在海报图注里写明这个局限。</p>
        <p class="t-meta" style="margin-top:1vh">本周问 George，备案先摆着。</p>
      </div>
      <div>
        <div class="num-mega" style="font-size:min(3.4vw,6vh);font-weight:200;line-height:1">02</div>
        <div class="t-cat" style="margin-top:1vh">八个人八条线</div>
        <p class="t-body-sm" style="margin-top:.8vh">视频要每人一句。拍不出来的人上字幕卡，数量不能悄悄从八掉到五。</p>
        <p class="t-meta" style="margin-top:1vh">分镜单今晚发，26 日截止。</p>
      </div>
      <div>
        <div class="num-mega" style="font-size:min(3.4vw,6vh);font-weight:200;line-height:1">03</div>
        <div class="t-cat" style="margin-top:1vh">数字对不上</div>
        <p class="t-body-sm" style="margin-top:.8vh">旧中文稿还在用 ¥62.70 的老口径。以英文主版为准：¥351.56 / ¥200.10。</p>
        <p class="t-meta" style="margin-top:1vh">对外只报一套数。</p>
      </div>
    </div>
    <p class="t-body-sm" style="max-width:62ch;border-top:1px solid var(--line);padding-top:2vh">风险本身不吓人，吓人的是临到 28 号才发现。提前写下来，就等于已经处理一半。</p>
  </div>
</div>
""")

# P13 · 证据墙：堆叠账单
slide('wall', 'ledger', '', """
<div class="canvas-card">
  """ + ch('12 / 证据墙', '中文简读版') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:9.6vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200">原始记录，一页一样。</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">行程回执</div><p class="t-body-sm" style="margin-top:.8vh">60 趟里的一趟</p><div class="stat-nb" style="font-size:min(2.2vw,4vh)">47 g</div><p class="t-meta">11.26 07:58 · 1 km</p></div>
      <div class="sub-card"><div class="t-cat">步数</div><p class="t-body-sm" style="margin-top:.8vh">11 月日均</p><div class="stat-nb" style="font-size:min(2.2vw,4vh)">6,504</div><p class="t-meta">比 10 月多 1,409</p></div>
      <div class="sub-card"><div class="t-cat">账本</div><p class="t-body-sm" style="margin-top:.8vh">11 月交通</p><div class="stat-nb" style="font-size:min(2.2vw,4vh)">¥351.56</div><p class="t-meta">低碳 ¥200.10</p></div>
      <div class="sub-card"><div class="t-cat">自拍素材</div><p class="t-body-sm" style="margin-top:.8vh">三段合计</p><div class="stat-nb" style="font-size:min(2.2vw,4vh)">17:43</div><p class="t-meta">人脸已打码</p></div>
    </div>
    <p class="t-meta">全部原图在站点 evidence.html，点开就是原尺寸。数字从这里抄，不从记忆里抄。</p>
  </div>
</div>
""")

# P14 · 收尾
slide('closing', 'split-statement', '', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:0 0 auto;height:88%">
    <div class="half" style="justify-content:center;gap:4.4vh;padding-bottom:17vh!important">
      <div class="kicker">13 / 收尾</div>
      <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;margin-bottom:1.6vh">八个月下来，<br>交的是一份能查的证据。</h2>
      <p class="lead" style="max-width:32ch">不能核的数，不该出现在页面上。</p>
    </div>
    <div class="half b-accent" style="justify-content:center;gap:3.6vh;padding-bottom:17vh!important">
      <div class="kicker" style="opacity:.8">cultivated</div>
      <div class="h-sub" style="font-weight:200;font-size:min(2.6vw,4.4vh);line-height:1.15">8 人<br>8 个月<br>2 件成品</div>
      <p class="t-meta" style="opacity:.85">ASJ 琶洲校区 · 2026.11.22</p>
    </div>
  </div>
</div>
""")

# ---- 讲稿备注：id 必须与 section[data-slide-id] 一致 ----
NOTES = [
    ('cover', '封面', '开场', 0.8, '交代这是简读版，只讲结论',
     ['一句话说清：我们做到哪、要交什么', '强调这是中文简读版，细节在英文主版', '不要在这页念数据'],
     '进入「现在做到哪」', ''),
    ('progress', '现在做到哪', '主体', 1.6, '给出四个数字与一张有/缺对照',
     ['8 人齐、17:43 素材、11 月交通 ¥351.56', '重点讲「缺的是成品」，不是缺人', '可以指一下右侧倒计时'],
     '从进度进入路线', ''),
    ('route', '四个阶段', '主体', 1.4, '说明时间上的四个台阶',
     ['手册日期只是建议，以 George 通知为准', '真正卡死的是 11.29 和 12.18', '不要逐条念四个阶段'],
     '从时间进入已做的事', ''),
    ('done', '已经做到', '主体', 1.5, '用四张卡证明不是靠回忆',
     ['四件都有实物：邮件、照片、流水、名单', '区分「做过没留证」和「没做」', '这一页是全场可信度的地基'],
     '从已做进入支线', ''),
    ('climate', '四项任务', '主体', 1.6, '交代四条支线与分工',
     ['每条支线两个人，名字要点出来', '共同判据：带日期的照片 + 真实数字', 'M10 基线风险在这里先埋一句'],
     '从支线收回主线', ''),
    ('actions', '三项行动', '主体', 1.8, '说明为什么是这三项',
     ['14 天窗口内每项都能数', '「本地食材」删掉的理由要讲', '讲「猜比留白更糟」这句'],
     '从选择进入证据', ''),
    ('evidence', '证据样本', '主体', 1.8, '用账本证明数字可查',
     ['同比方和滴滴两个数为什么都摆', '6 趟打车占 43% 的钱，这是重点', '10 月对照 ¥908.99 顺手带过'],
     '从证据进入成品', ''),
    ('output', '最终成果', '主体', 1.4, '说明一内核两出口',
     ['海报和视频共用一套数据', '规格念清楚：594×841、60–90 秒', '不给镜头另编内容'],
     '从成品进入版式', ''),
    ('poster', '海报版式', '主体', 1.3, '讲五个要素',
     ['主张 + 三条数据 + 解释', '主视觉必须是真实照片，人脸打码', '提醒这是线框不是终稿'],
     '从海报进入视频', ''),
    ('storyboard', '视频分镜', '主体', 1.3, '讲四段结构',
     ['前 5 秒必须出画面', '每 10 秒换景别', '素材 17:43 够剪到 90 秒'],
     '从视频进入时间表', ''),
    ('next', '接下来七天', '主体', 1.5, '给出可执行的七天',
     ['每个节点一句话带过', '判据只有一条：照片 + 数字', '不要展开成待办清单'],
     '从计划进入风险', ''),
    ('risks', '两个风险', '主体', 1.4, '主动交底，反而更可信',
     ['两个风险都已有备案', '第三个是数字口径：只报一套', '旧稿 ¥62.70 不要再对外'],
     '从风险进入证据墙', ''),
    ('wall', '证据墙', '主体', 1.2, '展示原始记录',
     ['四样东西都在，随手点开就能看', '强调数字从这里抄', '这页可以现场打开 evidence.html'],
     '从记录进入收束', '可现场打开网页'),
    ('closing', '收尾', '收束', 0.9, '收束并留下可执行动作',
     ['回扣开场的两句话', '给一个动作：随便挑一行去核', '最后一句留给「不能核的数不该出现」'],
     '结束演讲，进入提问', '停顿 2 秒后致谢'),
]


def build_slides():
    out = []
    for sid, animate, cls, html in SLIDES:
        classes = 'slide ' + cls if cls else 'slide'
        layout = LAYOUTS.get(sid, 'S19')
        out.append(
            f'<section class="{classes}" data-animate="{animate}" '
            f'data-slide-id="{sid}" data-layout="{layout}">\n{html}\n</section>'
        )
    return '\n\n'.join(out)


def build_notes():
    rows = []
    for sid, title, section, minutes, purpose, talk, transition, cue in NOTES:
        talk_js = ', '.join("'" + t.replace("'", "\\'") + "'" for t in talk)
        cue_js = (", cue: '" + cue.replace("'", "\\'") + "'") if cue else ''
        rows.append(
            f"  {{\n"
            f"    id: '{sid}',\n"
            f"    title: '{title}',\n"
            f"    section: '{section}', minutes: {minutes},\n"
            f"    purpose: '{purpose}',\n"
            f"    talk: [{talk_js}],\n"
            f"    transition: '{transition}'{cue_js}\n"
            "  }"
        )
    return 'const SPEAKER_NOTES = [\n' + ',\n'.join(rows) + '\n];'


def main():
    src = TPL.read_text(encoding='utf-8')
    src = re.sub(r'<title>.*?</title>', f'<title>{TITLE}</title>', src, count=1)

    # 模板根节点已有 data-theme，替换成 lemon-green
    src = re.sub(r'(<html[^>]*?)data-theme="[a-z-]*"', r'\1data-theme="lemon-green"', src, count=1)
    if 'data-theme="lemon-green"' not in src.split('>')[0]:
        src = src.replace('<html', '<html data-theme="lemon-green"', 1)

    if "Claude Serif" not in src:
        src = src.replace('</style>', CLAUDE_FONTS + '\n</style>', 1)

    m_start = src.index('<div id="deck">') + len('<div id="deck">')
    nav_marker = '<div id="nav"></div>'
    m_end = src.index(nav_marker, m_start)
    src = src[:m_start] + '\n' + build_slides() + '\n</div>\n\n' + src[m_end:]

    n_start = src.index('const SPEAKER_NOTES')
    n_end = src.index('];', n_start) + 2
    src = src[:n_start] + build_notes() + src[n_end:]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(src, encoding='utf-8')
    print('slides:', len(SLIDES), 'notes:', len(NOTES), 'bytes:', OUT.stat().st_size)
    print('剩余[必填]:', src.count('[必填]'))
    print('layouts:', ','.join(LAYOUTS[s[0]] for s in SLIDES))


if __name__ == '__main__':
    main()
