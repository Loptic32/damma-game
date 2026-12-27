// ينقب عن وضعيات من مباريات حقيقية: لاعب بمستوى ٥ يغلط، والتحليل العميق يلقى الحركة الأقوى بوضوح
// node tools/mine-games.js <ثواني> <بذرة>   يطبع سطر JSON لكل وضعية
import {Engine,encode,WIN} from '../js/search.js';import {scoreAll} from '../js/levels.js';
import {parse,START,format,legalMoves,applyMove,promotes,result,count,key} from '../js/rules.js';import {mul} from '../tests/selfplay.js';import {decodeLine} from '../js/brain.js';import {flip,makeTools} from './lib.js';
const secs=+process.argv[2],rnd=mul(+process.argv[3]*7717),E=new Engine(19),F=new Engine(16),T0=Date.now();
const {code,safe,deep,steps}=makeTools(E);
let games=0;while(Date.now()-T0<secs*1000){games++;let b=parse(START),s=1;const h=[],seen={};const strong=rnd()<.5?1:-1;E.clear();
  for(let i=0;i<130&&Date.now()-T0<secs*1000;i++){const kk=key(b,s);seen[kk]=(seen[kk]||0)+1;if(result(b,s,seen))break;const L=legalMoves(b,s);let m;
    if(i<5)m=L[rnd()*L.length|0];
    else{const x=s===1?b:flip(b);// لاعب مستوى ٥
      const sc=scoreAll(F,x,1,[],3);let hb=null,hv=-1e9;for(const y of sc){const v=y.s+(rnd()+rnd()+rnd()-1.5)*28;if(v>hv){hv=v;hb=y.m}}
      const LX=legalMoves(x,1);let bm=hb;
      if(LX.length>2){const o=deep(x,[],22000);bm=LX.find(y=>encode(y)===o.code);
        const top3=sc.sort((p,q)=>q.s-p.s)[0].m; // اختيار عمق ٣ بدون عشوائية
        if(encode(top3)!==o.code&&o.score>-240&&o.score<900){F.set(applyMove(x,top3),-1,[]);const w=F.think({maxNodes:22000});const loss=o.score+w.score;
          if(loss>105){const st=steps(x,o.code);if(st){const n=count(x,1)+count(x,-1);const z=applyMove(x,LX.find(y=>encode(y)===o.code));
            console.log(JSON.stringify({pos:format(x),ply:i,n,k:[...x].filter(v=>Math.abs(v)===2).length,bad:code(top3),badLine:decodeLine(applyMove(x,top3),-1,w.pv).slice(0,4).map(code),loss,safe:[safe(x,1),safe(z,-1)],...st}))}}}}
      if(LX.length>2&&i>12){E.set(x,1,[]);const g=E.think({maxNodes:2500});if(Math.abs(g.score)>1100)break}const y=s===strong?bm:hb;m=s===1?y:{...y,from:63-y.from,to:63-y.to,path:y.path.map(q=>63-q),caps:y.caps.map(q=>63-q)}}
    h.push({b,side:s});b=applyMove(b,m);s=-s}}
console.error('games',games);
