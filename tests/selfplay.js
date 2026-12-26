// أداة: مباريات بين إعدادين للمحرك. تستعمل لضبط التقييم
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {Engine,DEFAULT_W,encode} from '../js/search.js';
import {parse,START,legalMoves,applyMove,result,key,count} from '../js/rules.js';
export const mul=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export function opening(rnd,plies=6){for(;;){let b=parse(START),side=1,ok=true;for(let i=0;i<plies;i++){const ms=legalMoves(b,side);if(ms[0].caps.length){ok=false;break}b=applyMove(b,ms[rnd()*ms.length|0]);side=-side}
  if(ok&&!legalMoves(b,1)[0].caps.length&&!legalMoves(b,-1)[0].caps.length&&count(b,1)===count(b,-1))return{b,side}}}
export function game(pick,start,maxPly=300){let{b,side}=start;const seen={},hist=[];for(let i=0;i<maxPly;i++){const k=key(b,side);seen[k]=(seen[k]||0)+1;const r=result(b,side,seen);if(r)return{...r,plies:i};const m=pick(b,side,hist,i);hist.push({b,side});b=applyMove(b,m);side=-side}return{winner:0,why:'long',plies:maxPly}}
if(!isMainThread&&workerData.A){const{A,B,games,seed,nodes}=workerData;const rnd=mul(seed),ea=new Engine(17,A),eb=new Engine(17,B);let w=0,d=0,l=0;
  for(let g=0;g<games;g++){const st=opening(rnd);for(const sA of[1,-1]){ea.clear();eb.clear();const r=game((b,side,hist)=>{const e=side===sA?ea:eb;e.set(b,side,hist.slice(-40));const o=e.think({maxNodes:nodes});return legalMoves(b,side).find(m=>encode(m)===o.code)},st);if(r.winner===sA)w++;else if(r.winner)l++;else d++}}
  parentPort.postMessage([w,d,l])}
export async function match(A,B,{games=24,nodes=4000,threads=4,seed=1}={}){const rs=await Promise.all(Array.from({length:threads},(_,i)=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{A,B,games,nodes,seed:seed*1000+i}});w.on('message',ok);w.on('error',no)})));const[w,d,l]=rs.reduce((a,r)=>a.map((x,i)=>x+r[i]),[0,0,0]);const n=w+d+l,s=(w+d/2)/n;return{w,d,l,score:s,elo:Math.round(-400*Math.log10(1/Math.min(.999,Math.max(.001,s))-1)),err:Math.round(400/Math.log(10)*Math.sqrt(1/n)/Math.max(.05,s*(1-s))*Math.sqrt(s*(1-s)))}}
