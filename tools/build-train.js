// يبني js/train-data.js: وحدات التعليم من بيانات المحرك (data/*.json) والشرح المكتوب هني
import fs from 'node:fs';import {parse,START,format,legalMoves,applyMove,result,count,promotes} from '../js/rules.js';import {sq} from './openings.js';import {tally} from './shape.js';import {cutAt} from './settle.js';import {hard,hardOpen,hardDef} from './hard.js';import {core,sig,exact,alike,spot,easy,fits} from './same.js';
const D=JSON.parse(fs.readFileSync(new URL('./data/train-raw.json',import.meta.url)));
const nums=c=>c.split('-').map(Number),find=(b,s,c)=>legalMoves(b,s).find(m=>m.path.join('-')===c);const g=(f,t)=>sq(f)+'-'+sq(t);
const ham=(a,b)=>[...a].filter((c,i)=>c!==b[i]).length;const used=[];
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
// يختار تمارين متنوعة من الأسهل للأصعب
// ولا تمرين سهل زيادة. بنفس الوحدة ما تتكرر فكرة الضربة (ولا معكوسة ولا مزحوفة)، وبين كل الوحدات ما يتكرر حل ولا حل يشبهه. K: ضربات الوحدة
const EX=new Set(),ALL=[];
function pick(list,n,min=9,K=new Set(),end=false){const out=[];for(const d of list){if(out.length>=n)break;if(easy(d)||used.some(p=>ham(p,d.pos)<min))continue;if(d.steps.length>1){const c=end?sig(d):core(d),x=exact(d);if(K.has(c)||!end&&(EX.has(x)||ALL.some(p=>alike(p,d))))continue;K.add(c);EX.add(x);if(!end)ALL.push(d)}out.push(d);used.push(d.pos)}return out}
// افتتاحية: أول شي من مباريات الخطة نفسها، وبعدها من باقي المباريات إذا فيها نفس الشكل والفكرة. من الأسهل للأصعب
// ما تنقبل إلا الصعبة (hardOpen بـ tools/hard.js)، والجديدة من data/open-hard.json
const OHN=new URL('./data/open-hard.json',import.meta.url),OH=fs.existsSync(OHN)?JSON.parse(fs.readFileSync(OHN)):[];
function trap(u,mine,n=9){const q={3:4,4:3,5:2},by=(a,b)=>a.steps.length-b.steps.length||a.he-b.he||(a.ply||0)-(b.ply||0),ok=l=>l.filter(d=>okp(d)&&fits(u,d)&&hardOpen(d)).sort(by);const K=new Set(),L=ok([...OH.filter(d=>d.trap===u),...mine]),out=[];
  for(const k of[3,4,5])out.push(...pick(L.filter(d=>d.steps.length===k),q[k],7,K));if(out.length<n)out.push(...pick(L,n-out.length,7,K));if(out.length<n)out.push(...pick(ok([...G]),n-out.length,9,K));return out.sort(by)}
// وحدات ما نبي تتغير إذا تغير غيرها: تنحفظ مثل ما هي بـ data/keep.json، والباقي ما يشبهها. لو تبي تبنيها من جديد شيلها من الملف
const KPN=new URL('./data/keep.json',import.meta.url),KP=fs.existsSync(KPN)?JSON.parse(fs.readFileSync(KPN)):[];
for(const u of KP){used.push(...u.idea.map(x=>x.pos));for(const d of u.items){used.push(d.pos);if(!d.th&&d.steps.length>1){ALL.push(d);EX.add(exact(d))}}}
const slim=d=>({pos:d.pos,...(d.last?{last:d.last}:{}),steps:d.steps.map(s=>({ok:s.ok,best:s.best,...(s.reply?{reply:s.reply}:{})})).map((s,i,a)=>i===a.length-1?{ok:s.ok,best:s.best}:s),...(d.me?{me:d.me}:{}),...(d.he?{he:d.he}:{}),...(d.cr?{cr:1}:{}),...(d.win?{win:1}:{}),...(d.h?{h:d.h}:{}),...(d.t?{t:d.t}:{})});
// اللي ما نجح بالفحص الأعمق (tests/train.test.js) ينشال
const SK=new URL('./data/skip.txt',import.meta.url),skip=new Set(fs.existsSync(SK)?fs.readFileSync(SK,'utf8').split('\n').filter(Boolean):[]);
const okp=d=>!skip.has(d.pos);
// المكسب لازم يبقى بعد ١٦ حركة من أقوى لعب للطرفين (tools/durable.js). gain: تطلع أقوى. hold: ما تخسر
const DU=new Map(JSON.parse(fs.readFileSync(new URL('./data/durable.json',import.meta.url))).map(r=>[r.pos,r]));
const gain=d=>{const r=DU.get(d.pos);return!!r&&(r.win===1||r.win===null&&r.end>=d.me-d.he+(d.cr?2:0)&&r.last>=100&&r.score>=60)},hold=d=>{const r=DU.get(d.pos);return!!r&&(r.win===1||(r.win===0||r.last>=-60)&&r.end>=0)};
// كل تمرين يكمل لين يهدى الوضع (tools/settle.js)
const SE=JSON.parse(fs.readFileSync(new URL('./data/settled.json',import.meta.url))),settled=l=>l.filter(d=>okp(d)&&SE[d.pos]).map(d=>cutAt(d,SE[d.pos]));
const GA=settled(D.games),G=GA.filter(gain),GH=GA.filter(hold),O=settled(D.open).filter(gain),kings=d=>[...d.pos].filter(c=>c==='W'||c==='B').length,net=d=>d.me-d.he;
const quiet=d=>!d.me&&!d.he;const byN=(a,b)=>a.steps.length-b.steps.length||a.n-b.n;
// ============ الوحدات ============
const RAW=new Map(D.games.map(d=>[d.pos,d]));const isTrade=d=>{return d.me===d.he&&d.me>0&&!d.cr&&d.steps.length>=2};
const ord=(k)=>(a,b)=>k(a)-k(b);const calm=d=>{const r=RAW.get(d.pos);return quiet(d)&&r&&!r.me&&!r.he}; // لا أكل ولا تضحية من الطرفين
const S=[
 {id:'open',t:'الافتتاحيات',s:'خطط البداية ومصايدها',c:'#D6336C',ic:'play'},
 {id:'plan',t:'الاستراتيجيات',s:'شلون تفكر بنص اللعبة',c:'#7B4BE0',ic:'scale'},
 {id:'hit',t:'الضربات',s:'تضحيات من ٣ حركات إلى ٥',c:'#E07A1F',ic:'flame'},
 {id:'king',t:'الشيخ',s:'شلون تستعمل شيخك',c:'#B7791F',ic:'king'},
 {id:'def',t:'الدفاع',s:'اقرا خطته، وبعدها وقفها',c:'#0E8A6B',ic:'shield'},
 {id:'end',t:'النهايات',s:'محسوبة لآخر نقلة',c:'#0F8FD0',ic:'cup'}];
const U=[];const add=u=>{U.push(u);return u};
const ar3=(d,n=3)=>{const o=[];d.steps.forEach((s,i)=>{o.push([s.best,1,i*2+1]);if(s.reply&&i<d.steps.length-1)o.push([s.reply,-1,i*2+2])});return o.slice(0,n)};
const demo=d=>{const o=[];d.steps.forEach((s,i)=>{o.push(s.best);if(s.reply&&i<d.steps.length-1)o.push(s.reply)});return o};
const line=(b,s,cs)=>{for(const c of cs){b=applyMove(b,find(b,s,c));s=-s}return format(b)};
const opens=(plan,first,opp)=>O.filter(d=>d.plan===plan&&d.first===first&&(opp?d.opp===opp:!d.opp)&&d.steps.length<=5).sort((a,b)=>a.steps.length-b.steps.length||b.hard-a.hard||a.ply-b.ply);

// --- الافتتاحيات ---
const L1=['41-33', '22-30', '33-32', '30-31', '42-41', '21-22', '43-42', '20-21', '42-34', '21-29', '50-42', '12-20', '34-33'];
const mid1=line(parse(START),1,L1.slice(0,8));
add({id:'o1',sec:'open',t:'فتح الطرف والزحف',sum:'إنت تبدأ. أقوى خطة بداية جربناها',ask:'الخصم غلط بالافتتاحية. عاقبه',
 idea:[{h:'خذ الطرف أول',pos:START,ar:[['41-33',1,1],['33-32',1,2]],t:'قدم الحبة الثانية من اليسار (١)، وبعدها انقلها للطرف (٢).\nهناك ما تنأكل من الجنب، واللي وراها تحميها من قدام.'},
  {h:'بعدها ازحف',pos:line(parse(START),1,L1.slice(0,4)),ar:[['42-41',1,1],['43-42',1,2]],t:'عبّي الفراغ: كل حبة خانة صوب الطرف.\nالحركة على الجنب ما تفتح عليك شي، وتخلي الخصم هو اللي يتقدم لك.'},
  {h:'ليش هذي؟',pos:mid1,t:'المحرك لعب كل بداية ١٩٠ مباراة ضد نفسه، وهذي النقاط اللي جابتها:\nالأطراف ٥٧٪، العمودين ٥٦٪، الوسط ٤٥٪.'}],
 line:{first:1,plies:L1,notes:{0:'قدم الحبة الثانية من اليسار، خطوة.',2:'انقلها للطرف. هذا مكانها الثابت.',4:'عبّي مكانها: الحبة اللي على يمين الفراغ، خانة صوب الطرف.',6:'كمّل الزحف: اللي بعدها خانة على الجنب.',8:'الحين تقدم بنفس الحبة خطوة. وراها حبة تسندها.',10:'اسند الحبة اللي تقدمت من وراها.',12:'انقل اللي قدام خانة على الجنب، قدام حبة تسندها.'},
  why:{0:'فتحت الطريق للطرف بدون ما تكشف شي',2:'بالطرف ما تنأكل من الجنب، ووراها حبة',4:'سديت الفراغ، ووراها حبة تسندها',6:'الجناح صار كامل، والوسط للحين مقفول',8:'تقدمت وهي مسنودة من ورا',10:'الحين ما تنأكل من قدام',12:'حبتين متلاصقتين على الطرف، ووراهم حماية'},end:'طرفك ثابت، وجناحك مليان، وما عندك حبة مكشوفة. من هني تنتظر غلطته.'},
 items:trap('o1',[...opens('twoSlides',1),...opens('slide',1)])});
const L2=['41-33', '22-30', '49-41', '30-31', '33-32', '21-22', '32-24', '16-32', '40-24'];
add({id:'o2',sec:'open',t:'العمودين وتبديل الطرف',sum:'إنت تبدأ. تبدّل وتاخذ خانة متقدمة',ask:'الخصم غلط بالافتتاحية. عاقبه',
 idea:[{h:'عمود مسنود',pos:START,ar:[['41-33',1,1],['49-41',1,2]],t:'قدم الحبة الثانية من اليسار (١)، وارفع اللي وراها مكانها (٢).\nصار عندك عمود من حبتين: ما ينأكل من قدام.'},
  {h:'تبديل الطرف',pos:line(parse(START),1,L2.slice(0,6)),ar:[['32-24',1,1],['16-32',-1,2],['40-24',1,3]],demo:L2.slice(6,9),t:'قدم حبة الطرف (١)، مجبور ياكلها (٢)، وتاكل حبته (٣).\nوحدة بوحدة، بس حبتك صارت متقدمة على الطرف.'}],
 line:{first:1,plies:L2,notes:{0:'قدم الحبة الثانية من اليسار.',2:'ارفع الحبة اللي وراها.',4:'انقل اللي قدام للطرف.',6:'الحين اجبره على التبديل: قدم حبة الطرف.',8:'خذ حبته.'},
  why:{0:'أول نص العمود',2:'العمود صار من حبتين',4:'أخذت الطرف، والعمود باقي مسنود',6:'ما عنده خيار إلا ياكل',8:'وحدة بوحدة، وحبتك صارت أقرب لآخر صف'},end:'حبتك متقدمة على الطرف وما أحد يقدر عليها من الجنب. هالتبديل ينفع بأي افتتاحية إذا وراها حبة ثانية.'},
 items:trap('o2',opens('columns',1))});
const L3=['16-24', '41-33', '17-16', '33-32', '22-30', '47-39', '30-31', '46-47', '18-17', '45-46', '17-25', '42-41', '19-18', '44-45'];
add({id:'o3',sec:'open',t:'الطرفين إذا الخصم يبدأ',sum:'هو يبدأ. تاخذ الطرفين وتقفل',ask:'الخصم غلط بالافتتاحية. عاقبه',
 idea:[{h:'لا تلحقه للوسط',pos:START,ar:[['41-33',1,1],['33-32',1,2],['47-39',1,3]],t:'خذ الطرفين إنت: يسار (١ و٢) ويمين (٣).\nجابت ٥٧٪ من النقاط بـ ١٩٠ مباراة، مع إن الخصم هو اللي بادي.'}],
 line:{first:-1,plies:L3,notes:{1:'هو أخذ طرفه. إنت قدم الحبة الثانية من اليسار.',3:'خذ الطرف اليسار.',5:'الحين الطرف الثاني: قدم حبة الطرف اليمين.',7:'اسندها: الحبة اللي جنبها تنتقل وراها.',9:'عبّي الفراغ، خانة صوب اليمين.',11:'ونفس الشي يسار: عبّي مكان الحبة اللي طلعت.',13:'كمّل الزحف يمين.'},
  why:{1:'أول خطوة للطرف',3:'الطرف اليسار صار لك',5:'صرت ماسك الطرفين',7:'الحين ما تنأكل من قدام',9:'ما بقى فراغ جنب الطرف',11:'الجناح اليسار مقفول',13:'جناحين مليانين، وهو اللي لازم يتقدم'},end:'طرفين ثابتين وجناحين مليانين. ما عنده مكان يدخل منه بدون ما يضحي.'},
 items:trap('o3',opens('twoSlides',-1),10)});
add({id:'o4',sec:'open',t:'ضد فتح الوسط',sum:'الخصم يتقدم بالنص. وين نقطة ضعفه؟',ask:'فتح من الوسط وغلط. عاقبه',
 idea:[{h:'الوسط مكشوف من ٣ جهات',pos:'........ bbbbbbbb bbb..bbb ...bb... ........ wwwwwwww wwwwwwww ........',good:[27,28],t:'حبة الوسط تنأكل من قدام ومن الجنبين. حبة الطرف من قدام بس.\nخذ الأطراف، ودور الحبة المتقدمة اللي ما وراها أحد.'}],
 items:trap('o4',opens('twoSlides',-1,'center'))});
// --- الاستراتيجيات ---
const tempo=G.filter(d=>calm(d)&&!kings(d)&&d.n<=17&&d.safe[1]<=6&&d.safe[1]<d.safe[0]).sort(ord(d=>d.safe[1]));
const tEx=tempo.shift();if(tEx)used.push(tEx.pos);
add({id:'p1',sec:'plan',t:'حرب الدور',sum:'منو بتخلص حركاته الآمنة أول؟',ask:'العب الحركة اللي تخنقه',
 idea:[{h:'عد الحركات الآمنة',pos:tEx.pos,ar:ar3(tEx,1),t:`الحركة الآمنة: ما ينأكل منك شي بعدها. اللي تخلص حركاته الآمنة أول ينجبر يعطي حبة.\nهني عندك ${AR(tEx.safe[0])}، وبعد هالحركة ما يبقى له إلا ${tEx.safe[1]===1?'وحدة':tEx.safe[1]===2?'ثنتين':AR(tEx.safe[1])}.`},
  {h:'شلون تكسب الدور',pos:tEx.pos,t:'١. الحركة على الجنب تضيع دور ببلاش، فوفرها للآخر.\n٢. سد طريق حباته وخلها واقفة.\n٣. قبل كل حركة عد: كم آمنة لك، وكم له؟'}],
 items:pick(tempo,8)});
const br=G.filter(d=>d.cr&&!kings(d)&&d.steps.length<=4).sort((a,b)=>a.steps.length-b.steps.length||b.loss-a.loss);const bEx=br.find(d=>d.steps.length===2)||br[0];br.splice(br.indexOf(bEx),1);used.push(bEx.pos);
add({id:'p2',sec:'plan',t:'الاختراق',sum:'متى تترك كل شي وتركض لآخر صف',ask:'افتح طريق الشيخ',
 idea:[{h:'الشيخ يسوى أكثر من حبتين',pos:bEx.pos,ar:ar3(bEx),demo:demo(bEx),t:'إذا خف الجناح اللي قدامك، احسب: كم خطوة لي لآخر صف، وكم حبة تقدر توقفني؟\nعادي تخسر حبة بالطريق إذا الثانية بتوصل.'}],
 items:pick(br,8)});
const tr=G.filter(d=>isTrade(d)&&!kings(d)).sort((a,b)=>a.steps.length-b.steps.length);const tx=tr[0];tr.shift();if(tx)used.push(tx.pos);
if(tx)add({id:'p3',sec:'plan',t:'متى تبدّل',sum:'وحدة بوحدة، بس الوضع بعدها لك',ask:'بدّل صح',
 idea:[{h:'التبديل مو تعادل',pos:tx.pos,ar:ar3(tx),demo:demo(tx),t:'قبل لا تبدّل اسأل: منو يلعب بعده؟ ووين بتوقف حبتي؟\nبدّل إذا تاخذ خانة أحسن أو إنت متقدم بالعدد. وإذا خسران، لا تستعجل.'}],
 items:pick(tr,7)});
const df=GH.filter(d=>calm(d)&&d.score<=60&&d.loss>=135&&kings(d)===0).sort((a,b)=>a.n-b.n);const dx=df.shift();used.push(dx.pos);
add({id:'p4',sec:'def',t:'الدفاع الوحيد',sum:'حركة وحدة بس تنقذك',ask:'وضعك صعب. لق الحركة اللي تنقذك',
 idea:[{h:'افحص أكلاته قبل لا تلعب',pos:dx.pos,ar:ar3(dx,1),t:'تحت الضغط، دور الحركة اللي ما تخسرك. لكل حركة: شوف كل أكلة يقدر عليها بعدها، ومنها تضحياته.\nهني كل الحركات أضعف بوضوح إلا هذي.'}],
 items:pick(df,8)});
const mid=G.filter(d=>calm(d)&&!kings(d)&&d.n>=18&&d.score>60&&d.steps[0].ok.length===1).sort((a,b)=>b.steps[0].gap-a.steps[0].gap);const mx=mid.shift();used.push(mx.pos);
add({id:'p5',sec:'plan',t:'الحركة الهادية',sum:'أقوى حركة، وما فيها لا أكل ولا تضحية',ask:'أحسن حركة هادية؟',
 idea:[{h:'مو كل قوة أكل',pos:mx.pos,ar:ar3(mx,1),t:'قبل لا تلعب حركة "عادية"، قارن حركتين أو ثلاث:\nأي حبة عندي مو مسنودة؟ وين يبي يضرب؟ أي حركة تقلل خياراته؟'}],
 items:pick(mid,10)});
// --- الضربات ---
const sac=d=>find(parse(d.pos),1,d.steps[0].best).caps.length===0&&d.he>=1;const cb=G.filter(d=>net(d)>=1&&!kings(d)&&sac(d));
// ضربات صعبة من tools/mine-trap.js (h1): ما ينقبل إلا اللي ينجح بـ hard() بـ tools/hard.js. اللي تضحي فيها أقل أول
const HFN=new URL('./data/hit-raw.json',import.meta.url),HR=(fs.existsSync(HFN)?JSON.parse(fs.readFileSync(HFN)):[]).filter(d=>okp(d)&&d.steps.every(s=>s.ok.length<4)).sort((a,b)=>a.steps.length-b.steps.length||a.he-b.he||b.easy-a.easy);
const h1x=HR.filter(d=>d.steps.length===3).shift()||HR[0];HR.splice(HR.indexOf(h1x),1);used.push(h1x.pos);
add({id:'h1',sec:'hit',t:'ضربات من ٣ حركات و٤',sum:'تضحي أكثر من مرة، وبعدها الأكلة الكبيرة',ask:'لق الضربة',
 idea:[{h:'أول تضحية ما تكفي',pos:h1x.pos,ar:ar3(h1x),demo:demo(h1x),t:'إذا التضحية الأولى ما جابت لك شي، لا تتركها. اسأل: بعد ما ياكل، شنو أقدر أجبره عليه مرة ثانية؟\nوفيه أكثر من تضحية تغريك، بس وحدة منها تكسب. احسب كل وحدة لآخرها قبل لا تلعب.'}],
 items:(K=>[...pick(HR.filter(d=>d.steps.length===3),8,9,K),...pick(HR.filter(d=>d.steps.length===4),6,9,K)])(new Set())});
const h2=[...G.filter(d=>net(d)>=1&&!kings(d)&&d.steps.length>=4&&sac(d)),...O.filter(d=>net(d)>=1&&d.steps.length>=4&&sac(d))].sort((a,b)=>a.steps.length-b.steps.length||b.loss-a.loss);const h2x=h2.shift();if(h2x){used.push(h2x.pos);
add({id:'h2',sec:'hit',t:'ضربات طويلة',sum:'٤ حركات و٥ ورا بعض',ask:'لق الضربة، وكملها للأخير',
 idea:[{h:'لا توقف بنص الحساب',pos:h2x.pos,ar:ar3(h2x,3),demo:demo(h2x),t:'الضربة الطويلة سلسلة ردود إجبارية. ما دام هو مجبور، كمّل الحساب.\nوقف الحساب بس لما يصير عنده خيار حر.'}],
 items:pick(h2,8)})}
const h3=G.filter(d=>d.pos.includes('W')&&(net(d)>=1)).sort((a,b)=>a.steps.length-b.steps.length||a.n-b.n),h3x=h3.shift();used.push(h3x.pos);
add({id:'h3',sec:'king',t:'ضربات الشيخ',sum:'تضحي بحبة، وتفتح له خط',ask:'جهز شيخك واضرب',
 idea:[{h:'افتح الخط أول',pos:h3x.pos,ar:ar3(h3x),demo:demo(h3x),t:'الشيخ يحتاج خانة فاضية ورا كل حبة. شغلك تحرك حباته لين يصير بينهم فراغ.\nوالشيخ نفسه يصلح طعم: إذا أكله، وين بيوقف؟'}],
 items:(K=>[...pick(h3.filter(d=>d.steps.length<=2),5,9,K),...pick(h3.filter(d=>d.steps.length>=3),5,9,K)])(new Set())});
const h4=GH.filter(d=>d.pos.includes('B')&&!d.pos.includes('W')).sort((a,b)=>a.steps.length-b.steps.length||a.n-b.n),h4x=h4.find(d=>net(d)>=0&&d.steps.length>=1);if(h4x&&h4.length>=5){h4.splice(h4.indexOf(h4x),1);used.push(h4x.pos);
add({id:'h4',sec:'def',t:'ضد شيخ الخصم',sum:'عنده شيخ وإنت لا. شلون تعيش وتصيده',ask:'هو عنده شيخ. شنو تلعب؟',
 idea:[{h:'الشيخ مجبور ياكل',pos:h4x.pos,ar:ar3(h4x),demo:demo(h4x),t:'عطه حبة توديه لمكان تقدر تاكله فيه.\nوإذا ما تقدر تصيده، خل حباتك ملاصقة: ما ينط فوق حبتين ورا بعض.'}],
 items:pick(h4,8)})}
// --- الدفاع: الخصم مجهز خطة (tools/mine-def.js). th: خطته من أول حركة له، get/give: كم بياكل وكم يضحي ---
const DFN=new URL('./data/def-raw.json',import.meta.url),DF=(fs.existsSync(DFN)?JSON.parse(fs.readFileSync(DFN)):[]).filter(okp),fl=c=>c.split('-').map(q=>63-q).join('-');
const his=d=>({pos:d.pos,steps:d.th.filter((_,i)=>i%2===0).map(c=>({best:fl(c)}))}),dAll=KP.flatMap(u=>u.items.filter(d=>d.th).map(his));
// سهل قبل الصعب: طول الخطة، وهل يطيح فيها لاعب عمق ٢ و٣ (مستوى ٥)
const lvl=d=>(d.K||1)*2+d.fool*1.5+(d.steps[0].ok.length===1?.5:0);
function guard(f,n,L=DF,up=0){const K=new Set(),out=[];for(const d of L.filter(f).sort((a,b)=>up?lvl(b)-lvl(a):lvl(a)-lvl(b))){if(out.length>=n)break;if(used.some(p=>ham(p,d.pos)<7))continue;if(d.th){const h=his(d),c=core(h);if(K.has(c)||dAll.some(p=>alike(p,h,true)))continue;K.add(c);dAll.push(h)}out.push(d);used.push(d.pos)}return up?out.sort((a,b)=>lvl(a)-lvl(b)):out}
const dslim=d=>({...slim({pos:d.pos,last:d.last,steps:d.steps}),...(d.th?{th:d.th,thOk:d.thOk,get:d.get,give:d.give,...(d.cr?{cr:1}:{}),...(d.gk?{gk:1}:{})}:{})});
const defs=[ // d2 قبل d1: الأصعب ينختار أول
 {id:'d2',t:'خطة من ٤ حركات',sum:'كل خطوة تجبرك على اللي بعدها',f:d=>d.kind==='man'&&d.K===4&&hardDef(d),h:'عد معاه خطوة خطوة',x:'كل ما أكلت، وقف واسأل: شنو صار فاضي ورا حباتي؟ هناك بيكون أكله الجاي.\nالخطة الطويلة فيها حلقة ضعيفة. حركة وحدة منك بمكانها تخربها كلها.'},
 {id:'d1',t:'يضحي مرتين وياكل أكثر',sum:'خطة من ٣ حركات. تضحيته الأولى تغشك',f:d=>d.kind==='man'&&d.K===3&&d.get>d.give&&hardDef(d),h:'اتبع الأكل الإجباري',x:'هو ما يحتاج رضاك: كل تضحية تجبرك تاكل وتوديك لمكان يبيه.\nلا توقف عند أول أكلة. اسأل: وبعدها؟ لين يخلص الأكل. وبعدها لق الحركة اللي تخربها.'},
 {id:'d3',t:'يبي يوصل شيخ',sum:'يفتح طريق لآخر صف',f:d=>d.kind==='man'&&d.cr&&d.K<=3,h:'راقب آخر صف عندك',x:'أخطر خطة إنه يصير شيخ، حتى لو خسر حبتين.\nشوف أي عمود عندك ناقص حماية، وأي تضحية تفتحه له.'},
 {id:'d4',t:'خطط طويلة',sum:'٤ حركات و٥. أصعب شي',f:d=>d.kind==='man'&&d.K>=4,h:'ارجع من الأخير',x:'الخطط الطويلة تبدأ من ضربة كبيرة بالأخير. لق وين يقدر ياكل ٣ أو ٤ من حباتك ورا بعض، وبعدها اسأل: شلون يوصل لها؟'},
 {id:'d5',t:'الطعم: أي طريق تاكل؟',sum:'ضحى لك، وطريق واحد بس سليم',f:d=>d.kind==='cap',ask:'ضحى لك. أي طريق تاكل؟',h:'مو كل أكلة زينة',x:'إذا ضحى لك بحبة، فهو يبي حبتك توقف بمكان معين.\nقبل لا تاكل، شوف وين بتوقف بكل طريق، وشنو يقدر ياكل بعدها.'},
 {id:'k4',sec:'king',t:'احم شيخك',sum:'خطته تصيد شيخك. اكشفها ووقفها',f:d=>d.kind==='trap',h:'حبته الضحية ممكن تكون طعم',x:'شيخك مجبور ياكل حتى لو من آخر اللوحة، وهو يعرف هالشي. يعطيك حبة توديك لمكان ينصاد فيه شيخك.\nقبل كل حركة: على أي خط يقدر يجر شيخك؟'},
 {id:'d6',t:'شيخه يجهز ضربة',sum:'شيخه يضرب من بعيد. سد عليه الخط',f:d=>d.kind==='king',h:'امش مع خطوطه',x:'الشيخ يضرب إذا لقى حبة وراها خانة فاضية، ولو من آخر اللوحة.\nشوف صفه وعموده، وشنو التضحية اللي تفتح له خط ثاني.'}];
// --- الشيخ: شلون تستعمله (tools/mine-king.js) ---
const KFN=new URL('./data/king-raw.json',import.meta.url),KR=(fs.existsSync(KFN)?JSON.parse(fs.readFileSync(KFN)):{items:[],drills:[]}),kt=t=>KR.items.filter(d=>okp(d)&&d.kt===t),few=(l,m=2)=>{const n={};return l.filter(d=>(n[spot(d)]=(n[spot(d)]||0)+1)<=m)};
const kun=(id,t,sum,ask,h,x,list,n,extra={})=>{if(list.length<4)return;const e=list.splice(1,1)[0];if(!used.includes(e.pos))used.push(e.pos);add({id,sec:'king',t,sum,ask,idea:[{h,pos:e.pos,ar:ar3(e),...(e.steps.length>1?{demo:demo(e)}:{}),t:x}],items:list.slice(0,n),...extra})};
const kpos=pick(few(kt('pos').sort((a,b)=>b.gap-a.gap)),11),kfork=(K=>[...pick(kt('fork').filter(d=>d.steps.length===2).sort((a,b)=>b.gap-a.gap),6,9,K),...pick(kt('fork').filter(d=>d.steps.length>2).sort((a,b)=>a.steps.length-b.steps.length),6,9,K)])(new Set());
kun('k1','وين توقف شيخك؟','مكان واحد أحسن من الباقي','وين أحسن مكان لشيخك؟','صار عندك شيخ. وين يوقف؟','الشيخ يمشي بصفه وعموده لآخرهم. دور خط مفتوح يراقب منه حباته، وما تقدر حبة تلصق فيه ووراه خانة فاضية.\nبالطرف ما ينأكل من الجنب.',kpos,10);
kun('k2','هدد وبعدها كل','حركة هادية بالشيخ، والأكلة جاية','حرك شيخك حركة تكسب','لا تستعجل، جهز الأكلة','حرك شيخك لخانة يهدد منها حبتين، أو حبة ما تنحمى. هو يحمي وحدة، وإنت تاكل الثانية.\nدور حبة وراها خانة فاضية على نفس صفك أو عمودك.',kfork,11);
kun('k3','أي طريق ياكل؟','شيخك لازم ياكل. وين توقفه؟','شيخك لازم ياكل. أي طريق؟','شوف وين بتوقف قبل لا تاكل','بعد الأكل يقدر شيخك يوقف بأكثر من خانة، وأحيانا عنده أكثر من طريق.\nاختار الخانة اللي ما ياكلك فيها، أو تخليك تاكل مرة ثانية.',guard(()=>true,13,few(kt('cap').sort((a,b)=>Math.min(3,b.me)-Math.min(3,a.me)||b.gap-a.gap),1).sort((a,b)=>a.me-b.me)).map(d=>({...d,route:1})),12);
const kend=(K=>pick(kt('end').sort((a,b)=>a.steps.length-b.steps.length||a.n-b.n),11,5,K))(new Set());
kun('k5','خلصها بالشيخ','حبات قليلة وشيخك معك. لا تضيعها','شلون تفوز فيها؟','وقف حبته، وبعدها صيد','بآخر اللعبة شيخك يمسك صف كامل وما يخلي حبة تعدي.\nوقف اللي بتوصل أول، وبعدها صيد الباقي وحدة وحدة، وخل حبتك توصل.',kend,10,KR.drills.length?{drills:KR.drills.slice(0,4)}:{});
for(const D0 of defs){const l=guard(D0.f,13,DF,/^d[12]$/.test(D0.id));if(l.length<+(process.env.MIN||4))continue;const e=l.splice(Math.max(1,l.findIndex(d=>(d.th?.length||0)>=3)),1)[0];add({id:D0.id,sec:D0.sec||'def',t:D0.t,sum:D0.sum,...(D0.ask?{ask:D0.ask}:{}),idea:[{h:D0.h,pos:e.pos,...(e.th?{ar:e.th.slice(0,3).map((c,k)=>[c,k%2?1:-1,k+1]),demo:e.th,first:-1}:{ar:[[e.steps[0].best,1]],no:nums(e.bad).slice(-1)}),t:D0.x}],items:l.map(d=>({...dslim(d),def:1}))})}
// --- النهايات (من الحل الكامل) ---
const E3=k=>D.end[k].items.filter(okp).filter(i=>i.steps.slice(0,-1).every(s=>s.ok.length<=2)).map(i=>({...tally(i),exact:1}));const ex=(k,f,n)=>pick(E3(k).filter(f||(()=>1)),n,2,new Set(),true).map(d=>({...slim(d),exact:1}));
const dr=(k,lo,hi,n)=>{const l=D.end[k].drill.filter(d=>d.dtw>=lo&&d.dtw<=hi).sort((a,b)=>a.dtw-b.dtw);const o=[];for(let i=0;i<n&&l.length;i++)o.push(l[Math.floor(i*(l.length-1)/Math.max(1,n-1))]);return[...new Set(o)].map(d=>({pos:d.pos,goal:'win',max:Math.ceil(d.dtw/2)*2+8}))};
const kx=E3('KKvK')[0];used.push(kx.pos);
add({id:'e1',sec:'end',t:'شيخين ضد شيخ',sum:'فوز بـ ٩٩٫٨٪ من الأوضاع',ask:'فيه حركة وحدة بس تفوز',exact:1,
 idea:[{h:'فايز، بس لازم تعرف الطريقة',pos:kx.pos,ar:ar3(kx),demo:demo(kx),t:'إذا الدور عليك، تفوز بـ ٩٩٫٨٪ من الأوضاع، وأطولها ٨ حركات.\nالطريقة: شيخ طعم (١)، ياكله (٢)، والثاني على نفس الخط ياكله (٣).'},
  {h:'المسافة هي السر',pos:kx.pos,t:'شيخك الثاني لازم يقدر ياكله بأي خانة يوقف فيها ورا الطعم.\nإذا أكل وما رديت على طول، تصير وحدة ضد وحدة: تعادل.'}],
 items:ex('KKvK',null,6),drills:dr('KKvK',9,15,4)});
const mk=E3('KMvK')[0];used.push(mk.pos);
add({id:'e2',sec:'end',t:'شيخ وحبة ضد شيخ',sum:'فوز بـ ٩٧٪، بس ممكن يطول',ask:'فيه حركة وحدة بس تفوز',exact:1,
 idea:[{h:'وصّل الحبة، أو خلها طعم',pos:mk.pos,ar:ar3(mk),demo:demo(mk),t:'تفوز بـ ٩٧٪ من الأوضاع إذا الدور عليك، وبعضها يحتاج ٢٧ حركة.\nخطتين: وصّل الحبة وتصير شيخين، أو خلها طعم وشيخك ياكل.'}],
 items:ex('KMvK',null,6),drills:dr('KMvK',9,25,4)});
const mm=E3('MMvM').find(d=>d.steps.length===2)||E3('MMvM')[0];used.push(mm.pos);
add({id:'e3',sec:'end',t:'حبتين ضد حبة',sum:'٨١٪ فوز. الدور هو كل شي',ask:'فيه حركة وحدة بس تفوز',exact:1,
 idea:[{h:'لا تستعجل عليه',pos:mm.pos,ar:ar3(mm),demo:demo(mm),t:'تفوز بـ ٨١٪ من الأوضاع إذا الدور عليك، والباقي تعادل.\nقرّب عليه بهدوء، وخله هو اللي ينجبر يلاصق حبتك.'}],
 items:ex('MMvM',d=>d.steps.length>=2,8),drills:dr('MMvM',9,27,4)});
const km=E3('KMvM')[0];used.push(km.pos);
add({id:'e4',sec:'end',t:'شيخ وحبة ضد حبة',sum:'١٠٠٪ فوز. لا تضيعها بالتعادل',ask:'فيه حركة وحدة بس تفوز بسرعة',exact:1,
 idea:[{h:'الغلطة الوحيدة: وحدة ضد وحدة',pos:km.pos,ar:ar3(km),demo:demo(km),t:'كل الأوضاع فايزة إذا الدور عليك.\nاللي يضيعها: ياكل منك وحدة وما ترد عليه على طول.'}],
 items:ex('KMvM',null,6),drills:dr('KMvM',9,17,3)});
const g8=G.filter(d=>d.n<=11&&(quiet(d)||net(d)>0)).sort((a,b)=>a.n-b.n),gx=g8.shift();used.push(gx.pos);
add({id:'e5',sec:'end',t:'نهايات من مباريات',sum:'من ٤ إلى ١١ حبة على اللوحة',ask:'شنو أحسن حركة؟',
 idea:[{h:'احسب، لا تخمن',pos:gx.pos,ar:ar3(gx,1),t:'١. فيه أكلة إجبارية له؟\n٢. منو يوصل آخر صف أول؟\n٣. منو بتخلص حركاته؟'}],
 items:pick(g8,10)});
// نتيجة الفحص الأخير (tools/after.js): وين يوصل الوضع بعد التمرين، والتكملة
const AFN=new URL('./data/after.json',import.meta.url),AF=fs.existsSync(AFN)?JSON.parse(fs.readFileSync(AFN)):{};const fin=d=>{const a=AF[d.pos+'|'+d.steps.length];if(!a)return d;if(a.def)return{...d,steps:[{ok:a.def.ok,best:a.def.ok[0],...(a.def.also.length?{also:a.def.also}:{})}],...(a.tha?{tha:a.tha}:{}),af:a.af,ln:a.ln};const has=(l,k,c)=>(l||[]).some(x=>x[0]===k&&x[1]===c);return{...d,steps:d.steps.map((s,k)=>{const al=s.ok.filter(c=>has(a.also,k,c));return{...s,ok:s.ok.filter(c=>!has(a.also,k,c)&&!has(a.drop,k,c)),...(al.length?{also:al}:{})}}),...(a.tha?{tha:a.tha}:{}),af:a.af,ln:a.ln}};
for(const u of KP){const i=U.findIndex(x=>x.id===u.id);if(i>=0)U[i]={...u,kept:1};else U.push({...u,kept:1})}
const OD=['k1','k2','k3','h3','k4','k5','d1','d5','d2','d3','d6','d4','p4','h4'],so=u=>S.findIndex(s=>s.id===u.sec)*100+Math.max(0,OD.indexOf(u.id));U.sort((a,b)=>so(a)-so(b));
const out=U.filter(u=>u.items.length>=(+process.env.MIN||3)).map(({kept,...u})=>kept?u:({...u,items:u.items.map(d=>fin(d.exact?d:d.def?(({def,...x})=>x)(d):slim(d)))}));
fs.writeFileSync(new URL('../js/train-data.js',import.meta.url),'// ملف مولد من tools/build-train.js. كل الحلول مستخرجة ومفحوصة بالمحرك\nexport const SECTIONS='+JSON.stringify(S)+';\nexport const UNITS=[\n'+out.map(u=>JSON.stringify(u)).join(',\n')+'\n];\n');
for(const u of U)console.log(u.id,u.t,'تمارين',u.items.length,'خطوات',u.items.map(i=>i.steps.length).join(''),'تدريب',(u.drills||[]).length);

