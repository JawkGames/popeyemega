// =====================================================================
//  3D MODEL DIŞA AKTARMA ARACI — export3d.html sayfası kullanır.
//  npm run dev  →  tarayıcıda /export3d.html aç. Her modeli .glb ve
//  önizleme .png olarak indirebilirsin (Blender, Unity vb. açar).
//  1 Babylon birimi = 1 karo (32 px). Modeller +x yönüne (sağa) bakar.
// =====================================================================
import {
    Engine, Scene, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, Color3, Color4
} from '@babylonjs/core';
import { GLTF2Export } from '@babylonjs/serializers/glTF';
import { BUILDERS, setModelScene } from './models.js';

const canvas = document.getElementById('c');
export const MODEL_NAMES = Object.keys(BUILDERS);

function toBase64(buf) {
    let s = ''; const b = new Uint8Array(buf);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
}

// aynı tuvali kullandıkları için işler sırayla yapılır
let queue = Promise.resolve();
export function exportModel(name) {
    const job = queue.then(() => exportModelNow(name));
    queue = job.catch(() => {});
    return job;
}

/** Bir modeli üretir; { png: dataURL, glb: Blob } döndürür. */
async function exportModelNow(name) {
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, alpha: true });
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);
    setModelScene(scene);
    const root = BUILDERS[name]();
    root.name = name;
    root.computeWorldMatrix(true);
    root.getChildMeshes().forEach((m) => m.computeWorldMatrix(true));
    const { min, max } = root.getHierarchyBoundingVectors(true);
    const center = min.add(max).scale(0.5);
    const size = Math.max(max.subtract(min).length(), 0.2);

    const cam = new ArcRotateCamera('cam', -Math.PI / 2 + 0.55, 1.2, size * 1.55, center, scene);
    cam.minZ = 0.01; cam.fov = 0.7;
    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.4), scene);
    hemi.intensity = 0.8; hemi.groundColor = new Color3(0.35, 0.35, 0.45);
    const sun = new DirectionalLight('sun', new Vector3(-0.5, -0.8, 0.6), scene);
    sun.intensity = 0.7;

    await scene.whenReadyAsync();
    scene.render(); scene.render();
    const png = canvas.toDataURL('image/png');

    const glbData = await GLTF2Export.GLBAsync(scene, name, {
        shouldExportNode: (n) => n !== cam && n !== hemi && n !== sun,
    });
    const glb = glbData.glTFFiles[name + '.glb'];
    engine.dispose();
    return { png, glb };
}

function download(href, file) {
    const a = document.createElement('a'); a.href = href; a.download = file; a.click();
}

// Playwright / otomasyon için: base64 döndürür
window.__exportModelB64 = async (name) => {
    const { png, glb } = await exportModel(name);
    return { png, glb: toBase64(await glb.arrayBuffer()) };
};
window.__MODEL_NAMES = MODEL_NAMES;

// sayfa arayüzü
const list = document.getElementById('list');
for (const name of MODEL_NAMES) {
    const d = document.createElement('div'); d.className = 'm';
    d.innerHTML = `<img alt=""><div>${name}</div><button data-k="glb">GLB</button><button data-k="png">PNG</button>`;
    list.appendChild(d);
    const img = d.querySelector('img');
    exportModel(name).then(({ png }) => { img.src = png; });
    d.querySelector('[data-k=glb]').onclick = async () => {
        const { glb } = await exportModel(name); download(URL.createObjectURL(glb), name + '.glb');
    };
    d.querySelector('[data-k=png]').onclick = async () => {
        const { png } = await exportModel(name); download(png, name + '.png');
    };
}
document.getElementById('all').onclick = async () => {
    for (const name of MODEL_NAMES) {
        const { glb } = await exportModel(name); download(URL.createObjectURL(glb), name + '.glb');
        await new Promise((r) => setTimeout(r, 300));
    }
};
