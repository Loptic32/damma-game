// واجهة بسيطة للعامل بالخلفية: طلب، نتائج جزئية، وإيقاف فوري
class Brain{
  constructor(){this.n=0;this.wait=new Map()}
  start(){if(this.w)return;this.w=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
    this.w.onmessage=({data:d})=>{const j=this.wait.get(d.id);if(!j)return;if(d.partial){j.partial=d.partial;j.on&&j.on(d.partial)}if(d.done){this.wait.delete(d.id);d.error?j.no(new Error(d.error)):j.ok(d)}};
    this.w.onerror=e=>{for(const j of this.wait.values())j.no(new Error(e.message||'worker'));this.wait.clear();this.w=null}}
  ask(type,data,on){this.start();const id=++this.n;return new Promise((ok,no)=>{this.wait.set(id,{ok,no,on});this.w.postMessage({id,type,...data})})}
  // يوقف التفكير على طول ويرجع آخر نتيجة جزئية
  stop(){let p=null;for(const j of this.wait.values()){p=j.partial||p;j.ok(j.partial?{done:1,stopped:1,...j.partial}:{done:1,stopped:1,cancelled:1})}this.wait.clear();if(this.w){this.w.terminate();this.w=null}return p}
  get busy(){return this.wait.size>0}
}
export const main=new Brain(),aux=new Brain();
