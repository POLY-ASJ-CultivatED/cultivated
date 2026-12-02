#!/usr/bin/env python3
"""Markdown -> print-ready HTML for the OurWorld proposal.

Usage: python3 tools/md2html.py PROPOSAL-2026-12-18.md /tmp/proposal.html
"""
import re
import sys

import markdown

CSS = r"""
@page { size: A4; }
html { -webkit-print-color-adjust: exact; }
body {
  font-family: "Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", system-ui, sans-serif;
  font-size: 10.5pt;
  line-height: 1.74;
  color: #1b1b1b;
  margin: 0;
  text-rendering: optimizeLegibility;
}
h1 {
  font-size: 23pt;
  line-height: 1.3;
  text-align: center;
  margin: 0 0 5mm;
  letter-spacing: .005em;
}
h1 + p {
  text-align: center;
  color: #5c5c5c;
  font-size: 10pt;
  margin-bottom: 2mm;
}
h2 {
  font-size: 15pt;
  margin: 11mm 0 3.5mm;
  padding-bottom: 2mm;
  border-bottom: 1.4px solid #c9c1b4;
  page-break-after: avoid;
}
h3 {
  font-size: 11.5pt;
  margin: 6.5mm 0 2mm;
  color: #333;
  page-break-after: avoid;
}
p { margin: 0 0 3.2mm; }
ul, ol { margin: 0 0 3.2mm; padding-left: 6.5mm; }
li { margin-bottom: 1.6mm; }
strong { font-weight: 600; }
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 8.9pt;
  line-height: 1.55;
  margin: 1mm 0 4.5mm;
  page-break-inside: auto;
}
thead { display: table-header-group; }
tfoot { display: table-footer-group; }
th, td {
  border: 1px solid #cfc9be;
  padding: 2.1mm 2.5mm;
  vertical-align: top;
  text-align: left;
}
th { background: #f2eee7; font-weight: 600; }
tr { page-break-inside: avoid; }
code {
  font-family: ui-monospace, "DejaVu Sans Mono", Menlo, monospace;
  font-size: .9em;
  background: #f3f0ea;
  padding: .1em .34em;
  border-radius: 3px;
}
code.tbd {
  background: #fff3c4;
  color: #6f5300;
  border: 1px solid #ecd68d;
  padding: .1em .3em;
  font-weight: 600;
  white-space: nowrap;
}
hr { border: 0; border-top: 1px solid #ded9d0; margin: 7mm 0; }
blockquote {
  margin: 0 0 3.2mm;
  padding: 1mm 0 1mm 4mm;
  border-left: 3px solid #d8d0c3;
  color: #444;
}
a { color: #2b5c8a; text-decoration: none; }
em { font-style: italic; }
"""

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>OurWorld Level 3 - Written Proposal</title>
<style>{css}</style>
</head>
<body>
{body}
</body>
</html>
"""


def main() -> int:
    src, dst = sys.argv[1], sys.argv[2]
    raw = open(src, encoding="utf-8").read()

    body = markdown.markdown(
        raw,
        extensions=["tables", "sane_lists", "attr_list"],
        output_format="html5",
    )

    # 高亮所有 [TBD] / [TBD-n] 标记，让老师在纸上一眼看到待补项
    body = re.sub(
        r"<code>(\[TBD(?:-\d+)?\])</code>",
        r'<code class="tbd">\1</code>',
        body,
    )

    html = TEMPLATE.format(css=CSS, body=body)
    with open(dst, "w", encoding="utf-8") as fh:
        fh.write(html)

    tables = body.count("<table>")
    tbd = len(re.findall(r'class="tbd"', body))
    print(f"html written: {dst} | tables: {tables} | tbd-marked: {tbd}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
