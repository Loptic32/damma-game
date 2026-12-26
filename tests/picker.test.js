// يتأكد إن كل حركة قانونية تنلعب باللمس خانة خانة، وإن كل نقطة خضرا لها معنى
globalThis.document={getElementById:()=>({addEventListener(){},classList:{}}),createElement:()=>({}),addEventListener(){}};globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.matchMedia=()=>({matches:true});globalThis.localStorage={getItem(){},setItem(){}};
const {Picker}=await import('../js/picker.js');const {legalMoves,applyMove,parse,START}=await import('../js/rules.js');
let s=5;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const board={mark(o){this.d=o.dots||[]},arrows(){},shake(){},async hop(){}};let n=0,bad=0,multi=0;const T=Date.now();
while(Date.now()-T<12000){const b=new Int8Array(64),k=6+rnd()*18|0;for(let i=0;i<k;i++){const q=rnd()*64|0,w=rnd()<.42?1:-1,K=w===1&&rnd()<.5;if(!K&&(q>>3)===(w===1?0:7))continue;b[q]=w*(K?2:1)}
  const L=legalMoves(b,1);if(!L.length)continue;if(!L[0].caps.length&&rnd()<.9)continue;
  for(const m of L){let got=null;const p=new Picker({board,side:1,onMove:x=>{got=x}});p.reset(L,b);await p.tap(m.from);for(const q of m.path.slice(1)){if(got)break;if(!p.dots().length){bad++;break}await p.tap(q)}
    n++;if(m.path.length>2)multi++;const same=got&&got.from===m.from&&got.to===m.to&&got.caps.slice().sort().join()===m.caps.slice().sort().join();if(!same){bad++;if(bad<4)console.log('✗',Array.from(b).join(''),m.path.join('-'),got&&got.path.join('-'))}}
  // كل نقطة تنلمس لازم تحرك
  for(const f of new Set(L.map(m=>m.from))){const p=new Picker({board,side:1,onMove(){this.h=1}});p.reset(L,b);await p.tap(f);for(const d of p.dots()){let h=0;const z=new Picker({board,side:1,onMove(){h=1}});z.reset(L,b);await z.tap(f);await z.tap(d);if(!h&&z.path.length<2){bad++;if(bad<6)console.log('✗ نقطة ميتة',f,d)}}}}
console.log(`لمس: ${n} حركة، متتالية ${multi}، مشاكل ${bad}`);process.exit(bad?1:0);
