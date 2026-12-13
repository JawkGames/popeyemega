import { Mesh, VertexBuffer, StandardMaterial, Color3 } from '@babylonjs/core';

// A plume is a bundle of tapered 3D tubes. The radius, axis and temperature
// travel up each tongue together. All tongues share one draw call.
const materials = new WeakMap();
export function fireVolume(scene, small = false) {
    let mat = materials.get(scene);
    if (!mat) {
        mat = new StandardMaterial('incandescence', scene);
        mat.disableLighting = true;
        mat.emissiveColor = Color3.White();
        mat.disableDepthWrite = true;
        mat.backFaceCulling = false;
        materials.set(scene, mat);
    }
    const mesh = new Mesh('fireVolume', scene);
    mesh.material = mat;
    mesh.hasVertexAlpha = true;
    mesh.isPickable = false;
    const count = small ? 7 : 15, sides = small ? 6 : 9, steps = small ? 12 : 25;
    const vertices = count * (steps + 1) * sides;
    const positions = new Float32Array(vertices * 3), colors = new Float32Array(vertices * 4);
    const indices = [], circle = [], tongues = [];
    for (let j=0; j<sides; j++) {
        const a = j*2*Math.PI/sides;
        circle.push([Math.cos(a), Math.sin(a)]);
    }
    for (let k=0; k<count; k++) {
        const core = k === count-1;
        const a = k*2.4, phase = mesh.uniqueId*.31 + k*3.76;
        const r = core || !k ? 0 : .32 + .054*Math.sin(k*1.28);
        tongues.push({ x:r*Math.cos(a), z:r*Math.sin(a), phase, outer: !core && k>0,
            width:core ? .21 : !k ? .31 : .095+.053*Math.sin(k*1.71),
            height:core ? .66 : !k ? .98 : .46+.39*(.5+.5*Math.cos(a)),
            heat:core ? 1 : !k ? .56 : .54+.25*Math.cos(k),
            alpha:core ? .97 : !k ? .68 : .51 });
        for (let i=0; i<steps; i++) {
            const base = (k*(steps+1)+i)*sides;
            for (let j=0; j<sides; j++) {
                const l=base+j, h=base+(j+1)%sides;
                indices.push(l,h,l+sides,h,h+sides,l+sides);
            }
        }
    }
    function shape(time) {
        let p=0, c=0;
        const wind=time*7.2 + mesh.uniqueId;
        for (const f of tongues) {
            const t = wind + f.phase + .94*Math.sin(time*3.1+f.phase);
            const height = f.height*(.936 + .065*Math.sin(t) + .041*Math.sin(1.74*t));
            for (let i=0; i<=steps; i++) {
                const u=i/steps, y=u*height, wave=t-11*y;
                const ripple = Math.sin(2.37*wave+f.phase);
                const curl = Math.sin(wave) + .41*ripple + .18*Math.sin(4.2*wave);
                const x=f.x*(1-.22*u) + y*(.105*Math.sin(wind-7*y) + (f.outer ? .21 : .125)*curl);
                const z=f.z + y*.11*Math.cos(wave);
                const eddy = f.outer ? .6+.4*Math.sin(22*y-2*t) : 1;
                const radius=f.width*(1-u)**.72*(1+.22*curl+.16*ripple)*eddy;
                const heat=Math.max(0,Math.min(1, f.heat*(1-u*.87) + .083*curl + .09*(1-u)));
                const blueBase=Math.max(0,1-u*8)*.42;
                const alpha=f.alpha*Math.min(1,(1-u)*5)*eddy;
                for (const [cx,cz] of circle) {
                    positions[p++]=x+radius*cx;
                    positions[p++]=y-.5;
                    positions[p++]=z+radius*cz;
                    const hot=heat*(.92+.08*cz);
                    colors[c++]=1-blueBase;
                    colors[c++]=Math.min(1,.032+1.31*hot);
                    colors[c++]=Math.min(1,blueBase+.007+.98*hot**4);
                    colors[c++]=alpha*(.44+.56*Math.abs(cz));
                }
            }
        }
    }
    shape(0);
    mesh.setVerticesData(VertexBuffer.PositionKind, positions, true);
    mesh.setVerticesData(VertexBuffer.ColorKind, colors, true);
    mesh.setIndices(indices);
    let frozen = false;
    return { mesh, update(time, ice = false) {
        if (ice) {
            if (frozen) return;
            frozen = true;
            // Keep the last positions and opacity exactly as they were at impact.
            for (let i=0; i<colors.length; i+=4) {
                const heat = colors[i+1];
                colors[i] = .04 + .66*heat**3;
                colors[i+1] = .32 + .66*heat;
                colors[i+2] = 1;
            }
            mesh.updateVerticesData(VertexBuffer.ColorKind, colors);
            return;
        }
        frozen = false;
        shape(time);
        mesh.updateVerticesData(VertexBuffer.PositionKind, positions);
        mesh.updateVerticesData(VertexBuffer.ColorKind, colors);
    }};
}
