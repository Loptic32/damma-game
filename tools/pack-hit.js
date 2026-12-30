// يجمع ناتج التنقيب بـ data/hit-raw.json: node tools/pack-hit.js ملف1 ملف2 ...
import fs from 'node:fs';import {settle,cutAt} from './settle.js';import {hard,solveRate} from './hard.js';
const F=new URL('./data/hit-raw.json',import.meta.url),A=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):[],seen=new Set(A.map(d=>d.pos));
for(const f of process.argv.slice(2))for(const l of fs.readFileSync(f,'utf8').split('\n').filter(Boolean)){const d=JSON.parse(l);if(seen.has(d.pos))continue;seen.add(d.pos);const c=cutAt(d,settle(d));if(!hard(c))continue;A.push({pos:c.pos,...(c.last?{last:c.last}:{}),steps:c.steps,me:c.me,he:c.he,...(c.cr?{cr:1}:{}),easy:+solveRate(c,5).toFixed(2)})}
fs.writeFileSync(F,JSON.stringify(A));const n={};for(const d of A)n[d.steps.length]=(n[d.steps.length]||0)+1;console.log(A.length,n);
