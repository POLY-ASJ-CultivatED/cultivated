# -*- coding: utf-8 -*-
"""CultivatED 演示稿 token —— 与站点共用同一个设计系统。

站点（site/assets/*.css）管屏幕，这里管投影与打印：取同一套审美（墨底纸字、陶土强调、
一个中性灰阶），但字号用投影可读的刻度，不用网页的 px 档位。

改配色只改这里；两条流水线（英文 deck_en.py / 中文 asj/deck.py）都从这里取。
`tools/check_decks.py` 会拦住在稿子里写死颜色或字号的行为。
"""

# —— 画布 ——
W, H = 1920, 1080

# —— 色板（C · 墨底反相）——
# 深色底 + 浅色字，投影最抓眼。与网站 --bg/--ink/--accent 同一血缘。
PAPER = (31, 30, 29)      # 底：墨
INK = (250, 249, 245)     # 字：纸
MOSS = (207, 200, 184)    # 次要文字：暖灰
ORANGE = (194, 96, 60)    # 强调：陶土
RULE = (61, 58, 53)       # 分隔线
DIM = (168, 161, 150)     # 更弱的线/注脚
CARD = (42, 39, 36)       # 卡片表面
PAPER2 = (250, 249, 245)  # 反相下的“次级纸面”
SCRIM = (10, 22, 17)      # 图片压暗遮罩基色
MOSS_LIGHT = (196, 206, 190)  # 封面插画浅色
MOSS_DIM = (152, 162, 140)    # 封面插画弱色
IMAGE_BACKING = (255, 255, 255)  # 图片衬底：避免 JPEG 白边在深底上透出灰

# —— 浅色主题（再生纸稿用；取自网站色板，与屏幕端同一血缘）——
LIGHT = {
    "paper": (250, 249, 245),   # 纸底
    "ink": (31, 30, 29),        # 墨字
    "clay": (169, 78, 44),      # 陶土强调
    "muted": (111, 106, 97),    # 次要文字
    "line": (222, 215, 201),    # 分隔线
    "surface": (255, 255, 255), # 卡片/色块
    "soft": (242, 240, 234),    # 柔和底
    "soft_line": (232, 228, 218), # 浅分隔线
}


def hx(rgb):
    """(r,g,b) → #rrggbb，给 python-pptx 这类只收十六进制的接口用。"""
    return "#%02x%02x%02x" % tuple(rgb)


def rgb(hexstr):
    """#rrggbb → (r,g,b)，与 hx() 互为反函数。"""
    h = hexstr.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# —— 字号刻度（1920 坐标下的 pt）——
TYPE = {
    "hero": 104,     # 封面主标题
    "title": 66,     # 页标题
    "stat": 58,      # 大数字
    "section": 44,   # 分区标题
    "label": 28,     # 小标题/标签
    "subhead": 27,   # 次级正文
    "lead": 26,      # 导语
    "body": 22,      # 正文
    "meta": 20,      # 页码、注脚
    "small": 19,     # 小字正文
    "micro": 18,     # 图注
    "caption": 17,   # 极弱注脚
    "tiny": 16,      # 最小号
}

# —— 刻度表：稿子里出现过的字号，全部登记在这里 ——
# 新加字号必须先落在这张表里；写裸数字会被 tools/check_decks.py 拦下。
SCALE = (1, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
         32, 33, 34, 37, 38, 44, 46, 50, 52, 58, 60, 62, 64, 66, 70, 72, 94, 104)


def fs(n):
    """取刻度值：必须落在 SCALE 里，否则就近对齐并给出警告。"""
    if n in SCALE:
        return n
    near = min(SCALE, key=lambda x: abs(x - n))
    raise SystemExit("字号 " + str(n) + " 不在刻度表里（最近的是 " + str(near) + "），先加进 deck_tokens.SCALE")
    return near


# —— 版心与节奏 ——
SPACE = {"margin": 100, "gutter": 60, "corner": 60}
STROKE = {"hair": 1, "rule": 2, "strong": 3}

# —— 字体 ——
FONT_DIR = "/root/workspace/claude-font/open/"
SANSF = FONT_DIR + "taotu-sans-400.ttf"
SERIFF = FONT_DIR + "taotu-serif-400.ttf"
MONOF = FONT_DIR + "taotu-mono-400.ttf"
