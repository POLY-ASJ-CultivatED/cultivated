# -*- coding: utf-8 -*-
"""Leo + Andrew · Mission 9 recycled paper deck.

Two separate decks (like the main mission deck):
- EN: primary version for reviewers
- ZH: simplified Chinese version for classmates / teacher

Each run builds one language:
    python3 build_deck.py en
    python3 build_deck.py zh

Outputs per language:
- editable PPTX (native text boxes + photos)
- searchable PDF (rendered slide + invisible text layer)
- 1920x1080 PNGs, 960x540 site previews, site cover, contact sheet
"""
import os
import sys
import hashlib
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

LANG = (sys.argv[1] if len(sys.argv) > 1 else "en").lower()
if LANG not in ("en", "zh"):
    raise SystemExit("usage: build_deck.py en|zh")

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "paper-deck" / "assets"
OUT = ROOT / "paper-deck" / "out" / LANG
CROPS = OUT / "crops"
PREVIEW = ROOT / "site" / "files" / "preview" / ("leo-andrew-paper-" + LANG)
FILES = ROOT / "site" / "files"
for p in (OUT, CROPS, PREVIEW, FILES):
    p.mkdir(parents=True, exist_ok=True)

W, H = 1920, 1080
PX_PER_INCH = 144.0
sys.path.insert(0, "/sdcard/CultivatED")
from deck_tokens import LIGHT, hx, rgb, fs, SANSF, SERIFF, MONOF

PAPER = hx(LIGHT["paper"]); INK = hx(LIGHT["ink"]); CLAY = hx(LIGHT["clay"])
MUTED = hx(LIGHT["muted"]); LINE = hx(LIGHT["line"]); SURFACE = hx(LIGHT["surface"]); SOFT = hx(LIGHT["soft"])

SANS_PATH = SANSF
SERIF_PATH = SERIFF
MONO_PATH = MONOF
SANS_NAME = "TaoTu Sans"
SERIF_NAME = "TaoTu Serif"
MONO_NAME = "TaoTu Mono"

_font_cache = {}


def font(kind, size):
    key = (kind, size)
    if key not in _font_cache:
        path = {"sans": SANS_PATH, "serif": SERIF_PATH, "mono": MONO_PATH}[kind]
        _font_cache[key] = ImageFont.truetype(path, size, index=0 if kind != "mono" else 0)
    return _font_cache[key]


def wrap_lines(draw, text, fnt, max_width):
    out = []
    for hard in str(text).split("\n"):
        cur = ""
        for ch in hard:
            cand = cur + ch
            if draw.textlength(cand, font=fnt) <= max_width or not cur:
                cur = cand
                continue
            cut = cur.rfind(" ") if " " in cur else -1
            if cut > 0:
                out.append(cur[:cut])
                cur = cur[cut + 1:] + ch
            else:
                out.append(cur)
                cur = ch
        out.append(cur)
    return out


def text_element(x, y, w, text, size=None, kind="sans", color=INK, line=1.22, bold=False, align="left"):
    return {
        "type": "text", "x": x, "y": y, "w": w, "text": text, "size": size or fs(32),
        "kind": kind, "color": color, "line": line, "bold": bold, "align": align,
    }


def image_element(path, x, y, w, h, focus=(0.5, 0.5), border=None, border_w=2):
    return {
        "type": "image", "path": str(path), "x": x, "y": y, "w": w, "h": h,
        "focus": focus, "border": border, "border_w": border_w,
    }


def rect_element(x, y, w, h, fill=None, border=None, border_w=2, radius=0):
    return {
        "type": "rect", "x": x, "y": y, "w": w, "h": h,
        "fill": fill, "border": border, "border_w": border_w, "radius": radius,
    }


def line_element(x1, y1, x2, y2, color=LINE, width=2):
    return {"type": "line", "x1": x1, "y1": y1, "x2": x2, "y2": y2, "color": color, "width": width}


def crop_image(el):
    key = hashlib.sha1((el["path"] + str(el["w"]) + str(el["h"]) + str(el["focus"])).encode()).hexdigest()[:16]
    dest = CROPS / (key + ".jpg")
    if not dest.exists():
        im = Image.open(el["path"]).convert("RGB")
        im = ImageOps.fit(im, (int(el["w"]), int(el["h"])), method=Image.Resampling.LANCZOS, centering=el["focus"])
        im.save(dest, quality=92, optimize=True)
    return dest


def render_png(elements, bg=PAPER):
    im = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(im)
    for el in elements:
        typ = el["type"]
        if typ == "rect":
            box = (el["x"], el["y"], el["x"] + el["w"], el["y"] + el["h"])
            d.rectangle(box, fill=el["fill"], outline=el["border"], width=el["border_w"])
        elif typ == "line":
            d.line((el["x1"], el["y1"], el["x2"], el["y2"]), fill=el["color"], width=el["width"])
        elif typ == "image":
            cp = crop_image(el)
            im.paste(Image.open(cp).convert("RGB"), (int(el["x"]), int(el["y"])))
            if el["border"]:
                d.rectangle((el["x"], el["y"], el["x"] + el["w"], el["y"] + el["h"]), outline=el["border"], width=el["border_w"])
        elif typ == "text":
            fnt = font(el["kind"], el["size"])
            lines = wrap_lines(d, el["text"], fnt, el["w"])
            lh = int(el["size"] * el["line"])
            for i, ln in enumerate(lines):
                yy = el["y"] + i * lh
                xx = el["x"]
                if el["align"] == "center":
                    xx += (el["w"] - d.textlength(ln, font=fnt)) / 2
                elif el["align"] == "right":
                    xx += el["w"] - d.textlength(ln, font=fnt)
                d.text((xx, yy), ln, font=fnt, fill=el["color"], anchor="lt", stroke_width=1 if el["bold"] else 0, stroke_fill=el["color"])
    return im


def add_ppt_text(slide, el):
    tb = slide.shapes.add_textbox(Inches(el["x"] / PX_PER_INCH), Inches(el["y"] / PX_PER_INCH),
                                  Inches(el["w"] / PX_PER_INCH), Inches(el["h"] / PX_PER_INCH))
    tf = tb.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.TOP
    fname = {"sans": SANS_NAME, "serif": SERIF_NAME, "mono": MONO_NAME}[el["kind"]]
    tmp = Image.new("RGB", (10, 10))
    td = ImageDraw.Draw(tmp)
    lines = wrap_lines(td, el["text"], font(el["kind"], el["size"]), el["w"])
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = ln
        p.font.name = fname
        p.font.size = Pt(el["size"] / 2.0)
        p.font.bold = el["bold"]
        p.font.color.rgb = RGBColor(*rgb(el["color"]))
        p.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[el["align"]]
        p.line_spacing = el["line"]
        p.space_before = Pt(0)
        p.space_after = Pt(0)
    return tb


def add_ppt_image(slide, el):
    cp = crop_image(el)
    pic = slide.shapes.add_picture(str(cp), Inches(el["x"] / PX_PER_INCH), Inches(el["y"] / PX_PER_INCH),
                                   width=Inches(el["w"] / PX_PER_INCH), height=Inches(el["h"] / PX_PER_INCH))
    if el["border"]:
        sh = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(el["x"] / PX_PER_INCH), Inches(el["y"] / PX_PER_INCH),
                                    Inches(el["w"] / PX_PER_INCH), Inches(el["h"] / PX_PER_INCH))
        sh.fill.background()
        sh.line.color.rgb = RGBColor(*rgb(el["border"]))
        sh.line.width = Pt(el["border_w"])
    return pic


def add_ppt_rect(slide, el):
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if el["radius"] else MSO_SHAPE.RECTANGLE,
                                Inches(el["x"] / PX_PER_INCH), Inches(el["y"] / PX_PER_INCH),
                                Inches(el["w"] / PX_PER_INCH), Inches(el["h"] / PX_PER_INCH))
    if el["fill"]:
        sh.fill.solid()
        sh.fill.fore_color.rgb = RGBColor(*rgb(el["fill"]))
    else:
        sh.fill.background()
    if el["border"]:
        sh.line.color.rgb = RGBColor(*rgb(el["border"]))
        sh.line.width = Pt(el["border_w"])
    else:
        sh.line.fill.background()
    if el["radius"]:
        try:
            sh.adjustments[0] = 0.08
        except Exception:
            pass
    return sh


def add_ppt_line(slide, el):
    sh = slide.shapes.add_connector(1, Inches(el["x1"] / PX_PER_INCH), Inches(el["y1"] / PX_PER_INCH),
                                    Inches(el["x2"] / PX_PER_INCH), Inches(el["y2"] / PX_PER_INCH))
    sh.line.color.rgb = RGBColor(*rgb(el["color"]))
    sh.line.width = Pt(el["width"])
    return sh


# 中文排版不用等宽字体：DejaVu Sans Mono 没有汉字，会变成豆腐块
LABEL = "mono" if LANG == "en" else "sans"


def footer(n, x=100):
    return [
        text_element(x, 1000, 760, T["footer"], 18, LABEL, MUTED),
        text_element(1700, 1000, 120, "%02d / 08" % n, 18, "mono", MUTED, align="right"),
    ]


def bullet(x, y, w, lead, sub, num=None, size=None, sub_size=None):
    """Numbered step. ZH needs a bigger lead size and looser lead for CJK."""
    lead_size = size or T["bullet_lead"]
    sub_sz = sub_size or T["bullet_sub"]
    els = []
    if num is not None:
        els.append(text_element(x, y, 70, str(num).zfill(2), 24, "mono", CLAY))
        tx, tw = x + T["bullet_gap"], w - T["bullet_gap"]
    else:
        tx, tw = x, w
    els.append(text_element(tx, y, tw, lead, lead_size, "sans", INK, bold=True, line=T["bullet_lead_line"]))
    if sub:
        els.append(text_element(tx, y + T["bullet_sub_dy"], tw, sub, sub_sz, "sans", MUTED, line=T["bullet_sub_line"]))
    return els


A = lambda name: ASSETS / name

# ------------------------------------------------------------------ #
# 两套语言各自的内容与排版参数（中文独立成稿，不是英文的逐句替换）        #
# ------------------------------------------------------------------ #
T = {
    "en": {
        "footer": "CULTIVATED  ·  MISSION 9  ·  LEO + ANDREW",
        "bullet_lead": 30, "bullet_sub": 25, "bullet_gap": 84,
        "bullet_lead_line": 1.15, "bullet_sub_dy": 48, "bullet_sub_line": 1.35,
        "note": 22,
        "cover": {
            "kick": "CULTIVATED  ·  OUR WORLD  ·  MISSION 9",
            "title": "Paper,\nagain.",
            "title_size": 154,
            "lead": "Turning waste paper into new material",
            "line": "Six photographs. One simple cycle:\ncollect → soak → blend → form → dry.",
            "by": "Leo + Andrew",
        },
        "s2": {
            "kicker": "01  /  RAW MATERIAL",
            "title": "Start with\nwhat is here.",
            "title_size": 84,
            "lead": "Raw material: waste paper",
            "steps": [
                ("Collect clean waste paper.", "Paper without plastic or tape."),
                ("Remove staples and coatings.", "Strip tape and plastic film."),
                ("Tear it into small pieces.", "Smaller pieces let water reach the fibres."),
            ],
            "note": "This sheet is raw material.",
        },
        "s3": {
            "kicker": "02  /  SOAK",
            "title": "Let water\nwake the fibres.",
            "title_size": 82,
            "lead": "Soak: let the fibres separate",
            "steps": [
                ("Cover the paper with water.", "Keep every scrap under the surface."),
                ("Stir and rub until it softens.", "Fingers work better than a spoon here."),
                ("Tear a piece to check the fibres.", "If it pulls apart easily, it is ready."),
            ],
            "note": "No invented timing: go by how the paper feels.",
        },
        "s4": {
            "kicker": "03  /  BLEND",
            "title": "Turn paper\nback into pulp.",
            "title_size": 84,
            "lead": "Blend: back to fibres",
            "steps": [
                ("Add the paper first, then the water.", "A little more water than paper. Avoid excess water."),
                ("Blend straight into pulp.", "Check it; blend again if pieces are left."),
                ("Do not over-blend.", "Too long and the fibres are destroyed."),
            ],
            "note": "Safety: unplug before cleaning.",
        },
        "s5": {
            "kicker": "04  /  DILUTE + RINSE",
            "title": "Add water. Check. Rinse.",
            "title_size": 78,
            "lead": "Dilute: too thin and it will not hold",
            "cards": [
                ("01  Add water, then check", "Too watery? Your hand cannot lift it."),
                ("02  Adjust, then rinse", "Thicken until it holds; rinse out debris."),
            ],
        },
        "s6": {
            "kicker": "05  /  FORM + PRESS",
            "title": "Lift, drain,\npress.",
            "title_size": 94,
            "lead": "Form and press",
            "para": "Spread the pulp over a screen and let the water fall.\nThe fibres stay, then a gentle press takes the rest.",
            "note": "No photo of this step.\nThe diagram is a process sketch.",
            "stages": [("SCOOP", "1"), ("LIFT", "2"), ("DRAIN", "3"), ("PRESS", "4")],
            "stage_sub": "",
        },
        "s7": {
            "kicker": "06  /  DRY + FINISH",
            "title": "Dry flat.\nPeel slowly.",
            "title_size": 108,
            "lead": "Dry, then peel",
            "para": "Dry the sheet flat, fully. Then peel it away from the screen\nand trim the edges.",
            "flow": "DRY  →  PEEL  →  TRIM",
            "next": "Next evidence: photograph the finished sheet.",
            "layers_title": "PAPER LAYERS",
            "layers": ["Absorbent cloth", "Pulp layer", "Absorbent cloth"],
            "layers_note": "Cloth above and below during pressing:\nwater leaves, fibres stay.",
        },
        "s8": {
            "kicker": "07  /  WHAT WAS LEARNED",
            "title": "A second life\nstarts with\nused paper.",
            "title_size": 92,
            "lead": "Waste paper is material in the wrong place",
            "steps": [("Paper can become raw material again.", ""), ("Good process needs patience.", "")],
            "credit": "Leo + Andrew",
            "tag": "MISSION 9",
        },
        "title": "Paper, again. · Leo + Andrew · CultivatED Mission 9",
    },
    "zh": {
        "footer": "CULTIVATED · 任务 9 · LEO + ANDREW",
        "bullet_lead": 31, "bullet_sub": 26, "bullet_gap": 76,
        "bullet_lead_line": 1.2, "bullet_sub_dy": 52, "bullet_sub_line": 1.6,
        "note": 23,
        "cover": {
            "kick": "CULTIVATED · OUR WORLD · 任务 9",
            "title": "再做一张纸",
            "title_size": 132,
            "lead": "把废纸变回可以用的纸",
            "line": "六张现场照片，一条简单的循环：\n收集、浸泡、打浆、抄纸、晾干。",
            "by": "Leo + Andrew",
        },
        "s2": {
            "kicker": "01  /  原料",
            "title": "从手边的\n废纸开始。",
            "title_size": 96,
            "lead": "原料：废纸",
            "steps": [
                ("收集干净的废纸", "挑掉塑料和胶带。"),
                ("去掉订书钉和覆膜", "金属和塑料都不进打浆机。"),
                ("撕成小片", "纸片越小，水越容易进到纤维里。"),
            ],
            "note": "这张纸是原料。",
        },
        "s3": {
            "kicker": "02  /  浸泡",
            "title": "让水把\n纤维唤醒。",
            "title_size": 92,
            "lead": "浸泡：让纤维散开",
            "steps": [
                ("让纸片完全浸没", "每一片都要泡在水面以下。"),
                ("搅拌、揉搓", "用手比用勺子更直接。"),
                ("撕一片检查", "能轻松撕开，就是泡好了。"),
            ],
            "note": "不设固定时间，以纸的状态为准。",
        },
        "s4": {
            "kicker": "03  /  打浆",
            "title": "把纸还原\n成纤维。",
            "title_size": 96,
            "lead": "打浆：回到纤维状态",
            "steps": [
                ("先放纸，再加水", "水比纸多一点，但别太多。"),
                ("用破壁机直接打成纸浆", "打完检查，没碎的再打一次。"),
                ("不要打太久", "打过头会把纤维全部打坏。"),
            ],
            "note": "安全：清洁前先断电。",
        },
        "s5": {
            "kicker": "04  /  调浆",
            "title": "加水、检查、\n冲洗杂质。",
            "title_size": 84,
            "lead": "调浆：太稀就抓不起来",
            "cards": [
                ("01  打完再加水", "太稀时用手扒拉，抓不起来。"),
                ("02  调到能抓起", "加纸浆或少加水，再换水冲杂质。"),
            ],
        },
        "s6": {
            "kicker": "05  /  抄纸压榨",
            "title": "把浆铺上去，\n让水自己走。",
            "title_size": 88,
            "lead": "抄纸与压榨",
            "para": "把浆液铺在网框上，让水自然落下；\n纤维留在网上，再轻轻压出多余水分。",
            "note": "这一步没有现场照片。\n右侧是流程示意。",
            "stages": [("舀浆", "1"), ("起框", "2"), ("沥水", "3"), ("压榨", "4")],
            "stage_sub": "",
        },
        "s7": {
            "kicker": "06  /  晾干收尾",
            "title": "平放晾干，\n再慢慢撕下来。",
            "title_size": 88,
            "lead": "晾干，然后撕离",
            "para": "纸要平放、放干透；\n再从网框上轻轻撕离，最后修边。",
            "flow": "晾干  →  撕离  →  修边",
            "next": "下一张证据：拍下晾干后的成品纸。",
            "layers_title": "纸张分层",
            "layers": ["吸水布", "纸浆层", "吸水布"],
            "layers_note": "压榨时上下各垫一层吸水布，\n水分被吸走，纤维留下。",
        },
        "s8": {
            "kicker": "07  /  学到的内容",
            "title": "废纸是\n放错位置的原料。",
            "title_size": 92,
            "lead": "废纸，只是被放错了地方",
            "steps": [("纸可以重新变回原料。", ""), ("好过程靠耐心。", "")],
            "credit": "Leo + Andrew",
            "tag": "任务 9",
        },
        "title": "再做一张纸 · Leo + Andrew · CultivatED 任务 9",
    },
}[LANG]


def build_slides():
    c = T["cover"]
    slides = []
    s = [
        image_element(A("01-raw-paper.jpg"), 1120, 0, 800, 1080, focus=(0.52, 0.46)),
        rect_element(1080, 0, 40, 1080, fill=PAPER),
        image_element(A("02-soaking.jpg"), 760, 650, 390, 330, focus=(0.5, 0.58), border=PAPER, border_w=10),
        text_element(100, 110, 800, c["kick"], 21, LABEL, CLAY),
        text_element(100, 250 if LANG == "en" else 262, 900, c["title"], c["title_size"], "serif", INK, line=1.02 if LANG == "en" else 1.12, bold=True),
        text_element(104, 606 if LANG == "en" else 512, 850, c["lead"], 45 if LANG == "en" else 40, "sans", CLAY, bold=True),
        line_element(104, 700 if LANG == "en" else 592, 980, 700 if LANG == "en" else 592, LINE, 2),
        text_element(104, 744 if LANG == "en" else 638, 900, c["line"], 30, "sans", MUTED, line=1.4 if LANG == "en" else 1.6),
        text_element(104, 888, 700, c["by"], 38, "serif", INK, bold=True),
        text_element(760, 900, 260, "29 NOV 2026" if LANG == "en" else "2026.11.29", 20, "mono", MUTED, align="right"),
    ]
    s += footer(1)
    slides.append(("cover", s, T["title"]))

    # 02 raw material
    t = T["s2"]
    s = [
        image_element(A("01-raw-paper.jpg"), 0, 0, 1040, 1080, focus=(0.48, 0.5)),
        rect_element(1040, 0, 30, 1080, fill=PAPER),
        text_element(1130, 100, 650, t["kicker"], 21, LABEL, CLAY),
        text_element(1130, 190 if LANG == "en" else 180, 670, t["title"], t["title_size"], "serif", INK, line=1.08 if LANG == "en" else 1.22, bold=True),
        text_element(1134, 410 if LANG == "en" else 428, 650, t["lead"], 38 if LANG == "en" else 36, "sans", CLAY, bold=True),
    ]
    y = 500 if LANG == "en" else 512
    for i, (a, b) in enumerate(t["steps"], 1):
        s += bullet(1134, y, 650, a, b, i)
        y += 140 if LANG == "en" else 148
    s += [rect_element(1130, 914, 660, 54, fill=SOFT), text_element(1150, 928, 620, t["note"], T["note"], "sans", MUTED)]
    s += footer(2)
    slides.append(("raw material", s, t["lead"]))

    # 03 soak
    t = T["s3"]
    s = [
        rect_element(780, 0, 30, 1080, fill=PAPER),
        image_element(A("02-soaking.jpg"), 810, 0, 1110, 1080, focus=(0.5, 0.52)),
        text_element(100, 100, 620, t["kicker"], 21, LABEL, CLAY),
        text_element(100, 190 if LANG == "en" else 180, 650, t["title"], t["title_size"], "serif", INK, line=1.08 if LANG == "en" else 1.22, bold=True),
        text_element(104, 408 if LANG == "en" else 424, 610, t["lead"], 36 if LANG == "en" else 35, "sans", CLAY, bold=True),
    ]
    y = 500 if LANG == "en" else 512
    for i, (a, b) in enumerate(t["steps"], 1):
        s += bullet(104, y, 600, a, b, i)
        y += 140 if LANG == "en" else 148
    s += [rect_element(100, 914, 620, 54, fill=SOFT), text_element(120, 928, 580, t["note"], T["note"], "sans", MUTED)]
    s += footer(3)
    slides.append(("soak", s, t["lead"]))

    # 04 blend
    t = T["s4"]
    s = [
        image_element(A("03-pulp.jpg"), 0, 0, 1040, 1080, focus=(0.5, 0.46)),
        rect_element(1040, 0, 30, 1080, fill=PAPER),
        text_element(1130, 100, 650, t["kicker"], 21, LABEL, CLAY),
        text_element(1130, 190 if LANG == "en" else 180, 670, t["title"], t["title_size"], "serif", INK, line=1.08 if LANG == "en" else 1.22, bold=True),
        text_element(1134, 410 if LANG == "en" else 428, 650, t["lead"], 38 if LANG == "en" else 36, "sans", CLAY, bold=True),
    ]
    y = 500 if LANG == "en" else 512
    for i, (a, b) in enumerate(t["steps"], 1):
        s += bullet(1134, y, 650, a, b, i)
        y += 140 if LANG == "en" else 148
    s += [rect_element(1130, 914, 660, 54, fill=SOFT), text_element(1150, 928, 620, t["note"], T["note"], "sans", MUTED)]
    s += footer(4)
    slides.append(("blend", s, t["lead"]))

    # 05 dilute and rinse
    t = T["s5"]
    s = [
        text_element(100, 86, 900, t["kicker"], 21, LABEL, CLAY),
        text_element(100, 160, 1160, t["title"], t["title_size"], "serif", INK, bold=True, line=1.1 if LANG == "en" else 1.24),
        text_element(104, 274 if LANG == "en" else 350, 1100, t["lead"], 34 if LANG == "en" else 33, "sans", CLAY, bold=True),
        image_element(A("04-water.jpg"), 100, 372 if LANG == "en" else 400, 820, 500 if LANG == "en" else 470, focus=(0.48, 0.52), border=LINE, border_w=2),
        image_element(A("05-rinse-basin.jpg"), 1000, 372 if LANG == "en" else 400, 820, 500 if LANG == "en" else 470, focus=(0.5, 0.56), border=LINE, border_w=2),
        text_element(100, 902 if LANG == "en" else 892, 820, t["cards"][0][0] + "\n" + t["cards"][0][1], 27, "sans", INK, line=1.35 if LANG == "en" else 1.5, bold=True),
        text_element(1000, 902 if LANG == "en" else 892, 820, t["cards"][1][0] + "\n" + t["cards"][1][1], 27, "sans", INK, line=1.35 if LANG == "en" else 1.5, bold=True),
    ]
    s += footer(5)
    slides.append(("dilute and rinse", s, t["lead"]))

    # 06 form and press
    t = T["s6"]
    s = [
        text_element(100, 92, 800, t["kicker"], 21, LABEL, CLAY),
        text_element(100, 178, 760, t["title"], t["title_size"], "serif", INK, line=1.05 if LANG == "en" else 1.2, bold=True),
        text_element(104, 420 if LANG == "en" else 460, 680, t["lead"], 38 if LANG == "en" else 36, "sans", CLAY, bold=True),
        text_element(104, 506 if LANG == "en" else 548, 660, t["para"], 29, "sans", MUTED, line=1.45 if LANG == "en" else 1.7),
        rect_element(100, 690, 650, 118, fill=SOFT),
        text_element(124, 712, 600, t["note"], T["note"], "sans", MUTED, line=1.4 if LANG == "en" else 1.7),
    ]
    for i, (label, num) in enumerate(t["stages"]):
        x = 880 + (i % 2) * 470
        y = 150 + (i // 2) * 390
        s.append(rect_element(x, y, 400, 310, fill=SURFACE, border=LINE, border_w=2, radius=12))
        s.append(text_element(x + 30, y + 26, 80, num.zfill(2), 24, "mono", CLAY))
        if i == 0:
            s.append(line_element(x + 110, y + 120, x + 290, y + 120, INK, 4))
            s.append(line_element(x + 130, y + 150, x + 270, y + 150, LINE, 3))
            s.append(line_element(x + 200, y + 85, x + 200, y + 185, CLAY, 4))
        elif i == 1:
            s.append(rect_element(x + 110, y + 105, 180, 80, fill=None, border=INK, border_w=4))
            s.append(line_element(x + 150, y + 200, x + 250, y + 200, CLAY, 4))
        elif i == 2:
            s.append(rect_element(x + 120, y + 95, 160, 95, fill=None, border=INK, border_w=4))
            for k in range(3):
                s.append(line_element(x + 145 + k * 45, y + 196, x + 137 + k * 45, y + 220, CLAY, 3))
        else:
            s.append(rect_element(x + 105, y + 150, 190, 35, fill=SOFT, border=INK, border_w=3))
            s.append(rect_element(x + 130, y + 115, 145, 30, fill=None, border=LINE, border_w=3))
            s.append(line_element(x + 200, y + 70, x + 200, y + 112, CLAY, 4))
        s.append(text_element(x + 30, y + 236, 340, label, 27 if LANG == "en" else 30, "mono" if LANG == "en" else "sans", INK, align="center", bold=(LANG == "zh")))
    s += footer(6)
    slides.append(("form and press", s, t["lead"]))

    # 07 dry and finish
    t = T["s7"]
    s = [
        text_element(100, 92, 800, t["kicker"], 21, LABEL, CLAY),
        text_element(100, 180, 900, t["title"], t["title_size"], "serif", INK, line=1.02 if LANG == "en" else 1.2, bold=True),
        text_element(104, 458 if LANG == "en" else 470, 800, t["lead"], 38 if LANG == "en" else 36, "sans", CLAY, bold=True),
        text_element(104, 548 if LANG == "en" else 566, 760, t["para"], 29, "sans", MUTED, line=1.45 if LANG == "en" else 1.7),
        line_element(104, 704 if LANG == "en" else 720, 840, 704 if LANG == "en" else 720, LINE, 2),
        text_element(104, 748 if LANG == "en" else 764, 760, t["flow"], 27, "mono" if LANG == "en" else "sans", INK, bold=(LANG == "zh")),
        rect_element(100, 842 if LANG == "en" else 860, 760, 96, fill=SOFT),
        text_element(124, 864 if LANG == "en" else 882, 710, t["next"], T["note"], "sans", MUTED),
        rect_element(1130, 205, 560, 640, fill=SURFACE, border=LINE, border_w=2, radius=12),
        text_element(1170, 244, 480, t["layers_title"], 20, "mono" if LANG == "en" else "sans", CLAY, align="center", bold=(LANG == "zh")),
        rect_element(1210, 360, 300, 66, fill=SOFT, border=LINE, border_w=2),
        rect_element(1210, 450, 300, 66, fill=PAPER, border=INK, border_w=3),
        rect_element(1210, 540, 300, 66, fill=SOFT, border=LINE, border_w=2),
        text_element(1530, 380, 150, t["layers"][0], 21, "sans", MUTED),
        text_element(1530, 470, 150, t["layers"][1], 21, "sans", INK),
        text_element(1530, 560, 150, t["layers"][2], 21, "sans", MUTED),
        text_element(1170, 654, 480, t["layers_note"], 21, "sans", MUTED, line=1.5 if LANG == "en" else 1.7),
    ]
    s += footer(7)
    slides.append(("dry and finish", s, t["lead"]))

    # 08 reflection
    t = T["s8"]
    s = [
        rect_element(1010, 0, 30, 1080, fill=PAPER),
        image_element(A("06-blender.jpg"), 1040, 0, 880, 1080, focus=(0.5, 0.48)),
        text_element(100, 100, 800, t["kicker"], 21, LABEL, CLAY),
        text_element(100, 196, 860, t["title"], t["title_size"], "serif", INK, line=1.04 if LANG == "en" else 1.24, bold=True),
        text_element(104, 532 if LANG == "en" else 620, 820, t["lead"], 36 if LANG == "en" else 34, "sans", CLAY, bold=True),
    ]
    y = 626 if LANG == "en" else 706
    for a, b in t["steps"]:
        s += bullet(104, y, 790, a, b)
        y += 128 if LANG == "en" else 132
    s += [line_element(104, 888, 920, 888, LINE, 2),
          text_element(104, 920, 500, t["credit"], 34, "serif", INK, bold=True),
          text_element(650, 932, 270, t["tag"], 20, LABEL, MUTED, align="right")]
    s += footer(8)
    slides.append(("reflection and credits", s, t["lead"]))
    return slides


slides = build_slides()

# Build PNGs + site previews
png_paths = []
for i, (_, elements, _) in enumerate(slides, 1):
    im = render_png(elements)
    p = OUT / ("s%02d.png" % i)
    im.save(p, optimize=True)
    preview = im.resize((960, 540), Image.Resampling.LANCZOS)
    preview.save(PREVIEW / ("%02d.jpg" % i), quality=90, optimize=True)
    png_paths.append(p)

# Contact sheet (8 pages, 2 columns) for quick review
cols, rows = 2, 4
thumb_w, thumb_h = 900, 506
sheet = Image.new("RGB", (cols * thumb_w + 30, rows * thumb_h + 50), hx(LIGHT["soft_line"]))
for i, p in enumerate(png_paths):
    im = Image.open(p).convert("RGB").resize((thumb_w - 20, thumb_h - 20), Image.Resampling.LANCZOS)
    x = 10 + (i % cols) * thumb_w
    y = 10 + (i // cols) * thumb_h
    sheet.paste(im, (x, y))
sheet.save(OUT / "contact-sheet.jpg", quality=88, optimize=True)

# Editable PPTX
NAME = "OurWorld-M9-Recycled-Paper-%s-2026.11.29" % ("EN" if LANG == "en" else "CN")
pptx_path = FILES / (NAME + ".pptx")
prs = Presentation()
prs.slide_width = Inches(13.333333)
prs.slide_height = Inches(7.5)
blank = prs.slide_layouts[6]
for i, (_, elements, notes) in enumerate(slides, 1):
    slide = prs.slides.add_slide(blank)
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = RGBColor(*rgb(PAPER))
    for el in elements:
        if el["type"] == "text":
            tmp = Image.new("RGB", (10, 10))
            td = ImageDraw.Draw(tmp)
            lines = wrap_lines(td, el["text"], font(el["kind"], el["size"]), el["w"])
            el["h"] = max(1, len(lines) * int(el["size"] * el["line"]) + 12)
            add_ppt_text(slide, el)
        elif el["type"] == "image":
            add_ppt_image(slide, el)
        elif el["type"] == "rect":
            add_ppt_rect(slide, el)
        elif el["type"] == "line":
            add_ppt_line(slide, el)
    slide.notes_slide.notes_text_frame.text = notes
prs.save(pptx_path)

# Searchable PDF: slide image + invisible text layer
pdf_path = FILES / (NAME + ".pdf")
PDF_CJK = "CECJK"
PDF_CJK_PATH = "/system/fonts/SysFont-Hans-Regular.ttf"
try:
    pdfmetrics.registerFont(TTFont(PDF_CJK, PDF_CJK_PATH))
except Exception as exc:
    print("CJK font registration failed:", exc)
    PDF_CJK = "Helvetica"
pdf_pages = []
for i, p in enumerate(png_paths, 1):
    jp = OUT / ("pdf%02d.jpg" % i)
    Image.open(p).convert("RGB").resize((1600, 900), Image.Resampling.LANCZOS).save(jp, quality=86, optimize=True)
    pdf_pages.append(jp)
c = canvas.Canvas(str(pdf_path), pagesize=(960, 540), pageCompression=1)
c.setTitle(T["title"])
c.setAuthor("Leo + Andrew")
for i, (_, elements, _) in enumerate(slides, 1):
    c.drawImage(ImageReader(str(pdf_pages[i - 1])), 0, 0, width=960, height=540)
    t = c.beginText()
    t.setTextRenderMode(3)  # invisible but searchable / copyable
    t.setFont(PDF_CJK, 8)
    for el in elements:
        if el["type"] != "text":
            continue
        txt = " ".join(str(el["text"]).split())
        if not txt:
            continue
        t.setTextOrigin(el["x"] / 2.0, 540 - el["y"] / 2.0)
        t.textLine(txt[:240])
    c.drawText(t)
    c.showPage()
c.save()

# Site cover per language
cover = Image.open(png_paths[0]).convert("RGB").resize((960, 540), Image.Resampling.LANCZOS)
cover.save(ROOT / "site" / "assets" / "img" / ("paper-leo-andrew-%s.jpg" % LANG), quality=90, optimize=True)

# Verify
check = Presentation(pptx_path)
text_shapes = sum(1 for sl in check.slides for sh in sl.shapes if getattr(sh, "has_text_frame", False) and sh.text.strip())
notes_chars = sum(len(sl.notes_slide.notes_text_frame.text) for sl in check.slides)
print(LANG, "slides", len(check.slides), "editable_text_shapes", text_shapes, "notes_chars", notes_chars)
print("pptx", pptx_path, round(pptx_path.stat().st_size / 1048576, 2), "MB")
print("pdf", pdf_path, round(pdf_path.stat().st_size / 1048576, 2), "MB")
print("contact-sheet", OUT / "contact-sheet.jpg")
