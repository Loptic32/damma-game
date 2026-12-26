// عمليات التحليل فوق المحرك. يستعملها العامل بالخلفية، والاختبارات
import {legalMoves,applyMove,result,key} from './rules.js';
import {encode} from './search.js';
export function decodeLine(b,side,codes){const out=[];for(const c of codes){const m=legalMoves(b,side).find(m=>encode(m)===c);if(!m)break;out.push(m);b=applyMove(b,m);side=-side}return out}
const now=()=>performance.now();
// أحسن خط من عدد معين من النقلات. كل نقلة محسوبة بأقوى مستوى، والوقت الكلي محدود
export function bestLine(eng,b,side,hist,plies,ms,onPartial,nodes=1e12){
  const t0=now(),line=[];let cb=b,cs=side,h=[...hist],score=0,seen={};
  for(const x of h)seen[key(x.b,x.side)]=(seen[key(x.b,x.side)]||0)+1;
  for(let i=0;i<plies;i++){
    if(i&&result(cb,cs,seen))break;
    const left=ms-(now()-t0),share=i===0?ms*.55:Math.max(60,left/(plies-i));
    eng.set(cb,cs,h);
    const o=eng.think({time:share,maxNodes:i===0?nodes:nodes/4,onIter:r=>{if(i===0&&onPartial&&r.depth>=5){onPartial({line:decodeLine(cb,cs,r.pv).slice(0,plies),score:r.score,depth:r.depth})}}});
    const ms1=legalMoves(cb,cs),m=ms1.find(m=>encode(m)===o.code)||ms1[0];
    if(!i)score=o.score;line.push(m);h=[...h,{b:cb,side:cs}];seen[key(cb,cs)]=(seen[key(cb,cs)]||0)+1;cb=applyMove(cb,m);cs=-cs;
    if(onPartial&&i)onPartial({line:line.slice(),score,depth:0});
  }
  return{line,score};
}
// مقارنة حركة بأحسن حركة
export function judge(eng,b,side,m,hist,{nodes=120000,time=0}={}){
  eng.set(b,side,hist);const o=eng.think({maxNodes:nodes,time});const bl=decodeLine(b,side,o.pv);const best=bl[0]||legalMoves(b,side)[0];
  if(encode(best)===encode(m))return{best,bestLine:bl.slice(1),bestScore:o.score,score:o.score,line:bl.slice(1),loss:0};
  const nb=applyMove(b,m);eng.set(nb,-side,[...hist,{b,side}]);
  const r=result(nb,-side);if(r){const s=r.winner===0?0:r.winner===side?30000:-30000;return{best,bestLine:bl.slice(1),bestScore:o.score,score:s,line:[],loss:Math.max(0,o.score-s)}}
  const p=eng.think({maxNodes:nodes,time});
  return{best,bestLine:bl.slice(1),bestScore:o.score,score:-p.score,line:decodeLine(nb,-side,p.pv),loss:Math.max(0,o.score+p.score)};
}
