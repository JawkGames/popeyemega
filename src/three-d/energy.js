// Each discharge uses one reusable vertex buffer, including the soft corona,
// hot centre and offshoots. Coordinates are local to the model's socket.
import { Mesh, StandardMaterial, Color3, Constants, VertexBuffer } from '@babylonjs/core';
import { fireVolume } from './combustion.js';

const mats = new WeakMap();
const wave = (a) => Math.sin(a*13.7)*.61 + Math.sin(a*43.1)*.39;
function stream(parent, mode, size) {
    const scene=parent.getScene(), electric=mode==='bolt', ice=mode==='ice_shard';
    const count=electric?44:ice?16:9;
    const positions=new Float32Array(count*12), colors=new Float32Array(count*16), indices=[];
    let material=mats.get(scene);
    if(!material) {
        material=new StandardMaterial('plasma',scene);
        material.disableLighting=true;
        material.emissiveColor=Color3.White();
        material.backFaceCulling=false;
        material.disableDepthWrite=true;
        material.alphaMode=Constants.ALPHA_ADD;
        mats.set(scene,material);
    }
    const mesh=new Mesh('stream',scene);
    mesh.material=material;
    mesh.hasVertexAlpha=true;
    mesh.isPickable=false;
    mesh.parent=parent;
    for(let i=0;i<count;i++) {
        const k=i*4;
        indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    let pos, col;
    function line(x,y,u,v,z,r,end,c,a,b) {
        const dx=u-x,dy=v-y,inv=1/(Math.hypot(dx,dy)||1);
        for(let i=0;i<4;i++) {
            const w=(i%2?1:-1)*(i<2?r:end)*inv;
            positions[pos++]=(i<2?x:u)-w*dy;
            positions[pos++]=(i<2?y:v)+w*dx;
            positions[pos++]=z;
            colors[col++]=(c>>16)/255;
            colors[col++]=(c>>8&255)/255;
            colors[col++]=(c&255)/255;
            colors[col++]=i<2?a:b;
        }
    }
    const warm=mode==='enemy_bullet'||mode==='fireball'||mode==='embers';
    const color=warm?0xff4a13:ice?0x62dfff:0x39bcff;
    const seed=mesh.uniqueId*.337;
    let last=-1;
    function shape(time) {
        pos=col=0;
        if(electric) {
            let x=-.55,y=0;
            for(let j=1;j<=12;j++) {
                const u=j/12-.55, v=j===12?0:wave(seed+last*.38+j)*.124;
                const z=wave(j+last)*.042;
                line(x,y,u,v,z,.118,.108,0x6655ff,.45,.51);
                line(x,y,u,v,z,.044,.034,0xffbb22,.95,.82);
                line(x,y,u,v,z,.016,.013,0xffffed,1,1);
                if(j%3===2) {
                    const h=(j%2?1:-1)*.16;
                    line(x,y,x-.07,y+h*.57,z,.011,.007,0xffeb90,1,.8);
                    line(x-.07,y+h*.57,x-.18,y+h,z,.007,0,0xc6efff,.8,0);
                }
                x=u;y=v;
            }
        } else {
            const frost=ice||mode==='frost';
            const trail=mode!=='frost'&&mode!=='embers';
            if(trail) line(-size,0,0,0,0,0,size*.16,color,0,.75);
            for(let j=0;pos<positions.length;j++){
                const f=(time*(ice?2.9:1.82)+j*.618+seed)%1;
                const x=trail?-f*size:wave(seed+j)*size*.44;
                const y=trail?wave(j+seed)*size*(.04+f*.22):size*f;
                const r=size*(.012+.021*(1-f)), z=wave(j*3)*size*.22;
                const l=trail?size*.135:0;
                line(x,y,x-l,y+(trail?0:r*4),z,r,0,j%3?color:0xffffff,1-f,.16);
                if(frost && pos<positions.length) line(x,y-r*2,x,y+r*2,z,r*.58,0,0xffffff,1-f,.2);
            }
        }
    }
    shape(0);
    mesh.setVerticesData(VertexBuffer.PositionKind,positions,true);
    mesh.setVerticesData(VertexBuffer.ColorKind,colors,true);
    mesh.setIndices(indices);
    const update=(t)=>{
        const frame=Math.floor(t*(electric?18:30));
        if(frame===last) return;
        last=frame; shape(t);
        mesh.updateVerticesData(VertexBuffer.PositionKind,positions);
        mesh.updateVerticesData(VertexBuffer.ColorKind,colors);
    };
    update.mesh=mesh;
    return update;
}

export function projectileFX(node,key) {
    const length={bullet:15,enemy_bullet:12,ice_shard:28,charge_shot:32,fireball:27}[key];
    return length ? stream(node,key,length) : null;
}

export function discharge(node, length) {
    const update=stream(node,'bolt',1);
    update.mesh.scaling.setAll(length);
    return update;
}

export function armourFX(node) {
    const effects=[];
    for(const socket of node.getDescendants()) {
        if(!socket.name.startsWith('crest_') || socket.parent.name.startsWith('arm')) continue;
        if(socket.name==='crest_ates') {
            const fire=fireVolume(node.getScene(),true);
            fire.mesh.scaling.set(7,10,6);
            fire.mesh.position.set(0,4,0);
            fire.mesh.parent=socket;
            effects.push(t=>fire.update(t),stream(socket,'embers',12));
        } else if(socket.name==='crest_elektrik'){
            const update=discharge(socket,10);
            const arc=update.mesh;
            arc.rotation.y=1.22;
            arc.position.set(.45,3.77,0);
            effects.push(update);
        } else if(socket.name==='crest_buz') effects.push(stream(socket,'frost',10));
    }
    return effects;
}
