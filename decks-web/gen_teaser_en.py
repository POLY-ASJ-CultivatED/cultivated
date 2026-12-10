#!/usr/bin/env python3
"""预告版英文 deck 生成器（瑞士风 B + Claude 字体，6 页）。

内容事实源：/sdcard/CultivatED/deck_teaser/build.py 的 EN 列表。
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'teaser-en' / 'index.html'

TITLE = 'CultivatED · Main Mission Trailer'

LAYOUTS = {
    'cover': 'SWISS-COVER-ASCII',
    'numbers': 'S06',
    'changes': 'S19',
    'evidence': 'S16',
    'gaps': 'S20',
    'timeline': 'S11',
    'closing': 'SWISS-CLOSING-ASCII',
}

SLIDES = []


def slide(sid, animate, cls, html):
    SLIDES.append((sid, animate, cls, html.strip()))


def ch(left, right):
    return f'<div class="chrome-min"><span>{left}</span><span>{right}</span></div>'


# P1 封面
slide('cover', 'hero', 'accent', """
<div class="canvas-card" style="background:transparent">
  <canvas class="ascii-bg" aria-hidden="true" style="opacity:.28"></canvas>
  """ + ch('CultivatED · Our World · Main Mission', 'Trailer') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4vh">
    <div class="kicker">A TRAILER · THE FULL STORY IS ONLINE</div>
    <h1 class="h-hero" style="font-size:min(6.2vw,11vh);font-weight:200;max-width:19ch">Carbon cuts, with proof anyone can check</h1>
    <p class="lead" style="max-width:52ch">Eight people, one month of tracked movement, and a record anyone can open. This deck is the trailer; the full story lives at the address below.</p>
    <div class="t-meta">shawnsun-debug.github.io/cultivated</div>
  </div>
</div>
""")

# P2 数字
slide('numbers', 'measure-up', '', """
<div class="canvas-card">
  """ + ch('01 / What changed', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4.2vw,7.6vh);font-weight:200;margin-bottom:1.2vh">More walking and cycling; fewer taxis</h2>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.4vw;align-items:stretch">
      <div class="stat-card accent-top"><div class="stat-label">Rides, Sep–Nov</div><div class="stat-nb">57</div><div class="t-meta" style="margin-top:.8vh">¥73.10 in total</div></div>
      <div class="stat-card accent-top"><div class="stat-label">Steps a day, Nov</div><div class="stat-nb">6,504</div><div class="t-meta" style="margin-top:.8vh">app estimate</div></div>
      <div class="stat-card accent-top"><div class="stat-label">Daily taxi spend</div><div class="stat-nb">−69%</div><div class="t-meta" style="margin-top:.8vh">Sep → Nov</div></div>
      <div class="stat-card accent-top"><div class="stat-label">Written proposal due</div><div class="stat-nb">12.18</div><div class="t-meta" style="margin-top:.8vh">deadline</div></div>
    </div>
    <p class="t-meta">Taxis: 18 trips in September, 6 in November. Scope: these eight participants only.</p>
  </div>
</div>
""")

# P3 三件小事
slide('changes', 'four-cards', '', """
<div class="canvas-card">
  """ + ch('02 / Three small things', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4vw,7.2vh);font-weight:200;margin-bottom:1.2vh">None of them is hard. Thirty days of them is.</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.6vw;align-items:stretch">
      <div class="sub-card"><div class="nb-corner">01</div><div class="t-cat">Clean plate</div><p class="t-body-sm" style="margin-top:1vh">A meal without a takeaway box.</p><p class="t-meta" style="margin-top:1.4vh">Fewer boxes</p></div>
      <div class="sub-card"><div class="nb-corner">02</div><div class="t-cat">Own bottle</div><p class="t-body-sm" style="margin-top:1vh">No more bottled water.</p><p class="t-meta" style="margin-top:1.4vh">Fewer bottles</p></div>
      <div class="sub-card"><div class="nb-corner">03</div><div class="t-cat">Lights off, metro and bike</div><p class="t-body-sm" style="margin-top:1vh">Less power, fewer taxi trips.</p><p class="t-meta" style="margin-top:1.4vh">Lower bill</p></div>
    </div>
  </div>
</div>
""")

# P4 证据在哪
slide('evidence', 'system-diagram', '', """
<div class="canvas-card">
  """ + ch('03 / Where the evidence is', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4vw,7.2vh);font-weight:200;margin-bottom:1.2vh">Three groups, every figure pointable</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.6vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">Money</div><p class="t-body-sm" style="margin-top:1vh">Two months side by side, taxi down 69%.</p><p class="t-meta" style="margin-top:1.4vh">/evidence.html#g1</p></div>
      <div class="sub-card"><div class="t-cat">Movement</div><p class="t-body-sm" style="margin-top:1vh">Sixty rides, one screenshot each.</p><p class="t-meta" style="margin-top:1.4vh">/evidence.html#g2</p></div>
      <div class="sub-card"><div class="t-cat">Hand in</div><p class="t-body-sm" style="margin-top:1vh">What can be submitted, and what is missing.</p><p class="t-meta" style="margin-top:1.4vh">/evidence.html#g3</p></div>
    </div>
  </div>
</div>
""")

# P5 缺口
slide('gaps', 'manifesto', 'dark', """
<div class="canvas-card">
  """ + ch('04 / What is still missing', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4.2vw,7.6vh);font-weight:200;margin-bottom:1.2vh">The gaps are written where you can see them.</h2>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:1.6vh 3vw">
      <p class="t-body-sm">· Sample is eight people, not the whole school.</p>
      <p class="t-body-sm">· One person keeps the ledger; consistency rests on her.</p>
      <p class="t-body-sm">· Step counts are app estimates, not measurements.</p>
      <p class="t-body-sm">· Only 28 of 60 ride screenshots carry a readable date.</p>
      <p class="t-body-sm">· Some November evidence is screenshots, not raw exports.</p>
      <p class="t-body-sm">· Daily counts for the 14-day check-in are still missing.</p>
    </div>
  </div>
</div>
""")

# P6 时间线 + 收尾合一
slide('timeline', 'timeline-walk', '', """
<div class="canvas-card">
  """ + ch('05 / To 12.18', 'CultivatED') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh">
    <h2 class="h-xl" style="font-size:min(4vw,7.2vh);font-weight:200">Four steps, one deadline.</h2>
    <div class="timeline-h" style="flex:0 0 auto">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">11.29</span><span class="t-cat">Handed in</span><p class="t-body-sm" style="margin:.6vh 0 0">All four evidence items in.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">11.30–12.05</span><span class="t-cat">Lock</span><p class="t-body-sm" style="margin:.6vh 0 0">Poster claim fixed, numbers frozen.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">12.05–12.12</span><span class="t-cat">Cut</span><p class="t-body-sm" style="margin:.6vh 0 0">Rough cut and the proposal spine.</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">12.12–12.18</span><span class="t-cat">Submit</span><p class="t-body-sm" style="margin:.6vh 0 0">Final pass, proofread, submit.</p></div></div>
      </div>
    </div>
    <p class="t-meta">Everything above is checkable at shawnsun-debug.github.io/cultivated</p>
  </div>
</div>
""")

NOTES = [
    ('cover', TITLE, '开场', 0.6, '三十秒内让人知道这是什么、去哪看',
     ['一句话：这不是口号，是一份别人能打开查的记录', '明确说这是预告，完整版在网址上', '别在这页讲方法'],
     '从“是什么”进入“变了什么”', ''),
    ('numbers', 'What changed', '主体', 1.2, '四个硬数字建立可信度',
     ['57 次骑行共 ¥73.10，这是实际记账', '−69% 是打车支出，不是碳排放', '6,504 步是 App 估算，要说明'],
     '从数字进入“具体做了什么”', ''),
    ('changes', 'Three small things', '主体', 1.0, '把抽象减碳落到三个动作',
     ['三件事都不难，难的是连做三十天', '每件都对应一个可数的减量', '不要夸大效果'],
     '从动作进入“证据在哪”', ''),
    ('evidence', 'Where the evidence is', '主体', 1.4, '证明每个数字可点开',
     ['三组分别对应钱、出行、交付', '鼓励现场打开网址验证一条', '强调可复核才是重点'],
     '从证据进入“还缺什么”', '可现场打开网页'),
    ('gaps', 'What is still missing', '转折', 1.0, '主动暴露局限，换取信任',
     ['六条缺口一条不藏', '主动说缺点比藏起来更有说服力', '这页最容易打动人，别跳过'],
     '从缺口进入时间安排', '放慢语速'),
    ('timeline', 'To 12.18', '收束', 0.8, '用截止日收束',
     ['四步到 12.18', '第一步已完成，说明不是空计划', '最后再报一次网址'],
     '结束，进入提问', ''),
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


def main():
    src = TPL.read_text(encoding='utf-8')
    src = re.sub(r'<title>.*?</title>', f'<title>{TITLE}</title>', src, count=1)
    if 'data-theme=' in src.split('>')[0]:
        src = re.sub(r'(<html[^>]*?)data-theme="[a-z-]*"', r'\1data-theme="lemon-green"', src, count=1)
    else:
        src = src.replace('<html', '<html data-theme="lemon-green"', 1)

    m_start = src.index('<div id="deck">') + len('<div id="deck">')
    nav_marker = '<div id="nav"></div>'
    m_end = src.index(nav_marker, m_start)
    src = src[:m_start] + '\n' + build_slides() + '\n</div>\n\n' + src[m_end:]

    n_start = src.index('const SPEAKER_NOTES')
    n_end = src.index('];', n_start) + 2
    src = src[:n_start] + build_notes() + src[n_end:]

    font_block = (HERE / 'font-block.css').read_text(encoding='utf-8')
    src = src.replace('</style>', font_block + '\n</style>', 1)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(src, encoding='utf-8')
    print('slides:', len(SLIDES), 'notes:', len(NOTES), 'bytes:', OUT.stat().st_size)
    print('剩余[必填]:', src.count('[必填]'))


if __name__ == '__main__':
    main()
