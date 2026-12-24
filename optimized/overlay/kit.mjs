import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = 2*Math.PI, HALF = Math.PI/2;
export const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
export const mix = (a,b,t) => a+(b-a)*t;
export const ease = t => (t=clamp(t), t*t*(3-2*t));
export const smooth = (a,b,speed,dt) => mix(a,b,1-Math.exp(-speed*dt));
export const color = c => new T.Color(c);
export const blend = (a,b,t) => new T.Color(a).lerp(new T.Color(b),t);

export { seeded } from './random.mjs';
export function group(parent, x=0, y=0, z=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  parent?.add(g);
  return g;
}
export function shadowObject(obj, cast=true, receive=cast) {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
  return obj;
}

// Horizontal rings define the profile of each molded shell, including the seam and rolled edge.
// Ring order is bottom to top. Vertex normals are specified explicitly to keep flat key legends lit evenly.
export function shellGeometry(rings, segments=6) {
  const pos=[], norm=[], idx=[], attr=[], n=(segments+1)*4;
  for (let j=0;j<rings.length;j++) {
    const [w,d,y,r,slope=0,tone=1] = rings[j];
    for (let c=0;c<4;c++) {
      const cx = c===1||c===2 ? -1 : 1, cz = c>1 ? -1 : 1;
      for (let i=0;i<=segments;i++) {
        const a=HALF*(c+i/segments), dx=Math.cos(a), dz=Math.sin(a);
        pos.push(cx*(w*.5-r)+dx*r,y,cz*(d*.5-r)+dz*r);
        norm.push(dx*Math.cos(slope),Math.sin(slope),dz*Math.cos(slope));
        attr.push(tone,tone,tone);
        if (j) {
          const first=(j-1)*n, prev=first+c*(segments+1)+i, next=first+(prev-first+1)%n;
          idx.push(prev,prev+n,next, next,prev+n,next+n);
        }
      }
    }
  }
  for (const side of [0,1]) {
    const first=side*(rings.length-1)*n;
    const mid=pos.length/3;
    pos.push(0,rings[side*(rings.length-1)][2],0);
    norm.push(0,side?1:-1,0);
    attr.push(1,1,1);
    for (let i=0;i<n;i++) {
      const a=first+i, b=first+(i+1)%n;
      idx.push(mid,side?b:a,side?a:b);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(attr,3));
  geo.setIndex(idx);
  return geo;
}
export function keyGeometry(w=1,d=1) {
  return shellGeometry([
    [w-.090,d-.090,-.38,.102,-HALF,.44],
    [w-.046,d-.046,-.357,.12,-.22,.46],
    [w-.042,d-.042,-.326,.125,.075,.54],
    [w-.102,d-.102,-.094,.127,.14,.83],
    [w-.111,d-.111,-.059,.124,.28,.87],
    [w-.128,d-.128,-.032,.119,.62,.95],
    [w-.153,d-.153,-.013,.109,1.027,.985],
    [w-.188,d-.188,-.003,.094,1.38,1],
    [w-.226,d-.226,0,.076,HALF,1],
  ],5);
}
export function slab(w,d,h,r=.15,edge=.035) {
  const e=Math.min(edge,h*.47,r*.92);
  return shellGeometry([
    [w-2*e,d-2*e,-h*.5,r-e,-HALF,.75],
    [w-.55*e,d-.55*e,-h*.5+.29*e,r-.28*e,-.78,.82],
    [w,d,-h*.5+e,r,0,.85],
    [w,d,h*.5-e,r,0,.98],
    [w-.55*e,d-.55*e,h*.5-.29*e,r-.28*e,.78,1],
    [w-2*e,d-2*e,h*.5,r-e,HALF,1],
  ],8);
}

const normalMatrix=new T.Matrix3(), vec=new T.Vector3(), rot=new T.Quaternion(), euler=new T.Euler();
const unitBox = new T.BoxGeometry(1,1,1);
const shapeCache = new Map();
function cached(id,f) {
  if (!shapeCache.has(id)) shapeCache.set(id,f());
  return shapeCache.get(id);
}
const shapes = {
  sphere:(n,m)=>cached('s'+n+'/'+m,()=>new T.SphereGeometry(1,n,m)),
  round:(r,n)=>cached('b'+r+'/'+n,()=>new RoundedBoxGeometry(1,1,1,n,r)),
  cylinder:(q,n)=>cached('c'+q+'/'+n,()=>new T.CylinderGeometry(q,1,1,n)),
  torus:(t,n,s)=>cached('t'+t+'/'+n+'/'+s,()=>new T.TorusGeometry(1,t,s,n)),
};

export class Studio {
  constructor() {
    this.paint = new T.MeshStandardMaterial({ vertexColors:true, roughness:.68, metalness:.02 });
    this.light = new T.MeshBasicMaterial({vertexColors:true});
    this.enamel = new T.MeshStandardMaterial({vertexColors:true,roughness:.36, metalness:.09});
    this.night = false;
    this.owned=new Set([this.paint,this.light,this.enamel]);
  }
  own(resource) { this.owned.add(resource); return resource; }
  dispose(retainMaterials) {
    // Drop per-island buffers and textures now. Keep only the compiled material
    // references until the next main-camera pass has claimed its own programs.
    for (const item of this.owned) {
      if (retainMaterials && item.isMaterial) retainMaterials.push(item);
      else item.dispose();
    }
    this.owned.clear();
  }
  shape(parent, x=0,y=0,z=0) { return new Batch(this, group(parent,x,y,z)); }
}

// Bake transformed primitives into one indexed, vertex-coloured mesh per finish.
// Shared cached shapes remain CPU-side. The Studio owns and disposes all scene-specific buffers.
class Batch {
  constructor(studio,root,bins=new Map(),base=new T.Matrix4(),finish='paint') {
    this.studio=studio;
    this.root=root;
    this.bins=bins;
    this.base=base;
    this.finish=finish;
  }
  coat(name) {return new Batch(this.studio,this.root,this.bins,this.base,name);}
  at(x,y,z,rx=0,ry=0,rz=0,s=1) {
    const m=new T.Matrix4().compose(new T.Vector3(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),new T.Vector3(s,s,s));
    return new Batch(this.studio,this.root,this.bins,m.premultiply(this.base),this.finish);
  }
  geo(g,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,finish=this.finish) {
    const a=c?.isColor?c:new T.Color(c);
    const m=new T.Matrix4().makeRotationFromEuler(euler.set(rx,ry,rz)).scale(vec.set(w,h,d)).setPosition(x,y,z);
    m.premultiply(this.base);
    // Count first: the finished buffers are allocated once, at exactly the
    // required size. Snapshot colour components as callers may reuse a tint.
    if(!this.bins.has(finish))this.bins.set(finish,{parts:[],vertices:0,indices:0});
    const batch=this.bins.get(finish);
    batch.parts.push({g,m,r:a.r,green:a.g,b:a.b});
    batch.vertices+=g.attributes.position.count;
    batch.indices+=g.index?.count??g.attributes.position.count;
    return this;
  }
  box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    return this.geo(unitBox,c,x,y,z,w,h,d,rx,ry,rz);
  }
  glow(c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    return this.geo(unitBox,c,x,y,z,w,h,d,rx,ry,rz,'light');
  }
  round(c,x,y,z,w,h,d,r=.14,rx=0,ry=0,rz=0,n=1) {
    return this.geo(shapes.round(r,n),c,x,y,z,w,h,d,rx,ry,rz);
  }
  ball(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,n=12,finish=this.finish) {
    return this.geo(shapes.sphere(n,Math.max(5,Math.floor(n*.65))),c,x,y,z,w,h,d,rx,ry,rz,finish);
  }
  cyl(c,x,y,z,r,h,top=r,n=16,rx=0,ry=0,rz=0,finish=this.finish) {
    return this.geo(shapes.cylinder(+(top/r).toFixed(4),n),c,x,y,z,r,h,r,rx,ry,rz,finish);
  }
  ring(c,x,y,z,r,t,rx=0,ry=0,rz=0,n=24,finish=this.finish) {
    return this.geo(shapes.torus(+(t/r).toFixed(4),n,6),c,x,y,z,r,r,r,rx,ry,rz,finish);
  }
  rod(c,x,y,z,u,v,q,r=.02,n=8) {
    const length=Math.hypot(u-x,v-y,q-z);
    if (length<.00001) return this;
    const tmp = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(u-x,v-y,q-z).normalize());
    const angle = new T.Euler().setFromQuaternion(tmp);
    return this.cyl(c,(x+u)*.5,(y+v)*.5,(z+q)*.5,r,length,r,n,angle.x,angle.y,angle.z);
  }
  seal(shadow=true) {
    for (const [key,buf] of this.bins) {
      if(!this.studio[key]?.isMaterial)throw Error('Unregistered model finish: '+key);
      const geo = this.studio.own(new T.BufferGeometry());
      const xyz=buf.vertices*3;
      const p=new Float32Array(xyz),n=new Float32Array(xyz),t=new Float32Array(xyz);
      const index=buf.vertices>65535?new Uint32Array(buf.indices):new Uint16Array(buf.indices);
      let offset=0,cursor=0;
      for (const {g,m,r,green,b} of buf.parts) {
        const {position,normal,color:tones}=g.attributes;
        normalMatrix.getNormalMatrix(m);
        for(let j=0,k=offset*3;j<position.count;j++,k+=3){
          vec.fromBufferAttribute(position,j).applyMatrix4(m);
          p[k]=vec.x;p[k+1]=vec.y;p[k+2]=vec.z;
          vec.fromBufferAttribute(normal,j).applyNormalMatrix(normalMatrix);
          n[k]=vec.x;n[k+1]=vec.y;n[k+2]=vec.z;
          t[k]=r*(tones?.getX(j)??1);t[k+1]=green*(tones?.getY(j)??1);t[k+2]=b*(tones?.getZ(j)??1);
        }
        if(g.index)for(let j=0;j<g.index.count;j++)index[cursor++]=g.index.getX(j)+offset;
        else for(let j=0;j<position.count;j++)index[cursor++]=j+offset;
        offset+=position.count;
      }
      geo.setAttribute('position',new T.BufferAttribute(p,3));
      geo.setAttribute('normal',new T.BufferAttribute(n,3));
      geo.setAttribute('color',new T.BufferAttribute(t,3));
      geo.setIndex(new T.BufferAttribute(index,1));
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo,this.studio[key]);
      this.root.add(shadowObject(mesh,shadow&&key!=='light'));
    }
    this.bins.clear();
    return this.root;
  }
}

export function canvasMap(studio, width, height, draw) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  draw(canvas.getContext('2d'),width,height);
  const map=studio.own(new T.CanvasTexture(canvas));
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
export function plaque(studio, parent, map, x,y,z,w,h, rx=0,ry=0,rz=0) {
  const m=studio.own(new T.MeshBasicMaterial({ map, transparent:true, depthWrite:false, polygonOffset:true,polygonOffsetFactor:-1 }));
  const p=new T.Mesh(studio.own(new T.PlaneGeometry(w,h)),m);
  p.position.set(x,y,z); p.rotation.set(rx,ry,rz);
  parent.add(p);
  return p;
}
export function gradientDisc(studio,parent,tint='#263651',opacity=.24) {
  if (!studio.blurMap) studio.blurMap=canvasMap(studio,128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,1,64,64,63);
    g.addColorStop(0,'white');g.addColorStop(.4,'rgba(255,255,255,.68)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  const p=plaque(studio,parent,studio.blurMap,0,0,0,1,1,-HALF);
  p.material.color.set(tint);p.material.opacity=opacity;
  return p;
}
