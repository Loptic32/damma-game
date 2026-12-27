// مصايد الافتتاحيات: نلعب الخطة ضد خصم بمستوى ٥، ونلقط الوضعيات اللي يغلط فيها وفيها رد واحد قوي
// node tools/mine-open.js <ثواني> <بذرة> <خطة> <1 أول | -1 ثاني>
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {decodeLine} from '../js/brain.js';
import {parse,START,format,legalMoves,applyMove,result,count} from '../js/rules.js';import {mul} from '../tests/selfplay.js';import {flip,makeTools} from './lib.js';import {PLANS,sq} from './openings.js';
const [secs,seed,plan,first,oplan]=[+process.argv[2],+process.argv[3],process.argv[4],+process.argv[5],process.argv[6]];const Q=(oplan?PLANS[oplan]:[]).map(c=>[63-sq(c.slice(0,2)),63-sq(c.slice(2))].map(q=>(q>>3)*8+7-(q&7)));const E=new Engine(19),F=new Engine(16),rnd=mul(seed*911+plan.length),{code,safe,deep,steps}=makeTools(E),T0=Date.now(),P=PLANS[plan],seen=new Set();let games=0;
const turn=m=>({...m,from:63-m.from,to:63-m.to,path:m.path.map(q=>63-q),caps:m.caps.map(q=>63-q)});
while(Date.now()-T0<secs*1000){games++;let b=parse(START),s=first,k=0,prev=0,z=0;E.clear();
  for(let i=0;i<26&&Date.now()-T0<secs*1000;i++){if(result(b,s))break;const L=legalMoves(b,s);let m=null;
    if(s===1){
      if(k<P.length&&!L[0].caps.length){while(k<P.length&&!m){const f=sq(P[k].slice(0,2)),t=sq(P[k].slice(2));k++;m=L.find(x=>x.from===f&&x.to===t)}if(m){const sc=scoreAll(E,b,1,[],5),bs=Math.max(...sc.map(x=>x.s));if(bs-sc.find(x=>encode(x.m)===encode(m)).s>45)m=null}}
      if(!m){const o=deep(b,[],40000);m=L.find(x=>encode(x)===o.code);
        if(i>=3&&L.length>2&&o.score-prev>110&&o.score>90&&!seen.has(format(b))){const top3=scoreAll(F,b,1,[],3).sort((p,q)=>q.s-p.s)[0].m;const st=steps(b,o.code);
          if(st&&(st.me>st.he||st.cr)){seen.add(format(b));const h=code(top3)!==code(m);let badLine=[];if(h){F.set(applyMove(b,top3),-1,[]);badLine=decodeLine(applyMove(b,top3),-1,F.think({maxNodes:20000}).pv).slice(0,4).map(code)}
            console.log(JSON.stringify({plan,first,pos:format(b),ply:i,n:count(b,1)+count(b,-1),k:0,hard:h?1:0,bad:h?code(top3):null,badLine,last:hist,gain:o.score-prev,...st}))}}
        prev=o.score}else{prev=deep(b,[],15000).score}}
    else{while(z<Q.length&&!m&&!L[0].caps.length){const [f,t]=Q[z++];m=L.find(x=>x.from===f&&x.to===t)}if(!m){const x=flip(b),sc=scoreAll(F,x,1,[],i<6?2:3);let hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()+rnd()-1.5)*(i<6?70:42);if(v>hv){hv=v;m=y.m}}m=turn(m)}}
    var hist=s===-1?code(m):hist;b=applyMove(b,m);s=-s;if(Math.abs(prev)>500)break}}
console.error(plan,first,'games',games);
