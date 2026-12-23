import { CELLS } from './board.mjs';
import { KeyVoices, selectVoice } from './key-voices.mjs';

// Four-bar phrases, transposed per island. All sounds are generated locally.
const harmony=[
  [[0,4,7,11,14],[4,7,11,14,19],[5,9,12,16,19],[7,11,14,17,21]],
  [[0,4,7,9,14],[-3,0,4,7,11],[-5,-1,2,5,9],[-7,-3,0,4,7]],
  [[0,3,7,10,14],[-5,-2,2,5,9],[-4,0,3,7,10],[-2,2,5,9,12]],
  [[0,3,7,12,14],[5,8,12,15,19],[3,7,10,14,17],[-2,2,5,10,12]],
];
const scores=[
  [0,1,3,2,4,2,3,1, 0,1,2,4,3,2,4,1],
  [0,2,3,4,1,2,4,3, 0,1,2,4,3,1,2,1],
  [0,2,1,2,3,2,4,2, 0,1,3,2,4,1,2,3],
  [0,2,1,3,2,4,3,1, 0,1,2,3,4,2,1,4],
];
const tonic=[60,62,57,59,65,55,58,60];
const bpm=[86,100,108,69,76,117,94,73];
const pitches=[0,2,4,7,9];
export function noteFor(k,c=0) {
  const q=CELLS[k];
  if(!q) return 60;
  return tonic[c]+(1-q.r)*12+Math.floor(q.i/5)*12+pitches[q.i%5];
}
const hz=m=>440*2**((m-69)/12);
export class AudioPost {
  constructor(options) {
    this.options=options;
    this.ctx=null;this.city=0;this.next=0;this.index=0;
    this.suppressed=false;this.paused=false;
  }
  unlock() {
    if(!this.options.sound||this.unavailable) return;
    try {
      if(!this.ctx) this.boot(new AudioContext({latencyHint:'interactive'}));
      if (this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    } catch {this.unavailable=true;}
  }
  boot(ctx) {
    this.ctx=ctx;
    this.out=ctx.createGain();
    this.out.gain.value=0;
    this.score=ctx.createGain();
    this.score.connect(this.out);
    this.fx=ctx.createGain();
    this.fx.connect(this.out);
    this.meter=ctx.createAnalyser();
    this.meter.fftSize=2048;
    this.meter.smoothingTimeConstant=.752;
    this.meter.minDecibels=-76;this.meter.maxDecibels=-17;
    this.fx.connect(this.meter);
    this.bins=new Uint8Array(this.meter.frequencyBinCount);
    this.bands=new Float32Array(20);
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-10;comp.ratio.value=6;comp.knee.value=8;
    this.out.connect(comp).connect(ctx.destination);
    this.keys=new KeyVoices(ctx);
    this.apply();
    this.arrive(this.city);
  }
  apply() {
    if(!this.ctx) return;
    const t=this.ctx.currentTime;
    const o=this.options;
    this.out.gain.setTargetAtTime(o.sound&&!this.suppressed?o.volume*.78:0,t,.019);
    this.score.gain.setTargetAtTime(o.music&&!this.paused?.66:0,t,.12);
  }
  arrive(c) {
    this.city=c;this.index=0;
    this.next=(this.ctx?.currentTime??0)+.063;
  }
  spectrum() {
    if(!this.meter)return null;
    this.meter.getByteFrequencyData(this.bins);
    const scale=this.meter.fftSize/this.ctx.sampleRate;
    for(let i=0;i<20;i++){
      const lo=Math.max(1,Math.round(43*1.32**i*scale));
      const hi=Math.min(this.bins.length,Math.max(lo+1,Math.round(43*1.32**(i+1)*scale)));
      let peak=0;
      for(let j=lo;j<hi;j++)peak=Math.max(peak,this.bins[j]);
      this.bands[i]=peak/255;
    }
    return this.bands;
  }
  tone(midi,at,length,gain,target=this.fx,type='sine',attack=.004,slide=0) {
    const ctx=this.ctx;
    const osc=ctx.createOscillator(), v=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz(midi),at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz(midi+slide),at+length*.83);
    v.gain.setValueAtTime(.00001,at);
    v.gain.linearRampToValueAtTime(gain,at+attack);
    v.gain.exponentialRampToValueAtTime(.00001,at+length);
    osc.connect(v).connect(target);
    osc.start(at);osc.stop(at+length+.005);
  }
  tap(k,up=false,voice=selectVoice(this.options.voice,this.city),time) {
    if(!this.ctx||!this.options.sound||this.suppressed)return;
    this.keys.sound(this.fx,voice,k,up,time);
  }
  chime(k,when,volume=.17,length=.83) {
    if(!this.ctx||!this.options.sound)return;
    const t=when??this.ctx.currentTime;
    const note=noteFor(k,this.city);
    this.tone(note,t,length,volume,this.fx);
    this.tone(note+12,t,length*.51,volume*.32,this.fx,'triangle');
    this.tone(note+19,t,length*.32,volume*.118,this.fx);
  }
  greet(city,line){
    if(!this.ctx||!this.options.sound)return;
    const when=this.ctx.currentTime;
    if(city===5&&line===1){
      for(const [off,low] of [[0,true],[.208,false],[.333,false],[.558,true],[.792,false]]){
        const t=when+off;
        this.tone(low?51:72,t,low?.224:.094,low?.365:.171,this.fx,'sine',.0018,low?-23:-10);
        this.tone(low?59:86,t,.058,.073,this.fx,'triangle',.001,-7);
      }
      return;
    }
    if(city===4&&line===2){
      for(const [m,g]of [[84,.155],[96,.061],[103,.029]])this.tone(m,when,1.37,g);
      return;
    }
    if(city===7&&line===2){
      this.chime('F',when,.141,1.05);this.chime('J',when+.278,.126,1.171);
      return;
    }
    const root=tonic[city]+(line===2?12:7);
    const rolls=[[0,4,7],[7,12],[0,7,4],[12,9,4],[7,9],[0,12],[0,4,5],[4,9,12]];
    const notes=rolls[city];
    for(const [j,n] of notes.entries()){
      const m=root+(line===1?notes[notes.length-1-j]:n);
      this.tone(m,when+.087*j,.301,.108,this.fx,'sine',.009,city===1?1:0);
      this.tone(m+12,when+.087*j,.162,.034,this.fx,'triangle',.01);
    }
  }
  cue(id) {
    if (!this.ctx||!this.options.sound) return;
    const t=this.ctx.currentTime;
    const list={
      stamp:[76,83,88],post:[69,76,81],end:[65,69,72,79,77,84],start:[64,67,72],
      bite:[72,79],plop:[58],
      hint:[72,76],undo:[66,60],switch:[76,81],fly:[69,76,83],low:[48,44],open:[70,74],close:[72,67],
    }[id]||[72];
    for (let i=0;i<list.length;i++) {
      const v=id==='low'?.082:.15;
      this.tone(list[i],t+i*(id==='end'?.104:.069),id==='low'?.15:.58,v);
    }
  }
  beat(when,i) {
    const c=this.city, tempo=30/bpm[c];
    const part=(Math.floor(i/8)%4);
    const chord=harmony[[0,1,2,3,0,2,3,1][c]][part];
    const root=tonic[c], pos=i%8;
    const pattern=scores[c%4];
    const voice=pattern[i%16];
    if (pos===0||pos===4) {
      const bass=root-24+chord[0]+(pos===4?7:0);
      this.tone(bass,when,tempo*5,.16,this.score,'sine',.022);
      this.tone(bass+12,when,tempo*2,.047,this.score,'triangle',.027);
    }
    if (pos===0) {
      for(let j=1;j<=3;j++) this.tone(root+chord[j]-12,when+.012*j,tempo*10,.046,this.score,'sine',.34);
    }
    if (pos!==7&&(![3,7].includes(c)||pos%2===0)) {
      const note=root+chord[voice];
      this.tone(note,when,tempo*3.6,pos%2?.039:.074,this.score,'sine',.011);
      this.tone(note+12,when,tempo*1.86,.014,this.score,'triangle',.007);
    }
    if (i%64>=32&&(pos===2||pos===5||pos===7)) {
      const note=root+12+chord[[1,2,3,1][part]];
      this.tone(note,when+tempo*.18,tempo*4,.047,this.score,'sine',.043);
    }
  }
  tick() {
    if (!this.ctx||this.ctx.state!=='running'||this.suppressed||this.paused||
        !this.options.music||!this.options.sound) return;
    const now=this.ctx.currentTime;
    if(this.next<now) this.next=now+.023;
    while(this.next<now+.19) {
      this.beat(this.next,this.index++);
      this.next+=30/bpm[this.city];
    }
  }
}
