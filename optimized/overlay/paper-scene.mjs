import { TripAnimation } from './trip-animation.mjs';
import { mix, clamp, ease, seeded } from './kit.mjs';
import { PALETTES } from './environment.mjs';
import { atDusk } from './festival.mjs';
import { paperLanterns } from './paper-lanterns.mjs';
import { FLEET } from './ferry.mjs';
import { start, legal } from './board.mjs';
import { ROUTES } from './routes.mjs';
import { Brush, white, gold, red, night } from './ink-art.mjs';
import { PaperKeys, island } from './ink-keys.mjs';
import { Frame, Fry, ocean, PaperHarbour } from './ink-ocean.mjs';
import { PAPER_PERCH } from './ink-residents.mjs';
import { paperGathering } from './gathering.mjs';

class PaperDesk {
  constructor(w,i,p) {
    const board=ROUTES[i*3];
    this.w=w;this.pose=p;
    w.setStage(board,start(board),'home');
    w.desk=this;w.mode='desk';
    this.update(w.t,0);
  }
  update(t,dt){
    const {w,pose:p}=this,a=w.pen,c=a.c;
    w.prepare();
    w.keys.update(t,dt);
    w.cheer=Math.max(0,w.cheer-dt*1.51);
    const f=ease(p.time/5.42);
    const scale=mix(Math.min(w.w/5.52,w.h/4.36),Math.min(w.w/23.7,w.h/14.69)*p.zoom,f);
    const frame=w.frame=new Frame(w.w*.5,w.h*.491,scale,mix(-.025,p.yaw*.57,f),
      mix(.68,.69+.29*p.pitch,f),mix(-.92,.5,f),mix(-.31,0,f));
    c.fillStyle=a.fade('#754551','#efad68',0,w.h);
    c.fillRect(0,0,w.w,w.h);
    frame.apply(a);
    for(let i=-17;i<=17;i++){
      a.box(0,2*i,96,1.955,.021,i%2?'#cb8258':'#da8a58','#864839',.042);
      for(let j=1;j<6;j++)a.line('#7f371e35',.019,-32,2*i-1+j*.32,-5,2*i-.86+j*.326,22,2*i-1+j*.316);
    }
    a.box(.435,.129,19.34,10.21,.698,'#4b293770');
    a.box(.516,0,19.11,10.012,.68,a.fade(w.palette.sea,w.palette.reef,-5,5),night,.104);
    a.box(.516,.023,18.68,9.56,.557,null,gold,.041);
    for(let j=0;j<4;j++){
      a.push(-8.703,-6.357-j*.391,1,-.17+j*.067);
      const col=[night,red,'#267b86','#d66b39'][j];
      a.box(0,.86,7.32,3.748,.21,white,col,.127);
      a.box(0,.457,7.49,3.864,.214,col,night,.076);
      a.box(0,.304,4.74,1.82,.064,gold);a.label('Post Office',0,.272,.659,night);a.pop();
    }
    a.push(8.144,-6.776,1,-.181);
    a.oval(0,0,2.333,2.16,'#854c3c',night,.093);
    a.box(1.751,.017,1.983,1.456,.536,null,white,.351);
    a.oval(0,0,1.903,1.758,'#713f36',white,.206);
    a.oval(0,0,1.432,1.359,'#e1a660',gold,.093);
    a.envelope(0,0,2.13,'#a76942');
    for(let i=0;i<3;i++) {
      const u=(i*.33+t*.31)%1;
      a.c.globalAlpha=.46*Math.sin(u*Math.PI);a.oval(-.65+.59*i+.17*Math.sin(t*2+i),-1-u*2.5,.193+u*.17,.709,white);
    }
    a.pop();
    a.push(-11.355,2.36,1,.218);
    a.box(0,0,3.454,6.08,.101,white,night,.058);
    for(let i=0;i<14;i++)a.line('#83b0be',.038,-1.416,-2.52+.377*i,1.406,-2.52+.377*i);
    a.box(0,0,.33,5.07,.044,gold,night,.044);a.box(0,-2.41,.343,.48,.09,red);a.pop();
    a.push(7.614,6.671,1,-.19);a.envelope(0,0,8);a.pop();
    a.oval(1.338,-7.314,1.83,1.659,'#8e4236','#f8864b',.336);
    for(let i=0;i<13;i++){
      const u=i*2.39;
      a.oval(1.34+1.176*Math.cos(u),-7.443+1.086*Math.sin(u),1.318,.47,i%2?'#51a955':'#2d8555',night,.056,u);
    }
    a.oval(-2.224,-5.581,1.361,1.257,'#d7432b',night,.081);
    a.oval(-2.224,-5.581,.984,.927,gold,white,.113);
    const light=c.createRadialGradient(-2.224,-5.581,.3,-2.224,-5.581,7);
    light.addColorStop(0,'#ffce7772');light.addColorStop(1,'#ffce7700');
    a.oval(-2.224,-5.581,7,7,light);
    island(a,w);w.actor(2.21);
    a.mouse(8.41,.816,1.442,.298,FLEET[w.city],t);
    a.pop();
  }
  capture(c,x,y,width,height){
    const w=this.w;
    try{
      w.size(width,height,1);this.update(w.t,0);c.drawImage(w.canvas,x,y,width,height);
    }finally{w.resize();this.update(w.t,0);}
  }
  dispose(){this.w.desk=null;}
}
export class PaperScene extends TripAnimation {
  constructor(canvas,options){
    super(canvas,options);
    this.flat=true;
    this.pen=new Brush(canvas.getContext('2d',{alpha:false}));
    this.keys=new PaperKeys();
    this.palette=PALETTES[0];
    this.pond=new Fry(this);
    this.items=[];this.jots=[];
    this.notes={give:k=>this.jots.push({x:k.x,z:k.z,v:0})};
    this.fx={pop:(x,y,z,n,size,token=false)=>{
      const rand=seeded(991+x*6715+z*9134);
      for(let j=0;j<n;j++){
        const dx=(rand()-.5)*size*2.47;
        const dz=(rand()-.5)*size*2.175;
        this.items.push({x,z,dx,dz,age:0,color:token?gold:[white,gold,red,'#7de6ca'][j%4]});
      }
    }};
    this.resize();
  }
  makeCoast(c){return new PaperHarbour(this,c);}
  makeDesk(i,p){return new PaperDesk(this,i,p);}
  dispose(){this.items=[];this.jots=[];}
  size(w,h,ratio){
    this.w=w;this.h=h;this.aspect=w/h;this.ratio=ratio;
    this.canvas.width=Math.ceil(w*ratio);this.canvas.height=Math.ceil(h*ratio);
  }
  resize(){
    const c=this.canvas;
    const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;
    this.size(w,h,Math.min(devicePixelRatio,2,Math.sqrt(4150000/(w*h))));
  }
  prepare(){
    const c=this.pen.c,s=this.ratio;
    c.setTransform(s,0,0,s,0,0);
    c.lineCap='round';c.lineJoin='round';c.globalAlpha=1;
  }
  setStage(b,s,mode='play'){
    this.visit=null;
    this.city=b.c;this.mode=mode;
    this.palette=atDusk(PALETTES[b.c],this.options.lanterns);
    this.b=b;this.s=s;this.flight=null;this.cheer=0;this.sailing=null;
    this.pond.reset();
    this.items=[];this.jots=[];
    const k=this.keys;
    k.hover=k.focus='';k.palette=this.palette;
    k.home=mode==='home';k.festive=mode==='jam'||k.home;k.editing=mode==='design';
    k.selected=null;k.light.waves=[];
    k.setup(b,s);k.release();k.update(this.t,0,true);
    if(mode==='home')this.menu=1;
    if(mode==='jam'||mode==='design')this.menu=0;
    this.layout();
  }
  layout(){
    const {w,h,palette:p,mode,orbit:o}=this;
    const thin=this.aspect<.94,phone=thin&&w<=620&&(h>=610||(h>=540&&this.aspect<=.65));
    const fit=Math.min(w/(p.width+(thin?.867:2.154)),h/10.183);
    const home=thin?Math.min(w/14.27,h/11.6):Math.min(w/17.194,h/9.84);
    const f=ease(this.menu);
    let size=mix(fit,home,f);
    let yaw=-.102*f,x=w*mix(.5,thin?.517:.793,f),y=h*mix(phone?.415:.495,thin?.512:.535,f);
    let phase=mix(1,.844,f),cx=0,cz=0;
    if(this.visit?.group){
      const print=this.visit.print;
      size=Math.min(h/(print?4.92:5.85),w/(print?6.346:6.91));
      x=w*.5;y=h*(print?.5:.452);
      phase=.987;yaw=0;cx=0;cz=-.27;
    }else if(this.visit){
      const v=ease(this.visit.enter);
      size=mix(size,Math.min(h/1.921,w/1.659),v);
      x=mix(x,w*.5,v);y=mix(y,h*.407,v);
      phase=mix(phase,.934,v);yaw=mix(yaw,-.045,v);
      cx=mix(cx,PAPER_PERCH.x,v);cz=mix(cz,PAPER_PERCH.z-.456,v);
    }
    if(mode==='jam'||mode==='design'){
      y=h*(mode==='jam'?.378:thin?.443:.404);
      size=Math.min(w/(p.width+(thin?.894:1.56)),h/(mode==='jam'?13.767:12.124));phase=.871;
      if(this.keys.echo) {y=h*(thin?.473:.442);size=Math.min(w/(p.width+1.041),h/10.964);phase=.96;}
    }
    if(mode==='photo'){
      size=(o.extent?Math.min(h/o.extent,w/o.span):fit)*o.zoom;phase=clamp(.443+o.pitch*.6,.487,1.176);
      yaw=o.yaw;cx=o.x;cz=o.z;y=h*.5;
    }
    if(this.sailing){
      const v=this.sailing;
      size=Math.min(w/5.847,h/5.124);
      x=w*.5;y=h*.499;yaw=0;phase=1;cx=v.x;cz=v.z-.22;
    }
    this.frame=new Frame(x,y,size,yaw,phase,cx,cz);
  }
  actor(override=0){
    const t=this.t,k=this.keys,still=this.options.reduced,a=this.pen;
    const menu=this.keys.home&&!this.photoFx;
    const music=this.mode==='jam';
    let at=menu||this.photoFx?.free?k.caps.F:k.caps[this.s.at],x=at.x,z=at.py+.082;
    let size=override||(menu?2.587:music?1.175:.82);
    let air=0,lean=0,cheer=this.mode==='done'?1:this.cheer;
    if(music){x=-5.293;z=.621;cheer=this.rhythm||0;}
    if(this.flight){
      const f=this.flight,step=f.step;
      const next=k.caps[step.k],first=f.progress<=f.d||!f.ride;
      const from=first?at:next,to=first?next:k.caps[step.s.at];
      const u=clamp(first?f.progress/f.d:(f.progress-f.d)/f.ride);
      if(!first&&!f.touch){f.touch=true;k.punch(step.k);}
      const hop=first||step.ride==='wind';
      const part=hop?u:u<.5?0:1;
      x=mix(from.x,to.x,part);z=mix(from.py,to.py,part)+.082;
      if(!still){
        if(hop){
          air=4*u*(1-u);lean=Math.sign(to.x-from.x)*.226*air;
          z-=air*(step.fly?.967:.514);
        }else size*=1-Math.sin(u*Math.PI);
      }
    }
    if(!menu&&!music)x+=.103;
    if(!still&&menu)cheer=Math.max(cheer,.637+.354*Math.sin(2.56*t));
    if(!still&&cheer)z-=Math.max(0,Math.sin(t*6.24))*.145*cheer;
    const pose=this.photoFx?.pose;
    if(pose===1)cheer=.939;
    if(pose===2)air=.813;
    a.oval(x,z+.049,.342*size,.117*size,'#19334659');
    a.bird(x,z+.063,size,t,air,cheer,still,lean,pose===3);
  }
  map(dt){
    const a=this.pen,{t,keys:k,palette:p,b,s}=this;
    const menu=this.mode==='home',music=this.mode==='jam';
    ocean(a,this,menu);
    a.c.save();
    if(menu){a.c.beginPath();a.c.rect(0,this.h*.218,this.w,this.h);a.c.clip();}
    this.frame.apply(a);
    a.c.globalAlpha=.64;
    const swell=Math.sin(t*1.787)*.074;
    a.box(0,.114,p.width+.88+swell,p.depth+.868+swell,.918,'#ffffff1c',p.foam,.033);
    a.box(0,.082,p.width+.51,p.depth+.563,.71,null,p.foam,.08);
    a.c.globalAlpha=1;
    if(!this.options.reduced)this.pond.update(a,t,dt);
    a.pop();a.c.restore();
    this.frame.apply(a);
    if(this.sailing){
      const v=this.sailing;
      a.mouse(v.x,v.z,1.245,1.465,FLEET[this.city],t,1);
      a.bird(v.x,v.z+.212,1.069,t,.063,.811);
      a.pop();return;
    }
    island(a,this);
    if(p.lanterns)paperLanterns(a,this);
    if(!menu&&!music&&!this.photoFx?.free&&(!this.photoFx||[0,5].includes(this.photoFx.index))){
      const mailbox=k.caps[b.mail[s.next]];
      const stamp=k.caps[b.stamp];
      if(mailbox)a.mailbox(mailbox.x+.14,mailbox.py+.057,.95);
      if(!s.stamp)a.stamp(stamp.x+.113,stamp.py-.211-.041*Math.sin(t*4.54),.837,t);
      if(this.mode==='play'&&!this.flight)this.targetLine(a);
    }
    if(this.visit?.group)paperGathering(a,this);
    else if(![2,3,4].includes(this.photoFx?.index))this.actor();
    if(!this.options.reduced){
      for(const q of this.items){
        q.age+=dt*1.464;const v=q.age;
        if(v>=1)continue;
        a.c.globalAlpha=1-v;
        a.push(q.x+v*q.dx,q.z+v*q.dz-4*v*(1-v)*.986,1,v*9.67);
        a.box(0,0,.116,.083,.021,q.color);a.pop();
      }
      a.c.globalAlpha=1;this.items=this.items.filter(q=>q.age<1);
      for(const q of this.jots){
        q.v+=dt;
        a.label('♪',q.x+.179*Math.sin(q.v*8),q.z-.46-1.171*q.v,.514,night);
      }
      this.jots=this.jots.filter(q=>q.v<.628);
    }
    if(menu&&!this.visit){
      const {x,z}=this.aspect<.94?{x:-4.514,z:4.665}:this.frame.from(this.w*.233,this.h*.849);
      this.boatPos={x:x+.311*Math.sin(t*.66),z:z+.111*Math.cos(t*.54)};
      a.mouse(this.boatPos.x,this.boatPos.z,1.236,1.516,FLEET[this.city],t);
    }
    a.pop();
  }
  targetLine(a){
    const k=this.keys;
    const along=k.hover||k.focus;
    if(!along||!k.reach.has(along))return;
    const m=legal(this.b,this.s,k.fly).find(e=>e.k===along);
    if(!m)return;
    const x=k.caps[this.s.at],y=k.caps[along],z=k.caps[m.s.at];
    a.c.setLineDash([.089,.121]);
    a.line('#c2550a',.079,x.x,x.z-.213,y.x,y.z-.216);
    if(m.ride)a.line('#2847ae',.085,y.x,y.z-.213,z.x,z.z-.216);
    a.c.setLineDash([]);
  }
  pick(px,py) {
    if(!this.frame)return '';
    const {x,z}=this.frame.from(px,py);
    if(this.mode==='home'||this.mode==='desk'){
      const f=this.keys.caps.F;
      if(Math.abs(x-f.x)<.829&&z>f.z-2.644&&z<f.z+.058)return this.mode==='desk'?'F':'bird';
      if(this.mode==='home'&&Math.abs(x-PAPER_PERCH.x)<.641&&Math.abs(z-PAPER_PERCH.z+.44)<.653)return 'neighbor';
      if(this.mode==='home'&&this.boatPos&&Math.hypot((x-this.boatPos.x)*.58,z-this.boatPos.z)<.78)return 'ferry';
    }
    const cell=this.keys.all.find(i=>Math.abs(x-i.x)<.49&&Math.abs(z-i.z)<.49);
    if(cell)return cell.k;
    if(Math.abs(x+.516)<2.85&&Math.abs(z-2.51)<.51)return 'space';
    if(Math.abs(x+5.72)<.481&&Math.abs(z+1.5)<.52)return 'stamp';
    if(Math.abs(x-5.49)<.708&&Math.abs(z+1.712)<.703)return 'radio';
    return '';
  }
  feed(px,py,report){
    if(this.options.reduced||!this.frame)return false;
    const p=this.frame.from(px,py);
    return this.pond.feed(p.x,p.z,report);
  }
  atScreen(k,y=0){
    const a=this.keys.caps[k];
    return this.frame.at(a.x,a.z-y);
  }
  update(dt){
    if(this.photoFx?.hold)dt=0;
    if(!this.options.reduced)this.t+=dt;
    if(this.coast)return this.coast.update(this.t,dt);
    if(this.desk)return this.desk.update(this.t,dt);
    this.advance(dt);
    this.keys.light.motion=!this.options.reduced;
    this.keys.update(this.t,dt);
    this.rhythm=Math.max(0,(this.rhythm||0)-dt*2.731);
    this.draw(dt);
  }
  draw(dt=0){
    this.prepare();this.layout();this.map(dt);
  }
}
