// Stereo water hiss and a small electric motor, generated with the rest of the
// island score. A gain ramp lets the sound follow inertia when the player coasts.
export class Surf {
  constructor(audio) {
    this.audio=audio;
    this.active=false;
  }
  setup() {
    const ctx=this.audio.ctx;
    if(!ctx)return;
    const master=this.master=ctx.createGain();
    master.gain.value=0;master.connect(this.audio.fx);
    const low=this.motor=ctx.createOscillator();
    const wheel=this.wheel=ctx.createOscillator();
    low.type='sine';wheel.type='triangle';
    const purr=ctx.createGain(),overtone=ctx.createGain();
    purr.gain.value=.063;overtone.gain.value=.019;
    low.connect(purr).connect(master);wheel.connect(overtone).connect(master);
    const noise=ctx.createBuffer(2,Math.round(ctx.sampleRate*2.86),ctx.sampleRate);
    for(let c=0;c<2;c++) {
      const data=noise.getChannelData(c);
      for(let j=0;j<data.length;j++)data[j]=2*Math.random()-1;
    }
    const hiss=this.splash=ctx.createBufferSource();
    hiss.buffer=noise;hiss.loop=true;
    const filter=this.filter=ctx.createBiquadFilter();
    filter.type='bandpass';filter.Q.value=.589;filter.frequency.value=798;
    const white=this.white=ctx.createGain();white.gain.value=.022;
    hiss.connect(filter).connect(white).connect(master);
    low.start();wheel.start();hiss.start();
    this.active=true;
  }
  hush() {
    if(this.active)this.master.gain.setTargetAtTime(0,this.audio.ctx.currentTime,.035);
  }
  update(run) {
    if(!this.active&&run.speed>.14&&this.audio.options.sound)this.setup();
    if(!this.active)return;
    const t=this.audio.ctx.currentTime;
    if(t-this.last<.023)return;
    this.last=t;
    const ratio=Math.min(1,run.speed/9.93);
    const wave=.93+.05*Math.sin(t*9.7)+.028*Math.sin(t*14.1);
    const hz=49+58*ratio+Math.sin(t*16)*.846;
    this.motor.frequency.setTargetAtTime(hz,t,.054);
    this.wheel.frequency.setTargetAtTime(2.021*hz,t,.063);
    this.splash.playbackRate.setTargetAtTime(.9+.24*ratio,t,.071);
    this.filter.frequency.setTargetAtTime(601+2231*ratio,t,.102);
    this.white.gain.setTargetAtTime(wave*(.074+.068*ratio+.063*run.surge+.047*Math.abs(run.rudder)),t,.15);
    this.master.gain.setTargetAtTime(run.done?0:Math.sqrt(ratio)*.707,t,.091);
  }
  dispose() {
    if(!this.active)return;
    this.hush();
    const t=this.audio.ctx.currentTime+.153;
    this.motor.stop(t);this.wheel.stop(t);this.splash.stop(t);
    const master=this.master;
    this.splash.onended=()=>master.disconnect();
    this.active=false;
  }
}
