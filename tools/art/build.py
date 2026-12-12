# Tüm 2D görselleri üretir: python3 build.py <cikis_klasoru> <levels_theme_json>
import sys, json, os
from px import *
from chars import *
from misc import *
out = sys.argv[1]; themes = json.load(open(sys.argv[2]))
os.makedirs(out + '/sprites', exist_ok=True); os.makedirs(out + '/tiles', exist_ok=True)
S = {}
def save(key, frames):
    im = sheet(frames) if isinstance(frames, list) else frames
    im.save(f'{out}/sprites/{key}.png'); S[key] = im
save('player', [player_frame(i) for i in range(7)])
for k, d in BOSS_DEFS.items():
    save(k, boss_sheet(k))
save('boss_doktor1', [doktor_machine(0), doktor_machine(1)])
save('boss_doktor2', [doktor_capsule(0), doktor_capsule(1)])
save('enemy_walker', [walker(0), walker(1)]); save('enemy_flyer', [flyer(0), flyer(1)])
save('enemy_turret', [turret(0), turret(1)]); save('enemy_jumper', [jumper(0), jumper(1)])
save('enemy_bomber', [bomber(0), bomber(1)]); save('saw', [saw(i) for i in range(4)])
save('bullet', pellet(9, rgb(0xffffaa))); save('enemy_bullet', pellet(9, rgb(0xff6060)))
save('cutter', [cutter(i) for i in range(4)]); save('rock', rock(32)); save('rock_frag', rock(12, 2))
save('bolt', [bolt(0), bolt(1)]); save('ice_shard', ice_shard()); save('fireball', [fireball(0), fireball(1)])
save('flame', [flame(i) for i in range(3)]); save('bomb', [bomb(0), bomb(1)])
save('explosion', [explosion(i) for i in range(6)]); save('spark', spark()); save('missile', [missile(0), missile(1)])
save('platform', platform()); save('door', door()); save('breakable', breakable()); save('checkpoint', [checkpoint(0), checkpoint(1)])
save('pickup_hp_s', [capsule(12, rgb(0xff4a6a), 0), capsule(12, rgb(0xff4a6a), 1)])
save('pickup_hp_l', [capsule(20, rgb(0xff4a6a), 0), capsule(20, rgb(0xff4a6a), 1)])
save('pickup_en_s', [energy(12, rgb(0x4ad0ff), 0), energy(12, rgb(0x4ad0ff), 1)])
save('pickup_en_l', [energy(20, rgb(0x4ad0ff), 0), energy(20, rgb(0x4ad0ff), 1)])
save('pickup_1up', [oneup(0), oneup(1)])
for sid, th in themes.items():
    tileset(th, STAGE_STYLE[sid]).save(f'{out}/tiles/tiles_{sid}.png')
# önizleme
rows = list(S.values())
W = max(r.size[0] for r in rows) + 8; H = sum(r.size[1] + 4 for r in rows) + 4
pv = Image.new('RGBA', (W, H), (40, 44, 60, 255)); y = 4
for r in rows: pv.alpha_composite(r, (4, y)); y += r.size[1] + 4
pv.resize((W * 3, H * 3), Image.NEAREST).save('gorsel-onizleme.png')
ts = [Image.open(f'{out}/tiles/tiles_{s}.png') for s in themes]
tp = Image.new('RGBA', (256, 34 * len(ts)), (0, 0, 0, 255))
for i, t in enumerate(ts): tp.alpha_composite(t, (0, i * 34))
tp.resize((768, 34 * len(ts) * 3), Image.NEAREST).save('karo-onizleme.png')
print(len(S), 'sprites', len(ts), 'tilesets')
