import * as T from 'three';
import { TAU, HALF, clamp, color } from './kit.mjs';
import { HUES } from './music.mjs';

// Small enameled eighth notes lift from the keys that actually sound.
export class FlyingNotes {
  constructor(studio,parent) {
    const g=studio.shape(null);
    g.ball('#ffffff',-.062,-.099,0,.086,.059,.046,.01,.02,.369,12);
    g.rod('#ffffff',.011,-.08,0,.011,.151,0,.018,8);
    g.rod('#ffffff',.011,.149,0,.089,.102,0,.026,8);
    g.rod('#ffffff',.089,.102,0,.108,.025,0,.019,8);
    this.notes=studio.own(new T.InstancedMesh(g.seal(false).children[0].geometry,studio.enamel,30));
    this.notes.frustumCulled=false;
    this.notes.count=0;
    parent.add(this.notes);
    this.items=[];this.tints=HUES.map(color);
    this.dummy=new T.Object3D();
  }
  give(cap) {
    this.items.push({x:cap.x,y:cap.y+.18,z:cap.z,r:cap.r,age:0,phase:cap.i*TAU/7});
    if(this.items.length>30)this.items.shift();
  }
  update(dt) {
    if(!this.items.length&&this.notes.count===0)return;
    this.items=this.items.filter(n=>(n.age+=dt)<.759);
    const obj=this.dummy;
    for(const [i,n] of this.items.entries()){
      const u=n.age/.76,w=Math.sin(7*n.age+n.phase);
      obj.position.set(n.x+.162*w*u,n.y+1.08*(1-(1-u)**2),n.z-.325*u);
      obj.rotation.set(-HALF*.51,.37*w,.162+w*.298);
      obj.scale.setScalar(clamp(7*u)*clamp(3.4*(1-u))*(1.5-.39*u));
      obj.updateMatrix();
      this.notes.setColorAt(i,this.tints[n.r]);
      this.notes.setMatrixAt(i,obj.matrix);
    }
    this.notes.count=this.items.length;
    this.notes.instanceMatrix.needsUpdate=true;
    if(this.notes.instanceColor)this.notes.instanceColor.needsUpdate=true;
  }
  clear(){this.items=[];this.notes.count=0;}
}
