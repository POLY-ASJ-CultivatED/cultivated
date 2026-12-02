# -*- coding: utf-8 -*-
# English Main Mission deck: progress + evidence + checklist
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
A = "/root/workspace/asj/assets/"
OUT = "/root/workspace/asj/out_en/"
os.makedirs(OUT, exist_ok=True)

from deck_tokens import (
    PAPER, INK, MOSS, ORANGE, RULE, DIM, CARD, PAPER2, SCRIM, MOSS_LIGHT, MOSS_DIM, IMAGE_BACKING,
    TYPE, SPACE, STROKE, SCALE, fs, SANSF, SERIFF, MONOF,
)

K = 2
_c = {}; _meta = {}


def _f(path, sz, idx=0):
    k = (path, sz, idx)
    if k not in _c:
        f = ImageFont.truetype(path, sz, index=idx); _c[k] = f; _meta[id(f)] = (path, sz, idx)
    return _c[k]


def sans(sz): return _f(SANSF, sz)


def serif(sz): return _f(SERIFF, sz)


def mono(sz):
    k = (MONOF, sz, 0)
    if k not in _c:
        f = ImageFont.truetype(MONOF, sz); _c[k] = f; _meta[id(f)] = (MONOF, sz, 0)
    return _c[k]


def _f2(f):
    path, sz, idx = _meta[id(f)]
    return _f(path, sz * K, idx)


def sb(box): return [int(round(v * K)) for v in box]


class SD:
    def __init__(self, im):
        self._d = ImageDraw.Draw(im)

    def text(self, xy, s, font=None, fill=None, anchor=None, stroke_width=0, stroke_fill=None, **kw):
        self._d.text((xy[0] * K, xy[1] * K), s, font=_f2(font), fill=fill, anchor=anchor,
                     stroke_width=int(round(stroke_width * K)), stroke_fill=stroke_fill, **kw)

    def line(self, pts, fill=None, width=1, **kw):
        self._d.line([(p[0] * K, p[1] * K) for p in pts], fill=fill, width=int(round(width * K)), **kw)

    def rectangle(self, box, fill=None, outline=None, width=1, **kw):
        self._d.rectangle(sb(box), fill=fill, outline=outline, width=int(round(width * K)), **kw)

    def ellipse(self, box, fill=None, outline=None, width=1, **kw):
        self._d.ellipse(sb(box), fill=fill, outline=outline, width=int(round(width * K)), **kw)

    def polygon(self, pts, fill=None, outline=None, **kw):
        self._d.polygon([(p[0] * K, p[1] * K) for p in pts], fill=fill, outline=outline, **kw)

    def textlength(self, s, font=None, **kw):
        return self._d.textlength(s, font=_f2(font), **kw) / K


def tw(d, t, f): return d.textlength(t, font=f)


def track(d, xy, s, f, fill, gap=2, bold=0):
    x, y = xy
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill, stroke_width=bold, stroke_fill=fill)
        x += d.textlength(ch, font=f) + gap
    return x


def kick(d, xy, s, fill=MOSS, sz=20, gap=3.2):
    track(d, xy, s, sans(sz), fill, gap)


def wrap(d, s, f, maxw):
    lines = []
    for hard in s.split("\n"):
        cur = ""
        for ch in hard:
            cand = cur + ch
            if tw(d, cand, f) > maxw and cur:
                if ch not in ",.!?;:) " and cur[-1:] not in " -":
                    k = cur.rfind(" ")
                    if k > 0:
                        lines.append(cur[:k]); cur = cur[k + 1:] + ch; continue
                lines.append(cur); cur = ch
            else:
                cur = cand
        lines.append(cur)
    return [l for l in lines if l != ""] or [""]


def para(d, xy, s, f, maxw, lh, fill=INK, bold=0):
    x, y = xy
    for ln in wrap(d, s, f, maxw):
        d.text((x, y), ln, font=f, fill=fill, stroke_width=bold, stroke_fill=fill)
        y += lh
    return y


def rule(d, x0, y0, x1, fill=RULE, w=2):
    d.line([(x0, y0), (x1, y0)], fill=fill, width=w)


def place(im, path, box, bias_y=0.5, mode="fill"):
    x0, y0, x1, y1 = sb(box); bw, bh = x1 - x0, y1 - y0
    src = Image.open(path).convert("RGB")
    sw, sh = src.size
    if mode == "fill":
        sc = max(bw / sw, bh / sh)
        src = src.resize((max(1, int(sw * sc)), max(1, int(sh * sc))), Image.LANCZOS)
        l = (src.width - bw) // 2; t = int((src.height - bh) * bias_y)
        im.paste(src.crop((l, t, l + bw, t + bh)), (x0, y0))
    else:
        sc = min(bw / sw, bh / sh)
        src = src.resize((max(1, int(sw * sc)), max(1, int(sh * sc))), Image.LANCZOS)
        ox = x0 + (bw - src.width) // 2; oy = y0 + (bh - src.height) // 2
        im.paste(src, (ox, oy))


def page_no(d, n, total, fill=DIM):
    track(d, (W - 100 - 60, H - 64), "%02d / %02d" % (n, total), mono(TYPE["meta"]), fill, gap=1.5)


def marks(d, col=RULE):
    L = 22
    for (x, y, dx, dy) in [(60, 60, 1, 1), (W - 60, 60, -1, 1), (60, H - 60, 1, -1), (W - 60, H - 60, -1, -1)]:
        d.line([(x, y), (x + dx * L, y)], fill=col, width=2)
        d.line([(x, y), (x, y + dy * L)], fill=col, width=2)


def head(d, k, right="MAIN MISSION / LEVEL 3"):
    kick(d, (100, 92), k, ORANGE, 20, gap=3.2)
    s = right; x = W - 100 - tw(d, s, sans(TYPE["caption"]))
    track(d, (x, 94), s, sans(TYPE["caption"]), DIM, gap=2)


def title(d, s, y=140, size=None):
    size = size or TYPE["title"]
    d.text((SPACE["margin"], y), s, font=serif(size), fill=INK, stroke_width=2, stroke_fill=INK)


def lead(d, s, y, color=MOSS, size=None, maxw=1520):
    size = size or TYPE["lead"]
    return para(d, (100, y), s, sans(size), maxw, 40, color)


def tick(d, x, y, done, size=None):
    size = size or TYPE["body"]
    if done:
        d.rectangle((x, y, x + size, y + size), fill=INK)
        d.line([(x + 5, y + size * 0.55), (x + size * 0.4, y + size * 0.85), (x + size - 4, y + size * 0.18)],
               fill=PAPER, width=3)
    else:
        d.rectangle((x, y, x + size, y + size), outline=DIM, width=2)


def play_card(im, d, box, img, title_txt, sub, note):
    x0, y0, x1, y1 = box
    place(im, A + img, box, bias_y=0.0)
    bx = sb(box); bw, bh = bx[2] - bx[0], bx[3] - bx[1]
    ov = Image.new("RGBA", (bw, bh), SCRIM + (0,)); dd = ImageDraw.Draw(ov)
    dd.rectangle([0, 0, bw, bh], fill=SCRIM + (132,))
    im.paste(Image.alpha_composite(im.crop(tuple(bx)).convert("RGBA"), ov).convert("RGB"), (bx[0], bx[1]))
    cx = (x0 + x1) // 2; cy = y0 + int((y1 - y0) * 0.38); r = 54
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=PAPER, width=3)
    d.polygon([(cx - 14, cy - 23), (cx - 14, cy + 23), (cx + 24, cy)], fill=PAPER)
    ty = cy + r + 30
    for line in title_txt.split("\n"):
        d.text((cx, ty), line, font=sans(TYPE["label"]), fill=PAPER, anchor="ma", stroke_width=1, stroke_fill=PAPER); ty += 40
    ty += 8
    d.text((cx, ty), sub, font=sans(TYPE["micro"]), fill=MOSS_LIGHT, anchor="ma"); ty += 32
    d.text((cx, ty), note, font=sans(TYPE["tiny"]), fill=MOSS_DIM, anchor="ma")


# ---------------------------------------------------------------- 01 cover
def s01():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    play_card(im, d, (1180, 0, 1920, 1080), "blur_cover.jpg",
              "Tap to play: clip A", "11.09 · raw 6:56", "Faces blurred. Original opens on tap.")
    kick(d, (120, 300), "MAIN MISSION  ·  LEVEL 3", ORANGE, 21, gap=4)
    d.text((118, 352), "What was done,", font=serif(TYPE["hero"]), fill=INK, stroke_width=2, stroke_fill=INK)
    d.text((118, 470), "and what can", font=serif(TYPE["hero"]), fill=INK, stroke_width=2, stroke_fill=INK)
    d.text((118, 588), "be proven.", font=serif(TYPE["hero"]), fill=INK, stroke_width=2, stroke_fill=INK)
    rule(d, 120, 740, 1080)
    para(d, (120, 772), "Eight people, three actions, one folder of receipts. "
                        "This is where the group stands on 22 November, and what still has no proof behind it.",
         sans(TYPE["lead"]), 900, 40, DIM)
    d.text((120, 930), "ASJ Guangzhou  ·  Panyu campus  ·  Supervisor: George", font=sans(TYPE["meta"]), fill=MOSS)
    page_no(d, 1, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s01.png")
    return im


# ---------------------------------------------------------------- 02 where we are
def s02():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "02  ·  WHERE THE GROUP STANDS")
    title(d, "What the group has, and what is missing")
    lead(d, "Two of the three jobs are done. The group has the people and the footage. "
            "What is missing is a finished edit, and a few of the numbers behind the claims.", 232)

    stats = [("8 / 8", "members active since 11.05"),
             ("17:43", "min of self-shot footage, 3 clips"),
             ("¥351.56", "November transport, one ledger"),
             ("7", "days to the 29 Nov submission")]
    x = 100
    for big, small in stats:
        d.rectangle((x, 372, x + 400, 552), fill=CARD)
        d.text((x + 34, 402), big, font=serif(TYPE["stat"]), fill=INK)
        para(d, (x + 34, 486), small, sans(TYPE["small"]), 336, 26, DIM)
        x += 424

    rule(d, 100, 618, 1820)
    d.text((100, 646), "In the folder today", font=sans(TYPE["body"]), fill=MOSS)
    d.text((100, 690), "1 Alipay ledger screenshot · 3 self-shot clips · 2 event photos · 1 kickoff email", font=sans(TYPE["subhead"]), fill=INK)
    d.text((100, 762), "Still missing", font=sans(TYPE["body"]), fill=ORANGE)
    para(d, (100, 806), "Daily counts for the 14-day window, the Mission 10 paper baseline, and the four Climate task write-ups.",
         sans(TYPE["subhead"]), 1560, 38, INK)
    d.text((100, 858), "Four Climate missions: M9 handmade recycled paper  \u00b7  M10 campus paper survey  \u00b7  "
                       "M14 community recycling  \u00b7  Level 3 low-carbon footprint (this deck).",
           font=sans(fs(21)), fill=MOSS)
    para(d, (100, 894), "None of this is a surprise. The group listed it in October. "
                        "The next four pages show what each item looks like, and which ones are still blank.",
         sans(fs(21)), 1500, 30, DIM)
    page_no(d, 2, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s02.png")
    return im


# ---------------------------------------------------------------- 03 actions
def s03():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "03  ·  THE ACTIONS")
    title(d, "Three actions, each with a count")
    lead(d, "The handbook asked for a month. Three actions were picked because each can be counted in a 14-day window, "
            "9 to 22 November.", 232)

    cols = [(100, "ACTION"), (560, "HOW IT IS RECORDED"), (1180, "WHAT IT PROVES"), (1560, "STATE")]
    y = 356
    for cx, label in cols:
        track(d, (cx, y), label, sans(TYPE["caption"]), MOSS, gap=2.6)
    rule(d, 100, y + 32, 1820)

    rows = [
        ("Clean plate", "Empty plates over plates served, counted after lunch", "how much food stopped being wasted", "daily sheet, in progress"),
        ("Own bottle", "Disposable cups and cutlery not taken", "single-use items avoided", "count started, no total"),
        ("Power and commute", "Lights and AC off at end of class; metro or bike instead of the car", "kWh and trips avoided", "trips logged, kWh not"),
    ]
    y += 56
    for name, how, prove, state in rows:
        d.text((100, y), name, font=serif(fs(34)), fill=INK)
        para(d, (560, y + 4), how, sans(fs(21)), 560, 30, INK)
        para(d, (1180, y + 4), prove, sans(fs(21)), 330, 30, DIM)
        para(d, (1560, y + 4), state, sans(TYPE["small"]), 258, 26, ORANGE)
        y += 132
        rule(d, 100, y - 24, 1820, RULE, 1)

    rule(d, 100, 860, 1820)
    d.text((100, 886), "Dropped on purpose", font=sans(fs(21)), fill=MOSS)
    para(d, (100, 926), "The handbook also suggests buying local food. It was removed: nobody could record it "
                        "without guessing, and a guess is worse than a blank.",
         sans(fs(24)), 1520, 36, INK)
    page_no(d, 3, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s03.png")
    return im


# ---------------------------------------------------------------- 04 receipts
def s04():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "04  ·  EVIDENCE: TRANSPORT")
    title(d, "November transport: ¥351.56, in a screen")
    lead(d, "The whole month now comes from a single Alipay ledger, so loose screenshots are no longer added up. "
            "Every row has a date, a merchant and an amount.", 232)

    d.rectangle((100, 352, 620, 900), fill=IMAGE_BACKING)
    place(im, A + "ledger_nov_full.jpg", (104, 356, 616, 896), mode="fit")
    d.rectangle((100, 352, 620, 900), outline=RULE, width=2)
    d.text((100, 920), "Alipay ledger, 1 to 28 November. Nothing cropped, nothing re-typed.", font=sans(TYPE["caption"]), fill=DIM)

    rx = 700
    track(d, (rx, 356), "BY METHOD, NOVEMBER", sans(TYPE["caption"]), MOSS, gap=2.6)
    rule(d, rx, 388, 1820)
    lines = [("Metro, bus, shared bike", "57 trips", "¥200.10", True),
             ("Didi taxi", "6 trips", "¥151.46", False)]
    y = 412
    for name, n, amt, keep in lines:
        d.text((rx, y), name, font=sans(fs(25)), fill=INK)
        d.text((rx + 500, y + 4), n, font=sans(fs(21)), fill=DIM)
        d.text((1820 - tw(d, amt, mono(fs(24))), y - 2), amt, font=mono(fs(24)), fill=INK)
        y += 96
    rule(d, rx, y - 20, 1820)
    d.text((rx, y + 4), "Total in November", font=sans(fs(21)), fill=MOSS)
    s = "¥351.56"; d.text((1820 - tw(d, s, serif(fs(46))), y - 4), s, font=serif(fs(46)), fill=INK)

    d.rectangle((700, 668, 1820, 896), fill=CARD)
    d.text((732, 694), "Why both numbers are shown", font=sans(fs(21)), fill=MOSS)
    para(d, (732, 740), "Six of the 63 trips were a taxi, but they were 43 per cent of the money. "
                        "Both numbers come from the same ledger screenshot.",
         sans(TYPE["body"]), 480, 32, INK)
    para(d, (1272, 740), "October: ¥908.99. November: ¥351.56, of which ¥200.10 went on metro, bus and bike.",
         sans(TYPE["body"]), 520, 32, DIM)
    page_no(d, 4, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s04.png")
    return im


# ---------------------------------------------------------------- 05 checklist A
def s05():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "05  ·  EVIDENCE CHECKLIST (1 / 2)")
    title(d, "What can be handed over today")
    lead(d, "Six items, all of them physical or digital files that exist right now. "
            "Anyone could check each one without asking a question.", 232)

    rows = [
        ("Kickoff email and room photo", "11.05 event happened", "screenshot + 1 photo", True),
        ("Three self-shot clips", "17:43 of us on camera", "3 mp4 files", True),
        ("November transport ledger", "¥351.56 total, ¥200.10 low-carbon", "1 Alipay screenshot", True),
        ("Six taxi rows, ¥151.46", "the rest of the month's travel", "same ledger", True),
        ("Roster of 8 names", "who is in the group", "class list", True),
        ("Level 3 action note", "why these three were picked", "1 page", True),
    ]
    y = 356
    cols = [(140, 1180, 1560)]
    track(d, (140, y), "ITEM", sans(TYPE["caption"]), MOSS, gap=2.6)
    track(d, (1180, y), "WHAT IT PROVES", sans(TYPE["caption"]), MOSS, gap=2.6)
    track(d, (1560, y), "FILE", sans(TYPE["caption"]), MOSS, gap=2.6)
    rule(d, 100, y + 32, 1820)
    y += 58
    for item, proves, f, done in rows:
        tick(d, 104, y + 2, done)
        d.text((140, y), item, font=sans(fs(25)), fill=INK)
        d.text((1180, y + 2), proves, font=sans(fs(21)), fill=DIM)
        d.text((1560, y + 2), f, font=sans(TYPE["small"]), fill=MOSS)
        y += 74
    rule(d, 100, y - 16, 1820)
    para(d, (100, y + 18), "Filed under OurWorld/evidence on the class drive, and mirrored in the folder this deck ships with.",
         sans(fs(21)), 1500, 30, DIM)
    page_no(d, 5, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s05.png")
    return im


# ---------------------------------------------------------------- 06 checklist B
def s06():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "06  ·  EVIDENCE CHECKLIST (2 / 2)")
    title(d, "What is still blank")
    lead(d, "Five items. Each one names the file that would close it, so nobody has to guess what counts as \u201cdone\u201d.", 232)

    rows = [
        ("Daily plate count, 14 days", "empty plates over plates served", "one sheet, 14 rows"),
        ("Bottle count", "disposable cups not taken", "tally on the same sheet"),
        ("Lights and AC log", "kWh avoided", "photo of the meter or a class log"),
        ("Mission 10 paper baseline", "sheets used per day, before the action", "week-1 average, or a same-period comparison"),
        ("Community recycling record", "kilos dropped at the point", "photo with date, or a receipt"),
    ]
    y = 356
    track(d, (140, y), "ITEM", sans(TYPE["caption"]), MOSS, gap=2.6)
    track(d, (940, y), "WHAT IT WOULD PROVE", sans(TYPE["caption"]), MOSS, gap=2.6)
    track(d, (1420, y), "CLOSES WITH", sans(TYPE["caption"]), MOSS, gap=2.6)
    rule(d, 100, y + 32, 1820)
    y += 58
    for item, proves, how in rows:
        tick(d, 104, y + 2, False)
        d.text((140, y), item, font=sans(fs(24)), fill=INK)
        d.text((940, y + 2), proves, font=sans(TYPE["meta"]), fill=DIM)
        para(d, (1420, y + 2), how, sans(TYPE["small"]), 380, 26, ORANGE)
        y += 86
    rule(d, 100, y - 16, 1820)

    d.rectangle((100, y + 16, 1820, 1010), fill=CARD)
    d.text((132, y + 40), "Read the boxes honestly", font=sans(fs(21)), fill=MOSS)
    para(d, (132, y + 82), "An empty box means no proof is on file. Some of these were done and "
                           "never written down. If a box is still empty on 28 November, the poster says so "
                           "instead of rounding it up.",
         sans(fs(23)), 1560, 34, INK)
    page_no(d, 6, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s06.png")
    return im


# ---------------------------------------------------------------- 07 gaps
def s07():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "07  ·  WHAT HAPPENS NEXT")
    title(d, "Seven days, two risks")
    lead(d, "Submission is 29 November, 20:00. Between now and then the only job is turning boxes into ticks.", 232)

    d.rectangle((100, 340, 900, 700), fill=CARD)
    d.text((132, 366), "RISK 01", font=sans(TYPE["small"]), fill=ORANGE)
    d.text((132, 400), "The baseline may not exist", font=serif(fs(32)), fill=INK)
    para(d, (132, 452), "If Mission 10 has no week-one average, a same-period comparison is used "
                        "against another class, and the poster states this in the caption.",
         sans(TYPE["body"]), 700, 32, INK)
    d.text((132, 620), "Fix: ask George this week. Fallback is ready.", font=sans(TYPE["small"]), fill=MOSS)

    d.rectangle((940, 340, 1820, 700), fill=CARD)
    d.text((972, 366), "RISK 02", font=sans(TYPE["small"]), fill=ORANGE)
    d.text((972, 400), "eight people with different lines", font=serif(fs(32)), fill=INK)
    para(d, (972, 452), "The video asks every member for one sentence about the habit they changed. "
                        "Anyone who cannot shoot theirs gets a subtitle card, so the count never silently drops to five.",
         sans(TYPE["body"]), 780, 32, INK)
    d.text((972, 620), "Fix: shot list out tonight. Deadline 26 Nov.", font=sans(TYPE["small"]), fill=MOSS)

    rule(d, 100, 748, 1820)
    steps = [("25 Nov", "Daily sheets exported to one CSV"),
             ("26 Nov", "All eight clips in"),
             ("27 Nov", "Poster copy locked, numbers final"),
             ("28 Nov", "Cut at 90 seconds, subtitles on"),
             ("29 Nov 20:00", "Submitted")]
    x = 100
    for date, what in steps:
        d.text((x, 780), date, font=mono(TYPE["meta"]), fill=ORANGE)
        para(d, (x, 816), what, sans(fs(21)), 320, 28, INK)
        x += 348
    d.text((100, 950), "The test for every item: a dated photo plus one real number. If either is missing, it stays a box.",
           font=sans(TYPE["small"]), fill=DIM)
    page_no(d, 7, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s07.png")
    return im


def qr_like(d, x0, y0, size, modules=25, seed=7):
    """Placeholder QR: finder patterns + deterministic modules, swaps for the real code later."""
    m = size / modules
    state = [seed]

    def rnd():
        state[0] = (state[0] * 1103515245 + 12345) & 0x7FFFFFFF
        return state[0] / 0x7FFFFFFF

    def finder(cx, cy):
        d.rectangle((cx, cy, cx + 7 * m, cy + 7 * m), fill=INK)
        d.rectangle((cx + m, cy + m, cx + 6 * m, cy + 6 * m), fill=PAPER)
        d.rectangle((cx + 2 * m, cy + 2 * m, cx + 5 * m, cy + 5 * m), fill=INK)

    for i in range(modules):
        for j in range(modules):
            if (i < 8 and j < 8) or (i > modules - 9 and j < 8) or (i < 8 and j > modules - 9):
                continue
            if rnd() > 0.5:
                d.rectangle((x0 + i * m, y0 + j * m, x0 + (i + 1) * m - 0.6, y0 + (j + 1) * m - 0.6), fill=INK)
    finder(x0, y0)
    finder(x0 + (modules - 7) * m, y0)
    finder(x0, y0 + (modules - 7) * m)


# ---------------------------------------------------------------- 08 close
def s08():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "08  ·  WHERE THIS FILE GOES")
    title(d, "One dataset, two outputs")
    lead(d, "The poster and the video use this same folder. Nothing gets invented for the camera.", 232)

    d.rectangle((100, 340, 760, 700), fill=CARD)
    place(im, A + "blur_poster.jpg", (116, 356, 744, 684), mode="fill", bias_y=0.0)
    d.text((116, 700), "A1 poster · tap to open clip C", font=sans(TYPE["small"]), fill=DIM)

    d.rectangle((800, 340, 1230, 700), fill=CARD)
    d.text((832, 366), "POSTER", font=sans(TYPE["small"]), fill=MOSS)
    for i, t in enumerate(["A1, 594 × 841 mm", "8 signatures", "QR code to the film", "print cost about ¥30"]):
        d.text((832, 412 + i * 44), t, font=sans(fs(23)), fill=INK)
    d.rectangle((1280, 340, 1820, 700), fill=CARD)
    d.text((1312, 366), "VIDEO", font=sans(TYPE["small"]), fill=MOSS)
    for i, t in enumerate(["60 to 90 seconds", "vertical, 1080 × 1920", "English subtitles", "plays offline"]):
        d.text((1312, 412 + i * 44), t, font=sans(fs(23)), fill=INK)

    rule(d, 100, 748, 1820)
    d.text((100, 782), "Scan or click", font=sans(fs(21)), fill=MOSS)
    qr_like(d, 100, 826, 124)
    para(d, (260, 830), "The QR goes on the poster and points at the finished cut. Until the cut exists it points at clip C. "
                        "Both are in the folder that ships with this PDF, so the link keeps working after the file is copied.",
         sans(TYPE["body"]), 900, 32, INK)
    para(d, (1260, 830), "Every number on these pages comes from a screenshot, a photo or a "
                         "payment record that is still on file.",
         sans(TYPE["body"]), 560, 32, DIM)

    d.text((100, 986), "Main Mission  ·  ASJ Guangzhou  ·  22 November 2026", font=sans(TYPE["micro"]), fill=MOSS)
    page_no(d, 8, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s08.png")
    return im


def s09():
    im = Image.new("RGB", (W * K, H * K), PAPER); d = SD(im)
    head(d, "09  ·  EVIDENCE WALL")
    title(d, "The raw records", size=fs(60))
    lead(d, "60 rides, two months of step counts, one month of bills. Every one of them opens full size on the site.", 232, size=fs(25))

    items = [("ride_a.jpg", "Ride receipt  ·  #4 of 60", "11.26 07:58  ·  1 km  ·  47 g CO2 saved"),
             ("ride_b.jpg", "Ride receipt  ·  #12 of 60", "amount and duration, untouched"),
             ("steps_nov.jpg", "Step count  ·  November", "6,504 a day, 1,409 more than October"),
             ("ledger_nov_full.jpg", "Bill ledger  ·  November", "transport ¥351.56  ·  low-carbon ¥200.10")]
    w, h = 400, 272
    for i, (src, t1, t2) in enumerate(items):
        cx = 100 + (i % 2) * 860; cy = 300 + (i // 2) * 350
        d.rectangle((cx, cy, cx + w, cy + h), fill=CARD)
        place(im, A + src, (cx + 5, cy + 5, cx + w - 5, cy + h - 5), mode="fit")
        d.rectangle((cx, cy, cx + w, cy + h), outline=RULE, width=2)
        d.text((cx, cy + h + 14), t1, font=sans(fs(23)), fill=INK)
        d.text((cx, cy + h + 50), t2, font=sans(TYPE["meta"]), fill=DIM)

    d.text((100, 1006), "All originals  ·  poly-asj-cultivated.github.io/cultivated/evidence.html", font=sans(fs(21)), fill=MOSS)
    d.text((100, 986), "", font=sans(fs(1)), fill=PAPER)
    page_no(d, 9, 9)
    marks(d)
    im.resize((W, H), Image.LANCZOS).save(OUT + "s09.png")
    return im


if __name__ == "__main__":
    for fn in [s01, s02, s03, s04, s05, s06, s07, s08, s09]:
        fn()
        print("rendered", fn.__name__)