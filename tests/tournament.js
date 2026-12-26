// بطولة المستويات: كل مستوى ضد اللي قبله، كل افتتاحية تنلعب مرتين بتبديل الأدوار
// node tests/tournament.js <level> <pairs> <seed> <thread>  يطبع سطر JSON
import {Engine} from '../js/search.js';import {pickMove,LEVELS} from '../js/levels.js';import {mul,opening,game} from './selfplay.js';
const [hi,pairs,seed]=process.argv.slice(2).map(Number),lo=hi-1;const rnd=mul(seed*7919+hi),A=new Engine(19),B=new Engine(19);
for(const l of [lo,hi])if(LEVELS[l].time)LEVELS[l].time=0; // عدد ثابت من الوضعيات عشان النتيجة ما تعتمد على سرعة الجهاز
let w=0,d=0,l=0;for(let g=0;g<pairs;g++){const st=opening(rnd,4);for(const s of[1,-1]){A.clear();B.clear();const r=game((b,side,h,i)=>pickMove(side===s?A:B,b,side,h.slice(-60),side===s?hi:lo,i+4,rnd),st,180); // أكثر من 180 نقلة تنحسب تعادل
    if(r.winner===s)w++;else if(r.winner)l++;else d++}
  console.log(JSON.stringify({hi,lo,w,d,l,seed}))}
