// Metres in this little sea use the same units as a key pitch. Heading zero is
// negative Z (north on the map), with positive angles turning to starboard.
export const SEA_RADIUS=25.6;
export const STEP=1/120;
export const REPLAY_HZ=8;
export const HULL=.658;
export const PICKUP=1.79;
const TAU=2*Math.PI;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+t*(b-a);
const relax=(a,b,s,dt)=>mix(a,b,1-Math.exp(-s*dt));
export const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const point=([x,z])=>({x,z});
export const BASE_HALF=[6.97,3.46];
export function shore(p) {
  const x=Math.abs(p.x)-BASE_HALF[0]+.62,z=Math.abs(p.z)-BASE_HALF[1]+.62;
  return Math.hypot(Math.max(0,x),Math.max(0,z))+Math.min(Math.max(x,z),0)-.62;
}
export function segmentDistance(p,a,b) {
  const x=b.x-a.x,z=b.z-a.z;
  const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1));
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);
}
const raw=[
  ['灯塔环港','绕一圈，给守塔人带回第一封海上来信。',24,
    [0,10],[[10,9],[15,0],[11,-10],[0,-12],[-12,-9],[-15,2],[-9,10],[0,10]],[19,-11],
    '海风从键缝里吹出来的时候，整座岛都闻起来像刚晒过的被子。'],
  ['樱花小径','先到樱树下，再贴着车站背面驶过去。',27,
    [1,9],[[10,14],[18,5],[10,-3],[12,-12],[0,-9],[-11,-14],[-17,-4],[-12,7],[1,9]],[-17,13],
    '有一片花瓣没赶上末班车。它决定坐你的船，改走水路。'],
  ['风车折返','大弯后有一处急转，记得提前松油门。',29,
    [0,13],[[12,12],[19,3],[11,-4],[15,-12],[5,-17],[-8,-11],[-13,0],[-19,7],[-8,13],[0,13]],[1,-22],
    '这瓶橘子水要寄到太阳落下的地方。要是路远，你就先喝一口吧。'],
  ['萤光双湾','漆黑的海面上，跟着金光走。',31,
    [-4,11],[[-14,14],[-19,3],[-11,-3],[-16,-10],[-7,-17],[2,-9],[14,-12],[19,0],[12,10],[3,15],[-4,11]],[20,12],
    '夜里没睡的萤火虫都来码头了。它们听说滚轮转起来，会比它们还亮。'],
  ['青瓷回廊','贴近岛边抄近路，留心浅水里的石头。',30,
    [0,8],[[-10,9],[-14,1],[-20,-4],[-11,-11],[0,-7],[9,-15],[17,-8],[11,2],[18,10],[5,14],[0,8]],[-4,20],
    '桥拱和倒影合成了一个很圆的月亮。今晚我替你留了一只靠窗的茶杯。'],
  ['切分浪','从唱片外圈驶入内圈，再跳回外圈。',34,
    [-2,12],[[7,17],[15,9],[10,1],[18,-6],[10,-16],[1,-9],[-7,-16],[-17,-9],[-11,-1],[-17,7],[-9,15],[-2,12]],[-22,1],
    '刚才的浪是四四拍，螺旋桨却抢了半拍。录下来听听，还挺好听。'],
  ['午夜环线','在城际列车的末班铃响起前绕过两座岬角。',35,
    [1,11],[[-9,7],[-18,13],[-21,1],[-12,-5],[-15,-15],[-3,-12],[5,-18],[14,-10],[10,-2],[19,6],[10,14],[1,11]],[-2,22],
    '最后一节车厢还有一盏灯。关灯的人说，在等海里的那颗星星进站。'],
  ['北极星归航','三处连续回头弯，出弯后再加速。',40,
    [1,13],[[10,17],[18,10],[10,5],[18,-2],[14,-13],[6,-8],[0,-18],[-11,-15],[-18,-7],[-11,0],[-20,6],[-11,13],[-4,7],[1,13]],[21,-10],
    '原来北极星也会迷路。幸好有你绕过小岛，留下一条发光的航迹。'],
];
function obstacles(c) {
  const segments=c.points.map((b,j)=>[j?c.points[j-1]:c.start,b]);
  let value=1883+c.id*301;
  const r=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
  const rocks=[];
  for(let i=0;i<900&&rocks.length<16+c.id;i++){
    const a=TAU*r(),q=6.9+r()*16;
    const size=.88+r()**1.5*1.65;
    const p={x:Math.cos(a)*q,z:Math.sin(a)*q,r:size,shape:rocks.length%5,turn:TAU*r()};
    if(shore(p)<size+2.86||dist(p,c.bottle)<size+3.72||rocks.some(b=>dist(p,b)<size+b.r+2.83))continue;
    if(segments.some(([a,b])=>segmentDistance(p,a,b)<size+2.48))continue;
    rocks.push(p);
  }
  return rocks;
}
export const COURSES=raw.map(([name,clue,gold,a,list,bottle,text],id)=>{
  const start=point(a),points=list.map(point);
  const c={id,name,clue,gold,start,points,bottle:point(bottle),text};
  c.rocks=obstacles(c);
  c.length=points.reduce((v,p,i)=>v+dist(i?points[i-1]:start,p),0);
  return c;
});

export function timeText(s) {
  if(!Number.isFinite(s)||s<0)return '—';
  const centis=Math.floor(s*100+.00001);
  const nn=n=>String(n).padStart(2,'0');
  return nn(Math.floor(centis/6000))+':'+nn(Math.floor(centis/100)%60)+'.'+nn(centis%100);
}
export function medal(course,seconds) {
  return seconds>0?(seconds<=course.gold?3:seconds<=course.gold*1.4?2:1):0;
}

// Sampling only the hull pose, rather than the player's keystrokes, keeps a
// compact personal pace boat that is independent of the rendering frame rate.
function packPose(p) {
  const three=x=>Math.round((x+32)*100).toString(36).padStart(3,'0');
  const yaw=Math.round(((p.h%TAU+TAU)%TAU)*120).toString(36).padStart(2,'0');
  return three(p.x)+three(p.z)+yaw;
}
function unpack(str,i) {
  const at=i*8;
  return {x:parseInt(str.slice(at,at+3),36)*.01-32,z:parseInt(str.slice(at+3,at+6),36)*.01-32,h:parseInt(str.slice(at+6,at+8),36)/120};
}
export function ghostAt(str,time) {
  if(!str||time<0)return null;
  const frame=time*REPLAY_HZ,i=Math.floor(frame);
  if((i+1)*8>str.length)return null;
  const p=unpack(str,i);
  if((i+2)*8>str.length)return p;
  const q=unpack(str,i+1),u=frame-i;
  return {x:mix(p.x,q.x,u),z:mix(p.z,q.z,u),h:p.h+angle(q.h-p.h)*u};
}
function validatedGhost(str,best) {
  if(typeof str!=='string'||str.length<16||str.length>8*REPLAY_HZ*240+8||str.length%8||!/^[a-z0-9]+$/.test(str))return '';
  if(Math.abs(str.length/8-1-REPLAY_HZ*best)>1.5)return '';
  for(let j=0;j<str.length/8;j++) {
    const p=unpack(str,j);
    if(Math.hypot(p.x,p.z)>SEA_RADIUS+.09||p.h>TAU+.01)return '';
  }
  return str;
}
export function logbook(input) {
  const item=i=>{
    const rec=input?.courses?.[i];
    const best=Number.isFinite(rec?.best)&&rec.best>=4&&rec.best<=86400?rec.best:0;
    return {best,bottle:rec?.bottle===true,ghost:best?validatedGhost(rec.ghost,best):''};
  };
  const id=n=>Number.isInteger(n)&&n>=0&&n<8?n:0;
  return {c:id(input?.c),ship:id(input?.ship),view:input?.view===1?1:0,ghost:input?.ghost!==false,courses:COURSES.map((_,i)=>item(i))};
}

// A fixed step resolves tight turns, acceleration, hull slides and collection
// against exactly the same waterline for mouse, keyboard and touch input.
export class Crossing {
  constructor(course,free=false) {
    this.c=course;this.free=free;
    this.speed=0;this.surge=0;this.rudder=0;this.charge=1;
    this.vx=0;this.vz=0;
    this.steps=0;this.time=0;this.wait=0;this.distance=0;
    this.lastImpact=-2;this.bumps=0;
    this.index=0;this.x=course.start.x;this.z=course.start.z;
    this.h=bearing(this,this.goal);
    this.stowed=false;this.done=false;this.events=[];
    this.ghost=packPose(this);
  }
  get goal(){return this.c.points[this.index]||this.c.start;}
  update(dt,control) {
    if(this.done)return;
    this.wait+=Math.max(0,Math.min(.25,dt));
    while(this.wait+1e-10>=STEP&&!this.done) {
      this.wait-=STEP;this.advance(control);
    }
  }
  impact(nx,nz,depth) {
    if(depth<=0)return;
    this.x+=nx*depth;this.z+=nz*depth;
    const dot=this.vx*nx+this.vz*nz;
    if(dot<0) {
      this.vx-=nx*dot*1.21;
      this.vz-=nz*dot*1.21;
      if(dot<-1.19&&this.time-this.lastImpact>.68){
        this.events.push('bump');this.bumps++;this.lastImpact=this.time;
      }
    }
  }
  collide() {
    for(const p of this.c.rocks) {
      const x=this.x-p.x,z=this.z-p.z,r=p.r+HULL;
      if(Math.abs(x)>=r||Math.abs(z)>=r)continue;
      const d=Math.hypot(x,z);
      this.impact(d?x/d:1,d?z/d:0,r-d);
    }
    const dx=this.x-clamp(this.x,-BASE_HALF[0]+.62,BASE_HALF[0]-.62);
    const dz=this.z-clamp(this.z,-BASE_HALF[1]+.62,BASE_HALF[1]-.62);
    const near=Math.hypot(dx,dz);
    if(near>1e-6)this.impact(dx/near,dz/near,HULL+.62-near);
    else this.impact(0,this.z<0?-1:1,BASE_HALF[1]+HULL-Math.abs(this.z));
    const radius=Math.hypot(this.x,this.z);
    if(radius>SEA_RADIUS)this.impact(-this.x/radius,-this.z/radius,radius-SEA_RADIUS);
  }
  advance({turn=0,throttle=0,boost=false,aim=null}) {
    const dt=STEP;
    this.steps++;this.time=this.steps*dt;
    const beforeX=this.x,beforeZ=this.z;
    if(aim!==null) {
      const diff=angle(aim-this.h);
      turn=clamp(diff*1.73,-1,1);
      throttle*=clamp(1-.64*Math.abs(diff),.12,1);
    } else if(!this.free&&!turn&&throttle>0) {
      const err=angle(bearing(this,this.goal)-this.h);
      if(Math.abs(err)<.46)turn=err*.76;
    }
    const blasting=boost&&this.charge>.007&&throttle>.08;
    this.surge=relax(this.surge,blasting?1:0,7.24,dt);
    this.charge=clamp(this.charge+dt*(blasting?-.346:boost?0:.092));
    this.rudder=relax(this.rudder,clamp(turn,-1,1),13.6,dt);
    const yawSpeed=2.79-.71*clamp(this.speed/9.2);
    this.h=angle(this.h+yawSpeed*this.rudder*dt);
    const target=(throttle>=0?5.74+4.28*this.surge:2.83)*clamp(throttle,-1,1);
    const drag=throttle===0?1.695:throttle<0?5.83:3.56;
    this.vx=relax(this.vx,Math.sin(this.h)*target,drag,dt);
    this.vz=relax(this.vz,-Math.cos(this.h)*target,drag,dt);
    this.x+=this.vx*dt;this.z+=this.vz*dt;
    this.collide();
    this.speed=Math.hypot(this.vx,this.vz);
    this.distance+=Math.hypot(this.x-beforeX,this.z-beforeZ);
    if(!this.stowed&&dist(this,this.c.bottle)<1.56){
      this.stowed=true;this.events.push('bottle');this.charge=1;
    }
    if(!this.free) {
      if(this.steps%(120/REPLAY_HZ)===0&&this.time<=240)this.ghost+=packPose(this);
      if(dist(this,this.goal)<=PICKUP) {
        this.index++;
        this.charge=clamp(this.charge+.208);
        if(this.index===this.c.points.length){
          this.events.push('finish');this.done=true;
        }else this.events.push('mail');
      }
    }
  }
}
export function markResult(records,run) {
  if(!run.done||run.free)return false;
  const rec=records.courses[run.c.id];
  const elapsed=Math.ceil(run.time*100-.000001)/100;
  if(rec.best&&rec.best<=elapsed)return false;
  rec.best=elapsed;
  rec.ghost=run.time<=240?run.ghost:'';
  return true;
}
