import { Color3, Constants, DynamicTexture, MeshBuilder, StandardMaterial } from '@babylonjs/core';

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

// Phaser keeps frame timing and tint. Repaint each effect sheet at 4x resolution
// as soft, transparent light (drawn additively): no hard outlines, only glow.
function glow(ctx, x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(.35, `rgba(255,255,255,${a * .55})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

export function effects(ctx,key,asset) {
    const {w,h,frames=1}=asset;
    ctx.scale(4,4);
    for(let i=0;i<frames;i++) {
        ctx.save();
        ctx.beginPath(); ctx.rect(w*i,0,w,h); ctx.clip();
        ctx.translate(w*i+w/2,h/2);
        const r=Math.min(w,h)/2;
        const p=frames>1 ? i/(frames-1) : 0;
        // Parıltı kareden taşmasın: taşan kısım kesilip köşeli çerçeve gibi görünüyordu.
        const blob=(ctx,x,y,rr,a)=>{
            const fit=Math.min(rr,w/2-Math.abs(x)-.5,h/2-Math.abs(y)-.5);
            if(fit>.3) glow(ctx,x,y,fit,a);
        };
        if(key==='explosion') {
            // ateş topu: büyürken söner, etrafında yumuşak duman/alev bulutları
            blob(ctx,0,0,r*(.5+.5*p),1-p*.75);
            for(let j=0;j<9;j++) {
                const a=j*Math.PI*2/9+i*.35, d=r*(.16+.42*p)*(.8+.2*Math.sin(j*2.3));
                blob(ctx,Math.cos(a)*d,Math.sin(a)*d,r*(.22+.22*p),(1-p)*.8);
            }
            if(p<.4) blob(ctx,0,0,r*.28,1);
            ctx.lineCap='round';
            for(let j=0;j<15;j++){
                const a=j*2.4, d=r*(.27+.62*p)*(.83+.15*Math.sin(j*17));
                ctx.strokeStyle='rgba(255,255,255,'+(.92*(1-p))+')';
                ctx.lineWidth=.65+(1-p)*.84;ctx.beginPath();
                ctx.moveTo(Math.cos(a)*d*.64,Math.sin(a)*d*.64);
                ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);ctx.stroke();
            }
        } else if(key==='flame') {
            // alev dili: alttan yukarı küçülen, titreyen parıltılar
            for(let j=0;j<7;j++) {
                const f=j/6;
                blob(ctx,Math.sin(f*5+i*2.1)*2.5*f,h/2-9-f*(h-17),(w/2-1)*(1-f*.68),.85-f*.35);
            }
            blob(ctx,0,h/2-9,w*.2,1);
        } else if(key==='bolt') {
            // yatay şerit kareye oval parıltı: kenarlara değmeden söner
            ctx.save(); ctx.scale(1,(h/2-.5)/(w/2-.5)); glow(ctx,0,0,w/2-.5,.35); ctx.restore();
            ctx.lineCap='round'; ctx.lineJoin='round';
            const step=(w/2-3)/3;
            const path=()=>{ ctx.beginPath(); for(let j=-3;j<=3;j++) ctx.lineTo(step*j,(j%2?1:-1)*(i?-2.5:2.5)); };
            for(const [lw,al] of [[5,.15],[3,.35],[1.6,.7],[.7,1]]) { path(); ctx.strokeStyle=`rgba(255,255,255,${al})`; ctx.lineWidth=lw; ctx.stroke(); }
        } else {
            // kıvılcım: yumuşak nokta + ince parıltı çarpısı
            blob(ctx,0,0,r,.9);
            blob(ctx,0,0,r*.4,1);
            ctx.strokeStyle='rgba(255,255,255,.5)'; ctx.lineWidth=.35;
            ctx.beginPath(); ctx.moveTo(-r,0); ctx.lineTo(r,0); ctx.moveTo(0,-r); ctx.lineTo(0,r); ctx.stroke();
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

// Mermi ve patlama ışığı. Aynı renk için aynı malzemeyi kullan.
export function lightHalos(scene) {
    const keys={bullet:0x53deff,enemy_bullet:0xff5924,explosion:0xffa839,
        ice_shard:0x64efff,enemy_lava:0xff6a18,charge_shot:0x6deeff,fireball:0xff6117,bolt:0xffef42};
    const materials=new Map();
    const tex=new DynamicTexture('aura',64,scene,false);
    const ctx=tex.getContext();
    glow(ctx,32,32,32,.93);
    tex.hasAlpha=true;tex.update();
    return (node,key)=>{
        const color=keys[key];
        if(!color)return null;
        if(!materials.has(color)){
            const mat=new StandardMaterial('halo'+key,scene);
            mat.disableLighting=true;mat.emissiveColor=Color3.FromInts(color>>16,(color>>8)&255,color&255);
            mat.opacityTexture=tex;mat.alphaMode=Constants.ALPHA_ADD;
            mat.disableDepthWrite=true;mat.backFaceCulling=false;
            materials.set(color,mat);
        }
        const halo=MeshBuilder.CreatePlane('halo',{size:key==='explosion'?1.7:key==='bolt'?2:38},scene);
        halo.material=materials.get(color);halo.parent=node;
        halo.isPickable=false;halo.billboardMode=7;
        return halo;
    };
}
