// يفحص كل درس وتمرين بالمحرك من جديد. node tests/lessons.test.js [جزء] [من كم جزء]
import {LESSONS} from '../js/lessons-data.js';import {parse,legalMoves,applyMove,result,count,captureOptions} from '../js/rules.js';
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';
const part=+process.argv[2]||0,of=+process.argv[3]||1,E=new Engine(18),code=m=>m.path.join('-');let n=0,bad=0;const err=(l,i,m)=>{bad++;console.log(`✗ درس ${l.id} تمرين ${i}: ${m}`)};
if(!part&&(LESSONS.length!==22||new Set(LESSONS.map(l=>l.id)).size!==22))err({id:0},0,'عدد الدروس');
LESSONS.forEach((l,li)=>{if(li%of!==part)return;
  for(const s of l.slides||[]){const b=parse(s.pos);for(const[p,w]of s.ar||[]){if(!legalMoves(b,w).some(m=>code(m)===p.join('-')))err(l,'شرح','سهم مو قانوني '+p)}}
  if(new Set(l.items.map(i=>i.pos)).size!==l.items.length)err(l,0,'تمرين مكرر');if(l.items.length<4)err(l,0,'تمارين قليلة');
  l.items.forEach((it,i)=>{n++;const b=parse(it.pos),ms=legalMoves(b,1);
    if(l.kind==='star'){const q=[b],seen=new Set();let ok=false;while(q.length&&!ok){const x=q.pop();if(x[it.star]>0)ok=true;const k=x.join();if(seen.has(k))continue;seen.add(k);const L=legalMoves(x,1);if(L[0]?.caps.length){err(l,i,'فيه أكل بدرس الحركة');break}for(const m of L)q.push(applyMove(x,m))}if(!ok)err(l,i,'ما توصل النجمة');return}
    if(!it.ok.every(c=>ms.some(m=>code(m)===c)))err(l,i,'حل مو قانوني');
    let x=b,s=1;for(const c of it.line){const m=legalMoves(x,s).find(m=>code(m)===c);if(!m){err(l,i,'خط مو قانوني '+c);break}x=applyMove(x,m);s=-s}
    if(l.kind==='any'||l.kind==='loose'){if(it.ok.length!==ms.length)err(l,i,'حلول ناقصة');if(!ms[0].caps.length)err(l,i,'ما فيه أكل');if(l.kind==='loose'&&!captureOptions(b,1).some(m=>m.caps.length<ms[0].caps.length))err(l,i,'ما فيه طريق أقصر');return}
    E.clear();const sc=scoreAll(E,b,1,[],9),good=sc.filter(y=>it.ok.includes(code(y.m))),rest=sc.filter(y=>!it.ok.includes(code(y.m)));
    const lo=Math.min(...good.map(y=>y.s)),hi=Math.max(...rest.map(y=>y.s));
    if(l.kind==='block'){let y=applyMove(b,good[0].m);if(good[0].s<29000)err(l,i,'ما يحبس');if(!(count(x,-1)>0&&!legalMoves(x,-1).length))err(l,i,'الخط ما ينتهي بالحبس')}
    else if(l.kind==='draw'){if(lo<0||hi>-100)err(l,i,`تعادل ${lo} ${hi}`)}
    else if(lo-hi<50)err(l,i,`الحل مو واضح ${lo} ${hi}`);
    E.clear();E.set(b,1);const o=E.think({maxDepth:14,maxNodes:700000});if(l.kind!=='block'&&!sc.some(y=>it.ok.includes(code(y.m))&&encode(y.m)===o.code))err(l,i,'التفكير الأعمق اختار غيره');
  })});
console.log(`جزء ${part}: ${n} تمرين، ${bad} مشكلة`);if(bad)process.exitCode=1;
