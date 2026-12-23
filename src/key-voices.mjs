import { CELLS } from './board.mjs';

// Fictional materials for the eight islands. Each resonator has its own
// frequency, decay time (ms) and gain. These are not samples of actual keyboards.
export const VOICES=[
  {name:'软木',hint:'低沉，收得快',strike:.41,spring:.093,tail:42,modes:[[178,19,.7],[452,12,.59],[863,8,.39],[1857,4,.295]]},
  {name:'汽泡',hint:'轻快，有两声小跳',strike:.4,spring:.17,tail:59,modes:[[274,21,.42],[609,16,.73],[1260,7,.49],[2597,4,.21]],click:4.2},
  {name:'板栗',hint:'饱满，触底清脆',strike:.62,spring:.27,tail:48,modes:[[218,17,.43],[753,12,.7],[1418,9,.56],[3581,5,.28]],click:7.8},
  {name:'苔藓',hint:'安静，回弹柔和',strike:.19,spring:.022,tail:25,modes:[[158,14,.79],[366,10,.61],[827,5,.25],[1344,3,.09]],volume:.71},
  {name:'青瓷',hint:'明亮，留一点尾音',strike:.377,spring:.368,tail:64,modes:[[363,15,.62],[1115,23,.58],[1798,13,.285],[3138,9,.227]]},
  {name:'黑胶',hint:'扎实，带一点沙声',strike:.76,spring:.159,tail:37,modes:[[141,26,.714],[332,15,.66],[1314,7,.41],[2339,6,.285]]},
  {name:'电车',hint:'利落，段落声鲜明',strike:.63,spring:.264,tail:57,modes:[[313,17,.516],[813,13,.674],[2018,10,.575],[4498,5,.31]],click:10.55},
  {name:'雪晶',hint:'轻盈，细小的余响',strike:.328,spring:.145,tail:68,modes:[[295,15,.48],[976,15,.52],[2242,17,.42],[4269,12,.23]],volume:.811},
];
export const SAMPLE_RATE=44100;
export function validVoice(n) {
  return Number.isInteger(n)&&n>=-2&&n<VOICES.length;
}
export const selectVoice=(choice,city)=>choice===-2?-2:choice>=0&&validVoice(choice)?choice:city;
const tau=Math.PI*2;
export function renderKey(i,up=false,space=false) {
  const profile=VOICES[i],rate=SAMPLE_RATE;
  const length=Math.ceil(rate*(.111+profile.tail*.00124));
  const pulse=new Float32Array(length);
  const stretch=space?.778:up?1.33:1;
  let state=31763+i*521+(up?13:0);
  const noise=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2147483648-1;};
  for(const [f,ms,strength]of profile.modes){
    const omega=tau*f*stretch;
    const decay=1000/ms/(space?1.326:up?.761:1);
    const phase=.43*noise();
    for(let j=0;j<length;j++){
      const t=j/rate;
      const harmonic=Math.sin(omega*t+phase+.279*(1-Math.exp(-580*t)));
      pulse[j]+=strength*harmonic*Math.exp(-t*decay);
    }
  }
  let bass=0,treble=0,peak=.01;
  const tap=profile.click&&profile.click*(up?.64:1)*.001;
  for(let j=0;j<length;j++){
    const t=j/rate,v=noise();
    bass+=.053*(v-bass);treble+=.579*(v-treble);
    let signal=pulse[j];
    const brush=(treble-bass)*1.47+v*.17;
    signal+=profile.strike*brush*(2.39*Math.exp(-414*t)+.626*Math.exp(-104*t));
    const ring=(space?861:1736+i*85)*(up?1.171:1);
    signal+=profile.spring*Math.sin(t*tau*ring)*Math.exp(-2445*t/profile.tail);
    if(tap&&t>tap) {
      const x=t-tap;
      signal+=Math.exp(-376*x)*(1.14*brush+Math.sin(x*tau*1754));
    }
    if(space) {
      const x=t-.0043;
      if(x>0)signal+=Math.exp(-171*x)*(.78*brush+.424*Math.sin(tau*x*319.16));
    }
    signal*=Math.min(1,t*5266,(length-1-j)/303);
    pulse[j]=signal;peak=Math.max(peak,Math.abs(signal));
  }
  const level=(up?.247:.532)*(profile.volume??1)*(space?1.079:1);
  for(let j=0;j<length;j++)pulse[j]*=level/peak;
  return pulse;
}

export class KeyVoices {
  constructor(ctx){
    this.ctx=ctx;
    this.bank=new Map();
    this.count=0;
  }
  sample(i,up,space){
    const id=i*4+Number(up)*2+Number(space);
    if(!this.bank.has(id)) {
      const samples=renderKey(i,up,space);
      const buf=this.ctx.createBuffer(1,samples.length,SAMPLE_RATE);
      buf.copyToChannel(samples,0);
      this.bank.set(id,buf);
    }
    return this.bank.get(id);
  }
  sound(fx,city,k,up=false,time=this.ctx.currentTime) {
    if(!VOICES[city])return;
    const c=this.ctx,cell=CELLS[k],space=k==='space';
    const node=c.createBufferSource();
    node.buffer=this.sample(city,up,space);
    const wobble=Math.sin(++this.count*2.391)*.009;
    const offset=cell?.x??0;
    node.playbackRate.value=.957+.019*(cell?.r??1)+.012*Math.abs(offset)+wobble;
    if(c.createStereoPanner) {
      const pan=c.createStereoPanner();
      pan.pan.value=offset*.084;
      node.connect(pan).connect(fx);
    } else node.connect(fx);
    node.start(time);
  }
}
