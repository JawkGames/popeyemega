import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { NullEngine, Scene } from '@babylonjs/core';
import { BUILDERS, setModelScene, GLOW_CARDS, TEXTURED_BOXES } from '../src/three-d/models.js';
import { armourFX, discharge, projectileFX } from '../src/three-d/energy.js';
import { fireVolume } from '../src/three-d/combustion.js';
import { piers } from '../src/three-d/backdrop.js';
import { LEVELS } from '../src/levels/index.js';
import { assembleGrid } from '../src/systems/LevelBuilder.js';
import { ASSETS } from '../src/config/assets.js';
import { WEAPON_ORDER, BOSS_DAMAGE } from '../src/config/weapons.js';
import { BOSSES } from '../src/config/bosses.js';
import { suit, suitName, photo } from '../src/ui/menu.js';

const engine = new NullEngine();
const scene = new Scene(engine);
setModelScene(scene);

for (const small of [false, true]) {
    const fire = fireVolume(scene, small);
    assert.equal(fire.mesh.material.getActiveTextures().length, 0);
    const start = fire.mesh.getVerticesData('position').slice();
    fire.update(.15);
    const end = fire.mesh.getVerticesData('position');
    assert(end.every(Number.isFinite));
    assert(end.some((v, i) => i % 3 === 2 && Math.abs(v - start[i]) > .001));
    const frozen=end.slice();
    fire.update(.16,true);
    fire.update(.52,true);
    assert.deepEqual(fire.mesh.getVerticesData('position'),frozen);
    fire.mesh.dispose();
}
for (const key of Object.keys(ASSETS)) {
    if (key === 'flame') continue; // dynamic volume checked above
    assert(BUILDERS[key] || TEXTURED_BOXES[key] || GLOW_CARDS.has(key), '3D görünüm eksik: ' + key);
}
for (const id of WEAPON_ORDER) {
    assert(suitName(id) && BUILDERS[suit(id)], id);
    if (id !== 'buster') assert(Object.values(BOSSES).some(b => b.weapon === id), id);
}

assert.equal(BOSS_DAMAGE.kesici.kesici, BOSS_DAMAGE.buster.kesici);
const rigCounts = {
    enemy_flyer: { wing: 2, visor: 0 }, enemy_crawler: { wheel: 6, 'drv_rush_sa_0.08': 1 },
    saw: { spin: 1 }, cutter: { spin: 1 }
};
for (const [key, build] of Object.entries(BUILDERS)) {
    const root = build();
    const { min, max } = root.getHierarchyBoundingVectors(true);
    assert([max.x-min.x, max.y-min.y, max.z-min.z].every(x => Number.isFinite(x) && x>0), key);
    if (key.startsWith('player') || key.startsWith('boss_')) {
        assert(existsSync('public/' + photo(key)), key);
        if (!key.startsWith('boss_doktor')) {
            const joints = root.getDescendants().map(p => p.name);
            for (const part of ['legL','legR','armF','armB','head','chest']) assert(joints.includes(part), key+' '+part);
        }
    }
    for (const [name, count] of Object.entries(rigCounts[key] || {})) {
        assert.equal(root.getDescendants().filter(n => n.name === name).length, count, key+' '+name);
    }
    const file = readFileSync('models-export/'+key+'.glb');
    assert.equal(file.toString('ascii',0,4),'glTF');
    assert.equal(file.readUInt32LE(8),file.length,key);
    const json = JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
    assert.equal(json.meshes.length,root.getChildMeshes().length,key);
    assert(existsSync('models-export/onizleme/'+key+'.png'),key);
    if (/^(player|boss)_(ates|elektrik|buz)$/.test(key)) {
        const effects=armourFX(root);
        assert(effects.length>0, key+' efekt');
        for(const update of effects) update(.32);
    }
    if(key.startsWith('boss_doktor')) {
        assert(root.getDescendants().some(n=>n.name==='scientist'));
        assert.equal(root.getDescendants().filter(n=>n.name==='spectacle').length,2);
    }
    if(key.startsWith('player')) assert(root.getDescendants().some(n=>n.name==='fore' && n.parent.name==='armF'));
    const update=key==='bullet'?discharge(root,1):projectileFX(root,key);
    if(update) {
        const before=update.mesh.getVerticesData('position').slice();
        update(.63);
        const after=update.mesh.getVerticesData('position');
        assert(after.every(Number.isFinite) && after.some((v,i)=>v!==before[i]),key+' iz');
    }
    root.dispose();
}
// Sütunların en uzun haritanın sonuna kadar devam ettiğini de kontrol et.
for (const level of Object.values(LEVELS)) {
    const grid = assembleGrid(level);
    const cols = grid[0].length, rows = grid.length;
    const columns = piers(cols, rows, level.id, level.theme);
    const { min, max } = columns.getHierarchyBoundingVectors(true);
    assert(min.x <= 0 && max.x >= cols - 2 && min.y <= -rows && min.z > 1, level.id);
    columns.dispose();
}
engine.dispose();
console.log('✓ ' + Object.keys(BUILDERS).length + ' model, ' + WEAPON_ORDER.length + ' zırh');
