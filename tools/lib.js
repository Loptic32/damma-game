// أدوات مشتركة لاستخراج التمارين
import {encode,WIN} from '../js/search.js';import {scoreAll} from '../js/levels.js';
import {format,legalMoves,applyMove,promotes,result} from '../js/rules.js';
export const flip=b=>Int8Array.from(b,(_,i)=>-b[63-i]||0);
export const makeTools=E=>{
const code=m=>m.path.join('-');
// حركات آمنة: ما تخسر حبة بالرد المباشر
function safe(b,s){let n=0;for(const m of legalMoves(b,s)){if(m.caps.length)return 99;const x=applyMove(b,m),r=legalMoves(x,-s);if(!r[0]?.caps.length)n++}return n}
function deep(b,hist,nodes){E.set(b,1,hist);return E.think({maxNodes:nodes})}
// الحركات المقبولة بكل خطوة من خطواتي على طول الخط
function steps(b0,first,minGap=85,maxOk=2){let b=b0,out=[],me=0,he=0,cr=false,score=null;for(let k=0;k<5;k++){const L=legalMoves(b,1);let sc;if(L.length===1){sc=[{m:L[0],s:0}]}else{sc=scoreAll(E,b,1,[],k?8:9).sort((x,y)=>y.s-x.s)}
    const o=deep(b,[],k?120000:350000);const best=L.find(m=>encode(m)===o.code);const bs=sc.find(x=>encode(x.m)===o.code).s;if(k===0){score=o.score;if(first&&encode(best)!==first)return null}
    const lim=Math.abs(o.score)>WIN?900:38;const ok=sc.filter(x=>x.s>=Math.max(sc[0].s,bs)-lim).map(x=>code(x.m));if(!ok.includes(code(best)))ok.unshift(code(best));const rest=sc.filter(x=>!ok.includes(code(x.m)));const gap=rest.length?bs-rest[0].s:0;
    if(k===0&&(ok.length>maxOk||gap<minGap))return null;
    const st={ok,best:code(best),gap:Math.round(gap)};me+=best.caps.length;cr=cr||promotes(b,best);b=applyMove(b,best);out.push(st);const r=result(b,-1);if(r)return{steps:out,me,he,cr,win:r.winner===1,score};
    E.set(b,-1,[]);const q=E.think({maxNodes:120000});const rm=legalMoves(b,-1).find(m=>encode(m)===q.code);st.reply=code(rm);const cap=rm.caps.length;he+=cap;b=applyMove(b,rm);if(result(b,1))return{steps:out,me,he,cr,score};
    const nx=legalMoves(b,1);const more=nx[0].caps.length||cap; if(!more&&(k>0||!cap))break}
  return{steps:out,me,he,cr,score}}
return{code,safe,deep,steps}};
