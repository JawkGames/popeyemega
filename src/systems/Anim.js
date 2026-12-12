// =====================================================================
//  ANİMASYONLAR — config/assets.js'deki frames / fps / poses alanlarından
//  Phaser animasyonlarını üretir. Tek kare görsel koyarsan hiçbir şey yapmaz.
// =====================================================================
import { ASSETS } from '../config/assets.js';

function sheetOk(scene, key, a) {
    if (!a.frames || a.frames < 2 || !scene.textures.exists(key)) return false;
    // frameTotal, Phaser'ın gizli __BASE karesini de sayar
    return scene.textures.get(key).frameTotal - 1 >= a.frames;
}

/** Boot'ta bir kez çağrılır. */
export function createAnims(scene) {
    for (const [key, a] of Object.entries(ASSETS)) {
        if (!sheetOk(scene, key, a)) continue;
        if (a.poses) {
            for (const [pose, list] of Object.entries(a.poses)) {
                const k = key + '_' + pose;
                if (!scene.anims.exists(k)) {
                    scene.anims.create({ key: k, frames: list.map((i) => ({ key, frame: i })), frameRate: a.fps || 6, repeat: -1 });
                }
            }
        } else if (!scene.anims.exists(key + '_loop')) {
            scene.anims.create({
                key: key + '_loop',
                frames: scene.anims.generateFrameNumbers(key, { start: 0, end: a.frames - 1 }),
                frameRate: a.fps || 6,
                repeat: a.once ? 0 : -1
            });
        }
    }
}

/** Sürekli dönen animasyon (düşman, mermi, toplanabilir). */
export function playLoop(sprite, key) {
    const a = ASSETS[key];
    if (!a || a.poses || a.once || !sprite.anims) return;
    const k = key + '_loop';
    if (sprite.scene.anims.exists(k)) sprite.play(k, true);
}

/** Duruma göre poz (oyuncu, boss). Aynı poz zaten oynuyorsa dokunmaz. */
export function playPose(sprite, key, pose) {
    if (!sprite.anims) return;
    const k = key + '_' + pose;
    if (!sprite.scene.anims.exists(k)) return;
    if (sprite.anims.currentAnim?.key !== k || !sprite.anims.isPlaying) sprite.play(k, true);
}

export function hasPoses(key) { return !!ASSETS[key]?.poses; }
