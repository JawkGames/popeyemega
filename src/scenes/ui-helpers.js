// Menü sahneleri için küçük yardımcılar.
export const FONT = { fontFamily: 'monospace', color: '#ffffff', stroke: '#000000', strokeThickness: 3 };

export function text(scene, x, y, str, size = 14, extra = {}) {
    return scene.add.text(x, y, str, { ...FONT, fontSize: size + 'px', ...extra }).setOrigin(0.5);
}

/** Sahne açıldıktan kısa süre sonra girişi kabul et (önceki sahnedeki basış taşmasın). */
export function inputGuard(scene, ms = 450) {
    const t = scene.time.now + ms;
    return () => scene.time.now > t;
}

export function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }
