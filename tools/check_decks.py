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
    return 0


if __name__ == "__main__":
    sys.exit(main())
