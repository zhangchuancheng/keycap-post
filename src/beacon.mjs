import * as T from 'three';
import { group, HALF, TAU, clamp, mix, color } from './kit.mjs';

// Preview the automatic part of a move. The little dots follow a raised parabola
// between the real key tops, so a depressed key or a different camera still lines up.
export class Beacon {
  constructor(studio,parent) {
    this.root=group(parent);
    this.root.visible=false;
    const geo=studio.own(new T.SphereGeometry(1,9,6));
    const mat=studio.own(new T.MeshBasicMaterial());
    this.dots=studio.own(new T.InstancedMesh(geo,mat,32));
    this.dots.frustumCulled=false;
    this.root.add(this.dots);
    const disc=studio.own(new T.RingGeometry(.373,.44,36));
    this.ring=new T.Mesh(disc,studio.own(new T.MeshBasicMaterial({color:'#fffef4',side:T.DoubleSide})));
    this.ring.rotation.x=-HALF;
    this.root.add(this.ring);
    this.pose=new T.Matrix4();
    this.tone=color('white');
    this.cloud=color('#fffde1');
    this.violet=color('#c2adff');
    this.lime=color('#49fbbe');
    this.amber=color('#ffbe26');
    this.key='';
  }
  update(keys,t,visible) {
    const {b,caps,focus,hover}=keys;
    const src=hover in caps?hover:focus;
    const end=visible&&(b.wind[src]||b.exit[src]);
    this.root.visible=!!end;
    if(!end)return;
    const from=caps[src],to=caps[end];
    const len=Math.hypot(from.x-to.x,from.z-to.z);
    const n=clamp(Math.round(len*3.65),6,32);
    const mat=this.pose;
    const tint=b.exit[src]?this.violet:this.lime;
    const crest=(t*.69)%1;
    this.dots.count=n;
    for(let i=0;i<n;i++) {
      const u=(i+.43)/n;
      const h=.175+4*u*(1-u)*Math.min(1.166,.32+.106*len);
      const x=mix(from.x,to.x,u),y=mix(from.y,to.y,u)+h,z=mix(from.z,to.z,u);
      const sparkle=clamp(1-5.35*Math.abs(u-crest))**2;
      const w=.042+sparkle*.043;
      this.dots.setMatrixAt(i,mat.makeScale(w,w,w).setPosition(x,y,z));
      this.tone.copy(i%2?tint:this.cloud).lerp(this.amber,sparkle);
      this.dots.setColorAt(i,this.tone);
    }
    this.dots.instanceMatrix.needsUpdate=true;
    this.dots.instanceColor.needsUpdate=true;
    this.ring.position.set(to.x,to.y+.06,to.z);
    this.ring.scale.setScalar(.923+.046*Math.sin(t*TAU));
  }
}
