import {match} from './selfplay.js';import {DEFAULT_W as D} from '../js/search.js';
const run=k=>[0,1,.83,.67,.5,.33,.17,0].map(x=>Math.round(x*k));
const V2={man:100,row:[0,132,80,19,2,-2,-1,0],file:[0,-18,-10,-6],back:7,side:4,run:run(34),king:323,kfirst:108,kmob:0,trade:49,tempo:4};
const AV={man:100,row:[0,148,64,19,4,-1,-3,0],file:[0,-24,-28,-32],back:19,side:6,run:run(58),king:280,kfirst:182,kmob:1,trade:48,tempo:4};
const o={games:16,nodes:2000,threads:2};
const [a,b]=await Promise.all([match(V2,D,{...o,seed:11}),match(AV,D,{...o,seed:12})]);console.log('V2 vs V1',a);console.log('AVG vs V1',b);
