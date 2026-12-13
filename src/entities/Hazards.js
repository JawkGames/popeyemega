// =====================================================================
//  TEHLİKELER — elektrik ışını (Z) ve ateş sütunu (F).
//  Bunlar fizik gövdesi kullanmaz; her kare oyuncuyla dikdörtgen kesişimi kontrol edilir.
//  3D sürümde görüntüyü View3D (three-d/hazards3d.js) parçacıklarla çizer; buradaki
//  çizim yedektir. Durum alanları (on, warn, cut, phase, flameH, frozen) oradan okunur.
//  Silah üstünlükleri (systems/WeaponPerks.js):
//    KESİCİ ışının kablosunu keser (cut), BUZ ateş sütununu dondurur (frozen).
// =====================================================================
import Phaser from 'phaser';
import { TILE } from '../config/game.js';

const BEAM = { on: 1300, off: 1300, warn: 300, damage: 6 };
const PILLAR = { idle: 1700, warn: 550, active: 1000, rise: 240, height: 3, damage: 6 };

export class ElectricBeam {
    constructor(scene, beam) {
        this.scene = scene;
        this.cells = beam.cells;
        this.offset = (beam.group % 2) * (BEAM.on);
        this.rects = this.cells.map((c) => new Phaser.Geom.Rectangle(c.x * TILE + 10, c.y * TILE, TILE - 20, TILE));
        this.gfx = scene.add.graphics().setDepth(7);
        this.on = false;
        this.warn = false;
        this.cut = false;
    }

    /** KESİCİ bıçağı kabloyu kesti: ışın kalıcı olarak söner. */
    cutOff() {
        if (this.cut) return;
        this.cut = true;
        this.on = this.warn = false;
        for (const c of this.cells) this.scene.fx.pop(c.x * TILE + 16, c.y * TILE + 16, 0xfff35c);
        this.scene.fx.shake?.(80, 0.004);
    }

    update(time) {
        const cycle = BEAM.on + BEAM.off;
        const t = (time + this.offset) % cycle;
        this.on = !this.cut && t < BEAM.on;
        const warn = this.warn = !this.cut && !this.on && t > cycle - BEAM.warn;
        const g = this.gfx;
        g.clear();
        for (const c of this.cells) {
            const x = c.x * TILE, y = c.y * TILE;
            g.fillStyle(0x606070, 1).fillRect(x + 12, y, 8, 3); // uç noktalar
            if (this.cut) continue;
            if (this.on) {
                for (const w of [22,16,10]) g.fillStyle(0xffdc32,.24).fillRect(x+16-w/2,y,w,TILE);
                for (const w of [5,2]) {
                    g.lineStyle(w,w===5 ? 0xffdd22 : 0xffffff).beginPath().moveTo(x+16,y);
                    for (let j=1;j<6;j++) g.lineTo(x+16+Math.sin(j*3+time/48)*4,y+j*5);
                    g.lineTo(x+16,y+TILE).strokePath();
                }
            } else if (warn) {
                g.fillStyle(0xfff35c, 0.35).fillRect(x + 14, y, 4, TILE);
            }
        }
        if (this.on) {
            const pb = this.scene.player.body;
            const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
            for (const r of this.rects) {
                if (Phaser.Geom.Intersects.RectangleToRectangle(r, pr)) {
                    this.scene.player.hurt(BEAM.damage, r.centerX);
                    break;
                }
            }
        }
    }
}

export class FirePillar {
    constructor(scene, cell) {
        this.scene = scene;
        this.cell = cell;
        this.offset = (cell.x * 397) % (PILLAR.idle + PILLAR.warn + PILLAR.active);
        const x = cell.x * TILE, bottom = (cell.y + 1) * TILE;
        this.rect = new Phaser.Geom.Rectangle(x + 4, bottom - PILLAR.height * TILE, TILE - 8, PILLAR.height * TILE);
        this.gfx = scene.add.graphics().setDepth(7);
        this.phase = 'idle';
        this.flameH = 0;
        this.frozen = false;
    }

    freeze(time, life) {
        this.frozen = true;
        this.thawAt = time + life;
        // Sadece üst yüzey katı. Yükselirken vurulursa o anki yükseklikte kalır.
        const top = this.rect.bottom - this.flameH;
        this.ledge = this.scene.add.zone(this.rect.centerX, top + 3, TILE, 6);
        this.scene.platforms.add(this.ledge);
        Object.assign(this.ledge.body.checkCollision, { left: false, right: false, down: false });
    }

    update(time) {
        const cycle = PILLAR.idle + PILLAR.warn + PILLAR.active;
        if (this.frozen) {
            if (time < this.thawAt) return;
            this.ledge.destroy();
            this.ledge = null;
            this.frozen = false;
            // Çözülürken aniden hasar verme; uyarı evresinden başla.
            this.offset = PILLAR.idle - time;
        }
        const t = (time + this.offset) % cycle;
        const g = this.gfx;
        g.clear();
        this.flameH = 0;
        const x = this.cell.x * TILE, bottom = (this.cell.y + 1) * TILE;
        g.fillStyle(0x502010, 1).fillRect(x + 6, bottom - 6, TILE - 12, 6); // ağız
        if (t < PILLAR.idle) { this.phase = 'idle'; return; }
        if (t < PILLAR.idle + PILLAR.warn) {
            this.phase = 'warn';
            g.fillStyle(0xff9020, Math.floor(time / 70) % 2 ? 0.9 : 0.4).fillRect(x + 8, bottom - 14, TILE - 16, 10);
            return;
        }
        this.phase = 'active';
        const k = Math.min(1, (t - PILLAR.idle - PILLAR.warn) / PILLAR.rise);
        const h = this.flameH = this.rect.height * k;
        g.fillStyle(0xff5315,.25).fillRect(x,bottom-h,32,h);
        for (let j=0;j<4;j++) {
            const w = 12-j*3;
            g.fillStyle([0xff3612,0xff7612,0xffce32,0xffface][j],.94).beginPath();
            for (const dir of [-1,1]) {
                for (let step=0;step<=14;step++) {
                    const f = dir<0 ? step/14 : 1-step/14;
                    const wave = Math.sin(time/67+f*15+j)*f*4;
                    const xx = x+16+dir*w*(1-f**3)+wave;
                    const yy = bottom-f*h*(1-j*.12);
                    if (dir<0 && !step) g.moveTo(xx,yy);
                    else g.lineTo(xx,yy);
                }
            }
            g.closePath().fillPath();
        }
        const pb = this.scene.player.body;
        const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
        const active = new Phaser.Geom.Rectangle(this.rect.x, bottom - h, this.rect.width, h);
        if (Phaser.Geom.Intersects.RectangleToRectangle(active, pr)) this.scene.player.hurt(PILLAR.damage, active.centerX);
    }
}
