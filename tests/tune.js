// ضبط أوزان التقييم من نتائج لعب المحرك ضد نفسه (انحدار لوجستي)
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {Engine,DEFAULT_W,encode} from '../js/search.js';
import {legalMoves,count} from '../js/rules.js';
import {mul,opening,game} from './selfplay.js';
export const NAMES=['r1','r2','r3','r4','r5','r6','f1','f2','f3','back','side','run','king','kfirst','kmob','trade'];
export function feats(b){const v=new Float64Array(NAMES.length);let kw=0,kb=0,nw=0,nb=0;
  for(let i=0;i<64;i++){const p=b[i];if(!p)continue;const s=Math.sign(p),r=i>>3,c=i&7,rr=s===1?r:7-r;if(s>0)nw++;else nb++;
    if(Math.abs(p)===1){v[rr-1]+=s;const f=Math.min(c,7-c);if(f)v[5+f]+=s;const q=i+8*s;if(q>=0&&q<64&&b[q]*s>0)v[9]+=s;if(c<7&&b[i+1]===p)v[10]+=s;
      let run=true;for(let t=i-8*s;t>=0&&t<64;t-=8*s)if(b[t]){run=false;break}if(run)v[11]+=s*(7-rr)/6}
    else{if(s>0)kw++;else kb++;v[12]+=s;let m=0;for(const[dr,dc]of[[1,0],[-1,0],[0,1],[0,-1]]){let y=r+dr,x=c+dc;while(y>=0&&y<8&&x>=0&&x<8&&!b[y*8+x]){m++;y+=dr;x+=dc}}v[14]+=s*m}}
  v[13]=(kw?1:0)-(kb?1:0);v[15]=(nw-nb)*(32-nw-nb)/32;return v}
if(!isMainThread){const{seed,ms}=workerData;const rnd=mul(seed),e=new Engine(16),X=[],Y=[],T=Date.now();
  while(Date.now()-T<ms){const rec=[];e.clear();const r=game((b,side,h,i)=>{const L=legalMoves(b,side);if(!L[0].caps.length&&i>4)rec.push(b);e.set(b,side,h.slice(-30));if(rnd()<.04)return L[rnd()*L.length|0];const o=e.think({maxNodes:1000});return L.find(m=>encode(m)===o.code)},opening(rnd,8),250);
    for(const b of rec)if(rnd()<.6){X.push(...feats(b));Y.push((r.winner+1)/2)}}
  parentPort.postMessage([Float64Array.from(X),Float64Array.from(Y)])}
else{const rs=await Promise.all([1,2,3,4].map(i=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{seed:i*977+(+process.argv[2]||0),ms:33000}});w.on('message',ok);w.on('error',no)})));
  const K=NAMES.length,X=[],Y=[];for(const[x,y]of rs){for(let i=0;i<y.length;i++){X.push(x.subarray(i*K,i*K+K));Y.push(y[i])}}
  const w=new Float64Array(K);for(let i=0;i<6;i++)w[i]=1;w[12]=4;const g2=new Float64Array(K);let loss=0;
  const T=Date.now();let it=0;while(Date.now()-T<16000){loss=0;const g=new Float64Array(K);for(let i=0;i<Y.length;i++){let z=0;const x=X[i];for(let k=0;k<K;k++)z+=w[k]*x[k];const p=1/(1+Math.exp(-z)),d=p-Y[i];loss+=d*d;for(let k=0;k<K;k++)g[k]+=d*x[k]}
    for(let k=0;k<K;k++){g[k]/=Y.length;g2[k]=.95*g2[k]+.05*g[k]*g[k];w[k]-=(it<600?.02:.004)*g[k]/(Math.sqrt(g2[k])+1e-6)}it++}
  const u=100/((w[3]+w[4]+w[5])/3);console.log('positions',Y.length,'iters',it,'mse',(loss/Y.length).toFixed(4));console.log(NAMES.map((n,i)=>n+':'+Math.round(w[i]*u)).join(' '))}
