// يكمل كل تمرين بعد حله بأقوى لعب للطرفين، ويقيس شنو يبقى من المكسب. node tools/audit.js <جزء> <من> [ملف]
import {Engine,encode} from '../js/search.js';import {parse,format,legalMoves,applyMove,result,count,key} from '../js/rules.js';
const val=b=>{let v=0;for(const x of b)v+=x===2?3:x===-2?-3:x;return v},men=b=>count(b,1)-count(b,-1);
const find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);
// يلعب التمرين لآخره، وبعدها يكمل. يرجع فرق الحبات بالبداية وعند الحل وبعد ما يهدى الوضع
export function follow(E,it,{root=1500000,ply=250000,len=16}={}){
  let b=parse(it.pos);const v0=val(b),m0=men(b);it.steps.forEach((s,i)=>{b=applyMove(b,find(b,1,s.best));if(i<it.steps.length-1)b=applyMove(b,find(b,-1,s.reply))});
  const v1=val(b),m1=men(b);let s=-1,x=b,low=v1,seen={},hist=[],ln=[],r=result(x,s),score=null,below=false,sag=0,maxSag=0;E.clear();
  for(let i=0;i<len+10&&!r;i++){const L=legalMoves(x,s);if(i>=len&&!L[0].caps.length&&s===-1)break;E.set(x,s,hist.slice(-20));const o=E.think({maxNodes:i?ply:root});if(!i)score=-o.score;const m=L.find(y=>encode(y)===o.code);
    const k=key(x,s);seen[k]=(seen[k]||0)+1;hist.push({b:x,side:s});ln.push(m.path.join('-'));x=applyMove(x,m);s=-s;const v=val(x);if(!legalMoves(x,s)[0]?.caps.length){low=Math.min(low,v);below=v<v1}sag=below?sag+1:0;maxSag=Math.max(maxSag,sag);r=result(x,s,seen)}
  E.set(x,s,[]);const e=r?null:E.think({maxNodes:ply*2}).score*s;
  return{claim:v1-v0,men:m1-m0,end:val(x)-v0,abs:val(x),am:men(x),low:low-v0,sag:maxSag,score:Math.round(score??0),last:e===null?null:Math.round(e),win:r?r.winner:null,ln,fin:format(x)}}
if(import.meta.url==='file://'+process.argv[1]){const {UNITS}=await import(process.argv[4]||'../js/train-data.js');const [p,of]=[+process.argv[2],+process.argv[3]],E=new Engine(20);let n=0;
  for(const u of UNITS)for(let i=0;i<u.items.length;i++)if(n++%of===p)console.log(JSON.stringify({u:u.id,i,pos:u.items[i].pos,...follow(E,u.items[i])}))}
