// الفحص الأخير لكل تمرين مختار: يكمل اللعب ١٦ حركة وأكثر بتحليل أعمق، ويحفظ النتيجة والتكملة بـ data/after.json
// اللي ما يبقى مكسبه أو ما يوقف بوضع هادي ينكتب بـ data/skip.txt.  node tools/after.js
import fs from 'node:fs';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';import {Engine} from '../js/search.js';
import {parse,legalMoves,applyMove,result,count} from '../js/rules.js';import {follow} from './audit.js';import {calmAfter,worth} from './settle.js';
export const akey=it=>it.pos+'|'+it.steps.length;const find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c),HOLD=['p4','h4'];
// يوقف بوضع هادي. والحلول الثانية (ok) تنقسم: اللي توقف بوضع هادي وبنفس القوة تنحسب حل، والقوية اللي تفتح طريق ثاني also، والضعيفة تنشال
function check(E,u,it){let b=parse(it.pos);const v0=worth(b),alt=[];it.steps.forEach((s,k)=>{for(const c of s.ok)if(c!==s.best)alt.push([k,c,b]);b=applyMove(b,find(b,1,s.best));if(k<it.steps.length-1)b=applyMove(b,find(b,-1,s.reply))});const v=worth(b);
  if(!it.exact&&!result(b,-1)&&!calmAfter(b,11,2500000))return{why:'يوقف والخصم يقدر ياخذ',af:null,ln:[],claim:0,end:0};
  const r=follow(E,it,{root:2500000,ply:350000}),win=r.win===1||r.win===null&&r.last>20000;let why='';
  if(HOLD.includes(u)?!(win||(r.win===0||r.last>=-60)&&r.end>=0):!(win||r.win===null&&r.end>=r.claim&&r.last>=100&&r.score>=60))why=`ما يبقى: ${r.claim}>${r.end} (${r.last}، ${r.win})`;
  if(!why&&!it.exact&&r.sag>4)why=`ينزل العدد ${r.sag} حركات`;
  const also=[],drop=[];if(!why&&!it.exact){const ev=(b,c)=>{const x=applyMove(b,find(b,1,c)),z=result(x,-1);if(z)return z.winner*30000;E.set(x,-1,[]);return-E.think({maxNodes:700000}).score};for(const [k,c,p] of alt){const B=ev(p,it.steps[k].best),a=ev(p,c),x=applyMove(p,find(p,1,c));if(a<B-150&&a<900)drop.push([k,c]);else if(a<B-60&&a<900||!result(x,-1)&&(worth(x)<v||!calmAfter(x,9,700000)))also.push([k,c])}}
  // التكملة اللي تنعرض: توقف بوضع هادي نتيجته نفس النهاية
  let x=b,s=-1,cut=r.ln.length;for(let i=0;i<r.ln.length;i++){x=applyMove(x,find(x,s,r.ln[i]));s=-s;if(i>=5&&count(x,1)-count(x,-1)===r.am&&worth(x)-v0===r.end&&(result(x,s)||!legalMoves(x,s)[0].caps.length)){cut=i+1;break}}
  return{why,also,drop,af:{n:r.ln.length,m:r.am,s:r.last??(r.win===0?0:30000*r.win),...(win?{w:1}:{})},ln:r.ln.slice(0,cut),claim:r.claim,end:r.end}}
if(!isMainThread){const E=new Engine(20);parentPort.on('message',j=>{if(!j)return process.exit(0);parentPort.postMessage({k:j.k,u:j.u,i:j.i,pos:j.it.pos,...check(E,j.u,j.it)})})}
else if(import.meta.url==='file://'+process.argv[1]){const {UNITS}=await import('../js/train-data.js');const F=new URL('./data/after.json',import.meta.url),A=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{};
  const Q=UNITS.flatMap(u=>u.items.map((it,i)=>({k:akey(it),u:u.id,i,it}))).filter(j=>!A[j.k]);const bad=[];console.log('للفحص',Q.length);let left=Q.length;
  await Promise.all(Array.from({length:Math.min(4,Q.length)},()=>new Promise(ok=>{const w=new Worker(new URL(import.meta.url));const nx=()=>{const j=Q.shift();if(j)w.postMessage(j);else{w.postMessage(null);ok()}};w.on('message',r=>{left--;A[r.k]={af:r.af,ln:r.ln,claim:r.claim,end:r.end,...(r.also?.length?{also:r.also}:{}),...(r.drop?.length?{drop:r.drop}:{})};if(left%8===0)fs.writeFileSync(F,JSON.stringify(A));if(r.why){bad.push(r.pos);console.log('✗',r.u,r.i+1,r.why)}nx()});nx()})));
  fs.writeFileSync(F,JSON.stringify(A));if(bad.length)fs.appendFileSync(new URL('./data/skip.txt',import.meta.url),bad.join('\n')+'\n');console.log('ينشال',bad.length);process.exitCode=bad.length?2:0}
