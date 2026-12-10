#!/usr/bin/env python3
"""把已截好的 2x 页面图合成可搜索文字层的 PDF？图上无文字层，改用 img2pdf 高保真图 PDF。"""
import sys, pathlib
from PIL import Image
def main(imgs, out):
    imgs=[Image.open(p).convert('RGB') for p in imgs]
    imgs[0].save(out, save_all=True, append_images=imgs[1:], resolution=192)
    print(out, len(imgs), 'pages')
if __name__=='__main__':
    pass
