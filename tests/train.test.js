// يفحص كل وحدات التعليم بالمحرك من جديد. node tests/train.test.js [جزء] [من كم]
import {UNITS,SECTIONS} from '../js/train-data.js';import {parse,START,legalMoves,applyMove,result,count} from '../js/rules.js';
import {Engine,encode,WIN} from '../js/search.js';import {scoreAll} from '../js/levels.js';
const part=+process.argv[2]||0,of=+process.argv[3]||1,E=new Engine(19),find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);const skip=[];let n=0,steps=0,bad=0;const err=(u,k,m)=>{bad++;if(u.items?.[k]?.pos)skip.push(u.items[k].pos);console.log(`✗ ${u.id} ${k}: ${m}`)};
if(new Set(UNITS.map(u=>u.id)).size!==UNITS.length)err({id:'-'},0,'رقم مكرر');for(const u of UNITS)if(!SECTIONS.some(s=>s.id===u.sec))err(u,0,'قسم غلط');
const all=UNITS.flatMap(u=>u.items.map(i=>i.pos));if(new Set(all).size!==all.length)err({id:'-'},0,'تمرين مكرر');
UNITS.forEach((u,ui)=>{if(ui%of!==part)return;
  u.idea.forEach((x,k)=>{let b=parse(x.pos),s=x.first||1;for(const [p,w] of x.ar||[]){const q=p.split('-').map(Number);if(b[q[0]]*w<=0&&!x.demo&&!x.ar.some(a=>a[0].endsWith('-'+q[0])))err(u,'فكرة '+k,'سهم من خانة غلط '+p)}for(const c of x.demo||[]){const m=find(b,s,c);if(!m){err(u,'فكرة '+k,'عرض مو قانوني '+c);break}b=applyMove(b,m);s=-s}});
  if(u.line){let b=parse(START),s=u.line.first;u.line.plies.forEach((c,k)=>{const m=find(b,s,c);if(!m)return err(u,'خطة '+k,c);if(s===1&&legalMoves(b,1).length>1){const sc=scoreAll(E,b,1,[],8),top=Math.max(...sc.map(x=>x.s)),v=sc.find(x=>encode(x.m)===encode(m)).s;if(top-v>40)err(u,'خطة '+k,'الحركة أضعف بـ '+(top-v))}b=applyMove(b,m);s=-s})}
  u.items.forEach((it,k)=>{n++;let b=parse(it.pos);E.clear();
    // المكسب يبقى بعد التمرين، والتكملة قانونية
    if(!it.af||!it.ln)err(u,k,'ما انفحص بـ tools/after.js');else{if(!it.af.w&&!(it.af.s>=(['p4','h4'].includes(u.id)?-60:100)))err(u,k,'ما يبقى مكسبه '+it.af.s);let x=b,s=1;const go=c=>{const m=find(x,s,c);if(!m)return false;x=applyMove(x,m);s=-s;return true};it.steps.forEach((st,j)=>{go(st.best);if(j<it.steps.length-1)go(st.reply)});if(!it.ln.every(go))err(u,k,'تكملة مو قانونية');else if(!it.af.w&&it.ln.length>=6&&count(x,1)-count(x,-1)!==it.af.m)err(u,k,'التكملة ما توصل للنتيجة المكتوبة')}
    it.steps.forEach((st,j)=>{steps++;const L=legalMoves(b,1);if(!st.ok.every(c=>find(b,1,c)))return err(u,k,'حل مو قانوني');if(!st.ok.includes(st.best))err(u,k,'الأفضل مو من الحلول');
      if(L.length>1){const sc=scoreAll(E,b,1,[],it.exact?11:9),good=sc.filter(x=>st.ok.includes(x.m.path.join('-'))),rest=sc.filter(x=>!st.ok.includes(x.m.path.join('-')));const lo=Math.min(...good.map(x=>x.s)),hi=rest.length?Math.max(...rest.map(x=>x.s)):-1e9;
        if(it.exact){if(good.some(x=>x.s<WIN)&&!it.long)err(u,k,`خطوة ${j}: ما يفوز ${lo}`);if(hi>WIN)err(u,k,`خطوة ${j}: فيه فوز ثاني`)}else if(j===0&&lo-hi<40)err(u,k,`خطوة ${j}: مو واضح ${lo} ${hi}`);else if(j&&lo-hi<-15)err(u,k,`خطوة ${j}: غيرها أقوى ${lo} ${hi}`)}
      b=applyMove(b,find(b,1,st.best));if(st.reply){const r=find(b,-1,st.reply);if(!r)return err(u,k,'رد مو قانوني');b=applyMove(b,r)}else if(j<it.steps.length-1)err(u,k,'ناقص رد')})});
  (u.drills||[]).forEach((d,k)=>{const b=parse(d.pos);E.set(b,1);const o=E.think({maxNodes:900000});if(d.goal==='win'&&o.score<60)err(u,'تدريب '+k,'مو واضح إنه فايز '+o.score);if(d.goal==='draw'&&o.score<-WIN)err(u,'تدريب '+k,'خسران')})});
console.log(`جزء ${part}: ${n} تمرين، ${steps} خطوة، ${bad} مشكلة`);if(process.env.SKIP&&skip.length){const fs=await import('node:fs');fs.appendFileSync(process.env.SKIP,skip.join('\n')+'\n')}
if(bad)process.exitCode=1;
