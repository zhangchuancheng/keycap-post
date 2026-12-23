import { TAU, mix, seeded, clamp, smooth } from './kit.mjs';
import { pathInWater } from './tidepool.mjs';
import { SEA_RADIUS, ghostAt, angle, dist } from './navigation.mjs';
import { FLEET } from './ferry.mjs';
import { gold, night, red, white } from './ink-art.mjs';
import { island } from './ink-keys.mjs';

const rand=seeded(1880);
const ripples=Array.from({length:164},()=>[rand(),rand(),rand(),rand()]);
export class Frame {
  constructor(x,y,size,rot=0,phase=1,cx=0,cz=0) {
    this.x=x;this.y=y;this.size=size;this.rot=rot;this.phase=phase;this.cx=cx;this.cz=cz;
    this.c=Math.cos(rot);this.s=Math.sin(rot);
  }
  apply(a) {
    a.push(this.x,this.y,this.size,this.rot,this.size*this.phase);a.c.translate(-this.cx,-this.cz);
  }
  at(x,z) {
    const dx=(x-this.cx)*this.size,dz=(z-this.cz)*this.size*this.phase;
    return {x:this.x+dx*this.c-dz*this.s,y:this.y+dx*this.s+dz*this.c};
  }
  from(px,py){
    const x=(px-this.x)/this.size,y=(py-this.y)/this.size;
    return {x:x*this.c+y*this.s+this.cx,z:(y*this.c-x*this.s)/this.phase+this.cz};
  }
}
export function ocean(a,w,sky=false){
  const {w:width,h,palette:p,t}=w,scale=Math.min(width,h);
  const c=a.c;c.fillStyle=a.fade(sky?p.sky:p.sea,p.reef,0,h*.96);
  c.fillRect(0,0,width,h);
  if(sky){
    const top=h*.216;
    c.fillStyle=a.fade(p.sky,p.horizon,0,top);
    c.fillRect(0,0,width,top);
    a.oval(.764*width,.118*h,.065*scale,.065*scale,p.night?'#eaf5ff':'#fff1b0');
    for(let i=0;i<10;i++){
      const x=((i*.119+t*.00134)%1.2-.1)*width;
      const k=(2.444+Math.cos(5.147*i));
      const y=top-.015*h*k;
      a.oval(x,top,.101*width,.017*h*k,p.sky);
      a.oval(x-.023*width,top,.079*width,.014*h*k,'#17486532');
      for(let j=0;j<4;j++){
        const px=x-.028*width+.011*j*width,l=scale*(.028+.016*Math.sin(i+j));
        a.poly('#2878a994',null,0,px-l*.31,y,px,y-l,px+l*.31,y);
      }
    }
    for(const [x,y,d] of [[.291,.113,.03],[.338,.077,.021],[.363,.138,.014],[.665,.084,.018]]){
      a.push(width*x+Math.sin(t*.34+y*137)*scale*.017,h*y,d*scale);
      a.path('M-1 0Q-.5-.12 0 .292Q.37-.121 1 0',null,white,.123);a.pop();
    }
    c.fillStyle=a.fade(p.sea,p.reef,top,h*.95);
    c.fillRect(0,top,width,h-top);
  }
  for(const [px,py,r,l] of ripples) {
    const x=((px+t*(.0023+.0024*r))%1.06-.03)*width;
    const y=h*(py*(sky?.77:1)+(sky?.23:0))+.0024*h*Math.sin(t*1.43+px*40);
    const length=(.004+.025*l)*scale;
    c.globalAlpha=.11+.22*r+.1*Math.sin(t*1.55+py*37);
    a.line(p.foam,Math.max(1,scale*(.0013+.0031*r*r)),x-length,y,x-length*.57,y-length*.095,x,y,x+length*.49,y-length*.161,x+length,y);
  }
  c.globalAlpha=1;
}
export class Fry {
  constructor(w) {
    this.w=w;
    this.list=Array.from({length:7},(_,i)=>({x:0,z:0,i,dir:0,path:[],jump:0,until:0}));
    this.reset();
  }
  reset(){
    const t=this.w.t;
    for(const f of this.list){
      const v=this.anchor(f,t);
      Object.assign(f,v,{path:[],jump:0,until:0});
    }
    this.spot=null;
  }
  anchor(f,t){
    const angle=t*.128+f.i*TAU/this.list.length;
    return {x:Math.cos(angle)*10.18,z:Math.sin(angle)*5.82};
  }
  feed(x,z,report){
    const w=this.w.palette.width*.5+.14,d=this.w.palette.depth*.5+.12;
    if(Math.abs(x)<w&&Math.abs(z)<d)return false;
    const spot={x,z};
    const priority=this.list.map(f=>({f,...pathInWater(f,spot,w,d)})).sort((a,b)=>a.length-b.length);
    for(const p of priority)p.f.path=[];
    priority.slice(0,3).forEach(o=>o.f.path=o.path);
    this.spot={x,z,report};
    return true;
  }
  update(a,t,dt) {
    const d=this.w.palette.depth*.5+.144,width=this.w.palette.width*.5+.171;
    if(this.spot){
      a.oval(this.spot.x,this.spot.z,.116,.086,gold,'#86412c');
      a.oval(this.spot.x,this.spot.z,.285,.187,null,white,.033);
    }
    for(const f of this.list) {
      const x=f.x,z=f.z,seek=f.path.length>0;
      const aim=seek?f.path[0]:this.anchor(f,t);
      const dx=aim.x-x,dz=aim.z-z,length=Math.max(.0001,Math.hypot(dx,dz));
      const part=clamp((seek?4.78:1.75)*dt/length);
      f.x+=dx*part;f.z+=dz*part;
      if(!seek&&Math.abs(f.x)<width&&Math.abs(f.z)<d) {
        if(Math.abs(x)>=width)f.x=Math.sign(x)*width;else f.z=Math.sign(z)*d;
      }
      if(seek&&part>=1) {
        f.path.shift();
        if(!f.path.length&&this.spot){
          this.spot.report();this.spot=null;f.jump=1;
          for(const other of this.list)other.path=[];
        }
      }
      f.dir=Math.atan2(dz,dx);
      f.jump=Math.max(0,f.jump-dt*1.93);
      const wave=Math.sin(f.jump*Math.PI);
      const col=['#f58139','#48affe','#fbb719'][f.i%3];
      a.push(f.x,f.z-wave*.354,.78+wave*.42,f.dir);
      a.push(-.182,0,1,.31*Math.sin(t*15+f.i));
      a.poly(col,null,0,.047,0,-.223,-.121,-.202,.119);a.pop();
      a.oval(0,0,.242,.119,white);
      a.oval(.041,0,.067,.112,col);a.oval(.188,0,.08,.074,col);
      a.oval(.207,-.037,.026,.026,night);a.pop();
    }
  }
}

export class PaperHarbour {
  constructor(w,c){
    this.w=w;this.c=c;this.yaw=0;this.yawOffset=0;
    this.ring=0;this.w.coast=this;
  }
  display(r,log,found){
    this.run=r;this.log=log;this.found=found;
    this.w.mode=r?'race':'dock';this.yaw=r?.h||0;this.high=log.view;
    this.ring=0;this.view=null;
  }
  celebrate(){this.ring=1;}
  choose(n){this.ship=FLEET[n];this.yawOffset=0;}
  screen(q,height=0){
    if(!this.view)return {x:0,y:0,visible:false};
    const p=this.view.at(q.x,q.z);
    const {w,h}=this.w;
    p.y-=height*this.view.size*.49;
    return {...p,visible:p.x>0&&p.x<w&&p.y<h};
  }
  update(t,dt){
    const w=this.w,{pen:a,w:width,h,aspect,palette:p}=w;
    w.prepare();
    const r=this.run,still=w.options.reduced;
    ocean(a,w,!r);
    w.keys.update(t,dt);
    if(!r){
      const slim=aspect<.88,scale=Math.min(width*.194,h*(slim?.125:.172));
      const y=h*(slim?.415:.449);
      const ox=width*.5;
      a.push(ox,y,scale,-.124);
      for(let i=0;i<3;i++)a.oval(0,.437,1.624+.34*i,.744+.242*i,null,'#ffffff8f',.028);
      a.mouse(0,.245,1.17,-.961+Math.sin(t*.53)*.281+this.yawOffset,this.ship,t);
      a.bird(-.153,.572,1.467,t,0,.97,still);
      a.pop();
      return;
    }
    this.high=still?this.log.view:smooth(this.high,this.log.view,5,dt);
    this.yaw=angle(this.yaw+angle(r.h-this.yaw)*(still?1:1-Math.exp(-dt*11)));
    const size=Math.min(h/mix(21.41,36.36,this.high),width/mix(12.61,24.25,this.high));
    this.view=new Frame(width*.5,h*.625,size,-this.yaw,1,r.x,r.z);
    this.view.apply(a);
    a.oval(0,0,SEA_RADIUS,SEA_RADIUS,'#063a7721',white,.106);
    a.c.setLineDash([.149,.682]);
    a.oval(0,0,SEA_RADIUS-.241,SEA_RADIUS-.241,null,p.foam,.054);
    a.c.setLineDash([]);
    for(const rock of r.c.rocks){
      a.oval(rock.x,rock.z+.124,rock.r+.219,rock.r+.201,'#e1d59e',p.foam,.074);
      a.oval(rock.x,rock.z,rock.r,rock.r,p.tree,p.dark,.069);
      a.oval(rock.x-.063,rock.z-.094,rock.r*.864,rock.r*.876,p.leaf);
      a.push(rock.x,rock.z,.95,this.yaw);a.pine(0,.277,1.184,p,p.i===7);a.pop();
    }
    a.box(0,.038,p.width+.42,p.depth+.42,.793,null,p.foam,.06);
    island(a,w,true);
    for(let i=0;i<r.c.points.length&&!r.free;i++){
      const q=r.c.points[i],current=i===r.index,got=i<r.index;
      if(got)continue;
      a.push(q.x,q.z,current?1.25:.634,this.yaw);
      a.oval(0,0,.889,.673,'#0929474a',current?gold:white,.087);
      if(current)a.oval(0,0,1.148+.097*Math.sin(t*4.45),.889,null,'#fff9d2ae',.062);
      a.envelope(0,-.131+.068*Math.sin(t*2.38+i),1.618,current?red:night);a.pop();
    }
    if(!this.found){
      const q=r.c.bottle;
      a.push(q.x,q.z,1.386,this.yaw+.515);
      a.oval(0,0,.72,.746,'#07396568','#82ffcf',.055);
      a.box(0,0,.61,.93,.156,'#2fc5a9',night,.04);
      a.box(0,-.516,.274,.311,.045,'#79f3ce',night,.043);
      a.box(0,-.713,.354,.136,.009,gold,night);
      a.envelope(0,.041,.65,'#136a76');
      a.pop();
    }
    const ghost=this.log.ghost&&!r.free&&!r.done?ghostAt(this.log.courses[this.c.id].ghost,r.time):null;
    if(ghost&&dist(ghost,r)>.72){a.c.globalAlpha=.341;a.mouse(ghost.x,ghost.z,1,ghost.h,this.ship,t);a.c.globalAlpha=1;}
    a.push(r.x,r.z,1,r.h);
    if(r.speed>1)for(let j=0;j<9;j++){
      const u=(j/9+t*1.61)%1;
      for(const i of [-1,1])a.oval(i*(.356+u*.49),.73+u*r.speed*.324,.04+u*.075,.116+u*.194,'#ffffff68');
    }
    a.mouse(0,0,1.11,0,this.ship,t,clamp(r.speed*.1));
    a.bird(0,.313,.901,t,.035,0,still);
    if(this.ring>0){
      this.ring=Math.max(0,this.ring-dt*1.741);
      a.c.globalAlpha=this.ring;a.oval(0,0,2.147-this.ring,2.147-this.ring,null,gold,.146);
    }
    a.pop();a.pop();
  }
}
