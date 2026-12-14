import { GAME_HEIGHT, VIEW } from '../config/game.js';

// Bölüm arka planı: uzak manzara + orta katman + yakın duvar, üç ayrı hızda kayar.
// Her bölüm Temel Reis dünyasına özgü kendi manzarasını boyar (tersane vinçleri,
// taş ocağı, trafo direkleri, buzullar, yanardağ, cephanelik, Doktor'un kalesi).
// Katmanlar bölüm yüklenirken bir kez çizilir; oyun sırasında sadece taşınır.
const P = 640;                 // yatay tekrar boyu (oyun pikseli)
const H = GAME_HEIGHT * 1.3;   // dikey pay: orta katman hafifçe yukarı/aşağı kayar
const TAU = Math.PI * 2;

function rng(seed) {
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// Desenin iki ucunda kesilen şekli öbür uçta tamamla.
function wrap(x, w, draw) {
    draw(x);
    if (x + w > P) draw(x - P);
    if (x - w < 0) draw(x + P);
}

function grad(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
}

// Tam sayı frekanslı dalgalar: sırt çizgisi tekrar boyunda dikişsiz birleşir.
function ridge(ctx, r, base, amp, color, waves = [2, 3, 5, 9], light) {
    const ph = waves.map(() => r() * TAU), am = waves.map((_, i) => amp / (i + 1) * (.6 + r() * .6));
    const at = x => base - waves.reduce((s, k, i) => s + am[i] * Math.sin(TAU * k * x / P + ph[i]), 0);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= P; x += 4) ctx.lineTo(x, at(x));
    ctx.lineTo(P, H);
    ctx.fillStyle = color;
    ctx.fill();
    if (light) {   // üst kenarda ince ışık bandı (yumuşak çizgi film gölgelemesi)
        ctx.beginPath();
        for (let x = 0; x <= P; x += 4) ctx.lineTo(x, at(x) + 1.2);
        ctx.strokeStyle = light;
        ctx.lineWidth = 2.4;
        ctx.stroke();
    }
    return at;
}

function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = g;
    wrap(x, r, u => ctx.fillRect(u - r, y - r, r * 2, r * 2));
}

// Gövde + üstte açık, yanda koyu bant: düz siluet yerine hacimli görünür.
function slab(ctx, x, y, w, h, color, light, dark) {
    wrap(x, w, u => {
        ctx.fillStyle = color; ctx.fillRect(u, y, w, h);
        if (light) { ctx.fillStyle = light; ctx.fillRect(u, y, w, Math.min(3, h)); ctx.fillRect(u, y, Math.min(2.5, w * .2), h); }
        if (dark) { ctx.fillStyle = dark; ctx.fillRect(u + w * .78, y, w * .22, h); }
    });
}

function truss(ctx, x, y, w, h, color, cells) {
    wrap(x, w, u => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(u, y, w, h);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const vertical = h > w, n = cells || Math.max(2, Math.round((vertical ? h : w) / (vertical ? w : h)));
        for (let i = 0; i < n; i++) {
            if (vertical) { const a = y + h * i / n, b = y + h * (i + 1) / n; ctx.moveTo(u, a); ctx.lineTo(u + w, b); ctx.moveTo(u + w, a); ctx.lineTo(u, b); }
            else { const a = u + w * i / n, b = u + w * (i + 1) / n; ctx.moveTo(a, y); ctx.lineTo(b, y + h); ctx.moveTo(a, y + h); ctx.lineTo(b, y); }
        }
        ctx.stroke();
    });
}

function gear(ctx, x, y, r, teeth, color, hub) {
    wrap(x, r * 1.3, u => {
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
            const a = i * Math.PI / teeth, rr = i % 2 ? r : r * 1.22;
            ctx.lineTo(u + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fillStyle = color; ctx.fill();
        ctx.beginPath(); ctx.arc(u, y, r * .38, 0, TAU); ctx.fillStyle = hub; ctx.fill();
    });
}

function windows(ctx, x, y, w, h, r, on, off) {
    for (let wy = y + 5; wy < y + h - 4; wy += 8) {
        for (let wx = x + 4; wx < x + w - 4; wx += 7) {
            ctx.fillStyle = r() < .38 ? on : off;
            wrap(wx, 3, u => ctx.fillRect(u, wy, 3, 4));
        }
    }
}

// Her bölümün gökyüzü, ufuk (sis) rengi, uzak ve orta katmanı.
const STAGES = {
    kesici: {   // Tersane: akşam limanı, dev vinçler, gemi gövdeleri
        sky: ['#1d3b66', '#3f6f9e', '#e9a873'], fog: '#5a6f86',
        far(ctx, r) {
            glow(ctx, 470, 238, 120, '#ffc27acc');
            ridge(ctx, r, 262, 10, '#4b6587', [1, 3, 7], '#8fb0d066');
            for (let i = 0; i < 5; i++) {
                const x = i * 128 + r() * 40, w = 70 + r() * 30;
                slab(ctx, x, 230 - r() * 20, w, 50, '#3b5274', '#7c9cc255', '#2a3d5a');
                const beamY=150-r()*30;
                truss(ctx, x + w * .6, beamY, 10, 104, '#526e94', 6);
                truss(ctx, x + w * .6 - 50, beamY, 80, 8, '#526e94', 7);
            }
            ctx.fillStyle = grad(ctx, 250, H, ['#355d8a00', '#21456e', '#173455']);
            ctx.fillRect(0, 250, P, H);
        },
        mid(ctx, r) {
            for (let i = 0; i < 3; i++) {
                const x = 40 + i * 214 + r() * 30, top = 70 + r() * 40;
                truss(ctx, x, top, 16, H - top, '#2c4466');
                truss(ctx, x - 80, top - 4, 190, 14, '#2c4466', 12);
                slab(ctx, x - 6, top - 16, 30, 16, '#d99a3a', '#ffd27a', '#8a5a1e');   // vinç kabini
                ctx.strokeStyle = '#1b2c45'; ctx.lineWidth = 1.2;
                const hx = x + 70 + r() * 30;
                wrap(hx, 2, u => { ctx.beginPath(); ctx.moveTo(u, top + 14); ctx.lineTo(u, top + 120); ctx.stroke(); });
                slab(ctx, hx - 4, top + 120, 8, 10, '#c8463a', '#ff8a6a');            // kanca
                const pier=293-r()*21;
                slab(ctx,x-46,pier,216,H-pier,'#142e49','#7893ab','#0b1e36');
                for(let j=0;j<5;j++) {
                    const left=x-40+j*34, h=15+Math.floor(r()*3)*13;
                    slab(ctx,left,pier-h,32,h,j%2?'#274565':'#503240','#927068','#192837');
                    for(let k=0;k<5;k++)slab(ctx,left+3+k*6,pier-h+3,2,h-4,'#19273888');
                }
                gear(ctx,x+150,pier-6,23,10,'#243a5a','#d8a84a');
                slab(ctx,x-3,top-13,23,8,'#293650','#668ea9');
                for(let k=0;k<3;k++)slab(ctx,x+1+k*7,top-12,4,5,'#ffda76');
            }
        }
    },
    tas: {   // Taş ocağı: gün batımında katmanlı kayalıklar, ahşap iskeleler
        sky: ['#7b4a7a', '#e2855c', '#ffd18a'], fog: '#b07a58',
        far(ctx, r) {
            glow(ctx, 160, 150, 90, '#fff0b8dd');
            ridge(ctx, r, 190, 34, '#b8705a', [1, 2, 5], '#ffc89a88');
            ridge(ctx, r, 236, 24, '#93543f', [2, 3, 7], '#e89a7066');
            ridge(ctx, r, 280, 14, '#6e3c2f', [3, 5, 11]);
            ctx.strokeStyle = '#ffb07a33'; ctx.lineWidth = 1;
            for (let y = 210; y < H; y += 11) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(P, y + 3); ctx.stroke(); }
        },
        mid(ctx, r) {
            for (let i = 0; i < 4; i++) {
                const x = i * 160 + r() * 40, top = 120 + r() * 60;
                slab(ctx, x, top, 44 + r() * 30, H - top, '#5a3424', '#a8684866', '#3a2016');   // kaya sütunu
                truss(ctx, x + 60, top + 30, 50, 14, '#8a5a32', 4);                              // ahşap iskele
                truss(ctx, x + 64, top + 44, 10, H - top - 44, '#7a4e2a', 6);
                ctx.fillStyle = '#4a3a30';
                wrap(x + 70, 30, u => { ctx.fillRect(u, top + 26, 34, 3); });                     // ray
                slab(ctx, x + 76, top + 14, 20, 12, '#6a6a72', '#a8a8b2', '#3a3a42');            // maden arabası
            }
        }
    },
    elektrik: {   // Trafo sahası: mor gece, ışıklı şehir, yüksek gerilim direkleri
        sky: ['#140c33', '#3a2a7a', '#7a5ac0'], fog: '#3a3470',
        far(ctx, r) {
            glow(ctx, 330, 120, 160, '#9a7aff55');
            for (let x = 0; x < P; x += 26 + r() * 20) {
                const h = 50 + r() * 110, w = 20 + r() * 18;
                slab(ctx, x, H - 60 - h, w, h + 60, '#241f52', '#4a44a055');
                windows(ctx, x, H - 60 - h, w, h, r, '#ffe27a', '#1a163e');
            }
            ctx.fillStyle = grad(ctx, 230, H, ['#3a347000', '#2a2558aa']);
            ctx.fillRect(0, 230, P, H);
        },
        mid(ctx, r) {
            const tops = [];
            for (let i = 0; i < 3; i++) {
                const x = 60 + i * 213 + r() * 30, top = 60 + r() * 30;
                tops.push([x + 18, top + 10]);
                ctx.fillStyle = '#1c1840';
                wrap(x, 40, u => { ctx.beginPath(); ctx.moveTo(u + 18, top); ctx.lineTo(u + 40, H); ctx.lineTo(u - 4, H); ctx.closePath(); ctx.fill(); });
                truss(ctx, x + 2, top + 10, 32, H - top, '#3a3478', 9);
                slab(ctx, x - 14, top + 8, 64, 5, '#3a3478');
                const cx = x + 110 + r() * 30, ch = 90 + r() * 40;                       // bobin
                slab(ctx, cx, H - ch, 14, ch, '#4a3a20', '#9a7a40', '#2a2010');
                for (let y = H - ch + 6; y < H - 10; y += 7) slab(ctx, cx - 3, y, 20, 3, '#c8862a', '#ffd27a');
                glow(ctx, cx + 7, H - ch - 6, 28, '#7ae8ffcc');
                ctx.beginPath(); ctx.arc(cx + 7, H - ch - 6, 9, 0, TAU); ctx.fillStyle = '#d6f6ff'; ctx.fill();
            }
            ctx.strokeStyle = '#0e0b26'; ctx.lineWidth = 1;
            for (let i = 0; i < tops.length; i++) {          // sarkan teller
                const [ax, ay] = tops[i], [bx0, by] = tops[(i + 1) % tops.length], bx = bx0 + (i + 1 === tops.length ? P : 0);
                for (const d of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(ax + d, ay); ctx.quadraticCurveTo((ax + bx) / 2, ay + 40, bx + d, by); ctx.stroke(); }
            }
        }
    },
    buz: {   // Donmuş iskele: kuzey ışıkları, buzdağları, donmuş direkler
        sky: ['#0a2a4a', '#1d6a8a', '#8ad6e0'], fog: '#5f9ab8',
        far(ctx, r) {
            // Striated aurora and ridges with a sunlit snow cap and shadowed gullies.
            for(let x=0;x<P;x++){
                const u=TAU*x/P;
                const y=67+17*Math.sin(u*2)+11*Math.cos(5*u);
                const h=58+21*Math.sin(u*4)+8*Math.cos(u*53);
                ctx.fillStyle=grad(ctx,y-h,y+12,['#53d7ff00','#42cde52a','#63ffd269','#78ebfe00']);
                ctx.fillRect(x,y-h,1,h+12);
            }
            for(const k of [0,1]){
                const crest=x=>{
                    const a=x*TAU/P;
                    return 200+k*43-56*Math.abs(Math.sin(2*a+k))+
                        17*Math.cos(5*a+k)+11*Math.sin(a*11)+4*Math.sin(27*a)+1.5*Math.cos(a*79);
                };
                for(let x=0;x<P;x++){
                    const y=crest(x);
                    const slope=Math.tanh((crest(x+7)-crest(x-7))*.1);
                    const sun=slope<0;
                    const thick=7+5*Math.sin(x*TAU*13/P)+r()*5;
                    ctx.fillStyle=grad(ctx,y,y+132,['#e0fcff','#8ebfdf','#5185ae']);
                    ctx.fillRect(x,y,1,H-y);
                    ctx.fillStyle=grad(ctx,y,y+115,['#124c8d85','#1b659368','#12477100']);
                    ctx.globalAlpha=.52+.46*slope;
                    ctx.fillRect(x,y,1,115);
                    ctx.globalAlpha=1;
                    ctx.fillStyle=sun?'#f5ffff':'#c3e9f6';
                    ctx.fillRect(x,y,1,thick);
                    ctx.fillStyle='#14407521';
                    ctx.fillRect(x,y+thick,1,r()*9);
                }
            }
            ctx.fillStyle = grad(ctx, 270, H, ['#3a7aa000', '#2a6088']);
            ctx.fillRect(0, 270, P, H);
        },
        mid(ctx, r) {
            for (let i = 0; i < 6; i++) {
                const x = i * 107 + r() * 30, h = 90 + r() * 140, w = 18 + r() * 22;
                ctx.fillStyle = '#4a8ab0';
                wrap(x, w, u => { ctx.beginPath(); ctx.moveTo(u, H); ctx.lineTo(u + w * .45, H - h); ctx.lineTo(u + w, H); ctx.closePath(); ctx.fill(); });
                ctx.fillStyle = '#bfeaff88';
                wrap(x, w, u => { ctx.beginPath(); ctx.moveTo(u + w * .1, H); ctx.lineTo(u + w * .45, H - h); ctx.lineTo(u + w * .38, H); ctx.closePath(); ctx.fill(); });
            }
            const mx = 300 + r() * 40;                     // donmuş gemi direği
            slab(ctx, mx, 60, 8, H - 60, '#2e4e66', '#8ac0dc');
            truss(ctx, mx - 50, 100, 108, 6, '#2e4e66', 8);
            for (let k = 0; k < 9; k++) slab(ctx, mx - 48 + k * 12, 106, 2, 10 + r() * 14, '#d8f4ff');
        }
    },
    ates: {   // Kazan dairesi / yanardağ: kızıl gök, lav akıntısı, bacalar
        sky: ['#2a0a14', '#7a1e1e', '#ff7a3a'], fog: '#7a2e22',
        far(ctx, r) {
            ctx.fillStyle = '#4a1414';
            ctx.beginPath(); ctx.moveTo(170, H); ctx.lineTo(290, 120); ctx.lineTo(350, 120); ctx.lineTo(470, H); ctx.fill();
            for(let i=0;i<84;i++){
                const d=r()*2-1;
                ctx.beginPath();ctx.moveTo(320+d*30,120);
                ctx.lineTo(320+d*141,H);ctx.lineTo(320+d*109,H);
                ctx.fillStyle=i%3?'#27091639':'#df431623';ctx.fill();
            }
            for(let i=0;i<60;i++){
                const h=r();
                glow(ctx,320+Math.sin(i*1.7)*h*29+48*h,114-h*115,8+27*h,'#361e2542');
            }
            glow(ctx, 320, 112, 90, '#ffb43aee');
            for(let i=0;i<54;i++) glow(ctx,294+r()*52,122-r()*58,1+r()*2,'#ffd360da');
            ctx.strokeStyle = '#ff8a2a'; ctx.lineWidth = 3;
            for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(320, 124); ctx.quadraticCurveTo(320 + d * 30, 200, 320 + d * 90, H); ctx.stroke(); }
            ridge(ctx, r, 270, 16, '#2e0c10', [2, 5, 9], '#ff6a3a66');
            for (let i = 0; i < 26; i++) glow(ctx, r() * P, r() * 220, 2 + r() * 3, '#ffc070cc');   // kıvılcım
        },
        mid(ctx, r) {
            for (let i = 0; i < 4; i++) {
                const x = i * 160 + r() * 40, top = 70 + r() * 60, w = 30 + r() * 12;
                slab(ctx, x, top, w, H - top, '#3a1612', '#8a3a2a88', '#220a08');      // baca
                slab(ctx, x - 4, top, w + 8, 8, '#5a2218', '#b05a3a');
                for(let y=top+22;y<H;y+=46) {
                    slab(ctx,x-2,y,w+4,6,'#25161b','#a75234');
                    slab(ctx,x+6,y+10,2,23,'#8a381e');
                }
                for(let j=0;j<4;j++)slab(ctx,x+4+j*7,top+9,4,9,'#ff9d39','#fff38b');
                for (let s = 0; s < 4; s++) glow(ctx, x + w / 2 + s * 6, top - 14 - s * 18, 16 + s * 6, '#4a2a2a66');   // duman
                const fx = x + 70, fy = H - 70;                                           // ocak ağzı
                slab(ctx, fx, fy, 52, 70, '#2a0e0c', '#6a2a1a');
                glow(ctx, fx + 26, fy + 30, 40, '#ff8a2acc');
                slab(ctx, fx + 10, fy + 18, 32, 22, '#ffb43a', '#fff0a0');
            }
        }
    },
    bomba: {   // Cephanelik: alacakaranlık kale, ışıldaklar, sandık ve fıçı yığınları
        sky: ['#14182a', '#3a3a5a', '#b07a5a'], fog: '#4e4a5a',
        far(ctx, r) {
            for (let i = 0; i < 3; i++) {                // ışıldak huzmeleri
                const x = 90 + i * 210 + r() * 40, a = (r() - .5) * .8;
                ctx.fillStyle = '#fff2c822';
                wrap(x, 120, u => { ctx.beginPath(); ctx.moveTo(u, 240); ctx.lineTo(u + Math.sin(a) * 240 - 30, 0); ctx.lineTo(u + Math.sin(a) * 240 + 30, 0); ctx.closePath(); ctx.fill(); });
            }
            for (let x = 0; x < P; x += 64) {             // mazgallı sur
                slab(ctx, x, 200, 64, H - 200, '#2e2e40', '#6a6a8a44');
                slab(ctx, x + 8, 188, 18, 12, '#2e2e40');
                slab(ctx, x + 40, 188, 18, 12, '#2e2e40');
                slab(ctx, x + 28, 222, 8, 14, '#ffd27a');
            }
        },
        mid(ctx, r) {
            for (let i = 0; i < 5; i++) {
                const x = i * 128 + r() * 30;
                for (let row = 0; row < 3; row++) {
                    for (let c = 0; c < 3 - row; c++) {
                        const cx = x + c * 26 + row * 13, cy = H - 26 * (row + 1);
                        if (r() < .55) {   // sandık
                            slab(ctx, cx, cy, 24, 24, '#6a4a2a', '#b0804a', '#4a3018');
                            ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1.4;
                            wrap(cx, 24, u => { ctx.beginPath(); ctx.moveTo(u, cy); ctx.lineTo(u + 24, cy + 24); ctx.stroke(); });
                        } else {           // barut fıçısı
                            slab(ctx, cx + 2, cy + 1, 20, 23, '#3a3a44', '#7a7a8a', '#22222a');
                            slab(ctx, cx + 2, cy + 6, 20, 2, '#c08a3a');
                            slab(ctx, cx + 2, cy + 17, 20, 2, '#c08a3a');
                        }
                    }
                }
            }
        }
    },
    doktor: {   // Doktor'un kalesi: fırtınalı mor gök, uçurumda kale, laboratuvar tüpleri
        sky: ['#0e0820', '#3a1a5a', '#8a4ab0'], fog: '#4a2e6a',
        far(ctx, r) {
            glow(ctx, 520, 70, 60, '#e8d8ffcc');
            ctx.beginPath(); ctx.arc(520, 70, 22, 0, TAU); ctx.fillStyle = '#f4ecff'; ctx.fill();
            ridge(ctx, r, 250, 30, '#2a1640', [1, 3, 6], '#8a6ab066');
            const cx = 180;                               // kale silueti
            slab(ctx, cx, 140, 120, 110, '#1c0e2e');
            for (const [tx, th] of [[cx - 10, 150], [cx + 50, 190], [cx + 112, 160]]) {
                slab(ctx, tx, 250 - th, 22, th, '#1c0e2e');
                ctx.fillStyle = '#1c0e2e';
                ctx.beginPath(); ctx.moveTo(tx - 4, 250 - th); ctx.lineTo(tx + 11, 222 - th); ctx.lineTo(tx + 26, 250 - th); ctx.fill();
                slab(ctx, tx + 8, 268 - th, 6, 9, '#d8a0ff');
            }
            ctx.strokeStyle = '#d8c0ff99'; ctx.lineWidth = 1.6;     // şimşek
            ctx.beginPath(); ctx.moveTo(400, 0); ctx.lineTo(392, 40); ctx.lineTo(404, 46); ctx.lineTo(388, 100); ctx.stroke();
        },
        mid(ctx, r) {
            for (let i = 0; i < 4; i++) {
                const x = i * 160 + r() * 40, h = 110 + r() * 50, y = H - h - 20;
                slab(ctx, x - 4, H - 24, 40, 24, '#2a1a3a', '#5a3a7a');
                slab(ctx, x - 4, y - 10, 40, 12, '#2a1a3a', '#5a3a7a');
                const liquid = ['#7affc8', '#c08aff', '#7ae0ff', '#ffd27a'][i];
                glow(ctx, x + 16, y + h / 2, 48, liquid + '55');
                slab(ctx, x, y, 32, h, '#8a7aa833', '#ffffff55');
                slab(ctx, x + 3, y + h * .3, 26, h * .7, liquid + 'aa');
                for (let b = 0; b < 5; b++) { ctx.beginPath(); ctx.arc(x + 8 + r() * 16, y + h * .35 + r() * h * .6, 1.5 + r() * 2, 0, TAU); ctx.fillStyle = '#ffffffaa'; ctx.fill(); }
                slab(ctx, x + 32, y + 20, 70, 6, '#3a2a4a', '#6a5a8a');     // boru
            }
        }
    }
};

function paint(stage, layer, scale) {
    const tile = document.createElement('canvas');
    tile.width = P * scale;
    tile.height = H * scale;
    const ctx = tile.getContext('2d');
    ctx.scale(scale, scale);
    const def = STAGES[stage] || STAGES.kesici;
    const r = rng(layer === 'far' ? 4417 : 8231);
    if (layer === 'far') {
        ctx.fillStyle = grad(ctx, 0, H * .85, def.sky);
        ctx.fillRect(0, 0, P, H);
        // Ayrı tohum kullan: manzaranın mevcut yerleşimi değişmesin.
        const noise=rng(184);
        const night=['elektrik','bomba','doktor','buz'].includes(stage);
        const hot=stage==='ates';
        const x=stage==='kesici'?464:142;
        const y=stage==='kesici'?153:117;
        const tint=night?'#adf3ff':'#ffdf91';
        glow(ctx,x,y,110,tint+'66');
        if(!hot){
            const radius=night?15:22;
            glow(ctx,x,y,46,tint+'bf');
            ctx.beginPath();ctx.arc(x,y,radius,0,TAU);
            ctx.fillStyle=grad(ctx,y-radius,y+radius,['#fffdeb',tint+'ae']);ctx.fill();
        }
        if(night) for(let i=0;i<125;i++){
            const sx=noise()*P, sy=noise()*190, size=noise();
            ctx.fillStyle='#cfeaffaa';ctx.fillRect(sx,sy,size,size);
            if(size>.87) glow(ctx,sx,sy,3,'#a7eeff69');
        }
        for(let i=0;i<35;i++){
            const sx=noise()*P,sy=60+noise()*150,rx=12+noise()*67,ry=1+noise()*5;
            wrap(sx,rx,u=>{
                ctx.save();ctx.translate(u,sy);ctx.scale(1,ry/rx);
                glow(ctx,0,0,rx,hot?'#ff943c55':night?'#92ccff25':'#ffedd84d');ctx.restore();
            });
        }
        def.far(ctx, r);
    } else {
        def.mid(ctx, r);
        // Uzak vinçlerde ve kulelerde seyrek ikaz fenerleri.
        if(stage!=='buz') {
            const image=ctx.getImageData(0,0,tile.width,tile.height).data;
            for(let x=26;x<P-16;x+=47) {
                for(let y=44;y<232;y++) {
                    if(image[4*scale*(y*tile.width+x)+3]<190) continue;
                    glow(ctx,x,y,9,'#ffad5eb5');
                    ctx.fillStyle='#ffedb3';ctx.fillRect(x-1,y-1,2,1.5);
                    break;
                }
            }
        }
        // Ufuk sisi: orta katmanın altı ufuk rengine karışır, derinlik verir.
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = grad(ctx, 0, H, [def.fog + '00', def.fog + '55', def.fog + 'aa']);
        ctx.fillRect(0, 0, P, H);
    }
    return tile;
}

// v1.4.3: ekran ölçüsü VIEW (her telefonda tam ekran). Ekran desenden uzunsa (tablet) desen
// oranı bozulmadan büyütülür (f).
const fit = () => Math.max(1, VIEW.h * 1.04 / H);
function strip(element, stage, layer, scale) {
    const canvas = document.createElement('canvas');
    const f = fit(), w = VIEW.w / f + P;
    canvas.width = w * scale;
    canvas.height = H * scale;
    canvas.style.width = 100 * w * f / VIEW.w + '%';
    canvas.style.height = 100 * H * f / VIEW.h + '%';
    canvas.style.top = -50 * (H * f - VIEW.h) / VIEW.h + '%';
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = ctx.createPattern(paint(stage, layer, scale), 'repeat-x');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    element.prepend(canvas);
    return canvas;
}

export function horizon(stage) {
    return (STAGES[stage] || STAGES.kesici).fog;
}

// Yakın duvar (brickWall) ayrıca çağrılır; burada uzak ve orta katman kurulur.
export function vista(element, stage) {
    // Telefonda bellek: uzak katman yumuşak olabilir, orta katman biraz daha keskin.
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mid = strip(element, stage, 'mid', Math.max(1, Math.min(2, Math.ceil(window.innerWidth * dpr / VIEW.w))));
    const far = strip(element, stage, 'far', 1);
    const f = fit(), w = VIEW.w / f + P, pad = (H * f - VIEW.h) / 2 / f;
    const span = (v) => ((v % P) + P) % P;
    let y0 = null;
    return (x, y) => {
        if (y0 === null) y0 = y;
        far.style.transform = `translate3d(${-100 * span(.06 * x) / w}%, 0, 0)`;
        const dy = Math.max(-pad, Math.min(pad, -(y - y0) * .08));
        mid.style.transform = `translate3d(${-100 * span(.18 * x) / w}%, ${100 * dy / H}%, 0)`;
    };
}
