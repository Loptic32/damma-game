// يجمع ناتج التنقيب بـ data/hit-raw.json (أو open-hard.json للافتتاحيات): node tools/pack-hit.js <hit|open> ملف1 ملف2 ...
import fs from 'node:fs';import {settle,cutAt} from './settle.js';import {hard,hardOpen,solveRate} from './hard.js';
const OP=process.argv[2]==='open',F=new URL(OP?'./data/open-hard.json':'./data/hit-raw.json',import.meta.url),A=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):[],seen=new Set(A.map(d=>d.pos));
for(const f of process.argv.slice(3))for(const l of fs.readFileSync(f,'utf8').split('\n').filter(Boolean)){const d=JSON.parse(l);if(seen.has(d.pos))continue;seen.add(d.pos);const c=cutAt(d,settle(d));if(!(OP?hardOpen(c):hard(c)))continue;A.push({pos:c.pos,...(OP?{trap:d.trap,ply:d.ply}:{}),...(c.last?{last:c.last}:{}),steps:c.steps,me:c.me,he:c.he,...(c.cr?{cr:1}:{}),easy:+solveRate(c,5).toFixed(2)})}
fs.writeFileSync(F,JSON.stringify(A));const n={};for(const d of A)n[d.steps.length]=(n[d.steps.length]||0)+1;console.log(A.length,n);
