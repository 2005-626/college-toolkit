import datetime
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

# 现算计数：件数来自 tools.json，场景/手册/专业包/流程来自单文件版的 JSON 数据块
TOOLS = json.load(open('site/tools.json', encoding='utf-8'))
HTML = open('site/工具清单.html', encoding='utf-8').read()


def block(bid):
    m = re.search(r'<script id="' + bid + r'" type="application/json">([\s\S]*?)</script>', HTML)
    if not m:
        raise SystemExit('missing json block: ' + bid)
    return json.loads(m.group(1))


meta = block('meta')
plans = block('plans')
proc = block('proc')
N_ITEMS = len(TOOLS['items'])
N_TASKS = len(TOOLS.get('tasks') or [])
N_CATS = len(meta['cats'])
N_PLANS = len(plans['handbook'])
N_MAJORS = len(plans['majors'])
N_PROC = len(proc['items'])

W, H = 1200, 630
img = Image.new("RGB", (W, H), "#FAF7F0")
d = ImageDraw.Draw(img)


def _find_font(bold=False):
    """跨平台查找中文字体：Windows → macOS → Linux → Pillow 内置兜底"""
    candidates = []
    if sys.platform == 'win32' or os.name == 'nt':
        candidates = [
            ("C:/Windows/Fonts/msyhbd.ttc" if bold else "C:/Windows/Fonts/msyh.ttc"),
            "C:/Windows/Fonts/simhei.ttf",
            "C:/Windows/Fonts/simsun.ttc",
        ]
    elif sys.platform == 'darwin':
        candidates = [
            "/System/Library/Fonts/PingFang.ttc",
            "/System/Library/Fonts/STHeiti Medium.ttc" if bold else "/System/Library/Fonts/STHeiti Light.ttc",
            "/Library/Fonts/Arial Unicode.ttf",
        ]
    else:
        candidates = [
            "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
            "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
            "/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf",
        ]
    for p in candidates:
        if os.path.isfile(p):
            return p
    # 兜底：Pillow 内置默认字体（不支持中文但至少不崩）
    return None


def F(size, bold=False):
    p = _find_font(bold)
    if p:
        return ImageFont.truetype(p, size, index=0)
    # Pillow 默认字体兜底
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


d.rounded_rectangle([64, 64, 64 + 236, 64 + 46], 12, fill="#FBEEE3")
d.text((64 + 24, 64 + 10), "工具清单 · 2026", font=F(20, True), fill="#E4682A")
d.text((64, 138), "%d 件工具，%d 个场景" % (N_ITEMS, N_CATS), font=F(60, True), fill="#1C1B1A")
d.text((64, 236), "挑工具，不是逛工具", font=F(40, True), fill="#3F5B3B")
d.text((64, 318), "按设备、专业与笔记习惯，三步选出你的工具箱", font=F(25), fill="#5C5651")
d.text((64, 360), "搜索、筛选、收藏、并排对比，断网也能用", font=F(25), fill="#5C5651")

tags = ["搜索", "筛选", "三步选", "对比"]
x = 64
for t in tags:
    w = d.textlength(t, font=F(21, True))
    d.rounded_rectangle([x, 432, x + w + 36, 432 + 46], 10, fill="#FFFFFF", outline="#EDE6DA")
    d.text((x + 18, 432 + 11), t, font=F(21, True), fill="#1C1B1A")
    x += w + 36 + 10

# right: 3x3 card grid
cw, ch, gap = 116, 76, 14
x0, y0 = 764, 150
for r in range(3):
    for c in range(3):
        x1 = x0 + c * (cw + gap)
        y1 = y0 + r * (ch + gap)
        d.rounded_rectangle([x1, y1, x1 + cw, y1 + ch], 12, fill="#FFFFFF", outline="#EDE6DA")
        dot = "#E4682A" if (r == 0 and c == 0) else ("#3F5B3B" if (r == 1 and c == 1) else "#C9C2B4")
        d.ellipse([x1 + 16, y1 + 18, x1 + 24, y1 + 26], fill=dot)
        d.rounded_rectangle([x1 + 16, y1 + 36, x1 + cw - 20, y1 + 42], 3, fill="#E6DFD2")
        d.rounded_rectangle([x1 + 16, y1 + 50, x1 + cw - 46, y1 + 56], 3, fill="#EFE9DC")

d.rectangle([0, H - 10, W, H], fill="#E4682A")
d.text((64, 522), "工具清单 · %d 件 · %d 条手册 · %d 个专业包" % (N_ITEMS, N_PLANS, N_MAJORS), font=F(19), fill="#8A8078")
img.save("site/dist/assets/og.png", "PNG", optimize=True)

sidecar = {
    "items": N_ITEMS,
    "tasks": N_TASKS,
    "cats": N_CATS,
    "plans": N_PLANS,
    "majors": N_MAJORS,
    "proc": N_PROC,
    "generatedAt": datetime.datetime.now().isoformat(timespec="seconds"),
}
with open("site/dist/assets/og.json", "w", encoding="utf-8") as f:
    json.dump(sidecar, f, ensure_ascii=False, indent=1)
print("og.png", img.size, json.dumps(sidecar, ensure_ascii=False))
