// Local +X points forward. The menu mirrors the actor, placing the grin on
// screen right and the pipe on screen left. All suits use the same sculpture.
import { joint, patch, stroke, oval, rod, drum, ring, metal, PI } from './workshop.js';

const { sin, cos, exp } = Math;
const skin = 'complexion', ink = 0x28191a;
const bell = x => exp(-x*x);
const clamp = x => Math.min(1, Math.max(0,x));
function mix(a,b,t) {
    t=clamp(t);
    const channel = n => Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t);
    return channel(16)<<16 | channel(8)<<8 | channel(0);
}
function cubic(a,b,c,d,t) {
    const s=1-t;
    return s*s*s*a + 3*s*t*(s*b+t*c) + t*t*t*d;
}

// Height, centre, depth radius and half width. Interpolate with common tangents
// so the cheek, jaw and cranium can be lit as a single rounded surface.
const sections = [
    [-7.4,3.92,.025,.04],[-7.26,3.86,1.52,2.21],[-6.82,3.79,2.94,3.85],
    [-6.12,3.57,4.18,4.96],[-5.14,3.1,5.22,5.66],[-4.25,2.68,5.81,5.9],
    [-3.35,2.03,6,5.87],[-2.52,1.38,5.74,5.69],[-1.74,.53,5.22,5.43],
    [-.9,-.08,4.92,5.33],[.2,-.56,4.99,5.43],[1.35,-.77,5.13,5.51],
    [2.87,-.92,5.2,5.29],[4,-.91,5.04,5.12],[5.3,-.83,4.58,4.81],
    [6.2,-.76,3,3.3],[7,-.7,.03,.03]
];
function section(y,k) {
    let j=1;
    while(j<sections.length-1 && y>sections[j][0]) j++;
    const a=sections[Math.max(0,j-2)], b=sections[j-1], c=sections[j], d=sections[Math.min(j+1,sections.length-1)];
    const span=c[0]-b[0], t=(y-b[0])/span;
    return cubic(b[k], b[k]+span*(c[k]-a[k])/(3*(c[0]-a[0])),
        c[k]-span*(d[k]-b[k])/(3*(d[0]-b[0])),c[k],t);
}
const wink = t => .47+.338*sin(PI*t)-.73*t;
// Squinting brow above the closed eye: full, slanting gently down to the nose.
const browA = t => -1.02+.86*t;
// Hafif italik S: dışta yumuşak kalkış, burna doğru yumuşak iniş.
const arch = t => 1.98-.66*t+.2*sin(PI*t)+.17*sin(2*PI*t);
function cheek(a,y,offset=0) {
    const front=Math.max(0,cos(a)), z=sin(a)*section(y,3);
    const split=bell(z*.77)*bell((y+5.93)*.53)*front;
    const chin=.63*bell((y+5.05)*.48)*front;
    // Lift one cheek into the closed eyelid, recess the other under the brow.
    const cheekbone=bell((a+.94)*3.05)*bell((y+.39)*1.38);
    const socket=bell((a-.4)*4.9)*bell((y-1.07)*.74);
    const pinch=bell((a+.54)*3.3)*bell((y-.45)*2.6);
    const relief=offset+.52*cheekbone-.22*socket-.19*pinch;
    return [section(y,1)+cos(a)*(section(y,2)+relief)+chin-.54*split,
        y+.45*split,z+sin(a)*relief];
}
function face(h) {
    const angle=u=>(u-.5)*2*PI;
    const height=v=>sections[0][0]*(1-v)+sections[sections.length-1][0]*v;
    patch(h,'sailor',112,64,(u,v)=>cheek(angle(u),height(v)),(u,v,[x,y,z])=>{
        const a=angle(u), t=clamp((a+1.02)/.86);
        const lifted=bell((a+.94)*2.4)*bell((y+.67)*.82);
        const underCap=clamp((y-2.65)*.5);
        const underNose=bell((y+3.08)*1.48)*bell(z*.44)*clamp(x-4);
        const eye=bell((a-.42)*4.3)*bell((y-1.15)*.77);
        const brow=bell((arch(t)-y-.16)*2.08)*sin(PI*t);
        const squint=bell((a+.54)*3.1)*bell((y-.5)*1.84);
        const shadow=.55*underCap+.65*underNose+.67*eye+.27*brow+.52*squint;
        const base=mix(0xf2bb94,0xf69476,.83*lifted);
        return mix(base,0x903c28,shadow);
    },skin);
    for(const sign of [-1,1]) ear(h,sign);
    stroke(h,'nearBrow',t=>cheek(browA(t),arch(t),.15),.44,ink,36);
    stroke(h,'farBrow',t=>cheek(.07+.68*t,1.86+1.22*sin(PI*t)**.82+.5*t,.13),.3,ink,28);
    stroke(h,'wink',t=>cheek(-.85+.61*t,wink(t),.14),.225,ink,26);
    // Centred under its arched brow.
    const e=joint(h,'eye',3.8,1.15,2.08);
    e.rotation.y=-.39;
    oval(e,-.18,.06,0,1.21,2.84,1.99,0xca7858,skin,-.04,16);
    oval(e,.02,0,0,1.09,2.58,1.75,0xfff5e5,'skin',-.07,18);
    oval(e,.48,-.15,-.23,.49,1.51,1.03,0x181319,'skin',-.11,16);
    oval(e,.704,.26,-.38,.117,.32,.23,0xfff9ec);
    oval(e,.697,.04,-.51,.064,.1,.08,0xb5c6de);
}
function ear(h,sign) {
    const e=joint(h,'ear',-1.63,-.87,sign*5.17);
    e.rotation.y=sign*.54;
    e.rotation.x=-sign*.14;
    oval(e,0,0,.1*sign,2.61,3.35,1.14,0xeea67f,skin,.3,16);
    // Rolled rim, recessed concha and the small inner fold.
    patch(e,'ear'+sign,40,16,(u,v)=>{
        const a=(u-.5)*PI*2*sign, r=1.08*v;
        return [1.19*r*cos(a)-.24*r*sin(a),1.58*r*sin(a),
            sign*(.51+.51*bell((r-.76)*4.1)-.27*r**8)];
    },(u,v)=>mix(0x9f452e,0xf5b68e,clamp(v*1.93-.24)),skin);
    oval(e,.48,-.46,.71*sign,.81,1,.44,0xe59675,skin,-.31);
}

// A single aperture on the winking side. The two curves share both corners.
function smile(h) {
    const lowerAngle = u => cubic(-1.21,-1.51,-1.03,-.28,u);
    const upperAngle = u => cubic(-1.21,-1.08,-.82,-.28,u);
    const lowerY = u => cubic(-.79,-5.34,-5.54,-1.58,u);
    const upperY = u => cubic(-.79,.54,-2.28,-1.58,u);
    function mouth(u,v,depth) {
        const a=lowerAngle(u)*(1-v)+upperAngle(u)*v;
        const y=lowerY(u)*(1-v)+upperY(u)*v;
        return cheek(a,y,depth);
    }
    patch(h,'grin',42,16,(u,v)=>mouth(u,v,.17),
        (u,v)=>mix(0x170709,0x53131a,(1-v)**2+.16*u));
    patch(h,'teeth',38,6,(u,v)=>mouth(u,.735+.265*v,.234+.06*sin(PI*v)),
        (u,v)=>mix(0xfff4de,0x9a6551,.48*v**3+.9*(1-sin(PI*u))));
    patch(h,'tongue',30,12,(u,v)=>{
        const r=sin(u*PI)**.55;
        return mouth(.236+.46*u,.47*r*v*(1.31-.71*u),.224+.09*r*sin(v*PI));
    },(u,v)=>mix(0x86242b,0xff7c74,sin(PI*u)**.69*(.97-.62*v**4)));
    // Let the upper edge flow back into the cheek instead of ending in a line.
    for (const upper of [false,true]) {
        patch(h,upper?'cheekRoll':'smileRim',42,12,(u,v)=>{
            const t=upper?v:1-v;
            const w=sin(PI*u)**.55;
            const a=upper?upperAngle(u):lowerAngle(u);
            const y=upper?upperY(u):lowerY(u);
            const rise=upper?1.18*w:-.75*w;
            const side=upper?-.12:-.18*cos(PI*u);
            const ridge=upper ? .42 : .24;
            return cheek(a+side*w*t,y+rise*t,.238-.29*t+ridge*w*sin(t*PI));
        },(u,v)=>mix(0xb75845,0xf1ad87,clamp((upper?v:1-v)*2.5+.22)),skin);
    }
}

// Blended bridge and tip with a warm gradient toward the underside.
function nose(h) {
    patch(h,'nose',56,28,(u,v)=>{
        const a=2*PI*(u-.5), b=(v-.5)*PI;
        const r=cos(b), x=r*cos(a);
        return [6.32+2.09*x-.08*sin(b), -1.47+1.63*sin(b)-.15*x,
            2.38*r*sin(a)*(1-.065*x)];
    },(u,v)=>mix(0xd27257,0xffb38b,.21+.73*v),skin);
    oval(h,4.84,-1.21,0,3.61,2.28,4.26,0xf2a57a,skin,-.21,18);
}

// Start inside the far cheek (+Z). The nose hides the end of the straight
// stem even when the idle pose turns the face towards the camera.
function tobaccoPipe(h) {
    const bowl=joint(h,'pipe',11.54,-.09,6.78);
    bowl.rotation.z=-.31;
    rod(h,[5.05,-2.18,1.12],[11.32,-.47,6.58],.345,0x985b32,'paint',.46,16);
    patch(bowl,'briar',56,16,(u,v)=>{
        const a=2*PI*u, r=.995+.17*v-.18*(1-v)**10-.05*v**15;
        return [r*cos(a),2.57*(v-.5),r*sin(a)];
    },(u,v)=>{
        const grain=sin(PI*42*u+1.4*sin(PI*8*u+v*2.7));
        return mix(0x602b17,0xba7941,.15+.53*v+.13*grain);
    },'paint');
    ring(bowl,0,1.23,0,2.04,.24,0xbd8552);
    drum(bowl,0,1.216,0,1.85,1.85,.06,0x311812);
    oval(bowl,0,-1.2,0,1.9,.35,1.9,0x632f18);
}

// Şapka renkleri. Mavi (Temel Reis) eski haliyle; diğer formlarda şapka
// ayakkabı/zırh renginin biraz açığıdır (crew.js sailorFace).
function bluePalette(blue) {
    return { dark:0x06275d, base:blue, hi:0x449cfb, pipe:0x448ee4, billA:0x101830, billB:0x1e3862, rim:0x234073 };
}
export function suitCap(c) {
    const base = mix(c,0xffffff,.2);
    return { dark:mix(c,0x000000,.62), base, hi:mix(base,0xffffff,.3), pipe:mix(base,0xffffff,.24),
        billA:mix(c,0x000000,.82), billB:mix(c,0x000000,.62), rim:mix(c,0x000000,.45) };
}

function cap(h,P) {
    const hat=joint(h,'cap',-.78,4.23,0);
    hat.rotation.z=.105;
    hat.rotation.x=.1;
    // Gathered sailor cap: soft rolled lower edge and a high, swept front.
    function crown(u,v) {
        const a=(u-.5)*2*PI, b=-.99+2.56*v;
        const fold=.13*bell((v-.232)*8)*sin(23*a+v*4);
        const r=6.78*cos(b)+fold;
        const x=r*cos(a);
        return [.24+x+.97*v,2.22+3.18*sin(b)+.147*x+fold,r*sin(a)];
    }
    // Renk alanı patch anahtarına göre önbelleğe alınır: anahtar palete bağlı olmazsa
    // ilk kurulan şapkanın rengi bütün şapkalara geçer.
    const tag=':'+P.base.toString(16)+P.dark.toString(16);
    patch(hat,'blueCap'+tag,112,28,crown,(u,v)=>
        mix(mix(P.dark,P.base,clamp(v*3.14)),P.hi,.19*bell((v-.55)*4)),'paint');
    stroke(hat,'capPiping',t=>crown(t,.565),.075,P.pipe,94);
    drum(hat,0,.42,0,11.39,10.84,1.29,0x131a2b,undefined,0,48);
    // The bill wraps around the temples then dips towards its leading edge.
    const bill=(u,v)=>{
        const a=(u-.5)*2.94, w=cos(a);
        return [(5.23+2.91*v*w)*w, .31-.15*v-.92*v*v*w-.39*(1-w), (5.24+1.07*v)*sin(a)];
    };
    patch(hat,'bill'+tag,50,8,(u,v)=>bill(u,1-v),(u,v)=>mix(P.billA,P.billB,v),'paint');
    patch(hat,'billUnder',50,8,(u,v)=>{
        const [x,y,z]=bill(u,v);
        return [x,y-.18,z];
    },0x0b1327);
    patch(hat,'billEdge',50,3,(u,v)=>{
        const [x,y,z]=bill(u,1);
        return [x,y-.18*(1-v),z];
    },0x0a1328);
    stroke(hat,'visorRim',t=>bill(t,1),.115,P.rim,52);
    oval(hat,5.54,.82,-1.37,.6,1.11,1.11,0xf8c15b,metal,0,16);
    return hat;
}

/** blue: şapka mavisi; palette verilirse (suitCap) şapka o renklerde boyanır. */
export function sailorHead(h,blue,palette) {
    face(h);
    smile(h);
    nose(h);
    tobaccoPipe(h);
    return cap(h,palette || bluePalette(blue));
}
