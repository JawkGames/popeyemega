import { VIEW } from '../config/game.js';
import { block, drum, joint, lit, model } from './workshop.js';

// Bir sıra yarım tuğla kayar. Desen hem örgünün hem de her üç sıradaki
// metal kuşağın tam katı olmalı ki kamera iki yönde de iz bırakmadan aksın.
const WIDTH = 384, HEIGHT = 162;
const BRICK = 24, ROW = 9;

function masonry(theme, scale) {
    const tile = document.createElement('canvas');
    tile.width = WIDTH * scale;
    tile.height = HEIGHT * scale;
    const ctx = tile.getContext('2d');
    ctx.scale(scale, scale);
    const fill = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    };
    function shade(y, h, ...colors) {
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        return g;
    }

    const paint = '#' + theme.solid.toString(16).padStart(6, '0');
    const base = '#' + theme.bg.toString(16).padStart(6, '0');
    let seed = 911;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    fill(0, 0, WIDTH, HEIGHT, base);
    fill(0, 0, WIDTH, HEIGHT, '#030a1680');
    for (let y = 0; y < HEIGHT; y += ROW) {
        const face = shade(y, ROW, paint + '54', paint + '37', paint + '22');
        for (let col = 0; col < WIDTH / BRICK; col++) {
            const x = col * BRICK - (y / ROW % 2) * BRICK / 2;
            const patina = random() * .22;
            // Aynı tuğlanın sol kenardan taşan yarısını sağda tamamla.
            for (const u of x < 0 ? [x, x + WIDTH] : [x]) {
                fill(u + .6, y + .6, BRICK - .6, ROW - .6, base);
                fill(u + .6, y + .6, BRICK - .6, ROW - .6, face);
                fill(u + .6, y + .6, BRICK - .6, ROW - .6, 'rgba(0,7,19,' + patina + ')');
                fill(u + .8, y + .6, BRICK - 1.2, .45, '#c4eaff24');
                fill(u + .6, y + 1, .4, ROW - 1.4, '#c4eaff16');
                fill(u + 1, y + ROW - .6, BRICK - 1, .6, '#01081738');
            }
        }
    }
    for (let i = 0; i < 9200; i++) {
        fill(random() * WIDTH, random() * HEIGHT, random() * 1.3, .32, i % 2 ? '#00081926' : '#e2efff0e');
    }
    for (let y = ROW * 2; y < HEIGHT; y += ROW * 3) {
        fill(0, y + 3, WIDTH, 6, shade(y + 3, 6, '#01081cb8', '#01081c00'));
        fill(0, y, WIDTH, 4, paint + '5e');
        fill(0, y, WIDTH, 4, shade(y, 4, '#e1f4ff42', '#12294619', '#00091980'));
        fill(0, y + 3.75, WIDTH, .7, '#051021c0');
        for (let x = 0; x < WIDTH; x += 12) {
            fill(x + 3, y + 3.45, 6, 1.7, '#0a1322c0');
            fill(x + 3, y + 3.45, 6, .62, paint + '73');
        }
        for (let x = (y / ROW % 2) * 48; x < WIDTH; x += 96) {
            fill(x, y, 1, 4, '#0612269e');
            for (const u of [x + 3, (x + 94) % WIDTH]) {
                fill(u - .8, y + 1.1, 1.6, 1.9, '#031126ac');
                fill(u - .5, y + 1.1, 1, 1, '#d3edff58');
            }
        }
    }
    return tile;
}

// Deseni bölüm yüklenirken bir kez çiz. Fazladan bir tekrar payı, yürürken
// yalnızca katmanı taşımaya yeter. Kamera durunca duvar da durur.
export function brickWall(element, theme) {
    const canvas = document.createElement('canvas');
    const w = VIEW.w + WIDTH, h = VIEW.h + HEIGHT;   // v1.4.3: ekran boyuna göre (tam ekran)
    const scale = Math.min(3, Math.max(2, Math.ceil(window.innerWidth * window.devicePixelRatio / VIEW.w)));
    canvas.width = w * scale;
    canvas.height = h * scale;
    canvas.style.width = 100 * w / VIEW.w + '%';
    canvas.style.height = 100 * h / VIEW.h + '%';
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = ctx.createPattern(masonry(theme, scale), 'repeat');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    element.prepend(canvas);
    const wrap = (v, period) => ((v % period) + period) % period;
    return (x, y, playerX) => {
        // Kamera ekran sınırındayken bile ilk adımlar hafifçe hissedilir.
        const dx = -100 * wrap(.36 * x + .10 * playerX, WIDTH) / w;
        const dy = -100 * wrap(.46 * y, HEIGHT) / h;
        canvas.style.transform = `translate3d(${dx}%, ${dy}%, 0)`;
    };
}

// Sütunlar gerçek sahnede duvarla parkurun arasında, kendi derinliklerinde kayar.
// Görüş alanı dışındaki sütunları elemek için kısa gruplar halinde birleştir.
export function piers(cols, rows, stage, theme) {
    const ice = stage === 'buz';
    const frame = model('piers', parent => {
        let root, end = -Infinity;
        let seed = ice ? 46 : theme.solid % 233280;
        const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
        for (let x = -3; x < cols + 14; x += 8.2 + random() * 5.7) {
            if (x > end) {
                root = joint(parent, 'pierGroup');
                end = x + 42;
            }
            const z = 7 + random() * 3.8;
            const top = -Math.floor(random() * (rows - 1)) + 1.7;
            const w = 1.2 + random() * 1.1;
            const h = rows + 4 + top;
            const center = top - h / 2;
            block(root, x, center, z, w, h, 1.45, 0x25334a);
            block(root, x, center, z - .73, w * .77, h, .1, theme.solid);
            block(root, x, center, z - .8, w * .5, h, .09, 0x182237);
            // Kiriş üzerindeki kablo kanalları ve servis lambası yuvaları.
            for(const sign of [-1,1]){
                const px=x+sign*w*.28;
                drum(root,px,center,z-.89,.105,.105,h,0x112033,undefined,0,8);
                drum(root,px,center,z-.935,.05,.05,h,0x8da1a9,undefined,0,6);
            }
            const pipe = w * .17;
            drum(root, x, center, z - .85, pipe, pipe, h, 0x516479, undefined, 0, 10);
            for (const side of [-1, 1]) {
                block(root, x + side * w * .42, center, z - .78, .08, h, .18, 0x8897a4);
            }
            for (let y = top - .6; y > -rows - 4; y -= 3.45) {
                block(root,x,y-.71,z-.96,.54,.31,.12,0x0c1424);
                block(root,x,y-.68,z-1.04,.39,.069,.03,theme.accent,lit);
                for(const s of [-1,1]) block(root,x+s*w*.31,y-.37,z-.92,.19,.62,.23,0x445878,undefined,s*.57);
                block(root, x, y - .17, z, w + .12, .45, 1.86, 0x0a1528);
                block(root, x, y, z, w + .2, .32, 2.13, 0x4f6071);
                block(root, x, y + .16, z, w + .22, .05, 2.16, 0x92a6be);
                block(root, x, y - .3, z, w * .38, .22, 2.15, 0x303f50);
                for (const side of [-1, 1]) {
                    block(root, x + side * w * .42, y, z - 1.08, .12, .12, .09, 0x93a4b0);
                }
            }
            block(root, x, top - .14, z, w + .24, .48, 2.22, ice ? 0xa5d6ec : 0x435367);
            block(root, x, top - .6, z - 1.08, w * .57, .17, .06, 0x091221);
            block(root, x, top - .6, z - 1.12, w * .51, .055, .04, theme.accent, lit);
            if (ice) {
                block(root, x, top + .08, z, w + .26, .07, 2.26, 0xe4f6ff);
                for (let i = 0; i < 7; i++) {
                    const length = .15 + random() ** 2 * .86;
                    drum(root, x + w * (i - 3) / 7, top - .31 - length / 2, z - 1.16,
                        .18, .01, length, 0xadd9ec, undefined, 0, 5);
                }
            }
        }
    });
    frame.scaling.setAll(1);
    return frame;
}
