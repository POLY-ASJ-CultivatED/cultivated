#!/usr/bin/env python3
"""网页 deck → 保真 pptx + 图 PDF（16:9, 3200x1800 原图）"""
import glob, json, pathlib, subprocess, sys
from PIL import Image
from pptx import Presentation
from pptx.util import Inches

SW, SH = 13.333, 7.5
DECKS = [
    ('en-main',  'CultivatED-EN-Main',        'CultivatED Main Mission (EN)'),
    ('zh-brief', 'CultivatED-ZH-Brief',       'CultivatED 中文简读版'),
    ('paper-en', 'CultivatED-M9-Paper-EN',    'Mission 9 Recycled Paper (EN)'),
    ('paper-zh', 'CultivatED-M9-Paper-ZH',    'Mission 9 再生纸（中文）'),
    ('teaser-en','CultivatED-Teaser-EN',      'CultivatED Trailer (EN)'),
    ('teaser-zh','CultivatED-Teaser-ZH',      'CultivatED 预告版（中文）'),
]
ROOT = pathlib.Path('/sdcard/CultivatED/decks-web')
PPTX_DIR = pathlib.Path('/sdcard/Download/DSH-Go/decks-pptx')
PDF_DIR  = pathlib.Path('/tmp/pdfout')

def notes_of(deck):
    p = pathlib.Path('/tmp/shots')/deck/'notes.json'
    if p.exists():
        try:
            return json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            return []
    return []

def main():
    port = 8880
    srv = subprocess.Popen(['python3','-m','http.server',str(port)], cwd=str(ROOT),
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    import time; time.sleep(2)
    try:
        for deck, stem, title in DECKS:
            out = pathlib.Path('/tmp/shots')/deck
            r = subprocess.run(['node','capture2x.mjs',deck,str(out),str(port)],
                               cwd=str(ROOT), capture_output=True, text=True, timeout=600)
            if r.returncode != 0:
                print(deck, 'CAPTURE FAIL', r.stderr[-300:]); continue
            imgs = sorted(glob.glob(str(out/'*.png')))
            notes = notes_of(deck)
            # pptx
            prs = Presentation(); prs.slide_width=Inches(SW); prs.slide_height=Inches(SH)
            blank = prs.slide_layouts[6]
            for k,img in enumerate(imgs):
                s = prs.slides.add_slide(blank)
                s.shapes.add_picture(img,0,0,width=prs.slide_width,height=prs.slide_height)
                nt = notes[k] if k < len(notes) else {}
                L=[]
                if nt.get('title'): L.append(f"【{nt['title']}】")
                if nt.get('section'): L.append(f"章节：{nt['section']}  计划 {nt.get('minutes','-')} 分钟")
                if nt.get('purpose'): L.append(f"这一页的任务：{nt['purpose']}")
                if nt.get('talk'): L += ['讲述要点：']+[f"  · {t}" for t in nt['talk']]
                if nt.get('transition'): L.append(f"转场：{nt['transition']}")
                if nt.get('cue'): L.append(f"现场提示：{nt['cue']}")
                if L: s.notes_slide.notes_text_frame.text='\n'.join(L)
            prs.core_properties.title = title
            pptx_path = PPTX_DIR/f'{stem}.pptx'; PPTX_DIR.mkdir(parents=True,exist_ok=True)
            prs.save(str(pptx_path))
            # pdf
            pages=[Image.open(p).convert('RGB') for p in imgs]
            PDF_DIR.mkdir(parents=True,exist_ok=True)
            pdf_path = PDF_DIR/f'{stem}.pdf'
            pages[0].save(str(pdf_path), save_all=True, append_images=pages[1:], resolution=192.0)
            print(f"{deck}: {len(imgs)}p  pptx={pptx_path.stat().st_size//1024}KB  pdf={pdf_path.stat().st_size//1024}KB  notes={len(notes)}")
    finally:
        srv.terminate()

if __name__=='__main__': main()
