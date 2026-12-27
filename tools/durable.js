// يفحص كل الوضعيات الخام: هل المكسب يبقى بعد ١٦ حركة؟ node tools/durable.js <جزء> <من> <ملف الخام>  يطبع سطر JSON لكل وضعية
import fs from 'node:fs';import {Engine} from '../js/search.js';import {trim} from './shape.js';import {follow} from './audit.js';
const D=JSON.parse(fs.readFileSync(process.argv[4]||new URL('./data/train-raw.json',import.meta.url))),[p,of]=[+process.argv[2],+process.argv[3]],E=new Engine(20);
[...D.games,...D.open].forEach((d,n)=>{if(n%of!==p)return;const t=trim(d);console.log(JSON.stringify({pos:d.pos,...follow(E,t,{root:800000,ply:120000})}))});
