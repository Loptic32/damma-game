// يكتب سبب الحركة من حقائق اللوحة نفسها (مو كلام ثابت)
import {legalMoves,applyMove,promotes,count,lastRow} from './rules.js';
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
export const ar=AR;
export const pieces=n=>n===1?'حبة':n===2?'حبتين':n<=10?`${AR(n)} حبات`:`${AR(n)} حبة`;
const steps=n=>n===1?'خطوة وحدة':n===2?'خطوتين':`${AR(n)} خطوات`;
const row=i=>i>>3,col=i=>i&7;
const threats=(b,side)=>{const m=legalMoves(b,side);return m[0]?.caps.length?m:[]};
// line: الحركات المتوقعة بعد m (تبدأ برد الخصم)
export function why(b,side,m,line=[],foe='البوت'){
  const n=applyMove(b,m),opp=-side,ms=legalMoves(b,side),rep=legalMoves(n,opp),forced=rep[0]?.caps.length||0;
  const r1=line[0]||(forced?rep[0]:undefined),back1=r1&&!line[1]?legalMoves(applyMove(n,r1),side):[],m2=line[1]||(back1[0]?.caps.length?back1[0]:undefined),king=Math.abs(b[m.from])===2,k=m.caps.length;
  const back=8*side,toLast=Math.abs(row(m.to)-lastRow(side));
  const tookKing=(bd,mv)=>mv.caps.some(c=>Math.abs(bd[c])===2);
  if(!count(n,opp))return{t:'كل آخر حبة',s:'وتفوز باللعبة'};
  if(!rep.length)return{t:k?`كل ${pieces(k)} واحبسه`:'احبسه',s:'ما تبقى له ولا حركة، فتفوز'};
  if(k){
    const t=tookKing(b,m)?(k===1?'كل شيخه':`كل ${pieces(k)} ومعاهم شيخه`):k>2?`كل ${pieces(k)} ورا بعض`:`كل ${pieces(k)}`;
    if(promotes(b,m))return{t,s:'وتوصل آخر صف وتصير شيخ'};
    if(ms.length===1)return{t,s:'الأكل إجباري، وهذا الطريق الوحيد'};
    return{t,s:forced?(r1&&r1.caps.length<k?`ياكل منك ${pieces(r1.caps.length)} بعدها، بس إنت الكسبان`:'أحسن طريق من بين طرق الأكل'):'ومن هالخانة ما يقدر يرد عليك بأكل'};
  }
  if(promotes(b,m))return{t:'وصلها آخر صف',s:'تصير شيخ'};
  if(forced&&r1){
    const a=r1.caps.length,z=m2?.caps.length||0,b2=applyMove(n,r1);
    if(z&&tookKing(b2,m2))return{t:'اصطد شيخه',s:`تعطيه ${pieces(a)}، ومجبور ياكل، وبعدها تاكل شيخه`};
    if(z>a)return{t:a===1?'ضحّ بهالحبة':`ضحّ بـ${pieces(a)}`,s:`${foe} مجبور ياكل، وبعدها تاكل ${pieces(z)}${promotes(b2,m2)?' وتصير شيخ':''}`};
    if(m2&&promotes(b2,m2))return{t:'ضحّ وافتح الطريق',s:`${foe} مجبور ياكل، وبعدها توصل آخر صف`};
    if(z===a)return{t:'بدّل معاه',s:`ياكل ${pieces(a)} وتاكل ${pieces(z)}`};
    let mine=0,his=0,x=n,s=opp;for(const q of line.slice(0,6)){if(s===side)mine+=q.caps.length;else his+=q.caps.length;x=applyMove(x,q);s=-s}
    if(mine>his)return{t:'ضحّ الحين',s:`${foe} مجبور ياكل، وتردها أكثر بالحركات الجاية`};
    if(ms.length===1)return{t:'العب هذي',s:'ما عندك حركة غيرها'};
    return line.length>1&&his>mine?{t:'أقل خسارة',s:'بتخسر، بس باقي الحركات أسوأ'}:{t:'خله ياكل',s:`${foe} مجبور ياكل، ومكان حبته يتغير`};
  }
  if(m2&&promotes(applyMove(n,r1),m2))return{t:'قرّبها من آخر صف',s:'الحركة الجاية تصير شيخ'};
  const before=threats(b,opp);
  if(before.length&&!forced){
    const c=Math.max(...before.map(x=>x.caps.length));
    if(before.some(x=>x.caps.includes(m.from)))return{t:'ابعدها عن الخطر',s:'لو تركتها مكانها، ياكلها'};
    if(before.every(x=>x.path.includes(m.to))){const v=before[0].caps[0];
      return v===m.to-back?{t:'اسندها من ورا',s:'سديت الخانة اللي وراها، فما تنأكل'}:row(v)===row(m.to)?{t:'سد الجنب',s:'حبتين جنب بعض ما ينأكلون من الجنب'}:{t:'احم حبتك',s:'سديت عليه مكان الوقوف'}}
    return{t:'احم حباتك',s:`كان بياكل ${pieces(c)}، والحين ما يقدر`};
  }
  const mine=threats(n,side);
  if(mine.length)return{t:'هدده',s:`إذا ما انتبه، تاكل ${pieces(mine[0].caps.length)} الدور الجاي`};
  if(king)return{t:'حرك شيخك',s:rep.length<=3?'تضيق عليه، وما يبقى له إلا حركات قليلة':'مكان آمن، ويراقب صف وعمود كامل'};
  const fwd=row(m.from)!==row(m.to);
  if(fwd&&toLast<=3)return{t:'قدمها',s:`باقي ${steps(toLast)} وتصير شيخ`};
  if((col(m.to)===0||col(m.to)===7)&&(col(m.from)!==col(m.to)||fwd))return{t:col(m.from)===col(m.to)?'قدم حبتك الطرفية':'خذ الطرف',s:'بالطرف ما تنأكل من الجنب'};
  const at=i=>i>=0&&i<64&&n[i]*side>0;
  if(at(m.to+back))return{t:fwd?'تقدم وهي مسنودة':'حطها قدام حبة تسندها',s:'وراها حبة، فما تنأكل من قدام'};
  if((col(m.to)>0&&at(m.to-1))||(col(m.to)<7&&at(m.to+1)))return{t:'خلهم جنب بعض',s:'الحبات المتلاصقة تحمي بعض من الجنب'};
  if(!fwd)return{t:'العب على الجنب',s:'تضيع دور، وتخليه هو اللي يتقدم لك'};
  return{t:'تقدم بهدوء',s:'حركة آمنة، ما ينأكل منك شي بعدها'};
}
// ليش خطته ما تمشي بعد حركتي؟ من اللوحة نفسها. th: خطته، get: كم كان بياكل
export function stopped(b,m,th,get){const n=applyMove(b,m),p=th[0],f=legalMoves(n,-1).find(x=>x.path.join('-')===p);
  if(!f)return legalMoves(n,-1)[0]?.caps.length?'صار مجبور ياكل، وخطته راحت':'سديت عليه، وحركته الأولى ما تصير';
  const a=applyMove(n,f),L=legalMoves(a,1);if(!L.length)return'سديت عليه الخطة';if(!L[0].caps.length&&!f.caps.length)return'لو ضحى الحين، ما إنت مجبور تاكل';
  const back=Math.min(...L.map(x=>{const r=legalMoves(applyMove(a,x),-1);return r[0]?.caps.length||0}));
  return back===0?'لو ضحى الحين، تاكل حبته وما يقدر يرد':back<get?`لو ضحى الحين، ياكل ${pieces(back)} بس، وما تنجح خطته`:'لو ضحى الحين، ترد عليه أكلته'}
// ليش هالحركة غلط. line: أقوى رد للخصم، bestLine: الحركة الصح وبعدها المتوقع
export function wrong(b,side,m,line,best,bestLine,foe='الخصم'){
  const n=applyMove(b,m);let x=n,s=-side,mine=m.caps.length,his=0,crown=false,hisFirst=0;
  line.slice(0,5).forEach((q,i)=>{if(s===side)mine+=q.caps.length;else{his+=q.caps.length;if(!i)hisFirst=q.caps.length;if(promotes(x,q))crown=true}x=applyMove(x,q);s=-s});
  let y=b,t=side,g=0;[best,...bestLine].slice(0,5).forEach(q=>{g+=t===side?q.caps.length:-q.caps.length;y=applyMove(y,q);t=-t});
  if(!count(x,side))return{t:'هالحركة تخسرك اللعبة',s:'ياكل كل اللي باقي عندك',shots:1};
  if(hisFirst&&his>mine)return{t:`هالحركة تخسرك ${pieces(his-mine)}`,s:his-mine>hisFirst?`${foe} ياكل ${pieces(hisFirst)} أول، وبعدها يكمل على الباقي`:`بعدها ${foe} ياكل ${pieces(hisFirst)}${mine>m.caps.length?'، وما تقدر تعوضها كلها':'، شوف السهم الأحمر'}`,shots:1};
  if(his>mine)return{t:`بتخسرك ${pieces(his-mine)} بعد شوي`,s:`${foe} يرد بحركة تجبرك، وبعدها ياكل`,shots:3};
  if(crown)return{t:'فتحت له الطريق',s:`${foe} يوصل آخر صف ويصير شيخ`,shots:3};
  const gain=mine-his;
  if(g>gain)return{t:'تضيع عليك فرصة',s:`ما خسرت شي، بس فيه حركة تكسبك ${pieces(g-gain)} زيادة`,shots:0};
  return{t:'فيه أقوى منها',s:'هالحركة ما تخسرك الحين، بس تعطيه وقت يرتب نفسه',shots:0};
}
