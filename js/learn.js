// التعليم: قائمة الدروس، والدرس نفسه (شرح، تجربة، تمارين)
import {ic} from './art.js';
import {SCREENS,$,app,bar,btn,toast,wait,go,swap} from './ui.js';
import {Board,COL} from './board.js';import {Picker,playMove} from './picker.js';
import {parse,legalMoves,applyMove,captureOptions,promotes,count} from './rules.js';
import {ar,pieces,why,wrong} from './explain.js';
import {LESSONS,STAGES} from './lessons-data.js';
import {aux} from './ai.js';import {S,save,track,today,onTime} from './store.js';import {play,buzz} from './sound.js';
export const lessonOf=id=>LESSONS.find(l=>l.id===id);
export const nextLesson=()=>LESSONS.find(l=>!S.lessons[l.id]?.done)||LESSONS[0];
const mins=()=>Math.floor(today().learn/60);
export const minText=n=>n===0?'أقل من دقيقة':n===1?'دقيقة':n===2?'دقيقتين':n<=10?`${ar(n)} دقايق`:`${ar(n)} دقيقة`;
const pill=()=>`<span class="tp" id="tp">${ic('clock',19)}<b>${minText(mins())}</b></span>`;
SCREENS.learn=()=>{
  const nx=nextLesson(),open=new Set([nx.st]);
  const draw=()=>{app.innerHTML=`${bar('التعليم',pill())}<main class="list"><div class="gap"></div>${STAGES.map((t,s)=>{const L=LESSONS.filter(l=>l.st===s),d=L.filter(l=>S.lessons[l.id]?.done).length,o=open.has(s);
    return `<section class="stg card"><button data-a="st" data-v="${s}" aria-expanded="${o}"><i>${ar(s+1)}</i><b>${t}</b><span class="${d===L.length?'g':''}">${d===L.length?ic('ok',22,3):d?`${ar(d)} من ${ar(L.length)}`:`${ar(L.length)} دروس`}</span></button>${o?L.map(l=>`<button class="ls ${l===nx?'c':''}" data-a="open" data-v="${l.id}"><span>${ar(l.id)}</span><b>${l.t}</b>${S.lessons[l.id]?.done?`<em class="g">${ic('ok',20,3)}</em>`:l===nx?'<em class="go">ابدأ</em>':ic('next',20)}</button>`).join(''):''}</section>`}).join('')}</main>`};
  draw();return{on:{st(v){v=+v;open.has(v)?open.delete(v):open.add(v);draw()},open(v){go('lesson',{id:+v})}}};
};
const TACT=['التضحية'];
function slidesOf(l){
  if(l.slides)return l.slides.map(s=>({pos:s.pos,arrows:(s.ar||[]).map(([p,w])=>({p,col:w===1?COL.me:COL.op,dash:w!==1})),no:s.no,dots:s.dots,text:s.text,move:s.ar?.length===1?s.ar[0]:null}));
  const it=l.items[0],b=parse(it.pos),line=it.line.map(x=>x.split('-').map(Number)),A=(p,i)=>({p,n:i+1,col:i%2?COL.op:COL.me,dash:i%2===1});
  if(l.threat)return[{pos:it.pos,arrows:[{p:legalMoves(b,-1)[0].path,col:COL.op,dash:true}],x:legalMoves(b,-1)[0].caps,text:l.text[0]},{pos:it.pos,arrows:[{p:line[0]}],text:l.text[1]}];
  const three=l.st===2||l.st===3||l.id===21;const solo=l.id===13||(l.id===14&&legalMoves(b,1)[0].caps.length);
  return[{pos:it.pos,arrows:three&&!solo?line.slice(0,3).map(A):[{p:line[0]}],text:solo&&l.id===14?l.text[0]:l.text[0],demo:line.slice(0,three&&!solo?3:1)}];
}
SCREENS.lesson=({id})=>{
  const l=lessonOf(id),slides=slidesOf(l);let phase=0,si=0,ei=1,alive=true,run=0,b,helped=0;track('learn');
  app.innerHTML=`${bar(l.t.length>11?'الدرس '+ar(l.id):l.t,pill())}<main class="play les"><div class="gap"></div><div class="s3" id="s3"></div><div class="bwrap" id="bd"></div><div id="tx" aria-live="polite"></div></main><div class="row btns" id="lb"></div>`;
  const off=onTime(()=>{const e=$('#tp b');if(e)e.textContent=minText(mins())});
  const board=new Board($('#bd'),q=>{if(picker.b)picker.tap(q)});let last=[];
  const picker=new Picker({board,side:1,base:()=>({last,star:item?.star??-1}),onMove:m=>done(m),onBad:q=>bad(q)});let item=null;
  const steps=()=>{$('#s3').innerHTML=['شرح','جرب بنفسك',phase===2?`تمرين ${ar(ei)} من ${ar(l.items.length-1)}`:'تمرين'].map((t,i)=>`<button data-a="ph" data-v="${i}" class="${i===phase?'c':i<phase?'d':''}">${i<phase?ic('ok',16,3):''}${t}</button>`).join('')};
  const say=(h,p,c='')=>{$('#tx').innerHTML=`<div class="card ${c}"><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>`};
  const foot=h=>{$('#lb').innerHTML=h};
  async function slide(demo=false){
    const r=++run,s=slides[si];item=null;picker.reset([],null);last=[];b=parse(s.pos);board.set(b);board.mark({dots:s.dots||[]});board.arrows(s.arrows,{no:s.no||[],x:s.x||[]});
    say(l.t,s.text.replace(/\n/g,'<br>'));steps();foot(btn('re','عيد الشرح','new')+btn('nx',si<slides.length-1?'التالي':'خلني أجرب',si<slides.length-1?'next':'','p'));
    // الأسهم تتحرك على اللوحة
    const line=s.demo||(s.move?[s.move[0]]:null);if(!line)return;let sd=s.demo?1:s.move[1];
    await wait(demo?700:2200);let x=b;for(const p of line){if(!alive||r!==run)return;const m=legalMoves(x,sd).find(m=>m.path.join()===p.join());if(!m)return;board.arrows([]);await board.move(m);if(!alive||r!==run)return;play(m.caps.length?'eat':'move');x=applyMove(x,m);board.mark({last:[m.from,m.to]});sd=-sd;await wait(650)}
    await wait(1100);if(!alive||r!==run)return;board.set(b);board.mark({dots:s.dots||[]});board.arrows(s.arrows,{no:s.no||[],x:s.x||[]});
  }
  function start(it){run++;item=it;helped=0;last=[];b=parse(it.pos);board.set(b);board.arrows([]);picker.showMust=false;
    picker.reset(l.kind==='loose'?captureOptions(b,1):l.kind==='star'?legalMoves(b,1):legalMoves(b,1),b);
    say(phase===1?'دورك: جربها بنفسك':l.ask,phase===1?l.ask:'إنت الأزرق، والدور عليك.');steps();foot(btn('help','ساعدني','bulb','p'))}
  const reach=(b,star)=>{const seen=new Set(),st=[b];while(st.length){const x=st.pop(),k=x.join();if(seen.has(k))continue;seen.add(k);if(x[star]>0)return true;for(const m of legalMoves(x,1))st.push(applyMove(x,m));if(seen.size>4000)return true}return false};
  function bad(q){const L=legalMoves(b,1);
    if(L[0]?.caps.length){const n=captureOptions(b,1).filter(m=>m.from===q);toast(n.length?'هالحبة تاكل، بس مو أكبر عدد':'هالحبة ما تقدر تاكل. دور اللي جنبها خصم ووراه خانة فاضية')}
    else toast('هالحبة ما عندها حركة')}
  async function done(m){
    const it=item,r=run,x0=b,code=m.path.join('-');last=[m.from,m.to];
    if(l.kind==='star'){b=applyMove(b,m);if(b[it.star]>0)return good('وصلت!',promotes(x0,m)?'وصلت آخر صف، فصارت شيخ.':'');if(!reach(b,it.star))return miss('ضاع الطريق','الحبة ما ترجع ورا. فكر قبل كل خطوة قدام.');picker.reset(legalMoves(b,1),b);return}
    if(l.kind==='loose'&&!legalMoves(x0,1).some(y=>y.path.join('-')===code)){const mx=legalMoves(x0,1)[0].caps.length;return miss(`هذا ياكل ${pieces(m.caps.length)} بس`,`فيه طريق ياكل ${pieces(mx)}، والقانون يجبرك تاخذه.`)}
    if(!it.ok||it.ok.includes(code)){
      const w=why(x0,1,m,lineAfter(it,code,x0,m),'الخصم');let x=applyMove(x0,m),s=-1,me=m.caps.length,he=0,cr=promotes(x0,m);
      if(it.line?.[0]===code)for(const c of it.line.slice(1)){await wait(520);if(!alive||r!==run)return;const n=legalMoves(x,s).find(y=>y.path.join('-')===c);if(!n)break;board.mark({});await playMove(board,x,n,{fast:true});if(!alive||r!==run)return;if(s===1){me+=n.caps.length;cr=cr||promotes(x,n)}else he+=n.caps.length;x=applyMove(x,n);last=[n.from,n.to];board.mark({last});s=-s}
      const stuck=count(x,-1)>0&&s===-1&&!legalMoves(x,-1).length;
      const tx=[me&&he?`أكلت ${pieces(me)} مقابل ${pieces(he)}`:me?`أكلت ${pieces(me)}`:he?`خسرت ${pieces(he)} بس طلعت منها`:w.s,cr?'وصارت عندك شيخ':'',stuck?'والخصم ما بقت له ولا حركة':'',l.kind==='draw'?'والنتيجة تعادل بدل الخسارة':''].filter(Boolean).join('، ');
      return good('صح!',tx+'.');
    }
    // غلط: نوريه ليش
    say('لحظة','أشوف شنو يصير بعدها...');foot('');let j;try{j=await aux.ask('judge',{b:x0,side:1,move:m,hist:[],game:'l'+l.id,opt:{nodes:70000,time:1500}})}catch{}
    if(!alive||r!==run)return;const w=j&&j.best?wrong(x0,1,m,j.line,j.best,j.bestLine,'الخصم'):{t:'مو هذي',s:'فيه حركة أقوى',shots:0};
    const blk=l.kind==='block';let sd=-1;if(j?.line)board.arrows(j.line.slice(0,Math.max(w.shots,0)).map(y=>{const a={p:y.path,col:sd===1?COL.me:COL.op,dash:sd!==1};sd=-sd;return a}),{x:w.shots?j.line[0]?.caps||[]:[]});
    miss(blk&&!w.shots?'ما انحبس':w.t,blk&&!w.shots?'باقي له مكان يتحرك فيه.':l.kind==='draw'&&!w.shots?'بعدها تخسر، ما توصل للتعادل.':w.s+'.');
  }
  const lineAfter=(it,code,x0,m)=>{if(it.line?.[0]!==code)return[];let x=applyMove(x0,m),s=-1;const o=[];for(const c of it.line.slice(1)){const n=legalMoves(x,s).find(y=>y.path.join('-')===c);if(!n)break;o.push(n);x=applyMove(x,n);s=-s}return o};
  function good(t,p){play('ok');picker.reset([],null);board.mark({last,star:-1});say(t,p,'gr');const end=phase===2&&ei>=l.items.length-1;
    if(end){const x=S.lessons[l.id]||(S.lessons[l.id]={});x.done=1;save()}
    const n=LESSONS[LESSONS.indexOf(l)+1];
    foot(phase===1?btn('retry','عيدها','new')+btn('toEx','للتمارين','next','p'):end?btn('retry','عيد التمرين','new')+(n?btn('nextL','الدرس اللي بعده','next','p'):btn('back','خلصت كل الدروس','ok','p')):btn('retry','عيده','new')+btn('nextE','التمرين اللي بعده','next','p'))}
  function miss(t,p){play('bad');buzz(60);picker.reset([],null);board.mark({last,star:item.star??-1});say(t,p,'rd');foot(btn('retry','عيد المحاولة','undo','p'))}
  slide();
  return{on:{re(){slide(true)},nx(){if(si<slides.length-1){si++;slide()}else{phase=1;start(l.items[0])}},
    ph(v){v=+v;if(v===phase&&v<2)return;phase=v;if(!v){si=0;slide()}else if(v===1)start(l.items[0]);else{ei=1;start(l.items[ei])}},
    retry(){start(item)},toEx(){phase=2;ei=1;start(l.items[1])},nextE(){ei++;start(l.items[ei])},nextL(){swap('lesson',{id:l.id+1})},
    help(){if(!item||picker.busy)return;helped++;const L=item.line?item.line[0].split('-').map(Number):null;
      if(!L){const ms=legalMoves(b,1).filter(m=>reach(applyMove(b,m),item.star));let best=ms[0],d=99;for(const m of ms){const q=[[applyMove(b,m),0]],seen=new Set();while(q.length){const[x,k]=q.shift();if(x[item.star]>0){if(k<d){d=k;best=m}break}const h=x.join();if(seen.has(h)||k>12)continue;seen.add(h);for(const n of legalMoves(x,1))q.push([applyMove(x,n),k+1])}}if(best)board.arrows([{p:best.path,col:COL.good}]);return}
      board.mark({last,good:[L[0]]});if(helped>1)board.arrows([{p:L,col:COL.good}]);else toast('ابدأ بالحبة الخضرا')}},
   leave(){alive=false;run++;off();aux.stop();track(null)}};
};
