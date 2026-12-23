import { clamp } from './kit.mjs';
import { viewOf } from './camera-book.mjs';

// A lap has four views on each island. The railways and moving landmarks
// have a longer shot so a train has time to enter the frame.
export function sequence(city){
  const places=[[2,1],[4,2],[1,2],[2,4],[2,1],[4,2],[1,2],[2,1]][city];
  return [0,3,...places];
}
export function duration(city,index) {
  if(index===3&&(city===1||city===6))return 9.62;
  if(index===0)return 6.87;
  if(index===3)return 6.48;
  return index===4?4.65:5.526;
}
// The axis and crop are derived from the same anchors as manual photographs.
export function travel(w,index,u) {
  const o=viewOf(index,w);
  if(w.options.reduced)return o;
  const s=(clamp(u)-.5)*2;
  const sign=w.city%2?-1:1;
  if(w.flat) {
    o.yaw+=s*.061*sign;
    o.zoom=1.017+s*.046;
    if(index===3&&(w.city===1||w.city===6))o.x=Math.sin(w.t*.467+.334)*(w.city===6?2.57:1.849);
  } else if(index===0){
    o.pitch=.481+.117*u;
    o.yaw=sign*(.395-.411*u);
    o.zoom=.96+.103*u;
  } else if(index===3) {
    o.yaw+=sign*s*.115;
    o.pitch+=s*.024;
    o.zoom=.994+.039*s;
  } else if(index===1) {
    o.pitch+=s*.043;
    o.yaw+=sign*s*.295;
    o.zoom=1.043+.093*s;
  } else {
    o.yaw+=s*.283*sign;
    o.zoom=1.009-.067*s;
  }
  return o;
}
export class Tour {
  constructor(room){
    this.room=room;
    this.step=0;
    this.elapsed=0;
    this.crossing=0;
    this.tips=3.44;
    this.before=room.state.pose;
    this.dissolve=room.el.querySelector('.dissolve');
    this.notice=room.el.querySelector('.tourNotice');
    this.place=room.el.querySelector('.tourPlace');
    this.room.state.hold=false;
    room.toggle(true);
    room.el.classList.add('touring');
    this.shot();
  }
  shot(){
    const {g,state}=this.room,w=g.world;
    const index=sequence(state.city)[this.step];
    this.span=duration(state.city,index);
    state.pose=index===1?1:0;
    this.room.choose(index);
    w.orbit=travel(w,index,this.elapsed/this.span);
    w.update(0);
  }
  freeze() {
    const w=this.room.g.world;
    w.draw();
    const el=this.dissolve;
    // Only the previous frame is held for the short crossfade.
    const k=Math.min(1,1600/Math.max(w.canvas.width,w.canvas.height));
    el.width=Math.round(w.canvas.width*k);
    el.height=Math.round(w.canvas.height*k);
    el.getContext('2d',{alpha:false}).drawImage(w.canvas,0,0,el.width,el.height);
    el.style.opacity=1;
    el.hidden=false;
    this.crossing=.742;
  }
  go(step,delta){
    if(!this.room.g.o.reduced)this.freeze();
    this.step=step;
    if(delta)this.room.switchCity(delta,false);
    this.elapsed=0;
    this.shot();
  }
  tick(dt){
    const room=this.room;
    this.elapsed+=dt;
    if(this.elapsed>=this.span) {
      const step=(this.step+1)%4;
      this.go(step,step?0:1);
    }
    if(this.crossing>0) {
      this.crossing=Math.max(0,this.crossing-dt);
      const a=this.crossing/.742;
      this.dissolve.style.opacity=a*a*(3-2*a);
      if(!this.crossing)this.dissolve.hidden=true;
    }
    const u=clamp(this.elapsed/this.span);
    const w=room.g.world;
    this.tips=Math.max(0,this.tips-dt);
    this.notice.style.opacity=clamp(this.tips*2);
    this.place.style.opacity=this.step===0?clamp(Math.min(this.elapsed*1.752,(.789-u)*4.27)):0;
    if(room.state.index===1)room.state.pose=u<.645?1:0;
    w.orbit=travel(w,room.state.index,u);
  }
  end() {
    const room=this.room;
    room.state.pose=this.before;
    this.dissolve.hidden=true;
    this.dissolve.width=this.dissolve.height=1;
    room.el.classList.remove('touring');
    room.toggle(false);
    room.manual=true;
    room.paint();
  }
}
