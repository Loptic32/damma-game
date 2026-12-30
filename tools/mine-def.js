// ينقب عن وضعيات دفاع: دوري، والخصم مجهز ضربة لو ما انتبهت لها. لاعب بمستوى ٥ يطيح فيها، وعدد قليل من الحركات يوقفها
// node tools/mine-def.js <ثواني> <بذرة> [man|king|cap|trap] [أقل طول للخطة] [raw <جزء> <من>]
// raw: من الضربات المخزونة: نقلب اللوحة ونرجع حركة المدافع لورا، فتصير الضربة خطة الخصم وأنا دوري   man: ضربة بالحبات. king: وضعية من مباراة نحط فيها شيخ للخصم. cap: ضحى لي، وأي طريق آكل؟ trap: عندي شيخ، وخطته تصيده
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {parse,START,format,legalMoves,applyMove,result,count,promotes} from '../js/rules.js';
import {mul} from '../tests/selfplay.js';import {flip,makeTools} from './lib.js';import {settle,cutAt,calmAfter,worth,winsBy} from './settle.js';import {follow} from './audit.js';import {core,alike} from './same.js';
const [secs,seed,kind='man',minK=1]=[+process.argv[2],+process.argv[3],process.argv[4]||'man',+process.argv[5]||1],TR=kind==='trap',E=new Engine(18),F=new Engine(16),V=new Engine(20),rnd=mul(seed*1237+kind.length),{code,steps}=makeTools(E),T0=Date.now(),over=()=>Date.now()-T0>secs*1000;
const turn=m=>({...m,from:63-m.from,to:63-m.to,path:m.path.map(q=>63-q),caps:m.caps.map(q=>63-q)}),fc=c=>c.split('-').map(q=>63-q).join('-'),N=b=>count(b,1)+count(b,-1),kg=(b,v)=>b.some(x=>x===v);
const seen=new Set(),all=[],cores=new Set(),W={},no=k=>{W[k]=(W[k]||0)+1};let games=0,tdir=0;
// خطط التمارين الموجودة: ما نبي مثلها
for(const u of(await import('../js/train-data.js')).UNITS)for(const d of u.items)if(d.th)all.push({pos:d.pos,steps:d.th.filter((_,i)=>i%2===0).map(c=>({best:fc(c)}))});
// حركاتي اللي توقف الخطة: بعدها ما يقدر ياخذ شي، وقوتها قريبة من الأحسن
function guards(b){const sc=scoreAll(E,b,1,[],8).sort((x,y)=>y.s-x.s),ok=[],weak=[];let lose=0;for(const x of sc){const n=applyMove(b,x.m),r=result(n,-1),safe=r?r.winner===1:calmAfter(n,8,160000);if(!safe)lose++;else if(x.s>=sc[0].s-45)ok.push(code(x.m));else weak.push(code(x.m))}return{sc,ok,weak,lose,n:sc.length}}
function test(b,om,i){const f=format(b);if(seen.has(f)||N(b)<10||kg(b,2)!==TR||(kind==='king')!==kg(b,-2))return;const L=legalMoves(b,1);const cap=L[0]?.caps.length;if(kind==='cap'?!cap||L.length<2:cap||L.length<5)return;const now=legalMoves(b,-1)[0]?.caps.length||0,DK=kind==='king'||TR;if(kind!=='cap'&&now&&!(DK&&now>=(TR?1:2)&&tdir<(secs/12|0)+3))return;seen.add(f);
  E.set(b,1,[]);const me=E.think({maxNodes:6000}).score;if(me<-70||me>(TR?700:260))return;
  if(kind==='cap'){const g=scoreAll(E,b,1,[],8).sort((x,y)=>y.s-x.s);if(g[0].s-g[1].s<110||g[0].s<-60)return;const t3=scoreAll(F,b,1,[],1).sort((x,y)=>y.s-x.s)[0].m;no('مرشح');const best=g[0].m,n=applyMove(b,best);if(!result(n,-1)&&!calmAfter(n,8,300000))return no('مو هادي');
    const d={pos:f,steps:[{ok:[code(best)],best:code(best)}]},z=follow(V,d,{root:700000,ply:110000});if(z.win===-1||z.last!==null&&z.last<-60||z.end<z.claim||z.sag>4)return no('ما يصمد');no('تمام');return console.log(JSON.stringify({kind,pos:f,last:code(om),ply:i,n:N(b),fool:code(t3)!==code(best)?1:0,gap:Math.round(g[0].s-g[1].s),bad:code(g[1].m),...d,score:Math.round(g[0].s)}))}
  // لو كان الدور عليه؟
  E.set(b,-1,[]);const th=E.think({maxNodes:9000});if(th.score+me<130||calmAfter(b,8,50000))return;no('مرشح');
  {let safe=0,tot=0;for(const m of L){const n=applyMove(b,m);tot++;if(result(n,-1)||calmAfter(n,7,25000))safe++}if(!safe||safe>Math.max(4,tot*(DK?.65:.5)))return no('سريع: الدفاع')}
  const x=flip(b),st=steps(x,null,DK?-1e9:55,DK?99:2);if(!st)return no('خطته مو وحدة');const raw={pos:format(x),...st},K=settle(raw,8,250000);if(!K)return no('خطته ما تكسب');const t=cutAt(raw,K),gain=t.me-t.he+(t.cr?2:0);if(gain<1||K<2&&!t.cr&&!now)return no('خطته ما تكسب');if(K<minK)return no('قصيرة');
  if(find(x,t.steps[0].best).caps.length&&!DK)return;let thOk=t.steps[0].ok;if(DK){const X=legalMoves(x,1);thOk=X.filter(m=>{const n=applyMove(x,m);return-winsBy(n,-1,8,60000)+worth(n)-worth(x)>=1}).map(code);if(!thOk.includes(t.steps[0].best))return no('خطته ما تكسب');if(thOk.length>5||thOk.length>X.length*.4&&X.length>3)return no('خطته مو وحدة')}
  const c=core(t);if(cores.has(c)||all.some(p=>alike(p,t,true)))return no('مكررة');
  const line=[];t.steps.forEach((s,k)=>{line.push(fc(s.best));if(k<K-1)line.push(fc(s.reply))});let gk=0;{let y=b,q=-1;for(const c of line){const m=legalMoves(y,q).find(m=>code(m)===c);if(q===-1&&m.caps.some(z=>y[z]===2))gk=1;y=applyMove(y,m);q=-q}}if(TR&&!gk)return no('ما يصيد الشيخ');
  const g=guards(b);if(!g.ok.length||g.ok.length>(DK?6:g.lose>=g.n*.6?4:3)||g.sc[0].s<-70)return no('الدفاع مو واضح');if(g.lose<g.n*(DK?.35:.5))return no('سهلة: أغلب الحركات توقفها');if(!g.ok.includes(code(g.sc[0].m)))return no('الأقوى مو دفاع');
  const pick=d=>code(scoreAll(F,b,1,[],d).sort((p,q)=>q.s-p.s)[0].m),safe=[...g.ok,...g.weak],f2=safe.includes(pick(2)),f3=safe.includes(pick(3));
  const best=code(g.sc[0].m),d={pos:f,steps:[{ok:g.ok,best}]},z=follow(V,d,{root:700000,ply:110000});if(z.win===-1||z.last!==null&&z.last<-70||z.end<0||z.sag>4)return no('ما يصمد');
  cores.add(c);all.push(t);no('تمام');if(now)tdir++;
  console.log(JSON.stringify({kind,pos:f,...(om?{last:code(om)}:{}),ply:i,n:N(b),fool:(f2?0:1)+(f3?0:1),lose:g.lose,moves:g.n,score:Math.round(g.sc[0].s),th:line,thOk:thOk.map(fc),get:t.me,give:t.he,cr:!!t.cr,...(gk?{gk}:{}),K,also:g.weak,steps:[{ok:g.ok,best}]}))}
const find=(b,c)=>legalMoves(b,1).find(m=>m.path.join('-')===c);
if(process.argv[6]==='raw'){const fs=await import('node:fs');const D=JSON.parse(fs.readFileSync(new URL('./data/train-raw.json',import.meta.url))),{UNITS}=await import('../js/train-data.js'),usedP=new Set(UNITS.flatMap(u=>u.items.map(i=>i.pos))),[p,of]=[+process.argv[7],+process.argv[8]];
  const hf=new URL('./data/hit-raw.json',import.meta.url),H=fs.existsSync(hf)?JSON.parse(fs.readFileSync(hf)):[];const L=[...H,...D.open,...D.games].filter(d=>d.me>0&&d.steps.length>=Math.max(2,minK)&&!usedP.has(d.pos)&&(kind==='king')===d.pos.includes('W')&&TR===d.pos.includes('B')).filter((_,i)=>i%of===p).map(d=>[rnd(),d]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);console.error('ضربات',L.length);
  for(const d of L){if(over())break;games++;const P=parse(d.pos),got=all.length;for(let q=0;q<64&&all.length===got&&!over();q++){if(P[q]>=0)continue;const K2=P[q]===-2,to=K2?[]:[q-8,...((q&7)>0?[q-1]:[]),...((q&7)<7?[q+1]:[])];if(K2)for(const s of[-8,8,-1,1])for(let z=q+s;z>=0&&z<64&&(Math.abs(s)===8||(z>>3)===(q>>3))&&!P[z];z+=s)to.push(z);
    for(const f of to){if(f<8&&!K2||f<0||P[f])continue;const c=P.slice();c[f]=c[q];c[q]=0;if(legalMoves(c,1)[0]?.caps.length)continue;test(flip(c),null,0);if(all.length>got||over())break}}}
  console.error(kind,'raw',games,JSON.stringify(W));process.exit(0)}
if(kind==='king'||TR)while(!over()){games++;let b=parse(START),s=1;const end=14+(rnd()*36|0);for(let i=0;i<end&&!result(b,s);i++){const x=s===1?b:flip(b),sc=scoreAll(F,x,1,[],2);let hv=-1e9,m;for(const y of sc){const v=y.s+(rnd()+rnd()-1)*40;if(v>hv){hv=v;m=y.m}}b=applyMove(b,s===1?m:turn(m));s=-s}
  if(kg(b,2)||kg(b,-2))continue;const mn=[...b.keys()].filter(q=>b[q]===(TR?1:-1)),em=[...b.keys()].filter(q=>!b[q]);if(mn.length<5)continue;for(let t=0;t<30&&!over();t++){const c=b.slice(),drop=2+(rnd()*2|0);for(let j=0;j<drop;j++)c[mn[rnd()*mn.length|0]]=0;{const top=em.filter(q=>q<8);c[TR&&rnd()<.5&&top.length?top[rnd()*top.length|0]:em[rnd()*em.length|0]]=TR?2:-2}test(c,null,end)}}
while(!over()){games++;let b=parse(START),s=rnd()<.5?1:-1;E.clear();
  for(let i=0;i<70&&!over();i++){if(result(b,s))break;const L=legalMoves(b,s);let m;
    if(s===1){const sc=scoreAll(F,b,1,[],3);let hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()-1)*(kind==='king'?80:26);if(v>hv){hv=v;m=y.m}}}
    else{const x=flip(b),sc=scoreAll(F,x,1,[],3),top=Math.max(...sc.map(y=>y.s));if(i>=5&&L.length>1&&(kind!=='king'||kg(b,-2)))for(const y of sc)if(y.s>top-(kind==='cap'?70:40)&&!over()){const om=turn(y.m);test(applyMove(b,om),om,i)}
      let hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()-1)*26;if(v>hv){hv=v;m=y.m}}m=turn(m);if(Math.abs(top)>(kind==='king'?900:420))break}
    b=applyMove(b,m);s=-s}}
console.error(kind,'مباريات',games,JSON.stringify(W));
