// قد شنو التمرين صعب؟ نخلي بوت بمستوى معين يحله كم مرة، ونعد التضحيات الغلط اللي تغري، وكم حبة ننزل قبل لا نكسب
import {Engine,encode} from '../js/search.js';import {parse,legalMoves,applyMove} from '../js/rules.js';import {scoreAll,LEVELS} from '../js/levels.js';
import {winsBy} from './settle.js';import {mul} from '../tests/selfplay.js';
const code=m=>m.path.join('-'),find=(b,s,c)=>legalMoves(b,s).find(m=>code(m)===c);let E=null;
// كم بالمية بوت المستوى يلقى الحل كامل
export function solveRate(d,level=5,n=60){E=E||new Engine(16);const L=LEVELS[level],r=mul(7);let b=parse(d.pos),p=1;for(const s of d.steps){const ms=legalMoves(b,1);if(ms.length>1){E.clear();const sc=scoreAll(E,b,1,[],L.depth),yes=[...s.ok,...(s.also||[])];let k=0;for(let t=0;t<n;t++){let v=-1e9,m;for(const x of sc){const z=x.s+(r()+r()+r()-1.5)*1.15*L.noise;if(z>v){v=z;m=x.m}}if(yes.includes(code(m)))k++}p*=k/n}b=applyMove(b,find(b,1,s.best));if(s.reply)b=applyMove(b,find(b,-1,s.reply))}return p}
// تضحيات ثانية تجبره ياكل وما تكسب. وأول أكلة لنا بعد كم خطوة، وأكثر نزول بالعدد
export function shapeOf(d){let b=parse(d.pos);const L=legalMoves(b,1),yes=[...d.steps[0].ok,...(d.steps[0].also||[])];const traps=L.filter(m=>!yes.includes(code(m))&&!m.caps.length&&legalMoves(applyMove(b,m),-1)[0]?.caps.length).length;
  let bal=0,dip=0,quiet=0,free=0,pick=0;d.steps.forEach((s,i)=>{const ms=legalMoves(b,1),m=find(b,1,s.best);if(i&&ms.length>1)pick++;bal+=m.caps.length;b=applyMove(b,m);const R=legalMoves(b,-1);if(!m.caps.length&&!R[0]?.caps.length)quiet++;if(s.reply&&i<d.steps.length-1){const q=find(b,-1,s.reply);if(!q.caps.length)free++;bal-=q.caps.length;dip=Math.min(dip,bal);b=applyMove(b,q)}});return{moves:L.length,traps,dip:-dip,quiet,free,pick}}
// ضربة صعبة: ٣ حركات وفوق، وحداها تضحيات ثانية تغري، وتنزل حبتين قبل لا تكسب أو بوت مستوى ٥ يضيعها أغلب المرات
export function hard(d){if(d.steps.length<3)return false;const s=shapeOf(d);if(s.moves<11||s.traps<3)return false;const r=solveRate(d,5);return s.dip>=3||s.dip===2&&r<=.6||s.dip<2&&r<=.25}
// افتتاحية صعبة: نفس الشي، أو تضحيتين كاملة وفيه تضحيات ثانية تغري (بداية الوحدة بس)
export function hardOpen(d){if(hard(d))return true;if(d.steps.length<3)return false;const s=shapeOf(d);return s.dip>=2&&s.traps>=4&&s.moves>=12}
// دفاع صعب: خطته ٣ حركات وفوق، ويضحي مرتين على الأقل، وثلثين حركاتك وفوق تطيح فيها، وبوت مستوى ٥ ما يضمنها أو الدفاع حركتين وأقل
export function hardDef(d){const K=(d.th.length+1)/2;if(K<3||d.give<2)return false;const L=legalMoves(parse(d.pos),1).length,yes=new Set([...d.steps[0].ok,...(d.also||[]),...(d.steps[0].also||[])]);if(yes.size>L*.34)return false;return K>=4||d.steps[0].ok.length<=2||solveRate({...d,steps:[{...d.steps[0],also:[...yes]}]},5)<=.9}
if(import.meta.url==='file://'+process.argv[1]){const {UNITS}=await import('../js/train-data.js');for(const u of UNITS)if((process.argv[2]||'h1,h2').split(',').includes(u.id))u.items.forEach((d,i)=>{const s=shapeOf(d);console.log(u.id,i+1,'خطوات',d.steps.length,'م٤',(solveRate(d,4)*100).toFixed(0),'م٥',(solveRate(d,5)*100).toFixed(0),JSON.stringify(s))})}
