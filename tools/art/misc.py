# Düşmanlar, mermiler, efektler, nesneler, toplanabilirler, zemin karoları.
from px import *
from chars import saw_disc, BLACK, WHITE, GRAY, DGRAY, player_frame

EW = rgb(0xffffff)


def eye(l, x, y, big=False):
    l.rect(x, y, x + (2 if big else 1), y + 2, BLACK)


# ---------------------------------------------------------------- DÜŞMANLAR
def walker(fr):
    f = Fig(26, 24); legs = f.L(); b = f.L(); d = f.L()
    o = 2 if fr else 0
    legs.rect(6 + o, 18, 10 + o, 22, DGRAY); legs.rect(15 - o, 18, 19 - o, 22, DGRAY); legs.shade()
    b.ell(13, 12, 10, 8, rgb(0xe04848)); b.rect(3, 12, 23, 18, rgb(0xb83030)); b.shade(0.3, 0.3)
    d.rect(12, 9, 22, 13, rgb(0x2a2a3a)); d.rect(17 + (fr % 2), 10, 19 + (fr % 2), 12, rgb(0xffe060))
    return f.flat()


def flyer(fr):
    f = Fig(26, 20); w = f.L(); b = f.L(); d = f.L()
    P = rgb(0xff8ad8)
    if fr:
        w.poly([(12, 9), (1, 3), (4, 12)], dk(P, 0.25)); w.poly([(14, 9), (25, 3), (22, 12)], dk(P, 0.25))
    else:
        w.poly([(12, 10), (1, 15), (5, 7)], dk(P, 0.25)); w.poly([(14, 10), (25, 15), (21, 7)], dk(P, 0.25))
    b.ell(13, 10, 6, 6, P); b.shade(0.3, 0.3)
    eye(d, 14, 8); eye(d, 17, 8)
    d.poly([(11, 15), (13, 18), (15, 15)], rgb(0xf0f0f0))
    return f.flat()


def turret(fr):
    f = Fig(28, 22); base = f.L(); dome = f.L(); d = f.L()
    G = rgb(0x2fa84f)
    base.rect(2, 15, 25, 20, rgb(0x3a4a3a)); base.shade()
    dome.ell(13, 15, 10, 9, G); dome.shade(0.3, 0.3)
    d.rect(18, 10, 26, 14, rgb(0x404850)); d.shade(0.3, 0.3)
    d.rect(11, 9, 15, 12, BLACK if fr == 0 else rgb(0x205a30))
    if fr == 0:
        d.px(13, 10, rgb(0xff4040))
    return f.flat()


def jumper(fr):
    f = Fig(24, 24); sp = f.L(); b = f.L(); d = f.L()
    O = rgb(0xffa23a)
    top = 3 if fr else 8
    for y in range(top + 12, 22, 2):
        sp.rect(8, y, 15, y, rgb(0xc0c0c8))
    b.ell(12, top + 6, 9, 6, O); b.rect(4, top + 6, 20, top + 11, dk(O, 0.15)); b.shade(0.3, 0.3)
    eye(d, 12, top + 3); eye(d, 16, top + 3)
    sp.rect(6, 21, 17, 22, DGRAY)
    return f.flat()


def bomber(fr):
    f = Fig(26, 28); body = f.L(); arm = f.L(); d = f.L()
    Gm = rgb(0x707088)
    body.rect(7, 18, 11, 26, DGRAY); body.rect(14, 18, 18, 26, DGRAY)
    body.ell(13, 13, 8, 9, Gm); body.shade(0.3, 0.3)
    d.rect(10, 8, 21, 12, rgb(0x2a2a3a)); d.rect(16, 9, 18, 11, rgb(0x60ff80))
    by = 3 if fr else 9
    arm.rect(18, by + 4, 21, 16, Gm)
    arm.ell(21, by + 2, 3.5, 3.5, rgb(0x202028)); arm.px(23, by - 2, rgb(0xffe060)); arm.px(20, by + 1, rgb(0x9090b0))
    return f.flat()


def saw(fr):
    f = Fig(30, 30); l = f.L()
    saw_disc(l, 15, 15, 13.5, rgb(0xd0d0d8), 10, fr * math.pi / 20)
    l.shade(0.25, 0.25)
    h = f.L(); h.ell(15, 15, 3, 3, rgb(0x404050))
    return f.flat()


# ---------------------------------------------------------------- MERMİLER
def pellet(w, c):
    f = Fig(w, w); l = f.L(); l.ell(w / 2, w / 2, w / 2 - 1, w / 2 - 1, c); l.shade(0.4, 0.3)
    return f.flat()


def cutter(fr):
    f = Fig(20, 20); l = f.L()
    pts = [(10, 1.5), (18.5, 17), (10, 12), (1.5, 17)]
    l.poly(rot_pts(pts, 10, 11, fr * math.pi / 2), rgb(0xe8eef8)); l.shade(0.35, 0.3)
    return f.flat()


def rock(w, seed=0):
    f = Fig(w, w); l = f.L(); c = rgb(0x9a6b3c)
    n = 10
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        r = (w / 2 - 1.5) * (0.82 + 0.18 * math.sin(i * 2.7 + seed))
        pts.append((w / 2 + math.cos(a) * r, w / 2 + math.sin(a) * r))
    l.poly(pts, c); l.shade(0.35, 0.35, rim=max(1, w // 12))
    d = f.L()
    if w > 16:
        d.line([(w * .3, w * .4), (w * .45, w * .55), (w * .4, w * .7)], dk(c, 0.45))
        d.line([(w * .6, w * .3), (w * .7, w * .45)], dk(c, 0.45))
    return f.flat()


def bolt(fr):
    f = Fig(26, 12); l = f.L()
    ys = [6, 2, 9, 3, 9, 4, 6] if fr else [6, 9, 3, 9, 2, 8, 6]
    pts = [(1 + i * 4, ys[i]) for i in range(7)]
    l.line(pts, rgb(0xfff35c), 3); l.line(pts, rgb(0xffffff), 1)
    return f.flat()


def ice_shard():
    f = Fig(20, 12); l = f.L()
    l.poly([(1, 6), (6, 1), (19, 6), (6, 11)], rgb(0xc8f4ff)); l.shade(0.4, 0.3)
    d = f.L(); d.line([(5, 6), (16, 6)], rgb(0xffffff))
    return f.flat()


def fireball(fr):
    f = Fig(16, 16); l = f.L()
    l.ell(9, 8, 6, 6, rgb(0xff3010))
    l.poly([(4, 4 + fr), (1, 8), (4, 12 - fr), (8, 8)], rgb(0xff3010))
    l.ell(9, 8, 4, 4, rgb(0xff8a10)); l.ell(10, 7, 2, 2, rgb(0xffe880))
    return f.flat()


def flame(fr):
    f = Fig(22, 30); l = f.L()
    sway = [0, 2, -2][fr]
    l.poly([(2, 29), (4 + sway, 12), (8, 18), (11 + sway, 1), (14, 16), (18 + sway, 9), (20, 29)], rgb(0xff4a10))
    l.poly([(5, 29), (8 + sway, 17), (11 + sway, 8), (14, 19), (17, 29)], rgb(0xff9a20))
    l.poly([(8, 29), (11 + sway, 17), (14, 29)], rgb(0xffe880))
    return f.flat()


def bomb(fr):
    f = Fig(16, 16); l = f.L()
    l.ell(7, 9, 6, 6, rgb(0x222228)); l.shade(0.45, 0.2)
    l.rect(9, 2, 11, 4, rgb(0x505060))
    s = f.L()
    s.px(12, 1, rgb(0xffe060) if fr else rgb(0xff8020))
    if fr:
        s.px(13, 0, rgb(0xffffff)); s.px(11, 0, rgb(0xffe060))
    return f.flat()


def explosion(fr):
    # beyaz/sarımsı tonlar: oyun tint ile renklendiriyor
    W = 64
    f = Fig(W, W); l = f.L()
    r = [10, 18, 25, 29, 30, 30][fr]
    a = [255, 255, 255, 230, 170, 100][fr]
    outer = (255, 240, 200, a)
    inner = (255, 255, 255, a)
    n = 12
    pts = []
    for i in range(n * 2):
        ang = math.pi * i / n + fr * 0.2
        rr = r if i % 2 == 0 else r * 0.7
        pts.append((32 + math.cos(ang) * rr, 32 + math.sin(ang) * rr))
    l.poly(pts, outer)
    if fr < 5:
        l.ell(32, 32, r * 0.55, r * 0.55, inner)
    if fr >= 3:
        hole = L(W, W); hole.ell(32, 32, r * (0.25 + 0.15 * (fr - 3)), r * (0.25 + 0.15 * (fr - 3)), (0, 0, 0, 255))
        P = l.im.load(); Q = hole.im.load()
        for y in range(W):
            for x in range(W):
                if Q[x, y][3]:
                    P[x, y] = (0, 0, 0, 0)
    return f.flat(line=False)


def spark():
    f = Fig(8, 8); l = f.L()
    l.rect(3, 0, 4, 7, EW); l.rect(0, 3, 7, 4, EW); l.rect(2, 2, 5, 5, EW)
    return f.flat(line=False)


def missile(fr):
    f = Fig(20, 12); l = f.L(); e = f.L()
    e.poly([(5, 4), (5, 8), (0 if fr else 2, 6)], rgb(0xffc040))
    l.rect(5, 4, 15, 8, rgb(0xff3060)); l.poly([(15, 4), (19, 6), (15, 8)], rgb(0xe8e8f0))
    l.poly([(5, 2), (9, 4), (5, 4)], rgb(0xa02040)); l.poly([(5, 10), (9, 8), (5, 8)], rgb(0xa02040))
    l.shade(0.3, 0.3)
    return f.flat()


# ---------------------------------------------------------------- NESNELER
def platform():
    f = Fig(96, 16); l = f.L(); c = rgb(0xc49a3c)
    l.rect(1, 1, 94, 13, c); l.shade(0.35, 0.35, rim=2)
    d = f.L()
    for x in range(6, 92, 14):
        d.rect(x, 6, x + 1, 7, dk(c, 0.5))
    for x in range(12, 90, 14):
        d.line([(x, 3), (x + 6, 11)], dk(c, 0.25))
    return f.flat()


def door():
    f = Fig(32, 32); l = f.L(); c = rgb(0x5560a0)
    l.rect(0, 0, 31, 31, dk(c, 0.4))
    for y in range(2, 30, 6):
        l.rect(2, y, 29, y + 4, c); l.rect(2, y, 29, y, lt(c, 0.4)); l.rect(2, y + 4, 29, y + 4, dk(c, 0.3))
    l.rect(14, 12, 17, 19, rgb(0xffd040))
    return f.flat(line=False)


def breakable():
    f = Fig(32, 32); l = f.L(); c = rgb(0xa07850)
    l.rect(0, 0, 31, 31, dk(c, 0.45))
    for row, y in enumerate(range(0, 32, 8)):
        off = 8 if row % 2 else 0
        for x in range(-off, 32, 16):
            l.rect(max(0, x + 1), y + 1, min(31, x + 14), y + 6, c)
            l.rect(max(0, x + 1), y + 1, min(31, x + 14), y + 1, lt(c, 0.3))
    d = f.L()
    d.line([(9, 3), (14, 12), (11, 19), (17, 27)], dk(c, 0.6)); d.line([(14, 12), (22, 15)], dk(c, 0.6))
    return f.flat(line=False)


def checkpoint(fr):
    f = Fig(8, 32); l = f.L()
    l.rect(2, 6, 5, 31, rgb(0x707080))
    l.ell(4, 4, 3.5, 3.5, rgb(0x40ff90) if fr else rgb(0x1a8a4a))
    return f.flat(line=False)


# ---------------------------------------------------------------- TOPLANABİLİRLER
def capsule(w, c, fr):
    f = Fig(w, w); l = f.L(); d = f.L()
    m = 1
    l.rect(m + 1, w * 0.25, w - m - 2, w * 0.75, c)
    l.rect(m + 1, w * 0.25, w * 0.5 - 1, w * 0.75, lt(c, 0.5))
    l.shade(0.25, 0.3)
    if fr:
        d.px(w * 0.3, w * 0.35, EW)
    return f.flat()


def energy(w, c, fr):
    f = Fig(w, w); l = f.L()
    h = w / 2 - 1
    l.poly([(w / 2, 1), (w - 1.5, w / 2), (w / 2, w - 1.5), (1.5, w / 2)], c); l.shade(0.4, 0.3)
    if fr:
        d = f.L(); d.px(w / 2 - 1, w / 2 - 2, EW)
    return f.flat()


def oneup(fr):
    pf = player_frame(0)
    im = Image.new('RGBA', (22, 22), (0, 0, 0, 0))
    head = pf.resize((22, 22), Image.NEAREST)
    im.alpha_composite(head)
    P = im.load()
    G = (106, 255, 106, 255) if fr else (60, 200, 80, 255)
    for x in range(3, 19):
        for y in (14, 15):
            if P[x, y][3] and P[x, y][:3] != (18, 12, 24):
                P[x, y] = G
    return im


# ---------------------------------------------------------------- ZEMİN KAROLARI
STAGE_STYLE = {
    'kesici': 'metal', 'tas': 'stone', 'elektrik': 'circuit', 'buz': 'snow',
    'ates': 'volcano', 'bomba': 'concrete', 'doktor': 'tech'
}


def tileset(theme, style):
    S = 32
    im = Image.new('RGBA', (S * 8, S), (0, 0, 0, 0))
    solid = rgb(theme['solid']); acc = rgb(theme['accent'])
    dark, light = dk(solid, 0.45), lt(solid, 0.3)

    def tile(i):
        return L(S, S), i

    out = []
    # 0 zemin
    t = L(S, S)
    t.rect(0, 0, 31, 31, solid)
    if style == 'metal':
        t.rect(0, 0, 31, 1, light); t.rect(0, 30, 31, 31, dark); t.rect(30, 0, 31, 31, dark); t.rect(0, 0, 1, 31, light)
        for x, y in ((4, 4), (26, 4), (4, 26), (26, 26)):
            t.rect(x, y, x + 1, y + 1, dark); t.px(x, y, light)
        t.rect(4, 15, 27, 16, dark)
    elif style == 'stone':
        t.rect(0, 0, 31, 31, dark)
        for (x0, y0, x1, y1) in ((1, 1, 18, 9), (20, 1, 30, 9), (1, 11, 9, 20), (11, 11, 30, 20), (1, 22, 22, 30), (24, 22, 30, 30)):
            t.rect(x0, y0, x1, y1, solid); t.rect(x0, y0, x1, y0, light)
    elif style == 'circuit':
        t.rect(0, 0, 31, 1, light); t.rect(0, 30, 31, 31, dark)
        t.line([(4, 6), (12, 6), (12, 16), (24, 16)], acc); t.line([(6, 26), (6, 20), (18, 20), (18, 26)], acc)
        for x, y in ((24, 16), (4, 6), (18, 26)):
            t.rect(x - 1, y - 1, x + 1, y + 1, lt(acc, 0.4))
    elif style == 'snow':
        t.rect(0, 0, 31, 31, solid)
        t.rect(0, 10, 31, 10, dark); t.rect(0, 21, 31, 21, dark); t.rect(15, 11, 15, 20, dark); t.rect(7, 0, 7, 9, dark); t.rect(23, 22, 23, 31, dark)
        t.rect(0, 0, 31, 4, rgb(0xf4fbff)); t.rect(3, 5, 8, 6, rgb(0xf4fbff)); t.rect(19, 5, 26, 6, rgb(0xf4fbff))
    elif style == 'volcano':
        t.rect(0, 0, 31, 31, dark)
        for (cx, cy, r) in ((8, 8, 7), (24, 10, 6), (12, 24, 7), (27, 26, 5)):
            t.ell(cx, cy, r, r * 0.8, solid)
        t.line([(3, 16), (10, 17), (18, 15), (26, 18)], rgb(0xff6a10))
    elif style == 'concrete':
        t.rect(0, 0, 31, 1, light); t.rect(0, 30, 31, 31, dark)
        for x in range(-8, 32, 8):
            t.poly([(x, 31), (x + 4, 31), (x + 10, 25), (x + 6, 25)], rgb(0xe0b020))
        t.rect(0, 24, 31, 24, dark)
        for (x, y) in ((6, 8), (20, 12), (12, 16)):
            t.px(x, y, dark)
    elif style == 'tech':
        t.rect(0, 0, 31, 31, dark)
        t.rect(2, 2, 29, 29, solid); t.rect(2, 2, 29, 3, light)
        t.rect(8, 10, 23, 21, dk(solid, 0.25)); t.rect(10, 14, 21, 17, acc)
    im.alpha_composite(t.im, (0, 0))
    # 1 buz
    t = L(S, S)
    t.rect(0, 0, 31, 31, rgb(0x5fb8e0)); t.rect(1, 1, 30, 30, rgb(0xbfefff))
    t.line([(4, 8), (12, 4)], rgb(0xffffff), 2); t.line([(16, 22), (26, 16)], rgb(0xffffff), 2)
    t.rect(1, 29, 30, 30, rgb(0x8fd0ee))
    im.alpha_composite(t.im, (S, 0))
    # 2-3 bantlar
    for idx, dr in ((2, -1), (3, 1)):
        t = L(S, S)
        t.rect(0, 0, 31, 31, rgb(0x303038)); t.rect(0, 0, 31, 10, rgb(0x58586a)); t.rect(0, 0, 31, 0, rgb(0x8888a0))
        for k in range(3):
            cx = 3 + k * 10
            if dr > 0:
                t.poly([(cx, 2), (cx + 6, 5), (cx, 8)], rgb(0xffd23a))
            else:
                t.poly([(cx + 6, 2), (cx, 5), (cx + 6, 8)], rgb(0xffd23a))
        for x in (6, 16, 26):
            t.ell(x, 21, 4, 4, rgb(0x6a6a7a)); t.px(x, 21, rgb(0x202028))
        im.alpha_composite(t.im, (idx * S, 0))
    # 4 tek yönlü platform
    t = L(S, S)
    t.rect(0, 0, 31, 9, acc); t.rect(0, 0, 31, 1, lt(acc, 0.4)); t.rect(0, 8, 31, 9, dk(acc, 0.4))
    t.rect(3, 4, 4, 5, dk(acc, 0.5)); t.rect(27, 4, 28, 5, dk(acc, 0.5))
    im.alpha_composite(t.im, (4 * S, 0))
    # 5 merdiven
    t = L(S, S)
    lc = rgb(0xd8c070)
    t.rect(6, 0, 9, 31, lc); t.rect(22, 0, 25, 31, lc); t.rect(6, 0, 6, 31, lt(lc, 0.4)); t.rect(9, 0, 9, 31, dk(lc, 0.35))
    t.rect(22, 0, 22, 31, lt(lc, 0.4)); t.rect(25, 0, 25, 31, dk(lc, 0.35))
    for y in range(3, 32, 8):
        t.rect(10, y, 21, y + 2, lc); t.rect(10, y + 2, 21, y + 2, dk(lc, 0.35))
    im.alpha_composite(t.im, (5 * S, 0))
    # 6 diken
    t = L(S, S)
    for k in range(4):
        x = k * 8
        t.poly([(x, 31), (x + 4, 12), (x + 8, 31)], rgb(0xd8d8e4))
        t.poly([(x + 4, 12), (x + 8, 31), (x + 5, 31)], rgb(0x8888a0))
    t.rect(0, 28, 31, 31, rgb(0x606070))
    im.alpha_composite(t.im, (6 * S, 0))
    # 7 lav
    t = L(S, S)
    t.rect(0, 0, 31, 31, rgb(0xc02000)); t.rect(0, 5, 31, 31, rgb(0xff6a10))
    for x in range(0, 32, 8):
        t.ell(x + 4, 5, 4, 2.5, rgb(0xff6a10))
    t.rect(3, 12, 10, 13, rgb(0xffd040)); t.rect(18, 19, 27, 20, rgb(0xffd040)); t.rect(8, 25, 13, 26, rgb(0xffe880))
    im.alpha_composite(t.im, (7 * S, 0))
    return im
