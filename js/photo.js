// تصوير اللوحة الحقيقية. الصورة تبقى داخل الموبايل
import {ic} from './art.js';
import {SCREENS,$,app,bar,btn,toast,back} from './ui.js';
import {homography,mapPt} from './vision.js';
import {format} from './rules.js';import {S,save} from './store.js';
SCREENS.photo=()=>{
  let q=null,img=null,k=1,mine=S.mineLight??1,alive=true,w=null,busy=false,turned=0;
  const start=()=>{app.innerHTML=`${bar('صوّر لوحتك')}<main class="list"><div class="gap"></div><section class="card"><h2>صوّر اللعبة اللي قدامك</h2><ul class="tips"><li>خل الموبايل فوق اللوحة قد ما تقدر، مو من الجنب.</li><li>لازم تبين اللوحة كلها بأركانها الأربعة.</li><li>صور من جهتك إنت، عشان حباتك تطلع تحت.</li><li>ابعد عن الظل القوي واللمعة.</li></ul><div class="ph2">${lab('cam','صوّر الحين',1)}${lab('img','من الصور',0)}</div><p class="mut">الصورة ما تطلع من موبايلك.</p></section></main>`;
    app.querySelectorAll('input[type=file]').forEach(i=>i.onchange=()=>i.files[0]&&open(i.files[0]))};
  const lab=(i,t,c)=>`<label class="bt ${c?'p':''}">${ic(i,24)}<span>${t}</span><input type="file" accept="image/*" ${c?'capture="environment"':''} hidden></label>`;
  async function open(f){
    let bm;try{bm=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{return toast('ما قدرت أفتح هالصورة')}if(!alive)return;
    k=Math.min(1,1300/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0,c.width,c.height);bm.close?.();
    img=x.getImageData(0,0,c.width,c.height);turned=0;const W=c.width,H=c.height,a=Math.min(W,H)*.4;q=[[W/2-a,H/2-a],[W/2+a,H/2-a],[W/2+a,H/2+a],[W/2-a,H/2+a]];
    app.innerHTML=`${bar('حدد أركان اللوحة')}<main class="shoot"><div class="pic" id="pic"></div></main><div class="pc2"><p id="ph">أدور اللوحة بالصورة...</p><div class="tn"><b>حباتك</b><div class="sg"><button data-a="mn" data-v="1">الفاتحة</button><button data-a="mn" data-v="-1">الغامقة</button></div><button class="cl" data-a="rot">${ic('rot',19)}لف</button></div><div class="row btns">${btn('read','اقرا اللوحة','ok','p')}</div></div>`;
    c.className='shotc';$('#pic').append(c);const ov=document.createElementNS('http://www.w3.org/2000/svg','svg');ov.setAttribute('viewBox',`0 0 ${W} ${H}`);ov.setAttribute('class','quad');$('#pic').append(ov);const lp=document.createElement('canvas');lp.className='loupe';lp.width=lp.height=120;lp.hidden=true;$('#pic').append(lp);
    const fit=()=>{const m=$('.shoot');if(!m)return;const s=Math.min(m.clientWidth/W,m.clientHeight/H);const p=$('#pic');p.style.width=W*s+'px';p.style.height=H*s+'px'};fit();onresize=fit;
    let drag=-1,touched=false;
    const draw=()=>{const M=homography(q),r=ov.getBoundingClientRect(),u=W/(r.width||W);let g='';for(let i=1;i<8;i++){const l=(a,b)=>{const[x,y]=mapPt(M,...a),[z,t]=mapPt(M,...b);return `<path d="M${x} ${y}L${z} ${t}"/>`};g+=l([i/8,0],[i/8,1])+l([0,i/8],[1,i/8])}
      const mid=mapPt(M,.5,1);ov.innerHTML=`<g stroke="#fff" stroke-opacity=".7" stroke-width="${u}">${g}</g><path d="M${q.map(p=>p.join(' ')).join('L')}Z" stroke="#FFDB4D" stroke-width="${3*u}" fill="none"/><path d="M${q[3].join(' ')}L${q[2].join(' ')}" stroke="#4FC3FF" stroke-width="${6*u}"/><g transform="translate(${mid[0]},${Math.min(H-14*u,mid[1]+17*u)})"><rect x="${-34*u}" y="${-13*u}" width="${68*u}" height="${26*u}" rx="${13*u}" fill="#1552D8" stroke="#fff" stroke-width="${2*u}"/><text y="${5*u}" text-anchor="middle" font-size="${14*u}" font-weight="700" fill="#fff">جهتك</text></g>${q.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${(i===drag?9:13)*u}" fill="#FFDB4D" fill-opacity="${i===drag?.3:1}" stroke="#2B1430" stroke-width="${3*u}"/>`).join('')}`};
    const pt=e=>{const r=ov.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};let off=[0,0];
    ov.onpointerdown=e=>{const p=pt(e);let b=-1,bd=1e9;q.forEach((c,i)=>{const d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<bd){bd=d;b=i}});const u=W/ov.getBoundingClientRect().width;if(bd>60*u)return;touched=true;drag=b;off=[q[b][0]-p[0],q[b][1]-p[1]];ov.setPointerCapture(e.pointerId);move(e)};
    const move=e=>{if(drag<0)return;const p=pt(e);q[drag]=[Math.max(0,Math.min(W-1,p[0]+off[0])),Math.max(0,Math.min(H-1,p[1]+off[1]))];draw();
      const z=lp.getContext('2d'),r=38*W/ov.getBoundingClientRect().width;lp.hidden=false;lp.style.left=q[drag][0]>W/2?'6px':'auto';lp.style.right=q[drag][0]>W/2?'auto':'6px';z.fillStyle='#000';z.fillRect(0,0,120,120);z.drawImage(c,q[drag][0]-r,q[drag][1]-r,2*r,2*r,0,0,120,120);z.strokeStyle='#FFDB4D';z.lineWidth=2;z.beginPath();z.moveTo(60,20);z.lineTo(60,100);z.moveTo(20,60);z.lineTo(100,60);z.stroke()};
    ov.onpointermove=move;ov.onpointerup=ov.onpointercancel=()=>{drag=-1;lp.hidden=true;draw()};
    draw();side();on.draw=draw;
    w?.terminate();w=new Worker(new URL('./vision-worker.js',import.meta.url),{type:'module'});
    w.onmessage=({data:d})=>{if(!alive)return;if(d.type==='guess'){const t=$('#ph');if(!touched){q=d.q.map(p=>[Math.max(0,Math.min(W-1,p[0])),Math.max(0,Math.min(H-1,p[1]))]);for(let i=0;i<turned%4;i++)q=[q[3],q[0],q[1],q[2]];draw()}if(t)t.textContent='إذا الخطوط مو على اللوحة بالضبط، اسحب الدواير الصفرا لأركانها.'}else done(d)};
    w.onerror=()=>{busy=false;toast('صار خلل بالقراءة، جرب صورة ثانية')};
    w.postMessage({type:'guess',img});
  }
  const side=()=>app.querySelectorAll('[data-a=mn]').forEach(b=>b.classList.toggle('s',+b.dataset.v===mine));
  function done({cells,warp}){
    const b=new Int8Array(64),ask=[];let lost=0;const n={1:0,'-1':0};
    cells.forEach((c,i)=>{let v=c.v*mine;if(v&&++n[v]>16){v=0;lost++;ask.push(i)}if(v===1&&i<8)v=2;if(v===-1&&i>55)v=-2;b[i]=v;if(c.conf<.45&&!ask.includes(i))ask.push(i)});
    const c=document.createElement('canvas');c.width=c.height=warp.width;c.getContext('2d').putImageData(new ImageData(warp.data,warp.width,warp.height),0,0);
    S.mineLight=mine;S.setup={pos:format(b),side:1,photo:{ask,img:c.toDataURL('image/jpeg',.8)}};save();
    if(!n[1]&&!n[-1])toast('ما لقيت حبات. تأكد من الأركان');back();
  }
  const on={mn(v){mine=+v;side()},rot(){if(!q)return;turned++;q=[q[3],q[0],q[1],q[2]];on.draw()},read(){if(busy||!q)return;busy=true;$('#ph').textContent='يقرا الحبات...';w.postMessage({type:'read',q})}};
  start();
  return{on,leave(){alive=false;w?.terminate();onresize=null}};
};
