// المستويات العشرة. الأول يغلط وايد، والعاشر يفكر بأقصى قوة
import {legalMoves,applyMove} from './rules.js';
import {encode} from './search.js';
export const LEVELS=[null,
 {name:'مبتدئ',depth:1,noise:260,rand:.35},
 {name:'يتعلم',depth:1,noise:120,rand:.15},
 {name:'عادي',depth:1,noise:50,rand:.05},
 {name:'زين',depth:2,noise:50,rand:.02},
 {name:'شاطر',depth:3,noise:25,rand:0},
 {name:'قوي',nodes:1500},
 {name:'محترف',nodes:6000},
 {name:'خبير',nodes:25000},
 {name:'أستاذ',nodes:100000},
 {name:'بطل',nodes:1000000,time:6000}];
// درجات كل الحركات بعمق ثابت (من وجهة نظر اللي عليه الدور)
export function scoreAll(eng,b,side,hist,depth){
  const ms=legalMoves(b,side);
  return ms.map(m=>{const nb=applyMove(b,m);eng.set(nb,-side,[...hist,{b,side}]);
    if(depth<=1){eng.nodes=0;eng.canStop=false;eng.rootDepth=1;return{m,s:-eng.search(0,-30000,30000,1)}}
    const o=eng.think({maxDepth:depth-1});return{m,s:o?-o.score:29000}});
}
export function pickMove(eng,b,side,hist,level,ply,rnd=Math.random){
  const L=LEVELS[level],ms=legalMoves(b,side);
  if(ms.length===1)return ms[0];
  if(L.rand&&rnd()<L.rand)return ms[rnd()*ms.length|0];
  if(L.depth||ply<6){
    const depth=L.depth||6,noise=L.depth?L.noise:9;
    const g=()=>(rnd()+rnd()+rnd()-1.5)*1.15*noise;
    let best=null,bs=-1e9;for(const x of scoreAll(eng,b,side,hist,depth)){const v=x.s+g();if(v>bs){bs=v;best=x.m}}
    return best;
  }
  eng.set(b,side,hist);
  const o=eng.think({maxNodes:L.nodes,time:L.time||0});
  return ms.find(m=>encode(m)===o.code)||ms[0];
}
