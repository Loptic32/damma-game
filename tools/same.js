// نفس الخانة للشيخ (أو معكوسها): ما نكرر نفس المكان أكثر من مرتين
export const spot=d=>{const p=d.steps[0].best.split('-').map(Number),q=p[p.length-1],v=(p[0]&7)===(p[1]&7)?'v':'h',c=q&7;return p.length+v+(q>>3)+Math.min(c,7-c)};
// متى يكون تمرينين نفس الشي؟ نفس حركاتي، حتى لو معكوسة يمين يسار أو مزحوفة على الجنب. ومتى يكون التمرين سهل زيادة؟
import {parse,legalMoves,applyMove,promotes} from '../js/rules.js';const find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);
const norm=paths=>{const one=f=>{const P=paths.map(p=>p.map(q=>[q>>3,f?7-(q&7):q&7])),c0=Math.min(...P.flat().map(x=>x[1]));return P.map(p=>p.map(([r,c])=>r+''+(c-c0)).join('-')).join('|')};return[one(0),one(1)].sort()[0]};
// نفس الحل بنفس الخانات أو معكوس، بدون زحف
export const exact=d=>{const P=d.steps.map(s=>s.best.split('-').map(Number));return[P,P.map(p=>p.map(q=>(q&56)+7-(q&7)))].map(x=>x.map(p=>p.join('-')).join('|')).sort()[0]};
// تمرينين يشبهون بعض: حركتين وفوق من حركاتي نفسها (أو معكوسة)، وهي نص الحل أو أكثر
const mir=c=>c.split('-').map(q=>(q&56)+7-(q&7)).join('-'),two=c=>c.split('-').slice(0,3).join('-');
export function alike(a,b,long=false){const A=a.steps.map(s=>two(s.best)),n=Math[long?'max':'min'](A.length,b.steps.length); // long: خطة طويلة تنتهي مثل خطة قصيرة مو نفسها
  if(n<2)return false;return[b.steps.map(s=>two(s.best)),b.steps.map(s=>two(mir(s.best)))].some(B=>{const k=A.filter(x=>B.includes(x)).length;return k>=2&&k*2>=n})}
export const sig=(d,n=99)=>norm(d.steps.slice(0,n).map(s=>s.best.split('-').map(Number)));
// قلب الضربة: آخر أكلة كبيرة وقبلها التضحية اللي فتحتها
export const core=d=>{const S=d.steps.map(s=>s.best.split('-').map(Number));let k=0;S.forEach((p,i)=>{if(p.length>S[k].length)k=i});return norm(S.slice(Math.max(0,k-1),k+1))};
// سهل زيادة: حركة وحدة توصل آخر صف، أو أكلة إجبارية ما فيها اختيار
export function easy(d){const b=parse(d.pos),L=legalMoves(b,1),m=find(b,1,d.steps[0].best);if(L.length===1)return'ما فيه غيرها';if(d.steps.length===1&&promotes(b,m))return'توصل وتصير شيخ من حركة';if(d.steps.length===1&&m.caps.length)return'أكلة وحدة';return''}
// هل التمرين من نفس فكرة الافتتاحية؟ بداية لعبة (بدون شيوخ، ٢٤ حبة وفوق)، وشكل الخطة موجود على اللوحة، والحل ما يقل عن حركتين
const FL='abcdefgh',at=(b,s)=>b[(8-+s[1])*8+FL.indexOf(s[0])],me=(b,...S)=>S.every(s=>at(b,s)===1);
export const SHAPE={
 o1:b=>me(b,'a4')||me(b,'a5')||me(b,'h4')||me(b,'h5'), // ماسك طرف
 o2:b=>[['a','b'],['h','g']].some(([e,n])=>me(b,n+'4',n+'3')||me(b,n+'3',n+'2')&&(me(b,e+'4')||me(b,e+'5'))||me(b,e+'5',e+'4')||me(b,e+'4',e+'3')&&!me(b,n+'2')), // عمود من حبتين جنب الطرف، أو انتقل للطرف
 o3:b=>(me(b,'a4')||me(b,'a5'))&&(me(b,'h4')||me(b,'h5')), // ماسك الطرفين
 o4:b=>[2,3,4,5].some(c=>[3,4].some(r=>b[r*8+c]===-1))}; // الخصم متقدم بالوسط
export function fits(u,d){const b=parse(d.pos),n=b.reduce((a,x)=>a+(x!==0),0);if(n<24||b.some(x=>Math.abs(x)===2)||d.steps.length<2)return false;
  // الفكرة نفسها تظهر بالحل: بالعمودين نضحي من الطرف أو اللي جنبه، وضد الوسط ناكل حباته المتقدمة بالوسط
  let x=b,idea=false;d.steps.forEach((s,i)=>{const m=find(x,1,s.best),f=m.from&7;if(u==='o2'&&!m.caps.length&&s.reply&&i<d.steps.length-1&&(f<2||f>5)&&find(applyMove(x,m),-1,s.reply).caps.includes(m.to))idea=true;if(u==='o4'&&m.caps.some(q=>(q&7)>1&&(q&7)<6&&(q>>3)>1))idea=true;x=applyMove(x,m);if(i<d.steps.length-1)x=applyMove(x,find(x,-1,s.reply))});
  if((u==='o2'||u==='o4')&&!idea)return false;
  return SHAPE[u](b)}
