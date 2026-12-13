// Duvar ile oynanabilir zemin arasında, bölüm başına bir kez çizilen tesisat.
const palettes = {
    kesici:['#54edff','#ffbe59','DOCK'], tas:['#ffb34c','#ff744b','ORE'],
    elektrik:['#ab88ff','#fce652','GRID'], buz:['#72faff','#8ebdff','ICE'],
    ates:['#ff853a','#ffd45b','HEAT'], bomba:['#ffb642','#ff593d','BAY'],
    doktor:['#ec74ff','#5ddfff','LAB']
};
export function serviceDeck(element,stage) {
    const [cold,warm,label]=palettes[stage] || palettes.kesici;
    const canvas=document.createElement('canvas'), c=canvas.getContext('2d');
    canvas.width=2560; canvas.height=420;
    canvas.style.cssText='width:200%;height:58.3333%;top:43%;position:absolute;left:0';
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
    for(let k=0;k<2;k++){
        c.save();c.translate(k*640,0);
        steel(0,87,640,105,'#12253800','#0e2034ba','#08101c');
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
            c.font='bold 12px monospace';c.fillStyle='#b4d4df70';
            c.fillText(label+'  0'+(i+1),x+29,132);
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
    return x=>{canvas.style.transform='translateX('+(-50*((x*.56%640+640)%640)/640)+'%)';};
}
