// أحسن حركة: اختيار العدد، التفكير، الأسهم المرقمة والأسباب
import {ic,ic as icon} from './art.js';
import {btn} from './ui.js';
import {ar,why} from './explain.js';
import {applyMove} from './rules.js';
import {COL} from './board.js';
import {main} from './ai.js';
import {S,save} from './store.js';
// o: {board, panel, foe, get()->{b,side,hist,game}, onClose()}
export class Hint{
  constructor(o){Object.assign(this,o);this.on=false;this.line=null}
  html(h){this.panel.innerHTML=h}
  open(){this.on=true;this.mode='pick';this.line=null;this.pick()}
  close(){if(main.busy&&this.mode==='think')main.stop();this.on=false;this.mode='';this.line=null;this.html('');this.board.arrows();this.onClose()}
  pick(){const n=S.hintN,foeFirst=this.get().side!==1;const chain=[];if(foeFirst)chain.push(0);for(let i=0;i<n;i++){if(i)chain.push(0);chain.push(1)}
    this.html(`<div class="sh"><h2>كم حركة لك تبي تشوف؟</h2><button class="ib0" data-a="hClose" aria-label="سكر">${ic('x')}</button></div><div class="ns">${[1,2,3,4,5,6].map(i=>`<button data-a="hN" data-v="${i}" class="${i===n?'s':''}">${ar(i)}</button>`).join('')}</div><div class="fl">${chain.map(c=>`<i class="${c?'me':'op'}">${chain.length>7?'':c?'حركتك':'رده'}</i>`).join('')}</div>${btn('hGo','احسب','bulb','p')}`)}
  setN(n){S.hintN=+n;save();this.pick()}
  async calc(again=false){
    this.mode='think';const {b,side,hist,game}=this.get(),plies=S.hintN*2-(side===1?1:0),t0=Date.now();this.base={b,side};this.view=0;this.board.set(b);this.board.arrows();
    this.html(`${again?`<div class="note">${ic('new',22)}<span>${this.foe} لعب غير المتوقع، فأحسبها لك من جديد</span></div>`:''}<div class="think"><b>يفكر بأقوى مستوى</b><span id="tsec">٠</span><p>ثواني من ١٠</p></div>${btn('hStop','أوقف وعطني اللي لقيته','x')}`);
    const el=this.panel.querySelector('#tsec'),iv=setInterval(()=>{el.textContent=ar(Math.min(10,Math.round((Date.now()-t0)/1000)))},250);
    try{const r=await main.ask('hint',{b,side,hist,game,plies,ms:9200},p=>{if(this.mode==='think'&&p.line.length)this.draw(p.line,b,side)});
      if(!this.on||this.mode!=='think')return;
      if(!r.line||!r.line.length){this.close();return}
      this.line=r.line;this.mode='show';this.again=again;this.show()}
    catch{if(this.on)this.close()}
    finally{clearInterval(iv)}
  }
  stop(){main.stop()}
  // رسم كل الأسهم
  draw(line,b,side,from=0,cur=-1){let s=side;this.board.arrows(line.map((m,i)=>{const a={p:m.path,n:from+i+1,col:s===1?COL.me:COL.op,dash:s!==1,dim:cur>=0&&i!==cur};s=-s;return a}))}
  reasons(){const {b,side}=this.base;let x=b,s=side;return this.line.map((m,i)=>{const w=s===1?why(x,s,m,this.line.slice(i+1),this.foe):null;const o={m,s,b:x,w};x=applyMove(x,m);s=-s;return o})}
  show(){
    const R=this.reasons(),v=this.view,legend=`<div class="sh"><div class="lgd"><span><i class="me"></i>حركاتك</span><span><i class="op"></i>رد ${this.foe} المتوقع</span></div><button class="ib0" data-a="hClose" aria-label="سكر">${ic('x')}</button></div>`;
    const st=`<div class="sp"><button data-a="hV" data-v="${v-1}" ${v<=0?'disabled':''} aria-label="اللي قبلها">${ic('back')}</button>${R.map((r,i)=>`<i class="${r.s===1?'me':'op'} ${v?i+1===v?'c':'f':''}">${ar(i+1)}</i>`).join('')}<button data-a="hV" data-v="${v+1}" ${v>=R.length?'disabled':''} aria-label="اللي بعدها">${ic('next')}</button></div>`;
    const note=this.again?`<div class="note">${ic('new',22)}<span>${this.foe} لعب غير المتوقع، فحسبتها لك من جديد</span></div>`:'';
    if(!v){this.board.set(this.base.b);this.draw(this.line,this.base.b,this.base.side);
      this.html(note+legend+(R.length>1?st:'')+`<div class="rs">${R.map((r,i)=>r.w?`<div class="li"><b class="num me">${ar(i+1)}</b><div><b>${r.w.t}</b><span>${r.w.s}</span></div></div>`:'').join('')}</div>`)}
    else{const r=R[v-1];this.board.set(r.b);this.board.mark(v>1?{last:[R[v-2].m.from,R[v-2].m.to]}:{});let s=r.s;const rest=this.line.slice(v-1);this.board.arrows(rest.map((m,i)=>{const a={p:m.path,n:v+i,col:s===1?COL.me:COL.op,dash:s!==1,dim:i>0};s=-s;return a}).reverse());
      this.html(legend+st+`<div class="li big"><b class="num ${r.s===1?'me':'op'}">${ar(v)}</b><div><b>${r.w?r.w.t:r.m.caps.length?`${this.foe} ياكل`:`${this.foe} يتحرك`}</b><span>${r.w?r.w.s:r.m.caps.length?'الأكل إجباري عليه':'هذا أقوى رد عنده'}</span></div></div>`)}
    this.onView?.(v);
  }
  setView(v){this.view=Math.max(0,Math.min(this.line.length,+v));this.show()}
  // بعد حركة فعلية: كمل نفس الخط، أو احسب من جديد
  follow(m,who){if(!this.on||this.mode!=='show')return false;const ok=this.line[0]&&this.line[0].path.join()===m.path.join();
    if(ok){this.line=this.line.slice(1);this.again=false;this.view=0;if(!this.line.length){this.close();return true}this.base={b:this.get().b,side:this.get().side};if(who===-1)this.show();return true}
    if(who===1){this.close();return true}
    this.calc(true);return true}
}
