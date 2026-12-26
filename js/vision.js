// قراءة لوحة داما من صورة. كل شي على الموبايل، بدون إنترنت
// 1) تعديل المنظور من الزوايا الأربع  2) قياس كل خانة  3) فاضية أو عليها حبة  4) فاتحة أو غامقة
export function homography(q){ // من مربع الوحدة إلى الزوايا: فوق يسار، فوق يمين، تحت يمين، تحت يسار
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/d,h=(dx1*dy3-dx3*dy1)/d;
  return[x1-x0+g*x1,x3-x0+h*x3,x0,y1-y0+g*y1,y3-y0+h*y3,y0,g,h];
}
export const mapPt=(H,u,v)=>{const w=H[6]*u+H[7]*v+1;return[(H[0]*u+H[1]*v+H[2])/w,(H[3]*u+H[4]*v+H[5])/w]};
export function warp(img,q,S=320){
  const {data:d,width:w,height:h}=img,H=homography(q),out=new Uint8ClampedArray(S*S*4),ss=2;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let r=0,g=0,b=0;
    for(let j=0;j<ss;j++)for(let i=0;i<ss;i++){let [a,c]=mapPt(H,(x+(i+.5)/ss)/S,(y+(j+.5)/ss)/S);a=Math.min(w-1.001,Math.max(0,a));c=Math.min(h-1.001,Math.max(0,c));
      const X=a|0,Y=c|0,fx=a-X,fy=c-Y,p=(Y*w+X)*4,k=p+w*4;for(let z=0;z<3;z++){const v=(d[p+z]*(1-fx)+d[p+4+z]*fx)*(1-fy)+(d[k+z]*(1-fx)+d[k+4+z]*fx)*fy;if(z===0)r+=v;else if(z===1)g+=v;else b+=v}}
    const o=(y*S+x)*4,n=ss*ss;out[o]=r/n;out[o+1]=g/n;out[o+2]=b/n;out[o+3]=255}
  return{data:out,width:S,height:S};
}
const lin=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
const fl=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
export function toLab(img){const n=img.width*img.height,o=new Float32Array(n*3),d=img.data;for(let i=0;i<n;i++){const r=lin[d[i*4]],g=lin[d[i*4+1]],b=lin[d[i*4+2]],x=fl((.4124*r+.3576*g+.1805*b)/.9505),y=fl(.2126*r+.7152*g+.0722*b),z=fl((.0193*r+.1192*g+.9505*b)/1.089);o[i*3]=116*y-16;o[i*3+1]=500*(x-y);o[i*3+2]=200*(y-z)}return o}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const dE=(a,b)=>Math.hypot((a[0]-b[0]),(a[1]-b[1]),(a[2]-b[2]));
export function readCells(w,dbg){ // w: صورة مربعة بعد التعديل
  const S=w.width,C=S/8,L=toLab(w),at=(x,y)=>{x=Math.min(S-1,Math.max(0,x|0));y=Math.min(S-1,Math.max(0,y|0));return(y*S+x)*3};
  const cells=[];
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const cx=(c+.5)*C,cy=(r+.5)*C;
    // لون أرضية الخانة: من أركانها، لأن الحبة ما توصلها
    const cr=[[],[],[]];for(const sx of[-1,1])for(const sy of[-1,1])for(let j=0;j<4;j++)for(let i=0;i<4;i++){const p=at(cx+sx*C*(.375+i*.022),cy+sy*C*(.375+j*.022));for(let z=0;z<3;z++)cr[z].push(L[p+z])}
    const corner=cr.map(med);
    // حافة دائرية: ندور أفضل مركز ونصف قطر
    let best={v:-1};
    for(const oy of[0,-.07,-.14,-.21,.07])for(const ox of[-.07,0,.07])for(const rad of[.27,.31,.35,.39,.43]){
      if(Math.abs(oy)+rad>.6)continue;let hit=[];
      for(let k=0;k<20;k++){const a=k*Math.PI/10,ux=Math.cos(a),uy=Math.sin(a),x=cx+ox*C,y=cy+oy*C,p=at(x+ux*(rad-.055)*C,y+uy*(rad-.055)*C),q=at(x+ux*(rad+.055)*C,y+uy*(rad+.055)*C);hit.push(Math.hypot(L[p]-L[q],L[p+1]-L[q+1],L[p+2]-L[q+2]))}
      hit.sort((a,b)=>a-b);const v=(hit[5]+hit[7]+hit[10])/3; // أغلب الدائرة لازم يكون لها حافة
      if(v>best.v)best={v,ox,oy,rad}}
    const m=[[],[],[]],R=.2;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(i*i+j*j<=17){const p=at(cx+best.ox*C+i/4*R*C,cy+best.oy*C+j/4*R*C),p0=at(cx+i/4*R*C,cy+j/4*R*C);for(let z=0;z<3;z++)m[z].push((L[p+z]+L[p0+z])/2)}
    const center=m.map(med);
    cells.push({r,c,corner,center,ring:best.v,off:best,diff:dE(center,corner)});
  }
  // إضاءة الصورة مو متساوية: نطرح ميلان الإضاءة من لون الأرضية
  const fit=k=>{let A=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],B=[0,0,0,0];for(const x of cells){const f=[1,x.r-3.5,x.c-3.5,(x.r+x.c)%2?1:-1];for(let i=0;i<4;i++){B[i]+=f[i]*x.corner[k];for(let j=0;j<4;j++)A[i][j]+=f[i]*f[j]}}
    for(let i=0;i<4;i++){const p=A[i][i]||1e-6;for(let j=i;j<4;j++)A[i][j]/=p;B[i]/=p;for(let t=0;t<4;t++)if(t!==i){const f=A[t][i];for(let j=i;j<4;j++)A[t][j]-=f*A[i][j];B[t]-=f*B[i]}}return B};
  const pl=fit(0);for(const x of cells){const s=pl[1]*(x.r-3.5)+pl[2]*(x.c-3.5);x.lc=[x.center[0]-s,x.center[1],x.center[2]];x.lk=[x.corner[0]-s,x.corner[1],x.corner[2]]}
  // فاضية أو لا: درجة من الحافة الدائرية ومن فرق اللون، وحد فاصل تلقائي
  const score=x=>Math.min(45,x.ring)+Math.min(45,x.diff)*.5;
  cells.forEach(x=>x.s=score(x));
  // نص اللوحة على الأقل فاضي (أكثر شي ٣٢ حبة)، فأقل ٣٠ درجة هي الخانات الفاضية ومنها نعرف مستوى التشويش
  const cut=v=>{const s=[...v].sort((a,b)=>a-b);let e=s.slice(0,30),t=0;
    for(let k=0;k<3;k++){const m=e[e.length>>1],u=e[Math.floor(e.length*.92)];t=Math.max(6,m+2.2*(u-m)+2.5);e=s.filter(x=>x<t);if(e.length<30)e=s.slice(0,30)}
    // الحد ينحط بنص أوسع فراغ حوله
    let bg=0,bt=t;for(let k=24;k<s.length-1;k++){const lo=s[k],hi=s[k+1],mid=(lo+hi)/2;if(mid<t*.7||mid>t*1.9)continue;const g=(hi-lo)/(3+lo);if(g>bg){bg=g;bt=lo+(hi-lo)*.45}}return bg>.12?bt:t};
  let th=cut(cells.map(x=>x.s));
  // جولة ثانية: نموذج لون الخانة الفاضية لكل لون مربع
  for(let it=0;it<2;it++){
    const emp=[0,1].map(p=>{const e=cells.filter(x=>(x.r+x.c)%2===p&&x.s<th);return e.length>=2?[0,1,2].map(k=>med(e.map(x=>x.lc[k]))):null});
    cells.forEach(x=>{const e=emp[(x.r+x.c)%2],d=e?dE(x.lc,e):x.diff;x.d2=d;x.s=Math.min(45,x.ring)+Math.min(45,x.diff)*.3+Math.min(45,d)*.3});
    th=cut(cells.map(x=>x.s));
  }
  if(dbg)dbg.push(...cells);
  const occ=cells.filter(x=>x.s>=th);
  // فاتح وغامق: مجموعتين حسب اللون
  let g=null;if(occ.length>1){const s=[...occ].sort((a,b)=>a.lc[0]-b.lc[0]);let A=s[0].lc.slice(),B=s[s.length-1].lc.slice();for(let i=0;i<12;i++){const a=occ.filter(x=>dE(x.lc,A)<=dE(x.lc,B)),b=occ.filter(x=>dE(x.lc,A)>dE(x.lc,B));if(!a.length||!b.length)break;A=[0,1,2].map(k=>a.reduce((p,x)=>p+x.lc[k],0)/a.length);B=[0,1,2].map(k=>b.reduce((p,x)=>p+x.lc[k],0)/b.length)}g=A[0]<B[0]?{dark:A,light:B}:{dark:B,light:A}}
  const sep=g?dE(g.dark,g.light):0,bg=med(cells.map(x=>x.lk[0]));
  const lo=med(cells.filter(x=>x.s<th).map(x=>x.s)),hi=med(occ.map(x=>x.s));
  return cells.map(x=>{let v=0,conf=1;
    if(x.s>=th){conf=Math.min(1,(x.s-th)/Math.max(3,(th-lo)*.8));if(sep<14)v=x.lc[0]>bg?1:-1;else{const a=dE(x.lc,g.light),b=dE(x.lc,g.dark);v=a<b?1:-1;conf=Math.min(conf,Math.abs(a-b)/(sep*.45))}}
    else conf=Math.min(1,(th-x.s)/Math.max(3,(th-lo)*.45));
    return{v,conf}});
}
// === مطابقة خطوط اللوحة ===
export function edges(img,max=420){const k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),g=new Float32Array(w*h),d=img.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X0=x/k|0,Y0=y/k|0,X1=Math.min(img.width-1,X0+1/k|0),Y1=Math.min(img.height-1,Y0+1/k|0);let s=0;for(const[a,b]of[[X0,Y0],[X1,Y0],[X0,Y1],[X1,Y1]]){const p=(b*img.width+a)*4;s+=d[p]*.3+d[p+1]*.59+d[p+2]*.11}g[y*w+x]=s/4}
  const ex=new Float32Array(w*h),ey=new Float32Array(w*h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;ex[i]=Math.min(60,Math.abs(g[i+1]-g[i-1]+.5*(g[i+1-w]-g[i-1-w]+g[i+1+w]-g[i-1+w])));ey[i]=Math.min(60,Math.abs(g[i+w]-g[i-w]+.5*(g[i+w-1]-g[i-w-1]+g[i+w+1]-g[i-w+1])))}
  return{ex,ey,w,h,k}}
export function gridScore(E,q){const H=homography(q),{ex,ey,w,h}=E;let on=0,off=0,n=0;const s=(u,v,A)=>{const[x,y]=mapPt(H,u,v);const X=x|0,Y=y|0;return X<1||Y<1||X>=w-1||Y>=h-1?-6:A[Y*w+X]};
  for(let l=0;l<=8;l++){const e=l===0||l===8?1.4:1;for(let t=0;t<40;t++){const p=(t+.5)/40;on+=e*(s(l/8,p,ex)+s(p,l/8,ey));if(l<8){off+=s((l+.5)/8,p,ex)*.5+s(p,(l+.5)/8,ey)*.5+s((l+.25)/8,p,ex)*.25+s(p,(l+.25)/8,ey)*.25+s((l+.75)/8,p,ex)*.25+s(p,(l+.75)/8,ey)*.25}n++}}
  return(on/9.8-off/8*1.0)/40}
export function refine(E,q,steps=[.03,.015,.007,.0035]){const m=Math.max(E.w,E.h);let b=q.map(p=>p.slice()),s=gridScore(E,b);
  for(const st of steps){for(let it=0;it<14;it++){let up=false;
    const tryit=f=>{const c=b.map(p=>p.slice());f(c);const v=gridScore(E,c);if(v>s+1e-6){s=v;b=c;up=true}};const d=st*m;
    for(let i=0;i<4;i++)for(const[x,y]of[[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,-d],[d,-d],[-d,d]])tryit(c=>{c[i][0]+=x;c[i][1]+=y});
    for(const[x,y]of[[d,0],[-d,0],[0,d],[0,-d]])tryit(c=>c.forEach(p=>{p[0]+=x;p[1]+=y}));
    for(const k of[1+st,1-st]){tryit(c=>{const mx=(c[0][0]+c[1][0]+c[2][0]+c[3][0])/4,my=(c[0][1]+c[1][1]+c[2][1]+c[3][1])/4;c.forEach(p=>{p[0]=mx+(p[0]-mx)*k;p[1]=my+(p[1]-my)*k})})}
    if(!up)break}}
  return{q:b,s}}
// تخمين الزوايا: نجرب بدايات مختلفة ونختار الأقوى
export function guess(img){const E=edges(img),{w,h,k}=E,cand=[];const cx=w/2,cy=h/2;
  for(const f of[.98,.9,.82,.74,.66,.58])for(const t of[0,.1,.2])for(const oy of[-.08,0,.08]){const a=Math.min(w,h)*f/2,Y=cy+oy*h;const q=[[cx-a*(1-t),Y-a*(1-t*.6)],[cx+a*(1-t),Y-a*(1-t*.6)],[cx+a,Y+a*(1-t*.6)],[cx-a,Y+a*(1-t*.6)]];cand.push({q,s:gridScore(E,q)})}
  const best=cand.map(c=>refine(E,c.q,[.03,.012])).sort((a,b)=>b.s-a.s).slice(0,4).map(c=>refine(E,c.q,[.02,.008,.004])).sort((a,b)=>b.s-a.s)[0];
  return{q:best.q.map(p=>[p[0]/k,p[1]/k]),s:best.s}}
