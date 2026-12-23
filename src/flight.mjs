import {group,TAU,clamp,ease} from './kit.mjs';

// The upper wing banks first. The lighter primaries lag at the wrist and
// bend down a little during each glide. Local +Z points toward the beak.
function seabird(studio,parent,p) {
  const ink=p.night?'#343461':'#29496a',down=p.night?'#d5edf9':'#fffdf4',grey=p.night?'#7e9ad5':'#bbd5e1';
  const b=studio.shape(parent);
  b.ball(down,0,0,0,.118,.093,.237,-.086,0,0,10);
  b.ball(down,0,.076,.184,.101,.096,.107,0,0,0,10);
  b.ball('#ffb33b',0,.07,.293,.049,.039,.086,.097,0,0,8);
  for(const side of [-1,1]) {
    b.ball(ink,side*.087,.096,.223,.016,.016,.016,0,0,0,7);
    b.ball(down,side*.04,.028,-.227,.071,.033,.146,.105,-side*.16,0,8);
  }
  const root=b.seal(false);
  const wings=[-1,1].map(side=>{
    const arm=studio.shape(root,side*.069,.029,.014);
    arm.ball(grey,side*.221,.02,0,.308,.054,.153,.03,-side*.121,side*.116,12);
    arm.ball(down,side*.22,.002,-.039,.272,.048,.133,.092,-side*.154,side*.132,10);
    const elbow=arm.seal(false);
    const outer=studio.shape(elbow,side*.412,.05,.017);
    outer.ball(grey,side*.151,0,-.037,.264,.045,.117,.031,side*.251,-side*.048,10);
    for(let i=0;i<4;i++){
      const tint=i===0?ink:i===1?'#597696':i===2?grey:down;
      outer.ball(tint,side*(.271-.051*i),-.018,-.05-.037*i,.278-.029*i,.024,.054,
        .027,side*(.32+i*.057),-side*.142,9);
    }
    outer.ball(down,side*.462,-.046,-.112,.04,.019,.039,.0,side*.39,0,7);
    const wrist=outer.seal(false);
    return {elbow,wrist,side};
  });
  return {root,wings};
}

export class Seabirds {
  constructor(studio,parent,p){
    this.root=group(parent);
    this.flock=Array.from({length:5},()=>seabird(studio,this.root,p));
  }
  update(t,camera) {
    for(let i=0;i<this.flock.length;i++){
      const {root,wings}=this.flock[i];
      const j=i%3,lead=i<3;
      const s=lead?1:-1;
      const theta=lead?1.049-.092*t+.101*j:3.072+.063*t-.082*j;
      const radius=lead?16.7-2.34*j+Math.sin(t*.35):20.2+1.36*j;
      const bend=Math.sin(t*.74+i*2.34);
      root.position.set(-radius*Math.sin(theta),3.948+.486*bend+.289*Math.sin(t*1.23+i*1.4)-.24*j,-radius*Math.cos(theta));
      const keepClear=ease((root.position.distanceTo(camera.position)-4.61)/4.13);
      const scale=(lead?1:.843)*(1.034-j*.138)*keepClear;
      root.visible=scale>.001;
      if(!root.visible)continue;
      root.scale.setScalar(scale);
      root.rotation.order='YXZ';
      root.rotation.set(-.086*Math.cos(t*.74+i*2.34),theta+s*TAU*.25+.305*Math.sin(.18*t+i),-s*.267+bend*.207);
      const stroke=t*7.82+i*3.16;
      const power=clamp(2.13*Math.sin(t*1.166+i*3.81)-.4);
      for(const {elbow,wrist,side} of wings){
        elbow.rotation.z=side*(.165+.038*bend+Math.sin(stroke)*power*.572);
        elbow.rotation.x=.056+.071*Math.cos(stroke)*power;
        wrist.rotation.z=side*(-.245+.449*Math.sin(stroke-1.184)*power);
        wrist.rotation.y=side*(.094+.141*Math.cos(stroke)*power);
      }
    }
  }
}
