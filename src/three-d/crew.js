import { sailorHead } from './sailor.js';
import { crystal, facets, stroke, patch, joint, model, oval, block, drum, ring, arc, rod, metal, lit, roll, PI } from './workshop.js';

const navy = 0x101b35, gold = 0xffb333, snow = 0xf2f9ff, black = 0x110f1c;
const skin = 0xffaf72, nose = 0xf8895d, ink = 0x351923;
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
    drum(a,0,0,0,8,8,.72,0x7795ac,metal,side,40);
    const points=[], faces=[];
    for(let j=0;j<12;j++) {
        const t=j*PI/6, b=points.length;
        for(const [r,off,z] of [[3.74,-.26,-.32],[3.74,.25,-.32],[5,-.32,0],[3.74,-.26,.32],[3.74,.25,.32]]) {
            points.push([r*Math.cos(t+off),r*Math.sin(t+off),z]);
        }
        for(const f of [[0,2,1],[3,4,2],[0,3,2],[1,2,4]]) faces.push(f.map(i=>b+i));
    }
    facets(a,points,faces,[0xf1fcff,0xd5eaf8,0x7492b4,0xaccfe7]);
    for (const i of [-1,1]) {
        ring(a,0,0,i*.37,7.46,.28,snow,metal,side);
        ring(a,0,0,i*.43,6.18,.14,0xbdeaff,lit,side);
        for(let j=0;j<3;j++){
            const t=j*2*PI/3;
            block(a,2.76*Math.cos(t),2.76*Math.sin(t),i*.57,1.3,.46,.25,gold,metal,t+.4);
        }
        drum(a,0,0,i*.38,5.8,5.8,.25,navy,metal,side);
        ring(a,0,0,i*.54,4.4,.42,0xff4422,lit,side);
        drum(a,0,0,i*.64,2.9,2.9,.55,gold,metal,side,6);
        drum(a,0,0,i*.94,1.49,1.49,.13,navy,metal,side,6);
        for(let j=0;j<6;j++) {
            const t=j*PI/3;
            oval(a,3.28*Math.cos(t),3.28*Math.sin(t),i*.39,.56,.56,.12,navy,metal,0,3);
        }
    }
}

export function flame(n,x,y,z,h) {
    const f=joint(n,'flame',x,y,z);
    for(let j=0;j<3;j++) {
        const k=1-j*.23;
        patch(f,'fire'+h+':'+j,12,18,(u,v)=>{
            const r=h*k*(.19+.14*Math.sin(v*PI*1.55))*(1-v)**.68;
            return [r*Math.cos(u*2*PI)+h*(.08*Math.sin(7*v)-.15*v+.095*j),v*h*k,r*Math.sin(u*2*PI)-h*.09*j];
        },(u,v)=>{
            const t=Math.max(0,v-j*.19);
            return (255<<16) | (Math.round(238-202*t)<<8) | Math.round(172*(1-t)**4);
        },lit);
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
    const p=joint(n,'crest_'+id,x,y,z);
    p.scaling.setAll(k);
    if(id==='buz') {
        for(let i=-2;i<=2;i++) {
            const h=6-Math.abs(i)*.9;
            crystal(p,0,-.8,i*1.44,h+1,1.64,-1.42);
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
    const hat=sailorHead(h,id==='buster'?0x2185fb:null);
    if(id==='buster') return;

    const [c,trim,glow]=SUITS[id];
    const facets=id==='tas'?8:id==='buz'?12:36;
    drum(hat,0,.35,0,11.83,11.34,1.1,navy,undefined,0,facets);
    drum(hat,0,.91,0,12.03,11.9,.32,trim,metal,0,facets);
    for (const i of [-1,1]) {
        drum(hat,-1.1,-.8,i*5.29,4.73,4.73,1.6,c,metal,side);
        drum(hat,-1.1,-.8,i*6.1,3.52,3.52,.49,navy,metal,side);
        ring(hat,-1.1,-.8,i*6.47,2.42,.49,trim,lit,side);
    }
    let height=4.75;
    if(id==='tas' || id==='buz') {
        const ice=id==='buz';
        drum(hat,0,2.52,0,ice?8.8:11,12.38,3.06,c,metal,0,facets);
        drum(hat,0,4.25,0,7.48,ice?8.9:11.1,.95,trim,metal,0,facets);
        for(let i=-2;i<=2;i++) {
            const a=i*2*PI/facets;
            const topRadius=ice?5.17:5.66;
            rod(hat,[6.14*Math.cos(a),1,6.14*Math.sin(a)],
                [topRadius*Math.cos(a),ice?4.16:3.51,topRadius*Math.sin(a)],
                ice?1.48:.51,ice?snow:navy,metal,ice?.04:.42,5);
        }
    } else {
        height=id==='bomba'?5.84:4.89;
        // Keep the lower edge above the brows and inside the coloured band.
        patch(hat,'helmet'+height,48,16,(u,v)=>{
            const a=2*PI*u, b=PI*v/2, r=5.94*Math.cos(b);
            return [r*Math.cos(a),1+(height-1)*Math.sin(b),r*Math.sin(a)];
        },c,metal);
        if(id==='bomba') {
            drum(hat,0,5.69,0,3.45,4.12,.8,trim,metal);
            height=6.08;
        } else if(id==='elektrik') {
            arc(hat,[[4.4,3.76,-1.68],[5.49,2.82,.41],[5.47,2.82,-.64],[6.09,1.15,1.34]],.53,trim);
        } else if(id==='kesici') {
            for(const i of [-1,1]) arc(hat,[[5.88,1.15,i*1.04],[5.23,2.84,i*1.04],
                [3.34,4.22,i*1.04],[.12,4.91,i*1.04]],.48,trim);
        } else {
            for(let i=-2;i<=2;i++) {
                const a=i*.39;
                rod(hat,[5.88*Math.cos(a),1.18,5.88*Math.sin(a)],
                    [4.7*Math.cos(a),3.8,4.7*Math.sin(a)],1.25,i%2?glow:trim,metal,0,5);
            }
        }
    }
    crest(hat,id,0,height-.14,0,1.24);
}

export function bruteFace(h,id) {
    const doctor=id==='doktor';
    const [c,trim,glow]=doctor?[snow,gold,0x00ffff]:SUITS[id];
    const hair = doctor ? 0x333044 : id==='buz' ? 0xbbecff : id==='ates' ? 0x72190f : 0x201723;
    const beard=id==='buz'?0x579ecc:id==='ates'?0x3b1520:0x100f1e;
    oval(h,0,.2,0,13.8,14.4,14.6,0xe99161,'complexion',0,18);
    oval(h,1,-3.6,0,15.8,10.9,16.2,beard,'paint',0,16);
    for (const i of [-1,1]) {
        oval(h,-.4,.05,i*6.95,4.2,4.8,2.14,skin,'complexion');
        oval(h,-.2,.16,i*7.77,2.22,2.7,.68,0xb5503d);
        ring(h,-.2,-1.74,i*7.59,2.08,.48,gold,metal,side);
        oval(h,3.89,-.75,i*4.65,6.8,5.3,4.6,0xe88258,'complexion');
        oval(h,1.17,-.07,i*6.28,4,7.2,2.9,hair,undefined,-.32);
        for(let j=0;j<6;j++) {
            const a=j*.274, x=1.17+6.5*Math.sin(a), z=i*6.4*Math.cos(a);
            const curve=t=>[x+1.75*t*t,-1.6-(6.3+j*.45)*t,z+i*(1.15*Math.sin(PI*t)-.84*t)];
            stroke(h,'beard'+i+':'+j,curve,3.95,j%3?hair:beard);
            stroke(h,'strand'+i+':'+j,t=>{
                const [u,v,w]=curve(.15+.77*t);
                return [u+1.77*Math.sin(a),v,w+1.76*i*Math.cos(a)];
            },.28,id==='buz'?snow:id==='ates'?0xa3391a:0x413448);
        }
        const e=joint(h,'eye',5.83,1.5,i*2.64);
        e.rotation.y=-i*.45;
        oval(e,-.65,-.25,0,3.44,4.71,5.22,skin,'complexion');
        oval(e,.39,.09,0,1.5,2.72,3.66,0xfff3dc);
        oval(e,1.11,.04,-i*.42,.47,2.04,1.59,ink);
        oval(e,1.29,.08,-i*.42,.37,1.56,1.03,black);
        oval(e,1.47,.48,-i*.42,.24,.48,.42,snow,lit);
        stroke(e,'scowl'+i,t=>[1.26-.76*t,.27+1.52*t+.4*Math.sin(PI*t),i*(5.14*t-2.23)],1.64,black);
        stroke(h,'moustache'+i,t=>[8.64-2.43*t*t,-1.28+.25*Math.sin(t*6)-1.1*t,i*(.07+6.2*t)],2.08,hair);
        oval(h,8.89,-.76,i*1.66,.99,.64,.91,0x943524);
    }
    oval(h,7.84,-.06,0,4.91,3.44,5.21,nose,'complexion',0,18);
    oval(h,8.05,-3.39,0,3.33,3.69,10.42,ink);
    for(let j=-3;j<=3;j++) {
        const x=9.52-.071*j*j;
        oval(h,x,-2.98+j*.078,j*1.11,1.01,1.6,1.39,0xfff3d9);
        oval(h,x-.1,-4.04+j*.078,j*1.11,1.02,1.17,1.36,0xf6dcb9);
    }
    oval(h,6.98,-5.99,0,4.86,3.71,8.55,hair);
    if (doctor) {
        // The same jaw, beard and scowl as the six captains. Swept silver
        // hair, optical loupe and brass spectacle frames replace the helmet.
        oval(h,-2,5,0,13,6,15,0xd2dcef,'paint',0,18);
        for(let j=-5;j<=5;j++){
            const z=j*1.33, k=Math.abs(j);
            stroke(h,'mane'+j,u=>[4-(14+2*Math.sin(j*2))*u,5+.46*k+(6-.51*k+2*Math.cos(j*2))*u+1.55*Math.sin(PI*u),z*(.78+.81*u)],4.2,j%2?0xffffff:0xc3d5ef);
            stroke(h,'frost'+j,u=>[3-16*u,6.6+.46*k+(6-.5*k)*u+1.45*Math.sin(PI*u),z*(.78+.81*u)],.58,snow);
        }
        for(const i of [-1,1]){
            for(let j=0;j<5;j++){
                const z=(6+j*.28)*i, x=-2+j*1.4;
                rod(h,[x,4,z], [x-5,6+j*1.25,i*(12-j*.53)],3.7,j%2?snow:0xc5d4eb,'paint',.08,12);
            }
            for(let j=0;j<3;j++) rod(h,[1,3+j,6.1*i],[-10-j,2+j*2,(8+j*.8)*i],4.2,j%2?snow:0xb8cbe0,'paint',.06,10);
            const eye=joint(h,'spectacle',7.45,1.68,i*3.47);
            eye.rotation.y=-i*.54;
            ring(eye,0,0,0,5.77,.76,navy,metal,face);
            ring(eye,.4,0,0,5.52,.4,gold,metal,face);
            oval(eye,.42,0,0,.5,5.25,5.25,0x42caff,'glass');
            rod(eye,[.7,1.3,i*1.45],[.7,1.88,i*.46],.37,snow,lit);
            rod(h,[5.88,1.8,i*5.78],[0,2.1,i*7.65],.52,gold,metal);
            stroke(h,'silver'+i,t=>[3-2*t,4-7*t,i*(6.9+.4*Math.sin(t*PI))],1.85,snow);
        }
        rod(h,[8,2,-1],[8,2,1],.62,gold,metal);
        return;
    }
    oval(h,-.5,4.91,0,15.75,8.42,16.15,c,metal);
    ring(h,-.5,4,0,15.69,1.04,navy,metal);
    ring(h,-.5,4.45,0,15.81,.45,trim,metal);
    for(const i of [-1,1]){
        drum(h,-.84,3.55,i*7.98,4.4,4.4,1.15,navy,metal,side);
        ring(h,-.84,3.55,i*8.61,3.81,.5,trim,metal,side);
        drum(h,-.84,3.55,i*8.63,2.38,2.38,.51,glow,lit,side,6);
        for(let j=0;j<4;j++) oval(h,6.85-.37*j*j,4,i*(1.72*j+.91),.59,.62,.59,gold,metal,0,4);
    }
    drum(h,7.12,5,0,3.2,3.2,.84,navy,metal,face,6);
    drum(h,7.62,5,0,2.15,2.15,.42,glow,lit,face,6);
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
    for(let j=-1;j<=1;j++) block(leg,1.8+j*.91,-7.05,i*3.19,.44,.79,.17,navy,metal,-.24);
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
    for(let j=0;j<6;j++) {
        const t=j*PI/3;
        drum(a,1.37*Math.cos(t),.36+1.37*Math.sin(t),i*4,.26,.26,.28,snow,metal,side,6);
    }
    if(boss) {
        oval(a,-.45,.88,0,9.05,6.77,8.88,c,metal);
        ring(a,-.45,.16,0,8.77,.68,trim,metal);
        for(let j=-1;j<=1;j++) block(a,j*1.45,1.27,i*4.21,.73,1.88,.6,navy,metal,-.3);
    }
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
        if(boss) {
            drum(fore,0,-4.81,0,8.06,7.12,3.03,navy,metal,0,10);
            for(let j=0;j<8;j++) {
                const t=j*PI/4;
                block(fore,3.91*Math.sin(t),-4.63,3.91*Math.cos(t),2.34,2.42,.67,c,metal,roll(0,t));
                oval(fore,4.29*Math.sin(t),-4.55,4.29*Math.cos(t),.74,.74,.74,glow,lit,0,4);
            }
            anchor(fore,1.2,-1.67,-3.65,.69,navy);
        } else anchor(fore,2.29,-2.81,-3.16,1.09,navy);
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
        ring(torso,6.29,1.23,0,2.08,.18,snow,metal,face);
        oval(torso,6.33,1.48,-.21,.2,1.21,1.21,snow,lit);
        for(const i of [-1,1]) for(let j=0;j<3;j++)
            block(torso,4.64-j*.15,-.21-j*.46,i*2.51,1.02,.21,1.63,navy,metal,roll(0,-i*.33));
        // Segmented side armour, recessed cooling slots and stitched belt.
        for (const i of [-1,1]) {
            for(let j=0;j<3;j++){
                const z=i*(6.83-j*.46);
                block(torso,-1.3,-.15-j*.82,z,4.55,.76,.82,navy,metal,-.14);
                block(torso,-1,-.04-j*.82,z+i*.45,3.7,.25,.27,j===0?glow:trim,j===0?lit:metal,-.14);
            }
            for(let j=-2;j<=2;j++) oval(torso,j*1.55,-3.33,i*Math.sqrt(28-j*j*2.4),.63,.64,.54,gold,metal,0,5);
        }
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
