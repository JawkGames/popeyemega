// Geometry in game pixels. Bake decoration into vertex colours per moving joint,
// so rivets, seams and face details don't each cost a draw call.
import { Color3, DirectionalLight, HemisphericLight, Matrix, Mesh, Quaternion,
    StandardMaterial, TransformNode, Vector3, VertexData, FresnelParameters } from '@babylonjs/core';

export function studio(scene) {
    const sky = new HemisphericLight('sky', new Vector3(0, 1, -0.25), scene);
    sky.diffuse = new Color3(.92, .95, 1);
    sky.groundColor = new Color3(.52, .48, .7);
    sky.intensity = .72;
    const sun = new DirectionalLight('sun', new Vector3(-.83, -1, .24), scene);
    sun.diffuse = new Color3(1, .87, .72);
    sun.intensity = .8;
    const rim = new DirectionalLight('rim', new Vector3(.65, -.22, -1), scene);
    rim.diffuse = new Color3(.47, .78, 1);
    rim.intensity = 1.17;
    return [sky, sun, rim];
}

let scene;
const materials = new Map();
const shapes = new Map();
const batches = new WeakMap();
export function setModelScene(s) { scene = s; materials.clear(); }

function surface(type) {
    if (materials.has(type)) return materials.get(type);
    const m = new StandardMaterial(type, scene);
    const polished = type === 'alloy';
    m.specularColor = Color3.White().scale(polished ? .56 : type === 'skin' ? 0 : .09);
    m.specularPower = polished ? 52 : 22;
    // A low, warm fill keeps the sculpt readable when it turns away from the key.
    if (type === 'complexion') {
        m.diffuseColor = new Color3(.92, .925, .95);
        m.emissiveColor = new Color3(.144, .085, .047);
        m.specularColor = new Color3(.044, .032, .026);
        m.specularPower = 26;
    }
    if (polished || type === 'glass') {
        const f = m.emissiveFresnelParameters = new FresnelParameters();
        f.leftColor = new Color3(.29, .5, .76);
        f.rightColor = Color3.Black();
        f.power = 3.5;
    }
    // Boyalı yüzeylerde yumuşak kenar ışığı: 2018 tarzı çizgi film hacmi.
    if (type === 'paint') {
        const f = m.emissiveFresnelParameters = new FresnelParameters();
        f.leftColor = new Color3(.2, .24, .3);
        f.rightColor = Color3.Black();
        f.power = 2.6;
        f.bias = .05;
    }
    if (type === 'glass') m.alpha = .26;
    if (type === 'light') {
        m.disableLighting = true;
        m.emissiveColor = Color3.White();
    }
    materials.set(type, m);
    return m;
}

export function joint(parent, name, x = 0, y = 0, z = 0) {
    const n = new TransformNode(name, scene);
    n.position.set(x, y, z);
    n.parent = parent;
    return n;
}
// Local ambient occlusion. Approximate the largest rounded parts by ellipsoids.
// Bake once at build time, independent of screen resolution and animation.
function contactShade(data, occluders) {
    const { positions:p, normals:n, colors:c } = data;
    for(let j=0,k=0;j<p.length;j+=3,k+=4) {
        let shadow=0;
        for(const o of occluders) {
            const x=o.x-p[j], y=o.y-p[j+1], z=o.z-p[j+2];
            const facing=x*n[j]+y*n[j+1]+z*n[j+2];
            if (facing < -1) continue;
            const r=x*x*o.a+y*y*o.b+z*z*o.c;
            if (r>3 || r<.4) continue;
            const shade=(1-Math.abs(Math.sqrt(r)-1)*1.38)*Math.min(1,(1+facing)*.55);
            shadow=Math.max(shadow,shade);
        }
        c[k]*=1-.39*shadow;
        c[k+1]*=1-.46*shadow;
        c[k+2]*=1-.46*shadow;
    }
}

export function model(name, build) {
    const root = joint(null, name);
    root.scaling.setAll(1 / 32);
    build(root);
    for (const n of [root, ...root.getDescendants()]) {
        const batch = batches.get(n);
        if (!batch) continue;
        for (const [type, data] of batch) {
            if (batch.occluders && type !== 'light') contactShade(data, batch.occluders);
            const mesh = new Mesh(n.name + '-' + type, scene);
            data.applyToMesh(mesh);
            mesh.material = surface(type);
            mesh.parent = n;
            mesh.isPickable = false;
        }
        batches.delete(n);
    }
    return root;
}

function stamp(parent, key, make, x, y, z, w, h, d, color, type = 'paint', rot = 0) {
    if (!shapes.has(key)) shapes.set(key, make());
    const shape = shapes.get(key);
    let batch = batches.get(parent);
    if (!batch) batches.set(parent, batch = new Map());
    if (key.startsWith('o') && Math.min(w,h,d)>2 && !rot && type !== 'glass') {
        (batch.occluders ??= []).push({x,y,z,a:4/(w*w),b:4/(h*h),c:4/(d*d)});
    }
    if (!batch.has(type)) {
        const data = new VertexData();
        Object.assign(data, { positions: [], normals: [], indices: [], colors: [] });
        batch.set(type, data);
    }
    const dst = batch.get(type);
    const q = typeof rot === 'number' ? Quaternion.RotationYawPitchRoll(0, 0, rot) : rot;
    const transform = Matrix.Compose(new Vector3(w, h, d), q, new Vector3(x, y, z));
    const normal = Matrix.Identity();
    transform.toNormalMatrix(normal);
    const p = new Vector3(), v = new Vector3();
    const start = dst.positions.length / 3;
    for (const i of shape.indices) dst.indices.push(i + start);
    for (let i = 0; i < shape.positions.length; i += 3) {
        Vector3.FromArrayToRef(shape.positions, i, p);
        const shade = type === 'light' ? 1 : Math.max(.64, Math.min(1, .91 + p.y * ((key.startsWith('patch:') || key.startsWith('panel:')) ? .018 : .29)));
        Vector3.TransformCoordinatesToRef(p, transform, p);
        Vector3.FromArrayToRef(shape.normals, i, v);
        Vector3.TransformNormalToRef(v, normal, v);
        v.normalize();
        dst.positions.push(p.x, p.y, p.z);
        dst.normals.push(v.x, v.y, v.z);
        const rgb = shape.tints ? shape.tints[i/3] : color;
        // Fırçalanmış alaşımın ufuk yansıması ve soğuk üst ışığı.
        const alloy=type==='alloy';
        const stripe=alloy ? .16*Math.exp(-((v.y-.32)**2)*63)+.055*Math.max(0,-v.y) : 0;
        const light=shade*(alloy ? .88+.12*Math.abs(v.y) : 1)/255;
        dst.colors.push(Math.min(1,(rgb>>16)*light+stripe*.65),
            Math.min(1,(rgb>>8&255)*light+stripe*.88),Math.min(1,(rgb&255)*light+stripe),1);
    }
}
export const metal = 'alloy', lit = 'light', PI = Math.PI;
export const roll = (rx, ry = 0, rz = 0) => Quaternion.RotationYawPitchRoll(ry, rx, rz);
export function oval(n, x,y,z, w,h,d, color, type, rot, seg = 10) {
    if (type===metal && Math.max(w,h,d)>=5) seg=Math.max(seg,14);
    stamp(n, 'o'+seg, () => VertexData.CreateSphere({segments:seg}), x,y,z,w,h,d,color,type,rot);
}
export function block(n, x,y,z, w,h,d, color, type, rot) {
    // Round the edges of large machined panels. Thin stripes remain simple quads.
    const small=Math.min(w,h,d);
    if (type!==metal || small<1.25 || Math.max(w,h,d)<4) {
        stamp(n, 'b', () => VertexData.CreateBox({size:1}), x,y,z,w,h,d,color,type,rot);
        return;
    }
    const radius=Math.min(.45,small*.15);
    stamp(n,'panel:'+w+','+h+','+d,()=>{
        const positions=[], normals=[], indices=[];
        const dims=[w,h,d];
        for(let axis=0;axis<3;axis++) for(const sign of [-1,1]){
            const start=positions.length/3, a=(axis+1)%3, b=(axis+2)%3;
            for(let j=0;j<4;j++) for(let i=0;i<4;i++){
                const v=[0,0,0],normal=[0,0,0];
                v[axis]=sign*(dims[axis]/2-radius);
                normal[axis]=sign;
                v[a]=(i<2?-1:1)*(dims[a]/2-radius);
                v[b]=(j<2?-1:1)*(dims[b]/2-radius);
                normal[a]=i===0?-1:i===3?1:0;
                normal[b]=j===0?-1:j===3?1:0;
                const r=Math.hypot(...normal);
                positions.push(...v.map((x,k)=>x+radius*normal[k]/r));
                normals.push(...normal.map(x=>x/r));
                const k=start+j*4+i;
                if(i<3&&j<3) indices.push(...(sign>0?[k,k+4,k+1,k+1,k+4,k+5]:[k,k+1,k+4,k+1,k+5,k+4]));
            }
        }
        return {positions,normals,indices};
    },x,y,z,1,1,1,color,type,rot);
}
export function drum(n, x,y,z, top,bottom,h, color, type, rot, sides=24) {
    const ratio = top / bottom;
    // Çevreye iki ince pah ekle. Modelin dış ölçüsü ve bağlantıları sabit kalır.
    if(type===metal && sides>=12 && top>=2 && bottom>=2 && h>=.65) {
        const bevel=Math.min(.16,h*.19,top*.06,bottom*.06);
        const e=bevel/h, cut=2*bevel/bottom;
        const profile=[[0,-.5],[1-cut,-.5],[1,-.5+e],[ratio,.5-e],[ratio-cut,.5],[0,.5]];
        stamp(n,'bevel:'+sides+':'+ratio+':'+e+':'+cut,()=>{
            const positions=[], indices=[], normals=[];
            for(let j=0;j<5;j++) {
                const [r,y0]=profile[j], [s,y1]=profile[j+1];
                const slope=(r-s)*.5, dy=y1-y0;
                for(let i=0;i<=sides;i++) {
                    const t=2*PI*i/sides, a=Math.cos(t), b=Math.sin(t), k=positions.length/3;
                    positions.push(a*r/2,y0,b*r/2,a*s/2,y1,b*s/2);
                    normals.push(a*dy,slope,b*dy,a*dy,slope,b*dy);
                    if(i<sides) indices.push(k,k+2,k+1,k+1,k+2,k+3);
                }
            }
            return {positions,indices,normals};
        },x,y,z,bottom,h,bottom,color,type,rot);
        return;
    }
    stamp(n, 'd'+ratio+':'+sides, () => VertexData.CreateCylinder({height:1, diameterTop:ratio, diameterBottom:1, tessellation:sides}),
        x,y,z,bottom,h,bottom,color,type,rot);
}
export function ring(n, x,y,z, d,t, color, type, rot) {
    stamp(n, 'r'+t/d, () => VertexData.CreateTorus({diameter:1, thickness:t/d, tessellation:20}), x,y,z,d,d,d,color,type,rot);
}
export function rod(n, a,b, width,color,type,end=width, sides=10) {
    const [x,y,z] = a, [u,v,w] = b;
    const axis = new Vector3(u-x,v-y,w-z);
    const h = axis.length();
    if (!h) return;
    const q = Quaternion.Identity();
    Quaternion.FromUnitVectorsToRef(Vector3.Up(), axis.normalize(), q);
    drum(n,(x+u)/2,(y+v)/2,(z+w)/2,end,width,h,color,type,q,sides);
}
export function arc(n, points, width, color, type) {
    points.forEach((p,i) => {
        if (i) rod(n,points[i-1],p,width,color,type);
        oval(n,...p,width,width,width,color,type,0,3);
    });
}

// Parametric patches share the same vertex batches as the primitive shapes.
export function patch(n,key,cols,rows,point,color,type='skin') {
    stamp(n,'patch:'+key,()=>{
        const data=new VertexData(), positions=[], indices=[], normals=[];
        // A colour field, like the geometry, is evaluated once per unique patch.
        if (typeof color === 'function') data.tints = [];
        for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
            const u=i/cols, v=j/rows, p=point(u,v);
            positions.push(...p);
            if (data.tints) data.tints.push(color(u,v,p));
            if(i<cols && j<rows) {
                const a=j*(cols+1)+i, b=a+cols+1;
                indices.push(a,a+1,b,b,a+1,b+1);
            }
        }
        VertexData.ComputeNormals(positions,indices,normals);
        return Object.assign(data,{positions,indices,normals});
    },0,0,0,1,1,1,color,type);
}

// Tapered tube with shared vertices along each bend.
export function stroke(n,key,path,width,color,steps=16) {
    patch(n,key,steps,10,(u,v)=>{
        const p=Vector3.FromArray(path(u));
        const tangent=Vector3.FromArray(path(Math.min(1,u+.005)))
            .subtract(Vector3.FromArray(path(Math.max(0,u-.005)))).normalize();
        const a=Vector3.Cross(tangent,Vector3.Up()).normalize();
        const b=Vector3.Cross(tangent,a);
        const radius=.01+.5*width*Math.sin(PI*u)**.6;
        return p.add(a.scale(radius*Math.cos(2*PI*v))).add(b.scale(radius*Math.sin(2*PI*v))).asArray();
    },color);
}

// Flat cut faces keep the edge highlights sharp even on small game models.
export function facets(n, points, faces, palette, type=metal) {
    const key='facets:'+JSON.stringify([points,faces,palette]);
    stamp(n,key,()=>{
        const positions=[],indices=[],normals=[],tints=[];
        faces.forEach(([a,b,c],j)=>{
            for(const k of [a,b,c]) {
                indices.push(indices.length);
                positions.push(...points[k]);
                tints.push(palette[j%palette.length]);
            }
        });
        VertexData.ComputeNormals(positions,indices,normals);
        return {positions,indices,normals,tints};
    },0,0,0,1,1,1,0xffffff,type);
}

export function crystal(n,x,y,z,h,r,lean=0) {
    const points=[[x+lean,y+h,z],[x,y-.4*r,z]], faces=[];
    for(let j=0;j<6;j++) {
        const a=j*PI/3, b=2+j, c=2+(j+1)%6;
        points.push([x+r*Math.cos(a)+lean*.39,y+h*(.38+.08*Math.sin(a)),z+r*Math.sin(a)]);
        faces.push([0,b,c],[1,c,b]);
    }
    facets(n,points,faces,[0xc6ffff,0x267ac3,0x56cdfd,0x16469d,0xf3ffff,0x5bcafb,0x52c8fc,0x225ec6,0xb0faff,0x1a85c8,0x79edff,0x37bff5]);
    for(const j of [4,6,7]){
        rod(n,points[j],points[0],r*.077,0xeaffff,lit,.022,4);
        rod(n,points[j],points[1],r*.042,0x72eaff,lit,.015,4);
    }
}
