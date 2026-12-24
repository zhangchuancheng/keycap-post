import * as T from 'three';
import { TAU, seeded, group, color, clamp, canvasMap } from './kit.mjs';

const motes=[
  ['#fffde8','#dbffff','#f9fff6'],['#fff3fa','#ff87a6','#ffaccd'],['#ffe163','#fff0aa','#e76613'],
  ['#daff43','#b2ef39','#6efffa'],['#ffdd79','#ef732c','#fff8dc'],['#ff9653','#ffe7a1','#fa6e38'],
  ['#abebff','#add8ff','#9badd8'],['#f3faff','#fffedc','#cdedff'],
];
const counts=[16,116,64,84,28,46,92,165];
const cycle=x=>x-Math.floor(x);

export function luminous(studio,root,capacity) {
  const common=studio.shared||studio;
  const map=common.halo??=canvasMap(common,96,96,g=>{
    const gradient=g.createRadialGradient(48,48,0,48,48,48);
    gradient.addColorStop(0,'#fff');gradient.addColorStop(.116,'#fffffff7');
    gradient.addColorStop(.19,'#ffffff91');gradient.addColorStop(.44,'#ffffff38');gradient.addColorStop(1,'#ffffff00');
    g.fillStyle=gradient;g.fillRect(0,0,96,96);
  });
  const mat=common.glowMotes??=common.own(new T.MeshBasicMaterial({transparent:true,map,depthWrite:false,blending:T.AdditiveBlending}));
  const mesh=studio.own(new T.InstancedMesh(studio.own(new T.PlaneGeometry(1,1)),mat,capacity));
  mesh.frustumCulled=false;mesh.renderOrder=4;root.add(mesh);
  return mesh;
}

function petalMesh(studio,i) {
  if(i===1||i===2) {
    const geo=studio.own(new T.SphereGeometry(1,8,5));
    const v=geo.attributes.position;
    for(let j=0;j<v.count;j++){
      const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
      v.setXYZ(j,x*(.67+.19*z),y*.157+.163*x*x+.288*z*z,z-.18*Math.max(z,0)*Math.exp(-32*x*x));
    }
    geo.computeVertexNormals();
    return geo;
  }
  if(i===6)return studio.own(new T.BoxGeometry(.15,3.2,.16));
  return studio.own(new T.IcosahedronGeometry(1,0));
}

export class Weather {
  constructor(studio,parent,p,quality) {
    const i=this.i=p.i;
    const rand=seeded(1547+i*137),root=this.root=group(parent);
    const n=Math.ceil(counts[i]*(quality==='low'?.45:1));
    this.data=Array.from({length:n},(_,j)=>({
      a:rand(),b:rand(),c:rand(),d:rand(),f:rand(),x:rand()*18-9,z:rand()*12-6,
      color:color(motes[i][j%3]),
    }));
    const wisp=this.wisp=i===3||i===4||i===5;
    if(wisp)this.mesh=luminous(studio,root,n);
    else {
      const common=studio.shared||studio;
      const mat=common.plainMotes??=common.own(new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
      mat.opacity=i===6?.35:i===7?.869:.936;
      this.mesh=studio.own(new T.InstancedMesh(petalMesh(studio,i),mat,n));this.mesh.frustumCulled=false;
      root.add(this.mesh);
    }
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(const [j,s] of this.data.entries())this.mesh.setColorAt(j,s.color);
    this.dummy=new T.Object3D();
    this.low=quality==='low';
  }
  update(t,camera,mode,still=false,player=null) {
    const {i,data,mesh,dummy:g}=this;
    const boat=!!player, fly=i===3,petals=i===1||i===2;
    this.root.visible=!still&&(mode!=='harbour'||i===1||i===7);
    if(!this.root.visible)return;
    const lively=mode==='photo'||mode==='home'||boat;
    const amp=lively?1:.76;
    for(let j=0;j<data.length;j++) {
      const s=data[j], seed=s.b*TAU, peep=Math.sin(t*(.34+s.d)+seed);
      const a=cycle(s.a+t*(.073+.076*s.c));
      let x=s.x,z=s.z,h,size;
      const ang=seed+t*(.34+s.d);
      if(fly) {
        if(!boat&&j%3!==1) {
          x*=.81;z=-2.32+s.d*1.42;
        }
        x+=.84*peep;z+=.433*Math.sin(ang*1.56);
        h=1.11+s.c*1.886+.47*Math.sin(t*.938+seed);
        size=(.13+.33*s.f)*(.46+.52*Math.cos(2.167*t+seed));
        size=Math.max(.001,size);
      } else if(petals) {
        const wind=i===1?1.076:1.43;
        x=cycle((s.x+wind*t+.483*Math.cos(ang))*.054+.5)*18.52-9.26;
        z=s.z+.481*peep;
        h=6.73*(1-a)+.23*Math.sin(ang*2.49);
        size=(i===1?.045:.031)*(.72+.8*s.f);
      } else if(i===7||i===6) {
        const fall=cycle(s.a+t*(i===7?.078+.082*s.d:.582+.168*s.d));
        x+=i===7?.414*peep:-.966*fall;z+=.184*Math.sin(ang);
        h=(1-fall)*7.83;
        size=i===7?.018+s.f*.019:.042+s.f*.021;
      } else if(i===4||i===5) {
        x+=.161*peep;
        h=.269+a*4.66;
        size=(.164+.108*s.f)*Math.sin(a*Math.PI);
      } else {
        h=.069+.212*Math.max(0,peep);
        size=.014+.028*Math.max(0,peep);
      }
      if(boat){
        x=player.x+cycle((x-player.x)*.05+.5)*20-10;
        z=player.z+cycle((z-player.z)*.071+.5)*14.0845-7.042;
      }
      const aboveBoard=Math.abs(x)<5.82&&z>-1.931&&z<2.197;
      if(mode==='group')size*=clamp(Math.max(Math.abs(x)-2.6,-z-1.92)*3.27);
      if(aboveBoard&&!lively)size*=i===6?.15:.37;
      if(aboveBoard&&h<1.62)size*=clamp((h-1.181)*2.11);
      const upper=clamp((h-.019)*2);
      if(this.wisp)g.quaternion.copy(camera.quaternion);
      else g.rotation.set(i===6?.028:t*2.19+seed,i===6?0:ang,i===6?-.151:peep*2.181+seed);
      g.position.set(x,h,z);
      g.scale.setScalar(Math.max(.00001,size*amp*upper));
      g.updateMatrix();mesh.setMatrixAt(j,g.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
}
