// الحفظ على الموبايل: localStorage، ونسخة ثانية بـ IndexedDB
import {OLD} from './old-items.js';
const K='dama-v1';
const DEF={v:1,days:{},train:{},miss:{},err:{},rec:{},game:null,setup:null,hintN:3,level:1,first:'me',set:{sound:true,vib:true,warn:false,scale:false,theme:'auto'},stamp:0};
const deep=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'?deep(a[k],b[k]):b[k];return o};
export let S=structuredClone(DEF);
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open(K,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbGet=async()=>{const d=await db();return new Promise((ok,no)=>{const q=d.transaction('s').objectStore('s').get('all');q.onsuccess=()=>{d.close();ok(q.result)};q.onerror=()=>no(q.error)})};
const idbPut=async v=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,'all');t.oncomplete=()=>{d.close();ok()};t.onerror=()=>no(t.error)})};
// بصمة قصيرة للوضعية
export const tag=p=>{let h=7;for(const c of p)h=(h*31+c.charCodeAt(0))|0;return'p'+(h>>>0).toString(36)};
// تقدم أول نسخة (i0، i1...) ينتقل للتمرين نفسه إذا للحين موجود
function migrate(){
  // المواعيد القديمة (بعد ٣ أو ٧ أيام) تصير باجر
  const d=new Date(),t=dayKey(new Date(d.getFullYear(),d.getMonth(),d.getDate()+1));for(const m of Object.values(S.miss))if(m.due>t)m.due=t;
  for(const [id,t] of Object.entries(S.train)){const o=OLD[id]?.split(',')||[];for(const k of Object.keys(t))if(/^i\d+$/.test(k)){const h=o[+k.slice(1)];if(h)t['p'+h]=1;delete t[k]}}}
export async function load(){
  let a=null,b=null;try{a=JSON.parse(localStorage.getItem(K))}catch{}
  try{b=await Promise.race([idbGet(),new Promise(r=>setTimeout(()=>r(null),1500))]);if(typeof b==='string')b=JSON.parse(b)}catch{}
  const best=!a?b:!b?a:(b.stamp>a.stamp?b:a);if(best){S=deep(DEF,best);delete S.lessons;migrate()}
  try{navigator.storage?.persist?.()}catch{}
  return S;
}
let tm=0;
export function save(now=false){S.stamp=Date.now();const j=JSON.stringify(S);try{localStorage.setItem(K,j)}catch{}
  clearTimeout(tm);if(now)idbPut(j).catch(()=>{});else tm=setTimeout(()=>idbPut(j).catch(()=>{}),800)}
// === الوقت ===
export const GOAL=15*60;const IDLE=60e3;
export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=k=>S.days[k]||(S.days[k]={learn:0,bot:0,two:0});
let mode=null,lastTouch=0;const subs=new Set();
export const onTime=f=>{subs.add(f);return()=>subs.delete(f)};
// ينحسب الوقت بين لمستين إذا أقل من دقيقة. أكثر من دقيقة سكون ما تنحسب
function commit(until=Date.now()){if(!mode||!lastTouch)return;const ms=until-lastTouch;if(ms>0&&ms<=IDLE){day(dayKey(new Date(lastTouch)))[mode]+=ms/1000;save();subs.forEach(f=>f())}lastTouch=until}
export function track(m){if(m===mode)return;commit();mode=m;lastTouch=m&&document.visibilityState==='visible'?Date.now():0}
export function initTime(){
  const touch=()=>{if(!mode)return;const n=Date.now();if(!lastTouch||n-lastTouch>IDLE){lastTouch=n;return}if(n-lastTouch>900)commit(n)};
  for(const e of['pointerdown','keydown','wheel','touchmove'])addEventListener(e,touch,{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){commit();lastTouch=0;save(true)}else lastTouch=mode?Date.now():0});
  addEventListener('pagehide',()=>{commit();lastTouch=0;save(true)});
}
export const today=()=>S.days[dayKey()]||{learn:0,bot:0,two:0};
export function weekDays(now=new Date()){const s=new Date(now.getFullYear(),now.getMonth(),now.getDate()-now.getDay());return Array.from({length:7},(_,i)=>{const d=new Date(s.getFullYear(),s.getMonth(),s.getDate()+i);return{key:dayKey(d),today:dayKey(d)===dayKey(now),...(S.days[dayKey(d)]||{learn:0,bot:0,two:0})}})}
export const sum=(list,k)=>list.reduce((a,d)=>a+(d[k]||0),0);
export function streak(now=new Date()){let n=0;const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());if((S.days[dayKey(d)]?.learn||0)<GOAL)d.setDate(d.getDate()-1);while((S.days[dayKey(d)]?.learn||0)>=GOAL){n++;d.setDate(d.getDate()-1)}return n}
export const record=l=>S.rec[l]||(S.rec[l]={w:0,l:0,d:0});
