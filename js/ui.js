// أدوات الشاشات: التنقل، الأزرار، النوافذ
import {ic} from './art.js';
export const app=document.getElementById('app');
export const $=(s,r=app)=>r.querySelector(s);
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export const SCREENS={};
let stack=[],cur=null;
function paint(){cur?.leave?.();closeAsk();const {n,p}=stack[stack.length-1];app.className='s-'+n;app.replaceChildren();cur=SCREENS[n](p)||{};scrollTo(0,0)}
export function go(n,p={}){stack.push({n,p});history.pushState({d:stack.length},'');paint()}
export function swap(n,p={}){stack[stack.length-1]={n,p};paint()}
export function home(){const d=stack.length-1;stack=[stack[0]];if(d>0){skip=true;history.go(-d)}paint()}
let skip=false;
export const back=()=>history.back();
addEventListener('popstate',()=>{if(skip){skip=false;return}
  if(asking){closeAsk(false);history.pushState({},'');return}
  if(cur?.onBack?.()){history.pushState({},'');return}
  if(stack.length>1){stack.pop();paint()}});
export function boot(n){stack=[{n,p:{}}];history.replaceState({d:1},'');paint()}
app.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;const a=t.dataset.a;if(a==='back')return back();if(a.startsWith('go:'))return go(a.slice(3));cur?.on?.[a]?.(t.dataset.v,t)});
export const bar=(t,right='')=>`<header class="tb"><button class="ib" data-a="back" aria-label="رجوع">${ic('back',26)}</button><h1>${t}</h1>${right}</header>`;
export const gear=`<button class="ib" data-a="go:settings" aria-label="الإعدادات">${ic('gear')}</button>`;
export const btn=(a,label,icon='',c='',v='')=>`<button class="bt ${c}" data-a="${a}" ${v!==''?`data-v="${v}"`:''}>${icon?ic(icon,c.includes('v')?22:24):''}<span>${label}</span></button>`;
// سؤال تأكيد
let asking=null;
export function closeAsk(v=false){if(!asking)return;const a=asking;asking=null;a.el.remove();a.ok(v)}
export function ask(title,text,yes,no){closeAsk();return new Promise(ok=>{const el=document.createElement('div');el.className='modal';el.innerHTML=`<div class="box" role="dialog" aria-modal="true"><h2>${title}</h2><p>${text}</p><div class="row"><button class="bt p" data-y>${yes}</button><button class="bt" data-n>${no}</button></div></div>`;
  el.onclick=e=>{if(e.target.closest('[data-y]'))closeAsk(true);else if(e.target.closest('[data-n]')||e.target===el)closeAsk(false)};const was=document.activeElement;document.body.append(el);el.querySelector('[data-n]').focus({preventScroll:true});el.onkeydown=e=>{if(e.key==='Escape')closeAsk(false)};asking={el,ok:v=>{was?.focus?.({preventScroll:true});ok(v)}}})}
let tt=0;
export function toast(msg,host=app,flip=false){let t=host.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');host.append(t)}t.textContent=msg;t.classList.toggle('flip',flip);t.classList.remove('in');void t.offsetWidth;t.classList.add('in');clearTimeout(tt);tt=setTimeout(()=>t.remove(),2300)}
