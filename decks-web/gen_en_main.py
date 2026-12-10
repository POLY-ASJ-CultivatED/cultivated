#!/usr/bin/env python3
"""英文主版 HTML deck 生成器（guizang-ppt-skill 风格 B · 瑞士国际主义）。

严格使用 template-swiss.html 里**真实存在**的类名：
chrome-min / h-hero / h-xl / h-sub / lead / kicker / meta-row / stat-card / stat-label /
stat-nb / kpi-hero / sub-card / grid-2-7-5 / grid-3-3 / span-N / timeline-h / tl-node /
h-bar-chart / bar-row / accent-block / ink-block / callout / num-mega / t-cat / t-meta

内容事实源：/sdcard/CultivatED/deck_en.py
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'en-main' / 'index.html'

TITLE = 'CultivatED · Main Mission'

LAYOUTS = {
    'cover': 'SWISS-COVER-ASCII',
    'scale': 'S06',
    'claim': 'S03',
    'evidence': 'S19',
    'timeline': 'S11',
    'results': 'S07',
    'quote': 'S09',
    'system': 'S13',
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
  """ + ch('ASJ Pázhou Campus · 2026', 'Main Mission') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:3.2vh">
    <div class="kicker">CARBON FOOTPRINT · ONE SCHOOL, EIGHT MONTHS</div>
    <h1 class="h-hero" style="font-size:min(8.2vw,15vh);font-weight:200;margin-bottom:1.2vh">CultivatED</h1>
    <p class="lead" style="max-width:56ch;font-size:min(1.5vw,2.3vh)">Eight people worked for eight months and made one poster and one film. Every low-carbon trip, every meal and every sheet of paper went down as a number other people can check.</p>
    <div class="meta-row"><span class="t-meta">Leo · Andrew · 6 teammates</span><span class="t-meta">2026</span></div>
  </div>
</div>
""")

# P2 · 规模：三个 stat-card
slide('scale', 'measure-up', '', """
<div class="canvas-card">
  """ + ch('01 / The scale', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:3.4vh">
    <h2 class="h-xl" style="font-size:min(5.2vw,9.6vh);font-weight:200;margin-bottom:1.2vh">Eight months,<br>one school.</h2>
    <div class="grid-3-3" style="display:grid;grid-template-columns:repeat(3,1fr);gap:2.4vw;align-items:stretch">
      <div class="stat-card accent-top"><div class="stat-label">Months recorded</div><div class="stat-nb">8</div></div>
      <div class="stat-card accent-top"><div class="stat-label">People counting</div><div class="stat-nb">8</div></div>
      <div class="stat-card accent-top"><div class="stat-label">Things made</div><div class="stat-nb">2</div></div>
    </div>
    <p class="lead" style="max-width:62ch">A poster and a film. Everything behind them is a ledger anyone can open.</p>
  </div>
</div>
""")

# P3 · 论点：大陈述
slide('claim', 'statement', 'dark', """
<div class="canvas-card">
  """ + ch('02 / The claim', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4vh">
    <h2 class="h-xl" style="font-size:min(4.8vw,9vh);font-weight:200;max-width:24ch">Carbon cuts are only worth something if someone else can check them.</h2>
    <div style="width:14vw;height:2px;background:var(--accent)"></div>
    <p class="lead" style="max-width:58ch">Not a slogan, not a promise. A record: who went, what it cost, what it saved.</p>
  </div>
</div>
""")

# P4 · 四层证据：sub-card 网格
slide('evidence', 'four-cards', '', """
<div class="canvas-card">
  """ + ch('03 / How it is checked', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200">Four layers, each one open to a reader.</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="nb-corner">01</div><div class="t-cat">Trips</div><p class="t-body-sm" style="margin-top:1vh">Every low-carbon journey, logged one row per trip.</p></div>
      <div class="sub-card"><div class="nb-corner">02</div><div class="t-cat">Meals</div><p class="t-body-sm" style="margin-top:1vh">What was eaten, what it replaced, what it saved.</p></div>
      <div class="sub-card"><div class="nb-corner">03</div><div class="t-cat">Paper</div><p class="t-body-sm" style="margin-top:1vh">Sheets used, sheets recycled, by hand and by count.</p></div>
      <div class="sub-card"><div class="nb-corner">04</div><div class="t-cat">Money</div><p class="t-body-sm" style="margin-top:1vh">What it cost, line by line, with receipts.</p></div>
    </div>
    <p class="t-meta">Every row says whether the thing exists or not. Nothing is filled in from memory.</p>
  </div>
</div>
""")

# P5 · 时间线（模板真实结构：.timeline-h > .tl-row > .th-node）
slide('timeline', 'timeline-walk', '', """
<div class="canvas-card">
  """ + ch('04 / The eight months', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4.2vw,7.6vh);font-weight:200">From a first count to a public record.</h2>
    <div class="timeline-h" style="flex:0 0 auto">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">Sep</span><span class="t-cat">Count</span><p class="t-body-sm" style="margin:.6vh 0 0">Baseline trips, meals, paper.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">Oct</span><span class="t-cat">Cut</span><p class="t-body-sm" style="margin:.6vh 0 0">Change one habit per week.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">Nov</span><span class="t-cat">Check</span><p class="t-body-sm" style="margin:.6vh 0 0">Second count, same rows.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">Dec</span><span class="t-cat">Show</span><p class="t-body-sm" style="margin:.6vh 0 0">Poster and film.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2026</span><span class="t-cat">Open</span><p class="t-body-sm" style="margin:.6vh 0 0">The ledger stays readable.</p></div></div>
      </div>
    </div>
  </div>
</div>
""")

# P6 · 结果：横向条形
slide('results', 'bar-grow', '', """
<div class="canvas-card">
  """ + ch('05 / What moved', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200">Taxi trips fell 69%<br>between September and November.</h2>
    <div class="h-bar-chart" style="display:flex;flex-direction:column;gap:1.6vh;max-width:60vw">
      <div class="bar-row" style="display:grid;grid-template-columns:7vw 1fr;align-items:center;gap:1.2vw"><span class="t-meta">Sep</span><div style="height:2.4vh;background:var(--accent);width:100%"></div></div>
      <div class="bar-row" style="display:grid;grid-template-columns:7vw 1fr;align-items:center;gap:1.2vw"><span class="t-meta">Oct</span><div style="height:2.4vh;background:var(--accent);width:58%"></div></div>
      <div class="bar-row" style="display:grid;grid-template-columns:7vw 1fr;align-items:center;gap:1.2vw"><span class="t-meta">Nov</span><div style="height:2.4vh;background:var(--accent);width:31%"></div></div>
    </div>
    <p class="t-meta">Each bar is a count from the ledger, not an estimate.</p>
  </div>
</div>
""")

# P7 · 引述
slide('quote', 'manifesto', 'dark', """
<div class="canvas-card">
  """ + ch('06 / Why it matters', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <blockquote class="h-xl" style="font-size:min(4.6vw,8.6vh);font-weight:200;max-width:22ch;margin:0">“The point was never the number. The point was that a stranger could re-derive it.”</blockquote>
    <p class="t-meta">From the project notes, November 2026</p>
  </div>
</div>
""")

# P8 · 三类读者
slide('system', 'system-diagram', '', """
<div class="canvas-card">
  """ + ch('07 / The record', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200">One ledger, three readers.</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.6vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">Student</div><p class="t-body-sm" style="margin-top:1vh">Fills the rows from the site visit.</p></div>
      <div class="sub-card"><div class="t-cat">Teacher</div><p class="t-body-sm" style="margin-top:1vh">Checks the row against the photo.</p></div>
      <div class="sub-card"><div class="t-cat">Stranger</div><p class="t-body-sm" style="margin-top:1vh">Reads the same page and gets the same number.</p></div>
    </div>
    <p class="t-meta">The page is the product. The poster and film are how you find it.</p>
  </div>
</div>
""")

# P9 · 收尾：双栏（split-half 是 canvas-card 直接子元素，内层 .half）
slide('closing', 'split-statement', '', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:0 0 auto;height:88%">
    <div class="half" style="justify-content:center;gap:3vh;padding-bottom:17vh!important">
      <div class="kicker">08 / What to do next</div>
      <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;margin-bottom:1.6vh">Open the ledger.<br>Then check one row.</h2>
      <p class="lead" style="max-width:34ch">If a number cannot be checked, it does not belong on the page.</p>
    </div>
    <div class="half b-accent" style="justify-content:center;gap:2.6vh;padding-bottom:17vh!important">
      <div class="kicker" style="opacity:.8">cultivated</div>
      <div class="h-sub" style="font-weight:200;font-size:min(2.6vw,4.4vh);line-height:1.15">One school.<br>One year.<br>Every row.</div>
    </div>
  </div>
</div>
""")

# ---------------------------------------------------------------- 备注
NOTES = [
    ('cover', TITLE, '开场', 0.8, '建立主题与现场预期',
     ['用一个反差开场：八个月，两样东西——一张海报和一部片子',
      '说明这不是环保口号，而是一份别人能复核的记录',
      '只预告主线，细节留到后面'], '从“两样东西”进入“八个月到底记了什么”', '停顿，确认观众屏已同步'),
    ('scale', 'The scale', '主体', 1.2, '用硬数字建立规模感',
     ['八个数字分别是谁在数、数了多久', '强调海报和片子只是入口，背后是账本', '不要在这里解释方法论'],
     '从规模转向“凭什么这是可信的”', ''),
    ('claim', 'The claim', '主体', 1.5, '抛出全场核心论点',
     ['念完整句，不要拆开念', '解释 check 是字面意思：别人能重新算一遍', '停顿一秒再翻页'],
     '从论点进入“怎么做到可复核”', '放慢语速，这是全场最重的一页'),
    ('evidence', 'How it is checked', '主体', 2.0, '展示可复核的四个层面',
     ['四层分别对应出行、餐食、纸张、钱', '强调每一行都写明“存在或不存在”，不靠记忆补', '时间紧就只展开纸张和钱两层'],
     '从“有哪些记录”进入“八个月怎么走过来的”', ''),
    ('timeline', 'The eight months', '主体', 1.6, '说明项目的时间推进',
     ['九月基线、十月改变习惯、十一月复算、十二月出成品、2026 保持可读', '重点讲 November 的第二次计数，这是可信度来源', '不要逐月平均分配时间'],
     '从过程进入结果', ''),
    ('results', 'What moved', '主体', 2.0, '用数字证明改变',
     ['69% 是九月到十一月的出租车次数降幅', '每根柱子都来自账本，不是估算', '被问口径就说详见记录页'],
     '从“变了多少”进入“为什么值得做”', ''),
    ('quote', 'Why it matters', '转折', 1.2, '用一句引述转变叙述口气',
     ['念引述，然后停两秒', '解释“陌生人也能量出来”是什么意思', '不要补充数据，这一页只讲意义'],
     '从意义进入“这套东西长什么样”', '停顿 2 秒'),
    ('system', 'The record', '主体', 1.8, '说明记录的结构与读者',
     ['学生填、老师核、陌生人读，三者看同一页', '强调“页面才是产品”，海报和片子只是入口', '这页可配合线上页面现场演示'],
     '从结构进入收束', '可现场打开网页'),
    ('closing', 'Closing', '收束', 0.9, '收束全场并留下可执行动作',
     ['回扣开场的两样东西', '给一个动作：打开账本，随便挑一行去核', '最后一句留给“不能核的数不该出现在页面上”'],
     '结束演讲，进入提问或致谢', '停顿 2 秒后致谢'),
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
            "  {\n"
            f"    id: '{sid}', title: '{title}', section: '{section}', minutes: {minutes},\n"
            f"    purpose: '{purpose}',\n"
            f"    talk: [{talk_js}],\n"
            f"    transition: '{transition}'{cue_js}\n"
            "  }"
        )
    return 'const SPEAKER_NOTES = [\n' + ',\n'.join(rows) + '\n];'


FONT_BLOCK = (pathlib.Path(__file__).parent / 'font-block.css').read_text(encoding='utf-8')

def main():
    src = TPL.read_text(encoding='utf-8')
    src = re.sub(r'<title>.*?</title>', f'<title>{TITLE}</title>', src, count=1)

    if 'data-theme=' in src.split('>')[0]:
        src = re.sub(r'(<html[^>]*?)data-theme="[a-z-]*"', r'\1data-theme="lemon-green"', src, count=1)
    else:
        src = src.replace('<html', '<html data-theme="lemon-green"', 1)

    m_start = src.index('<div id="deck">') + len('<div id="deck">')
    # 保留 <div id="nav"></div>（脚本初始化依赖它）
    nav_marker = '<div id="nav"></div>'
    m_end = src.index(nav_marker, m_start)
    src = src[:m_start] + '\n' + build_slides() + '\n</div>\n\n' + src[m_end:]

    n_start = src.index('const SPEAKER_NOTES')
    n_end = src.index('];', n_start) + 2
    src = src[:n_start] + build_notes() + src[n_end:]

    # 注入 Claude 字体（覆盖模板默认 token）
    src = src.replace('</style>', FONT_BLOCK + '\n</style>', 1)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(src, encoding='utf-8')
    print('slides:', len(SLIDES), 'notes:', len(NOTES), 'bytes:', OUT.stat().st_size)
    print('剩余[必填]:', src.count('[必填]'))


if __name__ == '__main__':
    main()
