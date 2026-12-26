// قوانين الداما الخليجية (التركية)
// اللوحة: 64 خانة، الصف 0 فوق. 1 حبة، 2 شيخ للاعب اللي تحت. السالب للاعب اللي فوق.
export const START='........ bbbbbbbb bbbbbbbb ........ ........ wwwwwwww wwwwwwww ........';
const MAP={'.':0,w:1,W:2,b:-1,B:-2};
const CH={0:'.',1:'w',2:'W','-1':'b','-2':'B'};
const DIRS=[[-1,0],[0,-1],[0,1],[1,0]];
export const parse=s=>{const b=new Int8Array(64);s.trim().split(/\s+/).forEach((l,r)=>[...l].forEach((ch,c)=>{b[r*8+c]=MAP[ch]}));return b};
export const format=b=>Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>CH[b[r*8+c]]).join('')).join(' ');
export const count=(b,side)=>{let n=0;for(let i=0;i<64;i++)if(b[i]*side>0)n++;return n};
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
// الحبة: قدام ويمين ويسار بس. الشيخ: الأربع اتجاهات
const dirsFor=(p)=>Math.abs(p)===2?DIRS:DIRS.filter(([dr])=>dr!==Math.sign(p));

// كل طرق الأكل الكاملة لحبة وحدة. الحبة المأكولة تنشال فورا.
function captureLines(b,from){
  const p=b[from],king=Math.abs(p)===2,foe=-Math.sign(p),dirs=dirsFor(p),out=[];
  const walk=(at,path,caps,last)=>{
    let more=false;const r=at>>3,c=at&7;
    for(const [dr,dc] of dirs){
      if(last&&dr===-last[0]&&dc===-last[1])continue; // ما يلف 180 درجة بين أكلتين
      let rr=r+dr,cc=c+dc;
      if(king)while(inside(rr,cc)&&b[rr*8+cc]===0){rr+=dr;cc+=dc}
      if(!inside(rr,cc)||Math.sign(b[rr*8+cc])!==foe)continue;
      const victim=rr*8+cc,kept=b[victim];
      rr+=dr;cc+=dc;
      while(inside(rr,cc)&&b[rr*8+cc]===0){
        const to=rr*8+cc;more=true;
        b[at]=0;b[victim]=0;b[to]=p;
        walk(to,[...path,to],[...caps,victim],[dr,dc]);
        b[to]=0;b[victim]=kept;b[at]=p;
        if(!king)break;
        rr+=dr;cc+=dc;
      }
    }
    if(!more&&caps.length)out.push({from,to:at,path,caps});
  };
  walk(from,[from],[],null);
  return out;
}
// كل طرق الأكل بدون شرط الأكثر (للشرح بالدروس)
export function captureOptions(b,side){const o=[];for(let i=0;i<64;i++)if(b[i]*side>0)o.push(...captureLines(b,i));return o}
export function legalMoves(b,side){
  let caps=[];
  for(let i=0;i<64;i++)if(b[i]*side>0)caps.push(...captureLines(b,i));
  if(caps.length){const max=Math.max(...caps.map(m=>m.caps.length));return caps.filter(m=>m.caps.length===max)}
  const out=[];
  for(let i=0;i<64;i++){
    if(b[i]*side<=0)continue;const king=Math.abs(b[i])===2;
    for(const [dr,dc] of dirsFor(b[i])){
      let r=(i>>3)+dr,c=(i&7)+dc;
      while(inside(r,c)&&b[r*8+c]===0){out.push({from:i,to:r*8+c,path:[i,r*8+c],caps:[]});if(!king)break;r+=dr;c+=dc}
    }
  }
  return out;
}
export const lastRow=side=>side===1?0:7;
export function applyMove(b,m){
  const n=b.slice(),p=n[m.from];n[m.from]=0;for(const c of m.caps)n[c]=0;
  n[m.to]=Math.abs(p)===1&&(m.to>>3)===lastRow(Math.sign(p))?2*Math.sign(p):p;
  return n;
}
export const promotes=(b,m)=>Math.abs(b[m.from])===1&&(m.to>>3)===lastRow(Math.sign(b[m.from]));
export const key=(b,side)=>format(b)+(side===1?'+':'-');
export const sameMove=(a,b)=>a.path.length===b.path.length&&a.path.every((x,i)=>x===b.path[i]);

// نتيجة الوضع: null إذا مستمرة، وإلا {winner:1|-1|0, why}
export function result(b,side,seen){
  const mine=count(b,side),his=count(b,-side);
  if(!mine)return{winner:-side,why:'pieces'};
  if(!his)return{winner:side,why:'pieces'};
  const ms=legalMoves(b,side);
  if(!ms.length)return{winner:-side,why:'blocked'};
  // حبة ضد حبة: تعادل إلا إذا اللي عليه الدور يقدر ياكل على طول
  if(mine===1&&his===1&&!ms[0].caps.length)return{winner:0,why:'one'};
  if(seen&&(seen[key(b,side)]||0)>=3)return{winner:0,why:'repeat'};
  return null;
}
