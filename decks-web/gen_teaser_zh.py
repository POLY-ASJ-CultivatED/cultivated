#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""中文预告版 HTML deck 生成器（guizang-ppt-skill 风格 B · 瑞士国际主义）。

7 页，面向中文同学与老师，语感按简读版写，不是英文版的机翻。

只使用 template-swiss.html 里**真实存在**的类：
chrome-min / h-hero / h-xl / h-sub / lead / kicker / meta-row / stat-card / stat-label /
stat-nb / kpi-hero / sub-card / grid-2-7-5 / grid-3-3 / span-N / timeline-h / tl-row /
th-node / dot / label / yr / t-cat / t-meta / t-body-sm / half / split-half / ascii-bg

内容事实源：/sdcard/CultivatED/deck_teaser/html/cn/s01-s07.html
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'teaser-zh' / 'index.html'

TITLE = 'CultivatED · 预告版'

LAYOUTS = {
    'cover': 'SWISS-COVER-ASCII',
    'what-moved': 'S06',
    'three-things': 'S13',
    'stages': 'S11',
    'evidence': 'S19',
    'gaps': 'S07',
    'closing': 'SWISS-CLOSING-ASCII',
}

SLIDES = []


def slide(sid, animate, cls, html):
    SLIDES.append((sid, animate, cls, html.strip()))


CHROME = '<div class="chrome-min"><span>{left}</span><span>{right}</span></div>'


def ch(left, right):
    return CHROME.format(left=left, right=right)


FOOT = 'CultivatED · Our World · ASJ 琶洲 · 2026'

# P1 · 封面：ASCII 点阵 + 大字 + 一句预告
slide('cover', 'hero', 'accent', """
<div class="canvas-card" style="background:transparent">
  <canvas class="ascii-bg" aria-hidden="true" style="opacity:.28"></canvas>
  """ + ch('ASJ 琶洲 · 2026', '主任务预告') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.6vh">
    <div class="kicker">八个人 · 一个月 · 每一笔都留了记录</div>
    <h1 class="h-hero" style="font-size:min(6.4vw,11.6vh);font-weight:200;margin-bottom:1vh">把减碳做成<br>看得见的证据</h1>
    <p class="lead" style="max-width:30ch;font-size:min(1.5vw,2.3vh)">这里是预告，不是结论。完整账本在下面这个地址，谁都能点开、也能自己重算一遍。</p>
    <div class="meta-row"><span class="t-meta">shawnsun-debug.github.io/cultivated</span><span class="t-meta">07 页 · 约 8 分钟</span></div>
  </div>
</div>
""")

# P2 · 变了什么：三个硬数字（左一大 + 右三小的中文节奏改成等宽三卡）
slide('what-moved', 'measure-up', '', """
<div class="canvas-card">
  """ + ch('01 / 变了什么', FOOT) + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.2vh">
    <h2 class="h-xl" style="font-size:min(4.9vw,8.9vh);font-weight:200">人动了，<br>打车也少了。</h2>
    <div class="grid-3-3" style="display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;align-items:stretch">
      <div class="stat-card accent-top"><div class="stat-label">骑行次数 · 9—11 月</div><div class="stat-nb">57</div><p class="t-body-sm" style="margin-top:1vh">共 ¥73.10</p></div>
      <div class="stat-card accent-top"><div class="stat-label">步数 · 11 月 App 估算</div><div class="stat-nb">6504</div><p class="t-body-sm" style="margin-top:1vh">每天，不是实测</p></div>
      <div class="stat-card accent-top"><div class="stat-label">日常打车支出 · 9 月比 11 月</div><div class="stat-nb">−69%</div><p class="t-body-sm" style="margin-top:1vh">18 次降到 6 次</p></div>
    </div>
    <p class="lead" style="max-width:56ch">范围只有这八个人，不涉及全校。数字小，但每一笔都对着截图能查。</p>
  </div>
</div>
""")

# P3 · 三件小事：编号卡
slide('three-things', 'four-cards', '', """
<div class="canvas-card">
  """ + ch('02 / 三件小事', FOOT) + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.2vh">
    <h2 class="h-xl" style="font-size:min(4.2vw,7.8vh);font-weight:200">都不难，<br>难的是连做三十天。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="nb-corner">01</div><div class="t-cat">光盘行动</div><p class="t-body-sm" style="margin-top:1vh">一顿不带一次性餐盒的饭。省下的是餐盒，不是饭量。</p></div>
      <div class="sub-card"><div class="nb-corner">02</div><div class="t-cat">自带水杯</div><p class="t-body-sm" style="margin-top:1vh">不再买瓶装水。一天一个瓶子，一个月就是三十个。</p></div>
      <div class="sub-card"><div class="nb-corner">03</div><div class="t-cat">关灯 · 地铁骑行</div><p class="t-body-sm" style="margin-top:1vh">少用电，少打车。效果直接落在账单上，看得见。</p></div>
    </div>
    <p class="t-meta">三件事从 11 月 9 日做到 22 日，十四天窗口里每一笔都有账可查。</p>
  </div>
</div>
""")

# P4 · 四个阶段：横向年表（.timeline-h > .tl-row > .th-node.up）
slide('stages', 'timeline-walk', '', """
<div class="canvas-card">
  """ + ch('03 / 位置', FOOT) + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:6vh">
    <h2 class="h-xl" style="font-size:min(4.3vw,8vh);font-weight:200">四个阶段，八个人。</h2>
    <div class="timeline-h" style="flex:0 0 auto">
      <div class="tl-row">
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2026.11</span><span class="t-cat">打底</span><p class="t-body-sm" style="margin:.6vh 0 0">线上启动会、三次户外拍摄、重新记账。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2026.12</span><span class="t-cat">定型</span><p class="t-body-sm" style="margin:.6vh 0 0">12.18 书面方案、海报主张、视频脚本。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2027.01—04</span><span class="t-cat">执行</span><p class="t-body-sm" style="margin:.6vh 0 0">确认范围、行动与反馈、4 月复测。</p></div></div>
        <div class="th-node up"><div class="dot"></div><div class="label"><span class="yr">2027.05—06</span><span class="t-cat">展示</span><p class="t-body-sm" style="margin:.6vh 0 0">海报定稿、视频成片、跨校展示。</p></div></div>
      </div>
    </div>
    <p class="t-meta">分工：主任务 Kellie · Shawn｜M9 Leo · Andrew｜M10 Nathalie · Sunny｜L1 Dora · Ann</p>
  </div>
</div>
""")

# P5 · 证据在哪：三张入口卡
slide('evidence', 'system-diagram', '', """
<div class="canvas-card">
  """ + ch('04 / 证据在哪', FOOT) + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4.2vh">
    <h2 class="h-xl" style="font-size:min(4.2vw,7.8vh);font-weight:200">每个数字，<br>都能点开查。</h2>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">钱</div><p class="t-body-sm" style="margin-top:1vh">两个月摆在一起，打车降 69%。</p><p class="t-meta" style="margin-top:1vh">/evidence.html#g1</p></div>
      <div class="sub-card"><div class="t-cat">出行</div><p class="t-body-sm" style="margin-top:1vh">六十次骑行，一次一张截图。</p><p class="t-meta" style="margin-top:1vh">/evidence.html#g2</p></div>
      <div class="sub-card"><div class="t-cat">交付</div><p class="t-body-sm" style="margin-top:1vh">能交出去什么，还缺什么，都写在明处。</p><p class="t-meta" style="margin-top:1vh">/evidence.html#g3</p></div>
    </div>
    <p class="t-meta">方法、口径和局限写在 /story.html。看不懂的地方，现场可以一起翻。</p>
  </div>
</div>
""")

# P6 · 还缺什么：两栏缺口清单
slide('gaps', 'number-walk', 'dark', """
<div class="canvas-card">
  """ + ch('05 / 还缺什么', FOOT) + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:4vh">
    <h2 class="h-xl" style="font-size:min(4.6vw,8.6vh);font-weight:200">缺口写在明处。</h2>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:1vh 2.4vw">
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">01</span><p class="t-body-sm" style="margin:.5vh 0 0">样本只有本组八人，不能代表全校。</p></div>
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">02</span><p class="t-body-sm" style="margin:.5vh 0 0">账本只有一个人记，口径靠她一个人保持。</p></div>
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">03</span><p class="t-body-sm" style="margin:.5vh 0 0">步数是 App 估算值，不是实测。</p></div>
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">04</span><p class="t-body-sm" style="margin:.5vh 0 0">六十张骑行截图里，只有二十八张能读出日期。</p></div>
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">05</span><p class="t-body-sm" style="margin:.5vh 0 0">11 月部分证据是截图，不是原始导出。</p></div>
      <div style="border-bottom:1px solid var(--line);padding:.9vh 0"><span class="t-cat">06</span><p class="t-body-sm" style="margin:.5vh 0 0">十四天打卡的每日计数仍然缺。</p></div>
    </div>
    <p class="t-meta">这些不改数字，只是让读的人知道该信到哪一步。</p>
  </div>
</div>
""")

# P7 · 收尾：双栏到 12.18
slide('closing', 'split-statement', '', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:0 0 auto;height:88%">
    <div class="half" style="justify-content:center;gap:2.4vh;padding-bottom:17vh!important">
      <div class="kicker">06 / 到 12.18</div>
      <h2 class="h-xl" style="font-size:min(3.2vw,5.8vh);font-weight:200;margin-bottom:1.4vh">四步，<br>一个截止日。</h2>
      <p class="lead" style="max-width:32ch">11.29 证据交齐 · 12.05 数字锁定 · 12.12 粗剪 · 12.18 提交。</p>
    </div>
    <div class="half b-accent" style="justify-content:center;gap:2.2vh;padding-bottom:17vh!important">
      <div class="kicker" style="opacity:.8">cultivated</div>
      <div class="h-sub" style="font-weight:200;font-size:min(2.2vw,3.8vh);line-height:1.2">八个人。<br>一个月。<br>每一行都能查。</div>
      <p class="t-meta">shawnsun-debug.github.io/cultivated</p>
    </div>
  </div>
</div>
""")


# ---------------------------------------------------------------- 备注

NOTES = [
    ('cover', '封面', '开场', 0.8, '建立预告基调，交代这不是结论',
     ['先说清这是预告版，完整账本在网址里',
      '八个人一个月，强调范围小、记录实',
      '不要在这里抛数字，留到第二页'],
     '从“预告”进入“到底变了什么”', '停顿，确认观众屏已同步'),
    ('what-moved', '变了什么', '主体', 1.2, '用三个硬数字建立可信度',
     ['57 次骑行、日均 6504 步、打车支出降 69%，逐个念',
      '主动说明范围只有八人，不涉及全校',
      '被问步数就说是 App 估算，不是实测'],
     '从数字进入“具体做了哪三件事”', ''),
    ('three-things', '三件小事', '主体', 1.4, '说明行动本身有多朴素',
     ['光盘、水杯、关灯与地铁骑行，三样都不难',
      '关键是连做十四天，时间窗写清楚',
      '不要夸大单次行动的效果'],
     '从“做了什么”进入“现在走到哪一步”', ''),
    ('stages', '位置', '主体', 1.4, '交代项目当前处于哪个阶段',
     ['四个阶段：打底、定型、执行、展示',
      '强调现在是 12 月，正处在定型',
      '分工顺带念一遍，让人知道谁负责什么'],
     '从时间进入“证据放在哪”', ''),
    ('evidence', '证据在哪', '主体', 1.6, '给出可当场核对的入口',
     ['钱、出行、交付三条入口，每条都能点开',
      '说明方法和局限写在 story 页',
      '这一页可以现场打开网页演示'],
     '从入口进入“还差什么”', '可现场打开网页'),
    ('gaps', '还缺什么', '主体', 1.4, '主动暴露局限，换取信任',
     ['六条缺口逐条念，不要跳过第 2 和第 4 条',
      '强调写明缺口不等于数字无效',
      '被追问时直接承认样本小'],
     '从缺口进入下一步的时间表', '放慢语速，这是最容易被质疑的一页'),
    ('closing', '到 12.18', '收束', 0.9, '收束并给出具体时间点',
     ['四个节点：11.29、12.05、12.12、12.18',
      '回扣开场那句“看得见的证据”',
      '最后把网址再报一次，方便拍照'],
     '结束预告，进入提问或致谢', '停顿 2 秒后致谢'),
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
