// كل التفكير هني، بعيد عن الشاشة، عشان ما تعلق
import {Engine} from './search.js';
import {pickMove} from './levels.js';
import {bestLine,judge} from './brain.js';
import {applyMove,legalMoves} from './rules.js';
const eng=new Engine(19);let last='';
self.onmessage=({data:d})=>{
  const post=(o)=>self.postMessage({id:d.id,...o});
  try{
    if(d.game!==last){eng.clear();last=d.game}
    if(d.type==='move')return post({done:1,move:pickMove(eng,d.b,d.side,d.hist,d.level,d.ply)});
    if(d.type==='hint')return post({done:1,...bestLine(eng,d.b,d.side,d.hist,d.plies,d.ms,p=>post({partial:p}))});
    if(d.type==='judge')return post({done:1,...judge(eng,d.b,d.side,d.move,d.hist,d.opt)});
    if(d.type==='eval'){eng.set(d.b,d.side,d.hist);const o=eng.think({time:350,maxNodes:400000});return post({done:1,score:o.score*d.side})}
    if(d.type==='review'){ // أكبر الغلطات
      let b=d.start,s=d.first;const hist=[],out=[];const total=d.moves.filter((_,i)=>((i%2?-1:1)*d.first)===1).length;let k=0;
      d.moves.forEach((m,i)=>{
        if(s===1){k++;if(legalMoves(b,1).length>1){const j=judge(eng,b,1,m,hist,{nodes:60000});if(j.loss>=90)out.push({i,b,m,...j})}post({partial:{k,total}})}
        hist.push({b,side:s});b=applyMove(b,m);s=-s});
      out.sort((a,c)=>c.loss-a.loss);return post({done:1,list:out.slice(0,3).sort((a,c)=>a.i-c.i)});
    }
  }catch(e){post({done:1,error:String(e&&e.stack||e)})}
};
self.postMessage({ready:1});
