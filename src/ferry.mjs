import * as T from 'three';
import { group, HALF, TAU, mix, blend, ease, gradientDisc, seeded } from './kit.mjs';
import { parcel, banner } from './architecture.mjs';
import { stock } from './surfaces.mjs';
import { livery, cladding } from './paintshop.mjs';

export const FLEET=[
  // Shell, stripe, lower hull, profile. Original miniature paint schemes.
  {name:'潮汐号',body:'#ecf7ff',line:'#46b4e2',hull:'#164776',s:2},
  {name:'樱色快线',body:'#ffabc4',line:'#fff5ec',hull:'#aa396b',s:0},
  {name:'柑橘飞梭',body:'#ef5130',line:'#ffca51',hull:'#79251f',s:2},
  {name:'荧光夜渡',body:'#7754d5',line:'#a2ff55',hull:'#241d41',s:3},
  {name:'青釉号',body:'#ffe155',line:'#129f95',hull:'#143e54',s:1},
  {name:'黑胶摆渡',body:'#c8392c',line:'#ffa13d',hull:'#271e2d',s:1},
  {name:'子夜列车',body:'#eaeff4',line:'#3ce3e2',hull:'#34374e',s:1},
  {name:'雪线号',body:'#f7fcff',line:'#ff854f',hull:'#4b6596',s:0},
];

// Loft transverse arcs. The top shell breaks into two moving paddles ahead of the hump.
const sections=[
  [-1.01,.017,.19],[-.959,.224,.329],[-.894,.326,.438],[-.776,.427,.562],
  [-.576,.52,.665],[-.359,.561,.722],[-.161,.562,.716],[-.07,.548,.695],
  [-.043,.547,.69],[.133,.525,.635],[.315,.512,.58],[.46,.519,.548],
  [.626,.522,.521],[.803,.495,.49],[.906,.457,.468],[.964,.395,.434],
  [1.012,.281,.357],[1.046,.071,.284],[1.05,.012,.244],
];
function boatShell(from,to,side,low,shape) {
  const pos=[],tri=[],paint=[];
  const segments=side===0?32:18;
  for(let row=from;row<=to;row++) {
    let [z,w,h]=sections[row];
    if(shape===0){w*=1-.08*Math.max(0,z);h+=.053*Math.max(0,.9-Math.abs(z));}
    if(shape===1) h-=.053*(1-z*z);
    if(shape===2) h+=.024*(1-z*z);
    for(let j=0;j<=segments;j++){
      const a=j/segments;
      const phi=side===0?(a-.5)*Math.PI:side<0?mix(-HALF,-.033,a):mix(.033,HALF,a);
      const x=w*Math.sin(phi);
      const base=.188+.027*z;
      const tilt=shape===3?-.11*x:0;
      const bow=low?base-(.71+.29*(1-z*z))*.317*Math.max(0,Math.cos(phi))**.6:
        base+(h-base)*Math.max(0,Math.cos(phi))**(side?.78:.705)+tilt;
      const tone=low?.8:1-.18*Math.abs(Math.sin(phi))**5;
      pos.push(x,bow,z);paint.push(tone,tone,tone);
      if(row>from&&j>0) {
        const k=(row-from)*(segments+1)+j,l=k-segments-1;
        if(low)tri.push(l-1,k-1,l,k-1,k,l);
        else tri.push(l-1,l,k-1,l,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  // Use the sign of the crown normal to verify the winding on both halves of the loft.
  const normals=geo.attributes.normal;
  const test=(segments+1)*2+Math.floor(segments/2);
  if((!low&&normals.getY(test)<0)||(low&&normals.getY(test)>0)){
    for(let i=0;i<tri.length;i+=3) [tri[i],tri[i+2]]=[tri[i+2],tri[i]];
    geo.setIndex(tri);geo.computeVertexNormals();
  }
  return geo;
}
const brass='#ffc851',night='#17243a', bone='#fff6dc';
const up=new T.Vector3(0,1,0);

export function boatPhase(elapsed,speed,previous=0){
  return (previous+Math.max(0,Math.min(.125,elapsed))*(.34+speed*6.25))%TAU;
}

function platform(studio,parent,f){
  const y=[.765,.682,.753,.746][f.s];
  const plate=studio.shape(parent,0,y,-.259);
  plate.coat('metal').round(f.hull,0,-.043,0,.614,.106,.561,.186);
  plate.coat('brass').round(f.line,0,.011,0,.58,.034,.529,.211);
  plate.coat('leather').round('#774132',0,.032,0,.542,.039,.488,.221);
  for(let i=-2;i<=2;i++)plate.box('#b1734b',i*.083,.053,0,.023,.006,.416);
  for(const side of [-1,1]){
    for(const edge of [-1,1])plate.coat('brass').cyl(brass,side*.22,.052,edge*.192,.019,.011,.019,10);
  }
  const g=plate.seal();g.visible=false;
  return g;
}

function hull(studio,root,f,index) {
  stock(studio,'ceramic','metal','brass','lacquer');
  const b=studio.shape(root);
  const {line,body,hull,s}=f;
  const paint=livery(studio,f,index);
  const controls=[];
  b.coat('metal').geo(boatShell(0,18,0,true,s),hull,0,0,0);
  cladding(studio,root,boatShell(0,7,0,false,s),paint);
  b.geo(boatShell(0,18,0,false,s),hull,0,-.041,-.005,.978,1,.995);
  for(const side of [-1,1]) {
    const hinge=group(root,0,.572,-.043);
    const wing=cladding(studio,hinge,boatShell(8,18,side,false,s),paint);
    wing.position.copy(hinge.position).negate();
    controls.push(hinge);
    for(let j=1;j<sections.length-1;j++) {
      const [z,w]=sections[j], [u,r]=sections[j+1];
      const adjust=z=>s===0?1-.08*Math.max(0,z):1;
      b.coat('lacquer').rod(line,side*(w*adjust(z)-.014),.178+.027*z,z,side*(r*adjust(u)-.014),.178+.027*u,u,.033,9);
      if (j>4&&j<15) b.rod(hull,side*(w*adjust(z)-.024),.128+.027*z,z,side*(r*adjust(u)-.024),.128+.027*u,u,.029,7);
    }
    for (let i=0;i<3;i++){
      const z=-.395+i*.258;
      const w=.557-i*.01;
      b.cyl(hull,side*(w-.023),.317,z,.079,.063,.078,20,0,0,HALF);
      b.coat('brass').cyl(index%2?line:brass,side*(w+.01),.317,z,.063,.012,.063,20,0,0,HALF);
      b.cyl('#97eaff',side*(w+.018),.317,z,.051,.012,.051,18,0,0,HALF,'light');
      b.coat('light').ball('#f4ffff',side*(w+.025),.33,z+.011,.011,.017,.013,0,0,0,8);
    }
    b.round(hull,side*.196,.282,.989,.243,.069,.058,.317,-.192,0,-.03);
    b.glow('#fff5bd',side*.196,.281,1.022,.154,.034,.011);
    b.glow('#ff7641',side*.299,.281,1.019,.024,.028,.011);
    b.rod(hull,side*.466,.204,-.454,side*.61,.238,-.82,.047);
    b.rod(hull,side*.496,.264,-.47,side*.609,.465,-.858,.016);
    b.coat('metal').cyl(hull,side*.552,.121,-.601,.105,.464,.068,12,HALF);
    b.cyl(line,side*.552,.121,-.844,.085,.046,.084,12,HALF);
    b.coat('metal').ring(hull,side*.552,.121,-.875,.058,.02,0,0,0,17);
    b.coat('light').cyl('#bafff4',side*.552,.121,-.876,.043,.018,.043,15,HALF);
    // Red and white life rings hang from the gunwale.
    const buoy=b.at(side*.576,.294,-.552,0,side*HALF,0,.95);
    buoy.ring('#ff4d36',0,0,0,.131,.046);
    for(let i=0;i<4;i++) {
      const a=i*HALF;
      buoy.cyl(bone,.131*Math.cos(a),.131*Math.sin(a),0,.048,.088,.048,10,0,0,a);
    }
  }
  b.round(hull,0,.556,.361,.177,.081,.628,.38,.288);
  b.round(hull,0,.651,-.052,.51,.033,.014,.41);
  b.cyl(night,0,.641,.149,.082,.031,.082,14,.258);
  b.cyl(line,0,.66,.155,.051,.026,.051,14,.258);
  const stern=b.at(0,.557,-.755,-.338);
  stern.round(blend(brass,body,.36),0,0,0,.644,.061,.35,.18);
  for(let j=0;j<3;j++) stern.box(hull,0,.028,(j-1)*.082,.59,.013,.015);
  parcel(stern,-.122,.04,.023,.259,.118);
  parcel(stern,.148,.044,-.032,.211,-.15,'#ff8870');
  banner(b,-.334,.503,-.694,.57,'#ee4a32',-.187);
  b.seal();
  const drum=studio.shape(root,0,.562,.436).coat('metal');
  drum.cyl(hull,0,0,0,.203,.123,.203,28,0,0,HALF);
  for(const side of [-1,1]) {
    drum.cyl(line,side*.06,0,0,.163,.031,.158,24,0,0,HALF);
    drum.cyl(night,side*.076,0,0,.101,.022,.101,16,0,0,HALF);
    drum.coat('brass').cyl(brass,side*.088,0,0,.043,.017,.043,12,0,0,HALF);
  }
  for(let i=0;i<23;i++) {
    const a=i*TAU/23;
    drum.box(i%4?'#45566d':'#768e9f',0,.198*Math.cos(a),.198*Math.sin(a),.127,.019,.022,a);
  }
  return {wheel:drum.seal(),controls};
}

export class Ferry {
  constructor(studio,parent,index) {
    this.root=group(parent);
    this.body=group(this.root);
    this.style=FLEET[index];
    Object.assign(this,hull(studio,this.body,this.style,index));
    stock(studio,'leather');
    this.platform=platform(studio,this.body,this.style);
    this.heading=new T.Quaternion();
    this.puffTime=0;
    this.shadow=gradientDisc(studio,this.root,'#183462',.525);
    this.shadow.position.y=.011;
    this.shadow.scale.set(1.95,3.42,1);
    const r=seeded(3791);
    this.drops=Array.from({length:56},(_,j)=>({p:r(),offset:r(),scale:r(),side:j%2?1:-1}));
    const geo=studio.own(new T.SphereGeometry(1,6,4));
    this.puffs=studio.own(new T.InstancedMesh(geo,
      studio.own(new T.MeshBasicMaterial({color:'#fffcf2',transparent:true,opacity:.781,depthWrite:false})),this.drops.length));
    this.puffs.frustumCulled=false;
    this.root.add(this.puffs);
    this.v=new T.Object3D();
  }
  place(x,z,yaw,size=1) {
    this.root.position.set(x,0,z);
    this.root.rotation.y=yaw;
    this.root.scale.setScalar(size);
    this.platform.visible=false;
  }
  carry(courier,size){
    const mount=this.platform;
    mount.visible=true;
    mount.localToWorld(courier.root.position.set(0,.061,-.037));
    courier.root.scale.setScalar(size);
    this.body.getWorldQuaternion(courier.root.quaternion);
    courier.root.quaternion.multiply(this.heading.setFromAxisAngle(up,-this.root.rotation.y));
  }
  animate(t,speed=.25,rudder=0,surge=0) {
    this.controls[0].rotation.x=.038*Math.min(1,Math.max(0,rudder)+.729*surge);
    this.controls[1].rotation.x=.038*Math.min(1,Math.max(0,-rudder)+.729*surge);
    this.body.position.y=.011+.028*Math.cos(t*3.226);
    this.body.rotation.set(.042*Math.sin(t*2.29)-.077*speed,0,.039*Math.cos(t*2.09));
    // Integrate changing speeds. Multiplying the clock by an instantaneous
    // speed made the wheel and spray jump when the player used boost.
    const elapsed=Math.min(.125,Math.max(0,t-(this.previous??t)));
    this.previous=t;
    this.wheel.rotation.x=boatPhase(elapsed,speed,this.wheel.rotation.x);
    this.puffTime=(this.puffTime+elapsed*(.45+speed*.27))%1;
    this.drops.forEach(({p,offset,scale,side},i)=>{
      const obj=this.v;
      const f=(p+this.puffTime)%1;
      const size=(.037+.062*scale)*(.93-f*.84);
      const drift=f*(.5+.55*speed);
      const x=side*(.44+drift+offset*.188);
      const z=.67-f*(2.33+speed*1.55);
      const y=.023+Math.max(0,.112-.178*f)*Math.sin(f*Math.PI*2.5)*speed;
      obj.position.set(x,y,z);
      obj.scale.set(size*.851,size*(.26+.38*speed),size*(1.72+speed*.82));
      obj.rotation.set(0,-side*.228,0);
      obj.updateMatrix();
      this.puffs.setMatrixAt(i,obj.matrix);
    });
    this.puffs.instanceMatrix.needsUpdate=true;
  }
  cruise(t,menu,a) {
    const x=a<.94?-2.923:-(4.525+Math.max(0,a-1.6)*2.35-Math.max(0,1.56-a)*1.21);
    const z=a<.94?4.715:5.62+Math.max(0,1.56-a)*2.05;
    if(menu>.001) {
      this.lastMenu=t;
      const exit=ease(1-menu);
      this.place(x+.46*Math.sin(t*.575)+1.1*exit,z+.072*Math.sin(t*.68)+exit*4.11,
        1.919+.062*Math.sin(t*.405)-exit*1.91,(.91+.036*menu)*ease(menu*3.2));
    } else {
      const phase=(t*.034+.68)%1;
      const fade=this.lastMenu&&t!==this.lastMenu?ease((t-this.lastMenu)*1.42):1;
      this.place(-11+phase*22,-5.61+Math.sin(t*.56)*.189,HALF+.13*Math.sin(t*.5),.754*fade);
    }
    this.animate(t,menu>.1?.46:.67);
  }
}
