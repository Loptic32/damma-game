// ينقب بسرعة: بكل دور للخصم نجرب كل حركة شكلها طبيعي (عمق ٣)، وإذا وحدة منها غلطة لها عقاب من حركتين وفوق نلقطها
// كل الشروط من البداية: ضربة ما تكررت بالوحدة، مو سهلة، والمكسب يبقى ١٦ حركة. للافتتاحيات: شكل الخطة وفكرتها موجودين
// node tools/mine-trap.js <ثواني> <بذرة> <o1|o2|o3|o4|any> [أكثر خطوات]
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {parse,START,format,legalMoves,applyMove,result,count} from '../js/rules.js';
import {mul} from '../tests/selfplay.js';import {flip,makeTools} from './lib.js';import {PLANS,sq} from './openings.js';import {trim} from './shape.js';import {follow} from './audit.js';import {core,alike,easy,fits,SHAPE} from './same.js';import {decodeLine} from '../js/brain.js';import {promotes} from '../js/rules.js';import {UNITS} from '../js/train-data.js';
const [secs,seed,u,maxS]=[+process.argv[2],+process.argv[3],process.argv[4],+process.argv[5]||5],any=u==='any',CF={o1:[['twoSlides','slide'],1],o2:[['columns'],1],o3:[['twoSlides'],-1],o4:[['twoSlides'],-1,'center'],any:[['free'],1]}[u],first=CF[1];
const Q=(CF[2]?PLANS[CF[2]]:[]).map(c=>[63-sq(c.slice(0,2)),63-sq(c.slice(2))].map(q=>(q>>3)*8+7-(q&7)));const E=new Engine(18),F=new Engine(16),V=new Engine(20),rnd=mul(seed*911+u.charCodeAt(1)),{code,steps,safe}=makeTools(E),T0=Date.now();
const seen=new Set(UNITS.filter(x=>x.id===u).flatMap(x=>x.items.filter(d=>d.steps.length>1).map(core))),tested=new Set();let games=0,tried=0;const ALL=UNITS.filter(x=>!/^e[1-4]/.test(x.id)).flatMap(x=>x.items),alikeAny=ms=>ALL.some(p=>alike(p,{steps:ms.slice(0,4).map(m=>({best:code(m)}))}));const W={},no=k=>{W[k]=(W[k]||0)+1};
const turn=m=>({...m,from:63-m.from,to:63-m.to,path:m.path.map(q=>63-q),caps:m.caps.map(q=>63-q)}),over=()=>Date.now()-T0>secs*1000,N=b=>count(b,1)+count(b,-1);
function test(b,om,i,prev,plan){const f=format(b);if(tested.has(f)||N(b)<(any?12:24)||!any&&!SHAPE[u](b)||b.some(x=>Math.abs(x)===2))return;const L=legalMoves(b,1);if(L.length<4||L[0].caps.length)return;tested.add(f);
  E.set(b,1,[]);const o=E.think({maxNodes:6000});if(o.score-prev<90||o.score<80)return;const m=L.find(x=>encode(x)===o.code);const r=legalMoves(applyMove(b,m),-1);if(!r[0]?.caps.length)return;tried++; // لازم تضحية
  // فحص سريع قبل الغالي: فيه مكسب بالخط، والحل واضح إنه وحده
  {E.set(b,1,[]);const q=E.think({maxNodes:90000}),ln=decodeLine(b,1,q.pv);let x=b,s=1,v=0;for(const y of ln.slice(0,9)){v+=s*y.caps.length+(promotes(x,y)?s*2:0);x=applyMove(x,y);s=-s}if(q.score-prev<90||v<1)return no('سريع: ما فيه مكسب');if(alikeAny(ln.filter((_,i)=>i%2===0)))return no('سريع: يشبه');const sc=scoreAll(E,b,1,[],6).map(y=>y.s).sort((p,q)=>q-p);if(sc[0]-sc[2]<55)return no('سريع: فيه حل ثاني')}
  const st=steps(b,null,60);if(!st)return no('فيه حل ثاني');if(!(st.me>st.he||st.cr))return no('ما فيه مكسب');const d=trim({pos:f,last:code(om),...st}),c=core(d);if(easy(d)||d.steps.length<2||d.steps.length>maxS||!any&&!fits(u,d))return no('مو من الفكرة');if(seen.has(c)||ALL.some(p=>alike(p,d)))return no('مكررة');
  const z=follow(V,d,{root:700000,ply:110000});if(!(z.win===1||z.win===null&&z.end>=d.me-d.he+(d.cr?2:0)&&z.last>=100&&z.score>=60))return no('ما يبقى');no('تمام');seen.add(c);ALL.push(d);
  console.log(JSON.stringify({plan,first,opp:CF[2]||null,trap:u,pos:f,ply:i,n:N(b),k:0,hard:1,last:code(om),gain:o.score-prev,loss:Math.round(o.score-prev),safe:[safe(b,1),0],...st,du:{pos:f,claim:z.claim,end:z.end,score:z.score,last:z.last,win:z.win}}))}
while(!over()){games++;const plan=CF[0][games%CF[0].length],P=PLANS[plan];let b=parse(START),s=first,k=0,z=0;E.clear();
  for(let i=0;i<(any?56:30)&&!over();i++){if(result(b,s))break;const L=legalMoves(b,s);let m=null;
    if(s===1){if(k<P.length&&!L[0].caps.length){while(k<P.length&&!m){const f=sq(P[k].slice(0,2)),t=sq(P[k].slice(2));k++;m=L.find(x=>x.from===f&&x.to===t)}if(m){const sc=scoreAll(F,b,1,[],3),bs=Math.max(...sc.map(x=>x.s));if(bs-sc.find(x=>encode(x.m)===encode(m)).s>55)m=null}}
      if(!m){const sc=scoreAll(F,b,1,[],4);let hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()-1)*22;if(v>hv){hv=v;m=y.m}}}}
    else{while(z<Q.length&&!m&&!L[0].caps.length){const [f,t]=Q[z++];m=L.find(x=>x.from===f&&x.to===t)}const x=flip(b),sc=scoreAll(F,x,1,[],3),top=Math.max(...sc.map(y=>y.s));
      if(i>=5&&L.length>2)for(const y of sc)if(y.s>top-45&&!over()){const om=turn(y.m);test(applyMove(b,om),om,i,-top,plan)}
      if(!m){let hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()-1)*30;if(v>hv){hv=v;m=y.m}}m=turn(m);if(top>320||top<-320)break}}
    b=applyMove(b,m);s=-s}}
console.error(u,'مباريات',games,'محاولات',tried,JSON.stringify(W));
