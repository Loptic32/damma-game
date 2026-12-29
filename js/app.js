// البداية: الرئيسية، المستويات، المتابعة، الإعدادات
import {ic,fig,scene,spriteCSS} from './art.js';
import {SCREENS,$,app,bar,gear,btn,go,boot,swap} from './ui.js';
import {S,load,save,initTime,today,weekDays,sum,streak,GOAL,onTime,record} from './store.js';
import {ar} from './explain.js';import {LEVELS} from './levels.js';
import {startGame} from './game.js';import {nextUnit,minText} from './learn.js';import './setup.js';
import {parse,START,legalMoves,applyMove} from './rules.js';import {Board} from './board.js';import {updBtn,update,watch} from './update.js';
const m$=s=>Math.floor(s/60);
const dur=s=>{const m=m$(s);if(!m)return s>=1?'أقل من د':'—';const h=Math.floor(m/60);return h?`${ar(h)} س${m%60?` ${ar(m%60)} د`:''}`:`${ar(m)} د`};
const days=n=>n===1?'يوم واحد':n===2?'يومين متتاليين':n<=10?`${ar(n)} أيام متتالية`:`${ar(n)} يوم متتالي`;
SCREENS.home=()=>{
  const nu=nextUnit(),k=streak(),t=today().learn,G=S.game&&S.game.moves.length?S.game:null;
  const md=(a,i,t,s,c='')=>`<button class="md ${c}" data-a="${a}"><span class="mi">${ic(i,27)}</span><span class="mt"><b>${t}</b><span>${s}</span></span></button>`;
  app.innerHTML=`<header class="tb">${k?`<span class="tp">${ic('flame',19)}<b>${days(k)}</b></span>`:''}<span class="sp1"></span>${gear}</header>
  <main class="home"><div class="hero"><h1 class="ttl">داما</h1><div class="cast"><span>${fig(-1,74)}</span><span class="k">${fig(-2,82)}</span><span class="k">${fig(2,82)}</span><span>${fig(1,74)}</span></div></div>
  <button class="bx" data-a="go:stats"><span class="rw"><b>${t<60?'ابدأ تعليم اليوم':`صارلك ${minText(m$(t))} تعليم اليوم`}</b>${ic('next',20)}</span><span class="pb"><i style="width:${Math.min(100,t/GOAL*100)}%"></i></span></button>
  ${md('go:learn','book','تعلّم',nu.t,'p')}
  <div class="g2">${md('go:levels','bot','ضد البوت','١٠ مستويات')}${md('two','two','لاعبين','نفس الموبايل')}</div>
  <div class="g2">${G?md('go:game','play','كمل لعبتك',G.mode==='bot'?`مستوى ${ar(G.level)}`:'لاعبين'):''}${md('go:setup','cam','ركّب وضع','أو صوّر لوحتك')}</div>${updBtn()}</main>`;
  return{on:{two(){startGame('two',0,1)},upd(v,b){update(b)}}};
};
SCREENS.levels=()=>{
  let lv=S.level,f=S.first;
  const draw=()=>{app.innerHTML=`${bar('ضد البوت')}<main class="lvp"><div class="gap"></div><div class="lvs">${LEVELS.slice(1).map((l,i)=>{const r=S.rec[i+1],t=r&&[r.w&&`فوز ${ar(r.w)}`,r.l&&`خسارة ${ar(r.l)}`,!r.w&&!r.l&&r.d&&`تعادل ${ar(r.d)}`].filter(Boolean).join('، ');return `<button class="lv ${i+1===lv?'s':''}" data-a="lv" data-v="${i+1}" aria-pressed="${i+1===lv}"><i>${ar(i+1)}</i><span><b>${l.name}</b><em>${t||'ما لعبته'}</em></span></button>`}).join('')}</div>
  <div class="who1"><h3>منو يبدأ؟</h3><div class="sg">${[['me','أنا'],['bot','البوت'],['rnd','عشوائي']].map(([v,t])=>`<button data-a="f" data-v="${v}" class="${v===f?'s':''}">${t}</button>`).join('')}</div></div></main><div class="row btns">${btn('start','ابدأ اللعب','','p')}</div>`};
  draw();return{on:{lv(v){lv=S.level=+v;save();draw()},f(v){f=S.first=v;save();draw()},start(){startGame('bot',lv,f==='me'?1:f==='bot'?-1:Math.random()<.5?1:-1,true)}}};
};
SCREENS.stats=()=>{
  const draw=()=>{const t=today(),w=weekDays(),all=Object.values(S.days),k=streak(),left=Math.max(0,Math.ceil((GOAL-t.learn)/60)),mx=Math.max(20,...w.map(d=>m$(d.learn)));const H=78;
  app.innerHTML=`${bar('متابعة التدريب')}<main class="list"><div class="gap"></div>
  <section class="card rg"><svg viewBox="0 0 120 120" width="116" height="116" role="img" aria-label="${ar(m$(t.learn))} دقيقة"><circle cx="60" cy="60" r="50" class="r0"/>${t.learn<30?"":`<circle cx="60" cy="60" r="50" class="r1" stroke-dasharray="${Math.min(1,t.learn/GOAL)*314} 400" transform="rotate(-90 60 60)"/>`}<text x="60" y="67" class="n1">${m$(t.learn)?ar(m$(t.learn)):'—'}</text><text x="60" y="85" class="n2">${m$(t.learn)>10?'دقيقة':'دقايق'}</text></svg><div><h2>${left?(t.learn<60?'ما بديت اليوم':`صارلك ${minText(m$(t.learn))} اليوم`):'حققت هدف اليوم!'}</h2><p>${left?`باقي ${left===1?'دقيقة':left===2?'دقيقتين':left<=10?`${ar(left)} دقايق`:`${ar(left)} دقيقة`} على هدفك`:`${minText(m$(t.learn))} تعليم`}</p>${k?`<span class="stk">${ic('flame',19)}${days(k)}</span>`:''}</div></section>
  <section class="card"><h3>تعليم هالأسبوع بالدقايق</h3><div class="ch"><u style="bottom:${22+15/mx*H}px"><span>الهدف ١٥</span></u>${w.map((d,i)=>{const m=m$(d.learn);return `<div><b>${m?ar(m):''}</b><i style="height:${m?Math.max(4,m/mx*H):2}px" class="${m>=15?'g':m?'o':''}"></i><span class="${d.today?'t':''}">${['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'][i]}</span></div>`}).join('')}</div></section>
  <section class="card tbx"><table><tr><td></td><th>تعليم</th><th>ضد البوت</th><th>لاعبين</th></tr>${[['اليوم',[t]],['الأسبوع',w],['المجموع',all]].map(([n,l])=>`<tr><th>${n}</th><td><b>${dur(sum(l,'learn'))}</b></td><td>${dur(sum(l,'bot'))}</td><td>${dur(sum(l,'two'))}</td></tr>`).join('')}</table></section></main>`};
  draw();
};
export function theme(){const t=S.set.theme,n=t==='night'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=n?'night':'day';document.getElementById('bg').innerHTML=scene(n);document.querySelector('meta[name=theme-color]').content=n?'#0B1038':'#3FC1FF'}
SCREENS.settings=()=>{
  const tg=(k,i,t,s,c)=>`<div class="se"><span class="mi" style="background:${c}">${ic(i,24)}</span><span class="mt"><b>${t}</b><span>${s}</span></span><button role="switch" aria-checked="${S.set[k]}" aria-label="${t}" class="tg ${S.set[k]?'on2':''}" data-a="tg" data-v="${k}">${S.set[k]?'شغال':'طافي'}</button></div>`;
  const draw=()=>{app.innerHTML=`${bar('الإعدادات')}<main class="list"><div class="gap"></div><section class="card c0">${tg('warn','warn','تنبيه قبل الغلطة','إذا حركتك بتخسرك حبة','#E6303F')}${tg('scale','scale','ميزان اللعبة','يبين منو متقدم وبكم','#7B4BE0')}</section><section class="card c0">${tg('sound','vol','الأصوات','الحركة والأكل والشيخ','#0F8FD0')}${tg('vib','vib','الاهتزاز','هزة خفيفة وقت الأكل','#E07A1F')}</section><section class="card"><h3 class="fx">${ic('moon',22)}الوضع الليلي</h3><div class="sg lt">${[['day','نهاري'],['night','ليلي'],['auto','تلقائي']].map(([v,t])=>`<button data-a="th" data-v="${v}" class="${S.set.theme===v?'s':''}">${t}</button>`).join('')}</div></section><p class="ft">تقدمك محفوظ على هالموبايل بس. إذا مسحت بيانات Chrome أو غيرت الموبايل، يروح.</p></main>`};
  draw();return{on:{tg(k){S.set[k]=!S.set[k];save();draw()},th(v){S.set.theme=v;save();theme();draw()}}};
};
(async()=>{
  const st=document.createElement('style');st.textContent=spriteCSS();document.head.append(st);
  await load();theme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);initTime();boot('home');document.getElementById('app').hidden=false;
  if('serviceWorker'in navigator&&location.protocol!=='file:')watch().catch(()=>{});
})();
