import { stroke, patch, joint, model, oval, block, drum, ring, arc, rod, metal, lit, roll, PI } from './workshop.js';

const navy = 0x101b35, gold = 0xffb333, snow = 0xf2f9ff, black = 0x110f1c;
const skin = 0xffaf72, nose = 0xf8895d, ink = 0x351923, lip = 0xba533b;
const side = roll(PI/2), face = -PI/2;
// Enamel, trim, power core
export const SUITS = {
    buster: [0x1268e8, 0x44ceff, 0x79fdff],
    kesici: [0xb0c8dc, 0xff3448, 0xffee99],
    tas: [0xac5330, 0xffac43, 0xffda6f],
    elektrik: [0xffb700, 0x6133ab, 0xffff63],
    buz: [0x31c4f8, 0xe5fdff, 0x7effff],
    ates: [0xe92c10, 0xff870f, 0xffec41],
    bomba: [0x374561, 0xff6b21, 0xff4024]
};

function anchor(n,x,y,z,s,c,front=false) {
    const a = joint(n,'anchor',x,y,z);
    a.scaling.setAll(s);
    a.rotation.y = front ? -PI/2 : -.63;
    ring(a,0,1.24,0,.76,.27,c,metal,side);
    arc(a,[[0,.9,0],[0,-1.2,0]],.33,c);
    arc(a,[[-.64,.36,0],[.64,.36,0]],.24,c);
    arc(a,[[-1.25,-.48,0],[-.94,-.93,0],[0,-1.26,0],[.94,-.93,0],[1.25,-.48,0]],.31,c);
    for (const i of [-1,1]) drum(a,i*1.18,-.55,0,0,.72,.9,c,undefined,i*.37,4);
}
export function blade(n,x,y,z,d) {
    const a = joint(n,'spin',x,y,z);
    a.scaling.setAll(d/10);
    drum(a,0,0,0,8.2,8.2,1,0x9eaeca,metal,side);
    for (let i=0;i<12;i++) {
        const t=i*PI/6;
        drum(a,-4.22*Math.sin(t),4.22*Math.cos(t),0,0,2.25,2.36,snow,metal,t-.55,4);
    }
    for (const i of [-1,1]) {
        drum(a,0,0,i*.52,5.8,5.8,.25,navy,metal,side);
        ring(a,0,0,i*.74,4.4,.5,0xff4432,lit,side);
        drum(a,0,0,i*.8,2.6,2.6,.7,gold,metal,side,6);
    }
}

function flame(n,x,y,z,h) {
    const f=joint(n,'flame',x,y,z);
    for (let i=0;i<3;i++) {
        const c=[0xff3916,0xff921b,0xfff174][i], r=h*(1-i*.21);
        const path=[[0,0,0],[.04*r,.34*r,0],[-.15*r,.65*r,0],[-.07*r,r,0]];
        const widths=[.28,.54,.25,0];
        for(let j=0;j<3;j++) {
            const a=path[j].slice(), b=path[j+1].slice();
            a[2]=b[2]=-i*.15*h;
            a[0]+=i*.12*h; b[0]+=i*.12*h;
            rod(f,a,b,widths[j]*r,c,lit,widths[j+1]*r);
        }
    }
}

function fuse(n,x,y,z) {
    drum(n,x,y,z,2.35,2.9,1.3,gold,metal);
    arc(n,[[x,y,z],[x-.4,y+1.6,z],[x-1.5,y+2.15,z],[x-2.9,y+2.3,z]],.62,0xe6ba74);
    const a=joint(n,'flame',x-3,y+2.3,z);
    oval(a,0,0,0,1.75,1.75,1.75,0xffef79,lit);
    for (let i=0;i<8;i++) rod(a,[0,0,0],[2.4*Math.cos(i*.785),2.4*Math.sin(i*.785),0],.58,0xffac18,lit,0);
}

function crest(n,id,x,y,z,k=1) {
    const p=joint(n,'crest',x,y,z);
    p.scaling.setAll(k);
    if(id==='buz') {
        for(let i=-2;i<=2;i++) {
            const h=6-Math.abs(i)*.9;
            rod(p,[0,-.4,i*1.25],[-1,h,i*2.35],2.9,i%2?snow:0x59ddff,metal,0,5);
            rod(p,[.84,0,i*1.25],[-1,h,i*2.35],.87,0xc1ffff,lit,0,4);
        }
    } else if(id==='ates') {
        for(let i=-2;i<=2;i++) flame(p,i%2,0,i*1.55,6.6-Math.abs(i)*1.45);
    } else if(id==='bomba') fuse(p,0,0,0);
    else if(id==='kesici') blade(p,0,1,0,7.4);
    else if(id==='tas') {
        for(let i=-1;i<=1;i++) {
            drum(p,-.65,1,i*2.5,2.8,3.6,3.9-Math.abs(i),0xbb6532,metal,.36,5);
            drum(p,-.65,1.6,i*2.5,2.93,3,.32,gold,lit,.36,5);
        }
    } else if(id==='elektrik') {
        for(const i of [-1,1]) {
            const coil=joint(p,'coil',0,-.7,i*3);
            coil.rotation.x=i*.46;
            drum(coil,0,2,0,1.3,2,4.8,navy,metal);
            for(let j=0;j<4;j++) ring(coil,0,j*.9+.7,0,2.15,.49,gold,metal);
            oval(coil,0,4.8,0,2.35,2.35,2.35,0xfffd8c,lit);
        }
        arc(p,[[0,4,-4.9],[0,3,-2],[0,5,0],[0,3,1],[0,5,3],[0,4,4.9]],.5,0xfffb6a,lit);
    }
}

function sailorFace(h,id) {
    const [c,trim]=SUITS[id];
    const tan=0xedaf88, blush=0xe99c78, brow=0x29191a;
    // A loft from the chin to the crown. Each row describes height, centre,
    // forward radius and half-width. Keep the smile on this same surface.
    const profile=[
        [-7.3,3.6,.05,.05],[-7,3.6,2.1,2.8],[-6.4,3.5,3.55,4.25],
        [-5.5,3.25,4.65,5.35],[-4.4,2.8,5.46,5.7],[-3.4,2.1,5.95,5.64],
        [-2.6,1.42,5.85,5.42],[-1.9,.7,5.36,5.24],[-1,.05,4.98,5.18],
        [0,-.46,4.96,5.27],[1,-.65,5,5.31],[2,-.72,5,5.25],
        [3,-.78,4.97,5.12],[4,-.8,4.8,4.94],[5,-.8,4.4,4.5],[6,-.8,3,3],[7,-.8,.01,.01]
    ];
    function cheek(a,y,offset=0) {
        let j=1;
        while(j<profile.length-1 && y>profile[j][0]) j++;
        const lo=profile[j-1], hi=profile[j], t=(y-lo[0])/(hi[0]-lo[0]);
        const mix=k=>lo[k]+(hi[k]-lo[k])*t;
        const z=Math.sin(a)*mix(3);
        const cleft=Math.exp(-z*z*.92-((y+5.9)**2)*.27)*Math.max(0,Math.cos(a));
        const chin=.83*Math.exp(-((y+5.1)**2)*.22)*Math.max(0,Math.cos(a));
        return [mix(1)+Math.cos(a)*(mix(2)+offset)+chin-.76*cleft,y+.52*cleft,z+offset*Math.sin(a)];
    }
    patch(h,'jaw',80,16,(u,v)=>cheek((u-.5)*2*PI,profile[16*v][0]),tan);
    // Rounded, tapered strokes along the face.
    for(const i of [-1,1]) {
        oval(h,-1.59,-.62,i*5.06,2.47,3.04,1.54,tan,'skin',.4,14);
        oval(h,-1.54,-.58,i*5.66,1.53,2.05,.43,0xb8654c,'skin',.4);
        oval(h,-1.16,-.91,i*5.84,.77,1.01,.32,blush,'skin');
    }
    stroke(h,'nearBrow',t=>cheek(-1.12+.99*t,2.86+1.06*Math.sin(PI*t*1.53)-1.51*t,.13),.29,brow,24);
    stroke(h,'farBrow',t=>cheek(.09+.72*t,2.04+1.36*Math.sin(PI*t)+.49*t,.13),.25,brow);
    stroke(h,'wink',t=>cheek(-.86+.6*t,.71+.35*Math.sin(PI*t)-.63*t,.14),.26,brow);
    const eye=joint(h,'eye',3.96,1.31,1.58);
    eye.rotation.y=-.3;
    oval(eye,0,0,0,1.22,2.48,1.79,0xfff6ea,'skin',-.04,16);
    oval(eye,.54,-.16,-.24,.49,1.37,1.02,0x191318,'skin',0,14);
    oval(eye,.77,.22,-.41,.11,.27,.21,snow);
    // Swept grin with an ivory upper edge and a rounded tongue.
    function grin(u,v,depth) {
        const top=.18-1.54*Math.sin(u*PI*.84);
        const gap=3.76*Math.sin(PI*u)**.47*(1.17-.97*u);
        return cheek(-1.14+.92*u,top-(1-v)*gap,depth);
    }
    patch(h,'grin',36,10,(u,v)=>grin(u,v,.19),0x300f14);
    patch(h,'teeth',30,3,(u,v)=>grin(u,.755+.245*v,.26),0xffe9cf);
    patch(h,'tongue',20,4,(u,v)=>grin(.035+.45*u,.38*Math.sin(PI*u)**.66*v,.28),0xd45554);
    stroke(h,'upperLip',t=>grin(t,1,.32),.62,blush,36);
    stroke(h,'lowerLip',t=>grin(t,0,.32),.49,blush,36);
    oval(h,5.14,-1.13,0,3.67,2.63,3.75,blush,'skin',-.22,18);
    oval(h,6.43,-1.63,0,3.94,3.15,4.27,0xf1a17b,'skin',-.14,22);
    // Carry the smile around the far side of the nose to the mouthpiece.
    const lip=t=>cheek(-.22+.65*t,-.56-2.52*Math.sin(t*PI*.54),.36);
    stroke(h,'pipeLip',lip,.47,blush);
    const bite=lip(1);
    const bend=[9.62,-3.08,3.76];
    oval(h,...bite,.93,.69,1.02,0x692e21,'skin');
    rod(h,bite,bend,.52,0x502619,'skin',.39);
    rod(h,bend,[13.37,-1.45,4.83],.39,0x884826,'skin',.48);
    const pipe=joint(h,'pipe',13.92,-.97,4.98);
    pipe.rotation.z=-.24;
    drum(pipe,0,0,0,2.31,1.94,2.42,0x91552e);
    ring(pipe,0,1.21,0,2.08,.25,0xb77b47);
    drum(pipe,0,1.22,0,1.91,1.91,.07,0x321914);
    const hat=joint(h,'cap',-.77,4.31,0);
    hat.rotation.z=.17;
    hat.rotation.x=.055;
    oval(hat,.22,2.25,0,13.38,5.92,13.18,0xfffaf1,'skin',.18,24);
    drum(hat,0,.42,0,11.28,10.68,1.04,0x19202c);
    oval(hat,4.63,-.09,0,6.94,.62,10.41,navy,'skin',-.24,20);
    oval(hat,5.37,.48,-1.48,.58,1.19,1.18,0xe2aa50,metal);
    if(id!=='buster') {
        ring(hat,0,2.14,0,12.7,.47,trim,metal);
        for (const i of [-1,1]) {
            drum(hat,-1.1,-.8,i*5.29,4.73,4.73,1.6,c,metal,side);
            drum(hat,-1.1,-.8,i*6.1,3.52,3.52,.49,navy,metal,side);
            ring(hat,-1.1,-.8,i*6.47,2.42,.49,trim,lit,side);
        }
        crest(hat,id,-1.2,5.27,0,1.24);
    }
}

function bruteFace(h,id) {
    const [c,trim,glow]=SUITS[id];
    const hair = id==='buz' ? 0xbbecff : id==='ates' ? 0x72190f : 0x201723;
    oval(h,0,.2,0,13.5,13.9,14,0xd8774f);
    oval(h,1.1,-3.2,0,15,11,16,hair);
    for (const i of [-1,1]) {
        oval(h,-.4,-.1,i*6.9,3.9,4,1.76,skin);
        oval(h,1.45,0,i*5.71,7,6.1,3.85,hair);
        for(let j=0;j<5;j++) {
            const a=j*.38;
            const x=1+6*Math.sin(a), z=i*6*Math.cos(a);
            oval(h,x,-4.5,z,4.2,7.8,4.3,hair,undefined,.34,7);
            rod(h,[x,-5,z],[x+1,-8-j*.53,z+i*1.12],4,hair,undefined,0);
        }
        const e=joint(h,'eye',5.9,1.5,i*2.54);
        e.rotation.y=-i*.45;
        oval(e,-.79,-.25,0,3.4,4.78,5.2,skin);
        oval(e,.42,.06,0,1.3,2.24,3.39,0xffefcd);
        oval(e,1.02,.03,-i*.41,.47,1.73,1.17,ink);
        oval(e,1.27,.38,-i*.38,.29,.39,.46,glow,lit);
        rod(e,[1,.65,-i*1.52],[.34,2.36,i*2.48],1.74,black,undefined,1.04);
        oval(h,6.94,-1.3,i*2.91,3.9,2.4,6.9,hair,undefined,roll(i*.23));
    }
    oval(h,7.87,.09,0,4.72,3.56,5.14,nose);
    oval(h,8.31,-3.13,0,2.59,3.46,9.51,ink);
    oval(h,8.86,-3,0,1.63,2.11,8.49,0xffefcd);
    arc(h,[[9.08,-3.16,-3.26],[9.69,-3.09,0],[9.08,-3.03,3.26]],.2,ink);
    for(const i of [-2,-1,0,1,2]) block(h,9.65-i*i*.11,-3,i*1.34,.12,1.91-Math.abs(i)*.25,.11,0x9d604c);
    oval(h,6.82,-5.75,0,4.42,3.5,8.56,hair);
    oval(h,-.5,4,0,15.27,9.28,15.68,c,metal);
    ring(h,0,3.66,0,14.8,1.18,navy,metal);
    ring(h,0,4.41,0,15,.46,trim,lit);
    if (id==='bomba') {
        oval(h,-.6,5,0,14,11,14,navy,metal);
        for(let i=-2;i<=2;i++) block(h,7.25-i*i*.35,5.28,i*2,1.2,2.47,1.08,trim,metal,roll(.37));
    }
    crest(h,id,0,id==='bomba'?10:7,0,1.4);
}

function boots(n,i,c,trim) {
    const leg=joint(n,i<0?'legL':'legR',i*1.58,-4.7,i*2.89);
    oval(leg,0,-2,0,4.78,6.2,4.91,navy);
    drum(leg,0,-5.25,0,6.1,5.32,4.6,c,metal);
    ring(leg,0,-3.26,0,5.88,.87,trim,metal);
    oval(leg,2.22,-3.77,0,2.25,3.69,4.28,c,metal);
    oval(leg,1.11,-7.37,0,9.37,5,6.52,c,metal);
    oval(leg,1.12,-8.41,0,9.86,2.19,6.74,navy);
    oval(leg,1.12,-8,0,9.61,1.39,6.71,trim,metal);
    drum(leg,0,-5.38,i*2.85,2.16,2.16,.5,navy,metal,side);
    drum(leg,0,-5.38,i*3.15,1.4,1.4,.28,gold,metal,side,6);
}

function gauntlet(n,id,i,boss) {
    const [c,trim,glow]=SUITS[id];
    const a=joint(n,i<0?'armF':'armB',0,3.18,i*(boss?9:6.45));
    const k=boss?1.25:1;
    a.scaling.setAll(k);
    oval(a,0,-2.24,0,4.4,6.69,4.51,skin);
    oval(a,0,0,0,7.26,6.94,7.44,c,metal);
    ring(a,0,-1.17,0,6.78,.79,trim,metal);
    drum(a,0,.36,i*3.43,3.85,3.85,.73,navy,metal,side);
    ring(a,0,.36,i*3.88,3.23,.39,trim,metal,side);
    drum(a,0,.36,i*3.93,2.03,2.03,.31,glow,lit,side,6);
    if(id==='kesici') blade(a,0,.38,i*4.2,7.6);
    if(id==='buz'||id==='ates'||id==='tas') crest(a,id,-.49,2.58,0,.62);
    if(id==='bomba') {
        oval(a,-.7,2.2,0,5.52,5.52,5.52,navy,metal);
        fuse(a,-.7,4.51,0);
    }
    if(id==='elektrik') crest(a,id,0,2.68,0,.59);
    if (i>0 && !boss) {
        drum(a,0,-8.75,0,5.85,7.61,9.3,c,metal);
        for(const [y,w,t,col] of [[-5.2,6,.85,trim],[-6,6.12,.37,navy],[-11.25,7.51,.61,glow],[-12.66,7.62,1.14,navy]]) ring(a,0,y,0,w,t,col,metal);
        for(let j=0;j<8;j++) {
            const t=j*PI/4;
            block(a,3.38*Math.cos(t),-8.63,3.38*Math.sin(t),.52,3.06,.69,trim,metal,roll(0,-t));
        }
        drum(a,0,-13.5,0,7.36,6.42,1.3,navy,metal);
        ring(a,0,-14.21,0,5.56,.64,trim,metal);
        drum(a,0,-14.24,0,4,4,.41,glow,lit);
        oval(a,0,-14.55,0,2.75,.7,2.75,snow,lit);
        if (id==='buz') {
            for (const j of [-1,1]) rod(a,[0,-7,j*3.45],[0,-15.7,j*4.51],2.8,0x9dfcff,metal,0,5);
        } else if (id==='ates') {
            for (const j of [-1,1]) flame(a,0,-11,j*3.58,5.8);
        } else if (id==='elektrik') {
            for (let j=0;j<4;j++) ring(a,0,-7.3-j,0,7.3,.52,glow,lit);
        } else if (id==='kesici') blade(a,0,-8,-3.6,8);
        else if (id==='tas') drum(a,0,-9.2,0,8.8,9.76,4.6,0xd48b46,metal,0,6);
        else if (id==='bomba') {
            oval(a,0,-9.1,0,9.37,9.37,9.37,navy,metal);
            ring(a,0,-9.1,0,9.49,.81,trim,metal);
        }
        a.rotation.z=1.24;
    } else {
        const fore=joint(a,'fore',0,-4.12,0);
        fore.rotation.z=.48;
        oval(fore,0,-2.72,0,7.83,8.4,7.42,skin);
        anchor(fore,2.29,-2.81,-3.16,1.09,navy);
        drum(fore,0,-5.93,0,6.7,6.42,1.91,c,metal);
        ring(fore,0,-5.43,0,6.6,.41,gold,metal);
        ring(fore,0,-6.79,0,6.29,.48,trim,metal);
        oval(fore,0,-8.21,0,5.91,5.25,5.53,skin);
        for(let j=-1;j<=2;j++) oval(fore,(j-.5)*1.23,-8.87,1.66,1.8,3.14,2,skin);
        oval(fore,1.87,-7.88,1.38,2.9,2.38,2.88,skin);
        a.rotation.z=boss?.06:-.18;
    }
}

export function crew(id,boss=false) {
    const key=boss?'boss_'+id:id==='buster'?'player':'player_'+id;
    return model(key,(root)=>{
        const [c,trim,glow]=SUITS[id];
        const body=joint(root,'body');
        if(boss) {
            const k=id==='tas'?1.28:1.1;
            body.scaling.setAll(k);
            body.position.y=-6.3*k;
        }
        for(const i of [-1,1]) boots(body,i,c,trim);
        const chest=joint(body,'chest');
        const torso=joint(chest,'armor');
        if(boss) torso.scaling.set(1.52,1.27,1.62);
        oval(torso,0,-2.49,0,10.11,9.82,11.36,navy);
        oval(torso,0,1.52,0,10.79,10.81,14.54,c,metal);
        drum(torso,0,-3.24,0,10.93,10.44,2.19,navy,metal);
        ring(torso,0,-4.13,0,10.49,.35,trim,metal);
        block(torso,5.37,-3.23,0,.85,2.01,3.23,gold,metal);
        for(const i of [-1,1]) {
            rod(torso,[5.39,1.2,0],[3.22,4,i*4.5],1.52,trim,metal);
            rod(torso,[5.39,.25,0],[3.66,2.52,i*4.6],.39,snow,lit);
        }
        drum(torso,5.51,1.23,0,3.89,3.89,.92,navy,metal,face);
        ring(torso,6.02,1.23,0,3.38,.51,gold,metal,face);
        drum(torso,6.05,1.23,0,2.39,2.39,.49,glow,lit,face,6);
        ring(torso,0,5.26,0,8.61,2.24,boss?navy:0xe52b2d);
        if(!boss) {
            oval(torso,-4.8,5.7,0,3.61,2.9,3.87,0xc92336);
            for(const i of [-1,1]) rod(torso,[-5,5.64,0],[-12,5+i*2.59,i*1.6],2.41,0xf62b32,undefined,.14,5);
        }
        for(const i of [-1,1]) gauntlet(chest,id,i,boss);
        const head=joint(chest,'head',boss?1:0,boss?14:10.56,0);
        if(boss) bruteFace(head,id);
        else sailorFace(head,id);
    });
}
