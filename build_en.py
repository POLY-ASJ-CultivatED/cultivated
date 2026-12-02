# -*- coding: utf-8 -*-
# Assemble the English deck: full-page PNGs -> PPTX (+ notes + click links) -> PDF
import os
from pptx import Presentation
from pptx.util import Emu
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

OUT = "/root/workspace/asj/out_en/"
DST_PPTX = "/sdcard/CultivatED/OurWorld-MainMission-Progress-and-Evidence-2026.11.22.pptx"
DST_PDF = "/sdcard/CultivatED/OurWorld-MainMission-Progress-and-Evidence-2026.11.22.pdf"
N = len([f for f in os.listdir(OUT) if f.startswith("s") and f.endswith(".png")])
SLIDES = [OUT + "s%02d.png" % i for i in range(1, N + 1)]
K = 914400 / 144.0

LINKS = [
    (1, (1180, 0, 1920, 1080), "视频素材/01-1109-自拍素材A.mp4"),
    (8, (100, 340, 760, 700), "视频素材/03-1111-自拍素材C.mp4"),
    (4, (104, 356, 616, 896), "https://poly-asj-cultivated.github.io/cultivated/evidence.html#raw"),
    (5, (100, 700, 1800, 900), "https://poly-asj-cultivated.github.io/cultivated/evidence.html#raw"),
    (9, (100, 150, 1820, 220), "https://poly-asj-cultivated.github.io/cultivated/evidence.html#raw"),
]

NOTES = [
    "Two things in this file: what the group has actually done, and which part of it can be proven. "
    "The card on the right plays clip A; faces are blurred in the still, the original opens on tap.",
    "Eight of eight on the roster, 17:43 of footage, 15 trip rows, 7 days to the deadline. "
    "The material is already shot. The missing step is the edit, plus a few numbers behind the claims.",
    "Three actions, each with a way to count it, inside a 14-day window. "
    "The local-food item from the handbook is out on purpose: nobody could record it without guessing.",
    "15 trips, ¥62.70, all dated. Eight rows carry a full screenshot and come to ¥25.40; "
    "seven Didi rows show the platform only. With the taxi rows the month comes to ¥211.66.",
    "Seven items can be opened on the laptop right now. Each one is a file.",
    "Five boxes still empty, and each one names the file that would close it. "
    "An empty box means no proof is on file yet.",
    "Two risks and a fix for each. If the Mission 10 baseline is not available by Friday, "
    "a same-period comparison is used instead, and the poster prints the limitation.",
    "The evidence wall: two real ride receipts, the November step count and the November ledger. Every original opens at full size on the site, so nothing here is a retyped number.",
    "The poster and the video both come out of this folder. Nothing is staged for the camera: "
    "every number traces back to a screenshot or a photo that is still on file.",
]

prs = Presentation()
prs.slide_width = Emu(int(13.3333 * 914400))
prs.slide_height = Emu(int(7.5 * 914400))
blank = prs.slide_layouts[6]
for i, path in enumerate(SLIDES):
    s = prs.slides.add_slide(blank)
    s.shapes.add_picture(path, 0, 0, width=prs.slide_width, height=prs.slide_height)
    s.notes_slide.notes_text_frame.text = NOTES[i]

for idx, (x0, y0, x1, y1), addr in LINKS:
    s = prs.slides[idx - 1]
    sh = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Emu(int(x0 * K)), Emu(int(y0 * K)),
                            Emu(int((x1 - x0) * K)), Emu(int((y1 - y0) * K)))
    sh.fill.background(); sh.line.fill.background()
    sh.name = "play link " + addr.split("/")[-1]
    try:
        sh.click_action.hyperlink.address = addr
    except Exception as e:
        print("link skipped:", addr, e)

prs.save(DST_PPTX)
print("pptx", DST_PPTX, round(os.path.getsize(DST_PPTX) / 1048576, 2), "MB")

# re-open to prove links + notes survived
p2 = Presentation(DST_PPTX)
for i, sl in enumerate(p2.slides, 1):
    links = [sh.click_action.hyperlink.address for sh in sl.shapes
             if getattr(sh, "click_action", None) and sh.click_action.hyperlink.address]
    note = sl.notes_slide.notes_text_frame.text
    print("slide %d | links=%s | notes=%d chars" % (i, links, len(note)))

# PDF
try:
    import img2pdf
    with open(DST_PDF, "wb") as f:
        f.write(img2pdf.convert(SLIDES))
except Exception:
    ims = [Image.open(p).convert("RGB") for p in SLIDES]
    ims[0].save(DST_PDF, save_all=True, append_images=ims[1:], resolution=150)
print("pdf", DST_PDF, round(os.path.getsize(DST_PDF) / 1048576, 2), "MB")
