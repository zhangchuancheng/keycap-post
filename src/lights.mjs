import * as T from 'three';
import { clamp, color } from './kit.mjs';
import { lightRail } from './hardware.mjs';

const LED=[
  ['#66f1e0','#3cbfff','#fff4a2','#ff997e'],
  ['#ff8ca8','#ffedac','#ff8da6','#b3eaff'],
  ['#ffbd51','#ff7960','#fff1b7','#fc933b'],
  ['#abff60','#47e7ff','#cc89ff','#f99df7'],
  ['#76ffd5','#ffe778','#ef9c57','#77f0e8'],
  ['#fb5737','#ffae37','#fb6863','#fff5cd'],
  ['#ff6262','#c279ff','#36cafa','#fffb8c'],
  ['#89defb','#e4c3fc','#ffb971','#bcfff8'],
];

// Bottom-lit switches and the case share a travelling pulse and four pigments per city.
export class KeyLights {
  constructor(studio,parent,p,count) {
    this.waves=[];
    this.base=color(p.socket).lerp(color(p.shell),.21);
    this.led=LED[p.i].map(color);
    this.theme=p;
    this.scratch=new T.Matrix4();
    this.tone=new T.Color();
    this.tmp=new T.Color();
    this.flash=new T.Color();
    const mat=studio.own(new T.MeshBasicMaterial());
    this.slots=studio.own(new T.InstancedMesh(studio.own(new T.BoxGeometry(.986,.066,.986)),mat,count));
    this.slots.frustumCulled=false;
    parent.add(this.slots);
    this.barPositions=lightRail(p);
    this.bars=studio.own(new T.InstancedMesh(studio.own(new T.BoxGeometry(1,1,.014)),mat,this.barPositions.length));
    this.bars.frustumCulled=false;
    parent.add(this.bars);
    const angle=new T.Euler(),scale=new T.Vector3();
    for(const [i,{x,y,z,w,h,yaw,tilt}] of this.barPositions.entries()){
      this.scratch.makeRotationFromEuler(angle.set(0,yaw,tilt));
      this.scratch.scale(scale.set(w,h,1)).setPosition(x,y,z);
      this.bars.setMatrixAt(i,this.scratch);
    }
    this.motion=true;
  }
  push(x,z,power=1,shade=0) {
    if(!this.motion)return;
    this.waves.push({x,z,age:0,power,shade:this.led[shade%4]});
    if(this.waves.length>8)this.waves.shift();
  }
  tintAt(x,z,t) {
    const n=t*.789+.394*x+.18*z+4;
    const i=Math.floor(n);
    const y=n-i;
    this.tone.copy(this.led[i%4]).lerp(this.led[(i+1)%4],y);
    let glow=0;
    for(const wave of this.waves) {
      const r=Math.hypot(x-wave.x,z-wave.z);
      const offset=(r-11.76*wave.age);
      const v=1.292*wave.power*(1-clamp(Math.abs(offset)/1.82))**2*Math.exp(-wave.age*2.08);
      if(v>0) {
        glow+=v;
        this.tone.lerp(wave.shade,clamp(v));
      }
    }
    this.flash.copy(this.tone);
    return clamp(glow);
  }
  begin(t,dt) {
    while(this.waves[0]?.age>1.144)this.waves.shift();
    for(const w of this.waves)w.age+=dt;
    for(const [i,{x,z}] of this.barPositions.entries()) {
      const v=this.tintAt(x,z,t);
      this.tmp.copy(this.tone).multiplyScalar(.85+v*.4);
      if(v>.36)this.tmp.lerp(color('#ffffff'),v*.61);
      this.bars.setColorAt(i,this.tmp);
    }
    this.bars.instanceColor.needsUpdate=true;
  }
  at(item,t,party) {
    const v=this.tintAt(item.x,item.z,t);
    this.tmp.copy(this.base).lerp(this.tone,clamp((this.theme.night?.19:.052)+(party?.115:0)+v*1.18));
    this.slots.setMatrixAt(item.index,this.scratch.makeTranslation(item.x,item.y-.281,item.z));
    this.slots.setColorAt(item.index,this.tmp);
    return v;
  }
  finish() {
    this.slots.instanceColor.needsUpdate=true;
    this.slots.instanceMatrix.needsUpdate=true;
  }
}
