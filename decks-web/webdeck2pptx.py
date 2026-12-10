#!/usr/bin/env python3
"""把网页 deck 转成保真版 pptx。

做法：playwright 以 2 倍分辨率截每一页 → python-pptx 每页一张铺满 16:9 的图
+ 讲稿写进 PowerPoint 备注栏。

用法：python3 webdeck2pptx.py <deck目录> <输出pptx路径> <标题>
"""
import json
import pathlib
import subprocess
import sys
import tempfile

from pptx import Presentation
from pptx.util import Inches

# 16:9 画布：13.333 x 7.5 英寸（PowerPoint 标准宽屏）
SLIDE_W_IN = 13.333
SLIDE_H_IN = 7.5
CAPTURE_W, CAPTURE_H = 3200, 1800  # 2 倍，投影不糊


def capture(deck_dir: pathlib.Path, out_dir: pathlib.Path, port: int) -> tuple[list[pathlib.Path], list[dict]]:
    """截每页 + 取备注，返回 (图片列表, 备注列表)。"""
    deck_dir = deck_dir.resolve()
    script = out_dir / '_capture.mjs'
    script.write_text(f'''
import {{ chromium }} from '/root/workspace/ce-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({{ args: ['--no-sandbox'] }});
const p = await b.newPage({{ viewport: {{ width: 1600, height: 900 }}, deviceScaleFactor: 2 }});
await p.goto('http://127.0.0.1:{port}/{deck_dir.name}/index.html', {{ waitUntil: 'networkidle', timeout: 40000 }});
await p.waitForTimeout(2800);
const n = await p.evaluate(() => document.querySelectorAll('section.slide').length);
const notes = await p.evaluate(() => window.__SPEAKER_NOTES__ || []);
for (let i = 1; i <= n; i++) {{
  if (i > 1) {{ await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1500); }}
  const el = await p.$('section.slide.active') || null;
  await p.screenshot({{ path: '{out_dir}/p' + String(i).padStart(2,'0') + '.png' }});
}}
require_none_placeholder = 0;
await b.close();
const fs = await import('node:fs');
fs.writeFileSync('{out_dir}/notes.json', JSON.stringify(notes));
console.log('captured', n);
''', encoding='utf-8')
    # 用 node 直接跑（去掉上面那行无意义的占位赋值）
    src = script.read_text(encoding='utf-8').replace('require_none_placeholder = 0;\n', '')
    script.write_text(src, encoding='utf-8')

    server = subprocess.Popen(
        ['python3', '-m', 'http.server', str(port)],
        cwd=str(deck_dir.parent), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        import time
        time.sleep(2.0)
        r = subprocess.run(['node', str(script)], capture_output=True, text=True, timeout=600)
        if r.returncode != 0:
            raise RuntimeError(f'capture failed:\n{r.stdout[-1500:]}\n{r.stderr[-1500:]}')
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except Exception:
            server.kill()

    imgs = sorted(out_dir.glob('p*.png'))
    nf = out_dir / 'notes.json'
    notes = json.loads(nf.read_text(encoding='utf-8')) if nf.exists() else []
    return imgs, notes


def build_pptx(imgs, notes, title, out_path):
    prs = Presentation()
    prs.slide_width = Inches(SLIDE_W_IN)
    prs.slide_height = Inches(SLIDE_H_IN)
    blank = prs.slide_layouts[6]

    for idx, img in enumerate(imgs):
        s = prs.slides.add_slide(blank)
        s.shapes.add_picture(str(img), 0, 0,
                             width=prs.slide_width, height=prs.slide_height)
        note = notes[idx] if idx < len(notes) else {}
        lines = []
        if note.get('title'):
            lines.append(f"【{note.get('title')}】")
        if note.get('section'):
            lines.append(f"章节：{note['section']}    计划 {note.get('minutes', '-')} 分钟")
        if note.get('purpose'):
            lines.append(f"这一页的任务：{note['purpose']}")
        if note.get('talk'):
            lines.append('讲述要点：')
            lines.extend(f"  · {t}" for t in note['talk'])
        if note.get('transition'):
            lines.append(f"转场：{note['transition']}")
        if note.get('cue'):
            lines.append(f"现场提示：{note['cue']}")
        if lines:
            s.notes_slide.notes_text_frame.text = '\n'.join(lines)

    prs.core_properties.title = title
    out_path.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out_path))
    return prs


def main():
    deck_dir = pathlib.Path(sys.argv[1])
    out_path = pathlib.Path(sys.argv[2])
    title = sys.argv[3]
    port = int(sys.argv[4]) if len(sys.argv) > 4 else 8850

    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        imgs, notes = capture(deck_dir, td, port)
        print(f'  captured {len(imgs)} pages, {len(notes)} notes')
        prs = build_pptx(imgs, notes, title, out_path)
        print(f'  -> {out_path}  {out_path.stat().st_size/1024/1024:.2f} MB  {len(prs.slides.__iter__.__self__._sldIdLst)} slides')


if __name__ == '__main__':
    main()
