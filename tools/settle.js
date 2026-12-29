// التمرين ما يوقف إلا بوضع هادي: الخصم ما عنده أكلة ولا يوصل آخر صف على طول، ولو لعب أي شي بالحركات الجاية ما ياخذ حبة زيادة
// node tools/settle.js <جزء> <من>   يطبع لكل وضعية خام جديدة كم خطوة لازم التمرين (0 = ما يهدى)
import {Engine} from '../js/search.js';import {parse,legalMoves,applyMove,result,promotes} from '../js/rules.js';import {tally} from './shape.js';
const Z=[0,0,0,0,0,0,0,0],find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);
export const MAT={man:100,row:Z,file:Z.slice(0,4),back:0,side:0,run:Z,king:300,kfirst:0,kmob:0,trade:0,tempo:0}; // حبات بس، بدون تقييم المكان
export const worth=b=>{let v=0;for(const x of b)v+=x===2?3:x===-2?-3:x;return v};
let M=null;
// دور الخصم على b: هل يقدر ينقص رصيدي عن الحين؟
export function calmAfter(b,depth=9,nodes=500000){const r=result(b,-1);if(r)return r.winner===1;const L=legalMoves(b,-1);if(L[0].caps.length||L.some(m=>promotes(b,m)))return false;M=M||new Engine(18,MAT);M.clear();M.set(b,-1,[]);return-M.think({maxDepth:depth,maxNodes:nodes}).score>=worth(b)*100-1}
// كم حبة يقدر يكسب اللي عليه الدور (s) بالإجبار؟
export function winsBy(b,s,depth=9,nodes=300000){const r=result(b,s);if(r)return r.winner===s?99:-99;M=M||new Engine(18,MAT);M.clear();M.set(b,s,[]);const v=M.think({maxDepth:depth,maxNodes:nodes}).score/100;return Math.round(v-s*worth(b))}
// أول خطوة ينتهي عندها التمرين: مكسب ثابت، وإذا ما فيه فتعادل بالحبات ثابت
export function settle(d,depth,nodes){let b=parse(d.pos);const v0=worth(b),even=[];let cap=false;for(let k=0;k<d.steps.length;k++){const s=d.steps[k],m=find(b,1,s.best);if(!m)break;b=applyMove(b,m);cap=cap||m.caps.length>0;const v=worth(b)-v0;if(v>=0&&(v>=1||!even.length)&&calmAfter(b,depth,nodes)){if(v>=1)return k+1;even.push(k+1)}if(!s.reply)break;const r=find(b,-1,s.reply);if(!r)break;b=applyMove(b,r)}return even[0]||0}
export const cutAt=(d,k)=>tally({...d,steps:d.steps.slice(0,k)});
if(import.meta.url==='file://'+process.argv[1]){const fs=await import('node:fs');const D=JSON.parse(fs.readFileSync(new URL('./data/train-raw.json',import.meta.url))),[p,of]=[+process.argv[2],+process.argv[3]];
  const F=new URL('./data/settled.json',import.meta.url),old=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{};[...D.games,...D.open].filter(d=>old[d.pos]===undefined).forEach((d,n)=>{if(n%of===p)console.log(JSON.stringify([d.pos,settle(d)]))})}
