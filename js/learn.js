// التعليم: وحدات (افتتاحيات، استراتيجيات، ضربات، نهايات). كل وحدة: فكرة، خطة، تمارين، وتدريب حر
import {ic} from './art.js';
import {SCREENS,$,app,bar,btn,toast,wait,go,swap} from './ui.js';
import {Board,COL} from './board.js';import {Picker,playMove} from './picker.js';
import {parse,format,START,legalMoves,applyMove,promotes,result,count} from './rules.js';
import {ar,pieces,why,wrong,stopped} from './explain.js';
import {SECTIONS,UNITS} from './train-data.js';
import {aux} from './ai.js';import {newGame} from './game.js';import {S,save,track,today,onTime,dayKey,tag} from './store.js';import {play,buzz} from './sound.js';import {say as speak} from './speak.js';
const code=m=>m.path.join('-'),nums=c=>c.split('-').map(Number),find=(b,s,c)=>legalMoves(b,s).find(m=>code(m)===c);
const mins=()=>Math.floor(today().learn/60);
export const minText=n=>n===0?'أقل من دقيقة':n===1?'دقيقة':n===2?'دقيقتين':n<=10?`${ar(n)} دقايق`:`${ar(n)} دقيقة`;
const mv$=n=>n===1?'حركة وحدة':n===2?'حركتين':n<=10?`${ar(n)} حركات`:`${ar(n)} حركة`;
const pill=()=>`<span class="tp" id="tp">${ic('clock',19)}<b>${minText(mins())}</b></span>`;
// التقدم
const P=id=>S.train[id]||(S.train[id]={});
// تقدم كل تمرين محفوظ بوضعيته، مو برقمه: لو تغير ترتيب التمارين ما يخرب
const ik=it=>tag(it.pos),parts=u=>[...(u.line?['L']:[]),...u.items.map(ik),...(u.drills||[]).map((_,i)=>'d'+i)];
export const doneOf=u=>parts(u).filter(k=>S.train[u.id]?.[k]).length;
export const nextUnit=()=>UNITS.find(u=>doneOf(u)<parts(u).length)||UNITS[0];
// === راجع غلطاتك: يدخل بغلطتين بنفس التمرين، أو إذا طلع السهم، أو بالزر. يرجع كل يوم، وينشال بعد ٣ أيام تدريب ورا بعض ===
const GAPS=[1,1,1],dayIn=n=>{const d=new Date();return dayKey(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n))};
const byPos=new Map(UNITS.flatMap(u=>u.items.map(it=>[it.pos,{...it,ask:u.ask}])));
const missed=()=>Object.entries(S.miss).filter(([p])=>byPos.has(p)).sort((a,b)=>a[1].due<b[1].due?-1:1);
export const dueItems=()=>{const t=dayKey();return missed().filter(([,m])=>m.due<=t).map(([p])=>byPos.get(p))};
function slipOn(pos){S.miss[pos]={b:0,due:dayIn(GAPS[0])};delete S.err[pos];save()}
// ترجع true إذا هذي الغلطة الثانية ودخل المراجعة
function mistake(pos){if(S.err[pos]){slipOn(pos);return true}S.err[pos]=1;save();return false}
const dueNow=pos=>!!S.miss[pos]&&S.miss[pos].due<=dayKey(),lastDay=pos=>dueNow(pos)&&S.miss[pos].b===GAPS.length-1;
// يوم تدريب ينحسب. يرجع رقم اليوم، وبعد الثالث ينشال
function recall(pos){const b=S.miss[pos].b+1;delete S.err[pos];if(b>=GAPS.length)delete S.miss[pos];else S.miss[pos]={b,due:dayIn(GAPS[b])};save();return b}
const exs=n=>n===1?'تمرين واحد':n===2?'تمرينين':n<=10?`${ar(n)} تمارين`:`${ar(n)} تمرين`;
function dueText(){const d=dueItems().length,m=missed();if(d)return`${exs(d)} ${d===1?'جاهز':d===2?'جاهزين':'جاهزة'} اليوم`;if(!m.length)return'يدخله اللي تغلط فيه مرتين، أو تحطه بنفسك';
  const [y,mo,dd]=m[0][1].due.split('-').map(Number),n=new Date(),k=Math.round((Date.UTC(y,mo-1,dd)-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/864e5);return`${exs(m.length)} بالقائمة. الجاي ${k===1?'باجر':k===2?'بعد يومين':`بعد ${ar(k)} أيام`}`}
SCREENS.learn=()=>{
  const nx=nextUnit(),open=new Set([nx.sec]);
  const draw=()=>{app.innerHTML=`${bar('التعليم',pill())}<main class="list"><div class="gap"></div><button class="rv card ${dueItems().length?'due':''}" data-a="rev"><span class="mi">${ic('new',25)}</span><span class="mt"><b>راجع غلطاتك</b><span>${dueText()}</span></span>${dueItems().length?`<em>${ar(dueItems().length)}</em>`:''}</button>${SECTIONS.map(s=>{const U=UNITS.filter(u=>u.sec===s.id),n=U.reduce((a,u)=>a+parts(u).length,0),d=U.reduce((a,u)=>a+doneOf(u),0),o=open.has(s.id);
    return `<section class="stg card"><button class="sh1" data-a="st" data-v="${s.id}" aria-expanded="${o}"><span class="mi" style="background:${s.c}">${ic(s.ic,25)}</span><span class="mt"><b>${s.t}</b><span>${s.s}</span></span><em>${d===n?ic('ok',22,3):d?`${ar(d)} من ${ar(n)}`:`${ar(U.length)} وحدات`}</em></button>${o?U.map(u=>{const t=parts(u).length,k=doneOf(u);return `<button class="un ${u===nx?'c':''}" data-a="open" data-v="${u.id}"><span class="mt"><b>${u.t}</b><span>${u.sum}</span></span><span class="ring" style="--p:${k/t}"><i>${k===t?ic('ok',17,3.4):k?ar(k):''}</i></span></button>`}).join(''):''}</section>`}).join('')}</main>`};
  draw();return{on:{rev(){if(dueItems().length)go('unit',{id:'_rev'});else toast(missed().length?dueText():'ما عندك غلطات للحين')},st(v){open.has(v)?open.delete(v):open.add(v);draw()},open(v){go('unit',{id:v})}}};
};
SCREENS.unit=pr=>{
  const id=pr.id,old=pr.resume,rev=id==='_rev',ok1=old?.ok1||new Set(),slips=old?.slips||new Set(),errs=old?.errs||new Set(),note=old?.note||new Map(),gone=old?.gone||new Map(),seen=old?.seen||new Set();let sol=-1,read=false;delete pr.resume;
  const u=rev?{id,t:'راجع غلطاتك',idea:[],items:old?.items||dueItems()}:UNITS.find(x=>x.id===id);if(rev&&!u.items.length){queueMicrotask(()=>history.back());return{}}
  const tabs=rev?[['items','راجع غلطاتك']]:[['idea','الفكرة'],...(u.line?[['line','الخطة']]:[]),['items','تمارين'],...(u.drills?.length?[['drill','تدريب حر']]:[])];
  let ph='idea',si=0,i=0,alive=true,run=0,b=parse(START),side=1,last=[],helped=0,st=null,auto=false;track('learn');
  app.innerHTML=`${bar(rev?'المراجعة':u.t.length>10?SECTIONS.find(s=>s.id===u.sec).t:u.t,pill())}<main class="play les"><div class="gap"></div><div class="s3" id="s3"></div><div class="bwrap" id="bd"></div><div class="pk" id="pk" role="group" aria-label="اختار التمرين" hidden></div><div id="tx" aria-live="polite"></div></main><div class="row btns" id="lb"></div>`;
  const off=onTime(()=>{const e=$('#tp b');if(e)e.textContent=minText(mins())});
  const board=new Board($('#bd'),q=>{if(picker.b)picker.tap(q)});
  const picker=new Picker({board,side:1,base:()=>({last}),onMove:m=>moved(m),onBad:()=>toast(picker.legal[0]?.caps.length?'لازم تاكل بالحبة المحددة':'هالحبة ما عندها حركة')});
  const head=()=>{$('#s3').style.gridTemplateColumns=`repeat(${tabs.length},1fr)`;$('#s3').innerHTML=tabs.map(([k,t])=>`<button data-a="ph" data-v="${k}" class="${k===ph?'c':''}" aria-pressed="${k===ph}">${t}</button>`).join('')};
  const card=(h,p,c='',pl='')=>{$('#tx').innerHTML=`<div class="card ${c}">${pl?`<div class="hd"><h2>${h}</h2>${pl}</div>`:`<h2>${h}</h2>`}${p?`<p>${p}</p>`:''}</div>`;strip()};
  // زر المراجعة: يحط التمرين أو يشيله
  const tog$=()=>{const x=!!S.miss[u.items[i].pos],t=x?'شيله من المراجعة':rev?'رجعه للمراجعة':'حطه بالمراجعة';return`<button class="rvb" data-a="tog" aria-label="${t}">${ic(x?'x':'new',17,2.6)}<span>${rev?t.split(' ')[0]:t}</span></button>`};
  // أرقام التمارين تحت اللوحة: اضغط أي رقم وترجع له بأي وقت
  const isOk=k=>rev?ok1.has(k):!!P(id)[ph==='items'?ik(u.items[k]):'d'+k];
  const strip=()=>{const e=$('#pk'),L=ph==='items'?u.items:ph==='drill'?u.drills:null;e.hidden=!L;if(!L)return;if(e.dataset.k!==ph){e.dataset.k=ph;e.innerHTML=L.map((_,k)=>`<button data-a="pick" data-v="${k}">${ar(k+1)}</button>`).join('')}
    [...e.children].forEach((x,k)=>{x.className=(isOk(k)?'dn ':'')+(k===i?'c':'');x.setAttribute('aria-label',`تمرين ${ar(k+1)}${isOk(k)?'، خلصته':''}`);k===i?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current')});if(e.scrollWidth>e.clientWidth)e.children[i].scrollIntoView({block:'nearest',inline:'center'})};
  const foot=h=>{$('#lb').innerHTML=h};
  const live=on=>{if(on){picker.side=1;picker.reset(legalMoves(b,1),b)}else{picker.reset([],null);board.mark({last})}};
  const put=(nb,l=[])=>{b=nb;last=l;board.set(b);board.arrows([])};
  const undone=()=>(ph==='items'?u.items:u.drills).findIndex((_,k)=>!isOk(k)),more=()=>btn('nxO','كمّل اللي باقي','next','p');
  async function anim(m,s,fast){const r=run;board.mark({});board.arrows([]);await playMove(board,b,m,{fast});if(!alive||r!==run)return;b=applyMove(b,m);last=[m.from,m.to];board.mark({last})}
  // === الفكرة ===
  async function idea(demo=false){
    const r=++run,x=u.idea[si];ph='idea';head();live(false);put(parse(x.pos));
    const A=(x.ar||[]).map(([p,w,n])=>({p:nums(p),col:w===1?COL.me:COL.op,dash:w!==1,n}));const rest=()=>{put(parse(x.pos));board.mark({good:x.good||[]});board.arrows(A,{x:x.x||[],no:x.no||[]})};rest();
    card(x.h||u.t,x.t.replace(/\n/g,'<br>'));foot((x.demo?btn('re','شوفها تتحرك','play'):si?btn('pv','اللي قبلها','back'):'')+btn('nx',si<u.idea.length-1?'التالي':u.line?'العب الخطة':'للتمارين','next','p'));
    if(!demo||!x.demo)return;let s=x.first||1;await wait(300);for(const c of x.demo){if(!alive||r!==run)return;const m=find(b,s,c);if(!m)break;await anim(m,s);await wait(650);s=-s}await wait(1400);if(alive&&r===run)rest()}
  // === الخطة: يلعبها من البداية ===
  async function plan(k=0){
    const r=++run,L=u.line;ph='line';head();side=L.first;let x=parse(START),s=L.first;for(let j=0;j<k;j++){x=applyMove(x,find(x,s,L.plies[j]));s=-s}put(x);st={k};helped=0;
    while(s!==1&&st.k<L.plies.length){live(false);await wait(420);if(!alive||r!==run)return;await anim(find(b,s,L.plies[st.k]),s);if(!alive||r!==run)return;st.k++;s=1}
    askLine()}
  const mineNo=k=>u.line.plies.slice(0,k+1).filter((_,j)=>((j%2?-1:1)*u.line.first)===1).length;
  function askLine(pre=''){const L=u.line;if(st.k>=L.plies.length){P(id).L=1;save();play('ok');fin={b,last};return lineEnd()}
    side=1;const n=L.notes[st.k]||'';card(`حركتك ${ar(mineNo(st.k))}`,`${pre?`<b class="ok1">${pre}</b><br>`:''}${n}`);foot(btn('help','ساعدني','bulb','p'));live(true)}
  const lineEnd=()=>{live(false);card('خلصت الخطة',u.line.end,'gr');foot(btn('ln','عيدها','new','v')+btn('on','كمّل اللعبة','play','v')+btn('toEx','للتمارين','next','p'))};
  // === تمرين ===
  const start=n=>{errs.delete(n);seen.delete(n);item(n)};
  function item(n=i,k=0){run++;i=n;sol=-1;read=false;ph='items';head();const it=u.items[i];if(it.th&&!seen.has(i))return readIt(it);let x=parse(it.pos);for(let j=0;j<k;j++){x=applyMove(x,find(x,1,it.steps[j].best));x=applyMove(x,find(x,-1,it.steps[j].reply))}
    put(x,k?[]:it.last?nums(it.last).filter((_,z,a)=>z===0||z===a.length-1):[]);st={k};helped=0;
    card(k?'كمّل':it.th?'وقف خطته':lastDay(it.pos)?'هذي آخر مرة!':it.h||it.ask||u.ask||'أحسن حركة لك؟',k?`باقي ${mv$(it.steps.length-k)} لين تخلص الضربة.`:(lastDay(it.pos)?'<b class="ok1">حله اليوم وينشال من المراجعة.</b><br>':'')+(it.t||(it.steps.length>1?`إنت الأزرق. الحل ${mv$(it.steps.length)} ورا بعض.`:it.th?'الدور عليك. العب حركة تخرب عليه السهم الأحمر.':'إنت الأزرق، والدور عليك.')),'',rev?tog$():'');foot(btn('help','ساعدني','bulb','p'));live(true);if(it.th)board.arrows(arT(it.th.slice(0,1)))}
  // === الدفاع: اقرا خطته أول، وبعدها وقفها ===
  const arT=(t,n)=>t.map((c,k)=>({p:nums(c),n:n?k+1:0,col:k%2?COL.me:COL.op,dash:k%2===0})),ends=c=>nums(c).filter((_,z,a)=>z===0||z===a.length-1);
  function readIt(it){read=true;put(parse(it.pos),it.last?ends(it.last):[]);helped=0;
    card(lastDay(it.pos)?'هذي آخر مرة!':'شنو يبي يسوي؟','لو كان الدور عليه الحين، شنو ضربته؟ حرك الحبة الحمرا.','',rev?tog$():'');foot(btn('help','ساعدني','bulb','p'));picker.side=-1;picker.reset(legalMoves(b,-1),b)}
  async function readMove(m,b0){const it=u.items[i],r=run;live(false);
    if(it.tha?.includes(code(m))){last=[m.from,m.to];board.mark({last});play('move');retry=()=>item(i);card('هذي بعد تكسبه حبة','بس عنده خطة أقوى منها. دورها.');return foot(btn('retry','جرب الثانية','undo','p'))}
    if(!it.thOk.includes(code(m))){errs.add(i);const inn=mistake(it.pos)&&!slips.has(i);if(inn)into();last=[m.from,m.to];board.mark({last});play('bad');buzz(60);retry=()=>item(i);const x=applyMove(b0,m),c=legalMoves(x,-1)[0]?.caps.length;
      card('مو هذي خطته',`${legalMoves(b0,-1)[0].caps.length?'عنده أكلة أقوى منها. شوف كل طرقه.':it.give?'فيه أقوى منها: دور حبة يضحي فيها، تجبرك تاكل وتفتح له طريق.':'فيه أقوى منها: دور حركة تفتح له طريق.'}${inn?' '+note.get(i)+'.':''}`,'rd');return foot(btn('retry','عيد المحاولة','undo','p'))}
    b=applyMove(b0,m);last=[m.from,m.to];board.mark({last});await showPlan(it,code(m)===it.th[0]?1:0,r)}
  async function showPlan(it,k,r){if(!k)put(parse(it.pos));card('هذي خطته','شوفها لآخرها.');foot('');let s=k%2?1:-1;for(const c of it.th.slice(k)){await wait(520);if(!alive||r!==run)return;const m=find(b,s,c);if(!m)break;await anim(m,s);if(!alive||r!==run)return;s=-s}
    play('ok');card('كشفت خطته!',`${it.give?`يضحي ${it.give>2?'بـ':'ب'}${pieces(it.give)}، وياكل منك ${pieces(it.get)}`:it.get?`ياكل منك ${pieces(it.get)}`:'يفتح طريقه'}${it.gk?'، ومنهم شيخك':''}${it.cr?'، ويصير شيخ':''}. الحين ارجع ووقفها.`,'gr');foot(btn('plan2','عيدها','new','v')+btn('stopIt','وقف خطته','shield','p'))}
  // === تدريب حر ضد أقوى دفاع ===
  function drill(n=0){run++;i=n;ph='drill';head();const d=u.drills[i];put(parse(d.pos));st={n:0,h:[],seen:{}};helped=0;
    card(d.goal==='win'?'فوز بهالوضع':'اطلع بتعادل',d.t||(d.goal==='win'?`الوضع فايز لك إذا لعبت صح. عندك ${mv$(d.max)}.`:`إنت أضعف. اصمد ${mv$(d.max)}، أو وصلها تعادل.`));foot(btn('hintd','ساعدني','bulb','p'));live(true)}
  async function drillMove(m){const r=run,d=u.drills[i],k=()=>b.join()+side;st.h.push({b,side:1});b=applyMove(b,m);last=[m.from,m.to];st.n++;board.arrows([]);
    const fin=s=>{const q=b.join()+s;st.seen[q]=(st.seen[q]||0)+1;return result(b,s)||(st.seen[q]>=3?{winner:0,why:'repeat'}:null)};let e=fin(-1);
    if(!e){live(false);card('الخصم يفكر','يلعب أقوى دفاع عنده.');let mv;try{mv=(await aux.ask('move',{b,side:-1,hist:st.h.slice(-30),level:9,ply:40,game:'d'+u.id+i})).move}catch{}if(!alive||r!==run)return;const x=mv&&find(b,-1,code(mv))||legalMoves(b,-1)[0];st.h.push({b,side:-1});await anim(x,-1);if(!alive||r!==run)return;e=fin(1)}
    const win=d.goal==='win';
    if(e){const okk=win?e.winner===1:e.winner>=0;if(okk){P(id)['d'+i]=1;save();play('win');live(false);card(e.winner===1?'فزت!':'تعادل، وهذا المطلوب',`خلصتها بـ ${mv$(st.n)}.`,'gr');return foot(btn('drA','عيده','new')+(i<u.drills.length-1?btn('drN','اللي بعده','next','p'):undone()>=0?more():next$()))}
      play('bad');live(false);card(e.winner===0?'تعادل':'خسرت',{one:'بقت حبة ضد حبة. لا تبدّل لين تصير وحدة ضد وحدة.',repeat:'تكرر نفس الوضع ٣ مرات. غيّر خطتك.',blocked:'ما بقت لك حركة.',pieces:'خلصت حباتك.'}[e.why],'rd');return foot(btn('drA','عيد المحاولة','undo','p'))}
    if(st.n>=d.max){if(!win){P(id)['d'+i]=1;save();play('win');live(false);card('صمدت!',`${mv$(st.n)} وما قدر عليك. الوضع تعادل.`,'gr');return foot(btn('drA','عيده','new')+(i<u.drills.length-1?btn('drN','اللي بعده','next','p'):undone()>=0?more():next$()))}
      live(false);play('bad');card('خلصت الحركات','الوضع للحين فايز، بس تقدر تخلصه أسرع.','rd');return foot(btn('drC','كمّل','next')+btn('drA','من جديد','undo','p'))}
    card(win?'كمّل عليه':'اصمد',`باقي لك ${mv$(d.max-st.n)}.`);foot(btn('hintd','ساعدني','bulb','p'));live(true)}
  // === بعد كل حركة ===
  async function moved(m){const c=code(m),r=run,b0=b;
    if(read)return readMove(m,b0);
    if(ph==='drill')return drillMove(m);
    if(ph==='line'){const L=u.line,want=L.plies[st.k];if(c===want){b=applyMove(b,m);last=[m.from,m.to];const w=L.why?.[st.k]||why(b0,1,m,[],'الخصم').s;st.k++;if(st.k<L.plies.length){live(false);await wait(380);if(!alive||r!==run)return;await anim(find(b,-1,L.plies[st.k]),-1);if(!alive||r!==run)return;st.k++}return askLine(w+'.')}
      return bad(b0,m,want,()=>plan(st.k),true)}
    const it=u.items[i],s=it.steps[st.k];if(s.also?.includes(c)){retry=()=>item(i,st.k);live(false);last=[m.from,m.to];board.mark({last});play('move');card(it.th?'توقف خطته بعد':'حركة قوية بعد',it.th?'بس فيه أهدى منها، ما تخسر فيها شي. جربها.':'بس فيه وحدة أوضح تكمل للأخير. جربها.');return foot(btn('retry','جرب الثانية','undo','p'))}
    if(!s.ok.includes(c))return bad(b0,m,s.best,()=>item(i,st.k));
    b=applyMove(b,m);last=[m.from,m.to];const end=st.k>=it.steps.length-1||c!==s.best;
    if(!end){live(false);await wait(420);if(!alive||r!==run)return;await anim(find(b,-1,s.reply),-1);if(!alive||r!==run)return;st.k++;helped=0;card('صح، كمّل',`باقي ${mv$(it.steps.length-st.k)}.`);foot(btn('help','ساعدني','bulb','p'));return live(true)}
    // خلص التمرين
    if(rev)ok1.add(i);else P(id)[ik(it)]=1;
    if(!slips.has(i)){if(dueNow(it.pos)){const d=recall(it.pos);note.set(i,d>=GAPS.length?'تدربت عليه ٣ أيام، وانشال من المراجعة':`يوم ${ar(d)} من ٣ بالمراجعة، يرجع لك باجر`)}else if(!errs.has(i))delete S.err[it.pos]}save();play('ok');fin={b,last,main:c===s.best,m:c};solved();speak('صح')}
  // كرت الحل: يطلع بعد الحل، ولما يرجع من "كمّل اللعبة"
  let fin=null;
  const lead=a=>a.w?'وإذا كملت صح تفوز':a.m>0?`وبعد ${ar(a.n)} حركة إنت متقدم ${pieces(a.m)}`:a.s>=90?`وبعد ${ar(a.n)} حركة وضعك أقوى منه`:`وبعد ${ar(a.n)} حركة إنت وياه متعادلين`;
  function solved(){const it=u.items[i];sol=i;live(false);const f=parse(it.pos),m0=find(f,1,it.steps[0].best),ln=[];let x=applyMove(f,m0),q=-1;for(let j=0;j<it.steps.length;j++){for(const z of j?[it.steps[j].best,it.steps[j].reply]:[it.steps[0].reply]){if(!z)continue;const y=find(x,q,z);if(!y)break;ln.push(y);x=applyMove(x,y);q=-q}}
    const sum=[it.me?`أكلت ${pieces(it.me)}${it.he?` مقابل ${pieces(it.he)}`:''}`:'',it.cr?'وصارت عندك شيخ':'',it.win?'والخصم خلص':''].filter(Boolean).join('، '),over=!!result(b,-1);
    card(it.th?'وقفت خطته!':'صح!',!fin.main&&it.steps.length>1?['هذي بعد حركة قوية، ونفس المكسب',note.get(i)].filter(Boolean).join('. ')+'.':[it.th?stopped(f,find(f,1,fin.m),it.th,it.get):sum||why(f,1,m0,ln,'الخصم').s,it.af&&!over?lead(it.af):'',note.get(i)].filter(Boolean).join('. ')+'.','gr',tog$());
    foot((over?'':btn('aft','شنو بعدها؟','search','v')+btn('on','كمّل اللعبة','play','v'))+nextB())}
  const nextB=()=>i<u.items.length-1?btn('nxI','اللي بعده','next','p'):undone()>=0?more():u.drills?.length?btn('toDr','للتدريب الحر','next','p'):next$();
  const next$=()=>{if(rev)return btn('back','خلصت المراجعة','ok','p');const n=UNITS[UNITS.indexOf(u)+1];return n?btn('nxU','الوحدة اللي بعدها','next','p'):btn('back','تم','ok','p')};
  // غلط: نوريه أقوى رد للخصم
  let retry=null;
  async function bad(b0,m,want,again,plan){retry=again;let inn=false;if(ph==='items'){errs.add(i);if(mistake(u.items[i].pos)){inn=!slips.has(i);into()}}live(false);last=[m.from,m.to];board.mark({last});card('لحظة','أشوف شنو يصير بعدها...');foot('');const r=run;let j;try{j=await aux.ask('judge',{b:b0,side:1,move:m,hist:[],game:'u'+u.id+i,opt:{nodes:90000,time:1800}})}catch{}
    if(!alive||r!==run)return;
    if(plan&&j&&j.loss<45){play('move');put(b0);board.arrows([{p:nums(want),col:COL.good}]);card('حركة زينة، بس مو من هالخطة','الخطة تلعب السهم الأخضر.');return foot(btn('retry','كمّل الخطة','next','p'))}
    const w=j&&j.best?wrong(b0,1,m,j.line,j.best,j.bestLine,'الخصم'):{t:'مو هذي',s:'فيه أقوى منها',shots:0};let sd=-1;if(j?.line&&w.shots)board.arrows(j.line.slice(0,w.shots).map(y=>{const a={p:y.path,col:sd===1?COL.me:COL.op,dash:sd!==1};sd=-sd;return a}),{x:j.line[0]?.caps||[]});
    play('bad');buzz(60);card(w.t,w.s+'.'+(inn?' '+note.get(i)+'.':''),'rd');foot(btn('retry','عيد المحاولة','undo','p'))}
  const into=()=>{note.set(i,rev?'غلطت مرتين، يبدأ من اليوم الأول باجر':'دخل المراجعة، يرجع لك باجر');slips.add(i)};
  const help=c=>{helped++;const L=nums(c);board.mark({last,good:[L[0]]});if(helped>1){board.arrows([{p:L,col:COL.good}]);if(ph==='items'&&!slips.has(i)){slipOn(u.items[i].pos);into();if(rev)note.set(i,'طلبت السهم، يبدأ من اليوم الأول باجر')}}else toast(read?'خطته تبدأ من الخانة الخضرا. اضغط مرة ثانية للسهم':'ابدأ بالحبة الخضرا. اضغط مرة ثانية للسهم')};
  if(old){({ph,i,fin}=old);head();put(fin.b,fin.last);ph==='line'?lineEnd():solved()}else rev?item(0):idea();
  return{on:{pick(v){if(aux.busy)aux.stop();ph==='drill'?drill(+v):start(+v)},nxO(){const k=undone();ph==='drill'?drill(k):start(k)},
    // يحطه بالمراجعة أو يشيله، والضغطة الثانية ترجع مثل ما كان
    tog(){const pos=u.items[i].pos;if(S.miss[pos]){gone.set(i,S.miss[pos]);delete S.miss[pos];delete S.err[pos];note.set(i,'انشال من المراجعة')}else{const m=gone.get(i);S.miss[pos]=m||{b:0,due:dayIn(GAPS[0])};gone.delete(i);note.set(i,m?'رجع للمراجعة':'حطيته بالمراجعة، يرجع لك باجر')}save();play('move');if(sol===i)return solved();
      if(S.miss[pos]){ok1.delete(i);note.delete(i);return item(i)}run++;ok1.add(i);live(false);put(parse(pos));card('انشال من المراجعة','ما يرجع إلا إذا غلطت فيه مرتين، أو حطيته بنفسك.','',tog$());foot(nextB())},
    ph(v){si=0;if(rev)return;if(aux.busy)aux.stop();v==='idea'?idea():v==='line'?plan():v==='items'?item(firstOpen('i',u.items.length)):drill(firstOpen('d',u.drills.length))},
    re(){idea(true)},pv(){si--;idea()},nx(){if(si<u.idea.length-1){si++;idea()}else if(u.line)plan();else item(firstOpen('i',u.items.length))},
    ln(){plan()},toEx(){item(firstOpen('i',u.items.length))},toDr(){drill(firstOpen('d',u.drills.length))},again(){item(i)},nxI(){start(i+1)},nxU(){swap('unit',{id:UNITS[UNITS.indexOf(u)+1].id})},retry(){retry?.()},
    // يوريه التكملة بعد الحل، حركة حركة: أقوى لعب للطرفين
    async aft(){if(auto)return;const it=u.items[i],r=++run;put(fin.b,fin.last);let L=fin.main&&it.ln;if(!L){auto=true;toast('لحظة، أحسبها');try{L=(await aux.ask('hint',{b,side:-1,hist:[],plies:8,ms:2600,game:'n'+u.id+i})).line?.map(code)}catch{}auto=false;if(!alive||r!==run)return;if(!L?.length)return toast('ما قدرت أحسبها')}
      card('أقوى تكملة','هذي أحسن حركات للطرفين.','gr');let s=-1;for(const c of L){await wait(500);if(!alive||r!==run)return;const m=find(b,s,c);if(!m)break;await anim(m,s);if(!alive||r!==run)return;s=-s}
      const d=count(b,1)-count(b,-1);card('هذي أقوى تكملة',(d>0?`إنت متقدم ${pieces(d)}.`:d<0?`هو متقدم ${pieces(-d)}.`:'العدد متساوي.')+' اضغط "كمّل اللعبة" وجربها بنفسك.','gr')},
    // يكمل اللعبة ضد البوت من وضع التمرين
    on(){if(!fin)return;run++;if(aux.busy)aux.stop();pr.resume={ph,i,fin,ok1,slips,errs,note,gone,seen,items:u.items};go('game',{free:{...newGame('bot',S.level,-1),start:format(fin.b)}})},
    plan2(){run++;showPlan(u.items[i],0,run)},stopIt(){seen.add(i);item(i)},
    help(){if(!picker.b||picker.busy)return;help(read?u.items[i].th[0]:ph==='line'?u.line.plies[st.k]:u.items[i].steps[st.k].best)},
    async hintd(){if(!picker.b||picker.busy||auto)return;auto=true;const r=run,n=st.n;toast('لحظة، أحسبها');try{const j=await aux.ask('hint',{b,side:1,hist:st.h.slice(-30),plies:1,ms:1500,game:'h'+u.id+i});if(alive&&r===run&&n===st.n&&j.line?.[0])board.arrows([{p:j.line[0].path,col:COL.good}])}catch{}auto=false},
    drA(){drill(i)},drN(){drill(i+1)},drC(){st.n=0;card('كمّل عليه','العب براحتك.');foot(btn('hintd','ساعدني','bulb','p'));live(true)}},
   leave(){alive=false;run++;off();aux.stop();track(null)}};
  function firstOpen(p,n){for(let k=0;k<n;k++)if(!P(id)[p==='i'?ik(u.items[k]):p+k])return k;return 0}
};
