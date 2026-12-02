#!/usr/bin/env python3
"""deck 原语漂移检查。

中英两条 PPT 流水线按 DECKS.md 各自独立排版（中文手动断句、加大行距、不用 mono 排中文），
但有一批**语言无关的绘图原语**两边本应逐字一致。它们一旦悄悄分叉，就是同一个 bug 要修两次。

这里只守这批原语；页面配方（s01–s09、head/title/para/play_card 等）允许各自不同，不在此列。

用法：python3 tools/check_decks.py
      中文流水线路径可用环境变量 DECK_ZH 覆盖（默认 /root/workspace/asj/deck.py）
"""

import ast
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.join(HERE, "..", "deck_en.py")
ZH = os.environ.get("DECK_ZH", "/root/workspace/asj/deck.py")

# 受保护的原语：语言无关，两边必须一致
GUARDED = ["_f", "_f2", "kick", "marks", "mono", "place", "rule", "sans", "sb", "serif", "tw"]


def funcs(path):
    """把顶层函数体转成可比较的字符串（只看实现，不看注释与行号）。"""
    tree = ast.parse(open(path, encoding="utf-8").read())
    out = {}
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            body = ast.Module(body=node.body, type_ignores=[])
            out[node.name] = ast.dump(body, annotate_fields=True)
    return out


# —— token 守卫：稿子里不许写死颜色与字号 ——
RGB_LITERAL = re.compile(r"\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)")
RGBA_LITERAL = re.compile(r"(?:fill|outline|color)\s*=\s*\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)")
SIZE_LITERAL = re.compile(r"\b(?:sans|serif|mono)\(\s*\d+\s*\)|\bfontsize\s*=\s*\d+|\bsize\s*=\s*\d+")
HEX_LITERAL = re.compile(r'"#[0-9a-fA-F]{3,8}"')
PT_LITERAL = re.compile(r"\bPt\(\s*[1-9][0-9.]*\s*\)")


def token_problems(path):
    """稿子里写死的颜色/字号：应改成 deck_tokens.py 里的 token。"""
    if not os.path.exists(path):
        return []
    out = []
    for i, line in enumerate(open(path, encoding="utf-8"), 1):
        code = line.split("#", 1)[0]
        if "deck_tokens" in code:
            continue
        for m in RGBA_LITERAL.finditer(code):
            out.append((i, "颜色写死 " + m.group(0).strip(), "改用 deck_tokens 的色板名"))
        for m in RGB_LITERAL.finditer(code):
            nums = [int(x) for x in re.findall(r"\d+", m.group(0))][:3]
            if any(n > 255 for n in nums):
                continue  # 坐标，不是颜色
            out.append((i, "颜色写死 " + m.group(0).strip("(,) "), "改用 deck_tokens 的色板名"))
        for m in HEX_LITERAL.finditer(code):
            out.append((i, "颜色写死 " + m.group(0), "改用 hx(LIGHT[...]) 或色板 token"))
        for m in PT_LITERAL.finditer(code):
            out.append((i, "字号写死 " + m.group(0), "字号走 token 刻度"))
        for m in SIZE_LITERAL.finditer(code):
            out.append((i, "字号写死 " + m.group(0), "改用 TYPE[\"档位\"]"))
    return out


def token_check():
    files = [("英文", EN), ("中文", ZH), ("再生纸", os.path.join(HERE, "..", "paper-deck", "build_deck.py"))]
    total = 0
    for label, path in files:
        if not os.path.exists(path):
            continue
        src = open(path, encoding="utf-8").read()
        if "from deck_tokens import" not in src:
            print("✗ " + label + "稿没有引用 deck_tokens.py")
            total += 1
        problems = token_problems(path)
        for line, what, fix in problems[:20]:
            print("  " + label + " " + os.path.basename(path) + ":" + str(line) + " " + what + " → " + fix)
        total += len(problems)
    if total:
        print("✗ 演示稿里有 " + str(total) + " 处写死的设计值（见上）")
        return False
    print("✓ 演示稿 token 检查通过：颜色与字号都取自 deck_tokens.py")
    return True


def main():
    if not os.path.exists(EN):
        # 部署仓库里只有站点和工具，没有 PPT 源码：这种环境跳过，不算失败
        print("跳过：这里没有 PPT 流水线（" + EN + "），本检查只在源仓库跑")
        return 0
    if not os.path.exists(ZH):
        print("跳过：中文流水线不在本机（" + ZH + "），换机器时用 DECK_ZH 指过去")
        return 0

    en, zh = funcs(EN), funcs(ZH)
    problems = []
    for name in GUARDED:
        if name not in en and name not in zh:
            problems.append(name + "：两边都没有（GUARDED 名单过时了）")
        elif name not in zh:
            problems.append(name + "：只有英文版有")
        elif name not in en:
            problems.append(name + "：只有中文版有")
        elif en[name] != zh[name]:
            problems.append(name + "：两边实现已经不一样（要么同步，要么从 GUARDED 移出并说明原因）")

    if problems:
        print("✗ deck 原语漂移（" + str(len(problems)) + " 处）：")
        for p in problems:
            print("  - " + p)
        return 1

    print("✓ deck 原语一致：" + str(len(GUARDED)) + " 个受保护原语两边相同")
    return 0 if token_check() else 1


if __name__ == "__main__":
    sys.exit(main())
