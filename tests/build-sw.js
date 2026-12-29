// يولد sw.js بقائمة الملفات وبصمة الإصدار. شغله بعد أي تعديل
import fs from 'node:fs';import crypto from 'node:crypto';
const R=new URL('..',import.meta.url).pathname,ls=d=>fs.readdirSync(R+d).filter(f=>!f.endsWith('.txt')).map(f=>d+'/'+f);
const files=['index.html','manifest.webmanifest','css/style.css',...ls('js'),...ls('fonts'),...ls('icons')];const h=crypto.createHash('sha1');files.forEach(f=>h.update(f).update(fs.readFileSync(R+f)));
fs.writeFileSync(R+'sw.js',`// ملف مولد من tests/build-sw.js: يخلي اللعبة تشتغل بدون إنترنت
const V='dama-2-${h.digest('hex').slice(0,10)}';
// اليديدة تنزل وتنطر لين ينضغط «حدّث اللعبة». أول تثبيت، والنسخ اللي قبل الزر (اسمها بدون 2)، تشتغل على طول
const F=${JSON.stringify(['./',...files])};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(async()=>{if(!registration.active||(await caches.keys()).some(k=>/^dama-(?!2-)/.test(k)))await self.skipWaiting()}))});
self.addEventListener('message',e=>{if(e.data==='update')e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dama-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
`);console.log(files.length,'ملف');
