// يقيس خطط البداية: كل خطة تنلعب عشرات المرات ضد المحرك نفسه، ونحسب النتيجة
// node tools/openings.js <مباريات> <بذرة> [خطط]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {parse,START,legalMoves,applyMove,result,key} from '../js/rules.js';import {mul} from '../tests/selfplay.js';
export const nm=i=>'abcdefgh'[i&7]+(8-(i>>3));export const sq=s=>(8-+s[1])*8+'abcdefgh'.indexOf(s[0]);
export const PLANS={ // للاعب اللي تحت
 free:[],edges:['a3a4','h3h4','a2a3','h2h3'],twoSlides:['b3b4','b4a4','g3g4','g4h4'],slide:['b3b4','b4a4','c3b3','d3c3'],wall:['c3c4','d3d4','e3e4','f3f4'],center:['d3d4','e3e4','d2d3','e2e3'],columns:['b3b4','g3g4','b2b3','g2g3'],spear:['a3a4','a2a3','a4a5','b3a4']};
function game(E,plan,me,rnd,nodes){let b=parse(START),s=1,k=0;const h=[],seen={};let used=0;for(let i=0;i<220;i++){const q=key(b,s);seen[q]=(seen[q]||0)+1;const r=result(b,s,seen);if(r)return{r:r.winner*me,used};const L=legalMoves(b,s);let m=null;
   if(s===me&&k<plan.length&&!L[0].caps.length){while(k<plan.length&&!m){let[f,t]=[sq(plan[k].slice(0,2)),sq(plan[k].slice(2))];if(me===-1){f=(7-(f>>3))*8+(f&7);t=(7-(t>>3))*8+(t&7)}k++;m=L.find(x=>x.from===f&&x.to===t)}
     if(m){const sc=scoreAll(E,b,s,[],5),bs=Math.max(...sc.map(x=>x.s)),v=sc.find(x=>encode(x.m)===encode(m)).s;if(bs-v>45)m=null;else used++}}
   if(!m){if(i<8&&L.length>1){const sc=scoreAll(E,b,s,[],4);let bs=-1e9;for(const x of sc){const v=x.s+(rnd()+rnd()-1)*26;if(v>bs){bs=v;m=x.m}}}else{E.set(b,s,h.slice(-40));const o=E.think({maxNodes:nodes});m=L.find(x=>encode(x)===o.code)}}
   h.push({b,side:s});b=applyMove(b,m);s=-s}return{r:0,used}}
if(!isMainThread){const{plans,games,seed,me}=workerData;const E=new Engine(17);for(const p of plans){const rnd=mul(seed+p.length*97);let w=0,d=0,l=0,u=0;for(let g=0;g<games;g++){E.clear();const x=game(E,PLANS[p],me,rnd,4000);u+=x.used;x.r>0?w++:x.r<0?l++:d++}parentPort.postMessage({p,me,w,d,l,u:u/games})}}
else if(process.argv[1].endsWith('openings.js')){const games=+process.argv[2]||40,seed=+process.argv[3]||1,P=process.argv[4]?process.argv[4].split(','):Object.keys(PLANS),me=+process.argv[5]||1;const R=[];await Promise.all([0,1,2,3].map(i=>new Promise(ok=>{const w=new Worker(new URL(import.meta.url),{workerData:{plans:P.filter((_,k)=>k%4===i),games,seed,me}});w.on('message',m=>R.push(m));w.on('exit',ok)})));
 R.sort((a,b)=>(b.w+b.d/2)-(a.w+a.d/2));for(const x of R)console.log(x.me===1?'أول':'ثاني',x.p.padEnd(9),`فوز ${x.w} تعادل ${x.d} خسارة ${x.l}  ${(100*(x.w+x.d/2)/(x.w+x.d+x.l)).toFixed(0)}%  حركات الخطة ${x.u.toFixed(1)}`)}
