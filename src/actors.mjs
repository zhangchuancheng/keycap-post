import * as T from 'three';
import { group, gradientDisc, color, TAU, HALF, clamp, seeded } from './kit.mjs';

import {stock} from './surfaces.mjs';
import {MILK,BRIM,RED,GOLD,bag,cap,beak,eyes,face,flipper,foot,scarf} from './tailor.mjs';

// A miniature messenger in local space facing +Z. Each joint has a physical pivot.
export class Courier {
  constructor(studio,root) {
    stock(studio,'down','uniform','ceramic','leather','lacquer','brass');
    this.root=group(root);
    this.yaw=group(this.root);
    this.body=group(this.yaw,0,.308,0);
    this.dome=group(this.body,0,.244,.022);
    this.ground=gradientDisc(studio,root,'#0d2353',.4);
    const b=studio.shape(this.body).coat('down');
    b.ball(MILK,0,-.005,-.012,.294,.254,.287,.018,0,0,32);
    b.ball('#c4e1f3',0,-.024,-.312,.132,.054,.184,.409,0,0,20);
    b.ball('#fffdf1',0,-.025,.102,.264,.224,.197,.052,0,0,32);
    bag(b);scarf(b);b.seal();
    const h=studio.shape(this.dome).coat('down');
    face(h);h.seal();
    this.brim=cap(studio,this.dome);
    this.bill=beak(studio,this.dome);
    this.eyes=[-1,1].map(side=>eyes(studio,this.dome,side));
    this.wings=[-1,1].map(side=>flipper(studio,this.body,side));
    this.legs=[-1,1].map(side=>foot(studio,this.yaw,side));
    this.tails=[0,1].map(i=>{
      const s=studio.shape(this.body,-.216,.092,-.126).coat('uniform');
      s.round(i?'#cb271c':RED,0,0,-.139,.104,.032,.327,.173);
      s.box(MILK,0,.001,-.225,.108,.034,.024);
      s.box(GOLD,0,0,-.258,.108,.034,.012);
      return s.seal();
    });
    this.face=.24;
    this.lookX=0;this.lookY=0;
  }
  pose(t,dt,params={}) {
    const {air=0,lift=0,face=0,menu=0,land=0,happy=0,glide=0,still=false}=params;
    if(still)t=0;
    const wave=Math.sin(t*3.26),wave2=Math.cos(t*2.28),wing=Math.sin(t*22);
    const walk=Math.sin(t*16)*.5+.5,breath=still?0:wave*.013;
    const turn=Math.atan2(Math.sin(face-this.face),Math.cos(face-this.face));
    this.face+=turn*(still?1:1-Math.exp(-dt*16.5));
    this.yaw.rotation.y=this.face;
    this.yaw.scale.set(1+land*.071,1-land*.136+air*.047+breath,1+land*.071);
    this.body.position.y=.309+breath*.534;
    this.body.rotation.x=.034+air*.292+glide*.187;
    this.body.rotation.z=happy*Math.sin(t*14)*.094-air*.049+.009*wave;
    this.dome.rotation.x=-.738+.36*menu+.037*wave+this.lookY;
    this.dome.rotation.y=wave2*(menu*.078+.041)+this.lookX;
    this.dome.rotation.z=Math.sin(t*1.723)*.064+.045*menu;
    this.brim.rotation.set(.112+air*.083+.074*land,0,-.09-land*.038);
    this.brim.position.y=.233+.0115*air;
    this.bill.rotation.x=.023+.214*happy*(1+Math.sin(t*19))+.081*air;
    const eyelid=(period,offset)=>clamp((Math.abs((t+offset)%period-.132)-.034)/.071,.06,1);
    const blink=still?1:Math.min(eyelid(4.81,1.03),eyelid(8.132,.818));
    for(let i=0;i<2;i++) {
      const side=i?1:-1;
      const pose=params.portrait?.pose;
      const salute=pose===2?1.49+.106*wave:i===1?0:pose===1?2.172+.293*Math.cos(t*11):
        params.portrait?0:Math.max(0,Math.sin(t*1.35))*(1.89+.418*Math.cos(t*9))*menu;
      this.eyes[i].scale.y=pose===3&&i===0?.062:blink;
      this.wings[i].rotation.z=side*(.293+.082*wave+air*(1.54+wing*.366)+happy*(1.58+wave*.322)+glide*.273+salute*(1-happy));
      this.wings[i].rotation.x=.297*menu+.318*air+.291*salute;
      this.legs[i].rotation.x=air*(.54+side*.47*walk)-.046;
      this.legs[i].rotation.y=side*.167;
      this.tails[i].rotation.x=.093-i*.27+Math.sin(t*6+i)*.124+air*.395;
      this.tails[i].rotation.y=.693+i*.39+.106*Math.cos(t*4.74+i);
    }
    const size=this.root.scale.x;
    this.ground.scale.setScalar(size*(.9+.254*lift));
    this.ground.position.copy(this.root.position);
    this.ground.position.y-=lift-.011;
    this.ground.material.opacity=.52*clamp(1-lift*.77,.08,1);
  }
}

export function mailbox(studio,root) {
  const m=studio.shape(root);
  m.cyl(BRIM,0,.022,0,.215,.044,.205,24);
  m.cyl('#af251f',0,.062,0,.179,.067,.167,24);
  m.cyl(RED,0,.26,0,.156,.381,.16,24);
  m.cyl('#ad2520',0,.452,0,.187,.044,.18,24);
  m.ball('#ff5340',0,.476,0,.186,.092,.186,0,0,0,22);
  m.cyl(GOLD,0,.566,0,.036,.035,.035,14);
  m.round('#941812',0,.351,.14,.232,.079,.046,.14);
  m.round('#441629',0,.348,.158,.199,.045,.03,.16);
  m.round('#ffcc79',0,.386,.167,.219,.016,.025,.12);
  m.round('#fffaf1',0,.211,.159,.157,.105,.025,.07);
  m.rod('#c2221f',-.074,.257,.174,0,.193,.177,.009);
  m.rod('#c2221f',.074,.257,.174,0,.193,.177,.009);
  m.cyl(BRIM,.143,.434,0,.013,.426,.013,8);
  m.box('#ffce47',.232,.61,0,.172,.114,.018);
  m.box('#fffaf1',.232,.61,.011,.171,.026,.01);
  return m.seal();
}

export function ticket(studio,root) {
  const b=studio.shape(root);
  b.round('#ba6517',0,0,-.012,.417,.497,.041,.05);
  b.round('#fff1c6',0,.004,.011,.394,.472,.031,.073);
  b.round('#ffae14',0,.005,.033,.338,.413,.023,.052);
  for(let i=0;i<7;i++) for(const sign of [-1,1]) {
    b.ball('#ffe6ad',sign*.203,(i-3)*.072,.009,.033,.025,.021);
    if(i<6) b.ball('#ffe6ad',(i-2.5)*.069,sign*.24,.009,.024,.032,.021);
  }
  b.cyl('#ed7715',0,.012,.053,.142,.022,.142,24,HALF);
  b.cyl('#ffdb4e',0,.012,.066,.126,.016,.126,24,HALF);
  for(let i=0;i<5;i++) {
    const arm=b.at(0,.014,.078,0,0,i*TAU/5);
    arm.cyl('#fffdf2',0,.049,0,.049,.123,.001,6);
  }
  b.box('#fbfed9',0,-.161,.053,.197,.019,.009);
  return b.seal();
}

export class Effects {
  constructor(studio,parent) {
    this.items=[];
    this.rand=seeded(2308);
    this.mesh=studio.own(new T.InstancedMesh(studio.own(new T.BoxGeometry()),studio.own(new T.MeshBasicMaterial()),120));
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
    this.tmp=new T.Object3D();
    this.colors=['#ff7247','#ffc238','#fffcde','#67e6dd','#ffb7bc','#218af4'].map(color);
    parent.add(this.mesh);
  }
  pop(x,y,z,count=8,power=.8,gold=false) {
    const r=this.rand;
    for(let j=0;j<count;j++) {
      const angle=j*TAU/count+r()*.4, v=(.46+r())*power;
      this.items.push({x,y,z,vx:v*Math.cos(angle),vz:v*Math.sin(angle),vy:(1.7+2.3*r())*power,
        phase:r()*TAU, life:.42+.52*r(),color:gold?(j%2+1):j%6, size:(.04+.043*r())*Math.min(1.4,power)});
    }
    if (this.items.length>120) this.items.splice(0,this.items.length-120);
  }
  update(t,dt) {
    const obj=this.tmp;
    this.items=this.items.filter(v=>(v.life-=dt)>0);
    this.mesh.count=this.items.length;
    for(const [i,v] of this.items.entries()) {
      v.vy-=6.9*dt;
      v.x+=v.vx*dt; v.y+=v.vy*dt; v.z+=v.vz*dt;
      const scale=v.size*clamp(v.life*4);
      obj.position.set(v.x,v.y,v.z);
      obj.rotation.set(t*8+v.phase,t*6.6+1,t*2.7+v.phase);
      obj.scale.set(scale*.71,scale,scale*.17);obj.updateMatrix();
      this.mesh.setMatrixAt(i,obj.matrix);this.mesh.setColorAt(i,this.colors[v.color]);
    }
    if(this.items.length) {
      this.mesh.instanceMatrix.needsUpdate=true;
      this.mesh.instanceColor.needsUpdate=true;
    }
  }
}
