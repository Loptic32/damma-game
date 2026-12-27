// اللوحة: عرض الحبات وحركتها، التظليل، والأسهم المرقمة
import {boardBase,cls,W,H,BW,BH,OX,OY,star$} from './art.js';
import {ar} from './explain.js';
import {promotes} from './rules.js';
import {squareText} from './speak.js';
const X=c=>OX+c*W+W/2,Y=r=>OY+r*H+H/2+1;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export const COL={me:'#1552D8',op:'#E5202B',grey:'#5b5560',good:'#0E8F43'};
export class Board{
  constructor(host,onTap){
    this.el=document.createElement('div');this.el.className='board';this.el.dir='ltr';
    this.el.innerHTML=boardBase()+`<div class="hl"></div><div class="pcs"></div><svg class="ov" viewBox="0 0 ${BW} ${BH}" aria-hidden="true"></svg><div class="sq" role="group" aria-label="اللوحة">${Array.from({length:64},(_,i)=>`<button type="button" data-q="${i}" tabindex="${i===43?0:-1}"></button>`).join('')}</div>`;
    host.replaceChildren(this.el);this.hl=this.el.querySelector('.hl');this.pl=this.el.querySelector('.pcs');this.ov=this.el.querySelector('.ov');
    this.at=new Map();this.b=new Int8Array(64);this.token=0;
    this.sq=[...this.el.querySelectorAll('.sq button')];if(!onTap)this.sq.forEach(x=>x.tabIndex=-1);
    this.el.addEventListener('click',e=>{const t=e.target.closest?.('.sq button'),q=t?+t.dataset.q:this.sqAt(e.clientX,e.clientY);if(q>=0&&onTap)onTap(q)});
    // الأسهم بالكيبورد تنقل بين الخانات
    this.el.addEventListener('keydown',e=>{const t=e.target.closest?.('.sq button'),d={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];if(!t||!d)return;const i=+t.dataset.q,j=i+d;if(j<0||j>63||(Math.abs(d)===1&&(i>>3)!==(j>>3)))return;e.preventDefault();t.tabIndex=-1;this.sq[j].tabIndex=0;this.sq[j].focus()});
  }
  sqAt(x,y){const r=this.el.getBoundingClientRect(),u=r.width/BW,c=Math.floor(((x-r.left)/u-OX)/W),w=Math.floor(((y-r.top)/u-OY)/H);return c<0||c>7||w<0||w>7?-1:w*8+c}
  place(el,q){el.style.setProperty('--c',q&7);el.style.setProperty('--r',q>>3);el.style.zIndex=(q>>3)+1}
  make(p,q){const e=document.createElement('i');e.className='pc s-'+cls(p);this.place(e,q);this.pl.append(e);this.at.set(q,e);return e}
  set(b){this.token++;this.pl.replaceChildren();this.at.clear();this.b=b.slice();for(let i=0;i<64;i++)if(b[i])this.make(b[i],i);this.label()}
  label(d=this.lb||{}){this.lb=d;for(let i=0;i<64;i++){const t=squareText(this.b,i)+((d.dots||[]).includes(i)?'، تقدر تروح لها':'')+(d.sel===i?'، مختارة':'')+((d.must||[]).includes(i)?'، لازم تاكل':'');if(this.sq[i].t!==t){this.sq[i].t=t;this.sq[i].setAttribute('aria-label',t)}}}
  // حركة ناعمة. كل أكلة تنشال وقتها
  async move(m,{fast=false,onHop=null}={}){
    const t=++this.token,b=this.b,e=this.at.get(m.from),p=b[m.from];if(!e)return;
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.at.delete(m.from);e.style.zIndex=30;e.classList.add('mv');const crown=promotes(b,m);b[m.from]=0;
    for(let i=1;i<m.path.length;i++){
      const a=m.path[i-1],q=m.path[i],dist=Math.max(Math.abs((a>>3)-(q>>3)),Math.abs((a&7)-(q&7))),v=m.caps[i-1];
      const ms=calm?1:(fast?130:190)+dist*(fast?22:34);
      e.style.transitionDuration=ms+'ms';if(v!==undefined)e.classList.add('jump'),e.style.setProperty('--jd',ms+'ms');
      void e.offsetWidth;e.style.setProperty('--c',q&7);e.style.setProperty('--r',q>>3);
      if(v!==undefined){await wait(ms*.55);if(t!==this.token)return;const d=this.at.get(v);this.at.delete(v);b[v]=0;if(d){d.classList.add('dead');setTimeout(()=>d.remove(),260)}if(onHop)onHop(i,true);await wait(ms*.45)}
      else{await wait(ms);if(t!==this.token)return;if(onHop)onHop(i,false)}
      if(t!==this.token)return;e.classList.remove('jump');if(i<m.path.length-1)await wait(calm?0:fast?50:90);
    }
    if(t!==this.token)return;
    e.classList.remove('mv');this.place(e,m.to);this.at.set(m.to,e);b[m.to]=p;
    this.label();
    if(crown){b[m.to]=p*2;e.className='pc s-'+cls(p*2)+' crown';setTimeout(()=>e.classList.remove('crown'),600)}
  }
  // نص حركة: أول خطوة من أكل متتالي يختاره اللاعب خانة خانة
  async hop(m,i,opt){const part={from:m.path[i-1],to:m.path[i],path:[m.path[i-1],m.path[i]],caps:m.caps.length?[m.caps[i-1]]:[]};const last=i===m.path.length-1;
    if(!last){const p=this.b[part.from],t=this.token+1;await this.move(part,opt);if(t===this.token&&this.b[part.to]!==p){this.b[part.to]=p;const e=this.at.get(part.to);if(e)e.className='pc s-'+cls(p)}}else await this.move(part,opt)}
  mark({last=[],sel=-1,dots=[],must=[],ask=[],star=-1,good=[]}={}){
    const d=(q,c,h='')=>`<i class="${c}" style="--c:${q&7};--r:${q>>3}">${h}</i>`;
    this.hl.innerHTML=last.map(q=>d(q,'h-last')).join('')+good.map(q=>d(q,'h-good')).join('')+ask.map(q=>d(q,'h-ask')).join('')+must.map(q=>d(q,'h-must')).join('')+(sel>=0?d(sel,'h-sel'):'')+(star>=0?d(star,'h-star',star$):'')+dots.map(q=>d(q,'h-dot','<b></b>')).join('');
    this.el.classList.toggle('dotted',dots.length>0);this.label({dots,sel,must});
  }
  arrows(list=[],{x=[],no=[]}={}){
    let g='';const bd=[];
    // سهمين فوق بعض: واحد يمين وواحد يسار
    const seg=list.map(a=>{const v=(a.p[0]&7)===(a.p[1]&7),f=i=>v?i>>3:i&7;return{v,line:v?a.p[0]&7:a.p[0]>>3,lo:Math.min(f(a.p[0]),f(a.p[1])),hi:Math.max(f(a.p[0]),f(a.p[1])),off:0}});
    seg.forEach((b,j)=>{for(let i=0;i<j;i++){const a=seg[i];if(a.v===b.v&&a.line===b.line&&a.lo<b.hi&&b.lo<a.hi){if(!a.off)a.off=9;b.off=a.off>0?-9:9}}});
    const spots=[],draws=[];
    list.forEach((a,i)=>{const {v,off}=seg[i];
      const ox=v?off:0,oy=v?0:off,col=a.col||COL.me,q=a.p.map(s=>[X(s&7)+ox,Y(s>>3)+oy]),n=q.length-1;
      const dx=Math.sign(q[n][0]-q[n-1][0]),dy=Math.sign(q[n][1]-q[n-1][1]),e=[q[n][0]-dx*2,q[n][1]-dy*2],u=[Math.sign(q[1][0]-q[0][0]),Math.sign(q[1][1]-q[0][1])],s0=[q[0][0]+u[0]*8,q[0][1]+u[1]*8];
      const d='M'+[s0,...q.slice(1,-1),[e[0]-dx*8,e[1]-dy*8]].map(z=>z.join(' ')).join('L'),h=`M${e[0]+dx*5} ${e[1]+dy*5}L${e[0]-dx*9+dy*9} ${e[1]-dy*9+dx*9}L${e[0]-dx*9-dy*9} ${e[1]-dy*9-dx*9}Z`;
      draws.push(`<g class="ar" opacity="${a.dim?.35:1}"><path d="${d}" stroke="#fff" stroke-width="10"/><path d="${h}" fill="#fff" stroke="#fff" stroke-width="4"/><path d="${d}" stroke="${col}" stroke-width="6" ${a.dash?'stroke-dasharray="7 8"':''}/><path d="${h}" fill="${col}"/></g>`);
      if(a.n){const z=n>1?1:0,p0=q[z],p1=q[z+1],len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),at=t=>[p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t];
        // مكان الرقم: بعيد عن الأرقام الثانية
        const c=(len>50?[.5,.3,.7,.18,.82]:[.42,.2,0,-.2]).map(at).find(c=>spots.every(o=>Math.hypot(o[0]-c[0],o[1]-c[1])>19))||at(.42);spots.push(c);
        bd.push(`<g opacity="${a.dim?.6:1}" transform="translate(${c})"><circle r="10" fill="${col}" stroke="#fff" stroke-width="2.4"/><text y="4.8" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fff">${ar(a.n)}</text></g>`)}
    });
    g=draws.reverse().join('');
    for(const q of x)bd.push(`<g transform="translate(${X(q&7)},${Y(q>>3)})"><circle r="10" fill="#E5202B" stroke="#fff" stroke-width="2.2"/><path d="M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6" stroke="#fff" stroke-width="2.8"/></g>`);
    for(const q of no)bd.push(`<g transform="translate(${X(q&7)},${Y(q>>3)})"><path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="7.4"/><path d="M-7 -7L7 7M7 -7L-7 7" stroke="#E5202B" stroke-width="4"/></g>`);
    this.ov.innerHTML=g+bd.join('');
  }
  shake(q){const e=this.at.get(q);if(!e)return;e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}
}
