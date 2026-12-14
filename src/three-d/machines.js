import { crystal, joint, oval, block, drum, ring, arc, rod, facets, metal, lit, roll, PI } from './workshop.js';
import { blade, flame, bruteFace } from './crew.js';
import { sailorHead } from './sailor.js';

const hull=0x23334e, steel=0xa9c6dd, black=0x080d21, gold=0xffb024, mint=0x66ffeb;
const front=-PI/2, side=roll(PI/2);
function lens(n,x,y,z,d,c) {
    drum(n,x,y,z,d,d,d*.31,black,metal,front);
    ring(n,x+d*.16,y,z,d*.9,d*.115,steel,metal,front);
    ring(n,x+d*.2,y,z,d*.705,d*.065,0x233048,metal,front);
    for(let j=0;j<4;j++) {
        const t=PI*(j+.5)/2;
        oval(n,x+d*.22,y+d*.45*Math.cos(t),z+d*.45*Math.sin(t),d*.083,d*.083,d*.083,gold,metal,0,3);
    }
    oval(n,x+d*.17,y,z,d*.39,d*.66,d*.66,c,lit);
    ring(n,x+d*.33,y,z,d*.39,d*.054,black,metal,front);
    oval(n,x+d*.36,y,z,d*.116,d*.31,d*.29,black,metal);
    oval(n,x+d*.42,y+d*.06,z-d*.05,d*.064,d*.11,d*.1,white,lit);
    oval(n,x+d*.35,y+d*.11,z-d*.09,d*.14,d*.25,d*.21,0xffffff,lit);
}
function rivets(n,r,y,count=10) {
    for(let j=0;j<count;j++) oval(n,r*Math.sin(j*2*PI/count),y,r*Math.cos(j*2*PI/count),1,1,1,steel,metal,0,3);
}
function bomb(n,x=0,y=-1,z=0,k=1) {
    const b=joint(n,'shell',x,y,z);
    b.scaling.setAll(k);
    oval(b,0,0,0,13,13,13,hull,metal);
    ring(b,0,0,0,13,.9,gold,metal);
    ring(b,0,-1,0,12.87,.39,0xff4214,lit);
    drum(b,0,6,0,4,6,2,gold,metal);
    arc(b,[[0,7,0],[.8,8.3,0],[2.8,8.4,0]],.91,steel);
    oval(joint(b,'flame',3,8.5,0),0,0,0,3,3,3,0xfff185,lit);
}
// Hinged swept wings, an enclosed turbine and a single forward optic.
function hornet(n) {
    oval(n,-3,0,0,17,12,12,0x7921ac,metal);
    oval(n,4,0,0,13,13,14,hull,metal);
    lens(n,8.4,.2,-1,9,0xff3753);
    for(let j=0;j<3;j++) ring(n,-4-j*2.5,0,0,11.9-j*1.15,1.23,j===1?black:gold,metal,front);
    rod(n,[-10,0,0],[-16,-1,0],4.8,steel,metal,0);
    for(const i of [-1,1]) {
        drum(n,1,2,i*6,5,5,2,gold,metal,side);
        drum(n,1,2,i*7,3,3,.7,mint,lit,side);
        rod(n,[4,4,i*3],[7,9,i*5],1.1,hull,metal,.5);
        oval(n,7,9,i*5,2,2,2,gold,lit);
        const w=joint(n,'wing',0,4,i*4);
        rod(w,[0,0,0],[-9,6,i*6],2.3,hull,metal,.55);
        oval(w,-5,2.85,i*3,14,1.7,6.6,0x71c9ff,metal,roll(i*.23,i*.52,-.48));
        rod(w,[0,.42,0],[-9.8,6.67,i*6],.84,mint,lit,.29);
        rod(n,[3,-3,i*4],[1,-7,i*6],1.5,gold,metal);
        rod(n,[1,-7,i*6],[6,-8,i*5],1.8,steel,metal,0);
        rod(n,[4,4.6,i*3],[10,3,i*5],1.8,0xed47af,metal,.64);
    }
}

function bot(n,kind,c,rock=false) {
    const jump=kind==='jumper', gun=kind==='turret', bomber=kind==='bomber';
    const top=jump?joint(n,'spin_y'):gun?joint(n,'pop'):n;
    const shell=joint(top,'shell',0,jump?5:bomber?-1:0,0);
    const d=bomber?17:20;
    for(const i of [-1,1]){
        // Armoured cheek plates and separate face optics on both flanks.
        const sidePod=joint(shell,'bearing',0,0,i*d*.49);
        drum(sidePod,0,0,0,7.65,7.65,1.34,hull,metal,side,12);
        ring(sidePod,0,0,i*.78,6.75,.68,steel,metal,side);
        for(let j=0;j<3;j++) block(sidePod,-4+j*1.65,-3.2,i*.76,.78,1.82,.8,gold,metal,-.39);
        rod(shell,[2,2,i*7],[7,3,i*6],1.67,black,metal);
    }
    oval(shell,0,0,0,d,d*.86,d,c,metal,0,7);
    ring(shell,0,d*.265,0,d*.791,.35,steel,metal);
    for(let i=-2;i<=2;i++) {
        const t=i*.19;
        block(shell,-d*.477*Math.cos(t),-.7,d*.477*Math.sin(t),.77,2.4,.43,steel,metal,roll(0,t));
    }
    drum(shell,0,-.85,0,d*1.03,d*.94,5,black,metal);
    for(const i of [-1,1]) {
        ring(shell,0,-.85+i*2.51,0,d*(i>0?1.03:.94),.87,steel,metal);
        drum(shell,0,-.8,i*d*.49,5,5,1.31,hull,metal,side,8);
        drum(shell,0,-.8,i*d*.54,2.94,2.94,.77,gold,metal,side,6);
        if (!jump&&!gun) {
            const foot=joint(n,i>0?'legL':'legR',i*3,-4,i*3);
            drum(foot,0,-3,0,4,4,5,steel,metal);
            oval(foot,1,-5.26,0,8.95,5.41,6,hull,metal,0,6);
            ring(foot,0,-3.63,0,4.64,.71,gold,metal);
        }
    }
    lens(shell,d*.46,-.4,-2,jump?8.2:6.8,bomber?mint:0xff4a2b);
    for(const i of [-1,1]){
        for(let j=0;j<3;j++) block(shell,-3+j*1.7,3.24,i*d*.414,.87,1.97,.73,black,metal,-.3);
        rod(shell,[-5,-3.9,i*5],[4,-4,i*5],1.24,steel,metal);
        if(jump){
            rod(shell,[-3,4,i*5],[-6,8,i*7],3.64,hull,metal,.68);
            ring(shell,0,-.8,i*10,5.32,.52,0xff7023,lit,side);
        }
        if(gun) {
            drum(shell,0,1,i*8,6,6,3,hull,metal,side);
            ring(shell,0,1,i*9.7,5,.78,mint,lit,side);
        }
    }
    if(gun) {
        // Rangefinder and paired cooling fins behind the barrel.
        for (const i of [-1,1]) {
            block(shell,-2,6,4*i,9,2.3,1.7,hull,metal,.19);
            block(shell,-2,7.25,4*i,6,.36,1.29,mint,lit,.19);
        }
        drum(top,0,-8,0,20,26,6,hull,metal,0,8);
        ring(top,0,-7.1,0,22,.89,mint,lit);
        const a=joint(top,'armF',6,0,3.5);
        drum(a,4,0,0,5,7,10,hull,metal,front);
        for(let j=0;j<4;j++) ring(a,1.2+j*1.37,0,0,6.7-j*.3,.68,steel,metal,front);
        ring(a,8,0,0,6,.84,gold,metal,front);
        lens(a,9,0,0,5,0xff481c);
        // Yerdeki kapak: ön ve arka yarım, kameraya yakın ve uzak kenarlarından menteşeli;
        // açılınca atış yönü (sağ/sol) açık kalır. Zeminin altında hiçbir parça çizilmez:
        // taret yükselip inerken zemin çizgisinin altı kesilir (View3D, clip).
        drum(n,0,-11.2,0,30,30,.9,black,metal,0,16);
        ring(n,0,-10.8,0,30,.9,steel,metal);
        for (const i of [-1,1]) {
            const lid=joint(n,i<0?'lidL':'lidR',0,-10.4,i*14);
            block(lid,0,0,-i*7,24,1.4,14,hull,metal);
            block(lid,0,.75,-i*7,22,.3,2,gold,metal);
            block(lid,0,.75,-i*11,18,.3,1.2,mint,lit);
        }
    } else if(jump) {
        for(const i of [-1,1]){
            rod(shell,[-3,-4,i*6],[-9,-6,i*8],3.5,hull,metal);
            rod(shell,[-9,-6,i*8],[-6,-10,i*8],2.3,steel,metal);
            drum(shell,-9,-6,i*8,4,4,3,gold,metal,side,8);
        }
        const spring=joint(n,'spring',0,-9,0);
        const points=Array.from({length:37},(_,i)=>[3.4*Math.cos(i*.6),i*.3,3.4*Math.sin(i*.6)]);
        arc(spring,points,1.33,steel,metal);
        drum(spring,0,5,0,3.6,4.5,11,black,metal);
        for(let j=0;j<4;j++) ring(spring,0,j*2.4,0,4.4,.63,0xff8221,lit);
        for(let i=-1;i<=1;i++) block(n,i*3.5,-10,-7,2,1.7,1.2,gold,metal,-.4);
        drum(n,0,-10,0,12,16,4,hull,metal);
        ring(n,0,-9.77,0,14,1,gold,metal);
    } else if(bomber) {
        const a=joint(n,'armF',5,0,3);
        rod(a,[0,0,0],[1,9,0],3,steel,metal);
        bomb(a,1,10,0,.72);
        oval(shell,-1,5,0,17,5.8,17,0xff6a19,metal);
        ring(shell,-1,4,0,16.77,1,gold,metal);
        for(let j=-1;j<=1;j++) block(shell,-1,7.55,j*3,11,.89,1.53,black,metal,-.09);
        for(const i of [-1,1]) {
            rod(a,[0,5,0],[1,9,i*4.9],2.2,gold,metal,1.17);
            drum(shell,-6,1,i*6,4,5,11,0xb72728,metal);
            ring(shell,-6,4,i*6,4.76,.81,gold,metal);
        }
    } else {
        // Kask: düşman saklanırken kaskını gözüne kadar indirir (View3D, o.hide).
        const cap=joint(shell,'visor',0,d*.36,0);
        if (rock) {
            // Taş bölümü (ROADMAP 9): kaya baret. Yumrulu taş kubbe, önünde maden feneri.
            const stone=0x8d7558, dark=0x5f4c38;
            oval(cap,0,1.8,0,14.4,7.4,14.4,stone,undefined,0,9);
            drum(cap,0,-.2,0,14.6,15.4,1.6,dark,undefined,0,12);
            for(const [x,y,z,k] of [[3,4,3,3.4],[-3.5,3.8,2.5,3],[-1,4.6,-3.8,3.2],[4.2,2.6,-3,2.6],[-4.6,2.2,-1.6,2.4]])
                oval(cap,x,y,z,k,k*.8,k,0x9c8466,undefined,0,5);
            drum(cap,6.4,1.6,0,3.4,3.4,2,hull,metal,front,10);
            oval(cap,7.5,1.6,0,1.4,2.6,2.6,0xfff3a0,lit,0,6);
        } else {
            // v1.3.4: kendi savaş kaskı (Temel Reis kepi değil): koyu çelik kubbe,
            // koyu siper, önde parlayan göz yarığı, tepede sırt ve anten.
            oval(cap,0,2.4,0,15.2,9.2,15.2,0x4a5a72,metal,0,10);
            drum(cap,0,-.2,0,16.2,16.8,1.4,hull,metal,0,12);
            ring(cap,0,.7,0,15.4,.7,gold,metal);
            block(cap,6.9,1.5,0,1.3,1.5,8.4,mint,lit);
            block(cap,0,6.6,0,10,1.3,1.6,hull,metal);
            rod(cap,[-3.4,6,0],[-5.4,10.4,0],.6,steel,metal);
            oval(cap,-5.5,10.7,0,1.5,1.5,1.5,0xff4a2b,lit,0,6);
        }
        for(const i of [-1,1]) {
            if (!rock) oval(cap,-1,1.2,i*7.4,1.6,1.6,1.2,steel,metal,0,6);
            rod(shell,[-3,-4,i*6.2],[.4,-6.9,i*8.1],2.24,hull,metal);
            oval(shell,.5,-6.63,i*8,4.8,3.7,3.4,c,metal);
        }
    }
}

function doctor(n,walk) {
    const purple=0x514391, neon=0x66fff4;
    const doc=joint(n,'pilot',0,walk?22:5,0);
    doc.rotation.y=.74;
    doc.scaling.setAll(walk?1.08:.96);
    oval(doc,0,2,0,17,12,21,0xf9fbff,'paint',0,16);
    for(const i of [-1,1]){
        oval(doc,.3,2,i*9,9,9,8,white);
        block(doc,7,3,i*4,2,10,4,0xc1dae5,metal,roll(i*.35));
        rod(doc,[2,1,i*10],[10,1,i*9],5,white);
        oval(doc,11,1,i*9,6,5,5,hull,metal);
        rod(doc,[12,0,i*9],[12,5,i*9],1.2,black,metal);
        oval(doc,12,5,i*9,2.4,2.4,2.4,0xff5332,lit);
    }
    block(doc,8,3,0,2,8,3.4,hull,metal);
    block(doc,9,4,0,1,4,2,0xff3627,metal);
    const head=joint(doc,'scientist',0,12,0);
    head.scaling.setAll(1.18);
    bruteFace(head,'doktor');
    ring(doc,0,-1,0,28,3,hull,metal);
    ring(doc,0,.2,0,28,.7,mint,lit);
    const cabin=joint(n,'hull',0,walk?3:-5,0);
    const d=walk?56:42;
    oval(cabin,0,0,0,d,walk?43:27,d,purple,metal);
    drum(cabin,0,-2,0,d,d*.93,9,hull,metal);
    rivets(cabin,d*.491,-1,20);
    ring(cabin,0,-5,0,d*.96,1.44,neon,lit);
    const engine=joint(cabin,'reactor',0,0,-d*.48);
    engine.rotation.y=PI/2;
    lens(engine,0,1,0,d*.4,neon);
    for(const i of [-1,1]) {
        for(let k=0;k<3;k++) block(cabin,i*(d*.27+k*2.3),-1,-d*.44,1.34,5,2,k===0?gold:steel,metal,-i*.25);
        rod(cabin,[i*8,8,-d*.42],[i*17,10,-d*.27],3.2,hull,metal);
    }
    for(let j=0;j<14;j++){
        const a=j*PI/7;
        block(cabin,d*.475*Math.sin(a),4,d*.475*Math.cos(a),3.8,4,2.2,hull,metal,roll(0,a));
        block(cabin,d*.505*Math.sin(a),4,d*.505*Math.cos(a),2.48,1.06,.5,mint,lit,roll(0,a));
    }
    for(const i of [-1,1]){
        arc(doc,[[-9,0,i*10],[-12,3,i*10],[-12,7,i*9]],1.5,hull,metal);
        drum(cabin,-6,1,i*d*.47,11,11,4,hull,metal,side);
        ring(cabin,-6,1,i*d*.511,9,1.05,mint,lit,side);
        drum(cabin,-6,1,i*d*.52,5,5,3,gold,metal,side,6);
    }
    for (const i of [-1,1]) {
        if(walk) {
            const leg=joint(n,i===1?'legL':'legR',i*25,-9,0);
            drum(leg,0,-9,0,17,11,22,steel,metal);
            for(let j=0;j<3;j++) ring(leg,0,-5-j*4,0,16-j*1.4,2,hull,metal);
            oval(leg,2,-21,0,32,16,26,purple,metal);
            drum(leg,2,-25,0,29,32,5,black,metal,0,10);
            const arm=joint(n,i>0?'armF':'armB',i*30,6,0);
            oval(arm,0,0,0,33,31,33,purple,metal);
            for(const j of [-1,1]) ring(arm,0,j*4,0,32,1.84,steel,metal);
            if(i>0) {
                drum(arm,14,0,0,13,18,25,hull,metal,front);
                lens(arm,25,0,0,16,neon);
            }
        } else {
            drum(cabin,0,-4,i*18,12,9,15,hull,metal);
            ring(cabin,0,-11,i*18,9,1.5,mint,lit);
            drum(joint(cabin,'flame',0,-11,i*18),0,-4,0,1,8,10,mint,lit,PI);
        }
    }
}

function supply(n,d,hp) {
    const a=joint(n,'supply');
    const c=hp?0xff2658:0x23dfff;
    drum(a,0,0,0,d*.74,d*.74,d*.69,0x0a2244,metal);
    for(const i of [-1,1]){
        drum(a,0,0,i*d*.37,d*.64,d*.64,d*.08,c,metal,side);
        ring(a,0,0,i*d*.425,d*.61,d*.045,white,metal,side);
        for(const x of [-1,1]) {
            block(a,x*d*.36,0,0,d*.086,d*.7,d*.21,steel,metal);
            oval(a,x*d*.28,i*d*.37,-d*.24,d*.08,d*.08,d*.075,gold,metal);
        }
    }
    for(const i of [-1,1]) {
        drum(a,0,d*i*.36,0,d*.76,d*.76,d*.17,steel,metal);
        ring(a,0,d*i*.29,0,d*.7,d*.07,c,lit);
        if(hp) {
            for(const rot of [0,PI/2]) block(a,0,0,i*d*.44,d*.13,d*.44,.5,0xffffff,lit,rot);
        } else {
            rod(a,[0,0,i*d*.44],[-d*.13,d*.22,i*d*.44],d*.17,0xffffff,lit,0);
            rod(a,[0,0,i*d*.44],[d*.13,-d*.22,i*d*.44],d*.17,0xffffff,lit,0);
        }
    }
}
// v1.4.5: taş tek parça, köşeli bir kaya (eskiden çemberli parçalı bir yığındı).
// Bir kez bölünmüş ikosahedron; köşeler sabit tohumla oynatılır, alt yüzü düzleşir.
const ROCK_MESH = (() => {
    const t=(1+Math.sqrt(5))/2;
    const v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
    let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
        [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    const mid=new Map();
    const m=(a,b)=>{
        const k=a<b?a+'_'+b:b+'_'+a;
        if(!mid.has(k)){ v.push(v[a].map((c,i)=>(c+v[b][i])/2)); mid.set(k,v.length-1); }
        return mid.get(k);
    };
    f=f.flatMap(([a,b,c])=>{ const ab=m(a,b),bc=m(b,c),ca=m(c,a); return [[a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca]]; });
    const unit=v.map(([x,y,z],i)=>{
        const l=Math.hypot(x,y,z), j=1+.12*Math.sin(i*2.31+1)+.07*Math.cos(i*5.13);
        return [x/l*j, y/l*j, z/l*j];
    });
    return { unit, faces:f };
})();
function stone(n,d) {
    const r=d*.5;
    const pts=ROCK_MESH.unit.map(([x,y,z])=>[x*r*1.06, Math.max(y*r*.9,-r*.66), z*r*.98]);
    facets(n,pts,ROCK_MESH.faces,[0x8d6b4d,0x7b5d42,0x96785a,0x6f533b,0x86694d,0x7f6248],'paint');
}
function pulse(n,c) {
    // Bright centre, dark separation ring and luminous outer rim.
    ring(n,0,0,0,8.4,1.15,c,lit,side);
    ring(n,0,0,-1,6.55,1.2,black,metal,side);
    oval(n,0,0,0,6.6,6.6,6.6,c,lit,0,12);
    oval(n,0,0,-2.17,4.1,4.1,4.1,0xffffff,lit,0,10);
}

// ---------------------------------------------------------------------
//  Yeni düşmanlar (ROADMAP.md). 'drv_<özellik>_<kanal>_<miktar>' adlı eklemleri
//  View3D düşmanın 0..1 özelliğiyle (open) sürer. 'stage' eklemi altındaki
//  parçalar bölüm rengine boyanır (Enemy STAGE_LOOK.tint), o yüzden beyaz yapılır.
// ---------------------------------------------------------------------
const white=0xf2f4f8;
function hatchPod(n) {
    // Yerde duran kapaklı robot (ROADMAP 6). Kapak arkadan menteşeli, açılınca içerdeki göz görünür.
    drum(n,0,-7,0,26,30,8,hull,metal,0,16);
    ring(n,0,-3.2,0,25,1.1,gold,metal);
    rivets(n,13.2,-7,12);
    for(let j=0;j<10;j++){
        const t=j*PI/5;
        block(n,14*Math.sin(t),-8,14*Math.cos(t),4,2.8,1.2,black,metal,roll(0,t));
        block(n,14.6*Math.sin(t),-8,14.6*Math.cos(t),2.6,1,.61,mint,lit,roll(0,t));
    }
    drum(n,0,-1,0,18,22,5,black,metal,0,16);
    const core=joint(n,'core',0,1,0);
    oval(core,0,0,0,15,11,15,0x1b2a44,metal,0,8);
    lens(core,6,1,-1,7,0xff3d2a);
    for(let j=0;j<8;j++) { const a=j*PI/4; block(core,Math.cos(a)*7.4,Math.sin(a)*0+.5,Math.sin(a)*7.4,2,2,2,mint,lit); }
    const lid=joint(n,'drv_open_rz_1.25',-12,1,0);
    oval(lid,12,0,0,25,12,25,steel,metal,0,10);
    const st=joint(lid,'stage',12,0,0);
    ring(st,0,1.6,0,23.5,1.5,white,metal);
    oval(st,0,5.2,0,9,3.6,9,white,'paint',0,8);
    drum(lid,1.3,0,0,3,3,24,gold,metal,roll(PI/2),8);
    for(let j=0;j<8;j++){
        const t=j*PI/4;
        const x=Math.sin(t), z=Math.cos(t);
        rod(lid,[x*4+12,5.68,z*4],[x*11.6+12,2.4,z*11.6],1.6,hull,metal,2.26,6);
        oval(lid,x*10+12,3.57,z*10,1.76,1.46,1.76,gold,metal);
    }
    for(const i of [-1,1]){
        ring(lid,1,0,i*12,4.9,.94,steel,metal,side);
        block(lid,12,1.3,i*12,7.2,2.7,.98,hull,metal);
        block(lid,12,1.3,i*12.6,5.3,.87,.5,0xff7230,lit);
    }
    drum(lid,12,6.29,0,7,9,2,hull,metal,0,8);
    ring(lid,12,7.14,0,5,.86,0xff5932,lit);
    oval(lid,12,7,0,4,2.85,4,0xffb729,metal);
}
function clam(n) {
    // Kapaklı uçan (ROADMAP 15/16): iki yarım kabuk, arkadan menteşeli; kapalıyken göz görünmez.
    const top=joint(n,'drv_open_rz_0.85',-9,0,0);
    oval(top,9,1.5,0,22,9,18,steel,metal,0,10);
    const st=joint(top,'stage',9,1.5,0);
    for(const k of [-1,1]) rod(st,[-6,4.2,k*4],[7,3.2,k*3],1.6,white,'paint');
    for(const i of [-1,1]){
        drum(n,-8,0,i*6,5,5,3,hull,metal,side);
        ring(n,-8,0,i*7.5,4,.81,gold,metal,side);
        rod(top,[4,3,i*6],[14,2,i*7],1.85,hull,metal);
        rod(top,[4,3,i*6.8],[14,2,i*7.8],.71,mint,lit);
    }
    for(let j=-2;j<=2;j++) {
        const z=j*3;
        rod(top,[2,4.3,z*.46],[10,6.03-.19*j*j,z],1.42,hull,metal,1.1);
        rod(top,[10,6.03-.19*j*j,z],[18,4.4-.27*j*j,z],1.1,hull,metal,.71);
    }
    for(const i of [-1,1]){
        oval(top,4,3.5,i*7.48,13,2.12,3.92,0x167cbe,metal,-.41);
        rod(top,[8,2,i*7],[-2,6,i*9],1.23,0x89edff,lit,.4);
    }
    const bot=joint(n,'drv_open_rz_-0.55',-9,0,0);
    oval(bot,9,-1.5,0,22,9,18,hull,metal,0,10);
    ring(bot,9,-1.2,0,20,.9,gold,metal,roll(0,0,0));
    oval(n,1,0,0,13,9,12,0x0c1630,metal,0,8);
    lens(n,5,0,-1,7,0xffd21f);
    drum(n,-10,0,0,5,7,6,black,metal,PI/2,10);
    drum(joint(n,'flame',-14,0,0),0,0,0,0,5,6,0x63f5ff,lit,PI/2,8);
}
function shieldBot(n) {
    // Kalkanlı adam (ROADMAP 8/12/13): kalkan önde; saldırırken kalkanı kaldırıp atar.
    const body=joint(n,'chest',0,0,0);
    drum(body,0,-1,0,13,16,13,hull,metal,0,12);
    ring(body,0,-6.8,0,15.5,1,gold,metal);
    const head=joint(body,'head',0,9,0);
    oval(head,0,0,0,13,11,13,steel,metal,0,10);
    block(head,4.5,0,0,4,4,10,0x0c1630,metal);
    block(head,6.6,0,0,.6,2,8.5,0xff3d2a,lit);
    const helm=joint(head,'stage',0,3,0);
    oval(helm,0,0,0,14,7,14,white,'paint',0,10);
    block(helm,0,4,0,2.2,4,10,white,'paint');
    for(const i of [-1,1]) {
        const leg=joint(n,i>0?'legL':'legR',0,-9,i*4);
        drum(leg,0,-2,0,4,4,5,steel,metal);
        block(leg,1.5,-5.5,0,8,3,5,hull,metal);
    }
    // Atan kol: arkada, saldırırken yukarı kalkar
    const arm=joint(body,'drv_open_rz_2.3',-1,4,-7);
    rod(arm,[0,0,0],[0,-8,0],3.4,steel,metal);
    oval(arm,0,-9,0,4.6,4.6,4.6,hull,metal,0,6);
    // Kalkan: önde, saldırırken yukarı ve geri döner (o an vurulur)
    const sh=joint(body,'drv_open_rz_1.9',3,4,4);
    const plate=joint(sh,'plate',0,0,0);
    block(plate,7,-5,0,3,20,14,steel,metal);
    block(plate,8.7,-5,0,.8,17,11.5,hull,metal);
    for(const i of [-1,1]){
        drum(body,0,3,i*7.2,7,7,3,steel,metal,side);
        ring(body,0,3,i*8.92,5,1,gold,metal,side);
        for(const j of [-1,1]) {
            block(plate,9,-5+i*8,j*5,1.9,3,3.3,gold,metal);
            drum(plate,10,-5+i*8,j*5,1.6,1.6,.51,black,metal,front,6);
        }
    }
    for(let j=-1;j<2;j++) block(body,5.9,-1+j*2,-3,1.5,.81,6,mint,lit);
    const em=joint(plate,'stage',9.4,-5,0);
    oval(em,0,0,0,1.4,8,8,white,'paint',0,8);
    ring(plate,8.9,-5,0,12,.8,gold,metal,roll(0,0,PI/2));
}
function eyeBot(n) {
    // Göz robotu (ROADMAP 14): gözü açıkken yürür ve vurulur, kapalıyken zırhlı ve durur.
    oval(n,0,1,0,22,20,20,hull,metal,0,10);
    ring(n,0,-4,0,21,1,gold,metal);
    oval(n,7.6,2,-1,8,11,11,0xffffff,'paint',0,10);
    lens(n,10.4,2,-1,5.2,0x17d1ff);
    const lid=joint(n,'drv_open_rz_1.15',0,0,0);
    for(let j=-1;j<=1;j++) {
        block(lid,12.79,2.4+j*1.55,-1,.67,.76,6.8,black,metal);
        block(lid,13.11,2.4+j*1.55,-1,.24,.42,j===0?5:3,0xff6011,lit);
    }
    oval(lid,8.2,2.4,-1,9.6,13,13.5,steel,metal,0,10);
    const st=joint(lid,'stage',8.2,2.4,-1);
    ring(st,1.4,0,0,12,1.3,white,'paint',roll(0,0,PI/2));
    for(const i of [-1,1]){
        drum(n,-1,1,i*9,8,8,3,steel,metal,side);
        ring(n,-1,1,i*10.7,6,.8,hull,metal,side);
        drum(n,-1,1,i*10.9,4,4,.95,mint,lit,side,6);
        rod(n,[-7,-4,i*5],[-3,-8,i*5],2.4,gold,metal);
    }
    const ant=joint(n,'stage',0,12,0);
    rod(ant,[0,-2,0],[-2,5,0],1.3,white,'paint');
    oval(n,-2,17,0,3,3,3,mint,lit,0,5);
    for(const i of [-1,1]) {
        const foot=joint(n,i>0?'legL':'legR',0,-8,i*5);
        drum(foot,0,-1,0,4,4,3,steel,metal);
        oval(foot,1.5,-3.5,0,9,4,6,hull,metal,0,6);
    }
}
function lavaImp(n) {
    // Lav ateşi (ROADMAP 4): alevden kafa, iki göz, arkasında alev kuyruğu.
    oval(n,0,0,0,19,18,18,0x691f22,metal);
    for(let j=0;j<8;j++){
        const a=j*PI/4;
        oval(n,7*Math.cos(a),-2,7*Math.sin(a),5.2,10,5.3,0x291727,metal);
        rod(n,[8*Math.cos(a),-5,8*Math.sin(a)],[9*Math.cos(a),2,9*Math.sin(a)],1.44,0xff7813,lit,.28);
    }
    for(const i of [-1,1]) {
        oval(n,7.96,2,i*4,3.4,5,4.6,0xffcb46,lit);
        oval(n,9.42,2,i*4,1.6,3.5,2,0x230c18);
        rod(n,[10,3,i],[6,6,i*7],2.85,black,metal);
        flame(n,-2,3,i*4,9);
    }
    flame(n,-3,5,0,13);
}
function popper(n) {
    // Yerden çıkan (ROADMAP 5): zemindeki çember yerinde kalır, gövde 'open' ile yükselir.
    for(let j=0;j<12;j++){
        const t=j*PI/6;
        block(n,10.36*Math.sin(t),-10.87,10.36*Math.cos(t),2.2,.95,3.33,j%2?gold:hull,metal,roll(0,t));
    }
    drum(n,0,-12.2,0,22,24,2.4,black,metal,0,14);
    ring(n,0,-11,0,22,1.2,gold,metal);
    const up=joint(n,'drv_open_py_18',0,-30,0);
    drum(up,0,.4,0,11,13,8,hull,metal);
    for(let j=0;j<4;j++) ring(up,0,-1-j*1.77,0,12-j*.65,.76,steel,metal);
    drum(up,0,6,0,15,17,12,0x3a6a30,metal,0,12);
    const st=joint(up,'stage',0,12,0);
    oval(st,0,0,0,18,10,18,white,'paint',0,10);
    ring(up,0,12,0,18,1.1,hull,metal);
    for(let j=0;j<5;j++) {
        const a=j*2*PI/5;
        rod(up,[3*Math.cos(a),14,3*Math.sin(a)],[10*Math.cos(a),16,10*Math.sin(a)],3.63,0xff6634,metal,.06);
    }
    for(let j=0;j<6;j++) { const a=j*PI/3; oval(st,Math.cos(a)*7,3,Math.sin(a)*7,3,4,3,white,'paint',0,5); }
    for(let j=0;j<3;j++) ring(up,0,2+j*2,0,16.5-j*.37,.86,j===1?mint:hull,metal);
    for(const i of [-1,1]) rod(up,[0,11,i*6],[-4,17,i*9],3.8,gold,metal,0);
    lens(up,7.6,7,-1,8,0xff3d2a);
    for(let j=-2;j<=2;j++) block(up,j*2.1,7,-7.9,.84,3.4,1,j===0?gold:black,metal,-.23);
}
function crawler(n) {
    // A low tracked ram. The fins lift and the jet extends with acceleration.
    block(n,-1,-1,0,22,6,14,black,metal);
    for(let j=-4;j<=4;j++) for(const y of [-7.7,-.3])
        block(n,j*2.5-1,y,-8.2,2.17,1.15,4.2,steel,metal);
    block(n,12,-3,0,3,7,20,0xdb4713,metal,.4);
    for(let j=-2;j<=2;j++) block(n,13,-3,j*4,2.7,6,1.6,gold,metal,.4);
    const st=joint(n,'stage');
    oval(st,-2,1,0,23,12,15,white,metal);
    for(const j of [-1,0,1]) block(n,-3+2.56*j,6.76,0,1.55,1.44,5.7,hull,metal,-.31);
    oval(n,7,1,0,12,10,14,hull,metal);
    lens(n,11,1,-2,7,0xff3b18);
    drum(n,-11,1,0,6,8,5,hull,metal,PI/2);
    ring(n,-13,1,0,5.8,1,gold,metal,front);
    const jet=joint(n,'drv_rush_sa_0.08',-13,1,0);
    rod(jet,[0,0,0],[-9,0,0],4.5,0xff5211,lit,0);
    rod(jet,[0,0,-1],[-6,0,-1],3.2,0xffeb71,lit,0);
    for(const i of [-1,1]) {
        const fin=joint(n,'drv_rush_rz_-0.46',4,4,4*i);
        oval(fin,-6,0,0,16,3.62,6.71,0xf05c1c,metal,-.13);
        for(let j=0;j<3;j++) block(fin,-3-j*2,1,i*2.29,1.2,1.33,1.55,hull,metal,-.38);
        block(n,-1,-4,7*i,20,6,4,black,metal);
        rod(n,[6,-1,i*7],[15,1,i*7],4.6,gold,metal,1.2);
        for(const x of [-9,-1,7]) {
            const w=joint(n,'wheel',x,-4,i*8);
            drum(w,0,0,0,8,8,4,black,metal,side,16);
            ring(w,0,0,i*2,6.53,.8,steel,metal,side);
            drum(w,0,0,i*2,4.2,4.2,1,gold,metal,side,6);
            block(w,1,0,i*2.63,2,.84,.26,black,metal);
        }
    }
}
function propeller(n) {
    // Pervaneli uçan (ROADMAP 11): yuvarlak gövde, tek büyük göz, tepede hızla dönen pervane.
    oval(n,0,-1,0,18,16,18,0x2f9a5a,metal,0,10);
    drum(n,0,-7.6,0,12,15,3,hull,metal,0,12);
    ring(n,0,-1,0,18.4,1.1,gold,metal);
    lens(n,8.2,0,-1,7.4,0xffd21f);
    drum(n,0,8.4,0,2.4,3.4,5,steel,metal,0,8);
    const mast=joint(n,'rotor',0,11.2,0);
    mast.rotation.x=PI/2;
    const r=joint(mast,'spin');
    for(const k of [0,1]) block(r,0,0,0,k?26:3.2,k?3.2:26,1.1,0xd9f2ff,metal);
    oval(r,0,0,0,4,4,3,gold,metal,0,6);
    const st=joint(n,'stage',0,-1,0);
    for(const i of [-1,1]) {
        oval(st,-1,0,i*8.8,7,7,2.4,white,'paint',0,6);
        rod(n,[-3,-4,i*5],[-3,-9,i*8],1.6,hull,metal);
        rod(n,[-7,-9,i*8],[5,-9,i*8],1.8,steel,metal);
        rod(n,[5,-9,i*8],[7,-7,i*8],1.8,gold,metal);
        ring(n,-1,0,i*10,4.8,.9,hull,metal,side);
        block(r,i*11,0,0,2.1,3.35,1.2,gold,metal);
    }
}
function plane(n) {
    // Uçak (ROADMAP 2): burnu önde (x+), kanatlar ve kuyruk bölüm renginde, burunda dönen pervane.
    drum(n,0,0,0,7,9,24,steel,metal,front,12);
    oval(n,12,0,0,6,7,7,hull,metal,0,8);
    oval(n,1,3.6,0,8.8,4.86,5.8,0x063159,metal);
    for(const i of [-1,1]) {
        block(n,1,0,i*13,8,1.56,2.2,gold,metal);
        oval(n,4,.35,i*14,2,1.8,2,i===1?mint:0xff3433,lit);
        block(n,-9,4.4,i*.71,1,4,.42,gold,metal,.38);
    }
    for(const x of [-6,6,10]) ring(n,x,0,0,8.54,.62,hull,metal,front);
    oval(n,1,3.6,0,9,5,6,0x7ff6ff,'glass',0,8);
    const st=joint(n,'stage',0,0,0);
    block(st,1,-.6,0,8,1.4,30,white,'paint');
    block(st,-11,4,0,5,7,1.2,white,'paint');
    block(st,-11,0,0,5,1.2,12,white,'paint');
    for(const i of [-1,1]) drum(n,2,-2.6,i*8,2.4,3,5,hull,metal,front,8);
    const nose=joint(n,'rotor',15,0,0);
    nose.rotation.y=PI/2;
    const r=joint(nose,'spin');
    block(r,0,0,0,2,16,1,0x2a2f3c,metal);
    oval(r,0,0,0,3,3,3,gold,metal,0,6);
}
function blinkBlock(n) {
    // Yanıp sönen blok (ROADMAP 17): 32x32 parlak çerçeveli küp.
    block(n,0,0,0,30,30,30,0x1c3a66,metal);
    for(const y of [-14,14]) for(const z of [-14,14]) block(n,0,y,z,32,2.4,2.4,mint,lit);
    for(const x of [-14,14]) for(const z of [-14,14]) block(n,x,0,z,2.4,32,2.4,mint,lit);
    for(const x of [-14,14]) for(const y of [-14,14]) block(n,x,y,0,2.4,2.4,32,mint,lit);
    block(n,0,0,-15.15,27,27,.9,black,metal);
    ring(n,0,0,-16,21,1.8,steel,metal,side);
    ring(n,0,0,-16,17,.88,mint,lit,side);
    for(let i=0;i<12;i++) {
        const t=i*PI/6;
        block(n,11.9*Math.cos(t),11.9*Math.sin(t),-16,2.4,1,1,i%3?steel:mint,i%3?metal:lit,t);
    }
    for(const i of [-1,1]){
        block(n,0,6*i,-16,10,1.4,1,gold,metal);
        for(const j of [-1,1]) {
            rod(n,[j*4,i*5,-16],[0,0,-16],1.6,mint,lit);
            drum(n,11*i,11*j,-16,3,3,1,steel,metal,side,6);
        }
    }
}
function dropPlatform(n) {
    // Düşen platform (ROADMAP 10): kısa, altı kancalı; titreyince eklem sallanır.
    const w=joint(n,'drv_wobble_py_0.65');
    block(w,0,1,0,62,12,26,0xb8722c,'paint');
    block(w,0,7.5,0,64,3,28,steel,metal);
    for(let x=-27;x<=27;x+=6) {
        block(w,x,9,0,4,.5,24,hull,metal);
        block(w,x,1,-13.5,3,8,1,gold,metal,-.45);
    }
    for(const x of [-24,-8,8,24]) block(w,x,-1,-13.4,3,7,1,0x6e3f17,'paint');
    for(const x of [-20,20]) { drum(w,x,-8,0,3,5,6,steel,metal); ring(w,x,-11,0,5,1,0xff4a2b,lit); }
}
function gunPlatform(n) {
    // Silahlı uçan platform (ROADMAP 1): üstü düz güverte, önünde iki göz, uçlarda namlular,
    // altında dönen pervane. Vurulunca gözler kapanır (drv_awake), ateşten önce namlu ağzı
    // parlar (drv_charge). Yan paneller bölüm renginde.
    block(n,0,4.5,0,96,5,28,hull,metal);
    block(n,0,7.4,0,96,1.2,28,steel,metal);
    for(let x=-40;x<=40;x+=10){
        block(n,x,8,0,7,.5,23,hull,metal);
        block(n,x,5,-14,5,4,1,gold,metal,-.47);
    }
    block(n,0,7,-14.5,94,.65,.6,white,lit);
    for(const x of [-36,-12,12,36]) block(n,x,7.9,-14.2,10,.5,.4,mint,lit);
    oval(n,0,-4,0,74,16,26,steel,metal,0,12);
    const st=joint(n,'stage',0,0,0);
    for(const i of [-1,1]) block(st,i*40,-1,-.5,14,8,27,white,'paint');
    for(const i of [-1,1]) {
        const x=i*15;
        oval(n,x,-4,-11.6,14,12,4,black,metal,0,10);
        const eye=joint(n,'drv_awake_sy_0.08',x,-4,-13);
        oval(eye,0,0,0,11,9,2.4,0xffffff,'paint',0,10);
        oval(eye,i*1.4,0,-1,5.2,5.2,1.4,0xe02424,lit,0,8);
        oval(eye,i*1.4,0,-1.6,2,2,.8,black,metal,0,6);
        // namlular: yana düz ve çapraz aşağı
        rod(n,[i*44,-1,0],[i*52,-1,0],3.4,hull,metal);
        rod(n,[i*38,-7,0],[i*45,-14,0],3.4,hull,metal);
        for(const [mx,my] of [[i*52.5,-1],[i*45.5,-14.5]]) {
            ring(n,mx,my,0,3.8,.6,gold,metal,i>0?front:-front);
            const glow=joint(n,'drv_charge_sa_0.15',mx,my,0);
            oval(glow,0,0,0,4.4,4.4,4.4,0xff5a1e,lit,0,6);
        }
    }
    drum(n,0,-12.5,0,18,22,4,hull,metal,0,12);
    const mast=joint(n,'rotor',0,-15.5,0);
    mast.rotation.x=PI/2;
    const r=joint(mast,'spin');
    for(const k of [0,1]) block(r,0,0,0,k?30:3,k?3:30,1,0xd9f2ff,metal);
    oval(r,0,0,0,4,4,3,gold,metal,0,6);
}
function pickaxe(n) {
    rod(n,[0,-8,0],[0,7,0],2.4,0x8c5a2b);
    arc(n,[[-8,3,0],[-3,7,0],[0,7.6,0],[3,7,0],[8,3,0]],2.6,steel,metal);
    block(n,0,7.2,0,4,3.2,3.2,hull,metal);
}
// Güç kapısı (config/abilities.js): boss kapısının solunda, zeminin arka tarafında durur,
// kameraya bakar. İki kanat 'open' ile yanlara kayar; üstteki lamba bölüm formunun rengindedir.
function powerDoor(n) {
    block(n,0,-1,1.6,36,62,2,black,metal);
    for (const x of [-18,18]) {
        block(n,x,-1,0,4.5,62,7,hull,metal);
        block(n,x,-1,-3.7,1.2,56,.6,steel,metal);
    }
    block(n,0,29.2,0,41,6.2,7.2,hull,metal);
    ring(n,0,29.2,-3.7,8.5,1.1,gold,metal,front);
    oval(joint(n,'stage',0,29.2,-3.8),0,0,0,6,6,2.4,white,lit);
    for (const [name,x] of [['drv_open_px_-14.5',-8],['drv_open_px_14.5',8]]) {
        const k=joint(n,name,x,-1,-.4);
        block(k,0,0,0,15.6,58,2.6,0x3a4c6c,metal);
        block(k,0,0,-1.4,13,54,.4,steel,metal);
        for (const y of [-16,0,16]) block(k,0,y,-1.7,11,1.2,.5,hull,metal);
        block(k,-x*.47,0,-1.6,1.4,40,.6,mint,lit);
    }
    for (const y of [17,21]) {
        rod(n,[-4,y-3,-3.9],[0,y,-3.9],1.4,mint,lit);
        rod(n,[0,y,-3.9],[4,y-3,-3.9],1.4,mint,lit);
    }
    block(n,0,-31.6,-1,40,1.2,8,steel,metal);
}

// ---------------------------------------------------------------------
//  v1.4.7 GİZLİ BÖLÜM BOSSU: DOKTOR ROBOTU (Matrix APU gibi içine binilen, kollu-elli dev robot).
//  Doktor Kabasakal açık kokpitte oturur, iki kolu kumanda kollarında.
// ---------------------------------------------------------------------
function doctorMech(n) {
    const purple=0x514391, neon=0x66fff4, red=0xff3627;
    // --- bacaklar (kuş bacağı gibi, hidrolik pistonlu) ---
    for (const i of [-1,1]) {
        const leg=joint(n,i===1?'legL':'legR',i*9,-22,i*17);
        oval(leg,0,0,0,17,17,17,hull,metal);
        ring(leg,0,0,0,16,1.6,steel,metal,side);
        rod(leg,[0,0,0],[9,-21,0],12,hull,metal,10);
        oval(leg,4,-9,0,15,22,15,purple,metal,roll(0,0,.35));
        block(leg,7,-8,-7.2,6,12,.8,neon,lit,roll(0,0,.35));
        oval(leg,9,-21,0,12,12,12,steel,metal);
        oval(leg,12.4,-21,0,6,10,10,gold,metal);
        rod(leg,[9,-21,0],[1,-42,0],9,steel,metal,7);
        block(leg,6,-31,0,6,16,11,purple,metal,roll(0,0,-.37));
        for(const z of [-5,5]) {
            rod(leg,[3,-5,z],[6,-33,z],2.6,steel,metal);
            rod(leg,[3,-5,z],[4.5,-19,z],3.8,black,metal);
        }
        oval(leg,1,-42,0,9,9,9,hull,metal);
        block(leg,5,-47,0,26,7,17,purple,metal);
        ring(leg,5,-44,0,14,1,neon,lit);
        for(const z of [-5,5]) oval(leg,18,-48.5,z,11,6,7,black,metal);
        oval(leg,-9,-48.5,0,9,6,13,black,metal);
        drum(leg,4,-51,0,25,25,2.5,black,metal,0,12);
    }
    // --- kalça ---
    block(n,-2,-16,0,30,12,30,hull,metal);
    ring(n,-2,-11,0,32,1.6,neon,lit);
    rivets(n,15.5,-16,14);
    // --- gövde kabuğu (arkada) + reaktör ---
    oval(n,-13,10,0,34,46,44,purple,metal);
    for(const j of [-1,0,1]) ring(n,-13,10+j*12,0,(44-Math.abs(j)*10),1.6,steel,metal,side);
    const core=joint(n,'reactor',-12,10,-21);
    core.rotation.y=PI/2;
    lens(core,0,0,0,20,neon);
    block(n,-28,12,0,10,28,30,hull,metal);
    for(const z of [-9,9]) {
        drum(n,-29,32,z,6,8,16,steel,metal);
        ring(n,-29,40,z,6,1.2,neon,lit);
        drum(n,-29,41,z,4,4,2,black,metal,0,10);
    }
    for(let j=0;j<5;j++) block(n,-34,4+j*5,0,1.4,2.4,24,j%2?gold:steel,metal);
    // --- açık kokpit: koltuk, kafes, kumanda ---
    block(n,-1,13,0,4,22,20,black,metal);
    block(n,6,2,0,14,3,20,black,metal);
    oval(n,-1,25,0,5,6,16,0x2a2440,'paint');
    for (const z of [-12,12]) {
        arc(n,[[-4,-6,z],[-4,30,z],[10,36,z],[24,26,z],[26,6,z],[20,-6,z]],2.6,steel,metal);
        oval(n,24,26,z,4,4,4,gold,metal,0,6);
    }
    for (const p of [[-4,30],[10,36],[24,26],[26,6]]) rod(n,[p[0],p[1],-12],[p[0],p[1],12],2.2,hull,metal);
    rod(n,[22,-2,-12],[22,-2,12],3,hull,metal);
    // ön üst projektörler
    for (const z of [-7,7]) {
        drum(n,27,24,z,4,5,5,hull,metal,front);
        oval(n,29.6,24,z,1.4,4,4,0xfff4c8,lit);
    }
    // kumanda kolları
    for (const z of [-7,7]) {
        rod(n,[14,1,z],[16,9,z],1.6,steel,metal);
        oval(n,16,10,z,3,3,3,red,lit,0,8);
        block(n,14,1,z,6,2,5,hull,metal);
    }
    // --- Doktor Kabasakal (pilot) ---
    const doc=joint(n,'pilot',6,11,0);
    doc.rotation.y=.62;
    oval(doc,0,0,0,15,13,19,0xf9fbff,'paint',0,16);
    for(const i of [-1,1]) {
        oval(doc,.3,0,i*9,8,8,7,white);
        rod(doc,[2,-1,i*9.6],[9,-5,i*8],4.6,white);
        oval(doc,9.6,-5.5,i*7.6,4.8,4.4,4.4,hull,metal);
        rod(doc,[-3,-6,i*5],[7,-9,i*5],6,0x2a2440,'paint');
    }
    block(doc,6,1,0,2,7,3.4,hull,metal);
    block(doc,7,2,0,1,3.4,2,red,metal);
    const head=joint(doc,'scientist',0,11,0);
    head.scaling.setAll(1.18);
    bruteFace(head,'doktor');
    // --- omuzlar ve kollar (ön kol kameraya yakın: -z) ---
    for (const i of [-1,1]) {
        const arm=joint(n,i<0?'armF':'armB',-6,22,i*30);
        oval(arm,0,4,0,26,22,26,purple,metal);
        for(const j of [-1,1]) ring(arm,0,4+j*4,0,25,1.6,steel,metal);
        block(arm,0,13,0,18,3,8,hull,metal);
        block(arm,0,15,0,12,1,9,neon,lit);
        rod(arm,[0,0,0],[6,-18,0],10,hull,metal,8);
        for(const z of [-3,3]) rod(arm,[2,-3,z],[6,-15,z],2,steel,metal);
        oval(arm,6,-18,0,12,12,12,steel,metal);
        oval(arm,6,-18,i*-6.4,5,5,2,gold,metal);
        rod(arm,[6,-18,0],[24,-25,0],15,purple,metal,12);
        for(const t of [.35,.7]) ring(arm,6+18*t,-18-7*t,0,13.6-t*2,1.5,steel,metal,roll(0,0,PI/2-.37));
        block(arm,15,-19,i*-6.9,10,2.4,.8,neon,lit,roll(0,0,-.37));
        // el
        const hand=joint(arm,'hand',27,-26,0);
        hand.rotation.z=-.37;
        oval(hand,0,0,0,8,8,8,hull,metal);
        block(hand,5,0,0,9,11,11,steel,metal);
        for (const z of [-3.6,0,3.6]) {
            arc(hand,[[9,3,z],[14,3.5,z],[18,0,z],[18,-4,z]],2.8,black,metal);
            oval(hand,18,-4.6,z,3,3,3,gold,metal,0,6);
        }
        arc(hand,[[7,-4,-5],[11,-8,-6],[15,-8,-5]],3,black,metal);
        oval(hand,15.5,-7.8,-5,3,3,3,gold,metal,0,6);
    }
    // --- sırtta iki döner top + mermi şeridi ---
    for (const z of [-15,15]) {
        const gun=joint(n,'gun',-14,38,z);
        drum(gun,-4,0,0,9,9,10,gold,metal,side);
        drum(gun,0,0,0,11,11,8,hull,metal,front);
        for(let k=0;k<6;k++) {
            const a=k*PI/3;
            rod(gun,[2,3*Math.cos(a),3*Math.sin(a)],[28,3*Math.cos(a),3*Math.sin(a)],2,steel,metal);
        }
        rod(gun,[2,0,0],[28,0,0],3,black,metal);
        ring(gun,20,0,0,9,1.2,hull,metal,front);
        ring(gun,28,0,0,9,1.3,steel,metal,front);
        oval(gun,29,0,0,1,7,7,neon,lit);
        arc(n,[[-18,33,z],[-24,28,z*.8],[-28,20,z*.6]],3.4,gold,metal);
        rod(n,[-14,30,z],[-12,22,z*.7],4,hull,metal);
    }
}

export const machines = {
    power_door: powerDoor,
    charge_shot(n) {
        oval(n,1,0,0,20,15,15,0xff9a1c,lit,0,14);
        oval(n,2,0,-3,17,12,12,0xffe175,lit,0,12);
        oval(n,3,0,-6,12,8,8,0xfffeed,lit,0,10);
        for (const j of [-1,1]) {
            arc(n,[[-18,j*3,0],[-6,j*9,0],[1,j*10,0],[8,j*6,0]],1.35,0x59eeff,lit);
            rod(n,[-2,j*4,0],[-17,j*6,0],5,0xffb700,lit,.28,8);
        }
        ring(n,-5,0,0,19,1.43,0xffdf72,lit,front);
    },
    boss_doktor1:n=>doctor(n,true), boss_doktor2:n=>doctor(n,false), boss_doktor3:doctorMech,
    enemy_walker:n=>bot(n,'walker',0xfe3534), enemy_flyer:hornet,
    enemy_turret:n=>bot(n,'turret',0x11c684), enemy_jumper:n=>bot(n,'jumper',gold),
    enemy_bomber:n=>bot(n,'bomber',0x50648c),
    enemy_hatch:hatchPod, enemy_clam:clam, enemy_shielder:shieldBot, enemy_eye:eyeBot, pickaxe,
    blink_block:blinkBlock, drop_platform:dropPlatform, gun_platform:gunPlatform,
    enemy_lava:lavaImp, enemy_popper:popper, enemy_crawler:crawler,
    enemy_propeller:propeller, enemy_plane:plane, enemy_walker_rock:n=>bot(n,'walker',0xfe3534,true),
    saw:n=>blade(n,0,0,0,28), cutter:n=>blade(n,0,0,0,18),
    bomb, bullet:n=>pulse(n,0x37edff), enemy_bullet:n=>pulse(n,0xff2643),
    rock:n=>stone(n,29), rock_frag:n=>stone(n,11),
    ice_shard(n) {
        const spear=joint(n,'spear',-8,0,0);
        spear.rotation.z=-PI/2;
        crystal(spear,0,0,0,19,5);
        for(const i of [-1,1]) crystal(spear,i*3.2,-1,i*2,11,2.42,-i*2);
    },
    fireball(n) {
        oval(n,0,0,0,13,13,13,0xff5612,lit);
        oval(n,1,1,-2,12,12,12,0xff9312,lit);
        oval(n,2,1,-4,9,9,9,0xffef88,lit);
        const tail=joint(n,'tail',1,0,0);
        tail.rotation.z=PI/2;
        for(let j=-1;j<=1;j++) flame(tail,j*3,1,-4,16-Math.abs(j)*5);
    },
    missile(n) {
        // v1.4.7: gerçek roket gibi: beyaz gövde, kırmızı burun, koyu kanatçıklar, turuncu alev.
        drum(n,0,0,0,5.2,5.2,15,white,metal,front);
        drum(n,4.5,0,0,5.3,5.3,2.2,0xd22a2a,metal,front);
        drum(n,10,0,0,0,5.2,6,0xd22a2a,metal,front);
        ring(n,-7.2,0,0,5.4,.9,0x3a3f4a,metal,front);
        for(const i of [-1,1]) {
            block(n,-5,4.4*i,0,6,4,.9,0x2c3140,metal,i*.4);
            block(n,-5,0,4.4*i,6,.9,4,0x2c3140,metal);
        }
        drum(n,-8.6,0,0,4,3,1.6,0x3a3f4a,metal,front);
        const f=joint(n,'flame',-9.5,0,0);
        drum(f,-3,0,0,0,4.2,6,0xff8a1e,lit,PI/2);
        drum(f,-2.2,0,0,0,2.4,4.5,0xffe58a,lit,PI/2);
    },
    checkpoint(n) {
        drum(n,0,-2,0,2.45,4.6,26,steel,metal);
        drum(n,0,-14,0,8,12,4,hull,metal);
        for(let j=0;j<4;j++) ring(n,0,-10+j*5,0,4,.84,mint,lit);
        oval(n,0,11,0,8,8,8,mint,lit);
        ring(joint(n,'turn',0,11,0),0,0,0,11,1.31,gold,metal,side);
    },
    pickup_hp_s:n=>supply(n,12,true), pickup_hp_l:n=>supply(n,20,true),
    pickup_en_s:n=>supply(n,12,false), pickup_en_l:n=>supply(n,20,false),
    pickup_1up(n) {
        // Ekstra can (ROADMAP 7): Temel Reis'in yüzlü altın madalyon, döner.
        const a=joint(n,'turn');
        drum(a,0,0,0,23,23,4,gold,metal,side,28);
        ring(a,0,0,0,23,1.6,0xffe27a,metal,side);
        for(const i of [-1,1]) drum(a,0,0,2.4*i,19,19,.8,0x0b6fd0,metal,side,28);
        // Kafa yassı bir kabartma olarak madalyona gömülür (derinliği az).
        const f=joint(a,'face',0,-3,-2.6);
        f.scaling.set(.56,.56,.22);
        sailorHead(f,0x2a64d8);
        const b=joint(a,'face',0,-3,2.6);
        b.scaling.set(.56,.56,.22);
        b.rotation.y=PI;
        sailorHead(b,0x2a64d8);
    }
};
