// Duvar ile oynanabilir zemin arasında, bölüm başına bir kez çizilen tesisat.
import { VIEW } from '../config/game.js';
const palettes = {
    kesici:['#54edff','#ffbe59','DOCK'], tas:['#ffb34c','#ff744b','ORE'],
    elektrik:['#ab88ff','#fce652','GRID'], buz:['#72faff','#8ebdff','ICE'],
    ates:['#ff853a','#ffd45b','HEAT'], bomba:['#ffb642','#ff593d','BAY'],
    doktor:['#ec74ff','#5ddfff','LAB']
};
export function serviceDeck(element,stage) {
    const [cold,warm,label]=palettes[stage] || palettes.kesici;
    const canvas=document.createElement('canvas'), c=canvas.getContext('2d');
    // v1.4.3: geniş ekranda (VIEW.w > 640) bir desen daha; ölçek ekran boyundan (360 birim) gelir.
    const tiles=1+Math.ceil(VIEW.w/640);
    canvas.width=1280*tiles; canvas.height=720;
    canvas.style.cssText='width:'+(100*640*tiles/VIEW.w)+'%;height:'+(100*360/VIEW.h)+'%;top:0;position:absolute;left:0';
    c.scale(2,2);
    const box=(x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
    const steel=(x,y,w,h,...colors)=>{
        const g=c.createLinearGradient(x,y,x,y+h);
        colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
        box(x,y,w,h,g);
    };
    function pool(x,y,w,h,color) {
        c.save();c.translate(x,y);c.scale(w,h);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,color+'a0');g.addColorStop(.38,color+'42');g.addColorStop(1,color+'00');
        c.globalCompositeOperation='screen';box(-1,-1,2,2,g);c.restore();
    }
    function lamp(x,y,col) {
        box(x-19,y-2,38,8,'#07101c');
        steel(x-18,y-3,36,4,'#90aaca','#1a3249','#061825');
        box(x-14,y,28,3,col);box(x-13,y+.5,26,1.4,'#f4ffff');
        pool(x,y+2,40,12,col);pool(x,y+11,48,49,col);
        c.save(); c.globalCompositeOperation='screen';
        c.beginPath(); c.moveTo(x-12,y+3); c.lineTo(x+12,y+3);
        c.lineTo(x+43,y+75); c.lineTo(x-43,y+75); c.closePath();c.clip();
        steel(x-44,y+3,88,72,col+'65',col+'00');c.restore();
    }
    function cable(x,y,span,sag,col) {
        for(const [d,w,color] of [[2,4,'#03081366'],[0,3,'#08121d'],[-.6,1,col]]) {
            c.beginPath(); c.moveTo(x,y+d);
            c.bezierCurveTo(x+span*.24,y+sag+d,x+span*.6,y+sag+d,x+span,y+d);
            c.lineWidth=w;c.strokeStyle=color;c.stroke();
        }
    }
    for(let k=0;k<tiles;k++){
        c.save();c.translate(k*640,154);
        // Overhead service runs are part of the wall, not a translucent layer.
        for(const y of [-109,-95]){
            steel(0,y,640,11,'#0b1327','#496175','#192936','#071321');
            box(0,y+2,640,.7,'#94b4d158');
            for(let x=18;x<640;x+=80){
                steel(x,y-2,6,15,'#72889b','#17273b','#0b1321');
                box(x+1,y+2,1,6,'#bde4ff57');
            }
        }
        for(let j=0;j<2;j++){
            const x=16+j*320;
            cable(x,-88,188,43,'#344a63');
            cable(x,-88,188,54,'#574736');
            steel(x+184,-118,104,55,'#5a7188','#1b283f','#10172a');
            box(x+187,-115,98,48,'#0a1529');
            for(let i=0;i<7;i++)steel(x+191,-110+i*6,65,5,'#4a5c75','#1b2539','#0b1527');
            for(let i=0;i<3;i++)box(x+264,-105+i*12,14,3,i===j?warm:'#304965');
            pool(x+271,-103+j*12,26,14,warm);
            const color=j?warm:cold;
            steel(x+33,-108,102,18,'#718099','#132138','#070f22');
            box(x+38,-102,92,5,color);
            box(x+39,-101,90,2,'#ffffff');
            pool(x+84,-97,78,18,color);
            pool(x+84,-72,74,62,color);
        }
        steel(0,87,640,125,'#152b42','#102238','#08101c');
        // Inset ventilation bays with a machined rim and stationary vanes.
        for(let j=0;j<4;j++){
            const x=j*160+86;
            steel(x-28,91,56,52,'#627589','#172a44','#43556c');
            box(x-26,93,52,48,'#061323');
            c.save();c.translate(x,117);
            for(let i=0;i<9;i++){
                c.rotate(2*Math.PI/9);
                steel(-4,4,7,16,'#11243b','#30465a','#0d2032');
            }
            for(const [r,col] of [[21,'#51637a'],[19,'#132237'],[6,'#62728b'],[4,'#08172c']]){
                c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=col;c.stroke();
            }
            c.restore();
            for(let i=-2;i<=2;i++)box(x-23,117+i*7,46,1,'#0a1526');
        }
        for(const y of [82,89,148]) {
            steel(0,y,640,6,'#0a1726','#62849c','#344d66','#0a1422');
            for(let x=5;x<640;x+=40) steel(x,y-2,4,10,'#859bad','#172432','#0a1926');
        }
        for(let i=0;i<4;i++){
            const x=24+i*160, col=i%2?warm:cold, y=i%2?55:42;
            cable(x,82,138,23+i*7,'#516e88');
            cable(x+2,84,139,32+i*7,i%2?'#986e46':'#426278');
            box(x-3,76,24,30,'#071522');
            steel(x,77,19,25,'#688298','#31485c','#162332');
            for(let j=0;j<4;j++)box(x+3,81+j*3,13,1.5,'#091523');
            box(x+4,96,4,1.7,col);
            c.font='bold 10px monospace';c.fillStyle='#b4d4df70';
            c.fillText(label+'  0'+(i+1),x-15,132);
            for(let j=0;j<9;j++)box(x+100+j*4,119,2,14,'#0812208f');
            if(i%2===0){
                for(let j=0;j<5;j++) {
                    steel(x+63+j*12,18+j*3,10,57-j*3,'#708599','#253d55','#142435');
                    box(x+64+j*12,19+j*3,1,54-j*3,'#b4d9ee55');
                }
            }
            lamp(x+88,y,col);
        }
        c.restore();
    }
    element.append(canvas);
    return (x,px)=>{canvas.style.transform='translateX('+(-100/tiles*(((x*.36+px*.1)%640+640)%640)/640)+'%)';};
}
