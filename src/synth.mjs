import { CELLS } from './board.mjs';
import { pitch, BEATS, secondsPerStep } from './music.mjs';

export const RATE=44100;
const TAU=2*Math.PI,sin=Math.sin,exp=Math.exp;
const hz=m=>440*2**((m-69)/12);
const limit=x=>Math.max(-1,Math.min(1,x));

function bell(phase,t) {
  const body=sin(phase+.043*sin(phase*2.03))+.19*sin(phase*1.003+.14);
  const sparkle=.21*sin(phase*2.008)*exp(-3*t)+.138*sin(phase*3.021)*exp(-7*t);
  const knock=.16*sin(phase*4.39)*exp(-32*t);
  return .196*(body+sparkle+knock)*exp(-3.63*t);
}
function pluck(phase,t) {
  const bend=phase+.64*exp(-19*t)*sin(phase*1.99);
  const strings=sin(bend)+.138*sin(bend*1.006)+.091*sin(bend*.994);
  const attack=.306*sin(phase*2)*exp(-5.5*t)+.135*sin(phase*3.04)*exp(-9.6*t);
  return .196*(strings+attack)*exp(-4.26*t);
}
function bass(phase,t) {
  const round=sin(phase)+.476*sin(phase*2+.21)+.154*sin(phase*3)*exp(-2.24*t);
  return .289*Math.tanh(round*1.17)*exp(-3.71*t);
}
function percussion(j,t,noise,high) {
  // Each impact has a short transient, then a separately damped shell or sheet.
  if(j===0) {
    const drum=TAU*(49*t+5.36*(1-exp(-32*t)));
    return .459*sin(drum)*exp(-8.25*t)+.083*noise*exp(-265*t);
  }
  if(j===1) {
    const snap=exp(-18.3*t)*(.79+.21*Math.cos(259*t));
    const rattle=.297*high*snap+.082*noise*exp(-33*t);
    return rattle+.17*sin(TAU*186*t)*exp(-26.2*t)+.12*sin(TAU*321*t)*exp(-38*t);
  }
  if(j===2||j===3) {
    const tin=sin(TAU*3909*t)*sin(TAU*4839*t)+.63*sin(TAU*6312*t);
    return (high*.173+tin*.041)*exp(-(j===2?52.4:13.68)*t);
  }
  if(j===4||j===5){
    const phase=TAU*((j===4?97:149)*t+.96*(1-exp(-41*t)));
    return .282*(sin(phase)+.23*sin(phase*1.491)*exp(-8*t))*exp(-8.14*t)+.07*high*exp(-93*t);
  }
  return (.205*sin(TAU*831*t)+.089*sin(TAU*1355*t)+.073*noise)*exp(-31*t);
}

function makeSample(c,k) {
  const cell=CELLS[k],j=cell.i,r=cell.r;
  const n=Math.ceil([1.86,1.62,1.31,[.77,.32,.14,.492,.654,.612,.206][j]][r]*RATE);
  const send=[.151,.139,.022,.046][r];
  const left=new Float32Array(n+Math.ceil(RATE*.389)),right=new Float32Array(left.length);
  const pitchHz=r===3?0:hz(pitch(k,c));
  const pan=r===2||k==='Z'?0:cell.x*.078;
  const l=Math.sqrt(1-pan),rr=Math.sqrt(1+pan);
  const delayA=Math.round(.182*RATE),delayB=Math.round(.261*RATE),delayC=Math.round(.371*RATE);
  const attack=[.0047,.0032,.0092,.00086][r];
  const voice=[bell,pluck,bass][r];
  let seed=71349+193*cell.i,last=0;
  for(let i=0;i<n;i++){
    const t=i/RATE;
    let sample;
    if(r===3){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      const high=noise-last;
      last+=.603*(noise-last);
      sample=percussion(j,t,noise,high);
    } else sample=voice(TAU*pitchHz*t,t);
    const v=sample*Math.min(1,t/attack,(n-i-1)/(.027*RATE));
    left[i]+=v*l;right[i]+=v*rr;
    // Soft, asymmetric early reflections. Low notes and kick stay centred.
    left[i+delayA]+=v*send*rr;
    right[i+delayB]+=v*send*l;
    left[i+delayC]+=v*send*.37;
    right[i+delayC]+=v*send*.43;
  }
  return [left,right];
}
export class Instrument {
  constructor(c){this.setTown(c);}
  setTown(c){
    if(c===this.c)return;
    this.c=c;
    this.bank=new Map();
    this.live=new Map();
  }
  sample(k) {
    if(!this.bank.has(k))this.bank.set(k,makeSample(this.c,k));
    return this.bank.get(k);
  }
  play(audio,k,at) {
    const ctx=audio.ctx;
    if(!ctx||!audio.options.sound||audio.suppressed)return;
    let buffer=this.live.get(k);
    if(!buffer) {
      const pair=this.sample(k);
      buffer=ctx.createBuffer(2,pair[0].length,RATE);
      buffer.copyToChannel(pair[0],0);buffer.copyToChannel(pair[1],1);
      this.live.set(k,buffer);
    }
    const node=ctx.createBufferSource();
    node.buffer=buffer;
    node.connect(audio.fx);
    node.start(Math.max(ctx.currentTime,at??0));
    return node;
  }
  mix(song,loops=4) {
    this.setTown(song.c);
    const span=secondsPerStep(song.bpm)*RATE;
    const n=Math.ceil(BEATS*loops*span);
    const left=new Float32Array(n+Math.ceil(1.89*RATE)),right=new Float32Array(left.length);
    let last=n;
    for(let j=0;j<BEATS*loops;j++){
      const at=Math.round(span*j);
      for(const k of song.pattern[j%BEATS]) {
        const [l,r]=this.sample(k);
        const cap=Math.min(l.length,left.length-at);
        for(let i=0;i<cap;i++) {
          left[at+i]+=l[i];right[at+i]+=r[i];
        }
        last=Math.max(last,at+cap);
      }
    }
    while(last>n&&Math.max(Math.abs(left[last-1]),Math.abs(right[last-1]))<.00019)last--;
    const length=Math.min(left.length,last+Math.round(.05*RATE));
    const fade=Math.round(.038*RATE);
    let peak=.01;
    for(let i=0;i<length;i++){
      const env=Math.min(1,(length-1-i)/fade);
      left[i]=env*Math.tanh(left[i]*1.61);
      right[i]=env*Math.tanh(right[i]*1.61);
      peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    }
    const gain=Math.min(2.35,.918/peak);
    for(let i=0;i<length;i++){left[i]*=gain;right[i]*=gain;}
    return [left.subarray(0,length),right.subarray(0,length)];
  }
}

export function encodeWave([l,r]) {
  const dataBytes=l.length*4;
  const bytes=new ArrayBuffer(44+dataBytes), view=new DataView(bytes);
  const text=(at,s)=>{for(let i=0;i<s.length;i++)view.setUint8(at+i,s.charCodeAt(i));};
  const word=(at,x)=>view.setUint16(at,x,true);
  const size=(at,x)=>view.setUint32(at,x,true);
  text(0,'RIFF');size(4,dataBytes+36);text(8,'WAVE');text(12,'fmt ');
  size(16,16);word(20,1);word(22,2);size(24,RATE);size(28,RATE*4);
  word(32,4);word(34,16);text(36,'data');size(40,dataBytes);
  for(let i=0;i<l.length;i++){
    view.setInt16(44+4*i,Math.round(limit(l[i])*32767),true);
    view.setInt16(46+4*i,Math.round(limit(r[i])*32767),true);
  }
  return bytes;
}
