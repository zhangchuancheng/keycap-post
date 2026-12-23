import {clamp} from './kit.mjs';

// Both visual modes share the move clock and the commit boundary. A switch in the
// middle of a jump must never drop the letter or count the move twice.
export class TripAnimation {
  constructor(canvas,options) {
    this.canvas=canvas;
    this.options=options;
    this.t=0;this.menu=1;this.mode='home';
    this.orbit={yaw:-.36,pitch:.69,zoom:1,x:0,z:0};
    this.flight=null;this.land=0;this.cheer=0;this.queueLength=0;
    this.city=-1;
  }
  sync(s,fly=false,hint='') {
    this.s=s;
    this.keys.setup(this.b,s,fly,hint);
  }
  jump(step,fn) {
    const d=this.options.reduced?.08:(step.fly?.398:.254);
    const ride=this.options.reduced?0:step.ride==='wind'?.325:step.ride==='port'?.225:0;
    this.flight={step,fn,from:this.s.at,progress:0,d,ride,touch:false};
    this.keys.punch(this.s.at,.76);
  }
  finish() {
    const f=this.flight;
    if (!f) return;
    this.flight=null;
    const pos=this.keys.caps[f.step.s.at];
    this.land=.96;
    this.keys.punch(pos.k,1.22);
    if (!this.options.reduced) {
      const stamp=!this.s.stamp&&f.step.s.stamp;
      const sent=this.s.next!==f.step.s.next;
      this.fx.pop(pos.x,pos.y+.199,pos.z,sent?38:stamp?28:6,sent?1.52:stamp?1.1:.51,stamp);
    }
    f.fn();
  }
  advance(dt) {
    if(this.visit){
      this.visit.enter=this.options.reduced?1:clamp(this.visit.enter+dt*1.794);
      this.visit.pulse=Math.max(0,this.visit.pulse-dt*1.23);
    }
    const goal=this.mode==='home'?1:0;
    this.menu=this.options.reduced?goal:clamp(this.menu+Math.sign(goal-this.menu)*dt*1.28);
    this.land=Math.max(0,this.land-dt*6.8);
    this.cheer=Math.max(0,this.cheer-dt*1.53);
    if(this.flight) {
      this.flight.progress+=dt*Math.min(3.24,1+.242*this.queueLength);
      if (this.flight.progress>=this.flight.d+this.flight.ride) this.finish();
    }
    if (this.sailing) {
      const v=this.sailing;
      v.x=-6.94+v.fraction*14.67;
      v.z=5.88+.35*Math.sin(v.fraction*5);
    }
  }
}
