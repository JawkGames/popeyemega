# Oyuncu, Kabasakal bossları ve Doktor. Hepsi sağa bakar (oyun flipX ile çevirir).
from px import *

WHITE = rgb(0xf4f4f4)
GRAY = rgb(0xb4bac4)
DGRAY = rgb(0x5a6070)
BLACK = rgb(0x101018)
SKIN = rgb(0xf0b088)
EYEW = rgb(0xffffff)

# ---------------------------------------------------------------- OYUNCU
# Kareler: 0 dur, 1-3 koş, 4 zıpla, 5 tırman, 6 ateş
PLAYER_POSES = {'idle': [0], 'run': [1, 2, 3, 2], 'jump': [4], 'climb': [5], 'shoot': [6], 'runShoot': [1, 2, 3, 2]}


def player_frame(pose):
    W = H = 28
    f = Fig(W, H)
    feet = f.L()
    body = f.L()
    arm = f.L()
    face = f.L()
    by = 14 if pose != 4 else 12
    # ayaklar
    fp = {0: [(8, 24), (17, 24)], 1: [(5, 23), (19, 24)], 2: [(10, 24), (15, 24)], 3: [(7, 24), (19, 22)],
          4: [(6, 21), (18, 22)], 5: [(9, 24), (16, 22)], 6: [(8, 24), (17, 24)]}[pose]
    for (x, y) in fp:
        feet.ell(x + 2, y + 1, 3.2, 2.2, DGRAY)
    feet.shade(0.3, 0.3)
    # gövde: yuvarlak beyaz
    body.ell(14, by, 10.5, 10, WHITE)
    body.shade(0.0, 0.22)
    # karın parlaması
    body.ell(10, by - 4, 3, 2, rgb(0xffffff))
    if pose == 5:
        # tırmanma: arkadan görünüm, iki el yukarıda
        arm.ell(6, by - 9, 2.5, 2.5, GRAY)
        arm.ell(22, by - 9, 2.5, 2.5, GRAY)
        arm.rect(13, by - 6, 15, by + 4, rgb(0xd8dce4))
        return f.flat()
    # kol / top
    if pose in (6, 4):
        arm.rect(19, by - 1, 25, by + 3, GRAY)
        arm.ell(25, by + 1, 2.6, 2.6, DGRAY)
        arm.px(26, by + 1, BLACK)
    else:
        arm.ell(21 if pose != 1 else 20, by + 4, 3, 3, GRAY)
    arm.shade(0.3, 0.3)
    # gözler
    ey = by - 5
    for ex in (14, 19):
        face.rect(ex, ey, ex + 2, ey + 4, BLACK)
        face.px(ex + 1, ey + 1, EYEW)
    if pose == 4:
        face.rect(16, by + 3, 18, by + 4, BLACK)  # ağız açık
    return f.flat()


def player_sheet():
    return sheet([player_frame(i) for i in range(7)])


# ---------------------------------------------------------------- KABASAKAL ŞABLONU
# Kareler: 0 dur, 1 yürü, 2 zıpla, 3 saldır
BOSS_POSES = {'idle': [0], 'move': [0, 1], 'jump': [2], 'attack': [3]}


def brute(W, H, shirt, beard, pants, pose, hat=None, skin=SKIN, extra=None, beardlen=1.0):
    """İri, sakallı kabadayı. W,H çerçeve; tüm ölçüler orana göre."""
    f = Fig(W, H)
    back = f.L()
    legs = f.L()
    torso = f.L()
    armb = f.L()
    head = f.L()
    bd = f.L()
    armf = f.L()
    top = f.L()
    sx = W / 40.0
    sy = H / 44.0
    X = lambda v: round(v * sx)
    Y = lambda v: round(v * sy)
    lift = Y(2) if pose == 2 else 0
    # bacaklar
    step = {0: (0, 0), 1: (-3, 2), 2: (-2, -2), 3: (-2, 1)}[pose]
    for i, lx in enumerate((12, 23)):
        dx = step[0] if i == 0 else -step[0]
        legs.rect(X(lx + dx), Y(32) - lift, X(lx + dx + 6), Y(40) - lift - (step[1] if i == 1 else 0), pants)
        legs.rect(X(lx + dx - 1), Y(39) - lift - (step[1] if i == 1 else 0), X(lx + dx + 7), Y(42) - lift - (step[1] if i == 1 else 0), BLACK)
    legs.shade(0.25, 0.3)
    # gövde: geniş göğüs, iri göbek
    torso.poly([(X(8), Y(16) - lift), (X(32), Y(16) - lift), (X(34), Y(26) - lift), (X(30), Y(34) - lift),
                (X(10), Y(34) - lift), (X(6), Y(26) - lift)], shirt)
    torso.ell(X(21), Y(28) - lift, X(11), Y(7), shirt)
    torso.rect(X(9), Y(31) - lift, X(31), Y(33) - lift, dk(pants, 0.2))  # kemer
    torso.rect(X(19), Y(31) - lift, X(22), Y(33) - lift, rgb(0xe8c040))  # toka
    torso.shade(0.3, 0.3, rim=2)
    # arka kol
    if pose == 2:
        armb.rect(X(4), Y(6) - lift, X(9), Y(20) - lift, skin)
        armb.ell(X(6), Y(6) - lift, X(4), Y(4), dk(skin, 0.15))
    else:
        armb.rect(X(3), Y(17) - lift, X(9), Y(28) - lift, skin)
        armb.ell(X(5), Y(30) - lift, X(4.5), Y(4), dk(skin, 0.15))
    armb.shade(0.2, 0.3)
    # kafa
    hy = Y(9) - lift
    head.ell(X(21), hy, X(8.5), Y(8), skin)
    head.ell(X(29), hy + Y(1), X(3), Y(2.6), mix(skin, (255, 120, 120), 0.35))  # iri burun
    head.shade(0.25, 0.25)
    # sakal: kabasakal = kocaman sakal
    bl = beardlen
    bd.poly([(X(12), hy), (X(14), hy + Y(5)), (X(30), hy + Y(4)), (X(31), hy + Y(8 * bl)),
             (X(26), hy + Y(13 * bl)), (X(18), hy + Y(14 * bl)), (X(12), hy + Y(10 * bl))], beard)
    bd.ell(X(14), hy - Y(1), X(3), Y(4), beard)  # favori
    bd.shade(0.18, 0.3)
    bd.rect(X(22), hy + Y(6), X(27), hy + Y(6), dk(beard, 0.5))  # ağız
    # göz + öfkeli kaş
    ex, ey = X(24), hy - Y(2)
    head_eye = f.L()
    head_eye.rect(ex, ey, ex + max(1, X(2)), ey + max(2, Y(2.5)), BLACK)
    head_eye.line([(ex - X(2), ey - Y(3)), (ex + X(4), ey - Y(1))], dk(beard, 0.1), max(1, round(sx * 1.6)))
    # şapka / başlık
    if hat:
        hat(top, X, Y, hy, lift)
    # ön kol
    if pose == 3:
        armf.rect(X(26), Y(18) - lift, X(36), Y(24) - lift, skin)
        armf.ell(X(36), Y(21) - lift, X(3.8), Y(4), dk(skin, 0.1))
    elif pose == 2:
        armf.rect(X(31), Y(5) - lift, X(36), Y(19) - lift, skin)
        armf.ell(X(34), Y(5) - lift, X(4), Y(4), dk(skin, 0.1))
    else:
        sw = 1 if pose == 1 else 0
        armf.rect(X(30 + sw), Y(17) - lift, X(36 + sw), Y(28) - lift, skin)
        armf.ell(X(34 + sw), Y(30) - lift, X(4.5), Y(4), dk(skin, 0.1))
    armf.rect(X(30), Y(17) - lift, X(35), Y(19) - lift, shirt)  # kolluk
    armf.shade(0.2, 0.3)
    if extra:
        extra(f, X, Y, hy, lift, pose)
    return f.flat()


def saw_disc(l, cx, cy, r, c, teeth=8, rot=0.0):
    pts = []
    for i in range(teeth * 2):
        a = rot + math.pi * i / teeth
        rr = r if i % 2 == 0 else r * 0.72
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    l.poly(pts, c)
    l.ell(cx, cy, r * 0.28, r * 0.28, dk(c, 0.45))


# --- her boss için başlık / aksesuar
def hat_kesici(l, X, Y, hy, lift):
    saw_disc(l, X(21), hy - Y(6), X(5.5), rgb(0xe4e8f0), 8)
    l.rect(X(12), hy - Y(6), X(30), hy - Y(3), rgb(0x8a929e))
    l.rect(X(11), hy - Y(4), X(32), hy - Y(2), rgb(0x6a7280))
    l.shade(0.3, 0.3)


def ex_kesici(f, X, Y, hy, lift, pose):
    l = f.L()
    if pose == 3:
        saw_disc(l, X(37), Y(14) - lift, X(3.5), rgb(0xe4e8f0), 6, 0.3)


def hat_tas(l, X, Y, hy, lift):
    # taş kask
    l.poly([(X(12), hy - Y(3)), (X(15), hy - Y(9)), (X(27), hy - Y(9)), (X(31), hy - Y(3))], rgb(0x9a8a78))
    l.rect(X(11), hy - Y(4), X(31), hy - Y(2), rgb(0x7a6a58))
    l.shade(0.3, 0.3)
    l.px(X(18), hy - Y(6), rgb(0x5a4a3a)); l.px(X(24), hy - Y(7), rgb(0x5a4a3a))


def ex_tas(f, X, Y, hy, lift, pose):
    l = f.L()
    # kaya omuzluklar
    l.ell(X(8), Y(17) - lift, X(5), Y(3.5), rgb(0x8a7a68))
    l.ell(X(32), Y(17) - lift, X(5), Y(3.5), rgb(0x8a7a68))
    l.shade(0.3, 0.35)


def hat_elektrik(l, X, Y, hy, lift):
    l.rect(X(12), hy - Y(6), X(30), hy - Y(3), rgb(0x303040))
    l.rect(X(20), hy - Y(8), X(21), hy - Y(6), rgb(0x9090a0))
    l.ell(X(20.5), hy - Y(7.6), X(2), Y(1.8), rgb(0xfff080))
    l.shade(0.3, 0.3)


def ex_elektrik(f, X, Y, hy, lift, pose):
    l = f.L()
    # göğüste şimşek amblemi
    l.poly([(X(22), Y(18) - lift), (X(18), Y(25) - lift), (X(21), Y(25) - lift), (X(19), Y(31) - lift),
            (X(25), Y(23) - lift), (X(22), Y(23) - lift), (X(24), Y(18) - lift)], rgb(0x202028))
    if pose in (2, 3):
        s = f.L()
        s.line([(X(36), Y(12) - lift), (X(39), Y(9) - lift), (X(37), Y(7) - lift)], rgb(0xfff8a0), 1)


def hat_buz(l, X, Y, hy, lift):
    # kürk kenarlı kapüşon
    l.ell(X(20), hy - Y(1), X(11), Y(10), rgb(0x5ab0e0))
    l.shade(0.3, 0.3)
    inner = L(l.w, l.h)
    inner.ell(X(22), hy + Y(1), X(8.5), Y(7.5), (0, 0, 0, 255))
    # kapüşonun içini boşalt (yüz görünsün)
    P = l.im.load(); Q = inner.im.load()
    for y in range(l.h):
        for x in range(l.w):
            if Q[x, y][3]:
                P[x, y] = (0, 0, 0, 0)
    ring = L(l.w, l.h)
    for a in range(0, 360, 12):
        r = math.radians(a)
        x = X(22) + math.cos(r) * X(9); y = hy + Y(1) + math.sin(r) * Y(8)
        if y < hy + Y(4):
            ring.ell(x, y, 1.4, 1.4, rgb(0xf4fbff))
    l.on(ring)


def ex_buz(f, X, Y, hy, lift, pose):
    l = f.L()
    for i, x in enumerate((16, 20, 24, 28)):
        l.poly([(X(x), hy + Y(12)), (X(x + 2), hy + Y(12)), (X(x + 1), hy + Y(15 + (i % 2) * 2))], rgb(0xd8f6ff))


def hat_ates(l, X, Y, hy, lift):
    cols = [rgb(0xff3010), rgb(0xff8a10), rgb(0xffe050)]
    for i, (cx, hh) in enumerate([(14, 5), (18, 8), (22, 6), (26, 8), (29, 4)]):
        l.poly([(X(cx - 3), hy - Y(4)), (X(cx), hy - Y(4 + hh)), (X(cx + 3), hy - Y(4))], cols[0])
        l.poly([(X(cx - 1.6), hy - Y(4)), (X(cx), hy - Y(4 + hh * 0.6)), (X(cx + 1.6), hy - Y(4))], cols[1])
    l.rect(X(16), hy - Y(6), X(26), hy - Y(4), cols[2])


def hat_bomba(l, X, Y, hy, lift):
    l.ell(X(20), hy - Y(5), X(10), Y(6), rgb(0x2a2a34))
    l.rect(X(10), hy - Y(3), X(31), hy - Y(1), rgb(0x2a2a34))
    l.shade(0.35, 0.3)
    l.line([(X(28), hy - Y(8)), (X(32), hy - Y(9)), (X(34), hy - Y(7))], rgb(0xc09050), max(1, X(1)))
    l.ell(X(35), hy - Y(7), X(1.8), Y(1.8), rgb(0xffe060))
    l.px(X(35), hy - Y(7), rgb(0xffffff))


def ex_bomba(f, X, Y, hy, lift, pose):
    l = f.L()
    for x in (11, 16, 26):
        l.ell(X(x), Y(32) - lift, X(2.4), Y(2.4), rgb(0x202028))
        l.px(X(x) - 1, Y(31) - lift, rgb(0x8080a0))
    if pose == 3:
        l.ell(X(37), Y(15) - lift, X(3.5), Y(3.5), rgb(0x202028))
        l.px(X(36), Y(13) - lift, rgb(0x9090b0))
        l.px(X(38), Y(10) - lift, rgb(0xffe060))


BOSS_DEFS = {
    'boss_kesici':   dict(W=40, H=44, shirt=rgb(0xb8c0cc), beard=rgb(0x2a2a2a), pants=rgb(0x3a4a6a), hat=hat_kesici, extra=ex_kesici),
    'boss_tas':      dict(W=52, H=52, shirt=rgb(0x8b5a2b), beard=rgb(0x3a2410), pants=rgb(0x4a3a2a), hat=hat_tas, extra=ex_tas, beardlen=1.15),
    'boss_elektrik': dict(W=40, H=44, shirt=rgb(0xffe12e), beard=rgb(0x2a1a10), pants=rgb(0x30304a), hat=hat_elektrik, extra=ex_elektrik),
    'boss_buz':      dict(W=40, H=44, shirt=rgb(0x9fe6ff), beard=rgb(0xe8f6ff), pants=rgb(0x2a5a8a), hat=hat_buz, extra=ex_buz, skin=rgb(0xf4c4a8)),
    'boss_ates':     dict(W=42, H=46, shirt=rgb(0xff5a1e), beard=rgb(0x8a1a08), pants=rgb(0x3a1a10), hat=hat_ates),
    'boss_bomba':    dict(W=44, H=46, shirt=rgb(0x50505c), beard=rgb(0x141414), pants=rgb(0x2a2a30), hat=hat_bomba, extra=ex_bomba, beardlen=1.2),
}


def boss_sheet(key):
    d = dict(BOSS_DEFS[key])
    W, H = d.pop('W'), d.pop('H')
    return sheet([brute(W, H, pose=p, **d) for p in range(4)])


# ---------------------------------------------------------------- DOKTOR
COAT = rgb(0xf0f0f4)
HAIR = rgb(0xe8e8f0)


def doktor_face(l, cx, cy, s=1.0):
    l.ell(cx, cy, 5 * s, 5.5 * s, SKIN)
    # dağınık beyaz saç
    for a in range(-150, -20, 22):
        r = math.radians(a)
        l.ell(cx - 2 * s + math.cos(r) * 5.5 * s, cy - 1 * s + math.sin(r) * 5 * s, 2.2 * s, 2.2 * s, HAIR)
    # gözlük
    l.rect(cx - 1 * s, cy - 1.5 * s, cx + 4.5 * s, cy + 0.5 * s, rgb(0x303040))
    l.rect(cx, cy - 1 * s, cx + 1 * s, cy, rgb(0x9fefff))
    l.rect(cx + 2.5 * s, cy - 1 * s, cx + 3.5 * s, cy, rgb(0x9fefff))
    # bıyık
    l.rect(cx, cy + 2 * s, cx + 4 * s, cy + 2.6 * s, HAIR)


def doktor_machine(frame):
    W, H = 112, 80
    f = Fig(W, H)
    legs = f.L(); hull = f.L(); dome = f.L(); deco = f.L()
    P1, P2, P3 = rgb(0x7a2fd0), rgb(0x4a1a8a), rgb(0xc08aff)
    # bacaklar (iki adım karesi)
    off = 3 if frame else 0
    for i, lx in enumerate((22, 76)):
        o = off if i == 0 else -off
        legs.rect(lx - 6, 50 + (o > 0) * 2, lx + 6, 70, P2)
        legs.rect(lx - 11 + o, 70, lx + 11 + o, 77, rgb(0x2a2a3a))
        legs.rect(lx - 3, 56, lx + 3, 60, P3)
    legs.shade(0.25, 0.3)
    # gövde
    hull.poly([(8, 34), (24, 22), (90, 22), (106, 34), (102, 54), (12, 54)], P1)
    hull.shade(0.3, 0.32, rim=2)
    # top namlusu (sağa)
    deco.rect(90, 38, 109, 46, rgb(0x404050))
    deco.rect(104, 36, 110, 48, rgb(0x2a2a36))
    deco.shade(0.3, 0.3)
    # ışıklar
    for i, x in enumerate(range(22, 92, 10)):
        on = (i + frame) % 2 == 0
        deco.rect(x, 46, x + 4, 49, rgb(0xff4060) if on else rgb(0x601830))
    # kurukafa amblemi yerine özgün "D" plakası
    deco.rect(48, 28, 64, 42, rgb(0x2a1050))
    deco.rect(51, 31, 53, 39, P3); deco.rect(53, 31, 58, 32, P3); deco.rect(53, 38, 58, 39, P3); deco.rect(59, 33, 60, 37, P3)
    # cam kubbe + doktor
    dome.ell(56, 18, 17, 14, rgb(0x6a4aa0))
    doc = L(W, H)
    doc.rect(48, 22, 66, 30, COAT)
    doktor_face(doc, 57, 15, 1.3)
    dome.on(doc)
    glass = L(W, H)
    glass.ell(56, 18, 15, 12, (180, 230, 255, 90))
    glass.ell(49, 11, 3, 2, (255, 255, 255, 200))
    dome.on(glass)
    return f.flat()


def doktor_capsule(frame):
    W = H = 56
    f = Fig(W, H)
    pod = f.L(); doc = f.L(); gl = f.L(); fl = f.L()
    # alt itici alevi
    h = 8 if frame else 5
    fl.poly([(22, 46), (34, 46), (28, 46 + h)], rgb(0xffa030))
    fl.poly([(25, 46), (31, 46), (28, 44 + h)], rgb(0xfff080))
    pod.ell(28, 30, 22, 16, rgb(0xb05cff))
    pod.rect(10, 38, 46, 44, rgb(0x6a2aa0))
    pod.shade(0.3, 0.32, rim=2)
    pod.rect(14, 40, 18, 42, rgb(0xff4060) if frame else rgb(0x601830))
    pod.rect(38, 40, 42, 42, rgb(0x601830) if frame else rgb(0xff4060))
    doc.rect(21, 26, 35, 34, COAT)
    doc.rect(27, 26, 29, 34, rgb(0xb02040))  # kravat
    doktor_face(doc, 28, 19, 1.25)
    gl.ell(28, 20, 15, 13, (190, 235, 255, 70))
    gl.ell(21, 13, 3, 2, (255, 255, 255, 210))
    return f.flat()
