import { machines } from './machines.js';
import { model } from './workshop.js';
import { crew, SUITS } from './crew.js';
export { setModelScene } from './workshop.js';

export const BUILDERS = { player: () => crew('buster') };
for (const id of Object.keys(SUITS)) {
    if (id === 'buster') continue;
    BUILDERS['player_' + id] = () => crew(id);
    BUILDERS['boss_' + id] = () => crew(id, true);
}
export const TEXTURED_BOXES = { platform: { d: 28 }, door: { d: 32 }, breakable: { d: 32 }, ice_block: { d: 32 },
    steel_block: { d: 32 }, gate_block: { d: 32 }, switch_block: { d: 32 } };
export const GLOW_CARDS = new Set(['explosion','spark','bolt','slam_ring']);
for (const [name, build] of Object.entries(machines)) BUILDERS[name] = () => model(name, build);
