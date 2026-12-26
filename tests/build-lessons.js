// يبني js/lessons-data.js من التمارين المنقبة. كل تمرين ينفحص من جديد بعمق أكبر، واللي ما ينجح ينشال
import fs from 'node:fs';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {parse,format,legalMoves,applyMove,promotes,result,count} from '../js/rules.js';
import {Engine,encode} from '../js/search.js';import {scoreAll} from '../js/levels.js';import {bestLine} from '../js/brain.js';
const M=JSON.parse(fs.readFileSync(new URL('./mined.json',import.meta.url)));
const code=m=>m.path.join('-');
// الدرس: عنوان، فكرة، سؤال التمرين، النوع
export const L=[
 // الأساسيات
 {id:1,st:0,t:'حركة الحبة',kind:'star',ask:'وصّل حبتك للنجمة',slides:[
  {pos:'........ ........ ........ ........ ...w.... ........ ........ ........',ar:[[[35,27],1],[[35,34],1],[[35,36],1]],text:'الحبة تمشي خانة وحدة: قدام أو يمين أو يسار.'},
  {pos:'........ ........ ........ ........ ...w.... ........ ........ ........',no:[43,26,28,42,44],text:'ما ترجع ورا أبدا، ولا تمشي مايل. يعني كل خطوة قدام ما لها رجعة، ففكر قبلها.'}],
  stars:[['........ ........ ........ ........ ........ ..w..... ........ ........',27],['........ ........ ........ ........ ........ ........ .w...... ........',28],['........ ........ ..bb.... ..bb.... ........ ..w..... ........ ........',10],['........ ........ .bbb.... .bbb.... ........ ..w..... ........ ........',11],['........ ........ ........ ...bb... ...bb... ......w. ........ ........',33],['........ .bb.bbbb .bb.bbbb ........ .....w.. ........ ........ ........',3]]},
 {id:2,st:0,t:'الأكل بالقفز',kind:'any',from:'cap2',ask:'وين الأكلة؟ العبها',slides:[
  {pos:'........ ........ ........ ...b.... ...w.... ........ ........ ........',ar:[[[35,19],1]],text:'إذا حبة الخصم ملاصقة لك والخانة اللي وراها فاضية، تنط فوقها وتاكلها.'},
  {pos:'........ ........ ........ ........ ..bw.... ........ ........ ........',ar:[[[35,33],1]],text:'ومن الجنب نفس الشي، يمين أو يسار. بس ما تاكل لورا.'}]},
 {id:3,st:0,t:'الأكل الإجباري',kind:'any',from:'must3',ask:'فيه أكلة لازم تنلعب. أي حبة؟',slides:[
  {pos:'........ ........ ........ ........ ...wb... ........ .w....w. ........',ar:[[[35,37],1]],text:'إذا تقدر تاكل، لازم تاكل. ما تقدر تحرك حبة ثانية.'},
  {pos:'........ ........ ........ ..b..... ..w..... ........ ........ ........',ar:[[[26,42],-1]],text:'والخصم مثلك مجبور. هذي أهم فكرة باللعبة: تقدر تجبره يتحرك للمكان اللي تبيه.'}]},
 {id:4,st:0,t:'أكثر عدد',kind:'loose',from:'max4',ask:'اختر الطريق اللي ياكل أكثر',slides:[
  {pos:'........ ........ ...b.... ........ ...b.... ...wb... ........ ........',ar:[[[43,27,11],1]],no:[45],text:'إذا عندك أكثر من طريق، لازم تمشي باللي ياكل أكثر. فوق ٢، ويمين وحدة بس.'},
  {pos:'........ ........ ........ ........ ..b..... ..wb.... ........ ........',ar:[[[42,26],1],[[42,44],1]],text:'إذا تساووا بالعدد، إنت تختار.'}]},
 {id:5,st:0,t:'حركة الشيخ وأكله',kind:'best',from:'kcap',ask:'كل بالشيخ، واختر وين يوقف',slides:[
  {pos:'........ ........ ........ ...W.... ........ ........ ........ ........',ar:[[[27,3],1],[[27,59],1],[[27,24],1],[[27,31],1]],text:'الشيخ يمشي أي عدد خانات فاضية، بالأربع اتجاهات.'},
  {pos:'........ ........ ........ ........ .W..b... ........ ........ ........',dots:[37,38,39],ar:[[[33,37],1]],text:'وياكل من بعيد، ويوقف على أي خانة فاضية ورا اللي أكلها. اختيار الخانة هو اللي يفرق.'}]},
 // الحماية
 {id:6,st:1,t:'الحبة المسنودة من ورا',kind:'best',from:'behind',threat:1,ask:'احم حبتك من الأكل',text:['حبتك بخطر: الخانة اللي وراها فاضية، والخصم يقدر ينط فوقها.','حط حبة وراها. الحين ما عنده مكان يوقف فيه، فما يقدر ياكلها.']},
 {id:7,st:1,t:'حبتين جنب بعض',kind:'best',from:'beside',threat:1,ask:'سد الجنب واحم حبتك',text:['الخصم جنب حبتك، والخانة الثانية من جنبها فاضية. الدور الجاي ياكلها.','خل حبة ثانية تلاصقها من الجنب. حبتين جنب بعض مثل الجدار، ما ينأكلون من الجنب.']},
 {id:8,st:1,t:'أمان الطرف',kind:'best',from:'edge',ask:'لق الحركة الآمنة',text:['الحبة على العمود الطرفي ما تنأكل من الجنب، لأن ما فيه خانة وراها يوقف عليها الخصم.']},
 {id:9,st:1,t:'متى تحرك الصف الخلفي',kind:'best',from:'home',ask:'لا تفتح له الطريق. شنو تحرك؟',text:['حباتك اللي ورا تحرس آخر صف. إذا قدمتها بدري، يمر الخصم من مكانها ويصير شيخ.\nخلها مكانها، وحرك اللي قدام أول.']},
 // التكتيك
 {id:10,st:2,t:'التضحية',kind:'best',from:'sac',ask:'ضحّ بحبة عشان تاكل أكثر',text:['عط وحدة، وخذ ٣ أو أكثر. قدم حبتك (١)، الخصم مجبور ياكلها (٢)، وينفتح لك طريق طويل (٣).']},
 {id:11,st:2,t:'جر حبة الخصم',kind:'best',from:'lure',ask:'جر حبته للمكان اللي تبيه',text:['ما تبي حبته تبقى مكانها؟ حط له أكلة (١). ياكلها ويوقف بالخانة اللي إنت اخترتها (٢)، وهناك تاكله (٣).']},
 {id:12,st:2,t:'استغلال أكثر عدد',kind:'best',from:'maxr',ask:'استغل إنه مجبور ياكل الأكثر',text:['الخصم ما يختار: لازم ياكل بالطريق الأطول. عطه طريق ياكل ٢ يوديه لمكان سيئ (١ و٢)، وبعدها تاكل أكثر منه (٣).']},
 {id:13,st:2,t:'الأكل المتتالي',kind:'best',from:'chain',ask:'كل الطرق نفس العدد. أيها أحسن؟',text:['إذا عندك أكثر من طريق بنفس العدد، شوف وين توقف بالآخر: تصير شيخ؟ تنأكل بعدها؟ الفرق كبير.']},
 {id:14,st:2,t:'الحبة المنشالة تفتح الطريق',kind:'best',from:'open',ask:'لق الأكلة الطويلة',text:['كل حبة تاكلها تنشال فورا، ومكانها يصير فاضي. فتقدر ترجع تمر منه بنفس الدور وتكمل أكل.']},
 // الشيخ
 {id:15,st:3,t:'فتح طريق لآخر صف',kind:'best',from:'road',ask:'افتح الطريق لحبتك وخلها شيخ',text:['حبة الحراسة تسد عليك آخر صف؟ عطها أكلة (١) تخليها تترك مكانها (٢)، وحبتك تمر وتصير شيخ (٣).']},
 {id:16,st:3,t:'صيد شيخ الخصم',kind:'best',from:'hunt',ask:'اصطد شيخه',text:['الشيخ قوي، بس مجبور ياكل مثل غيره. حط له طعم (١)، يجي ياكله ويوقف بمرماك (٢)، وتاكله (٣).']},
 {id:17,st:3,t:'ضربات الشيخ من بعيد',kind:'best',from:'kfar',ask:'جهز ضربة لشيخك',text:['شيخك يحتاج خط مفتوح. ضحّ بحبة (١) عشان حبة الخصم تتحرك (٢) وينفتح لشيخك طريق ياكل فيه أكثر من وحدة (٣).']},
 {id:18,st:3,t:'استغلال قانون ١٨٠ درجة',kind:'best',from:'r180',ask:'شيخه ما يقدر يلف. استغلها',text:['الشيخ بعد ما ياكل ما يقدر يرجع بنفس الخط بنفس الدور. اجبره ياكل باتجاه (١ و٢)، ويوقف عاجز عن الباقي، وتاكله (٣).']},
 // النهايات
 {id:19,st:4,t:'كسب الدور بالحركة الجانبية',kind:'best',from:'tempo',ask:'العب حركة تكسب فيها الدور',text:['بالنهايات، اللي ينجبر يتقدم أول ينأكل. الحركة على الجنب تضيع دور بدون ما تتقدم، فيصير هو المجبور يجيك.']},
 {id:20,st:4,t:'حبس الخصم بدون حركة',kind:'block',from:'block',ask:'احبسه: لا تخلي له ولا حركة',text:['اللي ما عنده حركة يخسر حتى لو حباته باقية. سد قدامه وجنبه بحبات مسنودة، وما يبقى له مكان.']},
 {id:21,st:4,t:'إنهاء اللعبة بشيخ',kind:'best',from:'finish',ask:'العب الحركة اللي تفوزك',text:['قبل لا تطارده، حط شيخك على خطه بمسافة. وانتبه: إذا بقت حبة ضد حبة وما تقدر تاكل على طول، تعادل.']},
 {id:22,st:4,t:'متى تروح للتعادل',kind:'draw',from:'draw',ask:'إنت خسران. لق التعادل',text:['خسران؟ التعادل أحسن من الخسارة. بدّل لين تبقى حبة ضد حبة، أو وصل حبتك شيخ وكرر نفس الوضع ٣ مرات.']}
];
const ham=(a,b)=>[...a].filter((c,i)=>c!==b[i]).length;
function build(l){
  const E=new Engine(18),items=[];
  if(l.stars)return{...l,items:l.stars.map(([pos,star])=>({pos,star}))};
  const cands=M[l.from].slice().sort((a,b)=>a.n-b.n||b.gap-a.gap);
  for(const c of cands){if(items.length>=6)break;if(items.some(x=>ham(x.pos,c.pos)<7))continue;
    const b=parse(c.pos),ms=legalMoves(b,1);
    if(l.kind==='any'||l.kind==='loose'){if(c.n<6&&l.kind!=='loose')continue;items.push({pos:c.pos,ok:ms.map(code),line:[code(ms[0])]});continue}
    E.clear();const sc=scoreAll(E,b,1,[],10).sort((x,y)=>y.s-x.s),top=sc[0].s;
    let ok;
    if(l.kind==='block')ok=[c.best.join('-')];
    else if(l.kind==='draw')ok=sc.filter(x=>x.s>=0).map(x=>code(x.m));
    else ok=sc.filter(x=>x.s>=top-(top>29000?600:40)).map(x=>code(x.m));
    if(!ok.includes(c.best.join('-')))continue;
    if(l.kind!=='block'&&ok.length>(l.kind==='draw'?2:1)&&l.kind!=='draw')continue;
    const rest=sc.filter(x=>!ok.includes(code(x.m)));if(!rest.length||(l.kind!=='block'&&top-rest[0].s<70))continue;
    if(l.kind==='draw'&&(top!==0||rest[0].s>-120))continue;
    if(l.kind==='best'){E.clear();const s2=scoreAll(E,b,1,[],9);const g=Math.min(...s2.filter(x=>ok.includes(code(x.m))).map(x=>x.s)),h=Math.max(...s2.filter(x=>!ok.includes(code(x.m))).map(x=>x.s));if(g-h<60)continue}
    // الخط المتوقع بعد الحل
    const m0=sc.find(x=>code(x.m)===c.best.join('-')).m;let x=applyMove(b,m0);const bl=result(x,-1)?[]:bestLine(E,x,-1,[{b,side:1}],8,700).line;
    const line=[m0,...bl];let keep=1,s=1,y=b;line.forEach((m,i)=>{if(i<7&&(m.caps.length||promotes(y,m)))keep=i+1;y=applyMove(y,m);s=-s});
    if(['tempo'].includes(l.from))keep=Math.max(keep,1);if(l.kind==='block')keep=line.length;if(['sac','lure','maxr','hunt','kfar','r180','road','open'].includes(l.from))keep=Math.max(3,Math.min(keep,5));
    if(!result(y,1)&&keep%2===0&&line.length>keep)keep++;
    items.push({pos:c.pos,ok,line:line.slice(0,keep).map(code)});
  }
  return{...l,items};
}
if(!isMainThread){for(const id of workerData.ids)parentPort.postMessage(build(L.find(l=>l.id===id)))}
else{const only=process.argv.slice(2).map(Number),ids=(only.length?only:L.map(l=>l.id)),out={};
  await Promise.all([0,1].map(k=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{ids:ids.filter((_,i)=>i%2===k)}});w.on('message',d=>{out[d.id]=d});w.on('exit',ok);w.on('error',no)})));
  const F=new URL('../js/lessons-data.js',import.meta.url);let prev={};if(only.length&&fs.existsSync(F))prev=Object.fromEntries((await import(F)).LESSONS.map(l=>[l.id,l]));
  const all=L.map(l=>out[l.id]||prev[l.id]).filter(Boolean).map(({stars,from,threat,...r})=>({...r,threat}));
  fs.writeFileSync(F,'// ملف مولد من tests/build-lessons.js. كل الحلول مفحوصة بالمحرك\nexport const STAGES=["الأساسيات","الحماية","التكتيك","الشيخ","النهايات"];\nexport const LESSONS=[\n'+all.map(l=>JSON.stringify(l)).join(',\n')+'\n];\n');
  for(const l of all)console.log(l.id,l.t,l.items.length,l.items.slice(0,2).map(i=>(i.line||[]).join(' ')).join(' | '))}
