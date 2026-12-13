import { joint, model, oval, block, drum, ring, arc, rod, metal, lit, roll, PI } from './workshop.js';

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
    // Mat ten, çıkık çene, tek kısık göz ve ağız köşesine sıkıştırılmış pipo.
    const tan=0xf4b57f;
    oval(h,-.85,.32,0,9.8,11,9.8,tan,'skin');
    oval(h,2,-2.48,0,8.4,6.1,9.85,tan,'skin');
    oval(h,4.79,-4.24,0,8.62,5.85,10.4,tan,'skin',-.14,16);
    for (const i of [-1,1]) {
        oval(h,-1.55,-.47,i*4.89,2.65,3.49,1.36,tan,'skin');
        oval(h,-1.47,-.5,i*5.5,1.4,2,.3,0xc87451,'skin');
        oval(h,1.7,-.55,i*3.8,4.3,3.2,2.16,tan,'skin');
        arc(h,[[2.1,.04,i*4.86],[2.91,-.4,i*4.73],[3.25,-1.15,i*4.42]],.21,0x843d27);
        for(let j=0;j<7;j++) {
            const x=2.4+j*.79, y=-4.25+(j%2)*.62;
            const z=5.2*Math.sqrt(1-((x-4.79)/4.31)**2-((y+4.24)/2.93)**2);
            rod(h,[x,y,i*z],[x-.29,y-.5,i*(z+.35)],.22,ink,undefined,.09);
        }
        const e=joint(h,'eye',3.55,1.29,i*2.14);
        e.rotation.y=-i*.52;
        if(i<0) {
            oval(e,0,0,0,1.57,2.8,2.43,0xfff6de,'skin');
            oval(e,.74,-.12,-.27,.55,1.94,1.14,black);
        } else {
            oval(e,0,0,0,1.46,1.69,2.88,tan,'skin');
            arc(e,[[.54,-.21,-1.5],[.83,.12,-.6],[.83,.18,.3],[.79,-.22,1.43]],.37,black);
            arc(e,[[.52,-.69,-1.18],[.73,-.46,-.2],[.64,-.56,.67]],.18,ink);
        }
        arc(e,[[.45,1.06,-i*1.08],[.69,1.55,0],[.32,1.72,i*.9],[-.1,1.27,i*1.7]],.52,black);
    }
    oval(h,4.6,-1.38,0,3.1,2.1,7.4,tan,'skin');
    oval(h,5.43,.15,0,4.6,3.1,3.32,tan,'skin',-.19);
    oval(h,7.11,-.2,0,4.09,3.43,3.87,0xf6a56e,'skin',-.18,16);
    arc(h,[[2.8,-.88,-4.67],[3.72,-1.65,-4.36],[5.2,-2,-3.55],[6.57,-2.2,-2.38],[7.5,-2.22,0],[6.7,-2.03,2.39],[4,-1.36,4.1]],.52,black);
    arc(h,[[3.61,-1.43,-4.53],[4.46,-1.67,-4.28],[5.5,-1.89,-3.59]],.26,0xffedd4);
    arc(h,[[6.7,-2.03,2.39],[10.6,-2.45,3.2],[12.93,-1.71,4.2]],.56,0x321a11);
    const pipe=joint(h,'pipe',13.32,-1.53,4.2);
    pipe.rotation.z=-.26;
    oval(pipe,0,-.35,0,2.46,2.38,2.5,0x5c2717);
    drum(pipe,0,.63,0,3.08,2.18,2.24,0x864120);
    ring(pipe,0,1.68,0,2.86,.37,0x381710);
    drum(pipe,0,1.72,0,2.58,2.58,.12,black);
    ring(pipe,0,.22,0,2.39,.21,0xde9850);
    const hat=joint(h,'cap',-1,3.73,0);
    hat.rotation.z=.22;
    oval(hat,-.93,2.82,0,13.45,7.09,13.56,snow,'skin',0,18);
    drum(hat,0,1.11,0,11.85,10.35,2.45,snow);
    drum(hat,0,.52,0,11.7,11,1.48,navy);
    ring(hat,0,1.27,0,11.6,.32,trim);
    oval(hat,4.9,-.12,0,6.32,.81,10.25,navy,undefined,-.09);
    drum(hat,6.38,1.52,0,3.88,3.88,.55,navy,metal,face);
    ring(hat,6.66,1.52,0,3.63,.34,gold,metal,face);
    anchor(hat,6.81,1.51,0,1,gold,true);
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
