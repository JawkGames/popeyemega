// =====================================================================
//  YEDEK GÖRSELLER — config/assets.js'de url'si olmayan (ya da dosyası
//  bulunamayan) her şeyi basit şekil olarak çizer. Gerçek görsel varsa atlanır.
// =====================================================================
import { ASSETS, TILESET } from '../config/assets.js';
import { TILE } from '../config/game.js';
import { T } from '../levels/legend.js';
import { playLoop } from './Anim.js';

function darker(color, f = 0.55) {
    const r = ((color >> 16) & 255) * f, g = ((color >> 8) & 255) * f, b = (color & 255) * f;
    return (r << 16) | (g << 8) | b;
}

function lighter(color, f = 0.35) {
    const r = (color >> 16) & 255, g = (color >> 8) & 255, b = color & 255;
    return ((r + (255 - r) * f) << 16) | ((g + (255 - g) * f) << 8) | (b + (255 - b) * f);
}

function drawShape(g, a) {
    const { w, h, color } = a;
    const edge = darker(color);
    g.fillStyle(edge, 1);
    switch (a.shape) {
        case 'circle':
            g.fillEllipse(w / 2, h / 2, w, h);
            g.fillStyle(color, 1);
            g.fillEllipse(w / 2, h / 2, w - 4, h - 4);
            break;
        case 'diamond':
            g.fillPoints([{ x: w / 2, y: 0 }, { x: w, y: h / 2 }, { x: w / 2, y: h }, { x: 0, y: h / 2 }], true);
            g.fillStyle(color, 1);
            g.fillPoints([{ x: w / 2, y: 2 }, { x: w - 3, y: h / 2 }, { x: w / 2, y: h - 2 }, { x: 3, y: h / 2 }], true);
            break;
        case 'tri':
            g.fillTriangle(w / 2, 0, w, h, 0, h);
            g.fillStyle(color, 1);
            g.fillTriangle(w / 2, 3, w - 3, h - 2, 3, h - 2);
            break;
        default:
            g.fillRect(0, 0, w, h);
            g.fillStyle(color, 1);
            g.fillRect(2, 2, w - 4, h - 4);
            g.fillStyle(lighter(color), 1);
            g.fillRect(2, 2, w - 4, 3);
    }
    if (a.face) {
        // Sağa bakan göz (sprite flipX ile sola döner)
        const ey = Math.round(h * 0.36);
        const ex = Math.round(w * 0.62);
        const s = Math.max(3, Math.round(Math.min(w, h) * 0.14));
        g.fillStyle(0x000000, 1);
        g.fillRect(ex, ey, s, s + 1);
        g.fillRect(ex + s + 2, ey, s, s + 1);
    }
}

/** Boot'ta çağrılır: url'si olmayan tüm görselleri üretir. */
export function generatePlaceholders(scene) {
    for (const [key, a] of Object.entries(ASSETS)) {
        if (scene.textures.exists(key)) continue; // gerçek görsel yüklendiyse dokunma
        const g = scene.make.graphics({ x: 0, y: 0 }, false);
        drawShape(g, a);
        g.generateTexture(key, a.w, a.h);
        g.destroy();
    }
    // HUD ve efektler için düz beyaz piksel
    if (!scene.textures.exists('px')) {
        const g = scene.make.graphics({ x: 0, y: 0 }, false);
        g.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
        g.generateTexture('px', 4, 4);
        g.destroy();
    }
}

/**
 * Bölüm temasına göre karo seti üretir (8 karo, yan yana).
 * Kendi karo setin varsa (TILESET.url) onu kullanır.
 */
export function getTilesetKey(scene, theme, stageId) {
    if (TILESET.url && scene.textures.exists('tileset_custom')) return 'tileset_custom';
    if (TILESET.perStage?.[stageId] && scene.textures.exists('tileset_' + stageId)) return 'tileset_' + stageId;
    const key = 'tiles_' + stageId;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const S = TILE;
    const solid = theme.solid ?? 0x6a6a7a;
    const dark = darker(solid, 0.6);
    const light = lighter(solid, 0.3);

    const at = (i) => i * S;

    // 0 zemin
    let x = at(T.SOLID);
    g.fillStyle(dark, 1).fillRect(x, 0, S, S);
    g.fillStyle(solid, 1).fillRect(x + 1, 1, S - 2, S - 2);
    g.fillStyle(light, 1).fillRect(x + 1, 1, S - 2, 3);
    g.fillStyle(dark, 1).fillRect(x + 1, S / 2, S - 2, 2).fillRect(x + S / 2, 1, 2, S / 2);

    // 1 buz
    x = at(T.ICE);
    g.fillStyle(0x5fb8e0, 1).fillRect(x, 0, S, S);
    g.fillStyle(0xbfefff, 1).fillRect(x + 1, 1, S - 2, S - 2);
    g.fillStyle(0xffffff, 1).fillRect(x + 4, 6, 10, 3).fillRect(x + 16, 16, 10, 3);

    // 2-3 bantlar
    for (const [idx, dir] of [[T.CONV_L, -1], [T.CONV_R, 1]]) {
        x = at(idx);
        g.fillStyle(0x303038, 1).fillRect(x, 0, S, S);
        g.fillStyle(0x58586a, 1).fillRect(x, 0, S, 10);
        g.fillStyle(0xffd23a, 1);
        for (let k = 0; k < 2; k++) {
            const cx = x + 8 + k * 14;
            if (dir > 0) g.fillTriangle(cx, 1, cx + 7, 5, cx, 9);
            else g.fillTriangle(cx + 7, 1, cx, 5, cx + 7, 9);
        }
    }

    // 4 tek yönlü platform
    x = at(T.ONEWAY);
    g.fillStyle(theme.accent ?? 0xc49a3c, 1).fillRect(x, 0, S, 10);
    g.fillStyle(darker(theme.accent ?? 0xc49a3c), 1).fillRect(x, 8, S, 2);

    // 5 merdiven
    x = at(T.LADDER);
    g.fillStyle(0xd8c070, 1).fillRect(x + 6, 0, 4, S).fillRect(x + S - 10, 0, 4, S);
    for (let y = 4; y < S; y += 9) g.fillRect(x + 6, y, S - 12, 3);

    // 6 diken
    x = at(T.SPIKE);
    g.fillStyle(0xe8e8f0, 1);
    for (let k = 0; k < 4; k++) g.fillTriangle(x + k * 8, S, x + k * 8 + 4, S - 18, x + k * 8 + 8, S);
    g.fillStyle(0x808090, 1).fillRect(x, S - 4, S, 4);

    // 7 lav
    x = at(T.LAVA);
    g.fillStyle(0xc02000, 1).fillRect(x, 0, S, S);
    g.fillStyle(0xff7a10, 1).fillRect(x, 4, S, S - 4);
    g.fillStyle(0xffd040, 1).fillRect(x + 3, 8, 8, 3).fillRect(x + 18, 14, 9, 3);

    g.generateTexture(key, S * 8, S);
    g.destroy();
    return key;
}

/** Bir sprite'ı ASSETS'teki boyuta getirir (gerçek görsel farklı boyuttaysa da). */
export function applyDisplay(sprite, key) {
    const a = ASSETS[key];
    if (a) sprite.setDisplaySize(a.w, a.h);
    playLoop(sprite, key);
    return sprite;
}

/** Fizik gövdesini DÜNYA pikseli cinsinden ayarlar (ölçekten bağımsız). */
export function setBodyWorldSize(sprite, w, h) {
    const sx = Math.abs(sprite.scaleX) || 1, sy = Math.abs(sprite.scaleY) || 1;
    sprite.body.setSize(w / sx, h / sy, true);
}
