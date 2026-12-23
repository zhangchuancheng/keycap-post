import * as T from 'three';
import { clamp, smooth, mix } from './kit.mjs';
import { Ferry } from './ferry.mjs';
import { seascape, Marker, Wake } from './reef.mjs';
import { angle, dist, ghostAt, shore } from './navigation.mjs';

const anchor=new T.Vector3(),look=new T.Vector3();

function glassBoat(w,source) {
  const shadow=source.body.clone(true);
  const glass=w.studio.own(new T.MeshBasicMaterial({color:'#a8faff',transparent:true,opacity:.267,depthWrite:false}));
  shadow.traverse(m=>{
    if(!m.isMesh)return;
    m.material=glass;
    m.castShadow=m.receiveShadow=false;
  });
  shadow.visible=false;
  w.scene.add(shadow);
  return shadow;
}

export class Coast {
  constructor(w,c) {
    this.w=w;this.c=c;
    this.run=null;
    this.props=new Map([[c.id,w.ferry]]);
    this.ferry=w.ferry;
    this.yaw=0;this.pose=0;this.high=0;this.lift=0;
    this.clock=0;this.shift=0;this.cheer=0;
    this.yawOffset=0;
    const {studio,scene,palette:p}=w;
    w.coast=this;
    w.mode='harbour';w.flight=null;w.sailing=null;w.menu=0;
    w.box.visible=w.stamp.visible=w.stampShadow.visible=false;
    w.courier.ground.visible=false;
    w.pond.root.visible=false;
    this.letter=new Marker(studio,scene,p);
    this.future=new Marker(studio,scene,p,'next');
    this.vial=new Marker(studio,scene,p,'bottle');
    this.wake=new Wake(studio,scene);
    this.ghost=glassBoat(w,w.ferry);
    this.scenery=seascape(w,c);
  }
  choose(index) {
    if(!this.props.has(index))this.props.set(index,new Ferry(this.w.studio,this.w.scene,index));
    this.ferry=this.props.get(index);
    for(const boat of this.props.values())boat.root.visible=boat===this.ferry;
    this.yawOffset=0;
    this.cheer=.84;
  }
  display(run,log,found=false) {
    this.run=run;this.log=log;this.found=found;
    this.scenery.visible=!!run;
    this.ghost.visible=false;
    this.wake.clear();
    this.lift=0;this.shift=0;
    this.w.fx.items.length=0;
    if(run){
      this.yaw=run.h;
      this.high=log.view;this.pose=run.h;
      this.w.mode='race';
    }else this.w.mode='harbour';
  }
  celebrate(kind) {
    this.cheer=kind==='finish'?1.8:.77;
    if(this.w.options.reduced)return;
    if(kind==='bump')return;
    const pos=this.run;
    this.w.fx.pop(pos.x,1.12,pos.z,kind==='finish'?77:32,kind==='finish'?1.82:1.11,kind!=='finish');
  }
  camera(t,dt) {
    const {w,run}=this,a=w.aspect,cam=w.camera;
    const tall=a<.956,still=w.options.reduced;
    let offsetX=0,offsetY;
    if(!run) {
      if(this.viewW!==w.w||this.viewH!==w.h){
        this.viewW=w.w;this.viewH=w.h;
        const bottom=document.querySelector('.pickShip')?.getBoundingClientRect().top??w.h*.585;
        const top=document.querySelector('.wharfHeading')?.getBoundingClientRect().bottom??52;
        this.safeRange=Math.max(.22,(bottom-top-24)/w.h);
        this.portCenter=(top+bottom)*.5/w.h;
        this.dockHeight=clamp(bottom/w.h,.56,.85);
      }
      // Allow for the full sweep of the stern and the tallest cap, including
      // the bob of the boat. The ship selector can grow with the UI font.
      const d=tall?Math.max(4.33/a,4.246/this.safeRange):
        Math.max(6.745,8.26/a,4.812/(this.dockHeight-.088));
      const rise=.419+.015*Math.cos(t*.52);
      const yaw=.405+.058*Math.sin(t*.41);
      look.set(0,.82,10.12);
      cam.position.set(d*Math.cos(rise)*Math.sin(yaw),d*Math.sin(rise),d*Math.cos(rise)*Math.cos(yaw)).add(look);
      cam.fov=tall?42:38;
      offsetX=tall?0:.172;
      offsetY=tall?this.portCenter-.477:this.dockHeight*.5-.454;
      this.focus=d-.18;
      this.blur=1.147;
    } else {
      this.high=still?this.log.view:smooth(this.high,this.log.view,5.32,dt);
      this.yaw=angle(this.yaw+angle(run.h-this.yaw)*(still?1:1-Math.exp(-dt*10.92)));
      const x=Math.sin(this.yaw),z=-Math.cos(this.yaw);
      const gap=mix(tall?7.63:6.98,7.32,this.high);
      const camX=run.x-x*gap,camZ=run.z-z*gap;
      // Raise the stern camera when a turning boat puts rocks between its lens and the deck.
      let danger=0;
      for(const s of [.27,.52,.74]) {
        const p={x:run.x-x*gap*s,z:run.z-z*gap*s};
        danger=Math.max(danger,clamp((1.46-shore(p))*.46));
        for(const rock of this.c.rocks) {
          const limit=rock.r+1.02;
          if(Math.abs(rock.x-p.x)>limit||Math.abs(rock.z-p.z)>limit)continue;
          danger=Math.max(danger,clamp(.65*(limit-dist(rock,p))));
        }
      }
      this.lift=smooth(this.lift,danger,danger>this.lift?9.1:2.45,dt);
      this.shift=smooth(this.shift,still?0:run.surge,3.7,dt);
      const h=mix(4.08+this.lift*4.38,14.47,this.high);
      cam.position.set(camX,h,camZ);
      const forward=mix(tall?3.69:3.19,2.945,this.high);
      look.set(run.x+forward*x,.288,run.z+forward*z);
      cam.fov=(tall?64:51)+this.shift*4.14-this.high*3;
      offsetY=tall?-.022:0;
      this.focus=Math.hypot(h,gap);
      this.blur=.047;
    }
    cam.lookAt(look);cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8]=-2*offsetX;
    cam.projectionMatrix.elements[9]=2*offsetY;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld(true);
    w.scene.fog.near=run?19:8;w.scene.fog.far=run?58:39;
    const sun=w.env.sun;
    const fx=run?.x??0,fz=run?.z??10;
    sun.position.set(fx-15.6,21.1,fz+10.4);
    sun.target.position.set(fx,0,fz);
    sun.target.updateMatrixWorld();
    w.env.update(t,cam);
  }
  update(t,dt) {
    const {w,run,ferry,log}=this;
    const still=w.options.reduced;
    this.camera(t,dt);
    w.weather.update(t,w.camera,w.mode,still,run);
    let face,air=.072,scale;
    if(run) {
      this.wake.mesh.visible=!still;
      const speed=clamp(run.speed/6,0,1.73);
      const moving=!still&&run.time>0;
      const yaw=Math.PI-run.h;
      ferry.place(run.x,run.z,yaw,.976);
      ferry.animate(t,moving?speed:.134,moving?run.rudder:0,moving?run.surge:0);
      ferry.body.rotation.z+=still?0:-.107*run.rudder*speed;
      face=yaw+.186*run.rudder;air=still?0:run.surge*.17;
      scale=1.012;
      if(moving)this.wake.update(run,t);
      const goal=run.free||run.done?null:run.goal;
      this.letter.set(goal,t,w.camera);
      this.future.set(goal?this.c.points[run.index+1]:null,t,w.camera);
      this.vial.set(!this.found&&!run.stowed?this.c.bottle:null,t,w.camera);
      const record=log.courses[this.c.id];
      const old=log.ghost&&!run.free&&!run.done?ghostAt(record.ghost,run.time):null;
      this.ghost.visible=!!old&&dist(old,run)>.893;
      if(this.ghost.visible){
        this.ghost.position.set(old.x,.056,old.z);
        this.ghost.rotation.y=Math.PI-old.h;
        this.ghost.scale.setScalar(.961);
      }
    }else {
      const yaw=-.633+Math.sin(t*.443)*.298+this.yawOffset;
      ferry.place(0,10.12,yaw,1.338);
      ferry.animate(t,.294);
      this.letter.root.visible=this.future.root.visible=this.vial.root.visible=false;
      this.ghost.visible=this.wake.mesh.visible=false;
      face=.358+Math.sin(t*.912)*.13;scale=1.478;
    }
    const courier=w.courier;
    ferry.carry(courier,scale);
    this.cheer=Math.max(0,this.cheer-dt*1.81);
    courier.pose(t,dt,{face,air,happy:still?0:clamp(this.cheer),menu:run?.05:.934,still});
    w.fx.update(t,dt);
    w.island.landmarks.tick(t,w.camera);
    w.keys.update(t,dt);
    w.env.mirror?.capture(w.renderer,w.camera);
    w.lens.present(w.scene,w.camera,this.focus,this.blur,.279,w.palette.night);
  }
  screen(p,h=0) {
    const pos=anchor.set(p.x,h,p.z).project(this.w.camera);
    return {x:(pos.x+1)*.5*this.w.w,y:(1-pos.y)*.5*this.w.h,visible:pos.z<1&&pos.z>-1};
  }
}
