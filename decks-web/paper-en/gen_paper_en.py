#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""再生纸 EN · 8 页网页 deck 生成器

事实源：/sdcard/CultivatED/paper-deck/build_deck.py 的 T["en"]（8 页）
骨架照 /sdcard/CultivatED/decks-web/gen_en_main.py：
  读 template-swiss.html → 替换 <div id="deck"> 内容（保留 #nav）→ 替换 SPEAKER_NOTES → 注入字体。
只许用模板 <style> 里真实存在的类名（见票面硬规矩第 1 条）。
"""
import pathlib
import re

HERE = pathlib.Path(__file__).parent
TPL = pathlib.Path('/root/.agents/skills/guizang-ppt-skill/assets/template-swiss.html')
OUT = HERE / 'index.html'

TITLE = 'Recycled Paper · Mission 9 · Leo + Andrew'

IMG = 'images'

LAYOUTS = {
    'cover': 'SWISS-COVER-ASCII',
    'raw': 'S02',
    'soak': 'S13',
    'blend': 'S19',
    'dilute': 'S08',
    'form': 'S17',
    'dry': 'S05',
    'closing': 'SWISS-CLOSING-ASCII',
}

SLIDES = []
NOTES = []

CHROME = '<div class="chrome-min"><div class="l">{left}</div><div class="r">{right}</div></div>'


def ch(left, right):
    return CHROME.format(left=left, right=right)


def slide(sid, animate, cls, html):
    SLIDES.append((sid, animate, cls, html.strip()))


def note(sid, title, section, minutes, purpose, talk, transition, cue=''):
    NOTES.append((sid, title, section, minutes, purpose, talk, transition, cue))


def fig(src, slot, ratio='r-21x9', style='', caption=''):
    """模板里的真实图片框：.frame-img 包 <img>，必须带 data-image-slot。"""
    cap = f'<p class="t-meta" style="margin-top:.8vh">{caption}</p>' if caption else ''
    st = f' style="{style}"' if style else ''
    return (
        '<div style="display:flex;flex-direction:column;justify-content:center">'
        f'<div class="frame-img {ratio}"{st}>'
        f'<img src="{src}" data-image-slot="{slot}" alt="{caption}">'
        f'</div>{cap}</div>'
    )


# ------------------------------------------------------------------ #
# P1 · 封面：ASCII 点阵 + 大字 + 一句话
# ------------------------------------------------------------------ #
slide('cover', 'hero', 'accent', """
<div class="canvas-card" style="background:transparent">
  <canvas class="ascii-bg" aria-hidden="true" style="opacity:.28"></canvas>
  """ + ch('CultivatED · Our World · Mission 9', 'Leo + Andrew') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2.6vh;padding-bottom:1.6vh">
    <div class="kicker">TURNING WASTE PAPER INTO NEW MATERIAL</div>
    <h1 class="h-hero" style="font-size:min(8.2vw,15vh);font-weight:200;margin-bottom:1.2vh">Paper,<br>again.</h1>
    <p class="lead" style="max-width:54ch;font-size:min(1.5vw,2.3vh)">Six photographs. One simple cycle: collect, soak, blend, form, dry. Nothing here is a factory. Two students and a bucket.</p>
    <div class="meta-row"><span class="t-meta">Leo + Andrew</span><span class="t-meta">Mission 9 · 2026</span></div>
  </div>
</div>
""")

note('cover', 'Paper, again', 'Opening', 1.0,
     'Frame it as a material experiment, not a craft demo.',
     [
         'We did not make a poster about recycling. We made paper.',
         'Everything on the next seven pages is a step you could repeat in a classroom.',
         'The claim is small and checkable: waste paper can become raw material again.',
     ],
     'Start at the waste paper itself.', 'Opening line.')

# ------------------------------------------------------------------ #
# P2 · 原料：时间线 + 三步（S02）
# ------------------------------------------------------------------ #
slide('raw', 'timeline-walk', '', """
<div class="canvas-card">
  """ + ch('01 / Raw material', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2.4vh">
    <div class="grid-2-7-5" style="align-items:end">
      <h2 class="h-xl" style="font-size:min(4vw,7.2vh);font-weight:200;margin:0 0 1.4vh">Start with<br>what is here.</h2>
      <p class="lead" style="max-width:38ch;margin:0">Raw material: waste paper. Not bought pulp, not a kit. The paper already in the recycling bin.</p>
    </div>
    """ + fig(IMG + '/01-raw-paper.jpg', 's02-hero-21x9', 'r-4x3',
              'max-height:34vh', 'Waste paper collected for the first batch.') + """
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1.6vw;align-items:stretch">
      <div class="sub-card"><div class="t-cat">01 · Collect</div><p class="t-body-sm" style="margin:.6vh 0 0">Clean waste paper only.</p></div>
      <div class="sub-card"><div class="t-cat">02 · Strip</div><p class="t-body-sm" style="margin:.6vh 0 0">Out go staples, tape, plastic film.</p></div>
      <div class="sub-card"><div class="t-cat">03 · Tear</div><p class="t-body-sm" style="margin:.6vh 0 0">Small pieces let water reach the fibres.</p></div>
    </div>
  </div>
</div>
""")

note('raw', 'Start with what is here', 'Step 1 · Raw material', 1.5,
     'Raw material is free and local; that is the whole point.',
     [
         'Clean waste paper, no plastic, no tape.',
         'Staples and coatings have to come off first, or they end up in the sheet.',
         'Tearing is not busywork: smaller pieces give water a shorter path to the fibres.',
     ],
     'Once it is torn, the paper stops being paper.', 'Point at the photo.')

# ------------------------------------------------------------------ #
# P3 · 浸泡：左 ink 块 + 右三卡（S13）
# ------------------------------------------------------------------ #
slide('soak', 'split-statement', '', """
<div class="canvas-card">
  """ + ch('02 / Soak', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:1.6vh">
    <h2 class="h-xl" style="font-size:min(3.6vw,6.2vh);font-weight:200;margin-bottom:.4vh">Let water<br>wake the fibres.</h2>
    <div style="display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:1.6vw;align-items:stretch">
      <div class="ink-block" style="display:flex;flex-direction:column;justify-content:flex-end;gap:1.2vh">
        <div class="t-cat" style="opacity:.72">Soak</div>
        <p class="lead" style="margin:0">Cover the paper with water and leave it. Fibres separate with time, not force.</p>
      </div>
      <div style="display:flex;flex-direction:column;justify-content:center">
        <div class="frame-img r-4x3" style="max-height:30vh"><img src="images/02-soaking.jpg" data-image-slot="s13-hero-4x3" alt="Soaking: the scraps soften before blending."></div>
        <p class="t-meta" style="margin-top:.9vh">Soaking: the scraps soften before blending.</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:1.1vh;justify-content:center">
        <div class="sub-card" style="padding:1vh .9vw"><div class="t-cat">01 · Cover</div><p class="t-body-sm" style="margin-top:.6vh">Keep every scrap under the surface.</p></div>
        <div class="sub-card" style="padding:1vh .9vw"><div class="t-cat">02 · Stir</div><p class="t-body-sm" style="margin-top:.6vh">Rub until it softens. Fingers beat a spoon.</p></div>
        <div class="sub-card" style="padding:1vh .9vw"><div class="t-cat">03 · Check</div><p class="t-body-sm" style="margin-top:.6vh">If a piece pulls apart easily, it is ready.</p></div>
      </div>
    </div>
    <p class="t-meta">No invented timing. Go by how the paper feels.</p>
  </div>
</div>
""")

note('soak', 'Let water wake the fibres', 'Step 2 · Soak', 1.5,
     'Time is the ingredient nobody can buy.',
     [
         'We covered it with water and left it alone.',
         'Stirring helps, but the fibres are separating because of water, not because of effort.',
         'The check is a tear test, not a clock: if it pulls apart, it is ready.',
     ],
     'Soft paper goes into the blender.', 'Hand demo if a sample is available.')


# ------------------------------------------------------------------ #
# P4 · 打浆：左标题 + 右三卡，配打浆照片（S19）
# ------------------------------------------------------------------ #
slide('blend', 'bar-grow', '', """
<div class="canvas-card">
  """ + ch('03 / Blend', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:0">
    <div class="grid-2-7-5" style="align-items:end">
      <h2 class="h-xl" style="font-size:min(3.5vw,6.2vh);font-weight:200;margin:0 0 1.4vh">Turn paper<br>back into pulp.</h2>
      <p class="lead" style="max-width:38ch;margin:0">Blend: back to fibres. The blender is doing in a minute what water was doing slowly.</p>
    </div>
    <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:1.8vw;align-items:stretch">
      """ + fig(IMG + '/06-blender.jpg', 's19-hero-21x9', 'r-4x3',
                'max-height:30vh', 'Blender on the desk, pulp still settling.') + """
      <div style="display:flex;flex-direction:column;gap:.6vh;justify-content:center">
        <div class="sub-card" style="padding:.9vh .9vw"><div class="t-cat">01 · Order</div><p class="t-body-sm" style="margin:.5vh 0 0">Paper first, then water. A little more water than paper.</p></div>
        <div class="sub-card" style="padding:.9vh .9vw"><div class="t-cat">02 · Check</div><p class="t-body-sm" style="margin:.5vh 0 0">Pieces left? Blend again. No pieces? Stop.</p></div>
        <div class="sub-card" style="padding:.9vh .9vw"><div class="t-cat">03 · Limit</div><p class="t-body-sm" style="margin:.5vh 0 0">Too long and the fibres are destroyed. Unplug before cleaning.</p></div>
      </div>
    </div>
  </div>
</div>
""")

note('blend', 'Turn paper back into pulp', 'Step 3 · Blend', 1.5,
     'Machines make this fast, which makes over-blending the easy mistake.',
     [
         'Paper first, then water, and only a little more water than paper.',
         'Check it, blend again if pieces are left.',
         'Over-blending destroys fibre length, and short fibre makes weak paper. More is not better.',
     ],
     'Now the pulp is too thick to use.', 'Safety line, then move on.')

# ------------------------------------------------------------------ #
# P5 · 稀释 + 冲洗：双列对比（S08）
# ------------------------------------------------------------------ #
slide('dilute', 'split-statement', '', """
<div class="canvas-card">
  """ + ch('04 / Dilute + rinse', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2.2vh">
    <h2 class="h-xl" style="font-size:min(3.8vw,6.8vh);font-weight:200;margin-bottom:.6vh">Add water. Check. Rinse.</h2>
    <p class="lead" style="max-width:56ch">Dilute: too thin and it will not hold. Too thick and it will not spread. The hand is the gauge.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.8vw;align-items:stretch">
      <div style="display:flex;flex-direction:column;gap:1vh">
        <div class="frame-img r-16x9" style="max-height:30vh"><img src="images/04-water.jpg" data-image-slot="s08-left-16x9" alt="Water added to the pulp."></div>
        <div class="t-cat">01 · Add water, then check</div>
        <p class="t-body-sm" style="margin:0">Too watery? Your hand cannot lift it off the screen.</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:1vh">
        <div class="frame-img r-16x9" style="max-height:30vh"><img src="images/05-rinse-basin.jpg" data-image-slot="s08-right-16x9" alt="Rinsing the pulp in a basin."></div>
        <div class="t-cat">02 · Adjust, then rinse</div>
        <p class="t-body-sm" style="margin:0">Thicken until it holds; rinse out debris with clean water.</p>
      </div>
    </div>
  </div>
</div>
""")

note('dilute', 'Add water. Check. Rinse.', 'Step 4 · Dilute + rinse', 1.5,
     'Consistency is judged by hand, not by a recipe.',
     [
         'We add water until the pulp can be lifted, not poured.',
         'If it is too watery, your hand cannot lift it, so add pulp or pour some water off.',
         'Rinsing matters: debris left in the pulp ends up as grey specks in the sheet.',
     ],
     'Now the pulp can be spread.', 'Photo points at the bucket.')

# ------------------------------------------------------------------ #
# P6 · 抄纸压榨：流程四段（S17）
# ------------------------------------------------------------------ #
slide('form', 'timeline-walk', '', """
<div class="canvas-card">
  """ + ch('05 / Form + press', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2.2vh">
    <div class="grid-2-7-5" style="align-items:end">
      <h2 class="h-xl" style="font-size:min(4.2vw,7.6vh);font-weight:200;margin:0">Lift, drain,<br>press.</h2>
      <p class="lead" style="max-width:40ch;margin:0">Spread the pulp over a screen and let the water fall. The fibres stay; a gentle press takes the rest.</p>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1.4vw;align-items:stretch">
      <div class="sub-card"><div class="num-mega" style="font-size:min(3vw,5.2vh);line-height:1">1</div><div class="t-cat" style="margin-top:.8vh">Scoop</div><p class="t-body-sm" style="margin:.6vh 0 0">Pour the pulp over the screen.</p></div>
      <div class="sub-card"><div class="num-mega" style="font-size:min(3vw,5.2vh);line-height:1">2</div><div class="t-cat" style="margin-top:.8vh">Lift</div><p class="t-body-sm" style="margin:.6vh 0 0">Raise the frame level, keep it flat.</p></div>
      <div class="sub-card"><div class="num-mega" style="font-size:min(3vw,5.2vh);line-height:1">3</div><div class="t-cat" style="margin-top:.8vh">Drain</div><p class="t-body-sm" style="margin:.6vh 0 0">Let the water fall through the mesh.</p></div>
      <div class="sub-card"><div class="num-mega" style="font-size:min(3vw,5.2vh);line-height:1">4</div><div class="t-cat" style="margin-top:.8vh">Press</div><p class="t-body-sm" style="margin:.6vh 0 0">Cloth above and below, press gently.</p></div>
    </div>
    <p class="t-meta">No photo of this step. This is a process sketch, not a photograph.</p>
  </div>
</div>
""")

note('form', 'Lift, drain, press', 'Step 5 · Form + press', 2.0,
     'This is the step without a photograph, so say so before someone asks.',
     [
         'The pulp goes over a screen, and the water falls through it.',
         'Keep the frame flat when you lift, or the sheet is thick on one side.',
         'Pressing is not squeezing hard. Cloth above and below, gentle and even.',
         'There is no photo of this step. What you see is a sketch of the process.',
     ],
     'The sheet exists but it is soaking wet.', 'Be explicit about the missing photo.')

# ------------------------------------------------------------------ #
# P7 · 晾干收尾：三层结构 + 流程（S05）
# ------------------------------------------------------------------ #
slide('dry', 'bar-grow', '', """
<div class="canvas-card">
  """ + ch('06 / Dry + finish', 'Paper, again') + """
  <div style="flex:1;display:flex;flex-direction:column;justify-content:space-evenly;gap:2.2vh">
    <div class="grid-2-7-5" style="align-items:end">
      <h2 class="h-xl" style="font-size:min(4.2vw,7.6vh);font-weight:200;margin:0">Dry flat.<br>Peel slowly.</h2>
      <p class="lead" style="max-width:40ch;margin:0">Dry the sheet flat and fully. Then peel it away from the screen and trim the edges.</p>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.8vw;align-items:stretch">
      <div style="display:flex;flex-direction:column;gap:1.1vh;justify-content:center">
        <div class="t-cat">PAPER LAYERS</div>
        <div class="stack-row" style="grid-template-columns:1fr;margin:0;gap:.8vh">
          <div class="sub-card" style="padding:1.1vh 1vw"><div class="t-body-sm" style="margin:0">Absorbent cloth</div></div>
          <div class="sub-card accent-block" style="padding:1.1vh 1vw"><div class="t-body-sm" style="margin:0">Pulp layer</div></div>
          <div class="sub-card" style="padding:1.1vh 1vw"><div class="t-body-sm" style="margin:0">Absorbent cloth</div></div>
        </div>
        <p class="t-meta">Cloth above and below during pressing: water leaves, fibres stay.</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:1.2vh;justify-content:center">
        <div class="t-cat" style="font-size:min(1.5vw,2.4vh);letter-spacing:.02em">Dry → Peel → Trim</div>
        <p class="t-body-sm" style="margin:0">Dry flat, fully. Peeling a damp sheet tears the fibres you just made.</p>
        <p class="t-meta">Next evidence: photograph the finished sheet.</p>
      </div>
    </div>
  </div>
</div>
""")

note('dry', 'Dry flat. Peel slowly.', 'Step 6 · Dry + finish', 1.5,
     'Patience again, this time because wet fibre tears.',
     [
         'Dry it flat and dry it fully. A damp sheet tears while you peel.',
         'Cloth above and below means water leaves and fibres stay.',
         'Trim the edge after peeling, not before.',
     ],
     'That is the whole cycle.', 'Point at the flow line.')

# ------------------------------------------------------------------ #
# P8 · 收尾：左 ink 宣言 + 右三条 takeaway
# ------------------------------------------------------------------ #
slide('closing', 'split-statement', 'split', """
<div class="canvas-card" style="padding:0">
  <div class="split-half" style="flex:1 1 auto;height:100%;padding-bottom:7vh">
    <div class="half b-ink" style="justify-content:center;gap:2.6vh;padding-bottom:15vh!important">
      <div class="kicker" style="opacity:.72">07 / What was learned</div>
      <h2 class="h-xl" style="font-size:min(3.6vw,6.4vh);font-weight:200;margin-bottom:1.2vh">A second life<br>starts with<br>used paper.</h2>
      <p class="lead" style="max-width:32ch">Waste paper is material in the wrong place. Not rubbish, just misplaced.</p>
      <div class="meta-row"><span class="t-meta">Leo + Andrew</span><span class="t-meta">Mission 9</span></div>
    </div>
    <div class="half" style="justify-content:center;gap:0">
      <div class="chrome-min"><div class="l">TAKEAWAYS</div><div class="r">03 RULES</div></div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:min(1.6vw,2.8vh) 1.6vw;align-items:start;padding:1.9vh 0;border-top:1px solid var(--border-subtle)">
        <div class="num-mega" style="font-size:min(2.6vw,4.6vh);line-height:.9">01</div>
        <div><div class="t-cat">Paper is raw material</div><p class="t-body-sm" style="margin:.6vh 0 0">It can come back as material instead of going out as waste.</p></div>
      </div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:min(1.6vw,2.8vh) 1.6vw;align-items:start;padding:1.9vh 0;border-top:1px solid var(--border-subtle)">
        <div class="num-mega" style="font-size:min(2.6vw,4.6vh);line-height:.9">02</div>
        <div><div class="t-cat">Good process needs patience</div><p class="t-body-sm" style="margin:.6vh 0 0">Soaking and drying take the time they take. Rushing shows in the sheet.</p></div>
      </div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:min(1.6vw,2.8vh) 1.6vw;align-items:start;padding:1.9vh 0;border-top:1px solid var(--border-subtle)">
        <div class="num-mega" style="font-size:min(2.6vw,4.6vh);line-height:.9">03</div>
        <div><div class="t-cat">The method is repeatable</div><p class="t-body-sm" style="margin:.6vh 0 0">Six photographs and one cycle: collect, soak, blend, form, dry.</p></div>
      </div>
    </div>
  </div>
</div>
""")

note('closing', 'A second life starts with used paper', 'Closing', 1.5,
     'Close on method, not on sentiment.',
     [
         'Waste paper is material in the wrong place.',
         'Soaking and drying take the time they take, and rushing shows in the sheet.',
         'The method is repeatable: six photographs, one cycle, nothing hidden.',
     ],
     'Questions.', 'End on the takeaway list, not the slogan.')


# ------------------------------------------------------------------ #
# 生成
# ------------------------------------------------------------------ #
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
        def esc(s):
            return s.replace('\\', '\\\\').replace("'", "\\'")
        talk_js = ', '.join("'" + esc(t) + "'" for t in talk)
        cue_js = (", cue: '" + esc(cue) + "'") if cue else ''
        rows.append(
            "  {\n"
            f"    id: '{esc(sid)}', title: '{esc(title)}', section: '{esc(section)}', minutes: {minutes},\n"
            f"    purpose: '{esc(purpose)}',\n"
            f"    talk: [{talk_js}],\n"
            f"    transition: '{esc(transition)}'{cue_js}\n"
            "  }"
        )
    return 'const SPEAKER_NOTES = [\n' + ',\n'.join(rows) + '\n];'


FONT_BLOCK = """/* ===== Claude 字体（用户指定）===== */
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Claude Serif';src:url('../fonts/claude-serif-700.ttf') format('truetype');font-weight:700;font-display:swap}
@font-face{font-family:'Claude Sans';src:url('../fonts/claude-sans-400.ttf') format('truetype');font-weight:400;font-display:swap}
@font-face{font-family:'Anthropic Mono';src:url('../fonts/claude-mono-400.ttf') format('truetype');font-weight:400;font-display:swap}
h1,h2,h3,blockquote,.h-hero,.h-xl,.h-sub,.num-mega,.stat-nb,.yr{font-family:'Claude Serif','Noto Serif SC','Songti SC',serif!important}
p,span,div,li,body,.lead,.t-body-sm,.stat-label,.t-cat,.kicker{font-family:'Claude Sans','Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif!important}
.t-meta,.mono,code,.chrome-min{font-family:'Anthropic Mono',ui-monospace,'SF Mono',Menlo,monospace!important}
"""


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

    src = src.replace('</style>', FONT_BLOCK + '\n</style>', 1)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(src, encoding='utf-8')
    print('slides:', len(SLIDES), 'notes:', len(NOTES), 'bytes:', OUT.stat().st_size)
    print('剩余[必填]:', src.count('[必填]'))


if __name__ == '__main__':
    main()
