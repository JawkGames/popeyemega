// =====================================================================
//  3D MODELLERİ TARAYICISIZ DIŞA AKTARIR (Node + NullEngine)
//  Kullanım:  node tools/export-models.mjs enemy_turret enemy_hardhat ...
//             node tools/export-models.mjs --all
//  Her model için  models-export/<ad>.glb  yazılır (tarayıcıdaki /export3d.html
//  ile bayt bayt aynı çıkar). --png verilirse önizleme resmi de üretilir:
//  models-export/onizleme/<ad>.png  (python3 + numpy + Pillow gerekir,
//  tools/render-preview.py basit bir yazılım çizicisidir).
//  Bir modeli koddan değiştirince bunu çalıştır, yoksa  npm run check-models  düşer.
// =====================================================================
import { writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NullEngine, Scene, VertexBuffer, Vector3 } from '@babylonjs/core';
import { GLTF2Export } from '@babylonjs/serializers/glTF/index.js';
import { BUILDERS, setModelScene } from '../src/three-d/models.js';

const args = process.argv.slice(2);
const png = args.includes('--png');
let names = args.filter((a) => !a.startsWith('--'));
if (args.includes('--all')) names = Object.keys(BUILDERS);
const tmp = mkdtempSync(join(tmpdir(), 'models-'));

for (const name of names) {
    if (!BUILDERS[name]) { console.error('model yok:', name); process.exitCode = 1; continue; }
    const engine = new NullEngine();
    const scene = new Scene(engine);
    setModelScene(scene);
    const root = BUILDERS[name]();
    root.name = name;
    const d = await GLTF2Export.GLBAsync(scene, name, {});
    writeFileSync(`models-export/${name}.glb`, Buffer.from(await d.glTFFiles[name + '.glb'].arrayBuffer()));
    if (png) {
        root.computeWorldMatrix(true);
        const meshes = [];
        for (const m of root.getChildMeshes()) {
            m.computeWorldMatrix(true);
            const w = m.getWorldMatrix();
            const p = m.getVerticesData(VertexBuffer.PositionKind), nr = m.getVerticesData(VertexBuffer.NormalKind);
            const c = m.getVerticesData(VertexBuffer.ColorKind), idx = m.getIndices();
            if (!p || !idx) continue;
            const wp = [], wn = [];
            for (let i = 0; i < p.length; i += 3) {
                const v = Vector3.TransformCoordinates(new Vector3(p[i], p[i + 1], p[i + 2]), w); wp.push(v.x, v.y, v.z);
                const q = Vector3.TransformNormal(new Vector3(nr[i], nr[i + 1], nr[i + 2]), w).normalize(); wn.push(q.x, q.y, q.z);
            }
            const mat = m.material;
            meshes.push({ p: wp, n: wn, c: c ? Array.from(c) : null, i: Array.from(idx),
                diff: mat?.diffuseColor ? [mat.diffuseColor.r, mat.diffuseColor.g, mat.diffuseColor.b] : [1, 1, 1],
                emis: mat?.emissiveColor ? [mat.emissiveColor.r, mat.emissiveColor.g, mat.emissiveColor.b] : [0, 0, 0],
                alpha: mat?.alpha ?? 1, unlit: !!mat?.disableLighting });
        }
        const json = join(tmp, name + '.json');
        writeFileSync(json, JSON.stringify(meshes));
        execFileSync('python3', ['tools/render-preview.py', json, `models-export/onizleme/${name}.png`], { stdio: 'inherit' });
    }
    engine.dispose();
    console.log('✓', name);
}
