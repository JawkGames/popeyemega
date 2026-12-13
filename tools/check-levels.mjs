// Bölüm kontrol aracı:  npm run check-levels
// - Her ekran 20x12 mi, bilinmeyen karakter var mı
// - P (oyuncu), D (kapı), X (boss) var mı
// - Yaklaşık "oynanabilirlik" testi: oyuncu başlangıçtan kapıya ulaşabiliyor mu?
//   (zıplama ~3 karo yukarı, ~3-4 karo ileri varsayılır; özel güç kullanılmaz, yatay güvertede beklenebilir)
import { LEVELS } from '../src/levels/index.js';
import { parseLevel } from '../src/systems/LevelBuilder.js';
import { TILE, PHYS, PLAYER, SCREEN_COLS, SCREEN_ROWS } from '../src/config/game.js';

const KNOWN = new Set('.#=<>-H^~BRIMVNZFCDPXwfjJtbshe+E1kyugoYKapcSGLrl'.split(''));
let failed = false;
var lastFar = 0;

for (const [id, def] of Object.entries(LEVELS)) {
    const errs = [];
    for (const [name, scr] of Object.entries(def.screens)) {
        if (scr.length !== SCREEN_ROWS) errs.push(`ekran ${name}: ${scr.length} satır (olması gereken ${SCREEN_ROWS})`);
        scr.forEach((row, i) => {
            if (row.length !== SCREEN_COLS) errs.push(`ekran ${name} satır ${i}: ${row.length} karakter`);
            for (const ch of row) if (!KNOWN.has(ch)) errs.push(`ekran ${name} satır ${i}: bilinmeyen karakter "${ch}"`);
        });
    }
    const lv = parseLevel(def);
    const o = lv.objects;
    if (!o.player) errs.push('P yok');
    if (!o.boss) errs.push('X yok');
    if (!o.doors.length) errs.push('D yok');

    if (!errs.length) {
        if (def.sections && def.sections.length !== o.checkpoints.length + 1) errs.push('Etap sayısı kontrol noktalarıyla uyuşmuyor');
        if (!reachable(lv, o.player)) errs.push('Başlangıçtan boss kapısına yol bulunamadı (yaklaşık test)');
        // v1.3.5: hareketli güverte (M, N) ve yanıp sönen blok (Y) olmadan, en çok 3 karo
        // ileri sıçramayla da geçilebilmeli (uzun boşluğa sabit basamak konur).
        else if (!reachable(lv, o.player, true)) errs.push('Yanıp sönen bloklar olmadan geçilemeyen uzun boşluk var' + (process.env.DEBUG_GAPS ? ` (en uzak x=${lastFar}, ekran ${Math.floor(lastFar / 20)})` : ''));
        // v1.3.6: diken sırasının içinde zeminle aynı hizadaki tek karo sütun 3D'de dikenlerin arkasında kalır, görünmez.
        for (let y = 1; y < lv.rows; y++) for (let x = 1; x < lv.cols - 1; x++) {
            const g = lv.grid;
            if ('#=<>BRISGL'.includes(g[y][x]) && g[y][x - 1] === '^' && g[y][x + 1] === '^' && !'#=<>BRISGL'.includes(g[y - 1][x]))
                errs.push(`Diken içinde görünmeyen sütun (${x}, ${y}): üstüne bir karo daha koy`);
        }
        for (const cp of o.checkpoints) {
            if (!'#=<>'.includes(lv.grid[cp.y + 1]?.[cp.x]) || !reachable(lv, cp)) {
                errs.push(`Güvensiz veya çıkışsız kontrol noktası (${cp.x}, ${cp.y})`);
            }
        }
        for (const guard of o.enemies.filter(e => e.type === 'guard')) {
            const { x, y } = guard;
            if (x >= o.doors[0].x || lv.grid[y - 1][x] !== '.' || !'#='.includes(lv.grid[y + 1][x])) {
                errs.push('Kapı muhafızının duracağı alanı kontrol et');
            }
        }
    }
    if (errs.length) { failed = true; console.log(`✗ ${id}`); errs.forEach((e) => console.log('   - ' + e)); }
    else console.log(`✓ ${id}  (${def.layout.flat().filter(Boolean).length} ekran, ${o.checkpoints.length} kontrol noktası, ${o.enemies.length} düşman)`);
}
process.exit(failed ? 1 : 0);


function reachable(lv, origin, strict = false) {
    const g = lv.grid;
    const W = lv.cols, Hh = lv.rows;
    const at = (x, y) => (x < 0 || x >= W ? '#' : y < 0 ? '#' : y >= Hh ? 'pit' : g[y][x]);
    const solid = (c) => '#=<>BRISGL'.includes(c);
    const free = (c) => !solid(c) && !['^', '~', 'pit'].includes(c);
    const ground = (c) => solid(c) || c === '-' || c === 'H';
    // İki karoluk güverte iki uç arasında oyuncuyu taşır. Yalnızca açık
    // koridorlarda ve gerçek dönüş noktalarında binip inmeyi varsay.
    // Yatay güverteler (M, N) aynı yolu izler. Dikey asansör (V) alt ve üst
    // duraklar arasında taşır. Düşen platform (K) ve yanıp sönen blok (Y)
    // kısa süre basılabilir: zıplama için zemin sayılır.
    const ferries = new Map();
    for (const p of lv.objects.platforms.filter(p => p.axis === 'x')) {
        const y = p.y - 1;
        const ends = [p.x - 3, p.x - 2, p.x + 3, p.x + 4];
        const clear = Array.from({ length: 8 }, (_, i) => p.x - 3 + i)
            .every(x => free(at(x, y)) && free(at(x, y + 1)));
        if (clear) for (const x of ends) ferries.set(x + ',' + y, ends.map(e => [e, y]));
    }
    for (const p of lv.objects.platforms.filter(p => p.axis === 'y')) {
        const cols = [p.x, p.x + 1, p.x + 2];
        const clear = cols.every(x => Array.from({ length: 6 }, (_, i) => p.y - 5 + i).every(y => free(at(x, y))));
        if (!clear) continue;
        const stops = [...cols.map(x => [x, p.y - 1]), ...cols.map(x => [x, p.y - 5])];
        for (const [x, y] of stops) ferries.set(x + ',' + y, stops);
    }
    const brief = new Set();
    for (const d of lv.objects.drops) for (const x of [d.x, d.x + 1]) brief.add(x + ',' + d.y);
    if (!strict) for (const b of lv.objects.blinks) brief.add(b.x + ',' + b.y);
    const support = (x, y) => ground(at(x, y)) || ferries.has(x + ',' + (y - 1)) || brief.has(x + ',' + y);
    const standable = (x, y) => {
        if (!free(at(x, y))) return false;
        if (at(x, y) === 'H') return true;
        return support(x, y + 1);
    };
    const fall = (x, y) => {
        while (y < Hh) {
            if (!free(at(x, y))) return null;
            if (standable(x, y)) return [x, y];
            y++;
        }
        return null;
    };
    const start = fall(origin.x, origin.y);
    if (!start) return false;
    const door = lv.objects.doors[0];
    const seen = new Set([start.join(',')]);
    const q = [start];
    const push = (p) => { if (p && !seen.has(p.join(','))) { seen.add(p.join(',')); q.push(p); } };
    while (q.length) {
        const [x, y] = q.shift();
        if (x === door.x - 1 && y >= door.y && y <= door.y2) return true;
        for (const end of ferries.get(x + ',' + y) || []) push(end);
        // yürü / düş
        for (const dx of [-1, 1]) if (free(at(x + dx, y))) push(fall(x + dx, y));
        // merdiven
        if (at(x, y) === 'H' || at(x, y + 1) === 'H') {
            if (at(x, y) === 'H' && free(at(x, y - 1))) push([x, y - 1]);
            if (at(x, y + 1) === 'H') push([x, y + 1]);
        }
        // Normal sıçramayı 60 Hz'de izle. Duvarın içinden geçme veya havada
        // yön değiştirme gerektiren kestirmeleri kabul etme.
        for (const dir of [-1, 1]) {
            for (const delay of [0, 6, 12, 18]) {
                for (let distance = 1; distance <= 4; distance++) {
                    let feet = (y + 1) * TILE, vy = PLAYER.jump;
                    for (let frame = 1; frame <= 100; frame++) {
                        const cx = (x + .5) * TILE + dir * Math.min(distance * TILE,
                            Math.max(0, frame - delay) * PLAYER.speed / 60);
                        const left = Math.floor((cx - PLAYER.bodyW / 2) / TILE);
                        const right = Math.floor((cx + PLAYER.bodyW / 2 - .01) / TILE);
                        vy = Math.min(PHYS.maxFall, vy + PHYS.gravity / 60);
                        const prev = feet;
                        feet += vy / 60;
                        const bottom = Math.floor(feet / TILE);
                        if (vy > 0 && prev <= bottom * TILE &&
                            [left, right].some(col => support(col, bottom))) {
                            const col = Math.floor(cx / TILE);
                            if (standable(col, bottom - 1)) push([col, bottom - 1]);
                            break;
                        }
                        const top = Math.floor((feet - PLAYER.bodyH) / TILE);
                        if (!free(at(left, top)) || !free(at(right, top)) ||
                            !free(at(left, bottom)) || !free(at(right, bottom))) break;
                    }
                }
            }
        }
    }
    if (process.env.DEBUG_SEEN) {
        const xs = [...seen].map(k => k.split(',').map(Number)).filter(([x]) => x >= +process.env.DEBUG_SEEN);
        console.log(xs.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(p => p.join(',')).join(' '));
    }
    lastFar = Math.max(...[...seen].map((k) => +k.split(',')[0]));
    if (process.env.DEBUG_LEVELS) console.log('   en uzak:', Math.max(...[...seen].map((k) => +k.split(',')[0])));
    return false;
}
