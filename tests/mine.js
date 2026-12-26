// تنقيب عن تمارين: أوضاع لها حركة وحدة أقوى بوضوح، مصنفة حسب فكرة الدرس
// node tests/mine.js <ثواني لكل فكرة> <بذرة> فكرة1 فكرة2 ...
import {legalMoves,applyMove,format,count} from '../js/rules.js';
import {Engine,encode,WIN,MATE} from '../js/search.js';
import {scoreAll} from '../js/levels.js';import {mul} from './selfplay.js';
const secs=+process.argv[2],rnd=mul(+process.argv[3]),themes=process.argv.slice(4),E=new Engine(17),R=n=>rnd()*n|0;
const cap=(b,s)=>legalMoves(b,s)[0]?.caps.length||0;
const mir=b=>b; 
// كل طرق أكل حبة بدون شرط الأكثر، ومع السماح بلفة 180 إذا انطلب
function allLines(b,side,allow180=false){const out=[];const D=[[-1,0],[0,-1],[0,1],[1,0]],inn=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
  for(let f=0;f<64;f++){const p=b[f];if(p*side<=0)continue;const K=Math.abs(p)===2;const w=(b,at,n,l)=>{let mo=false;for(const[dr,dc]of D){if(!K&&dr===side)continue;if(!allow180&&l&&dr===-l[0]&&dc===-l[1])continue;let r=(at>>3)+dr,c=(at&7)+dc;if(K)while(inn(r,c)&&!b[r*8+c]){r+=dr;c+=dc}if(!inn(r,c)||b[r*8+c]*side>=0)continue;const v=r*8+c;r+=dr;c+=dc;while(inn(r,c)&&!b[r*8+c]){mo=true;const nb=b.slice();nb[at]=0;nb[v]=0;nb[r*8+c]=p;w(nb,r*8+c,n+1,[dr,dc]);if(!K)break;r+=dr;c+=dc}}if(!mo&&n)out.push({from:f,n})};w(b,f,0,null)}return out}
function usesRemoved(m){for(let i=1;i<m.path.length-1;i++){const a=m.path[i],z=m.path[i+1],d=(a>>3)===(z>>3)?Math.sign(z-a):8*Math.sign(z-a);for(let s=a+d;;s+=d){if(m.caps.slice(0,i).includes(s))return true;if(s===z)break}}return false}
function rand(o){const b=new Int8Array(64);const put=(p,n,lo,hi)=>{let t=0;while(n>0&&t++<200){const q=(lo+R(hi-lo+1))*8+R(8);if(!b[q]){b[q]=p;n--}}};
  put(1,o.w[0]+R(o.w[1]-o.w[0]+1),o.wr?.[0]??2,o.wr?.[1]??6);put(-1,o.b[0]+R(o.b[1]-o.b[0]+1),o.br?.[0]??1,o.br?.[1]??5);if(o.W)put(2,o.W,0,7);if(o.B)put(-2,o.B,0,7);return b}
const quiet=b=>!cap(b,1)&&!cap(b,-1);
const forced=(b,m)=>{const n=applyMove(b,m),r=legalMoves(n,-1);return r[0]?.caps.length?[n,r]:null};
// حركات تحبس الخصم بحركة أو حركتين
const stuck=b=>count(b,-1)>0&&!legalMoves(b,-1).length;
function blockers(b){const ms=legalMoves(b,1);const one=ms.filter(m=>stuck(applyMove(b,m)));if(one.length)return one;
  return ms.filter(m=>{const n=applyMove(b,m),r=legalMoves(n,-1);return r.length<=3&&r.every(x=>{const k=applyMove(n,x);return !x.caps.length&&legalMoves(k,1).some(z=>stuck(applyMove(k,z)))})})}
// نبني وضع الخصم فيه محبوس، وبعدين نرجع حركة أو ثلاث حركات لورا
function blockGen(){const b=new Int8Array(64);const c=rnd()<.7?(rnd()<.5?0:7):1+R(6),r=2+R(3),h=1+R(2);for(let i=0;i<h;i++)b[(r+i)*8+c]=-1;
  for(let t=0;t<14;t++){const m=legalMoves(b,-1);if(!m.length)break;const x=m[R(m.length)];const q=x.caps.length?x.to:x.to;if(b[q])return b;b[q]=1}
  for(let i=0;i<R(3);i++){const q=8*(3+R(4))+R(8);if(!b[q])b[q]=1}
  const undo=(s)=>{const o=[];for(let q=0;q<64;q++)if(b[q]===s)for(const d of[8*s,-1,1]){const p=q+d;if(p<0||p>63||(Math.abs(d)===1&&(p>>3)!==(q>>3))||b[p]||(p>>3)===(s===1?7:0))continue;o.push([q,p])}if(!o.length)return false;const[q,p]=o[R(o.length)];b[q]=0;b[p]=s;return true};
  if(legalMoves(b,-1).length)return b;undo(1);if(rnd()<.6){undo(-1);undo(1)}return b}
const T={
 sac:{o:{w:[4,6],b:[4,6]},pre:b=>quiet(b),ok:(b,m)=>{const f=forced(b,m);if(!f||f[1].length!==1||f[1][0].caps.length!==1)return 0;const z=legalMoves(applyMove(f[0],f[1][0]),1);return z[0]?.caps.length>=3}},
 lure:{o:{w:[3,5],b:[3,5]},pre:b=>quiet(b),ok:(b,m)=>{const f=forced(b,m);if(!f||f[1].length!==1||f[1][0].caps.length!==1)return 0;const z=legalMoves(applyMove(f[0],f[1][0]),1);return z[0]?.caps.length===2&&z[0].caps.includes(f[1][0].to)}},
 maxr:{o:{w:[5,7],b:[4,6]},pre:b=>quiet(b),ok:(b,m)=>{const f=forced(b,m);if(!f||f[1].length!==1||f[1][0].caps.length!==2)return 0;const all=allLines(f[0],-1);if(!all.some(x=>x.n<2))return 0;const z=legalMoves(applyMove(f[0],f[1][0]),1);return z[0]?.caps.length>=3}},
 chain:{o:{w:[3,5],b:[5,7]},pre:b=>cap(b,1)>=2&&legalMoves(b,1).length>=2&&!cap(b,-1),ok:()=>1,gap:120},
 open:{o:{w:[2,4],b:[5,7],W:1},pre:b=>!cap(b,-1),ok:(b,m)=>{if(m.caps.length>=3)return legalMoves(b,1).length>=2&&usesRemoved(m);const f=forced(b,m);if(!f||f[1].length!==1)return 0;const z=legalMoves(applyMove(f[0],f[1][0]),1);return z[0]?.caps.length>=3&&z.every(usesRemoved)},gap:80},
 road:{o:{w:[3,5],b:[3,5],wr:[2,5],br:[1,3]},pre:b=>quiet(b)&&!legalMoves(b,1).some(m=>m.to<8),ok:(b,m)=>{const f=forced(b,m);if(!f||f[1].length>1)return 0;const n=applyMove(f[0],f[1][0]);const z=legalMoves(n,1);return z.some(x=>x.to<8)&&z[0].caps.length<=2}},
 hunt:{o:{w:[4,6],b:[2,4],B:1},pre:b=>quiet(b),ok:(b,m)=>{const f=forced(b,m);if(!f)return 0;return f[1].every(r=>{if(f[0][r.from]!==-2)return false;const z=legalMoves(applyMove(f[0],r),1);return z.length&&z[0].caps.length&&z.every(x=>x.caps.includes(r.to))})},gap:200},
 kfar:{o:{w:[2,4],b:[4,6],W:1},pre:b=>quiet(b),ok:(b,m)=>{const f=forced(b,m);if(!f||f[1].length!==1)return 0;const n=applyMove(f[0],f[1][0]);const z=legalMoves(n,1);return z[0]?.caps.length>=2&&z.every(x=>n[x.from]===2)},gap:150},
 r180:{o:{w:[3,5],b:[1,3],B:1},pre:b=>!cap(b,1)&&count(b,1)>=3,ok:(b,m)=>{const f=forced(b,m);if(!f)return 0;const mx=Math.max(...allLines(f[0],-1,true).map(x=>x.n));if(mx<=f[1][0].caps.length)return 0;return f[1].every(r=>{const z=legalMoves(applyMove(f[0],r),1);return z.length&&z[0].caps.length&&z.some(x=>x.caps.includes(r.to))})},gap:150},
 tempo:{o:{w:[2,4],b:[2,4],wr:[3,6],br:[1,4]},pre:b=>quiet(b),ok:(b,m)=>(m.from>>3)===(m.to>>3)&&!forced(b,m)&&!cap(applyMove(b,m),1),gap:110,pvq:1},
 block:{o:{w:[4,6],b:[1,3],wr:[2,6],br:[2,5]},pre:b=>quiet(b)&&legalMoves(b,-1).length<=4&&blockers(b).length===1,ok:(b,m)=>encode(m)===encode(blockers(b)[0]),gap:1,block:1},
 finish:{o:{w:[0,2],b:[1,3],W:1},pre:b=>quiet(b),ok:()=>1,gap:300,mate:1},
 draw:{o:{w:[2,3],b:[3,4]},pre:b=>!cap(b,-1)||!cap(b,1),ok:()=>1,gap:150,draw:1},
 behind:{o:{w:[3,5],b:[3,5]},pre:b=>!cap(b,1)&&cap(b,-1)===1,ok:(b,m)=>{if(m.caps.length)return 0;return legalMoves(b,-1).every(x=>x.from===x.caps[0]-8&&x.path[1]===m.to)&&!forced(b,m)}},
 beside:{o:{w:[3,5],b:[3,5]},pre:b=>!cap(b,1)&&cap(b,-1)===1,ok:(b,m)=>{if(m.caps.length)return 0;return legalMoves(b,-1).every(x=>(x.from>>3)===(x.caps[0]>>3)&&x.path[1]===m.to)&&!forced(b,m)}},
 edge:{o:{w:[3,5],b:[3,5]},pre:b=>!cap(b,1),ok:(b,m)=>{const c=m.to&7;return(c===0||c===7)&&((m.from>>3)===(m.to>>3))&&!forced(b,m)}},
 home:{o:{w:[4,6],b:[3,5],wr:[4,6],br:[2,5]},pre:b=>quiet(b)&&[...b.slice(48,56)].filter(x=>x===1).length>=2,ok:(b,m)=>(m.from>>3)!==6&&!forced(b,m),gap:190,home:1}
 ,r180b:{o:{w:[1,3],b:[3,6],W:1},pre:b=>{const m=legalMoves(b,1);if(!m[0]?.caps.length||m.length<2||b[m[0].from]!==2)return false;return Math.max(...allLines(b,1,true).map(x=>x.n))>m[0].caps.length},ok:()=>1,gap:120}
 ,kcap:{o:{w:[1,3],b:[2,4],W:1},pre:b=>{const m=legalMoves(b,1);return m[0]?.caps.length>=1&&m.length>=2&&m.every(x=>b[x.from]===2)},ok:()=>1,gap:120}
 ,max4:{o:{w:[2,4],b:[4,6]},pre:b=>{const m=legalMoves(b,1);if(!(m[0]?.caps.length>=2&&m[0].caps.length<=3)||m.length!==1)return false;const a=allLines(b,1);return a.some(x=>x.n<m[0].caps.length&&x.from!==m[0].from)&&a.length>=2},any:1}
 ,cap2:{o:{w:[4,6],b:[4,6]},pre:b=>{const m=legalMoves(b,1);return m.length===1&&m[0].caps.length===1&&allLines(b,1).length===1},any:1}
 ,must3:{o:{w:[4,6],b:[3,5]},pre:b=>{const m=legalMoves(b,1);return m.length===1&&m[0].caps.length===1&&(m[0].from>>3)===(m[0].to>>3)&&allLines(b,1).length===1},any:1}
};
for(const name of themes){const t=T[name],t0=Date.now(),out=[];let tried=0;
  while(Date.now()-t0<secs*1000&&out.length<40){const b=t.block?blockGen():rand(t.o);tried++;if(count(b,1)<1||count(b,-1)<1)continue;if((name!=='draw')&&count(b,1)===1&&count(b,-1)===1)continue;if(!t.pre(b))continue;const ms=legalMoves(b,1);if(t.any){if(rnd()<.03)out.push({theme:name,pos:format(b),best:ms[0].path,gap:0,score:0,n:count(b,1)+count(b,-1),line:[ms[0].path.join('-')+'x'+ms[0].caps.length]});continue}if(ms.length<3&&!['chain','open','r180b','kcap'].includes(name))continue;if(ms.length<2)continue;
    const cand=ms.filter(m=>t.ok(b,m)).map(encode);if(!cand.length)continue;
    if(ms.length>1){const q=scoreAll(E,b,1,[],3).sort((x,y)=>y.s-x.s);if(!t.block&&!t.mate&&!t.draw&&!cand.includes(encode(q[0].m)))continue;if(!t.draw&&!t.block&&q[0].s-q[1].s<(t.gap||120)*.5)continue}
    E.clear();const sc=scoreAll(E,b,1,[],7).sort((x,y)=>y.s-x.s);if(!cand.includes(encode(sc[0].m))||sc[0].s-sc[1].s<(t.gap||120))continue;
    if(t.draw&&!(sc[0].s===0&&sc[1].s<-150))continue;
    E.set(b,1);const o=E.think({maxDepth:11,maxNodes:400000});const best=legalMoves(b,1).find(m=>encode(m)===o.code);if(best!==undefined&&encode(best)!==encode(sc[0].m))continue;
    if(!t.draw&&o.score<-60&&!['behind','beside','edge','home','tempo'].includes(name))continue;
    // تتبع الخط
    let x=b,s=1;const line=[];for(const c of o.pv){const m=legalMoves(x,s).find(m=>encode(m)===c);if(!m)break;line.push(m);x=applyMove(x,m);s=-s}
    if(t.pvq&&line.slice(0,3).some(m=>m.caps.length))continue;
    if((t.block||t.mate)&&o.score<WIN)continue;
    if(t.block){let g=0;while(g++<9&&legalMoves(x,s).length){E.set(x,s);const p=E.think({maxDepth:9,maxNodes:60000});const m=legalMoves(x,s).find(m=>encode(m)===p.code);line.push(m);x=applyMove(x,m);s=-s}if(!(s===-1&&count(x,-1)>0&&!legalMoves(x,-1).length))continue}
    if(t.home){const bad=sc.filter(y=>(y.m.from>>3)===6&&y.s<sc[0].s-90);if(bad.length<2)continue}
    out.push({theme:name,pos:format(b),best:sc[0].m.path,gap:sc[0].s-sc[1].s,score:o.score,n:count(b,1)+count(b,-1),line:line.slice(0,7).map(m=>m.path.join('-')+(m.caps.length?'x'+m.caps.length:''))})}
  console.log(JSON.stringify({theme:name,tried,found:out.length,items:out.sort((a,b)=>a.n-b.n)}))}
