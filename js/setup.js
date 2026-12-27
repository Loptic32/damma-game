// ركّب وضع: باليد أو من صورة، وبعدها أحسن حركة
import {ic,fig} from './art.js';
import {SCREENS,$,app,bar,btn,toast,ask,go} from './ui.js';
import {Board} from './board.js';import {Hint} from './hint.js';
import {parse,format,legalMoves,result,count} from './rules.js';
import {S,save} from './store.js';import {play} from './sound.js';
import {ar,pieces} from './explain.js';
import './photo.js';
SCREENS.setup=()=>{
  if(!S.setup)S.setup={pos:'........ ........ ........ ........ ........ ........ ........ ........',side:1};
  let b=parse(S.setup.pos),side=S.setup.side,cur=1,alive=true,ph=S.setup.photo||null;let see=false;
  app.innerHTML=`${bar('ركّب وضع',`<button class="tp" data-a="go:photo">${ic('cam',20)}<b>صوّر</b></button>`)}<main class="play set"><div class="gap"></div><div id="nt"></div><div class="bwrap" id="bd"></div><div id="ed"></div></main><section class="panel" id="panel"></section>`;
  const board=new Board($('#bd'),q=>tap(q));let warp=null;
  const hint=new Hint({board,panel:$('#panel'),foe:'الخصم',get:()=>({b,side,hist:[],game:'s'+format(b)}),onClose:()=>{app.classList.remove('pan');board.set(b);mark()}});
  const mark=()=>board.mark({ask:ph?ph.ask:[]});
  const keep=()=>{S.setup={pos:format(b),side,photo:ph};save()};
  function note(){$('#nt').innerHTML=ph?`<div class="note"><span>${ph.ask.length?`قريت ${pieces(count(b,1))} لك و${pieces(count(b,-1))} له. راجع الخانات الصفرا. والشيوخ حطها بيدك.`:`قريت ${pieces(count(b,1))} لك و${pieces(count(b,-1))} له. تأكد منها، والشيوخ حطها بيدك.`}</span>${ph.img?`<button class="mb" data-a="see">${see?'الحبات':'الصورة'}</button>`:''}</div>`:''}
  function edit(){$('#ed').innerHTML=`<div class="pal">${[[1,'حبتك'],[2,'شيخك'],[-1,'حبته'],[-2,'شيخه']].map(([p,t])=>`<button data-a="pal" data-v="${p}" class="${p===cur?'s':''}">${fig(p,37)}<span>${t}</span></button>`).join('')}<button data-a="pal" data-v="0" class="${cur===0?'s':''}"><u>${ic('x',26,3)}</u><span>شيل</span></button></div>
    <div class="tn"><b>الدور على</b><div class="sg"><button data-a="sd" data-v="1" class="${side===1?'s':''}">أنا</button><button data-a="sd" data-v="-1" class="${side===-1?'s':''}">الخصم</button></div><button class="cl" data-a="clr">${ic('new',19)}فضّيها</button></div><div class="row">${btn('hint','أحسن حركة','bulb','p')}</div>`}
  function tap(q){if(hint.on){if(hint.view>0)hint.setView(0);return}if(see){see=false;overlay();note();return}
    let p=cur;const r=q>>3;if(b[q]===cur)p=0;else{if(p===1&&r===0)p=2;if(p===-1&&r===7)p=-2;
      if(p&&Math.sign(b[q])!==Math.sign(p)&&count(b,Math.sign(p))>=16)return toast('١٦ حبة أكثر شي لكل لاعب')}
    b[q]=p;if(ph)ph.ask=ph.ask.filter(x=>x!==q);play('move');board.set(b);mark();note();keep()}
  board.set(b);mark();note();edit();
  function overlay(){const e=$('#bd .shot');if(e)e.remove();if(see&&ph?.img){const i=document.createElement('img');i.className='shot';i.src=ph.img;i.alt='صورة لوحتك';$('#bd .board').append(i)}}
  return{on:{pal(v){cur=+v;edit()},sd(v){side=+v;keep();edit()},see(){see=!see;overlay();note()},
    async clr(){if(count(b,1)+count(b,-1)>3&&!(await ask('تفضي اللوحة؟','كل الحبات بتنشال.','فضّيها','رجوع')))return;if(!alive)return;b=new Int8Array(64);ph=null;see=false;overlay();board.set(b);mark();note();keep()},
    hint(){if(!count(b,1)||!count(b,-1))return toast('حط حبة وحدة على الأقل لكل لاعب');const r=result(b,side);if(r)return toast(r.winner===0?'حبة ضد حبة: تعادل':r.winner===1?'الخصم ما عنده حركة: فايز':'ما عندك حركة: خسران');
      see=false;overlay();app.classList.add('pan');board.mark({});hint.open()},
    hClose(){hint.close()},hN(v){hint.setN(v)},hGo(){hint.calc()},hStop(){hint.stop()},hV(v){hint.setView(v)}},
    onBack(){if(hint.on){hint.close();return true}return false},leave(){alive=false;hint.on&&hint.close()}};
};
