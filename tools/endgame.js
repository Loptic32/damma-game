// حل كامل لنهايات ٣ حبات (٢ ضد ١) بالرجوع من النهاية. node tools/endgame.js KKvK
// النتيجة لكل وضع: فوز أو خسارة وعدد النقلات، والباقي تعادل
import {Engine,TO100} from '../js/search.js';import {legalMoves,applyMove,result,count} from '../js/rules.js';
const [sig]=process.argv.slice(2);const [W,B]=sig.split('v');const T={K:2,M:1};const types=[...W].map(c=>T[c]).concat([...B].map(c=>-T[c])),n=types.length;
if(n!==3)throw Error('3 فقط');
const TO64=new Int8Array(100).fill(-1);TO100.forEach((s,i)=>TO64[s]=i);
const E=new Engine(8);const b=new Int8Array(64);
const key=t=>t.join();const tabs=new Map(); // كل تشكيلة مادية: جدول
const N=64*64*64;
// التشكيلات اللي ممكن نوصلها بالترقية
const classes=new Set();const addC=t=>{const k=key(t);if(classes.has(k))return;classes.add(k);t.forEach((x,i)=>{if(Math.abs(x)===1){const u=t.slice();u[i]=2*Math.sign(x);addC(norm(u))}})};
const norm=t=>[...t.filter(x=>x>0).sort((a,b)=>b-a),...t.filter(x=>x<0).sort((a,b)=>a-b)];
addC(norm(types));
for(const k of classes)tabs.set(k,[new Int16Array(N),new Int16Array(N)]); // 0 تعادل/مجهول، موجب فوز لصاحب الدور، سالب خسارة
const legal=(t,p)=>{for(let i=0;i<3;i++){for(let j=0;j<i;j++)if(p[i]===p[j])return false;const r=p[i]>>3;if(t[i]===1&&(r===0||r===7))return false;if(t[i]===-1&&(r===7||r===0))return false}return true};
const look=(side)=>{ // الوضع الحالي بالمحرك
  const P=[],Q=[];for(let i=0;i<64;i++){const v=E.b[TO100[i]];if(v>0)P.push([v,i]);else if(v<0)Q.push([v,i])}
  P.sort((a,b)=>b[0]-a[0]);Q.sort((a,b)=>a[0]-b[0]);const L=[...P,...Q];const tb=tabs.get(L.map(x=>x[0]).join());return tb[side===1?0:1][L[0][1]*4096+L[1][1]*64+L[2][1]]};
function solve(t,p,side,pass){b.fill(0);for(let i=0;i<3;i++)b[p[i]]=t[i];E.set(b,side);let n=E.genCaps(0);if(!n)n=E.genQuiet(0);if(!n)return-1; // محبوس: خسارة
  let best=-1e9,un=false;for(let k=0;k<n;k++){const pc=E.make(0,k);let v;
    if(!E.cw||!E.cb)v=1;else if(E.cw===1&&E.cb===1){v=E.genCaps(1)?-2:0}else{const x=look(-side);v=x===0?0:x>0?-(x+1):-(x-1)}
    // v: موجب = فوز لي بعد v، سالب = خسارة
    E.unmake(0,k,pc);
    const sc=v>0?10000-v:v<0?-10000-v:0;if(sc>best){best=sc}if(v===0)un=true}
  if(best>0)return 10000-best;if(best<0&&!un)return -(10000+best);return 0}
// === عينات للتمارين: حركة وحدة بس تفوز، أو بداية تدريب ===
let sd=+process.argv[3]||5;const rnd=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const CH={0:'.',1:'w',2:'W','-1':'b','-2':'B'},fmt=x=>Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>CH[x[r*8+c]]).join('')).join(' ');
// قيمة كل حركة من الوضع: موجب فوز لصاحب الدور بعد كم نقلة
function moves(x,side){const L=legalMoves(x,side);return L.map(m=>{const y=applyMove(x,m),r=result(y,-side);let v;if(r)v=r.winner===0?0:r.winner===side?1:-1;else{E.set(y,-side);const w=count(y,1)===1&&count(y,-1)===1?(legalMoves(y,-side)[0].caps.length?1:0):look(-side);v=w===0?0:w>0?-(w+1):-(w-1)}return{m,v}})}
function lineFrom(x){const steps=[];for(let k=0;k<30;k++){const A=moves(x,1),win=A.filter(a=>a.v>0).sort((a,b)=>a.v-b.v);if(!win.length)return null;const st={ok:win.map(a=>a.m.path.join('-')),best:win[0].m.path.join('-'),all:A.length};steps.push(st);x=applyMove(x,win[0].m);if(result(x,-1))return steps;const B=moves(x,-1).sort((a,b)=>(a.v===0?-1:0)-(b.v===0?-1:0)||a.v-b.v);const rp=B.reduce((p,q)=>q.v>0?q:q.v===0?q:(!p||p.v<0&&q.v<p.v)?q:p,null);st.reply=rp.m.path.join('-');x=applyMove(x,rp.m);const r=result(x,1);if(r)return r.winner===1?steps:null}return null}
function samples(t,name){const[tw]=tabs.get(t.join()),out=[],drill=[];let tries=0;while(tries++<900000&&(out.length<60||drill.length<40)){const p=[0,1,2].map(()=>rnd()*64|0);if(!legal(t,p))continue;const v=tw[p[0]*4096+p[1]*64+p[2]];if(v<=0)continue;const x=new Int8Array(64);p.forEach((q,i)=>x[q]=t[i]);
   if(v>=9&&drill.length<40&&!legalMoves(x,1)[0].caps.length){drill.push({pos:fmt(x),dtw:v})}
   if(v>=3&&v<=13&&out.length<60&&!legalMoves(x,1)[0].caps.length){const A=moves(x,1);if(A.length>=5&&A.filter(a=>a.v>0).length===1){const st=lineFrom(x);if(st)out.push({pos:fmt(x),dtw:v,steps:st})}}}
  console.log(JSON.stringify({name,items:out,drill}))}
const t0=Date.now();const order=[...classes].sort((a,b)=>b.split(',').filter(x=>Math.abs(x)===2).length-a.split(',').filter(x=>Math.abs(x)===2).length);
for(const k of order){const t=k.split(',').map(Number),[tw,tb]=tabs.get(k);let ch=1,pass=0;while(ch&&pass<60){ch=0;pass++;
    for(let i=0;i<N;i++){const p=[i>>12,i>>6&63,i&63];if(!legal(t,p))continue;if(!tw[i]){const v=solve(t,p,1);if(v&&Math.abs(v)<=pass+1){tw[i]=v;ch++}}if(!tb[i]){const v=solve(t,p,-1);if(v&&Math.abs(v)<=pass+1){tb[i]=v;ch++}}}
    if(!ch&&pass<4)ch=1}
  const st=[0,0,0],sb=[0,0,0];let mx=0;for(let i=0;i<N;i++){const p=[i>>12,i>>6&63,i&63];if(!legal(t,p))continue;const f=(v,s)=>s[v>0?0:v<0?2:1]++;f(tw[i],st);f(tb[i],sb);mx=Math.max(mx,Math.abs(tw[i]))}
  if(process.argv[3]){if(k===norm(types).join())samples(t,sig);continue}
  const pc=s=>{const n=s[0]+s[1]+s[2];return s.map(x=>(100*x/n).toFixed(1)+'%').join(' / ')};console.log(k,'الأبيض له الدور: فوز/تعادل/خسارة',pc(st),'| الثاني:',pc(sb),'أطول فوز',mx,'جولات',pass,((Date.now()-t0)/1000|0)+'ث')}
