// =====================================================================
//  BÖLÜM ÜSTÜNLÜKLERİ — bir bossu iyi yenen silah, o bossun bölümünün
//  engellerine karşı da üstündür (hasar tablosu: config/weapons.js).
//
//    KESİCİ  → Elektrik bölümü: ışının kablosunu keser, ışın kalıcı söner.
//    ŞİMŞEK  → Buz bölümü: buz kütlelerini (I) ve donmuş buzu parçalar.
//    BUZ     → Ateş bölümü: lavı ve ateş sütunlarını dondurur, üstüne basılır.
//    ATEŞ    → Bombacı bölümü: barut sandıklarını (B) zincirleme patlatır,
//              bombacıları tek vuruşta yakar.
//    BOMBA   → Taş bölümü: taşları ve çatlak duvarları (B) patlatır.
//    TAŞ     → Kesici bölümü: fırlatılan taş, yok edilemeyen testereleri kırar.
//
//  Silah hasarının tek vuruş kısmı Enemy.js'de (cfg.weak), buz kütlesini
//  şimşeğin kırması GameScene.shotHitsBlock'ta. Geri kalanı burada.
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { T } from '../levels/legend.js';
import { ElectricBeam, FirePillar } from '../entities/Hazards.js';
import { Sfx } from './Sfx.js';

/** Donmuş lav/ateş sütunu kaç ms durur, son kaç ms'de yanıp söner. */
export const FROST = { life: 8000, warn: 1800, lookDown: 3 };

const R = Phaser.Geom.Rectangle;
const hits = (a, b) => Phaser.Geom.Intersects.RectangleToRectangle(a, b);
const shotRect = (s) => new R(s.body.x, s.body.y, s.body.width, s.body.height);

export class WeaponPerks {
    constructor(scene) {
        this.scene = scene;
        this.frost = [];
        this.beams = scene.hazards.filter((h) => h instanceof ElectricBeam);
        this.pillars = scene.hazards.filter((h) => h instanceof FirePillar);
    }

    update(time) {
        for (const shot of this.scene.playerShots.getChildren().slice()) {
            if (!shot.active || !shot.body) continue;
            if (shot.weapon === 'kesici') this.cutBeams(shot);
            else if (shot.weapon === 'buz') this.freeze(shot, time);
            else if (shot.weapon === 'ates') this.ignite(shot);
        }
        this.melt(time);
    }

    // ---------------------------------------------------- KESİCİ ışını keser
    cutBeams(shot) {
        if (!this.beams.length) return;
        const r = shotRect(shot);
        for (const b of this.beams) {
            if (b.cut) continue;
            // ışın kapalıyken de kablo kesilir
            if (b.cells.some((c) => hits(r, new R(c.x * TILE + 6, c.y * TILE, TILE - 12, TILE)))) {
                b.cutOff();
                Sfx.play('explode');
            }
        }
    }

    // ---------------------------------------------------- BUZ dondurur
    freeze(shot, time) {
        const s = this.scene;
        const r = shotRect(shot);
        for (const p of this.pillars) {
            if (p.frozen) continue;
            if (!hits(r, p.rect)) continue;
            p.freeze();
            const b = this.addFrost(p.cell.x, p.cell.y, time, p);
            if (!b) p.thaw();   // oyuncu tam sütunun üstündeyse dondurma
            else { s.fx.pop(p.cell.x * TILE + 16, p.cell.y * TILE + 16, 0xc8f4ff); Sfx.play('freeze'); }
            shot.destroy();
            return;
        }
        // mermi lavın üstünden geçerken altındaki ilk lav karosunu dondurur
        const cx = Math.floor(shot.x / TILE);
        const cy = Math.floor(shot.y / TILE);
        for (let y = cy; y <= cy + FROST.lookDown && y < s.lv.rows; y++) {
            const wx = cx * TILE + 16, wy = y * TILE + 16;
            if (s.blockAt(wx, wy)) return;
            const t = s.tileIndexAt(wx, wy);
            if (t === T.LAVA) {
                if (this.addFrost(cx, y, time)) Sfx.play('freeze');
                return;
            }
            if (t >= 0) return;
        }
    }

    addFrost(cx, cy, time, pillar = null) {
        const s = this.scene;
        const pb = s.player.body;
        const cell = new R(cx * TILE, cy * TILE, TILE, TILE);
        if (hits(cell, new R(pb.x, pb.y, pb.width, pb.height))) return null;
        const b = s.addBlock(cx, cy, 'frost');
        b.until = time + FROST.life;
        b.pillar = pillar;
        s.fx.pop(cx * TILE + 16, cy * TILE + 8, 0xe8fbff);
        this.frost.push(b);
        return b;
    }

    melt(time) {
        if (!this.frost.length) return;
        this.frost = this.frost.filter((b) => {
            if (!b.active) { b.pillar?.thaw(); return false; }
            const left = b.until - time;
            if (left <= 0) {
                this.scene.fx.pop(b.x, b.y, 0x9fdcf6);
                b.pillar?.thaw();
                b.destroy();
                return false;
            }
            b.setAlpha(left < FROST.warn ? (Math.floor(time / 110) % 2 ? 0.35 : 1) : 1);
            return true;
        });
    }

    // ---------------------------------------------------- ATEŞ barutu tutuşturur
    ignite(shot) {
        const s = this.scene;
        const b = s.blocks.getChildren().find((k) => k.active && k.kind === 'breakable' &&
            Math.abs(k.x - shot.x) < 24 && Math.abs(k.y - shot.y) < 24);
        if (b) this.blast(b, 0);
    }

    /** Sandık patlar, yanındaki sandıklar sırayla tutuşur. */
    blast(b, depth) {
        const s = this.scene;
        if (!b.active || b.burning) return;
        b.burning = true;
        const { x, y } = b;
        s.breakBlock(b);
        s.attacks.explode(x, y, 34, { owner: 'player', damage: 3, weapon: 'ates', breakBlocks: false });
        if (depth > 40) return;
        for (const n of s.blocks.getChildren()) {
            if (n.active && n.kind === 'breakable' && !n.burning && Math.abs(n.x - x) + Math.abs(n.y - y) <= TILE + 2) {
                s.time.delayedCall(110, () => this.blast(n, depth + 1));
            }
        }
    }
}
