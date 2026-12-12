import { DynamicTexture, MeshBuilder, StandardMaterial } from '@babylonjs/core';

// Shared transparent contact shadow for moving figures and the title podium.
export function shadows(scene) {
    const tex=new DynamicTexture('penumbra',128,scene,false);
    const ctx=tex.getContext();
    const grad=ctx.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'#010414f2');
    grad.addColorStop(.46,'#000314bd');
    grad.addColorStop(1,'#02081700');
    ctx.fillStyle=grad;
    ctx.fillRect(0,0,128,128);
    tex.hasAlpha=true;
    tex.update();
    const mat=new StandardMaterial('shadow',scene);
    mat.diffuseTexture=tex;
    mat.useAlphaFromDiffuseTexture=true;
    mat.disableLighting=true;
    mat.backFaceCulling=false;
    return (parent,width,depth,y) => {
        const ground=MeshBuilder.CreateGround('shadow',{width,height:depth},scene);
        ground.material=mat;
        ground.isPickable=false;
        ground.parent=parent;
        ground.position.y=y;
        return ground;
    };
}

// Phaser keeps frame timing and tint. Repaint each effect sheet at 4x resolution.
export function effects(ctx,key,asset) {
    const {w,h,frames=1}=asset;
    ctx.scale(4,4);
    for(let i=0;i<frames;i++) {
        ctx.save();
        ctx.translate(w*i+w/2,h/2);
        const r=Math.min(w,h)/2;
        const grad=ctx.createRadialGradient(0,0,0,0,0,r);
        grad.addColorStop(0,'white');grad.addColorStop(.35,'#ffffffa3');grad.addColorStop(1,'#ffffff00');
        ctx.fillStyle=grad;
        ctx.fillRect(-r,-r,2*r,2*r);
        ctx.lineCap='round';
        ctx.strokeStyle='#fff';
        if(key==='bolt') {
            ctx.shadowColor='#ffdf20';ctx.shadowBlur=10;
            ctx.lineWidth=2;
            ctx.beginPath();
            for(let j=-3;j<=3;j++) ctx.lineTo(4*j,j%2?3-i*6:-3+i*6);
            ctx.stroke();
        } else if(key==='flame') {
            ctx.fillStyle='#ff912a';
            ctx.beginPath();ctx.moveTo(-8,9);ctx.quadraticCurveTo(-9,-2,i*4-4,-14);
            ctx.quadraticCurveTo(12,8,4,13);ctx.fill();
        } else {
            ctx.lineWidth=key==='spark'?.8:2.2;
            if(key==='explosion') {
                ctx.beginPath();ctx.arc(0,0,12+i*3.6,0,Math.PI*2);ctx.stroke();
            }
            for(let j=0;j<12;j++) {
                ctx.rotate(Math.PI/6);
                ctx.beginPath();ctx.moveTo(0,i*3);
                ctx.lineTo(0,r*(j%2?.54:.91));ctx.stroke();
            }
        }
        ctx.restore();
    }
}

export function atmosphere(element, stage) {
    const count = stage === 'buz' ? 65 : stage === 'ates' ? 45 : 21;
    element.replaceChildren();
    for (let i=1; i<=count; i++) {
        const dot = document.createElement('i');
        dot.style.setProperty('--x', (i*61.803 % 100) + '%');
        dot.style.setProperty('--size', (.08 + (i*31%13)/69) + 'cqw');
        dot.style.setProperty('--speed', (5 + i*7%11) + 's');
        dot.style.setProperty('--delay', -(i*1.737%14) + 's');
        element.append(dot);
    }
}
