// أصوات مولدة بالكود، بدون ملفات
import {S} from './store.js';
let ac=null;
const ctx=()=>{if(!ac)try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{}if(ac&&ac.state==='suspended')ac.resume();return ac};
function tone(f,t,d,v=.18,type='sine',to=f){const a=ctx();if(!a)return;const o=a.createOscillator(),g=a.createGain(),n=a.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.006);g.gain.exponentialRampToValueAtTime(.0008,n+d);o.connect(g).connect(a.destination);o.start(n);o.stop(n+d+.02)}
function knock(t,v,f){const a=ctx();if(!a)return;const n=a.currentTime+t,b=a.createBuffer(1,a.sampleRate*.05,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=(Math.random()*2-1)*Math.exp(-i/(a.sampleRate*.008));const s=a.createBufferSource(),q=a.createBiquadFilter(),g=a.createGain();s.buffer=b;q.type='bandpass';q.frequency.value=f;q.Q.value=1.2;g.gain.value=v;s.connect(q).connect(g).connect(a.destination);s.start(n)}
const P={move(){knock(0,.7,900);tone(210,0,.07,.16,'triangle',150)},eat(){knock(0,1,1500);tone(420,0,.09,.16,'square',130);tone(130,.02,.12,.2,'triangle',80)},king(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.08,.22,.14,'triangle'))},win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.11,.32,.15,'triangle'))},lose(){[392,330,262].forEach((f,i)=>tone(f,i*.17,.34,.14,'triangle'))},draw(){[440,440].forEach((f,i)=>tone(f,i*.2,.2,.12,'triangle'))},ok(){[659,988].forEach((f,i)=>tone(f,i*.09,.2,.14,'triangle'))},bad(){tone(180,0,.2,.12,'sawtooth',120)}};
export const play=n=>{if(S.set.sound)try{P[n]()}catch{}};
export const buzz=p=>{if(S.set.vib)try{navigator.vibrate&&navigator.vibrate(p)}catch{}};
