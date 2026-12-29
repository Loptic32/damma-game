// التحديث: النسخة اليديدة تنزل بروحها، ويطلع زر «حدّث اللعبة» تحت بالرئيسية بس، عشان ما يقطع لعبة ولا تمرين. ما يتغير شي لين ينضغط
import {ic} from './art.js';import {save} from './store.js';
let reg=null,asked=false,last=Date.now();
const show=()=>{const b=document.querySelector('.upd');if(b)b.hidden=!(reg?.waiting&&navigator.serviceWorker.controller)};
const follow=w=>w?.addEventListener('statechange',show);
// الرئيسية ترسمه مخفي، ويطلع إذا في نسخة تنطر
export const updBtn=()=>{queueMicrotask(show);return `<button class="bt upd" data-a="upd" hidden>${ic('rot',22)}<span>حدّث اللعبة</span></button>`};
export function update(b){if(asked)return;asked=true;save(true);b.lastElementChild.textContent='لحظة…';if(!reg.waiting)return location.reload();reg.waiting.postMessage('update');setTimeout(()=>location.reload(),6000)}
export async function watch(){const sw=navigator.serviceWorker;
  sw.addEventListener('controllerchange',()=>{if(asked)location.reload();else show()});
  reg=await sw.register('sw.js');follow(reg.installing);reg.addEventListener('updatefound',()=>follow(reg.installing));show();
  // اللعبة تتم مفتوحة أيام، فتشيّك كل ما ينرجع لها، مو أكثر من مرة كل ١٠ دقايق
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>6e5){last=Date.now();reg.update().catch(()=>{})}})}
