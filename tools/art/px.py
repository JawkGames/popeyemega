# Küçük piksel sanat kütüphanesi: katmanlar, otomatik gölge, otomatik dış çizgi.
from PIL import Image, ImageDraw
import math

def rgb(h):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255, 255)

def mix(c, d, f):
    return tuple(int(c[i] + (d[i] - c[i]) * f) for i in range(3)) + (c[3] if len(c) > 3 else 255,)

def lt(c, f=0.35):
    return mix(c, (255, 255, 255), f)

def dk(c, f=0.35):
    return mix(c, (0, 0, 0), f)

OUT = rgb(0x120c18)


class L:
    """Tek katman (RGBA)."""
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        s.d = ImageDraw.Draw(s.im)

    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.im.putpixel((int(x), int(y)), c)

    def rect(s, x0, y0, x1, y1, c):
        s.d.rectangle([min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)], fill=c)
        return s

    def ell(s, cx, cy, rx, ry, c):
        # piksel merkezli dolu elips (keskin, retro)
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                if rx <= 0 or ry <= 0:
                    continue
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0:
                    s.px(x, y, c)
        return s

    def poly(s, pts, c):
        s.d.polygon([(float(x), float(y)) for x, y in pts], fill=c)
        return s

    def line(s, pts, c, w=1):
        s.d.line([(float(x), float(y)) for x, y in pts], fill=c, width=w)
        return s

    def shade(s, hi=0.38, lo=0.32, rim=1):
        """Üst kenarları aç, alt/sağ kenarları koyulaştır (hacim hissi)."""
        src = s.im.copy()
        P = src.load()
        Q = s.im.load()
        def op(x, y):
            return 0 <= x < s.w and 0 <= y < s.h and P[x, y][3] > 0
        for y in range(s.h):
            for x in range(s.w):
                c = P[x, y]
                if c[3] == 0:
                    continue
                up = any(not op(x, y - k) for k in range(1, rim + 1))
                down = any(not op(x, y + k) for k in range(1, rim + 1))
                left = not op(x - 1, y)
                right = not op(x + 1, y)
                if down or (right and not up):
                    Q[x, y] = dk(c, lo)
                elif up or left:
                    Q[x, y] = lt(c, hi)
        return s

    def on(s, other):
        s.im.alpha_composite(other.im)
        return s


def outline(im, c=OUT, diag=False):
    src = im.copy()
    P = src.load()
    Q = im.load()
    w, h = im.size
    nb = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    if diag:
        nb += [(1, 1), (-1, -1), (1, -1), (-1, 1)]
    for y in range(h):
        for x in range(w):
            if P[x, y][3] > 0:
                continue
            for dx, dy in nb:
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and P[xx, yy][3] > 0 and P[xx, yy][:3] != c[:3]:
                    Q[x, y] = c
                    break
    return im


class Fig:
    """Katmanlardan oluşan tek kare."""
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.layers = []

    def L(s):
        l = L(s.w, s.h)
        s.layers.append(l)
        return l

    def flat(s, line=True, oc=OUT):
        im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        for l in s.layers:
            im.alpha_composite(l.im)
        if line:
            outline(im, oc)
        return im


def sheet(frames):
    w, h = frames[0].size
    out = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.alpha_composite(f, (i * w, 0))
    return out


def rot_pts(pts, cx, cy, a):
    ca, sa = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * ca - (y - cy) * sa, cy + (x - cx) * sa + (y - cy) * ca) for x, y in pts]
