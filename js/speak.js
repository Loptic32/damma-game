// وصف اللوحة والحركات بالكلام، لقارئ الشاشة
import {ar,pieces} from './explain.js';
const WHO={1:'حبة زرقا',2:'شيخ أزرق','-1':'حبة حمرا','-2':'شيخ أحمر'};
export const place=i=>`صف ${ar(8-(i>>3))} عمود ${ar((i&7)+1)}`;
export const squareText=(b,i)=>`${place(i)}، ${WHO[b[i]]||'فاضية'}`;
export const moveText=(who,b,m)=>`${who}: ${m.caps.length?`أكل ${pieces(m.caps.length)}`:'تحرك'} من ${place(m.from)} إلى ${place(m.to)}`;
let t=0;export function say(s){const e=typeof document!=='undefined'&&document.getElementById('live');if(!e)return;clearTimeout(t);t=setTimeout(()=>{e.textContent=s},60)}
