import {guess,refine,edges,warp,readCells} from './vision.js';
let img=null;
self.onmessage=({data:d})=>{
  if(d.img)img=d.img;
  if(d.type==='guess'){const g=guess(img);return self.postMessage({type:'guess',q:g.q,s:g.s})}
  if(d.type==='read'){const E=edges(img);const r=refine(E,d.q.map(p=>p.map(v=>v*E.k)),[.01,.005,.0025]).q.map(p=>p.map(v=>v/E.k));
    // إذا المطابقة أبعدت الزوايا وايد عن اختيار الشخص، نمشي على اختياره
    const side=Math.hypot(d.q[1][0]-d.q[0][0],d.q[1][1]-d.q[0][1]),far=Math.max(...r.map((p,i)=>Math.hypot(p[0]-d.q[i][0],p[1]-d.q[i][1])));const q=far>side*.07?d.q:r;
    const w=warp(img,q,320);return self.postMessage({type:'read',cells:readCells(w),warp:w})}
};
