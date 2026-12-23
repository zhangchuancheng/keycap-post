import { group } from './kit.mjs';
import { Resident } from './figurines.mjs';
import { companion } from './ink-residents.mjs';

// The front row stands on D F G H J. Four neighbours are staggered behind
// the postman. Their paws stay inside the top face of their own number keys.
const seats=[
  [1,'4',-1.55], [5,'5',-.54], [2,'6',.47], [7,'7',1.48],
  [0,'D',-2.012], [4,'F',-1.039], [3,'H',1.039], [6,'J',2.012],
];
const bulbs=['#ffc253','#ff715f','#67f1d8','#fff6c1','#ffadc2','#ffffff'];
const height=x=>2.91+.055*x*x;

function partyLights(studio,parent){
  const frame=studio.shape(parent);
  const navy='#243b54',brass='#d98b3b',z=-2.019;
  for(const x of [-3.342,3.342]){
    frame.coat('brass').cyl(brass,x,2.38,z,.031,2.425);
    frame.ball('#ffd16f',x,3.597,z,.085);
    frame.coat('uniform').cyl(navy,x,1.29,z,.09,.169);
    frame.cyl(navy,x,height(x),z,.05,.12);
  }
  for(let j=-10;j<=10;j++){
    const x=j*.317,y=height(x),k=(j+14)%bulbs.length;
    const l=.063+.046*((j+12)%2);
    frame.coat('uniform').rod(navy,x-.159,height(x-.159),z,x+.159,height(x+.159),z,.011,6);
    frame.cyl(navy,x,y-l*.5,z,.012,l);
    frame.coat('brass').cyl(brass,x,y-l,z,.031,.053);
    frame.coat('light').ball(bulbs[k],x,y-l-.063,z,.049,.065,.049);
  }
  frame.seal();
}

function pose(seat,photo,t){
  const left=seat<4?seat<2:seat<6;
  const side=left?-1:1;
  if(photo===1)return {wave:.91,lean:.087*side+.086*Math.sin(t*3.8),angle:.051};
  if(photo===2)return {wave:seat%2?.75:.12,lean:-side*.204,angle:side*.059};
  return {wave:seat%3===1?.83:0,lean:side*.047,angle:0};
}

export class ClassPhoto {
  constructor(studio,parent) {
    this.root=group(parent);
    this.cast=seats.map(([i])=>new Resident(studio,this.root,i));
    partyLights(studio,this.root);
  }
  place(w,t,dt){
    const choice=w.visit.pose,still=w.options.reduced;
    this.root.visible=true;
    for(const [j,actor] of this.cast.entries()){
      const [,k,x]=seats[j],at=w.keys.caps[k];
      const phase=t+j*2.83;
      const {wave,lean,angle}=pose(j,choice,phase);
      actor.tick(phase,{pulse:wave,enter:1},still);
      actor.root.position.set(x,at.y+.006,at.z+(j<4?-.014:.089));
      actor.root.scale.setScalar(j<4?1.185:1.065);
      actor.root.rotation.y=-x*.105+angle;
      actor.head.rotation.set(-.238+.034*Math.sin(phase*2.5),.056*Math.sin(phase*1.77),lean);
      if(still)actor.arms[1].rotation.z=.21+wave*1.924;
      if(w.visit.print)for(const eye of actor.eyes)eye.scale.y=1;
    }
    const bird=w.courier;
    const center=w.keys.caps.G;
    bird.root.position.set(0,center.y+.009,center.z+.141);
    bird.root.scale.setScalar(1.158);
    bird.face=0;
    bird.pose(t,dt,{face:0,menu:.937,portrait:{pose:[1,2,3][choice]},still});
    if(w.visit.print)bird.eyes.forEach((eye,i)=>eye.scale.y=choice===2&&i===0?.062:1);
  }
}

export function paperGathering(a,w){
  const {t,visit:v}=w;
  const ink='#173553',y=x=>-2.105-.048*x*x;
  for(const x of [-3.298,3.298]){
    a.line(ink,.057,x,-1.093,x,y(x)-.093);
    a.oval(x,y(x)-.093,.094,.094,'#ffbf47',ink,.018);
  }
  for(let i=-10;i<=10;i++){
    const x=i*.316,sz=.073+(i+12)%2*.042;
    a.line(ink,.022,x-.16,y(x-.16),x+.16,y(x+.16));
    a.line(ink,.027,x,y(x),x,y(x)+sz);
    a.oval(x,y(x)+sz,.061,.078,bulbs[(i+14)%6],ink,.012);
  }
  seats.forEach(([i,,x],j)=>{
    const time=t+j*2.861,at=pose(j,v.pose,time);
    a.push(x,j<4?-.596:.688,1.274);
    companion(a,{city:i,t:time,visit:{pulse:at.wave},options:w.options},
      {x:0,z:0,lean:-at.lean,open:v.print});
    a.pop();
  });
  a.oval(.016,.704,.487,.107,'#1b365a57');
  a.bird(0,.774,1.235,t,0,[.36,.89,.69][v.pose],w.options.reduced||v.print,0,v.pose===2);
}
