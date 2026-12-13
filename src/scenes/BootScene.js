// Açılış: kendi görsellerin varsa yükler, yoksa basit şekilleri üretir.
import Phaser from 'phaser';
import { ASSETS, TILESET } from '../config/assets.js';
import { generatePlaceholders } from '../systems/Textures.js';
import { createAnims } from '../systems/Anim.js';
import { GameState } from '../systems/GameState.js';

export class BootScene extends Phaser.Scene {
    constructor() { super('Boot'); }

    preload() {
        for (const key of ['basalt','glacier']) this.load.image(key, 'assets/materials/'+key+'.webp');
        for (const [key, a] of Object.entries(ASSETS)) {
            if (!a.url) continue;
            // frames > 1 ise yan yana kareli sprite sheet
            if (a.frames > 1) this.load.spritesheet(key, a.url, { frameWidth: a.w, frameHeight: a.h });
            else this.load.image(key, a.url);
        }
        if (TILESET.url) this.load.image('tileset_custom', TILESET.url);
        for (const [id, url] of Object.entries(TILESET.perStage || {})) if (url) this.load.image('tileset_' + id, url);
        this.load.on('loaderror', (file) => console.warn('Görsel yüklenemedi, şekil kullanılacak:', file.key));
    }

    create() {
        generatePlaceholders(this);
        createAnims(this);
        GameState.load();
        this.scene.launch('Touch');
        this.scene.start('Title');
    }
}
