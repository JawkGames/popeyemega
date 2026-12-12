import { model, drum, ring, oval, metal, lit, PI } from './workshop.js';

export function podium() {
    const root = model('deck', n => {
        drum(n,0,-3,0,55,57,5.9,0x14253a,metal,0,60);
        drum(n,0,-.28,0,52,52,.55,0x293750,metal,0,60);
        for(const [d,y,w,c,type] of [
            [55,-.22,1.43,0xe79531,metal],[56,-3,.59,0x64f8ff,lit],
            [57,-5.5,1.41,0xc18339,metal],[50,0,.59,0x9efbff,lit],[46,0,.37,0xffc562,metal]
        ]) ring(n,0,y,0,d,w,c,type);
        for(let i=0;i<32;i++) {
            const a=i*PI/16;
            oval(n,26.46*Math.cos(a),0,26.46*Math.sin(a),1.09,.63,1.09,0xffc569,metal,0,3);
        }
    });
    root.scaling.setAll(.153);
    return root;
}
