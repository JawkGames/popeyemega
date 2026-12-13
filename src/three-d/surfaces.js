// Tile detailing is generated once per material, independent of map size.
import { DynamicTexture, Texture } from '@babylonjs/core';
import { T } from '../levels/legend.js';
import { VIEW3D } from '../config/models3d.js';

export function surface(scene, img, type, theme) {
    const tex = new DynamicTexture('deck-' + type,128,scene,true,Texture.TRILINEAR_SAMPLINGMODE);
    const ctx = tex.getContext();
    const paint = '#' + theme.solid.toString(16).padStart(6,'0');
    const trim = '#' + theme.accent.toString(16).padStart(6,'0');
    const ink = '#09101f';
    let seed = 473;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function rect(x,y,w,h,...colors) {
        const g=ctx.createLinearGradient(0,y,0,y+h);
        colors.forEach((c,i) => g.addColorStop(i/Math.max(1,colors.length-1),c));
        ctx.fillStyle=g;
        ctx.fillRect(x,y,w,h);
    }
    function line(x,y,u,v,w,c) {
        ctx.lineWidth=w;
        ctx.strokeStyle=c;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
    }
    function bolt(x,y) {
        for(const [dy,r,c] of [[1,6,ink],[0,4.5,'#dceaff'],[1,4,paint]]) {
            ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y+dy,r,0,Math.PI*2);ctx.fill();
        }
        line(x-2,y+2,x+2,y-2,1.65,ink);
    }
    // Kenarları aynı renkte biten kesintisiz bant. Karo birleşiminde çerçeve yok.
    const belt = type === T.CONV_L || type === T.CONV_R;
    if (belt) tex.wrapU = Texture.WRAP_ADDRESSMODE;
    if (belt && VIEW3D.detailTiles) {
        rect(0, 0, 128, 128, '#5a708c', '#23334a', '#101a2b', '#334866');
        for (let y = 10; y < 120; y += 4) rect(0, y, 128, 1, '#a6c5ee14');
        for (const y of [0, 117]) {
            rect(0, y, 128, 11, '#d9edff', paint, '#0e182c');
            for (let x = 16; x < 128; x += 32) rect(x, y + 3, 2, 8, '#041628a6');
        }
        ctx.save();
        if (type === T.CONV_L) { ctx.translate(128, 0); ctx.scale(-1, 1); }
        ctx.lineJoin = 'miter';
        for (const x of [32, 96]) {
            for (const [dx, width, color] of [[2, 25, '#101527'], [0, 19, '#ffc235'], [-5, 4, '#fff096']]) {
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.beginPath();
                ctx.moveTo(x + dx - 14, 26);
                ctx.lineTo(x + dx + 13, 64);
                ctx.lineTo(x + dx - 14, 102);
                ctx.stroke();
            }
        }
        ctx.restore();
    } else if (!VIEW3D.detailTiles && typeof type==='number') {
        ctx.drawImage(img,type*32,0,32,32,0,0,128,128);
    } else if(type==='edge') {
        rect(0,0,128,128,'#ffe8ce',trim,trim,'#41241e');
        for(const x of [0,64]) {
            line(x,128,x+22,0,3,'#0a1d32a1');
            line(x+5,128,x+27,0,2,'#ffffff73');
        }
        for(const y of [4,119]) rect(0,y,128,4,ink);
    } else if(type===T.LADDER) {
        for(let y=12;y<128;y+=32) rect(16,y,96,13,'#ffefb7',trim,'#4e210f',ink);
        for(const x of [12,96]) {
            rect(x,0,20,128,ink);
            rect(x+3,0,14,128,paint);
            rect(x+4,0,3,128,'#c9e2eb');
            for(let y=17;y<128;y+=32) bolt(x+10,y);
        }
    } else if(type===T.ICE) {
        rect(0,0,128,128,'#e6ffff','#76edff','#2685be','#224488','#0c2852');
        for(let i=0;i<32;i++) {
            const x=random()*140, y=random()*128;
            ctx.fillStyle=i%2?'#f0ffff36':'#054da033';
            ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-73,y+46);ctx.lineTo(x-20,y+26);ctx.fill();
        }
        for(let i=0;i<8;i++) {
            const x=i*16;
            line(x,0,x+4,random()*35,4,'#efffff7a');
        }
        rect(0,0,128,6,'white','#b9ffff');
    } else {
        rect(0,0,128,128,ink);
        rect(2,2,124,124,'#bfd3e9',paint,'#151e33');
        rect(5,7,118,115,paint,'#253148','#101726');
        rect(11,14,106,98,'#00000060',paint,'#111a28');
        for(const x of [14,114]) for(const y of [16,110]) bolt(x,y);
        if(type==='steel_block') {
            // Çelik duvar: kalın perçinli plaka, çapraz takviye, ortada şarj işareti
            rect(11,14,106,98,'#c9d6e6','#7d8ea6','#3e4b60');
            for(const i of [-1,1]) { line(14,64+i*46,114,64-i*46,18,ink); line(14,64+i*46,114,64-i*46,11,'#a9b8cc'); }
            for(const x of [24,64,104]) for(const y of [26,64,102]) bolt(x,y);
            ctx.fillStyle=ink; ctx.beginPath(); ctx.arc(64,64,22,0,Math.PI*2); ctx.fill();
            ctx.fillStyle='#fff35c';
            ctx.beginPath(); ctx.moveTo(68,46); ctx.lineTo(54,67); ctx.lineTo(63,67); ctx.lineTo(58,83); ctx.lineTo(74,59); ctx.lineTo(65,59); ctx.closePath(); ctx.fill();
        } else if(type==='gate_block') {
            // Şalter kapısı: sarı-siyah ikaz şeritli dikey parmaklık
            rect(11,14,106,98,'#1a2232');
            for(let x=18;x<116;x+=20) { rect(x,14,10,98,'#dfe9f7',steel,'#3b475d'); rect(x+3,14,2,98,'#ffffff55'); }
            for(const y of [14,96]) {
                rect(11,y,106,16,ink);
                ctx.save(); ctx.beginPath(); ctx.rect(13,y+2,102,12); ctx.clip();
                for(let x=-10;x<130;x+=16) line(x,y+16,x+12,y,7,'#ffc22e');
                ctx.restore();
            }
        } else if(type==='switch_block') {
            // Şalter: duvara gömülü hedef, kırmızı-beyaz halkalar, yeşil lamba
            rect(11,14,106,98,'#283246','#141b29');
            for(const [r,c] of [[38,ink],[34,'#f4f6fb'],[26,'#e2352b'],[18,'#f4f6fb'],[10,'#e2352b']]) {
                ctx.fillStyle=c; ctx.beginPath(); ctx.arc(64,64,r,0,Math.PI*2); ctx.fill();
            }
            rect(54,100,20,8,ink); rect(57,102,14,4,'#5dff7a');
        } else if(type==='door'||type==='breakable') {
            for(const i of [-1,1]) {
                line(18,64+i*44,110,64-i*44,23,ink);
                line(18,64+i*44,110,64-i*44,14,type==='door'?steel:trim);
            }
            rect(39,39,50,50,ink);
            rect(44,44,40,40,type==='door'?'#ff3c30':'#f2bc45');
            if(type==='breakable') {
                line(76,0,45,52,6,ink);line(45,52,69,74,6,ink);line(69,74,30,128,6,ink);
            }
        } else {
            rect(27,28,74,72,paint,ink);
            rect(30,31,68,65,ink);
            for(let i=0;i<5;i++) rect(32,33+i*12,64,8,paint,'#1b2230');
            for(let j=0;j<5;j++){
                rect(33,33+j*12,62,1,'#ecf8ff9c');
                rect(32,41+j*12,64,3,'#040a16');
            }
            rect(41,103,46,12,ink);
            for(let x=45;x<85;x+=8)rect(x,106,6,5,'#fffbd7',trim,paint);
            for(const x of [19,101]) {
                rect(x,35,6,57,'#071020',paint,'#050b15');
                rect(x+1,35,1,54,'#c0d6e55a');
            }
            rect(0,0,128,3,'#cfedff','#586982');
        }
        if(type===T.ONEWAY || type==='platform') {
            rect(0,0,128,128,ink,paint,ink);
            rect(0,12,128,104,'#071327','#314158','#0c1727');
            for(let j=-3;j<7;j++) line(j*32,110,j*32+38,18,15,'#ffc348');
            rect(0,20,128,20,'#050b1a9c','#07122900');
            for(const x of [7,113]){
                rect(x-2,10,13,108,ink);
                rect(x,12,9,104,'#859eb7','#192635','#435673');
                for(const y of [24,97])bolt(x+4,y);
            }
            rect(26,8,76,6,trim);
            for(const y of [0,106]) rect(0,y,128,22,'#dae8ff',paint,ink);
        }
        for(let i=0;i<31;i++){
            const x=random()*128, y=random()*128, d=random()*12;
            line(x,y,x+d,y-d*.45,.7,i%2?'#04102562':'#e6f8ff40');
        }
        for(let i=0;i<1400;i++) {
            rect(random()*128,random()*128,random()*4,1,i%2?'#00081b33':'#ffffff19');
        }
    }
    tex.update();
    tex.hasAlpha=type===T.LADDER;
    return tex;
}
const steel='#8fa6c3';

// ---------------------------------------------------------------- BUZ
// Buz blokları tek dokuda iki bölge kullanır: üst satırlar yan yüz, alt satırlar
// üst yüz. İkisi de karodan karoya kesintisiz tekrar eder ve ortak ön kenarda
// aynı açık renkte buluşur, böylece üst ile yan yüz tek parça buz gibi görünür.
// 'inner' sürümü, üstünde başka blok olan buzlar için kenarsız gövdedir.
const ICE = {
    top: '#bfe8fa', topLight: '#effbff', topDeep: '#97d3ef',
    rim: '#f4fdff', lip: '#c9eefc',
    body: '#4ba7da', bodyLight: '#9fdcf6', bodyDeep: '#2a78b4'
};

function tiled(ctx, x0, y0, size, draw) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, size, size); ctx.clip();
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(x0 + dx, y0 + dy);
    ctx.restore();
}

function iceBody(ctx, x0, y0) {
    const S = 128;
    let seed = 911;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // Izgaraya yayılmış rastgele noktalar: tekrar eden karoda kümelenme olmasın.
    const spread = (i, n) => [(i % n + .1 + random() * .8) * S / n, (Math.floor(i / n) + .1 + random() * .8) * S / n];
    ctx.fillStyle = ICE.body;
    ctx.fillRect(x0, y0, S, S);
    // yumuşak derinlik lekeleri
    const blobs = [];
    for (let i = 0; i < 16; i++) blobs.push([...spread(i, 4), 14 + random() * 22, (i + (i >> 2)) % 2]);
    tiled(ctx, x0, y0, S, (ox, oy) => {
        for (const [x, y, r, light] of blobs) {
            const g = ctx.createRadialGradient(ox + x, oy + y, 0, ox + x, oy + y, r);
            g.addColorStop(0, light ? ICE.bodyLight + '55' : ICE.bodyDeep + '66');
            g.addColorStop(1, (light ? ICE.bodyLight : ICE.bodyDeep) + '00');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(ox + x, oy + y, r, 0, Math.PI * 2); ctx.fill();
        }
    });
    // ince çatlaklar ve parlak yarıklar (hepsi aynı yöne eğik)
    const cracks = [];
    for (let i = 0; i < 9; i++) cracks.push([...spread(i, 3), 14 + random() * 22, i % 4 === 1]);
    tiled(ctx, x0, y0, S, (ox, oy) => {
        for (const [x, y, len, bright] of cracks) {
            ctx.strokeStyle = bright ? '#ffffff66' : '#1c5a9255';
            ctx.lineWidth = bright ? 1.6 : 1.2;
            ctx.beginPath();
            ctx.moveTo(ox + x, oy + y);
            ctx.lineTo(ox + x + len * .55, oy + y - len * .35);
            ctx.lineTo(ox + x + len, oy + y - len * .48);
            ctx.stroke();
        }
    });
    // küçük hava kabarcıkları
    const bubbles = [];
    for (let i = 0; i < 9; i++) bubbles.push([...spread(i, 3), .8 + random() * 1.4]);
    tiled(ctx, x0, y0, S, (ox, oy) => {
        ctx.fillStyle = '#e6f8ff88';
        for (const [x, y, r] of bubbles) { ctx.beginPath(); ctx.arc(ox + x, oy + y, r, 0, Math.PI * 2); ctx.fill(); }
    });
}

function iceTop(ctx, x0, y0) {
    const S = 128;
    let seed = 277;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.fillStyle = ICE.top;
    ctx.fillRect(x0, y0, S, S);
    const blobs = [];
    for (let i = 0; i < 12; i++) blobs.push([random() * S, random() * S, 18 + random() * 28, i % 2]);
    tiled(ctx, x0, y0, S, (ox, oy) => {
        for (const [x, y, r, light] of blobs) {
            const c = light ? ICE.topLight : ICE.topDeep;
            const g = ctx.createRadialGradient(ox + x, oy + y, 0, ox + x, oy + y, r);
            g.addColorStop(0, c + '70'); g.addColorStop(1, c + '00');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(ox + x, oy + y, r, 0, Math.PI * 2); ctx.fill();
        }
    });
    const scratches = [];
    for (let i = 0; i < 7; i++) scratches.push([random() * S, random() * S, 12 + random() * 22]);
    tiled(ctx, x0, y0, S, (ox, oy) => {
        ctx.strokeStyle = '#ffffff80'; ctx.lineWidth = 1.2;
        for (const [x, y, len] of scratches) {
            ctx.beginPath(); ctx.moveTo(ox + x, oy + y); ctx.lineTo(ox + x + len, oy + y - len * .3); ctx.stroke();
        }
    });
    // ön kenar: yan yüzün üst parıltısıyla aynı renk
    const g = ctx.createLinearGradient(0, y0 + S - 12, 0, y0 + S);
    g.addColorStop(0, ICE.rim + '00'); g.addColorStop(1, ICE.rim);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0 + S - 12, S, 12);
}

export function iceSurface(scene, inner, image, shelf = false) {
    const width = shelf ? 512 : 128;
    const body = ctx => {
        if (!image) return iceBody(ctx,0,0);
        ctx.drawImage(image,0,0,width,128,0,0,128,128);
        const scatter=ctx.createLinearGradient(0,0,0,128);
        scatter.addColorStop(0,'#b8ffff88');
        scatter.addColorStop(.24,'#77e9ff55');
        scatter.addColorStop(.78,'#0d41872a');
        scatter.addColorStop(1,'#092a5e92');
        ctx.fillStyle=scatter;
        ctx.fillRect(0,0,128,128);
    };
    if (inner) {
        const tex = new DynamicTexture('deck-ice-inner', { width, height:128 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
        tex.wrapU=Texture.WRAP_ADDRESSMODE;
        tex.getContext().scale(width/128,1);
        body(tex.getContext());
        tex.update();
        return tex;
    }
    const tex = new DynamicTexture('deck-ice', { width, height: 256 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    const ctx = tex.getContext();
    tex.wrapU=Texture.WRAP_ADDRESSMODE;
    ctx.scale(width/128,1);
    // yan yüz (satır 0-127; satır 0 blokun üst kenarı)
    body(ctx);
    const lip = ctx.createLinearGradient(0, 0, 0, 30);
    lip.addColorStop(0, ICE.rim);
    lip.addColorStop(.12, ICE.lip);
    lip.addColorStop(.45, ICE.bodyLight + 'cc');
    lip.addColorStop(1, ICE.bodyLight + '00');
    ctx.fillStyle = lip;
    ctx.fillRect(0, 0, 128, 30);
    // eriyen buz damlaları: karo kenarında kesilmeyen yumuşak dalga
    ctx.fillStyle = ICE.lip + 'bb';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= 128; x += 2) ctx.lineTo(x, 9 + 3 * Math.sin(x / 128 * Math.PI * 4) + 2 * Math.sin(x / 128 * Math.PI * 10));
    ctx.lineTo(128, 0);
    ctx.fill();
    // üst yüz (satır 128-255; satır 255 ön kenar)
    iceTop(ctx, 0, 128);
    if(image) {
        ctx.globalAlpha=.37;
        ctx.drawImage(image,0,128,128,128);
        ctx.globalAlpha=1;
    }
    tex.update();
    return tex;
}

// A periodic heat field distorted at three scales. It is baked once per level.
export function magma(scene) {
    const width=512,height=128;
    const tex=new DynamicTexture('melt',{width,height},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
    tex.wrapU=Texture.WRAP_ADDRESSMODE;
    tex.wrapV=Texture.CLAMP_ADDRESSMODE;
    const ctx=tex.getContext(), image=ctx.createImageData(width,height);
    const ramp=[[40,10,25],[96,17,23],[190,33,10],[254,84,4],[255,174,20],[255,251,179]];
    for(let y=0;y<height;y++) for(let x=0;x<width;x++){
        const u=x*Math.PI*2/width, v=y*.115;
        const a=8*u+1.14*Math.sin(v*2+3*u)+.39*Math.sin(29*u-v*2);
        const b=v+1.35*Math.cos(5*u+v*.4)+.38*Math.sin(18*u+v);
        const wave=Math.sin(a)+.68*Math.cos(b)+.29*Math.sin(2*a+b)+.1*Math.sin(71*u+v*6);
        const fissure=Math.exp(-6*Math.abs(wave));
        const heat=.19+.11*wave+.41*fissure+.58*Math.exp(-y/42)+.034*Math.cos(183*u+31*v);
        const t=Math.min(4.99,5*Math.max(0,heat,1-y*.025)), i=Math.floor(t);
        const k=(width*y+x)*4;
        for(let j=0;j<3;j++)image.data[k+j]=ramp[i][j]+(ramp[i+1][j]-ramp[i][j])*(t-i);
        image.data[k+3]=255;
    }
    ctx.putImageData(image,0,0);
    tex.update();
    return tex;
}
