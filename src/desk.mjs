import * as T from 'three';
import { keepsakes } from './keepsakes.mjs';
import { clamp, ease, mix } from './kit.mjs';
import { ROUTES } from './routes.mjs';
import { start } from './board.mjs';

export class DeskScene {
  constructor(w,i,pose) {
    const board=ROUTES[i*3];
    this.pose=pose;this.w=w;
    this.target=new T.Vector3();
    w.city=-1;
    w.setStage(board,start(board),'home');
    w.desk=this;
    w.mode='desk';w.menu=1;
    w.weather.root.visible=w.pond.root.visible=w.box.visible=w.stamp.visible=w.stampShadow.visible=false;
    w.ferry.puffs.visible=false;
    this.steam=keepsakes(w);
    this.update(w.t,0);
  }
  frame(t){
    const {w,pose:p,target}=this;
    const {camera:c,aspect:a}=w;
    const f=ease(p.time/5.42);
    const angle=mix(.091,p.yaw,f)+Math.sin(t*.096)*.019;
    const tilt=mix(.268,p.pitch,ease((f-.17)/.83));
    const home=w.keys.caps.F;
    const h=mix(Math.max(4.08,4.52/a),Math.max(13.372,23.737/a)/p.zoom,f);
    target.set(mix(home.x,.516,f),mix(2.32,.815,f),mix(.547,-.076,f));
    c.fov=mix(32,35.9,f);
    const d=h/(2*Math.tan(c.fov*Math.PI/360));
    const radius=Math.cos(tilt)*d;
    c.position.set(Math.sin(angle)*radius,d*Math.sin(tilt),Math.cos(angle)*radius).add(target);
    c.lookAt(target);c.updateProjectionMatrix();c.updateMatrixWorld(true);
    w.focusDist=d;w.pitch=tilt;
    w.scene.fog.near=d+3.11;w.scene.fog.far=d+32;
    w.env.update(t,c);
  }
  update(t,dt) {
    const {w,pose:p}=this;
    this.frame(t);
    w.keys.light.motion=!w.options.reduced;
    w.keys.update(t,dt);
    w.beacon.update(w.keys,t,false);
    const home=w.keys.caps.F;
    const bird=w.courier;
    const f=ease(p.time/5.42);
    w.cheer=Math.max(0,w.cheer-dt*1.43);
    const wave=Math.max(w.cheer,Math.max(0,1-p.time*.81));
    const lift=w.options.reduced?0:wave*Math.max(0,.254*Math.sin(t*9.03));
    bird.root.position.set(home.x,home.y+.024+lift,home.z);
    bird.root.scale.setScalar(mix(2.646,2.168,f));
    bird.pose(t,dt,{air:lift,lift,face:mix(.213,p.yaw,f),menu:mix(1,.39,f),happy:wave,still:w.options.reduced});
    w.ferry.place(8.508+.181*Math.sin(.57*t),1.17+.331*Math.sin(.411*t),3.69,1.42);
    w.ferry.animate(t,.12);
    w.island.landmarks.tick(t,w.camera);
    this.steam(t,w.camera);
    this.draw();
  }
  draw(){
    const w=this.w;
    w.lens.present(w.scene,w.camera,w.focusDist-.415,.661,.477,true);
  }
  capture(ctx,x,y,width,height) {
    const w=this.w;
    // Render at the print aspect, irrespective of phone orientation. Copy before WebGL presents.
    try {
      w.aspect=w.camera.aspect=width/height;
      w.renderer.setPixelRatio(1);w.renderer.setSize(width,height,false);
      w.lens.resize(w.options.quality==='high');
      this.update(w.t,0);
      ctx.drawImage(w.canvas,x,y,width,height);
    } finally {
      w.resize();this.update(w.t,0);
    }
  }
  dispose(){
    this.w.desk=null;this.w.city=-1;
  }
}

export function deskPose(done=false){
  return {time:done?5.42:0,yaw:-.196,pitch:.766,zoom:1};
}
export function slideDesk(p,dx,dy){
  p.yaw=clamp(p.yaw-dx*.0056,-.89,.873);
  p.pitch=clamp(p.pitch+dy*.0053,.31,1.487);
}
