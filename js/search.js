// محرك البحث: مولد حركات سريع + ألفا بيتا مع جدول تحويل
const DIR=[-10,-1,1,10];
export const TO100=Int8Array.from({length:64},(_,i)=>((i>>3)+1)*10+(i&7)+1);
const TO64=new Int8Array(100).fill(-1);TO100.forEach((s,i)=>TO64[s]=i);
export const MATE=30000,WIN=29000;
let seed=20240607;const rnd32=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return(t^t>>>14)|0};
const Z1=new Int32Array(500),Z2=new Int32Array(500);for(let i=0;i<500;i++){Z1[i]=rnd32();Z2[i]=rnd32()}
const S1=rnd32(),S2=rnd32();
const zi=(p,s)=>(p+2)*100+s;
// أوزان التقييم، مضبوطة بـ tests/tune.js
export const DEFAULT_W={man:100,row:[0,148,64,19,4,-1,-3,0],file:[0,-24,-28,-32],back:19,side:6,run:[0,58,48,39,29,19,10,0],king:280,kfirst:182,kmob:1,trade:48,tempo:4};
class Stop extends Error{}
const MAXPLY=96,MAXM=160;
export class Engine{
  constructor(bits=18,w=DEFAULT_W){
    this.b=new Int8Array(100).fill(9);for(const s of TO100)this.b[s]=0;
    const n=1<<bits;this.mask=n-1;
    this.t1=new Int32Array(n);this.t2=new Int32Array(n);this.tm=new Int32Array(n);this.ts=new Int16Array(n);this.td=new Int8Array(n);this.tf=new Uint8Array(n);
    this.mf=new Int32Array(MAXPLY*MAXM);this.mn=new Uint8Array(MAXPLY*MAXM);this.mo=new Int32Array(MAXPLY*MAXM);
    this.mc=new Uint8Array(MAXPLY*MAXM*16);
    this.path=new Uint8Array(16);this.capHash=0;
    this.hist=new Int32Array(100*100*2);this.kill=new Int32Array(MAXPLY*2);
    this.r1=new Int32Array(2048);this.r2=new Int32Array(2048);this.rn=0;this.irr=new Int32Array(2048);
    this.un=new Int8Array(MAXPLY*16);this.pv=new Int32Array(MAXPLY*MAXPLY);this.pl=new Int32Array(MAXPLY);
    this.setWeights(w);
  }
  setWeights(w){
    this.w=w;const m=new Int32Array(100),o=new Int32Array(100);
    for(let i=0;i<64;i++){const r=i>>3,c=i&7,f=Math.min(c,7-c);
      m[TO100[i]]=w.man+w.row[r]+w.file[f];
      o[TO100[i]]=w.man+w.row[7-r]+w.file[f]}
    this.pw=m;this.pb=o;
  }
  clear(){this.t1.fill(0);this.t2.fill(0);this.tf.fill(0);this.hist.fill(0);this.kill.fill(0)}
  // hist: قائمة أوضاع سابقة [{b,side}] عشان التكرار
  set(b64,side,hist=[]){
    this.rn=0;
    for(const h of hist){const [a,c]=this.hashOf(h.b,h.side);this.r1[this.rn]=a;this.r2[this.rn]=c;this.irr[this.rn]=0;this.rn++}
    this.cw=0;this.cb=0;this.kw=0;this.kb=0;
    for(let i=0;i<64;i++){const p=b64[i];this.b[TO100[i]]=p;if(p>0){this.cw++;if(p===2)this.kw++}else if(p<0){this.cb++;if(p===-2)this.kb++}}
    this.side=side;[this.h1,this.h2]=this.hashOf(b64,side);
    this.base=this.rn;
  }
  hashOf(b64,side){let a=0,c=0;for(let i=0;i<64;i++){const p=b64[i];if(p){a^=Z1[zi(p,TO100[i])];c^=Z2[zi(p,TO100[i])]}}if(side===-1){a^=S1;c^=S2}return[a,c]}
  // === توليد الأكل ===
  genCaps(ply){
    const b=this.b,side=this.side,base=ply*MAXM;this.gc=0;this.gm=0;this.gb=base;
    const man=side,king=2*side;
    for(let i=0;i<64;i++){const s=TO100[i],p=b[s];
      if(p===man){
        for(let d=0;d<4;d++){const D=DIR[d];if(D===10*side)continue;const v=b[s+D];if(v!==9&&v*side<0&&b[s+2*D]===0){b[s]=0;this.walkMan(s,s,0,0);b[s]=man;break}}
      }else if(p===king){
        b[s]=0;this.walkKing(s,s,0,-1,0);b[s]=king;
      }
    }
    return this.gc;
  }
  addCap(from,to,n,h){
    if(n<this.gm)return;const B=this.gb;
    if(n>this.gm){this.gm=n;this.gc=0}
    const code=from|to<<7|(h&0x3FFFF)<<14;
    for(let i=0;i<this.gc;i++)if(this.mf[B+i]===code)return;
    if(this.gc>=MAXM)return;
    const k=B+this.gc++;this.mf[k]=code;this.mn[k]=n;const q=k*16;for(let i=0;i<n;i++)this.mc[q+i]=this.path[i];
  }
  walkMan(from,s,n,h){
    const b=this.b,side=this.side;let more=false;
    if(n<16)for(let d=0;d<4;d++){const D=DIR[d];if(D===10*side)continue;const e=s+D,v=b[e];
      if(v!==9&&v*side<0&&b[e+D]===0){more=true;b[e]=0;this.path[n]=e;this.walkMan(from,e+D,n+1,(h+Z1[e])|0);b[e]=v}}
    if(!more&&n)this.addCap(from,s,n,h);
  }
  walkKing(from,s,n,last,h){
    const b=this.b,side=this.side;let more=false;
    if(n<16)for(let d=0;d<4;d++){if(d===3-last)continue;const D=DIR[d];let e=s+D;while(b[e]===0)e+=D;
      const v=b[e];if(v===9||v*side>0)continue;let t=e+D;if(b[t]!==0)continue;more=true;
      b[e]=0;this.path[n]=e;
      while(b[t]===0){this.path[n]=e;this.walkKing(from,t,n+1,d,(h+Z1[e])|0);t+=D}
      b[e]=v}
    if(!more&&n)this.addCap(from,s,n,h);
  }
  genQuiet(ply){
    const b=this.b,side=this.side,man=side,king=2*side,B=ply*MAXM;let n=0;
    for(let i=0;i<64;i++){const s=TO100[i],p=b[s];
      if(p===man){const f=s-10*side;if(b[f]===0){this.mf[B+n]=s|f<<7;this.mn[B+n++]=0}
        if(b[s-1]===0){this.mf[B+n]=s|(s-1)<<7;this.mn[B+n++]=0}if(b[s+1]===0){this.mf[B+n]=s|(s+1)<<7;this.mn[B+n++]=0}}
      else if(p===king)for(let d=0;d<4;d++){const D=DIR[d];let t=s+D;while(b[t]===0&&n<MAXM-1){this.mf[B+n]=s|t<<7;this.mn[B+n++]=0;t+=D}}}
    return n;
  }
  anyQuiet(){const b=this.b,side=this.side;for(let i=0;i<64;i++){const s=TO100[i],p=b[s];if(p===side){if(b[s-10*side]===0||b[s-1]===0||b[s+1]===0)return true}else if(p===2*side){if(b[s-10]===0||b[s+10]===0||b[s-1]===0||b[s+1]===0)return true}}return false}
  make(ply,k){
    const b=this.b,c=this.mf[k],from=c&127,to=c>>7&127,n=this.mn[k],side=this.side,p=b[from];
    this.r1[this.rn]=this.h1;this.r2[this.rn]=this.h2;
    const fwd=n>0||(p===side&&from-to===10*side);this.irr[this.rn+1]=fwd?this.rn+1:this.irr[this.rn];this.rn++;
    let h1=this.h1^Z1[zi(p,from)]^S1,h2=this.h2^Z2[zi(p,from)]^S2;b[from]=0;
    for(let i=0,q=k*16,u=ply*16;i<n;i++){const e=this.mc[q+i],v=b[e];this.un[u+i]=v;b[e]=0;h1^=Z1[zi(v,e)];h2^=Z2[zi(v,e)];if(v===2)this.kw--;else if(v===-2)this.kb--}
    if(side===1)this.cb-=n;else this.cw-=n;
    let np=p;if(p===side&&(side===1?to<20:to>80)){np=2*side;if(side===1)this.kw++;else this.kb++}
    b[to]=np;h1^=Z1[zi(np,to)];h2^=Z2[zi(np,to)];this.h1=h1;this.h2=h2;this.side=-side;
    return p;
  }
  unmake(ply,k,p){
    const b=this.b,c=this.mf[k],from=c&127,to=c>>7&127,n=this.mn[k],side=-this.side;this.side=side;
    if(b[to]!==p){if(side===1)this.kw--;else this.kb--}
    b[to]=0;b[from]=p;
    for(let i=0,q=k*16,u=ply*16;i<n;i++){const v=this.un[u+i];b[this.mc[q+i]]=v;if(v===2)this.kw++;else if(v===-2)this.kb++}
    if(side===1)this.cb+=n;else this.cw+=n;
    this.rn--;this.h1=this.r1[this.rn];this.h2=this.r2[this.rn];
  }
  evaluate(){
    const b=this.b,w=this.w,pw=this.pw,pb=this.pb,run=w.run;let v=0;
    for(let i=0;i<64;i++){const s=TO100[i],p=b[s];if(p===0)continue;
      if(p===1){v+=pw[s];const q=b[s+10];if(q===1||q===2)v+=w.back;if(b[s+1]===1)v+=w.side;let t=s-10;while(b[t]===0)t-=10;if(b[t]===9)v+=run[i>>3]}
      else if(p===-1){v-=pb[s];const q=b[s-10];if(q===-1||q===-2)v-=w.back;if(b[s+1]===-1)v-=w.side;let t=s+10;while(b[t]===0)t+=10;if(b[t]===9)v-=run[7-(i>>3)]}
      else{let m=0;for(let d=0;d<4;d++){let t=s+DIR[d];while(b[t]===0){m++;t+=DIR[d]}}const x=w.king+m*w.kmob;v+=p>0?x:-x}}
    if(this.kw)v+=w.kfirst;if(this.kb)v-=w.kfirst;
    const tot=this.cw+this.cb;v+=w.trade*(this.cw-this.cb)*(32-tot)/32;
    v|=0;return(this.side===1?v:-v)+w.tempo;
  }
  search(depth,alpha,beta,ply){
    this.pl[ply]=0;
    if((++this.nodes&1023)===0){if(this.nodes>this.maxNodes&&this.canStop)throw new Stop;if(this.deadline&&this.canStop&&performance.now()>this.deadline)throw new Stop}
    if(ply){
      for(let i=this.rn-4,lo=this.irr[this.rn];i>=lo;i-=2)if(this.r1[i]===this.h1&&this.r2[i]===this.h2)return 0;
      const me=this.side===1?this.cw:this.cb;if(!me)return-MATE+ply;
    }
    const nc=this.genCaps(ply);
    if(this.cw===1&&this.cb===1&&ply)return nc?MATE-ply-1:0;
    if(ply>=MAXPLY-2)return this.evaluate();
    if(!nc&&depth<=0)return this.anyQuiet()?this.evaluate():-MATE+ply;
    if(depth<0)depth=0;
    // جدول التحويل
    const ti=this.h1&this.mask,pvNode=beta-alpha>1;let ttm=0;
    if(this.tf[ti]&&this.t1[ti]===this.h1&&this.t2[ti]===this.h2){
      ttm=this.tm[ti];
      if(ply&&!pvNode&&this.td[ti]>=depth){let s=this.ts[ti];if(s>WIN)s-=ply;else if(s<-WIN)s+=ply;const f=this.tf[ti];if(f===1||(f===2&&s>=beta)||(f===3&&s<=alpha))return s}
    }
    const B=ply*MAXM;let n=nc;
    if(!nc){n=this.genQuiet(ply);if(!n)return-MATE+ply}
    const mo=this.mo,mf=this.mf,k0=this.kill[ply*2],k1=this.kill[ply*2+1],hs=this.side===1?0:10000;
    for(let i=0;i<n;i++){const m=mf[B+i];let o;
      if(m===ttm)o=1e9;else if(nc)o=0;else if(m===k0)o=9e8;else if(m===k1)o=8e8;
      else{const f=m&127,t=m>>7&127;o=this.hist[hs+f*100+t];const d=(f-t)*this.side;if(d===10&&this.b[f]===this.side)o+=(this.side===1?t<30:t>70)?5e8:20}
      mo[B+i]=o}
    let best=-MATE-1,bm=0;const a0=alpha,ext=nc===1&&ply<this.rootDepth*2?1:0;
    for(let i=0;i<n;i++){
      let j=i;for(let q=i+1;q<n;q++)if(mo[B+q]>mo[B+j])j=q;
      if(j!==i){this.swap(B+i,B+j)}
      const k=B+i,m=mf[k];
      const p=this.make(ply,k);let s;const nd=depth-1+ext;
      if(i===0)s=-this.search(nd,-beta,-alpha,ply+1);
      else{let r=0;if(!nc&&depth>=3&&i>=3){r=1;if(i>=8&&depth>=5)r=2;if(mo[k]>=5e8)r=0}
        s=-this.search(nd-r,-alpha-1,-alpha,ply+1);
        if(r&&s>alpha)s=-this.search(nd,-alpha-1,-alpha,ply+1);
        if(s>alpha&&s<beta)s=-this.search(nd,-beta,-alpha,ply+1)}
      this.unmake(ply,k,p);
      if(s>best){best=s;bm=m;
        if(s>alpha){alpha=s;const P=ply*MAXPLY,Q=P+MAXPLY,l=this.pl[ply+1];this.pv[P]=m;for(let q=0;q<l;q++)this.pv[P+1+q]=this.pv[Q+q];this.pl[ply]=l+1;
          if(ply===0){this.rootBest=m;this.rootScore=s}
          if(s>=beta){if(!nc){if(m!==k0){this.kill[ply*2+1]=k0;this.kill[ply*2]=m}const z=hs+(m&127)*100+(m>>7&127);if((this.hist[z]+=depth*depth)>1e8)for(let q=0;q<20000;q++)this.hist[q]>>=1}break}}}
    }
    if(depth>=this.td[ti]||this.t1[ti]!==this.h1||this.tf[ti]!==1||true){let s=best;if(s>WIN)s+=ply;else if(s<-WIN)s-=ply;this.t1[ti]=this.h1;this.t2[ti]=this.h2;this.tm[ti]=bm;this.ts[ti]=s;this.td[ti]=depth;this.tf[ti]=best>=beta?2:best>a0?1:3}
    return best;
  }
  swap(a,c){const{mf,mn,mo,mc}=this;let t=mf[a];mf[a]=mf[c];mf[c]=t;t=mn[a];mn[a]=mn[c];mn[c]=t;t=mo[a];mo[a]=mo[c];mo[c]=t;if(mn[a]||mn[c]){const x=a*16,y=c*16;for(let i=0;i<16;i++){t=mc[x+i];mc[x+i]=mc[y+i];mc[y+i]=t}}}
  // تفكير بتعميق متدرج
  think({maxDepth=60,maxNodes=1e12,time=0,onIter=null}={}){
    this.nodes=0;this.maxNodes=maxNodes;this.deadline=time?performance.now()+time:0;this.kill.fill(0);this.irr[this.rn]=0;
    for(let i=0;i<20000;i++)this.hist[i]>>=3;
    let out=null,score=0;
    const keep={rn:this.rn,b:this.b.slice(),side:this.side,h1:this.h1,h2:this.h2,cw:this.cw,cb:this.cb,kw:this.kw,kb:this.kb};
    for(let d=1;d<=maxDepth;d++){
      this.rootDepth=d;this.canStop=d>1;this.rootBest=0;
      try{
        let lo=-MATE,hi=MATE;if(d>=4&&Math.abs(score)<WIN){lo=score-40;hi=score+40}
        let s=this.search(d,lo,hi,0);
        if(s<=lo||s>=hi)s=this.search(d,-MATE,MATE,0);
        score=s;out={code:this.pv[0],score:s,depth:d,nodes:this.nodes,pv:Array.from(this.pv.subarray(0,this.pl[0]))};
        if(onIter)onIter(out);
        if(Math.abs(s)>WIN&&MATE-Math.abs(s)<=d)break;
      }catch(e){if(!(e instanceof Stop))throw e;
        this.b.set(keep.b);Object.assign(this,{rn:keep.rn,side:keep.side,h1:keep.h1,h2:keep.h2,cw:keep.cw,cb:keep.cb,kw:keep.kw,kb:keep.kb});
        break}
    }
    if(out)out.nodes=this.nodes;return out;
  }
}
export const codeFrom=c=>TO64[c&127],codeTo=c=>TO64[c>>7&127];
// رمز الحركة من حركة القوانين (نفس ترميز المحرك)
export function encode(m){if(!m.caps.length)return TO100[m.from]|TO100[m.to]<<7;let h=0;for(const c of m.caps)h=(h+Z1[TO100[c]])|0;return TO100[m.from]|TO100[m.to]<<7|(h&0x3FFFF)<<14}
