// شاشة اللعب: ضد البوت، ولاعبين على نفس الموبايل
import {ic,face$,fig,cls} from './art.js';
import {SCREENS,$,app,bar,gear,btn,ask,toast,wait,swap,go,back} from './ui.js';
import {Board,COL} from './board.js';import {Picker,playMove} from './picker.js';import {Hint} from './hint.js';
import {parse,START,legalMoves,applyMove,result,key,count} from './rules.js';
import {ar,pieces,wrong,why} from './explain.js';
import {LEVELS} from './levels.js';import {main,aux} from './ai.js';
import {S,save,track,record} from './store.js';import {play,buzz} from './sound.js';import {say,moveText} from './speak.js';
let gid=0;
const tray=(p,n,of=16)=>`<div class="tr">${Array.from({length:of},(_,i)=>i<n?`<i class="ate s-${cls(p)}"></i>`:'<i class="dt"></i>').join('')}</div>`;
export function newGame(mode,level,first){return{mode,level,first,moves:[],id:++gid+'-'+Date.now()}}
export async function startGame(mode,level,first,replace){
  if(S.game&&S.game.moves.length>1&&!(await ask('عندك لعبة ما خلصت','إذا بديت لعبة جديدة، بتروح اللعبة القديمة.','ابدأ جديدة','رجوع')))return;
  S.game=newGame(mode,level,first);save();(replace?swap:go)('game',{});
}
let ended=null; // آخر لعبة خلصت: عشان المراجعة ما تضيع إذا طلعت للإعدادات ورجعت
// p.free: لعبة تكمل من تمرين (G.start). ما تنحفظ مكان لعبتك، وما تنحسب بسجل الفوز
SCREENS.game=(p={})=>{
  const free=!!p.free,G=p.free||S.game||ended;if(!G){queueMicrotask(back);return{}}
  const bot=G.mode==='bot',foe=bot?'البوت':'الخصم';
  const base=()=>parse(G.start||START),n1=count(base(),1),n2=count(base(),-1);
  let b=base(),side=G.first,over=null,alive=true,thinking=false,states=[],seen={};
  const push=()=>{states.push({b,side});const k=key(b,side);seen[k]=(seen[k]||0)+1};
  const rebuild=()=>{b=base();side=G.first;states=[];seen={};push();const ok=[];for(const p of G.moves){const m=legalMoves(b,side).find(x=>x.path.join()===p.join());if(!m)break;ok.push(m);b=applyMove(b,m);side=-side;push()}G.moves=ok.map(m=>m.path);return ok};
  let mv=rebuild();
  track(free?'learn':bot?'bot':'two');
  const btns=bot?btn('hint','أحسن حركة','bulb','p')+btn('undo','تراجع','undo','v')+btn('new',free?'من جديد':'لعبة جديدة','new','v'):btn('back','رجوع','back','v')+btn('undo','تراجع','undo','v')+btn('new','جديدة','new','v')+btn('go:settings','إعدادات','gear','v');
  app.innerHTML=`${bot?bar(free?'كمّل اللعبة':'ضد البوت',gear):''}<main class="play ${G.mode}"><div class="gap"></div><div id="top"></div>${bot&&S.set.scale?'<div class="mz" id="mz"><i></i><b>الميزان</b></div>':''}<div class="bwrap" id="bd"></div><div id="bot"></div></main><div class="row btns">${btns}</div><section class="panel" id="panel"></section>`;
  const board=new Board($('#bd'),q=>tap(q));
  const lastSq=()=>{const m=mv[mv.length-1];return m?[m.from,m.to]:[]};
  const picker=new Picker({board,side:1,base:()=>({last:lastSq()}),onMove:m=>commit(m),
    before:m=>bot&&S.set.warn?warn(m):true,
    onBad:()=>{const L=picker.legal;if(L[0]?.caps.length)toast('لازم تاكل بالحبة المحددة',app,!bot&&side===-1)}});
  const hint=new Hint({board,panel:$('#panel'),foe,get:()=>({b,side,hist:states.slice(0,-1).slice(-60),game:G.id}),onClose:()=>{panel(false);board.set(b);strips();if(thinking||over)board.mark({last:lastSq()});else picker.draw()}});
  const panel=on=>app.classList.toggle('pan',on);
  function tap(q){if(over||thinking)return;if(hint.on&&hint.view>0){hint.setView(0);return}if(app.classList.contains('pan')&&!hint.on)return;if(!bot)picker.side=side;picker.tap(q)}
  const must=()=>{const l=picker.legal;return!over&&!thinking&&l[0]?.caps.length?`<span class="turn red">${ic('warn',17)}لازم تاكل ${pieces(l[0].caps.length)}</span>`:''};
  function strips(){
    const eW=n1-count(b,1),eB=n2-count(b,-1),mine=!over&&side===1,his=!over&&side===-1;
    const T=(n,on)=>on?(must()||`<span class="turn">دورك</span>`):'';
    if(bot){$('#top').innerHTML=`<div class="who"><span class="av">${ic('bot',24)}</span><b>البوت</b><span class="sm">${his?'<span class="dots">يفكر</span>':`مستوى ${ar(G.level)}، ${LEVELS[G.level].name}`}</span><span class="cp">${eW?`أكل ${ar(eW)}`:""}</span></div>${tray(1,eW,n1)}`}
    else $('#top').innerHTML=`<div class="flip">${tray(1,eW,n1)}<div class="who"><span class="av">${face$(-1)}</span><b>الأحمر</b>${T(-1,his)}<span class="cp">${eW?`أكل ${ar(eW)}`:""}</span></div></div>`;
    $('#bot').innerHTML=`${tray(-1,eB,n2)}<div class="who"><span class="av">${face$(1)}</span><b>${bot?'إنت':'الأزرق'}</b>${T(1,mine)}<span class="cp">${eB?`${bot?"أكلت":"أكل"} ${ar(eB)}`:""}</span></div>`;
  }
  async function scale(){const el=$('#mz');if(!el)return;const id=mv.length;try{const r=await aux.ask('eval',{b,side,hist:[],game:G.id});if(!alive||id!==mv.length||!$('#mz'))return;const v=r.score,w=Math.abs(v)>28000;const p=Math.round(Math.abs(v)/50)/2;
    $('#mz i').style.width=(50+(w?48*Math.sign(v):44*Math.tanh(v/600)))+'%';const n=Math.max(1,Math.round(Math.abs(v)/100));
    $('#mz b').textContent=w?(v>0?'إنت فايز إذا لعبت صح':'البوت فايز إذا لعب صح'):Math.abs(v)<50?'متعادلين':v>0?`إنت متقدم ${ar(n)}+`:`البوت متقدم ${ar(n)}+`}catch{}}
  function next(){
    if(!alive)return;over=result(b,side,seen);
    if(over){picker.reset([],null);board.mark({last:lastSq()});strips();return end()}
    thinking=bot&&side===-1;
    if(!thinking){picker.side=side;picker.reset(legalMoves(b,side),b);if(picker.legal[0].caps.length)buzz(15)}else{picker.reset([],null);board.mark({last:lastSq()})}
    strips();scale();if(thinking)botMove();
  }
  async function botMove(){const id=G.id,n=mv.length,t=Date.now();let r;
    try{r=await main.ask('move',{b,side,hist:states.slice(0,-1).slice(-60),level:G.level,ply:n,game:id})}catch(e){r={move:legalMoves(b,side)[0]}}
    if(!alive||r.cancelled||n!==mv.length||!thinking)return;const m=legalMoves(b,side).find(x=>x.path.join()===r.move.path.join())||legalMoves(b,side)[0];
    const d=420-(Date.now()-t);if(d>0)await wait(d);if(!alive||n!==mv.length||!thinking)return;
    if(hint.on&&hint.view){hint.view=0;board.set(b);board.arrows()}board.mark({});await playMove(board,b,m);if(!alive||n!==mv.length)return;commit(m)}
  function commit(m){
    const who=side,from=b;b=applyMove(b,m);say(moveText(bot?who===1?'إنت':'البوت':who===1?'الأزرق':'الأحمر',from,m));side=-side;mv.push(m);G.moves.push(m.path);push();save();
    const h=hint.on;if(h&&hint.mode!=='show')hint.close();
    next();if(h&&hint.on&&!over){hint.follow(m,who);if(!hint.on)panel(false)}
  }
  // تنبيه قبل الغلطة
  async function warn(m){
    if(picker.legal.length<2||hint.on)return true;board.mark({last:[m.from,m.to]});let j;/* رد فوري على اللمسة وقت الفحص */try{j=await Promise.race([aux.ask('judge',{b,side,move:m,hist:states.slice(0,-1).slice(-60),game:G.id,opt:{nodes:50000,time:700}}),wait(2500)])}catch{}
    if(!alive)return false;if(!j||!j.line||j.loss<80)return true;const w=wrong(b,side,m,j.line,j.best,j.bestLine,'البوت');if(!w.shots)return true;
    const nb=applyMove(b,m);board.set(nb);board.mark({last:[m.from,m.to]});let s=-side;
    board.arrows(j.line.slice(0,w.shots).map(x=>{const a={p:x.path,col:s===1?COL.me:COL.op,dash:s!==1};s=-s;return a}),{x:j.line[0]?.caps||[]});play('bad');
    panel(true);$('#panel').innerHTML=`<h2 class="rd">${ic('warn',28)}متأكد؟</h2><p class="big">${w.t}. ${w.s}.</p><div class="row">${btn('wNo','ارجع','undo','p')}${btn('wYes','العبها')}</div><p class="mut">تطفيه من الإعدادات</p>`;
    const go=await new Promise(r=>{ans=r});ans=null;if(!alive)return false;panel(false);$('#panel').innerHTML='';board.set(b);board.arrows();return go;
  }
  let ans=null;
  async function end(){
    if(hint.on)hint.close();const w=over.winner,first=!G.done;if(!free){S.game=null;ended=G}if(first){G.done=1;if(bot&&!free){const r=record(G.level);r[w===1?'w':w===0?'d':'l']++}save();
    play(w===0?'draw':bot&&w===-1?'lose':'win');buzz(w===1||!bot?[40,60,40,60,120]:80);await wait(900);if(!alive)return}
    const t=w===0?'تعادل':bot?(w===1?'فزت!':'خسرت'):w===1?'فاز الأزرق!':'فاز الأحمر!';
    const y={pieces:w===1&&bot?'أكلت كل حبات البوت':'خلصت كل الحبات',blocked:w===1&&bot?'البوت ما بقت له ولا حركة':bot?'ما بقت لك ولا حركة':'ما بقت للثاني ولا حركة',one:'بقت حبة ضد حبة، وما أحد يقدر ياكل على طول',repeat:'تكرر نفس الوضع ٣ مرات'}[over.why];
    const r=bot&&!free?record(G.level):null;
    panel(true);$('#panel').innerHTML=`<div class="fin"><div class="dis ${w===1||!bot?'':'lo'}">${t}</div><p>${y}</p>${r?`<div class="rc">${[[r.w,'فوز'],[r.l,'خسارة'],[r.d,'تعادل']].map(([n,t])=>`<span><b>${n?ar(n):'—'}</b>${t}</span>`).join('')}</div><p class="mut">سجلك ضد المستوى ${ar(G.level)}</p>`:''}</div><div class="row">${bot?btn('review','راجع لعبتك','search','p'):''}${btn('again',free?'من جديد':'لعبة جديدة','new',bot?'':'p')}</div>${free?`<div class="row">${btn('back','ارجع للتمرين','back')}</div>`:''}`;
  }
  const restart=()=>swap('game',{free:{...newGame('bot',G.level,G.first),start:G.start}});
  const on={
    hint(){if(over||side!==1)return toast('انتظر دورك');if(app.classList.contains('pan'))return;picker.reset(picker.legal,b);panel(true);hint.open()},
    hClose(){hint.close()},hN(v){hint.setN(v)},hGo(){hint.calc()},hStop(){hint.stop()},hV(v){hint.setView(v)},
    wNo(){ans?.(false)},wYes(){ans?.(true)},
    undo(){if(over||picker.busy)return;if(!mv.length)return toast('ما فيه شي ترجعه');
      if(thinking){main.stop();thinking=false}
      let n=mv.length-1;if(bot)while(n>0&&states[n].side!==1)n--;if(bot&&states[n].side!==1)return toast('هذي أول حركة'),next();
      G.moves.length=n;mv=rebuild();save();board.set(b);board.arrows();next()},
    async new(){if(free){if(mv.length>3&&!over&&!(await ask('من جديد؟','ترجع لنفس وضع التمرين وتلعبه من أول.','من جديد','كمل لعبتي')))return;return restart()}ended=null;if(mv.length>1&&!over&&!(await ask('لعبة جديدة؟','لعبتك الحالية بتروح.','ابدأ جديدة','كمل لعبتي')))return;main.stop();S.game=null;save();if(bot)swap('levels');else{S.game=newGame('two',0,1);save();swap('game')}},
    again(){if(free)return restart();ended=null;if(bot)swap('levels');else{S.game=newGame('two',0,1);save();swap('game')}},
    review(){go('review',{moves:mv,first:G.first,level:G.level,start:G.start,free})}
  };
  board.set(b);next();
  return{on,onBack(){if(hint.on){hint.close();return true}if(ans){ans(false);return true}return false},leave(){alive=false;ans?.(false);main.stop();aux.stop();track(null)}};
};
// === مراجعة اللعبة ===
SCREENS.review=p=>{
  let list=null,i=0,alive=true;track(p.free?'learn':'bot');const base=parse(p.start||START);
  app.innerHTML=`${bar('مراجعة اللعبة')}<main class="play"><div class="gap"></div><div class="who" id="rh"></div><div class="bwrap" id="bd"></div><div id="tx"></div></main><div class="row btns" id="rb"></div>`;
  const board=new Board($('#bd'));board.set(base);
  $('#tx').innerHTML='<div class="card think"><b>يراجع حركاتك</b><span id="rp">٠</span><p>من ٠</p></div>';
  aux.ask('review',{start:base,first:p.first,moves:p.moves,game:'review'+Date.now()},x=>{const e=$('#rp');if(e){e.textContent=ar(x.k);e.nextElementSibling.textContent='من '+ar(x.total)}}).then(r=>{if(!alive||!r.list)return;list=r.list;show()}).catch(()=>{if(alive)$('#tx').innerHTML='<div class="card"><h2>ما قدرت أراجعها</h2><p>ارجع وجرب مرة ثانية.</p></div>'});
  function show(){
    if(!list.length){$('#tx').innerHTML='<div class="card"><h2>لعبة نظيفة</h2><p>ما لقيت لك غلطة كبيرة.</p></div>';$('#rb').innerHTML=btn('back','تم','ok','p');return}
    const o=list[i];const w=wrong(o.b,1,o.m,o.line,o.best,o.bestLine,'البوت'),y=why(o.b,1,o.best,o.bestLine,'البوت');
    $('#rh').innerHTML=`<b>${['الغلطة الأولى','الغلطة الثانية','الغلطة الثالثة'][i]}</b><span class="cp">الحركة ${ar(o.i+1)}</span>`;
    board.set(o.b);board.arrows([{p:o.m.path,col:COL.grey},{p:o.best.path}]);
    $('#tx').innerHTML=`<div class="card"><div class="li"><i class="dt2" style="background:${COL.grey}"></i><div><b>إنت لعبت هذي</b><span>${w.t}. ${w.s}</span></div></div><div class="li"><i class="dt2 me"></i><div><b>الأحسن: ${y.t}</b><span>${y.s}</span></div></div></div>`;
    $('#rb').innerHTML=(i?btn('prev','اللي قبلها','back'):'')+(i<list.length-1?btn('nxt','اللي بعدها','next','p'):btn('back','تم','ok','p'));
  }
  return{on:{prev(){i--;show()},nxt(){i++;show()}},leave(){alive=false;aux.stop();track(null)}};
};
