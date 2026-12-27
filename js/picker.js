// اختيار الحركة باللمس: حبة، بعدها النقطة. والأكل المتتالي خانة خانة إذا فيه أكثر من طريق
import {play,buzz} from './sound.js';
import {promotes} from './rules.js';
export class Picker{
  // o: {board, side, onMove(m), before(m)->Promise<bool>, onBad(q), base()->mark الأساسي, showMust}
  constructor(o){Object.assign(this,o);this.reset([],null)}
  reset(legal,b){this.gen=(this.gen||0)+1;this.legal=legal;this.b=b;this.sel=-1;this.k=0;this.path=[];this.busy=false;this.draw()}
  cands(){return this.sel<0?[]:this.legal.filter(m=>m.from===this.sel&&this.path.every((q,i)=>m.path[i]===q))}
  dots(){const c=this.cands(),k=this.path.length;if(!c.length)return[];const same=c.every(m=>m.path.join()===c[0].path.join());if(same)return[c[0].to];
    const s=new Set(c.map(m=>m.path[k]));for(const m of c)if(c.filter(x=>x.to===m.to).length===1&&c.every(x=>x===m||!x.path.includes(m.to)))s.add(m.to);return[...s]}
  draw(){if(!this.b)return;const cap=this.legal[0]?.caps.length,must=cap&&this.showMust!==false?[...new Set(this.legal.map(m=>m.from))]:[];const at=this.path.length?this.path[this.path.length-1]:-1;
    this.board.mark({...(this.base?.()||{}),must:this.path.length>1?[]:must.filter(q=>q!==this.sel),sel:at,dots:this.busy?[]:this.dots()})}
  async tap(q){
    if(this.busy||!this.b)return;const mid=this.path.length>1;
    if(!mid&&this.b[q]*this.side>0&&!(q===this.sel&&this.dots().includes(q))){ // الشيخ ممكن يرجع لنفس خانته بعد لفة أكل
      if(q===this.sel){this.sel=-1;this.path=[];return this.draw()}
      if(!this.legal.some(m=>m.from===q)){this.sel=-1;this.path=[];this.draw();this.board.shake(q);buzz(20);return this.onBad?.(q)}
      this.sel=q;this.path=[q];return this.draw();
    }
    if(this.sel<0)return;
    const k=this.path.length,all=this.cands(),near=all.filter(m=>m.path[k]===q),c=near.length?near:all.filter(m=>m.path.indexOf(q,k)>=k); // الخانة الجاية لها الأولوية
    if(!c.length){if(!mid){this.sel=-1;this.path=[];this.draw()}return}
    const upto=m=>m.path.slice(0,m.path.indexOf(q,k)+1).join();
    if(!c.every(m=>upto(m)===upto(c[0])))return; // أكثر من طريق لنفس الخانة: خانة خانة
    const m=c[0];let idx=m.path.indexOf(q,k);const left=this.cands().filter(x=>x.path.slice(0,idx+1).join()===m.path.slice(0,idx+1).join());
    if(left.every(x=>x.path.join()===m.path.join()))idx=m.path.length-1;
    this.busy=true;const g=this.gen; // لو تغير الوضع والحبة تتحرك، الحركة تنلغي
    if(k===1&&idx===m.path.length-1&&this.before){const go=await this.before(m);if(g!==this.gen)return;if(!go){this.busy=false;this.sel=-1;this.path=[];return this.draw()}}
    this.board.mark({...(this.base?.()||{})});this.board.arrows();
    for(let i=k;i<=idx;i++){await this.board.hop(m,i,{onHop:(_,ate)=>{play(ate?'eat':'move');if(ate)buzz(25)}});if(g!==this.gen)return}
    this.path=m.path.slice(0,idx+1);
    if(idx===m.path.length-1){if(promotes(this.b,m)){play('king');buzz([30,40,60])}this.sel=-1;this.path=[];return this.onMove(m)}
    this.busy=false;this.draw();
  }
}
export async function playMove(board,b,m,opt={}){await board.move(m,{...opt,onHop:(_,ate)=>{play(ate?'eat':'move');if(ate)buzz(25)}});if(promotes(b,m)){play('king');buzz([30,40,60])}}
