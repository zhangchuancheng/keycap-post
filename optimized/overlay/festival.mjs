import * as T from 'three';
import { color, group, HALF, seeded, TAU } from './kit.mjs';
import { luminous } from './weather.mjs';

// Keep the case, key inks and plants of each island. Only the light, water,
// horizon and sky change for the evening crossing.
const afterglow=[
  ['#132459','#7d6e9e','#101c49','#146887'],
  ['#351c55','#bb769d','#281849','#813c78'],
  ['#30183f','#d16d53','#24173f','#9d4051'],
  ['#140f3f','#614db0','#0c1439','#38488a'],
  ['#071e48','#527898','#071936','#096865'],
  ['#30183e','#ae5c60','#1c1430','#703850'],
  ['#071944','#405897','#080f31','#104272'],
  ['#102155','#6786bf','#0c1943','#246492'],
];
export function atDusk(p,on) {
  if(!on)return p;
  const [sky,horizon,sea,reef]=afterglow[p.i];
  return {...p,lanterns:true,night:true,sky,horizon,sea,reef,foam:'#85deed',
    cloud:'#494a87',sun:'#d6e5ff',base:'#a9bbee',fill:'#785b92',ambient:1.49,brightness:1.66};
}

// One open paper lantern. Tapered silk panels, a lit seam at each rib,
// two dark collars, a brass bead and a tied silk tassel.
function lantern(b,saffron=false) {
  const gold='#ffe59a',brass='#e8953d',trim='#652c35';
  const red=saffron?'#ffac36':'#ff4928',pale=saffron?'#ffe48a':'#ff8850',hot=saffron?'#fff5b5':'#ffbf73';
  b.cyl(pale,0,0,0,.226,.18,.226,12);
  for(const side of [-1,1]){
    b.cyl(red,0,.145*side,0,side===1?.226:.166,.112,side===1?.166:.226,12);
    b.cyl(trim,0,.219*side,0,.137,.052,.137,12);
    b.ring(gold,0,.197*side,0,.168,.013,HALF,0,0,12);
    b.ring(brass,0,.244*side,0,.126,.009,HALF,0,0,12);
    b.ring(hot,0,.091*side,0,.227,.008,HALF,0,0,12);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    b.cyl(hot,.223*Math.sin(a),0,.223*Math.cos(a),.009,.181,.009,4);
  }
  b.ball(gold,0,-.267,0,.043,.04,.043,0,0,0,7);
  b.cyl(red,0,-.35,0,.041,.129,.013,7);
}

// Lamps hang outside the letter rows. The hill-side lights are free to
// drift while the paper shades attached to the wire keep their anchors.
// Leave room for moving windmill blades, the gramophone, the pagodas
// and both telescopes. A single longer strand fits the two machine islands.
export function lampSpans(city) {
  if(city===2)return [[-3.544,1.428]];
  if(city===5)return [[-3.248,3.051]];
  const end=city===4?4.08:city===7?3.741:city===3?4.038:5.98;
  return [[city===0?-4.651:-end,-1.12],[1.12,end]];
}
function stringLights(studio,root,lights,city) {
  const b=studio.shape(root),ink=b.coat('light');
  const z=-2.04;
  for(const [lo,hi] of lampSpans(city)){
    const at=t=>[lo+(hi-lo)*t,2.735-1.51*t*(1-t),z-.085*Math.sin(t*Math.PI)];
    for(const x of [lo,hi]){
      b.cyl('#573a51',x,2.011,z,.032,1.54,.027,8);
      ink.ball('#ffc96b',x,2.81,z,.059);
    }
    for(let j=1;j<=16;j++){
      const spot=at(j/16),prior=at((j-1)/16);
      b.rod('#291e37',...prior,...spot,.015,5);
      if(j%2)continue;
      if(j%4===0){
        if(j!==16)ink.ball('#ffdd81',...spot,.043);
        continue;
      }
      const [x,y,w]=spot,scale=j===2||j===14?.77:.634;
      const h=y-.118-.24*scale;
      b.rod('#583442',x,y,w,x,h,w,.011,5);
      lantern(ink.at(x,h,w,0,x,0,scale),j===6||j===14);
      lights.push([x,h,w,1.49*scale,'#ff9747',.56]);
    }
  }
  b.seal(false);
}

function welcomePost(studio,root,lights){
  const b=studio.shape(root,-5.969,1.025,1.939);
  b.cyl('#663446',0,.838,0,.037,1.677,.028,9);
  b.cyl('#ab5824',0,.084,0,.081,.173,.059,10);
  b.rod('#672740',-.122,1.627,0,.661,1.627,0,.038,9);
  b.rod('#673548',0,1.391,0,.234,1.617,0,.026,8);
  const gold=b.coat('light');
  gold.ball('#ffcb5b',0,1.716,0,.059);
  gold.cyl('#ffbe66',0,1.564,0,.043,.037,.043,9);
  gold.cyl('#ffbe66',.497,1.579,0,.016,.142,.016,9);
  lantern(gold.at(.497,1.2,0,0,.3,0,1.19));
  b.seal(false);
  lights.push([-5.472,2.225,1.939,2.21,'#ff772c',.914]);
}

function floatingShade(studio,root,count) {
  // All sky lanterns share the same geometry, even at the closest photo zoom.
  const sample=studio.shape(new T.Group()).coat('light');
  lantern(sample,true);
  const shape=sample.seal(false).children[0];
  const m=studio.own(new T.InstancedMesh(shape.geometry,shape.material,count));
  m.frustumCulled=false;root.add(m);
  return m;
}
export class Festival {
  constructor(studio,parent,p,quality) {
    const root=this.root=group(parent),rand=seeded(449+83*p.i);
    const fixed=this.fixed=[
      [-4.228,1.642,2.499,1.593,'#ffb643',.97],
      [3.42,1.686,1.49,1.425,'#ffb643',.93],
      [4.37,1.399,2.244,1.14,'#ffab43',.46],
      [5.18,1.399,2.314,1.14,'#ffab43',.46],
    ];
    this.strings=group(root);
    this.post=group(root);
    welcomePost(studio,this.post,fixed);
    stringLights(studio,this.strings,fixed,p.i);
    // Cast warm light on the mail counter and the resident beside the lamp.
    if(quality!=='low')for(const [x,y,z] of fixed.slice(0,2)){
      const pool=new T.PointLight('#ffad56',1.42,3.51,1.57);
      pool.position.set(x,y+.029,z+.145);root.add(pool);
    }
    this.sky=[];
    const n=quality==='low'?17:29;
    for(let j=0;j<n;j++){
      const angle=(j+rand()*.738)*2.974/n*2-1.68;
      const d=10.834+rand()*11.96;
      const x=Math.sin(angle)*d,z=-Math.cos(angle)*d;
      // Keep the camera's approach and the playable channel empty.
      if(z>-4.84&&Math.abs(x)<10.18)continue;
      this.sky.push([x,1.042+rand()*6.91,z,.575+rand()*.72,rand()*TAU]);
    }
    this.sky.push([-8.43,2.721,.22,.751,1.386],[-10.37,4.264,-2.84,1.002,4.023],
      [-7.512,1.037,-.714,.474,2.6],[8.64,2.728,-1.81,.811,2.405],[9.352,1.512,-3.16,.53,.194]);
    this.skyMesh=floatingShade(studio,root,this.sky.length);
    this.glow=luminous(studio,root,fixed.length+this.sky.length);
    this.fixed.forEach((a,j)=>this.glow.setColorAt(j,color(a[4]).multiplyScalar(a[5])));
    this.sky.forEach((a,j)=>{
      const tint=j%4===1?'#ff7751':j%4===3?'#ffac80':'#fff7db';
      this.skyMesh.setColorAt(j,color(tint));
      this.glow.setColorAt(j,color(j%4===1?'#ff6a41':'#ffa651').multiplyScalar(.785));
    });
    this.dummy=new T.Object3D();
  }
  update(t,camera,visit) {
    this.strings.visible=!visit?.group;
    this.post.visible=!visit;
    const m=this.dummy;
    for(let j=0;j<this.sky.length;j++){
      const [x,y,z,s,seed]=this.sky[j];
      const a=t*.515+seed;
      m.position.set(x+.334*Math.sin(a),y+.317*Math.sin(a*1.273),z+.151*Math.cos(a));
      m.rotation.set(.068*Math.sin(a),seed+.13*t,.119*Math.cos(a*.903));
      m.scale.setScalar(s);m.updateMatrix();
      this.skyMesh.setMatrixAt(j,m.matrix);
      m.quaternion.copy(camera.quaternion);
      m.scale.setScalar(s*(2.53+.082*Math.cos(4*a)));m.updateMatrix();
      this.glow.setMatrixAt(j+this.fixed.length,m.matrix);
    }
    for(let j=0;j<this.fixed.length;j++){
      const [x,y,z,r]=this.fixed[j];
      m.position.set(x,y,z);
      const show=j<4||(j===4?this.post.visible:this.strings.visible);
      m.scale.setScalar(show?r*(1+.038*Math.sin(t*2.845+j)):0);m.updateMatrix();
      this.glow.setMatrixAt(j,m.matrix);
    }
    this.glow.instanceMatrix.needsUpdate=this.skyMesh.instanceMatrix.needsUpdate=true;
  }
}
