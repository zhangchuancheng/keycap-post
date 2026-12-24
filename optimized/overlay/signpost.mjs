import {solve,move,canFly} from './board.mjs';
import {icon} from './icons.mjs';

// Keep the plan out of the save book. The postman always waits for input.
// Only re-solve after a detour, not on every animation frame.
export class Signpost {
  constructor(trip){
    this.follow=false;
    this.previousFly=trip.fly;
    this.plan(trip);
  }
  plan(trip){
    const {b,s}=trip;
    let route=solve(b,s,true);
    this.miss=!route;
    if(!route)route=solve(b,s,false);
    this.route=route||[];
    this.index=0;
  }
  get step(){return this.route[this.index];}
  get left(){return this.route.length-this.index;}
  advance(trip,actual){
    const step=this.step;
    this.previousFly=false;
    if(step&&actual.k===step.k&&actual.fly===step.fly)this.index++;
    else this.plan(trip);
    return !!this.step;
  }
  resume(trip){
    this.previousFly=false;
    this.plan(trip);
    return !!this.step;
  }
  restore(trip){trip.fly=!!(this.previousFly&&canFly(trip.b,trip.s));}
  prompt(trip){
    const {k,fly}=this.step;
    const m=move(trip.b,trip.s,k,fly);
    const key=value=>'<kbd>'+value+'</kbd>';
    const after=m.ride?(m.ride==='wind'?'顺风到':'传送到')+key(m.s.at):
      !trip.s.stamp&&m.s.stamp?'拿邮票':m.s.next>trip.s.next?'送信':m.s.on!==trip.s.on?(m.s.on?'开桥':'关桥'):'';
    const lead=fly?'滑翔到':'按';
    const left=this.miss?'先送信':this.left===1?'最后一步':'还需 '+this.left+' 步';
    return lead+key(k)+after+' · '+left;
  }
}

// An air-mail dart indicates the exact input key, even when a wind or whirlpool
// takes the courier elsewhere. It never takes pointer events or enters photos.
export function markGuide(guide,game){
  const arrow=game.marker;
  const on=!!(guide?.step&&game.mode==='play'&&!game.world.flight&&!game.photo&&!game.replaying);
  if(arrow.hidden!==!on)arrow.hidden=!on;
  if(!on)return;
  const w=game.world,k=guide.step.k;
  const at=w.atScreen(k);
  const offset=w.atScreen(k,.45);
  const d=Math.max(11,Math.min(49,Math.hypot(at.x-offset.x,at.y-offset.y)*1.33));
  const lift=game.o.reduced?0:Math.sin(w.t*4.7)*2.25;
  const px=Math.round(at.x),py=Math.round(at.y-d+lift);
  const pos='translate3d('+px+'px,'+py+'px,0)';
  if(arrow.style.transform!==pos)arrow.style.transform=pos;
}
export function lightButton(button,guide){
  if(!button)return;
  const label=!guide?'提示':guide.follow?'停止':'引路';
  const action=!guide?'提示下一步':guide.follow?'停止连续引路':'开启连续引路';
  button.title=action+' · /';
  button.setAttribute('aria-label',action);
  button.classList.toggle('follow',!!guide?.follow);
  const id=!guide?'hint':guide.follow?'cross':'compass';
  if(button.dataset.glyph!==id){
    button.dataset.glyph=id;
    button.innerHTML=icon(id)+'<span>'+label+'</span>';
  }
}
