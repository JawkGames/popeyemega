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
    } else if(type===T.LAVA) {
        rect(0,0,128,128,'#fffbc0','#ffba13','#f6430b','#93102b','#491331');
        for(let i=0;i<130;i++) {
            const x=random()*128, y=random()*128;
            ctx.fillStyle=i%3?'#ffe04271':'#790c174e';
            ctx.beginPath(); ctx.ellipse(x,y,random()*16,random()*4,0,0,Math.PI*2); ctx.fill();
        }
    } else {
        rect(0,0,128,128,ink);
        rect(2,2,124,124,'#bfd3e9',paint,'#151e33');
        rect(5,7,118,115,paint,'#253148','#101726');
        rect(11,14,106,98,'#00000060',paint,'#111a28');
        for(const x of [14,114]) for(const y of [16,110]) bolt(x,y);
        if(type==='door'||type==='breakable') {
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
            rect(45,106,38,6,trim);
        }
        if(type===T.ONEWAY || type==='platform') {
            rect(0,0,128,128,ink,paint,ink);
            for(let j=-3;j<7;j++) line(j*32,110,j*32+38,18,16,'#ffd140');
            for(const y of [0,106]) rect(0,y,128,22,'#dae8ff',paint,ink);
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
