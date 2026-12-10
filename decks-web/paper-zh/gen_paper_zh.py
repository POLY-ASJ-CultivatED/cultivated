#!/usr/bin/env python3
"""再生纸 ZH 网页 deck 生成器（guizang-ppt-skill 风格 B · 瑞士国际主义）。

内容事实源：/sdcard/CultivatED/paper-deck/build_deck.py 的 "zh" 文案块
（对应 OurWorld-M9-Recycled-Paper-CN 那份 8 页稿子）。

只使用 template-swiss.html 里真实存在的类：
chrome-min / h-hero / h-xl / h-sub / lead / kicker / meta-row / stat-card / stat-label /
stat-nb / kpi-hero / sub-card / grid-3-3 / timeline-h + tl-row + th-node + dot + label + yr /
accent-block / ink-block / num-mega / t-cat / t-meta / t-body-sm / half / split-half /
ascii-bg / frame-img / r-4x3
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'index.html'

TITLE = '再做一张纸 · Leo + Andrew · CultivatED 任务 9'

IMG = '../../site/assets/img/missions/'

SLIDES = []
NOTES = []


def slide(sid, animate, cls, layout, html):
    SLIDES.append((sid, animate, cls, layout, html.strip()))


def note(sid, title, section, minutes, purpose, talk, transition, cue):
    NOTES.append(dict(id=sid, title=title, section=section, minutes=minutes,
                      purpose=purpose, talk=talk, transition=transition, cue=cue))


def ch(left, right):
    return ('<div class="chrome-min"><span>%s</span><span>%s</span></div>' % (left, right))


def pic(src, cls, alt):
    """frame-img 容器 + 站点现场照片。"""
    return '<div class="frame-img %s"><img src="%s%s" alt="%s"></div>' % (cls, IMG, src, alt)


# ── P1 · 封面 ────────────────────────────────────────────────────────────
slide('cover', 'hero', 'accent', 'SWISS-COVER-ASCII', """
<div class="canvas-card" style="background:transparent">
  <canvas class="ascii-bg" aria-hidden="true" style="opacity:.26"></canvas>
  """ + ch('CULTIVATED · OUR WORLD · 任务 9', 'LEO + ANDREW') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:3.4vh;padding-bottom:2vh">
    <div class="kicker">六张现场照片 · 一条循环</div>
    <h1 class="h-hero" style="font-size:min(9.4vw,17vh);font-weight:200;margin-bottom:2.8vh">再做一张纸</h1>
    <p class="lead" style="max-width:46ch;font-size:min(1.62vw,2.5vh)">把废纸变回可以用的纸。收集、浸泡、打浆、抄纸、晾干——没有一步是跳得过去的。</p>
    <div class="meta-row"><span class="t-meta">Leo + Andrew</span><span class="t-meta">任务 9 · 手工造纸</span><span class="t-meta">六张现场照片</span></div>
    <p class="t-meta" style="margin-top:1.2vh">收集 · 浸泡 · 打浆 · 抄纸 · 晾干</p>
  </div>
</div>
""")

# ── P2 · 原料 ────────────────────────────────────────────────────────────
slide('raw', 'measure-up', '', 'S06', """
<div class="canvas-card">
  """ + ch('01 / 原料', 'CultivatED · 任务 9') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh;padding-bottom:1.6vh">
    <h2 class="h-xl" style="font-size:min(4.4vw,7.8vh);font-weight:200;margin-bottom:2.6vh">从手边的<br>废纸开始。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">收集</div><p class="t-body-sm" style="margin-top:1vh">挑干净的废纸，塑料和胶带挑掉。</p></div>
      <div class="sub-card"><div class="t-cat">去杂</div><p class="t-body-sm" style="margin-top:1vh">订书钉、覆膜都要拆掉，金属和塑料都不进打浆机。</p></div>
      <div class="sub-card"><div class="t-cat">撕碎</div><p class="t-body-sm" style="margin-top:1vh">撕成小片，纸片越小，水越容易进到纤维里。</p></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2vw;align-items:center">
      <p class="lead" style="max-width:26ch">原料就是废纸——这张纸本身就是原料。挑、拆、撕，三步做完再下水。</p>
            <div class="frame-img r-4x3" style="max-height:30vh"><img src="../../site/assets/img/missions/m9-03.jpg" alt="一叠写满字的废纸，就是这次的原料"></div>
    </div>
  </div>
</div>
""")

# ── P3 · 浸泡 ────────────────────────────────────────────────────────────
slide('soak', 'split-statement', 'split', 'S15', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:0 0 auto;height:100%">
    <div class="half" style="justify-content:center;gap:3.4vh;padding:5.6vh 3.6vw 6.4vh">
      <div class="kicker">02 / 浸泡</div>
      <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;margin-bottom:1.4vh">让水把<br>纤维唤醒。</h2>
      <p class="lead" style="max-width:30ch">让纸片完全浸没，用手搅拌、揉搓。能轻松撕开，就是泡好了。</p>
      <p class="t-meta">不设固定时间，以纸的状态为准。</p>
      <p class="t-meta">泡好之后：打浆 → 调浆 → 抄纸 → 晾干</p>
      <p class="t-meta">水脏了换一盆，杂质趁这一步冲掉。</p>
    </div>
    <div class="half" style="justify-content:center;padding:5.6vh 3.6vw 4.4vh;max-height:none">
      """ + pic('m9-02.jpg', 'r-4x3', '废纸片浸在蓝色水盆里') + """
    </div>
  </div>
</div>
""")

# ── P4 · 打浆 ────────────────────────────────────────────────────────────
slide('pulp', 'four-cards', '', 'S19', """
<div class="canvas-card">
  """ + ch('03 / 打浆', 'CultivatED · 任务 9') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh;padding-bottom:3.2vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.6vh);font-weight:200;margin-bottom:2.6vh">把纸还原成纤维。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">顺序</div><p class="t-body-sm" style="margin-top:1vh">先放纸，再加水。水比纸多一点，但别太多。</p></div>
      <div class="sub-card"><div class="t-cat">打法</div><p class="t-body-sm" style="margin-top:1vh">用破壁机直接打成纸浆，打完检查，没碎的再打一次。</p></div>
      <div class="sub-card"><div class="t-cat">别过头</div><p class="t-body-sm" style="margin-top:1vh">打太久会把纤维全部打坏，浆就没有筋骨了。</p></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2vw;align-items:center">
      <p class="t-meta">安全：清洁之前先断电。</p>
      <div class="frame-img r-4x3" style="max-height:28vh"><img src="../../site/assets/img/missions/m9-04.jpg" alt="打好纸浆的破壁机杯"></div>
    </div>
  </div>
</div>
""")

# ── P5 · 调浆 ────────────────────────────────────────────────────────────
slide('blend', 'system-diagram', 'dark', 'S13', """
<div class="canvas-card">
  """ + ch('04 / 调浆', 'CultivatED · 任务 9') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh;padding-bottom:3.2vh">
    <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;margin-bottom:2.6vh">加水、检查、冲洗杂质。</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">01 · 打完再加水</div><p class="t-body-sm" style="margin-top:1vh">太稀的时候用手扒拉，根本抓不起来。</p></div>
      <div class="sub-card"><div class="t-cat">02 · 调到能抓起</div><p class="t-body-sm" style="margin-top:1vh">加纸浆或少加水，再换水把杂质冲掉。</p></div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2vw;align-items:center">
      <p class="t-meta">太稀就抓不起来——这一步只看手感，不看表。</p>
      <div class="frame-img r-4x3" style="max-height:28vh"><img src="../../site/assets/img/missions/m9-06.jpg" alt="盆里换水冲洗纸浆"></div>
    </div>
  </div>
</div>
""")

# ── P6 · 抄纸压榨 ────────────────────────────────────────────────────────
slide('sheet', 'timeline-walk', '', 'S11', """
<div class="canvas-card">
  """ + ch('05 / 抄纸压榨', 'CultivatED · 任务 9') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh;padding-bottom:3.2vh">
    <h2 class="h-xl" style="font-size:min(3.8vw,7vh);font-weight:200;margin-bottom:4.6vh">把浆铺上去，<br>让水自己走。</h2>
    <div class="timeline-h" style="flex:0 0 auto">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">1</span><span class="t-cat">舀浆</span><p class="t-body-sm" style="margin:.6vh 0 0">把浆液舀到网框上。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2</span><span class="t-cat">起框</span><p class="t-body-sm" style="margin:.6vh 0 0">水平端起，别晃。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">3</span><span class="t-cat">沥水</span><p class="t-body-sm" style="margin:.6vh 0 0">让水自然落下，纤维留在网上。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">4</span><span class="t-cat">压榨</span><p class="t-body-sm" style="margin:.6vh 0 0">轻轻压出多余水分。</p></div></div>
      </div>
    </div>
    <p class="t-meta">这一步没有现场照片，上面是流程示意。</p>
    <p class="t-meta">舀浆 → 起框 → 沥水 → 压榨，四步都在水面上完成。</p>
  </div>
</div>
""")

# ── P7 · 晾干收尾 ────────────────────────────────────────────────────────
slide('dry', 'bar-grow', '', 'S07', """
<div class="canvas-card">
  """ + ch('06 / 晾干收尾', 'CultivatED · 任务 9') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:1.6vh;padding-bottom:2.4vh">
    <h2 class="h-xl" style="font-size:min(3.4vw,6.2vh);font-weight:200;margin-bottom:2.6vh">平放晾干，再慢慢撕下来。</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2vw;align-items:center">
      <div style="display:flex;flex-direction:column;gap:1.4vh">
        <p class="lead" style="max-width:26ch">纸要平放、放干透，再从网框上轻轻撕离，最后修边。</p>
        <p class="t-meta">晾干 → 撕离 → 修边</p>
        <p class="t-meta">压榨时上下各垫一层吸水布，水分被吸走，纤维留下。</p>
      </div>
      """ + pic('m9-07.jpg', 'r-4x3', '蓝色水盆里残留的纸纤维') + """
    </div>
  </div>
</div>
""")

# ── P8 · 收尾 ────────────────────────────────────────────────────────────
slide('closing', 'split-statement', '', 'SWISS-CLOSING-ASCII', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:0 0 auto;height:88%">
    <div class="half" style="justify-content:center;gap:2.6vh;padding-bottom:17vh!important">
      <div class="kicker">07 / 学到的内容</div>
      <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200;margin-bottom:1vh">废纸是<br>放错位置的原料。</h2>
      <p class="lead" style="max-width:32ch">纸可以重新变回原料；好过程靠耐心，不靠手快。</p>
    </div>
    <div class="half b-accent" style="justify-content:center;gap:2.6vh;padding-bottom:17vh!important">
      <div class="kicker" style="opacity:.8">任务 9</div>
      <div class="h-sub" style="font-weight:200;font-size:min(2.4vw,4.2vh);line-height:1.2">Leo + Andrew<br>手工造纸</div>
    </div>
  </div>
</div>
""")

# ── 讲稿 ─────────────────────────────────────────────────────────────────
note('cover', '再做一张纸', '开场', 0.8,
     '交代这是任务 9 的手工造纸记录，先给一条完整的循环',
     ['从手里这叠废纸开始，不先讲概念', '把五步循环一口气说完：收集、浸泡、打浆、抄纸、晾干', '说明后面每一页只拆其中一步'],
     '从封面进入第一步：原料', '停顿，确认观众屏已同步')
note('raw', '01 原料', '第一步', 1.0,
     '说明原料不是买来的纸浆，而是手边的废纸',
     ['挑干净废纸，塑料胶带先挑掉', '订书钉和覆膜必须拆，金属塑料都不进打浆机', '撕成小片是为了让水进到纤维里'],
     '原料备好，进入浸泡', '举起一片撕好的纸')
note('soak', '02 浸泡', '第二步', 1.0,
     '让观众理解浸泡的判据是纸的状态，不是时间',
     ['纸片要完全浸没在水面以下', '用手搅拌揉搓比用勺子直接', '能轻松撕开就是泡好了，不设固定时间'],
     '泡好之后进入打浆', '指出不靠表、靠手感')
note('pulp', '03 打浆', '第三步', 1.1,
     '讲清楚打浆的顺序和「别打过头」这条线',
     ['先放纸再加水，水比纸多一点但别太多', '破壁机直接打，打完检查，没碎的再打一次', '打太久纤维会全部打坏，浆就没有筋骨'],
     '浆打好，进入调浆', '强调清洁前先断电')
note('blend', '04 调浆', '第四步', 1.0,
     '说明浓度是靠手感调的，太稀就抓不起来',
     ['打完再加水，太稀时用手扒拉根本抓不起来', '加纸浆或少加水，调到能抓起', '顺手换水把杂质冲掉'],
     '浓度合适后进入抄纸', '这一页可以放慢')
note('sheet', '05 抄纸压榨', '第五步', 1.2,
     '用四个动作说明浆怎么变成一张湿纸',
     ['舀浆：把浆液铺到网框上', '起框要水平端，别晃', '沥水让水自然落下，纤维留在网上', '压榨是轻轻压出多余水分，不是使劲挤'],
     '湿纸成型，进入晾干', '说明这一页没有现场照片')
note('dry', '06 晾干收尾', '第六步', 1.0,
     '收尾三步，顺带解释压榨时为什么要垫吸水布',
     ['纸要平放、放干透', '从网框上轻轻撕离，最后修边', '压榨时上下各垫一层吸水布，水被吸走纤维留下'],
     '从流程转到结论', '指向晾干后的成品')
note('closing', '07 学到的内容', '收束', 0.9,
     '把整条流程收成一句可带走的话',
     ['回扣开场那条循环：废纸只是被放错了地方', '纸可以重新变回原料，这是这次最实在的收获', '好过程靠耐心，不靠手快'],
     '结束讲述，进入提问或致谢', '停顿两秒后致谢')


def build_slides():
    out = []
    for sid, animate, cls, layout, html in SLIDES:
        klass = ('slide ' + cls).strip()
        out.append('<section class="%s" data-animate="%s" data-slide-id="%s" data-layout="%s">\n%s\n</section>'
                   % (klass, animate, sid, layout, html))
    return '\n\n'.join(out)


def js(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def build_notes():
    rows = []
    for n in NOTES:
        talk = ', '.join(js(t) for t in n['talk'])
        rows.append(
            "  {\n"
            "    id: %s, title: %s, section: %s, minutes: %s,\n"
            "    purpose: %s,\n"
            "    talk: [%s],\n"
            "    transition: %s, cue: %s\n"
            "  }" % (js(n['id']), js(n['title']), js(n['section']), n['minutes'],
                     js(n['purpose']), talk, js(n['transition']), js(n['cue'])))
    return 'const SPEAKER_NOTES = [\n' + ',\n'.join(rows) + '\n];'


FONT_CSS = """
/* ===== Claude 字体（Claude Serif / Claude Sans / Anthropic Mono） ===== */
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-700.ttf') format('truetype');font-weight:700;font-display:swap}
@font-face{font-family:'Claude Sans';src:url('../fonts/claude-sans-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Anthropic Mono';src:url('../fonts/claude-mono-400.ttf') format('truetype');font-weight:400;font-display:swap}
h1,h2,h3,blockquote,.h-hero,.h-xl,.h-sub,.num-mega,.stat-nb,.yr{font-family:'Claude Serif','Noto Serif SC','Songti SC',serif!important}
p,span,div,li,body,.lead,.t-body-sm,.stat-label,.t-cat,.kicker{font-family:'Claude Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif!important}
.t-meta,.mono,code,.chrome-min{font-family:'Anthropic Mono',ui-monospace,'SF Mono',Menlo,monospace!important}

/* 时间轴只有 4 个节点，覆盖模板默认的 5 列 */
.timeline-h .tl-row{grid-template-columns:repeat(4,1fr)!important}
"""


def main():
    src = TPL.read_text(encoding='utf-8')
    src = src.replace('</style>', FONT_CSS + '</style>', 1)
    src = re.sub(r'<title>.*?</title>', '<title>%s</title>' % TITLE, src, count=1)
    src = re.sub(r'(<html[^>]*?)data-theme="[a-z-]*"', r'\1data-theme="lemon-green"', src, count=1)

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


if __name__ == '__main__':
    main()
