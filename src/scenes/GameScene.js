// =====================================================================
//  OYUN SAHNESİ — bir bölümü kurar ve oynatır.
//  Akış: HAZIR → bölüm → boss kapısı → boss odası → boss → silah kazan
// =====================================================================
import Phaser from 'phaser';
import { TILE, GAME_WIDTH, SCREEN_ROWS, ENERGY_MAX, PLAYER } from '../config/game.js';
import { BOSSES, DOKTOR, DOKTOR_MECH, SECRET_ORDER } from '../config/bosses.js';
import { t } from '../config/lang.js';
import { ENEMY_DAMAGE, WEAPONS, STAGE_WEAK, STAGE_WEAK_MULT } from '../config/weapons.js';
import { ABILITIES } from '../config/abilities.js';
import { TEXT } from '../config/texts.js';
import { LEVELS } from '../levels/index.js';
import { T, SOLID_TILES } from '../levels/legend.js';
import { parseLevel } from '../systems/LevelBuilder.js';
import { getTilesetKey } from '../systems/Textures.js';
import { Controls } from '../systems/Controls.js';
import { FarCam } from '../systems/FarCam.js';
import { GameState } from '../systems/GameState.js';
import { Sfx } from '../systems/Sfx.js';
import { Fx } from '../systems/Fx.js';
import { Attacks } from '../systems/Attacks.js';
import { Player } from '../entities/Player.js';
import { ENEMY_TYPES, NO_RESPAWN } from '../entities/Enemy.js';
import { Pickup } from '../entities/Pickup.js';
import { MovingPlatform, GunPlatform } from '../entities/MovingPlatform.js';
import { BlinkChain, DropPlatform } from '../entities/Blocks.js';
import { ElectricBeam, FirePillar } from '../entities/Hazards.js';
import { PlayerWeapons } from '../weapons/PlayerWeapons.js';
import { WeaponPerks } from '../systems/WeaponPerks.js';
import { BOSS_CLASSES } from '../bosses/index.js';
import { Hud } from '../ui/Hud.js';
import { Hints } from '../ui/Hints.js';
import { AdOffer } from '../ui/AdOffer.js';
import { Ads } from '../systems/Ads.js';
import { FormPicker } from '../ui/FormPicker.js';

/** Blok türü → görsel anahtarı. */
const BLOCK_KEYS = {
    rock: 'rock', ice: 'ice_block', frost: 'ice_block', icepath: 'ice_block', blink: 'blink_block',
    breakable: 'breakable', steel: 'steel_block', gate: 'gate_block', switch: 'switch_block'
};

export class GameScene extends Phaser.Scene {
    constructor() { super('Game'); }

    init(data) {
        this.stageId = data.stage || 'kesici';
        this.checkpointIndex = data.checkpoint ?? -1;
        this.secret = !!data.secret;   // v1.4.7: gizli bölüm (her bölümün son kısmı, sonda dev robot)
        GameState.clearBoosts(this.stageId);   // reklamla alınan yetenekler sadece kendi bölümünde kalır
    }

    create() {
        const def = this.def = LEVELS[this.stageId];
        const lv = this.lv = parseLevel(def);
        const o = lv.objects;
        if (this.secret) this.secretSetup(lv);
        this.mapW = lv.cols * TILE;
        this.mapH = lv.rows * TILE;
        // 3D sürüm: arka planı Babylon.js çiziyor (three-d/View3D.js), 2D katman şeffaf
        this.boss = null;
        this.bossPhase = 0;
        this.doorState = 'idle';
        this.ending = false;
        this.intro = true;

        // ---------------- KARO HARİTASI ----------------
        const map = this.make.tilemap({ data: lv.tiles, tileWidth: TILE, tileHeight: TILE });
        const tileset = map.addTilesetImage('tiles', getTilesetKey(this, def.theme, def.id), TILE, TILE, 0, 0);
        this.layer = map.createLayer(0, tileset, 0, 0);
        this.layer.setCollision(SOLID_TILES);
        // tek yönlü platformlar ve merdiven tepeleri sadece üstten katı
        this.layer.forEachTile((t) => {
            if (t.index === T.ONEWAY) t.setCollision(false, false, true, false, false);
            else if (t.index === T.LADDER) {
                const above = this.layer.getTileAt(t.x, t.y - 1);
                if (!above || above.index !== T.LADDER) t.setCollision(false, false, true, false, false);
            }
        });
        this.physics.world.setBounds(0, 0, this.mapW, this.mapH, true, true, true, false);

        // ---------------- GRUPLAR ----------------
        this.fx = new Fx(this);
        this.attacks = new Attacks(this);
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.playerShots = this.physics.add.group({ runChildUpdate: true });
        this.enemyShots = this.physics.add.group({ runChildUpdate: true });
        this.pickups = this.physics.add.group({ runChildUpdate: true });
        this.platforms = this.physics.add.group({ allowGravity: false, immovable: true, runChildUpdate: true });
        this.blocks = this.physics.add.staticGroup();
        this.doors = this.physics.add.staticGroup();
        this.hazards = [];

        // ---------------- NESNELER ----------------
        for (const c of o.breakables) this.addBlock(c.x, c.y, 'breakable');
        for (const c of o.rocks) this.addBlock(c.x, c.y, 'rock');
        for (const c of o.ices) this.addBlock(c.x, c.y, 'ice');
        for (const c of o.steels) this.addBlock(c.x, c.y, 'steel');
        for (const c of o.gates) this.addBlock(c.x, c.y, 'gate');
        for (const c of o.switches) this.addBlock(c.x, c.y, 'switch');
        for (const c of o.platforms) { const p = c.gun ? new GunPlatform(this, c) : new MovingPlatform(this, c); this.platforms.add(p); p.setup(); }
        for (const c of o.drops) { const p = new DropPlatform(this, c); this.platforms.add(p); p.setup(); }
        this.blinks = BlinkChain.group(o.blinks).map((cells) => new BlinkChain(this, cells));
        for (const b of o.beams) this.hazards.push(new ElectricBeam(this, b));
        for (const c of o.pillars) this.hazards.push(new FirePillar(this, c));
        this.perks = new WeaponPerks(this);
        for (const c of o.checkpoints) this.add.image(c.x * TILE + 16, c.y * TILE + 16, 'checkpoint');
        // Düşmanlar doğma noktası ekrana girince doğar, ekrandan uzaklaşınca silinir,
        // nokta ekrandan çıkıp yeniden girince tekrar doğar (updateSpawns).
        this.spawns = o.enemies.map((c) => ({ c, e: null, armed: true, once: NO_RESPAWN.has(c.type) }));
        for (const c of o.pickups) {
            const key = `${this.stageId}:${c.x},${c.y}`;
            if (c.type === '1up' && GameState.collected?.has(key)) continue;
            const p = this.spawnPickup(c.x * TILE + 16, c.y * TILE + 16, c.type, false);
            p.saveKey = key;
        }
        this.door = o.doors[0] || null;
        if (this.door) {
            this.door.parts = [];
            for (let y = this.door.y; y <= this.door.y2; y++) {
                const d = this.doors.create(this.door.x * TILE + 16, y * TILE + 16, 'door');
                d.setDisplaySize(TILE, TILE).refreshBody();
                this.door.parts.push(d);
            }
        }
        this.setupArena();

        // ---------------- OYUNCU ----------------
        const cp = o.checkpoints[this.checkpointIndex];
        const start = cp || o.player;
        this.player = new Player(this, start.x * TILE + 16, start.y * TILE + 32 - PLAYER.bodyH / 2);
        this.weapons = new PlayerWeapons(this, this.player);
        this.player.updateTint();

        this.setupColliders();

        // ---------------- KAMERA + HUD ----------------
        const cam = this.cameras.main;
        cam.setBounds(0, 0, this.mapW, this.mapH);
        cam.startFollow(this.player, true, 0.18, 0.18);
        cam.setDeadzone(60, 90);
        this.hud = new Hud(this);
        this.farCam = new FarCam(this);   // v1.3.5: PC testi için uzak kamera (M)
        this.hints = new Hints(this);
        this.adOffer = new AdOffer(this);
        this.hintScanAt = 0;
        this.hintTarget = null;
        this.setupPowerDoor();

        // ---------------- GİRİŞ "HAZIR" ----------------
        this.player.locked = true;
        this.player.setVisible(false);
        const ready = this.add.text(this.scale.width / 2, this.scale.height / 2 - 30, TEXT.ready, {
            fontFamily: 'Anton', fontSize: '24px', color: '#ffffff', stroke: '#04192c', strokeThickness: 5, resolution: 2
        }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
        this.time.addEvent({ delay: 180, repeat: 7, callback: () => ready.setVisible(!ready.visible) });
        this.time.delayedCall(1500, () => {
            ready.destroy();
            this.player.setVisible(true);
            this.fx.pop(this.player.x, this.player.y, 0xffffff);
            this.player.locked = false;
            this.intro = false;
        });

        this.events.once('shutdown', () => { this.events.off('player-shoot'); this.forms?.el?.remove(); this.forms = null; });
    }

    // =================================================================
    //  KURULUM YARDIMCILARI
    // =================================================================
    addBlock(cx, cy, kind) {
        const key = BLOCK_KEYS[kind] ?? 'breakable';
        const b = this.blocks.create(cx * TILE + 16, cy * TILE + 16, key);
        b.setDisplaySize(TILE, TILE).refreshBody();
        b.kind = kind;
        b.setDepth(5);
        return b;
    }

    /** Boss'un fırlattığı/düşürdüğü taşı ızgaraya oturt. */
    placeRock(x, y) {
        const cx = Math.floor(x / TILE);
        let cy = Math.floor(y / TILE);
        while (cy < this.lv.rows - 1 && !this.isSolidAt(cx * TILE + 16, (cy + 1) * TILE + 16)) cy++;
        const cxw = cx * TILE + 16, cyw = cy * TILE + 16;
        if (this.isSolidAt(cxw, cyw)) return;
        const pb = this.player.body;
        if (Math.abs(pb.center.x - cxw) < 27 && Math.abs(pb.center.y - cyw) < 30) return; // oyuncuyu gömme
        if (this.boss && Math.abs(this.boss.x - cxw) < this.boss.displayWidth / 2 + 16 && Math.abs(this.boss.y - cyw) < this.boss.displayHeight / 2 + 16) return;
        this.addBlock(cx, cy, 'rock');
    }

    breakBlock(b) {
        if (!b.active) return;
        const icy = b.kind === 'ice' || b.kind === 'frost' || b.kind === 'icepath';
        this.fx.pop(b.x, b.y, b.kind === 'rock' ? 0x9a6b3c : icy ? 0xc8f4ff : b.kind === 'steel' ? 0xb8cce4 : b.kind === 'gate' ? 0x6a7a9a : 0xa07850);
        if (icy) Sfx.play('shatter');
        b.destroy();
    }

    spawnEnemy(c) {
        const Cls = ENEMY_TYPES[c.type];
        if (!Cls) return null;
        const e = new Cls(this, c.x * TILE + 16, c.y * TILE + 16);
        this.enemies.add(e);
        e.setup();
        // yere otur
        if (e.body.allowGravity) e.y = (c.y + 1) * TILE - e.body.height / 2 - 1;
        return e;
    }

    updateSpawns() {
        const v = this.cameras.main.worldView;
        const IN = 20, OUT = 170;
        for (const sp of this.spawns) {
            const x = sp.c.x * TILE + 16, y = sp.c.y * TILE + 16;
            const inView = x > v.left - IN && x < v.right + IN && y > v.top - IN && y < v.bottom + IN;
            const alive = sp.e && sp.e.active;
            if (alive) {
                if (sp.once) continue;
                const far = sp.e.x < v.left - OUT || sp.e.x > v.right + OUT || sp.e.y < v.top - OUT || sp.e.y > v.bottom + OUT;
                if (far && !inView) { sp.e.destroy(); sp.e = null; sp.armed = true; }
                continue;
            }
            if (!inView) { if (!sp.once) sp.armed = true; continue; }
            if (sp.armed) { sp.e = this.spawnEnemy(sp.c); sp.armed = false; }
        }
    }

    spawnPickup(x, y, type, temporary) {
        const p = new Pickup(this, x, y, type);
        this.pickups.add(p);
        p.setup(temporary);
        return p;
    }

    setupArena() {
        const o = this.lv.objects;
        if (!o.boss || !this.door) return;
        const bx = o.boss.x;
        let floorRow = o.boss.y + 1;
        while (floorRow < this.lv.rows && !SOLID_TILES.includes(this.lv.tiles[floorRow][bx])) floorRow++;
        const x = (this.door.x + 1) * TILE;
        const bottom = Math.min(this.mapH, (floorRow + 2) * TILE);
        const y = Math.max(0, bottom - SCREEN_ROWS * TILE);
        this.arena = {
            x, y, w: GAME_WIDTH, h: SCREEN_ROWS * TILE,
            right: x + GAME_WIDTH - TILE,
            floorY: floorRow * TILE,
            spawnX: bx * TILE + 16
        };
    }

    setupColliders() {
        const P = this.physics;
        const p = this.player;
        P.add.collider(p, this.layer, null, (pl, tile) => (tile.index === T.LADDER || tile.index === T.ONEWAY) ? !pl.climbing : true);
        P.add.collider(p, this.blocks);
        P.add.collider(p, this.doors, (pl, door) => this.touchDoor(door));
        P.add.collider(p, this.platforms,
            (pl, plat) => { if (pl.body.bottom <= plat.body.top + 6) pl.ridePlatform = plat; },
            (pl, plat) => !pl.climbing && pl.body.velocity.y >= -1 && pl.body.bottom <= plat.body.top + 12);

        const gravOnly = (e) => e.body.allowGravity;
        P.add.collider(this.enemies, this.layer, null, gravOnly);
        P.add.collider(this.enemies, this.blocks, null, gravOnly);
        P.add.overlap(p, this.enemies, (pl, e) => { if (e.harmful) pl.hurt(e.contactDamage, e.x); });

        const shotTile = (s, tile) => s.wall !== 'pass' && tile.index !== T.LADDER && tile.index !== T.ONEWAY;
        // Saklı hedef mermiyi tüketmez, delici atışın isabet sayacına da girmez.
        P.add.overlap(this.playerShots, this.enemies, (s, e) => this.shotHitsEnemy(s, e),
            (s, e) => !e.retracted);
        P.add.collider(this.playerShots, this.layer, (s, t) => this.shotHitsWall(s, t), shotTile);
        P.add.collider(this.playerShots, this.blocks, (s, b) => this.shotHitsBlock(s, b), (s) => s.wall !== 'pass');
        P.add.collider(this.playerShots, this.doors, (s) => this.shotHitsWall(s), (s) => s.wall !== 'pass');
        // Silahlı platform (ROADMAP 1): vurulunca bir süre durur, mermi söner
        P.add.overlap(this.playerShots, this.platforms, (s, pl) => { if (!s.active) return; pl.hitByShot(this.time.now); this.shotHitsWall(s); },
            (s, pl) => pl.gun && s.wall !== 'pass');
        P.add.overlap(this.playerShots, this.enemyShots, (a, b) => { if (b.active) { this.fx.pop(b.x, b.y, 0xff9030); b.destroy(); } }, (a) => a.shield);

        P.add.overlap(p, this.enemyShots, (pl, s) => this.enemyShotHitsPlayer(s));
        P.add.collider(this.enemyShots, this.layer, (s, t) => this.shotHitsWall(s, t), shotTile);
        P.add.collider(this.enemyShots, this.blocks, (s) => this.shotHitsWall(s), (s) => s.wall !== 'pass');

        P.add.collider(this.pickups, this.layer);
        P.add.collider(this.pickups, this.blocks);
        P.add.collider(this.pickups, this.platforms);
        P.add.overlap(p, this.pickups, (pl, k) => this.collect(k));
    }

    // =================================================================
    //  KARO SORGULARI
    // =================================================================
    tileIndexAt(x, y) {
        const t = this.layer.getTileAtWorldXY(x, y, true);
        return t ? t.index : -1;
    }

    blockAt(x, y) {
        return this.blocks.getChildren().find((b) => b.active && b.body?.enable !== false && Math.abs(b.x - x) < 16 && Math.abs(b.y - y) < 16);
    }

    isSolidAt(x, y) {
        if (x < 0 || x >= this.mapW) return true;
        return SOLID_TILES.includes(this.tileIndexAt(x, y)) || !!this.blockAt(x, y);
    }

    isFloorAt(x, y) {
        const t = this.layer.getTileAtWorldXY(x, y, true);
        return !!(t && t.collideUp);
    }

    // =================================================================
    //  ÇARPIŞMA SONUÇLARI
    // =================================================================
    damageEnemy(e, shot) {
        let dmg = shot.damage ?? ENEMY_DAMAGE[shot.weapon] ?? 1;
        if (shot.weapon && shot.weapon === STAGE_WEAK[this.stageId]) dmg *= STAGE_WEAK_MULT;
        return e.hurt(dmg, shot);
    }

    shotHitsEnemy(s, e) {
        if (!s.active || !e.active) return;
        if (s.pierce && !s.canHit(e, this.time.now)) return;
        if (s.isBomb) { s.onHit(s, e); return; }
        const r = this.damageEnemy(e, s);
        if (s.onHit) s.onHit(s, e);
        else if (!s.pierce || (r === 'deflect' && !s.shield && s.weapon !== 'kesici')) s.destroy();
    }

    bossHitByShot(boss, s) {
        if (!s.active || !boss.active) return;
        if (s.pierce && !s.canHit(boss, this.time.now, 200)) return;
        if (s.isBomb) { s.onHit(s, boss); return; }
        boss.takeHit(s);
        if (s.onHit) s.onHit(s, boss);
        else if (!s.pierce) s.destroy();
    }

    shotHitsWall(s, tile) {
        if (!s.active) return;
        if (typeof s.wall === 'function') s.wall(s, tile);
        else if (s.wall === 'destroy') s.expire();
    }

    shotHitsBlock(s, b) {
        if (!s.active) return;
        // ŞİMŞEK buzu çatlatır (bölüm üstünlüğü, bkz. systems/WeaponPerks.js)
        if (s.weapon === 'elektrik' && (b.kind === 'ice' || b.kind === 'frost' || b.kind === 'icepath')) this.breakBlock(b);
        // ŞARJLI VURUŞ çelik duvarı (bitişik çelik bloklarla birlikte) kırar
        if (b.kind === 'steel' && s.charged) this.breakSteel(b);
        // Fırlatılan düşman şalteri açar
        if (b.kind === 'switch' && s.weapon === 'throw') this.hitSwitch(b);
        this.shotHitsWall(s);
    }

    /** Değen çelik bloğu ve ona bitişik tüm çelik blokları kırar. */
    breakSteel(first) {
        const steels = this.blocks.getChildren().filter((b) => b.active && b.kind === 'steel');
        const key = (b) => Math.round(b.x / TILE) + ',' + Math.round(b.y / TILE);
        const map = new Map(steels.map((b) => [key(b), b]));
        const stack = [first], seen = new Set([key(first)]);
        while (stack.length) {
            const b = stack.pop();
            const [cx, cy] = key(b).split(',').map(Number);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const k = (cx + dx) + ',' + (cy + dy);
                if (map.has(k) && !seen.has(k)) { seen.add(k); stack.push(map.get(k)); }
            }
            this.breakBlock(b);
        }
        this.cameras.main.shake(120, 0.004);
        Sfx.play('explode');
    }

    /** Şalter: en yakın şalteri bu olan G kapı bloklarını kaldırır. */
    hitSwitch(sw) {
        if (sw.on) return;
        sw.on = true;
        sw.setTint(0x6aff7a);
        this.fx.pop(sw.x, sw.y, 0x6aff7a);
        const switches = this.blocks.getChildren().filter((b) => b.active && b.kind === 'switch');
        const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        const gates = this.blocks.getChildren().filter((g) => g.active && g.kind === 'gate' &&
            switches.reduce((best, s) => (d2(s, g) < d2(best, g) ? s : best)) === sw);
        gates.sort((a, b) => b.y - a.y).forEach((g, i) => {
            g.body.enable = false;
            this.tweens.add({ targets: g, y: g.y - TILE, alpha: 0, delay: i * 70, duration: 260, onComplete: () => g.destroy() });
        });
        Sfx.play('door');
    }

    enemyShotHitsPlayer(s) {
        if (!s.active) return;
        const hurt = this.player.hurt(s.damage ?? 2, s.x, { freeze: s.freeze, chip: s.chip });
        if (s.onHit) s.onHit(s, this.player);
        else if (hurt && !s.pierce) s.destroy();
    }

    collect(k) {
        if (!k.active) return;
        const d = k.def;
        if (d.hp) this.player.heal(d.hp);
        if (d.energy) {
            let id = this.weapons.current.id;
            if (id === 'buster') {
                const specials = GameState.unlockedWeapons().filter((w) => w !== 'buster');
                id = specials.sort((a, b) => GameState.energy[a] - GameState.energy[b])[0];
            }
            if (id) GameState.energy[id] = Math.min(ENERGY_MAX, GameState.energy[id] + d.energy);
        }
        if (d.life) {
            GameState.lives++;
            GameState.collected = GameState.collected || new Set();
            if (k.saveKey) GameState.collected.add(k.saveKey);
            Sfx.play('oneUp');
        } else Sfx.play('pickup');
        k.destroy();
        this.hud.refresh();
    }

    // =================================================================
    //  BOSS KAPISI VE BOSS
    // =================================================================
    touchDoor() {
        if (this.doorState !== 'idle' || this.player.dead) return;
        if (this.player.x > this.door.x * TILE) return; // sadece soldan
        // v1.4.8: 2. geçişte güç kapısı alınmadan boss kapısına gelinirse önce otomatik güç kapısına gidilir
        const pd = this.powerDoor;
        if (!this.secret && pd && !GameState.owns(pd.ability.id) && GameState.hasWeapon(pd.need)) { this.autoPower(); return; }
        if (this.secret && this.stageId !== SECRET_ORDER[SECRET_ORDER.length - 1]) { this.secretNext(); return; }
        this.doorState = 'walking';
        Sfx.play('door');
        for (const d of this.door.parts) { d.body.enable = false; d.setAlpha(0.25); }
        this.player.locked = true;
        this.player.autoWalk = 1;
        this.weapons.dropHeld(false);   // tutulan düşman boss odasına taşınabilir
        // kamerayı boss odasına kaydır
        const cam = this.cameras.main;
        cam.stopFollow();
        const a = this.arena;
        cam.pan(a.x + a.w / 2, a.y + a.h / 2, 900, 'Sine.easeInOut', true, (c, prog) => {
            if (prog >= 1) {
                // v1.4.3: geniş/uzun ekranda oda ortada kalsın (taşan kısım iki yana eşit)
                const px = Math.max(0, (cam.width - a.w) / 2), py = Math.max(0, (cam.height - a.h) / 2);
                cam.setBounds(a.x - px, a.y - py, a.w + 2 * px, a.h + 2 * py);
                cam.startFollow(this.player, true, 0.18, 0.18);
            }
        });
        // odada kalan düşmanları/mermileri temizle
        this.enemyShots.clear(true, true);
    }

    // =================================================================
    //  GÜÇ KAPISI — boss kapısının birkaç karo solunda, zeminin arka
    //  tarafında. Sadece o bölümün bossunun formuyla (yani bölüme geri
    //  dönünce) YUKARI ile girilir; içeriden yetenek alınır (config/abilities.js).
    // =================================================================
    setupPowerDoor() {
        this.powerDoor = null;
        const boss = BOSSES[this.def.boss];
        const ab = boss && ABILITIES[boss.weapon];
        if (!ab || !this.door) return;
        const d = this.door, rows = this.lv.rows;
        const empty = (x, y) => y >= 0 && y < rows && this.lv.grid[y][x] === '.';   // boş ve nesnesiz
        const solid = (x, y) => y < rows && SOLID_TILES.includes(this.lv.tiles[y][x]);
        for (let cx = d.x - 3; cx >= Math.max(1, d.x - 9); cx--) {
            const fy = d.y2;
            if (!empty(cx, fy) || !empty(cx, fy - 1) || !solid(cx, fy + 1)) continue;
            const floorY = (fy + 1) * TILE;
            const img = this.add.image(cx * TILE + 16, floorY - 32, 'power_door').setDepth(4);
            img.setDisplaySize(40, 64);
            img.backZ = 0.84;          // zeminin arka kenarına yakın, oyuncudan biraz geride
            img.fixedYaw = 0;          // hep kameraya bakar
            img.stageTint = WEAPONS[boss.weapon].color;
            img.open = GameState.owns(ab.id) ? 1 : 0;
            this.powerDoor = { img, need: boss.weapon, ability: ab, x: img.x, floorY };
            return;
        }
    }

    nearPowerDoor() {
        const pd = this.powerDoor, p = this.player;
        return !!pd && this.doorState === 'idle' && !this.powerEntering &&
            Math.abs(p.x - pd.x) < 26 && Math.abs(p.body.bottom - pd.floorY) < 10;
    }

    tryPowerDoor() {
        const pd = this.powerDoor, p = this.player;
        if (GameState.owns(pd.ability.id)) return;
        if (this.weapons.current.id !== pd.need || !p.onGround) {
            Sfx.play('error');
            this.hints.shake();
            return;
        }
        this.enterPowerDoor();
    }

    /** v1.4.8: o bölümün formuna dönüş, güç kapısına geri yürü, gir, gücü al, çık, boss kapısına yürü. */
    autoPower() {
        const pd = this.powerDoor, p = this.player;
        this.doorState = 'auto';
        this.weapons.dropHeld(false);
        p.locked = true;
        p.autoWalk = 0;
        p.body.setVelocityX(0);
        p.invulnUntil = this.time.now + 15000;
        this.hints.hide();
        const walkTo = (x, done) => {
            const t0 = this.time.now;
            const ev = this.time.addEvent({ delay: 30, loop: true, callback: () => {
                if (p.dead) { ev.remove(); return; }
                const dx = x - p.x;
                if (Math.abs(dx) < 6 || this.time.now - t0 > 5000) {
                    ev.remove();
                    p.autoWalk = 0;
                    p.body.setVelocityX(0);
                    if (Math.abs(dx) >= 6) p.x = x;
                    done();
                } else p.autoWalk = Math.sign(dx);
            } });
        };
        const go = () => walkTo(pd.x, () => this.time.delayedCall(250, () => this.enterPowerDoor(() => {
            this.time.delayedCall(1400, () => {
                this.doorState = 'idle';
                p.autoWalk = 1;   // kilitli kalır, boss kapısına yürür (touchDoor devralır)
            });
        })));
        if (this.weapons.current.id !== pd.need) {
            this.weapons.select(pd.need);
            this.time.delayedCall(500, go);
        } else go();
    }

    enterPowerDoor(after) {
        const pd = this.powerDoor, p = this.player, img = pd.img;
        this.powerEntering = true;
        this.weapons.dropHeld();
        p.locked = true;
        p.autoWalk = 0;
        p.body.setVelocity(0, 0);
        p.invulnUntil = this.time.now + 4000;
        this.hints.hide();
        this.powerFx(pd);
        Sfx.play('door');
        this.tweens.add({
            targets: img, open: 1, duration: 650, ease: 'Sine.easeOut',
            onComplete: () => {
                p.x = pd.x;
                p.setVisible(false);
                this.fx.pop(pd.x, pd.floorY - 30, WEAPONS[pd.need].color);
                this.time.delayedCall(1000, () => {
                    GameState.unlock(pd.ability.id);
                    Sfx.play('oneUp');
                    this.hints.gain(pd.ability.name, pd.ability.how);
                    p.setVisible(true);
                    this.fx.pop(pd.x, pd.floorY - 30, 0xffffff);
                    this.powerEntering = false;
                    this.hud.refresh();
                    if (after) { after(); return; }
                    p.locked = false;
                    p.invulnUntil = this.time.now + 600;
                });
            }
        });
    }

    /** Kapı açılırken o formun gücü kapıya etki eder. */
    powerFx(pd) {
        const x = pd.x, y = pd.floorY - 32, fx = this.fx, col = WEAPONS[pd.need].color;
        switch (pd.need) {
            case 'bomba': fx.explosion(x, y + 10, 30); Sfx.play('explode'); break;
            case 'ates': fx.explosion(x, y + 14, 24, 0xff7a1a); Sfx.play('special'); break;
            case 'tas': this.cameras.main.shake(220, 0.006); Sfx.play('stomp'); break;
            case 'buz': Sfx.play('freeze'); break;
            default: Sfx.play('special');
        }
        for (let i = 0; i < 6; i++) {
            this.time.delayedCall(i * 70, () => fx.pop(x + Phaser.Math.Between(-18, 18), y + Phaser.Math.Between(-28, 28), col));
        }
    }

    // =================================================================
    //  İPUCU BALONCUKLARI (ui/Hints.js)
    // =================================================================
    updateHints(time) {
        const p = this.player, H = this.hints;
        if (p.dead || this.intro || this.ending || this.doorState !== 'idle' || this.powerEntering) { H.hide(); return; }
        const form = this.weapons.current.id;
        const pd = this.powerDoor;
        if (pd && !GameState.owns(pd.ability.id) && Math.abs(p.x - pd.x) < 44 && Math.abs(p.body.bottom - pd.floorY) < 24) {
            H.show(pd.x, pd.floorY - 68, pd.need, form === pd.need);
            return;
        }
        if (time > this.hintScanAt) { this.hintScanAt = time + 150; this.hintTarget = this.findObstacle(form); }
        const h = this.hintTarget;
        if (h && h.alive() && !h.ok.includes(form)) H.show(h.x(), h.top(), h.need);
        else H.hide();
    }

    /** Yakındaki, şu anki formla geçilemeyen engel (ve onu açan form). */
    findObstacle(form) {
        const p = this.player, pb = p.body;
        const near = (x, y) => Math.abs(x - p.x) < TILE * 2.6 && Math.abs(y - p.y) < TILE * 2.4;
        const list = [];
        for (const b of this.blocks.getChildren()) {
            if (!b.active || !near(b.x, b.y)) continue;
            if (b.y > pb.bottom && Math.abs(b.x - p.x) < TILE) continue;   // üstünde durduğu
            let need = null, ok;
            if (b.kind === 'rock') need = 'tas';
            else if (b.kind === 'ice') need = 'elektrik';
            else if (b.kind === 'breakable') { need = this.stageId === 'bomba' ? 'ates' : 'bomba'; ok = ['bomba', 'ates']; }
            // yetenek isteyenler: çelik = ŞARJLI VURUŞ (Elektrik), şalter/kapı = TUT-AT (Taş); yetenek alınınca balon çıkmaz
            else if (b.kind === 'steel' && !GameState.has('charge')) { need = 'elektrik'; ok = []; }
            else if ((b.kind === 'switch' || (b.kind === 'gate' && b.body.enable)) && !GameState.has('grab')) { need = 'tas'; ok = []; }
            if (need) list.push({ need, ok: ok || [need], alive: () => b.active, x: () => b.x, top: () => b.y - 18 });
        }
        for (const h of this.hazards) {
            if (h instanceof ElectricBeam && !h.cut) {
                const c = h.cells.reduce((a, k) => Math.abs(k.x * TILE + 16 - p.x) + Math.abs(k.y * TILE + 16 - p.y) <
                    Math.abs(a.x * TILE + 16 - p.x) + Math.abs(a.y * TILE + 16 - p.y) ? k : a);
                const top = Math.min(...h.cells.map((k) => k.y)) * TILE;
                if (near(c.x * TILE + 16, c.y * TILE + 16)) list.push({ need: 'kesici', ok: ['kesici'], alive: () => !h.cut, x: () => c.x * TILE + 16, top: () => Math.max(top, p.y - 70) });
            } else if (h instanceof FirePillar && !h.frozen) {
                const x = h.cell.x * TILE + 16, y = h.cell.y * TILE;
                if (near(x, y)) list.push({ need: 'buz', ok: ['buz'], alive: () => !h.frozen, x: () => x, top: () => y - 6 });
            }
        }
        for (const e of this.enemies.getChildren()) {
            if (e.active && e.texKey === 'saw' && near(e.x, e.y)) list.push({ need: 'tas', ok: ['tas'], alive: () => e.active, x: () => e.x, top: () => e.y - 20 });
        }
        let best = null, bd = Infinity;
        for (const o of list) {
            if (o.ok.includes(form)) continue;
            const d = Math.abs(o.x() - p.x) + Math.abs(o.top() - p.y) * 0.5;
            if (d < bd) { bd = d; best = o; }
        }
        return best;
    }

    // =================================================================
    //  GİZLİ BÖLÜM (v1.4.7)
    // =================================================================
    /** Bossa giden kontrol noktasından bir öncekinden başla; arkasına geri dönülmeyen duvar koy. */
    secretSetup(lv) {
        const o = lv.objects, cps = o.checkpoints;
        if (!cps.length) return;
        const i = Math.max(0, cps.length - 2);
        if (this.checkpointIndex < i) this.checkpointIndex = i;
        const wx = Math.max(0, cps[i].x - 4);
        for (let y = 0; y < lv.rows; y++) {
            lv.tiles[y][wx] = T.SOLID;
            const g = lv.grid[y];
            if (typeof g === 'string') lv.grid[y] = g.slice(0, wx) + '#' + g.slice(wx + 1);
            else g[wx] = '#';
        }
        o.enemies = o.enemies.filter((c) => c.x > wx);
    }

    /** 1-5. bölümün boss kapısı: sıradaki bölümün son kısmına geç. */
    secretNext() {
        this.doorState = 'next';
        Sfx.play('door');
        this.player.locked = true;
        this.player.invulnUntil = this.time.now + 99999;
        this.weapons.dropHeld(false);
        const next = SECRET_ORDER[SECRET_ORDER.indexOf(this.stageId) + 1];
        this.cameras.main.fadeOut(600, 0, 0, 0);
        this.time.delayedCall(650, () => this.scene.start('Game', { stage: next, secret: true }));
    }

    closeDoorAndStartBoss() {
        this.doorState = 'closed';
        this.player.autoWalk = 0;
        for (const d of this.door.parts) { d.body.enable = true; d.setAlpha(1); }
        Sfx.play('door');
        this.spawnBoss();
    }

    bossConfig(phaseIndex) {
        if (this.secret) {
            const m = DOKTOR_MECH;
            return { damageKey: m.damageKey, name: m.label, texture: m.texture, hp: m.hp, contactDamage: m.contactDamage, color: DOKTOR.color, classKey: m.key };
        }
        if (this.def.boss === 'doktor') {
            const ph = DOKTOR.phases[phaseIndex];
            return { damageKey: ph.key, name: ph.label, texture: ph.texture, hp: ph.hp, contactDamage: ph.contactDamage, color: DOKTOR.color, classKey: ph.key };
        }
        const b = BOSSES[this.def.boss];
        return { damageKey: b.id, name: b.name, texture: b.texture, hp: b.hp, contactDamage: b.contactDamage, color: b.color, classKey: b.id };
    }

    spawnBoss() {
        const cfg = this.bossConfig(this.bossPhase);
        const Cls = BOSS_CLASSES[cfg.classKey];
        const a = this.arena;
        const flying = cfg.classKey === 'doktor2';
        const y = flying ? a.floorY - 140 : a.y + 60;
        const boss = this.boss = new Cls(this, a.spawnX, y, cfg);
        const P = this.physics;
        this.bossColliders = [
            P.add.collider(boss, this.layer),
            P.add.collider(boss, this.blocks),
            P.add.collider(boss, this.doors),
            P.add.overlap(this.player, boss, (pl, b) => { if (b.harmful) pl.hurt(b.contactDamage, b.x); }),
            P.add.overlap(boss, this.playerShots, (b, s) => this.bossHitByShot(b, s))
        ];
        // isim yazısı
        const name = this.add.text(this.scale.width / 2, this.scale.height / 2 - 60, cfg.name, {
            fontFamily: 'Anton', fontSize: '20px', color: '#ffffff', stroke: '#04192c', strokeThickness: 5, resolution: 2
        }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
        this.player.locked = true;
        const begin = () => {
            this.hud.showBoss(cfg.hp, cfg.color);
            this.hud.fillBoss(cfg.hp, () => {
                name.destroy();
                this.player.locked = false;
                boss.startFight();
            });
        };
        if (flying) this.time.delayedCall(600, begin);
        else {
            // boss yukarıdan düşer, yere inince çubuk dolar
            const wait = this.time.addEvent({
                delay: 50, loop: true, callback: () => {
                    if (boss.onGround) { wait.remove(); Sfx.play('stomp'); this.time.delayedCall(300, begin); }
                }
            });
        }
    }

    onBossDefeated(boss) {
        this.enemyShots.clear(true, true);
        this.player.locked = true;
        this.player.invulnUntil = this.time.now + 99999;
        // Doktor'un ikinci aşaması
        if (this.def.boss === 'doktor' && this.bossPhase < DOKTOR.phases.length - 1) {
            this.time.delayedCall(1900, () => {
                this.bossColliders.forEach((c) => c.destroy());
                boss.destroy();
                this.bossPhase++;
                this.player.invulnUntil = 0;
                this.hud.hideBoss();
                this.spawnBoss();
            });
            return;
        }
        this.ending = true;
        if (boss.fled) {
            const txt = this.add.text(this.scale.width / 2, this.scale.height / 2 - 60, t('fled'), {
                fontFamily: 'Anton', fontSize: '26px', color: '#ffda6b', stroke: '#04192c', strokeThickness: 6, resolution: 2
            }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
            this.tweens.add({ targets: txt, scale: 1.12, duration: 420, yoyo: true, repeat: 3 });
        }
        this.time.delayedCall(1600, () => Sfx.play('victory'));
        this.time.delayedCall(3600, () => {
            if (this.secret) {
                GameState.secretDone = true;
                GameState.save();
                Ads.interstitial().then(() => this.scene.start('Ending', { secret: true }));
            } else if (this.def.boss === 'doktor') {
                GameState.finished = true;
                GameState.save();
                Ads.interstitial().then(() => this.scene.start('Ending', { fled: !!boss.fled }));
            } else {
                GameState.defeat(this.def.boss);
                GameState.refillEnergy();
                this.scene.start('WeaponGet', { boss: this.def.boss });
            }
        });
    }

    /** Reklam izlet: o sırada oyun durur; reklam kapanınca devam eder. true = ödül kazanıldı. */
    async watchAd(kind) {
        this.scene.pause();
        const ok = await Ads[kind]();
        if (this.sys.isPaused()) {
            this.scene.resume();
            this.player.invulnUntil = Math.max(this.player.invulnUntil || 0, this.time.now + 800);
        }
        return ok;
    }

    /** Duraklatma menüsünü açar (pause tuşu, Android geri tuşu, uygulama arka plana gidince). true = açıldı. */
    openPause() {
        const p = this.player;
        if (!this.sys.isActive() || this.intro || !p || p.locked || p.dead || this.ending || Ads.showing) return false;
        this.scene.launch('Pause', { from: 'Game' });
        this.scene.pause();
        return true;
    }

    /** Karakter listesini açar (silah tuşu basılı tutulunca). Açıkken oyun durur. */
    openForms() {
        const p = this.player;
        if (this.forms || !this.sys.isActive() || this.intro || !p || p.locked || p.dead || this.ending || Ads.showing) return false;
        this.scene.pause();
        this.forms = new FormPicker(this, () => {
            this.forms = null;
            if (this.sys.isPaused()) this.scene.resume();
        });
        return true;
    }

    onPlayerDeath() {
        this.weapons.dropHeld();
        this.time.delayedCall(2300, () => {
            GameState.lives--;
            if (GameState.lives < 0) {
                GameState.lives = PLAYER.startLives;
                this.scene.start('GameOver', { stage: this.stageId, checkpoint: this.checkpointIndex, secret: this.secret });
            } else {
                this.scene.restart({ stage: this.stageId, checkpoint: this.checkpointIndex, secret: this.secret });
            }
        });
    }

    // =================================================================
    //  ANA DÖNGÜ
    // =================================================================
    update(time, delta) {
        if (this.farCam.update(delta)) return;
        this.adOffer.update(delta);
        const p = this.player;
        const c = Controls;

        if (c.pressed.pause && this.openPause()) return;

        if (!p.locked && !p.dead) {
            if (c.pressed.shoot) this.weapons.shootPressed();
            if (c.pressed.grab) this.weapons.special();
            if (c.pressed.prev) this.weapons.cycle(-1);
            if (c.pressed.next) this.weapons.cycle(1);
            if (c.pressed.forms && this.openForms()) return;
        }

        if (c.pressed.up && !p.locked && !p.dead && !this.intro && this.nearPowerDoor()) this.tryPowerDoor();

        this.updateSpawns();
        p.update(time, delta);
        this.weapons.update(delta);
        this.hud.tick();
        this.perks.update(time);
        for (const bc of this.blinks) bc.update(time);
        if (this.boss && !this.boss.dead) this.boss.update(time, delta);
        const view = this.cameras.main.worldView;
        for (const h of this.hazards) {
            const x = (h.cell || h.cells[0]).x * TILE;
            h.gfx.visible = x >= view.left - TILE && x <= view.right + TILE;
            if (h.gfx.visible || h.frozen) h.update(time);
        }

        // kontrol noktası
        const cps = this.lv.objects.checkpoints;
        for (let i = this.checkpointIndex + 1; i < cps.length; i++) {
            const cp = cps[i];
            if (p.x <= cp.x * TILE || p.dead) break;
            this.checkpointIndex = i;
            this.hud.showSection();
            this.fx.pop(cp.x * TILE + 16, cp.y * TILE + 16, 0x40ff90);
        }

        this.updateHints(time);

        // kapıdan geçiş bitti mi
        if (this.doorState === 'walking' && p.body.left > (this.door.x + 1) * TILE + 12) this.closeDoorAndStartBoss();
    }
}

