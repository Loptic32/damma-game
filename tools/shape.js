// شكل التمرين: كم أكلت وكم أكل، ووين تنتهي الضربة
import {parse,legalMoves,applyMove,result,promotes} from '../js/rules.js';const find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);
// نحسب المأكول لآخر حركة لي بس
export function tally(d){let b=parse(d.pos),me=0,he=0,cr=false;d.steps.forEach((s,i)=>{const m=find(b,1,s.best);me+=m.caps.length;cr=cr||promotes(b,m);b=applyMove(b,m);if(i<d.steps.length-1){const r=find(b,-1,s.reply);he+=r.caps.length;b=applyMove(b,r)}});return{...d,me,he,cr,win:!!result(b,-1)&&result(b,-1).winner===1}}
// نقص الخطوات اللي بعد ما تخلص الضربة
export function trim(d){let b=parse(d.pos),bal=0,best=0,cut=1,crown=false;d.steps.forEach((s,i)=>{const m=find(b,1,s.best);bal+=m.caps.length;if(promotes(b,m)&&!crown){crown=true;bal+=2}b=applyMove(b,m);if(bal>best){best=bal;cut=i+1}if(s.reply){const r=find(b,-1,s.reply);if(r){bal-=r.caps.length;b=applyMove(b,r)}}});return tally({...d,steps:d.steps.slice(0,cut)})}
