// =====================================================================
//  HAREKETLİ PLATFORM — 'M' yatay, 'V' dikey (levels/legend.js).
//  Üstünden binilir, alttan içinden zıplanabilir.
//  'N' silahlı uçan platform (ROADMAP 1): binilir, ara ara yanlara ve çapraz aşağı ateş eder,
//  vurulunca bir süre durur (yol olduğu için yok olmaz).
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';
import { applyDisplay, setBodyWorldSize } from '../systems/Textures.js';
import { spawnShot } from './Projectile.js';
import { STAGE_LOOK } from './Enemy.js';
import { Sfx } from '../systems/Sfx.js';

export class MovingPlatform extends Phaser.Physics.Arcade.Image {
    constructor(scene, cell, key = 'platform') {
        // Silahlı güverte 2, diğer platformlar 3 karo genişliğinde.
        const width = (cell.gun ? 2 : 3) * TILE;
        const x = cell.x * TILE + width / 2;
        const y = cell.y * TILE + width / 12;
        super(scene, x, y, key);
        this.skin = key;
        this.deckWidth = width;
        this.fixedYaw = 0;
        scene.add.existing(this);
        this.axis = cell.axis;
        this.speed = 60;
        if (this.axis === 'x') { this.min = x - 3 * TILE; this.max = x + 3 * TILE; }
        else { this.min = y - 4 * TILE; this.max = y; }
    }

    setup() {
        applyDisplay(this, this.skin);
        this.setDisplaySize(this.deckWidth, this.deckWidth / 6);
        setBodyWorldSize(this, this.deckWidth, this.displayHeight);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.body.checkCollision.down = false;
        this.body.checkCollision.left = false;
        this.body.checkCollision.right = false;
        this.dir = this.axis === 'x' ? 1 : -1;
        this.setDepth(6);
        return this;
    }

    update() {
        const pos = this.axis === 'x' ? this.x : this.y;
        if (pos >= this.max) this.dir = -1;
        if (pos <= this.min) this.dir = 1;
        if (this.axis === 'x') this.body.setVelocity(this.dir * this.speed, 0);
        else this.body.setVelocity(0, this.dir * this.speed);
    }
}

/** Silahlı platform ayarları (hız px/s, süre ms). */
export const GUN_PLATFORM = { speed: 55, every: 2600, warn: 500, shot: 170, pause: 2600, see: 9 * TILE };

export class GunPlatform extends MovingPlatform {
    constructor(scene, cell) {
        super(scene, cell, 'gun_platform');
        this.gun = true;
        this.speed = GUN_PLATFORM.speed;
        this.stageTint = (STAGE_LOOK[scene.stageId] || STAGE_LOOK.doktor).tint;
        this.awake = 1;      // 3D göz: 0 iken kapanır (drv_awake)
        this.charge = 0;     // 3D namlu ışığı: ateşten önce büyür (drv_charge)
        this.pausedUntil = 0;
        this.nextShot = -1;
    }

    hitByShot(time) {
        this.pausedUntil = time + GUN_PLATFORM.pause;
        this.nextShot = this.pausedUntil + GUN_PLATFORM.every * 0.5;
        this.charge = 0;
        Sfx.play('deflect');
    }

    fire() {
        const C = GUN_PLATFORM, y = this.y + 6;
        // iki yana düz, iki yana çapraz aşağı: üstündeki oyuncuya değmez
        for (const [dx, ang] of [[-1, Math.PI], [1, 0], [-1, Math.PI * 0.75], [1, Math.PI * 0.25]]) {
            spawnShot(this.scene, this.scene.enemyShots, this.x + dx * (this.deckWidth / 2 + 2), y, 'enemy_bullet', {
                owner: 'enemy', damage: 2, vx: Math.cos(ang) * C.shot, vy: Math.sin(ang) * C.shot
            });
        }
    }

    update(time) {
        const C = GUN_PLATFORM;
        if (time < this.pausedUntil) {
            this.body.setVelocity(0, 0);
            this.awake = Math.floor(time / 120) % 2 ? 0.25 : 0;
            return;
        }
        this.awake = 1;
        super.update(time);
        const pl = this.scene.player;
        const near = pl && Math.abs(pl.x - this.x) < C.see && Math.abs(pl.y - this.y) < 6 * TILE;
        if (!near) { this.nextShot = -1; this.charge = 0; return; }
        if (this.nextShot < 0) this.nextShot = time + C.every * 0.6;
        const left = this.nextShot - time;
        this.charge = left < C.warn ? 1 - left / C.warn : 0;
        if (left <= 0) { this.fire(); this.charge = 0; this.nextShot = time + C.every; }
    }
}
