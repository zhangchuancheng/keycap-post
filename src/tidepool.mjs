import * as T from 'three';
import { TAU, HALF, group, clamp, mix, smooth, gradientDisc } from './kit.mjs';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const into=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A fish can swim directly to the crumb or skim the corners of the floating
// keyboard. A compact visibility graph avoids swimming through the case.
export function pathInWater(from,to,w,d) {
  const corners=[{x:-w,z:-d},{x:w,z:-d},{x:w,z:d},{x:-w,z:d}];
  const nodes=[from,...corners,to];
  function covers(a,b) {
    let near=0,far=1;
    for(const key of ['x','z']){
      const delta=b[key]-a[key],span=(key==='x'?w:d)-.002;
      if(Math.abs(delta)<1e-6) {
        if(Math.abs(a[key])>=span)return false;
      }else{
        const l=(-span-a[key])/delta,r=(span-a[key])/delta;
        near=Math.max(near,Math.min(l,r));far=Math.min(far,Math.max(l,r));
        if(near>=far)return false;
      }
    }
    return true;
  }
  const cost=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),seen=new Set();
  cost[0]=0;
  for(let count=0;count<nodes.length;count++) {
    let min=Infinity,i=-1;
    cost.forEach((v,j)=>{if(!seen.has(j)&&v<min){i=j;min=v;}});
    if(i<0||i===5)break;
    seen.add(i);
    nodes.forEach((b,j)=>{
      const a=nodes[i],v=min+gap(a,b);
      if(!seen.has(j)&&v<cost[j]&&!covers(a,b)){
        prev[j]=i;cost[j]=v;
      }
    });
  }
  const path=[];
  for(let j=5;j>0&&Number.isFinite(cost[5]);j=prev[j])path.unshift(nodes[j]);
  return {path,length:cost[5]};
}

function fish(studio,parent,style) {
  const root=group(parent);
  const [body,back,tail]=[
    ['#fffaee','#ff5c25','#ffa138'],['#fdb82c','#ff7923','#ffdd52'],
    ['#e8fbfc','#2d82cb','#68ceff'],['#ff8c31','#f85122','#fff5e4'],
  ][style];
  const g=studio.shape(root);
  g.ball(body,0,0,.022,.126,.113,.257,0,0,0,14);
  g.ball(back,0,.046,.134,.099,.081,.119);
  g.ball(back,.039,.064,-.056,.064,.056,.103);
  g.ball(body,0,-.004,-.147,.078,.072,.137,.068);
  g.ball(tail,0,.096,-.05,.032,.04,.119,.182);
  for(const side of [-1,1]) {
    g.ball('#193451',side*.089,.063,.154,.021,.024,.021,0,0,0,8);
    g.ball(tail,side*.126,.004,-.023,.068,.018,.092,.069,-side*.85);
  }
  g.seal(false);
  const fin=studio.shape(root,0,0,-.25);
  for(const side of [-1,1])fin.ball(tail,side*.06,.003,-.075,.046,.026,.131,0,-side*.516);
  const blade=fin.seal(false);
  const shade=gradientDisc(studio,parent,'#163e57',.222);
  shade.scale.set(.51,.774,1);
  return {root,blade,shade};
}
function roll(studio,parent) {
  const g=studio.shape(parent);
  g.ball('#cc6d2d',0,.04,0,.15,.063,.13);
  g.ball('#ffcf64',0,.093,0,.126,.09,.108);
  for(let j=-1;j<=1;j++)g.rod('#fff4c2',-.053,.181,j*.052,.044,.176,j*.052+.029,.011);
  return g.seal(false);
}

export class Tidepool {
  constructor(studio,scene,p,low=false) {
    this.root=group(scene);
    this.width=.24+p.width*.5;this.depth=.295+p.depth*.5;
    this.motion=[];
    this.fish=Array.from({length:low?4:7},(_,i)=>{
      const a=TAU*(i+.349)/(low?4:7);
      const view=fish(studio,this.root,(p.i+i)%4);
      return {...view,x:Math.cos(a)*10.53,z:Math.sin(a)*7.13,phase:a,speed:.705,heading:-a,mult:.68+(i%3)*.123,
        leap:0,route:[],n:i};
    });
    this.bread=roll(studio,this.root);this.bread.visible=false;
    this.circle=studio.own(new T.RingGeometry(.918,1,36));
    for(let i=0;i<8;i++) {
      const mat=studio.own(new T.MeshBasicMaterial({color:'#faffee',transparent:true,opacity:0,depthWrite:false}));
      const ring=new T.Mesh(this.circle,mat);ring.rotation.x=-HALF;
      ring.visible=false;this.root.add(ring);
      this.motion.push({ring,age:0,max:1});
    }
    this.next=0;
  }
  ripple(x,z,lift=1,delay=0){
    const r=this.motion[this.next++%this.motion.length];
    r.ring.position.set(x,.038,z);
    r.ring.visible=true;r.age=-delay;r.max=lift;
  }
  feed(x,z,report) {
    const spot={x,z};
    if(Math.abs(x)<this.width&&Math.abs(z)<this.depth)return false;
    if(Math.hypot(x,z)>21.3)return false;
    for(const f of this.fish)f.route=[];
    const offers=this.fish.map(f=>({f,...pathInWater(f,spot,this.width,this.depth)}))
      .sort((a,b)=>a.length-b.length).slice(0,3);
    if(!offers[0].path.length)return false;
    for(const bid of offers)bid.f.route=bid.path;
    this.spot=spot;this.time=0;this.report=report;
    this.bread.visible=true;
    this.bread.position.set(x,.037,z);
    this.ripple(x,z,1.16);this.ripple(x,z,.79,.197);
    return true;
  }
  cancel() {
    this.spot=null;this.bread.visible=false;this.report=null;
    for(const f of this.fish)f.route=[];
  }
  update(t,dt,still,hidden) {
    this.root.visible=!hidden&&!still;
    if(!this.root.visible)return;
    if(this.spot){
      this.bread.rotation.y=t*.634;
      this.bread.position.y=.026+.019*Math.sin(t*4);
      if((this.time+=dt)>8.56)this.cancel();
    }
    for(const q of this.motion) {
      if(!q.ring.visible)continue;
      const a=(q.age+=dt)/.969;
      if(a>=1){q.ring.visible=false;continue;}
      q.ring.scale.setScalar(Math.max(.001,(.093+.928*a)*q.max));
      q.ring.material.opacity=a>0?.745*(1-a)**2:0;
    }
    for(const f of this.fish){
      const phase=f.phase;
      const a=phase+t*(.113+.061*Math.sin(phase)**2);
      const hunting=!!f.route.length;
      let speed=1.121+.232*Math.cos(phase+t*1.32);
      let target=f.route[0];
      if(!target)target={x:Math.cos(a)*10.92,z:Math.sin(a)*7.364};
      const dx=target.x-f.x,dz=target.z-f.z;
      const r=Math.hypot(dx,dz);
      let desired=Math.atan2(dx,dz);
      if(hunting) {
        speed=clamp(1.37*r+1.53,1.82,4.34);
        if(r<.18){
          f.route.shift();
          if(!f.route.length&&this.spot){
            f.leap=.645;
            this.ripple(this.spot.x,this.spot.z,1.34,.253);
            this.ripple(this.spot.x,this.spot.z,.82,.398);
            this.report?.();
            this.cancel();
          }
        }
      }else {
        if(r<1)desired=-a;
        speed*=mix(.32,1,clamp(.6*r));
      }
      f.speed=smooth(f.speed,speed,5.44,dt);
      f.heading=into(f.heading+into(desired-f.heading)*(1-Math.exp(-dt*(hunting?11.37:3.36))));
      const oldX=f.x,oldZ=f.z;
      f.x+=f.speed*Math.sin(f.heading)*dt;f.z+=f.speed*Math.cos(f.heading)*dt;
      if(Math.abs(f.x)<this.width&&Math.abs(f.z)<this.depth){
        if(Math.abs(oldX)>=this.width)f.x=Math.sign(oldX)*this.width;
        else f.z=Math.sign(oldZ)*this.depth;
      }
      f.leap=Math.max(0,f.leap-dt);
      const jump=f.leap/.645,lift=2.41*jump*(1-jump);
      const bend=Math.sin(t*(6+f.speed*1.78)+phase);
      f.root.position.set(f.x,.022+lift+.007*Math.sin(phase+t*2.7),f.z);
      f.root.rotation.order='YXZ';
      f.root.rotation.set(jump?(.5-jump)*1.75:0,f.heading+bend*.069,bend*.175);
      f.blade.rotation.y=.412*bend;
      const k=f.mult*(hunting?1.37:1);
      f.root.scale.set(k,k*(jump?1:.4),k);
      f.shade.position.set(f.x,.032,f.z+.038);
      f.shade.rotation.z=-f.heading;
      f.shade.material.opacity=.195*(1-lift);
    }
  }
}
