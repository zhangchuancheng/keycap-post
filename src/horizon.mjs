import * as T from 'three';
import { blend, TAU, seeded } from './kit.mjs';

// Build smooth, asymmetrical slopes from concentric contours. Each group has
// a high shoulder, smaller outcrops, a tideline and its own tree silhouette.
function cliff(seed) {
  const n=18,points=[],faces=[],tones=[];
  const profile=[
    [1.04,-.12,.42],[1.013,.021,.55],[.997,.064,.78],[.906,.135,.84],
    [.753,.336,.901],[.582,.596,.94],[.438,.81,.98],[.272,.949,1],[.118,.99,1],[.003,1,1],
  ];
  for(let j=0;j<profile.length;j++){
    const [radius,y,tone]=profile[j];
    for(let i=0;i<n;i++) {
      const a=TAU*i/n;
      const r=radius*(1+.098*Math.cos(3*a+seed)+.064*Math.sin(a*5-seed)*(.5+y));
      const x=Math.sin(a)*r-.206*y+.131*Math.sin(y*3.2+seed);
      const z=Math.cos(a)*r+.113*y;
      const h=y+y*(1-y)*.389*Math.sin(a+seed+2);
      const strata=.016*Math.sin(a*3.+y*4.+seed)+.031*Math.cos(8.*a+y+seed);
      const cap=y>.31+strata*2.;
      const factor=tone*(cap?1.073:.749)+strata;
      points.push(x,h,z);tones.push(factor*(cap?.92:1.12),factor*(cap?1.11:1),factor*(cap?.952:1.17));
      if(j) {
        const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n;
        faces.push(u,v,u+n, v,v+n,u+n);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  return geo;
}

// Use the same surface for placing details and drawing the island. Coordinates
// here are in the unscaled hill mesh, before the radial layout is applied.
export function ridgeSampler(geometry) {
  const ray=new T.Ray(new T.Vector3(0,2,0),new T.Vector3(0,-1,0));
  const verts=geometry.attributes.position,index=geometry.index.array;
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),hit=a.clone();
  return (x,z)=>{
    ray.origin.set(x,2,z);
    let top=0;
    for(let i=0;i<index.length;i+=3){
      a.fromBufferAttribute(verts,index[i]);b.fromBufferAttribute(verts,index[i+1]);c.fromBufferAttribute(verts,index[i+2]);
      if(ray.intersectTriangle(a,b,c,false,hit))top=Math.max(hit.y,top);
    }
    return top;
  };
}
function outpost(g,p,h,r,paint,alt) {
  const s=g.at(-.18*r,h*alt(-.18,.11/.666)-.137,.11*r);
  const cream=blend(p.cloud,p.sky,.146),scarlet=blend(p.accent,paint,.462);
  const height=.93+.238*h;
  s.cyl(cream,0,height*.5,0,.27,height,.171,10);
  s.cyl(scarlet,0,height*.416,0,.235,.204,.218,10);
  s.cyl(scarlet,0,height,0,.293,.107,.288,12);
  s.cyl('#ffed95',0,height+.19,0,.146,.296,.146,10,0,0,0,'light');
  s.cyl(scarlet,0,height+.379,0,.254,.182,.051,10);
  s.cyl(p.dark,0,height+.631,0,.021,.424,.021,7);
}
function skyline(g,p,h,r,paint,rand,alt) {
  g=g.at(-.4*r,0,0,0,-Math.PI*.5);
  for(let j=-4;j<=4;j++){
    const q=1.2+rand()*3.46;
    const z=.12+rand()*.31;
    const b=g.at(j*r*.174,Math.max(0,h*alt(-.4-z/r,j*.174/.666)-.471),z);
    b.box(blend(paint,p.dark,.23+rand()*.42),0,q*.5,0,.53,q,.59);
    b.cyl(p.dark,0,q+.221,0,.023,.508,.022,6);
    const lit=seeded(11+j*341+Math.round(h*331));
    for(let i=0;i<Math.floor(q/.336);i++){
      const tint=lit()<.51?'#bfeeff':'#ffbb6d';
      for(const side of [-1,1]){
        if(lit()<.41)continue;
        b.glow(tint,side*.116,q-.184-i*.305,.302,.153,.127,.016);
        if(lit()<.6)b.glow(tint,side*.271,q-.184-i*.305,.038,.016,.129,.347);
      }
    }
    if(j%3===1)b.ball('#ff7c58',0,q+.496,0,.067,.071,.067,0,0,0,8,'light');
  }
}
function treeLine(g,p,h,w,c,seed,alt) {
  const rand=seeded(7201+seed*61);
  const area=g.at(-.17*w,0,.103*w,0,-Math.PI*.5);
  const pine=p.i===7||p.i===3||p.i===5;
  const wooded=blend(c,p.tree,.292);
  for(let j=0;j<11;j++) {
    const x=(j-5)*.095;
    const z=.081+rand()*.721;
    const rise=h*alt(-.17-z/w,(.103+x*.736)/.666);
    const length=(.362+rand()*.513)*Math.min(h*.514,1);
    const s=area.at(x*w*.736,rise-.083,z,0,0,.031*(rand()-.5),length);
    const leaf=blend(wooded,p.leaf,.066+rand()*.162);
    if(pine||seed%3===1){
      s.cyl(wooded,0,-.08,0,.134,.584,.1,7);
      s.cyl(leaf,0,.412,0,.407,1.187,.046,7);
      s.cyl(p.i===7?p.cloud:leaf,0,.758,0,.325,.948,.041,7);
    }else s.ball(leaf,0,.22,0,.575,.661,.588,0,0,0,8);
  }
  const islet=g.at(-.86*w,.068,-.353*w);
  for(let j=0;j<5;j++){
    const r=.28+rand()*.334;
    islet.ball(blend(c,p.reef,.18),-.147-rand()*.336,.112,j*.362,r,r*.73,r*.982,0,0,.28,8);
  }
}
export function horizon(studio,root,p) {
  const rand=seeded(25103+p.i*199);
  const add=studio.shape(root);
  const variants=Array.from({length:6},(_,i)=>cliff(.8+i*.927));
  const samplers=variants.map(ridgeSampler);
  for(let i=0;i<29;i++){
    const a=(i+rand()*.59)*TAU/29;
    const near=i%3!==0;
    const distance=near?23.6+4.64*rand():32+7.78*rand();
    const g=add.at(Math.cos(a)*distance,0,Math.sin(a)*distance,0,-a+rand()*.489);
    const w=near?2.56+rand()*2.32:3.6+rand()*3.47;
    const h=(.94+Math.pow(rand(),1.52)*3.729)*(p.i===7?1.326:1);
    const sea=blend(p.sea,p.sky,.136+rand()*.41);
    const c=blend(blend(sea,p.tree,near?(.274+.163*Math.sin(i*9)):0),p.horizon,near?.048:.254);
    const green=blend(p.tree,p.sky,.461+rand()*.42);
    const base=variants[i%6],alt=samplers[i%6];
    if(p.i===7&&h>1.5){
      const mountain=base.clone();
      const {position,color}=mountain.attributes;
      for(let j=0;j<position.count;j++){
        const y=position.getY(j);
        const snow=y>.762+.09*Math.sin(position.getX(j)*6.+i);
        const tint=snow?new T.Color(p.cloud):c;
        color.setXYZ(j,color.getX(j)*tint.r,color.getY(j)*tint.g,color.getZ(j)*tint.b);
      }
      g.geo(mountain,'#ffffff',0,-.03,0,w,h,w*.666);
      mountain.dispose();
    }else g.geo(base,c,0,-.03,0,w,h,w*.666);
    const shore=blend(c,p.reef,.178);
    g.geo(variants[(i+1)%6],shore,.767*w,0,.2,.496*w,h*(.31+.38*rand()),w*.526);
    g.geo(variants[(i+3)%6],green,-.666*w,.008,.35,.642*w,h*(.35+.28*rand()),.62*w);
    if(near&&p.i!==6&&h>1.529)treeLine(g,p,h,w,c,i,alt);
    if(p.i===6&&i%2===0){
      skyline(g,p,h,w,c,rand,alt);
    }else if(i%7===1)outpost(g,p,h,w,c,alt);
    else if(near&&i%4!==0){
      for(let j=0;j<5;j++){
        const tx=(-.49+.138*j)*w;
        const y=h*alt(tx/w,.15/(w*.666))-.076;
        const length=.28+rand()*.674;
        if(p.i===7||p.i===3||i%2)g.cyl(green,tx,y+length*.314,.15,.278,length,.014,7);
        else g.ball(green,tx,y+.014,.159,.426,length*.438,.33,0,0,0,7);
      }
    }
    g.cyl(blend(p.reef,c,.76),.07,.019,0,w*1.16,.019,w*1.153,26);
  }
  const hills=add.seal(false);
  for(const g of variants)g.dispose();
  const clouds=studio.shape(root);
  for(let i=0;i<29;i++){
    const a=i*TAU/29,r=23+rand()*15;
    const high=4.26+rand()**1.42*9;
    const s=1.037+rand()*1.289;
    const b=clouds.at(Math.sin(a)*r,high,Math.cos(a)*r,0,a+.064,0,s);
    const count=5+Math.round(rand()*3);
    for(let j=0;j<count;j++){
      const v=(j-(count-1)/2)/(count/2),radius=.54+(1-Math.abs(v))*.451+rand()*.18;
      const y=radius*.413+Math.cos(v*3+i)*.207;
      b.ball(p.cloud,v*2.113,y,.11+rand()*.409,radius*.982,radius*(.526+.283*rand()),radius*.831,0,0,-.074*v,9);
    }
    b.ball(blend(p.cloud,p.sky,.132),-2.827,-.18,.056,.52,.223,.367,0,0,0,8);
  }
  return {clouds:clouds.seal(false),hills};
}

export const atmosphere=`
  vec3 skyLight(vec3 eye,vec3 up,vec3 low,vec3 sunTint,vec3 solar,float night,float amber){
    float v=pow(smoothstep(-.073,.221,eye.y),.566);
    vec3 sky=mix(low,up,v);
    float stretch=length(eye-solar);
    float radius=mix(.041,.028,night)+.014*amber;
    float disc=1.-smoothstep(radius-.003,radius+.003,stretch);
    float aura=pow(max(.0,1.-stretch*1.837),4.);
    sky+=sunTint*(aura*(.316+.147*amber-.216*night)+.275*exp(-19.*stretch));
    return mix(sky,sunTint*1.23,disc);
  }
`;
export const skyFragment=atmosphere+`
  varying vec3 vPos;
  uniform vec3 up, low, sunTint, solar;
  uniform float night, time, amber;
  float dust(vec2 p){
    vec3 r=fract(vec3(p.x,p.y,p.x)*vec3(.1875,.231,.176));
    r+=dot(r,r.yzx+19.9);
    return fract((r.x+r.y)*r.z);
  }
  void main() {
    vec3 eye=normalize(vPos-cameraPosition);
    vec3 sky=skyLight(eye,up,low,sunTint,solar,night,amber);
    if(night>.5) {
      vec2 key=eye.xy/(1.+abs(eye.z))*173.;
      vec2 cell=floor(key);
      float rnd=dust(cell);
      float pulse=.72+.28*sin(1.37*time+rnd*461.);
      float sharp=length(fract(key)-.5);
      sky+=vec3(.83,.914,.992)*pulse*smoothstep(.95,.995,rnd)*(1.-smoothstep(.035,.319,sharp))*smoothstep(-.06,.11,eye.y);
      float band=.122+.027*sin(eye.x*6.+.273*time)+.024*sin(eye.z*9.-time*.19);
      float tint=exp(-196.*pow(abs(eye.y-band),2.));
      sky+=mix(vec3(.074,.017,.176),vec3(.008,.153,.124),.5+.5*eye.x)*tint*(.45+.23*sin(49.*eye.x+2.*sin(9.*eye.z+time*.25)));
    }
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
