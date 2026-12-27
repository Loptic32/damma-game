// الخط الرئيسي لخطة: حركاتي من الخطة، والخصم يرد بأقوى رد. node tools/opening-line.js <خطة> <1|-1> <نقلات>
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {parse,START,format,legalMoves,applyMove} from '../js/rules.js';import {why} from '../js/explain.js';import {PLANS,sq,nm} from './openings.js';
const [plan,first,plies]=[process.argv[2],+process.argv[3],+process.argv[4]||13];const E=new Engine(20),P=PLANS[plan];let b=parse(START),s=first,k=0;const out=[],h=[];
for(let i=0;i<plies;i++){const L=legalMoves(b,s);let m=null,src='محرك';E.set(b,s,h);const o=E.think({time:s===1?1500:2500});const best=L.find(x=>encode(x)===o.code);
  if(s===1&&!L[0].caps.length){const sc=scoreAll(E,b,1,h,7),bs=Math.max(...sc.map(x=>x.s));const kk=k;while(k<P.length&&!m){const f=sq(P[k].slice(0,2)),t=sq(P[k].slice(2));k++;m=L.find(x=>x.from===f&&x.to===t);if(m&&bs-sc.find(x=>encode(x.m)===encode(m)).s>28)m=null}if(m)src='خطة';else k=Math.max(kk,k)}
  if(!m)m=best;const w=s===1?why(b,1,m,[],'الخصم'):null;out.push(m.path.join('-'));console.error(i,s===1?'أنا':'هو',m.path.map(nm).join('-'),src,'تقييم',o.score*s,w?w.t+' | '+w.s:'');h.push({b,side:s});b=applyMove(b,m);s=-s}
console.log(JSON.stringify({plan,first,plies:out,end:format(b)}));
