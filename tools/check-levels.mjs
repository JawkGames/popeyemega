// Bölüm kontrol aracı:  npm run check-levels
// - Her ekran 20x12 mi, bilinmeyen karakter var mı
// - P (oyuncu), D (kapı), X (boss) var mı
// - Yaklaşık "oynanabilirlik" testi: oyuncu başlangıçtan kapıya ulaşabiliyor mu?
//   (zıplama ~3 karo yukarı, ~3-4 karo ileri varsayılır; hareketli platformlar kabaca hesaplanır)
import { LEVELS } from '../src/levels/index.js';
import { parseLevel } from '../src/systems/LevelBuilder.js';
import { SCREEN_COLS, SCREEN_ROWS } from '../src/config/game.js';

const KNOWN = new Set('.#=<>-H^~BRIMVNZFCDPXwfjJtbshe+E1kyugoYKapcSGLrl'.split(''));
let failed = false;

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
        if (!reachable(lv, o.player, def.allWeapons)) errs.push('Başlangıçtan boss kapısına yol bulunamadı (yaklaşık test)');
        for (const cp of o.checkpoints) {
            if (!'#=<>'.includes(lv.grid[cp.y + 1]?.[cp.x]) || !reachable(lv, cp, def.allWeapons)) {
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

function reachable(lv, origin, allWeapons = false) {
    // allWeapons: bütün silahlar elde (Doktor). B, R, I kırılır; lav BUZ ile donar.
    const g = lv.grid;
    const W = lv.cols, Hh = lv.rows;
    const at = (x, y) => (x < 0 || x >= W ? '#' : y < 0 ? '.' : y >= Hh ? 'pit' : g[y][x]);
    const solid = (c) => (allWeapons ? '#=<>~YSGL' : '#=<>BRIYSGL').includes(c);
    const deadly = (c) => c === '^' || (c === '~' && !allWeapons) || c === 'pit';
    const free = (c) => !solid(c) && !deadly(c);
    // hareketli platformların taşıdığı hücreler
    const support = new Set();
    for (const p of lv.objects.platforms) {
        if (p.axis === 'x') for (let x = p.x - 3; x <= p.x + 5; x++) support.add(x + ',' + (p.y - 1));
        else for (let y = p.y - 4; y <= p.y; y++) for (let x = p.x; x <= p.x + 2; x++) support.add(x + ',' + (y - 1));
    }
    for (const d of lv.objects.drops) for (let x = d.x; x <= d.x + 1; x++) support.add(x + ',' + (d.y - 1));
    const standable = (x, y) => {
        if (!free(at(x, y))) return false;
        if (at(x, y) === 'H') return true;
        const b = at(x, y + 1);
        return solid(b) || b === '-' || b === 'H' || support.has(x + ',' + y);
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
        // yürü / düş
        for (const dx of [-1, 1]) if (free(at(x + dx, y))) push(fall(x + dx, y));
        // merdiven
        if (at(x, y) === 'H' || at(x, y + 1) === 'H') {
            if (at(x, y) === 'H' && free(at(x, y - 1))) push([x, y - 1]);
            if (at(x, y + 1) === 'H') push([x, y + 1]);
        }
        // zıpla: yukarı en çok 3 karo; yatay boşluk yükseldikçe azalır
        for (let dy = -3; dy <= 6; dy++) {
            const maxDx = dy === -3 ? 2 : dy === -2 ? 3 : dy <= 0 ? 4 : 5;
            // kafa üstü boş mu
            let head = true;
            for (let k = 1; k <= Math.max(0, -dy); k++) if (!free(at(x, y - k))) head = false;
            if (!head) continue;
            for (let dx = -maxDx; dx <= maxDx; dx++) {
                const tx = x + dx, ty = y + dy;
                if (standable(tx, ty) && free(at(tx, ty))) push([tx, ty]);
            }
        }
    }
    if (process.env.DEBUG_LEVELS) console.log('   en uzak:', Math.max(...[...seen].map((k) => +k.split(',')[0])));
    return false;
}
