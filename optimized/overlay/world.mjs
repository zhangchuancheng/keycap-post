import * as T from 'three';
import { Studio, group, TAU, mix, ease, smooth, clamp, gradientDisc } from './kit.mjs';

import { PALETTES, Lagoon } from './environment.mjs';
import { Festival, atDusk } from './festival.mjs';
import { Lens } from './lens.mjs';
import { Ferry } from './ferry.mjs';
import { Island } from './island.mjs';
import { Keybed } from './keyboard.mjs';
import { Beacon } from './beacon.mjs';
import { FlyingNotes } from './notes.mjs';
import { Weather } from './weather.mjs';
import { Tidepool } from './tidepool.mjs';
import { Courier, ticket, mailbox, Effects } from './actors.mjs';

import { TripAnimation } from './trip-animation.mjs';
import { PERCH } from './residents.mjs';
import { lensDepth } from './camera-book.mjs';
import { ClassPhoto } from './gathering.mjs';

const tmp=new T.Vector3();
export class World extends TripAnimation {
  constructor(canvas,options={},context=undefined) {
    super(canvas,options);
    this.renderer=new T.WebGLRenderer({canvas,context, antialias:true,alpha:false, powerPreference:'high-performance'});
    this.renderer.shadowMap.enabled=options.quality!=='low';
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.lens=new Lens(this.renderer);
    // Only the traveller, mail props and common print/particle textures cross
    // the channel. Per-island meshes still have a single, short-lived owner.
    this.shared=new Studio();
    this.camera=new T.PerspectiveCamera(32,1,.12,164);
    this.ray=new T.Raycaster();
    this.homeShot={tilt:.281,yaw:.541,height:7.56,ox:.239,oy:.071};
    this.resize();
  }
  resize() {
    const {clientWidth:w,clientHeight:h}=this.canvas;
    this.w=w||innerWidth; this.h=h||innerHeight;this.aspect=this.w/this.h;
    const ratio=this.options.quality==='low'?.85:this.options.quality==='normal'?1.1:1.8;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,ratio,Math.sqrt(4150000/(this.w*this.h))));
    this.renderer.setSize(this.w,this.h,false);
    this.lens.resize(this.options.quality==='high');
    this.camera.aspect=this.aspect;
    this.camera.updateProjectionMatrix();
  }
  finishChange() {
    if(!this.outgoing)return;
    for(const material of this.outgoing)material.dispose();
    this.outgoing=null;
  }
  make(c) {
    this.finishChange();
    if(this.studio)this.studio.dispose(this.outgoing=[]);
    this.scene=new T.Scene();
    // The mirror renders first. Wait for the main pass so even the sky and
    // water have acquired the shared programs. Tours, the desk and boats all
    // render this same scene with the main camera.
    if(this.outgoing)this.scene.onAfterRender=(_renderer,_scene,camera)=>{
      if(camera!==this.camera)return;
      this.finishChange();
      delete this.scene.onAfterRender;
    };
    const p=atDusk(PALETTES[c],this.options.lanterns);
    const studio=this.studio=new Studio();
    studio.shared=this.shared;
    this.palette=p;this.city=c;
    this.env=new Lagoon(studio,this.scene,p,this.options.quality);
    this.weather=new Weather(studio,this.scene,p,this.options.quality);
    this.pond=new Tidepool(studio,this.scene,p,this.options.quality==='low');
    this.root=group(this.scene);
    this.island=new Island(studio,this.root,p);
    this.festival=p.lanterns?new Festival(studio,this.root,p,this.options.quality):null;
    this.family=null;
    this.ferry=new Ferry(studio,this.scene,c);
    this.keys=new Keybed(studio,this.root,p);
    this.beacon=new Beacon(studio,this.root);
    this.notes=null;
    if(!this.courier){
      this.box=mailbox(this.shared,this.root);
      this.stamp=ticket(this.shared,this.root);
      this.stampShadow=gradientDisc(this.shared,this.root,'#994b18',.28);
      this.courier=new Courier(this.shared,this.root);
    }else{
      this.root.add(this.box,this.stamp,this.stampShadow,this.courier.root,this.courier.ground);
      this.courier.face=.24;
      this.courier.root.visible=this.courier.ground.visible=true;
    }
    this.fx=new Effects(studio,this.root);
  }
  dispose() {
    this.finishChange();
    this.studio?.dispose();
    this.shared.dispose();
    this.lens.dispose();
    this.renderer.dispose();
  }
  setStage(b,s,mode='play') {
    if(b.c!==this.city||!!this.options.lanterns!==!!this.palette?.lanterns)this.make(b.c);
    this.mode=mode;this.sailing=null;
    this.gaze=null;this.visit=null;
    if(this.family)this.family.root.visible=false;
    this.island.resident.root.visible=true;
    this.courier.lookX=this.courier.lookY=0;
    this.courier.root.quaternion.identity();
    this.pond.cancel();
    if(mode==='jam'&&!this.notes)this.notes=new FlyingNotes(this.studio,this.root);
    this.notes?.clear();
    this.island.landmarks.spectrum=null;
    this.b=b;
    this.s=s;
    this.flight=null;
    this.cheer=0;
    this.keys.light.waves.length=0;
    this.keys.home=mode==='home';
    this.keys.editing=mode==='design';
    this.keys.festive=this.keys.home||mode==='jam';
    this.keys.selected=null;
    this.keys.hover='';
    this.keys.setup(b,s);
    this.keys.release();
    if(mode==='jam')this.island.hideProps();
    else this.island.dress(this.keys,b,mode==='design');
    this.keys.update(this.t,0,true);
    this.fx.items=[];
    if(mode==='home') this.menu=1;
    if(mode==='design') this.menu=0;
    if(mode==='jam'){this.menu=0;this.rhythm=0;}
  }
  lookAt(t) {
    const p=this.palette, camera=this.camera, a=this.aspect;
    const m=ease(this.menu), thin=a<.94, photo=this.mode==='photo';
    const shot=this.homeShot;
    let tilt=mix(.944,thin?.445:shot.tilt,m);
    let yaw=mix(.003,thin?.319:shot.yaw,m);
    if (!this.options.reduced) yaw+=.022*m*Math.sin(t*.232);
    const phone=thin&&this.w<=620&&(this.h>=610||(this.h>=540&&this.aspect<=.65));
    const fit=Math.max((p.width+(thin?.79:2.825))/a,9.63);
    const portraitMenu=Math.max(11.64/a,14.76);
    const menuH=thin?portraitMenu:Math.max(shot.height,12.424/a);
    let fov=mix(32,36.5,m);
    const target=tmp.set(m*(thin?-1.09:-1.19),mix(.93,1.26,m),m*(thin?.04:.52));
    let yHeight=mix(fit,menuH,m);
    let ox=thin?0:shot.ox*m, oy=thin?mix(phone?-.082:.004,a>.664?.009:.026,m):mix(.004,shot.oy,m);
    if(this.visit?.group) {
      fov=28;tilt=.454;
      yaw=0;
      target.set(0,1.604,-.391);
      yHeight=Math.max(this.visit.print?4.242:5.16,(this.visit.print?6.112:6.806)/a);
      ox=0;oy=this.visit.print?.005:-.046;
    }else if(this.visit) {
      const v=ease(this.visit.enter);
      fov=mix(fov,29,v);
      tilt=mix(tilt,.215,v);
      yaw=mix(yaw,.063+.079*Math.sin(.456*t),v);
      target.x=mix(target.x,PERCH.x,v);target.y=mix(target.y,PERCH.y+.406,v);
      target.z=mix(target.z,PERCH.z,v);
      yHeight=mix(yHeight,Math.max(1.67,1.441/a),v);
      ox=mix(ox,0,v);oy=mix(oy,this.h<480?-.106:-.098,v);
    }
    if(photo) {
      tilt=this.orbit.pitch;yaw=this.orbit.yaw;
      const o=this.orbit;
      yHeight=(o.extent?Math.max(o.extent,o.span/a):fit+1.37)/o.zoom;
      target.set(o.x,o.y??.95,o.z);
      ox=oy=0;
    }
    if(this.mode==='jam') {
      yHeight=Math.max((p.width+(thin?.88:2.44))/a,this.h<540?13.9:12.47);
      oy=thin?-.112:-.122;
      if(this.keys.echo){
        oy=thin?-.012:-.045;
        yHeight=Math.max((p.width+(thin?.81:1.708))/a,this.h<520?11.703:10.882);
      }
      tilt=.981;
    }
    if(this.mode==='design') {
      const short=this.h<500;
      yHeight=Math.max((p.width+(thin?.94:2.36))/a,short?12.41:11.23);
      oy=thin?-.056:short?-.071:-.088;
      tilt=1.065;
    }
    if(this.sailing) {
      const v=this.sailing;
      tilt=.381+.063*Math.sin(v.fraction*Math.PI);
      yaw=.209+v.fraction*.367;
      yHeight=Math.max(3.93,4.85/a)+.546*Math.cos(v.fraction*TAU);
      target.set(v.x+.244,.83,v.z);
      ox=.031*(v.fraction-.5);oy=.038;
    }
    camera.fov=fov;
    const d=yHeight/(2*Math.tan(fov*Math.PI/360));
    const co=Math.cos(tilt);
    camera.position.set(Math.sin(yaw)*co*d,Math.sin(tilt)*d,Math.cos(yaw)*co*d).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=-2*ox;
    camera.projectionMatrix.elements[9]=2*oy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
    this.scene.fog.near=Math.max(d+5,18);this.scene.fog.far=this.scene.fog.near+36;
    this.env.update(t,camera);
    this.pitch=tilt;
    this.focusDist=d;
    const f=photo&&this.orbit.focus;
    if(f)this.focusDist=Math.max(.3,-tmp.set(f.x,f.y,f.z).applyMatrix4(camera.matrixWorldInverse).z);
  }
  watch(x,y) {
    if(this.mode!=='home'||this.options.reduced||x===undefined){
      this.gaze=null;return;
    }
    const rect=this.canvas.getBoundingClientRect();
    const x0=this.aspect<.94?.5:.5+this.homeShot.ox;
    const y0=this.aspect<.94?.447:.371;
    this.gaze={until:this.t+2.17,
      x:.148+.492*Math.tanh(((x-rect.left)/rect.width-x0)*2.493),
      y:.231*Math.tanh(((y-rect.top)/rect.height-y0)*3.18)};
  }
  updateBird(t,dt) {
    const bird=this.courier, at=this.keys.caps[this.photoFx?.free?'F':this.s.at], m=ease(this.menu);
    const gaze=this.mode==='home'&&this.gaze?.until>t?this.gaze:null;
    bird.lookX=this.options.reduced?0:smooth(bird.lookX,gaze?.x||0,6.95,dt);
    bird.lookY=this.options.reduced?0:smooth(bird.lookY,gaze?.y||0,7.3,dt);
    if(this.visit?.group){
      this.family??=new ClassPhoto(this.studio,this.root);
      this.island.resident.root.visible=false;
      this.family.place(this,t,dt);
      return;
    }
    if(this.mode==='jam'){
      const still=this.options.reduced;
      const beat=still?0:this.rhythm||0;
      const lift=.102*beat;
      bird.root.position.set(-5.456,1.114+lift,.415);
      bird.root.scale.setScalar(1.24);
      bird.pose(t,dt,{air:.136*beat,lift,face:.473,menu:.41,happy:.82*beat,still});
      this.rhythm=Math.max(0,beat-dt*2.81);
      return;
    }
    let x=at.x+.115, y=at.y, z=at.z-.082, air=0, lift=0, angle=.03, glide=0;
    let size=mix(.873,this.aspect<.94?3.16:2.635,m);
    if (m) {
      const home=this.keys.caps['F'];
      x=mix(x,home.x,m);
      y=mix(y,home.y+.012,m);
      z=mix(z,home.z,m);
      angle= .398;
    }
    if (this.flight) {
      const f=this.flight, k=this.keys.caps[f.step.k], end=this.keys.caps[f.step.s.at];
      const first=f.progress<=f.d||!f.ride;
      const origin=first?at:k, target=first?k:end;
      const a=clamp(first?f.progress/f.d:(f.progress-f.d)/f.ride);
      if (!first&&!f.touch) {
        f.touch=true; this.keys.punch(k.k);
      }
      const hop=first||f.step.ride==='wind';
      const r=hop?a:(a<.5?0:1);
      x=mix(origin.x,target.x,r)+.115;z=mix(origin.z,target.z,r)-.082;
      y=mix(origin.y,target.y,r);
      if (!this.options.reduced) {
        if (hop) {
          air=4*a*(1-a);
          glide=f.step.fly||!first?air:0;
          lift=air*(.519+.411*glide);
        } else {
          size*=1-Math.sin(a*Math.PI);
          lift=.18*Math.sin(a*Math.PI);
        }
      }
      angle=Math.atan2(target.x-origin.x,target.z-origin.z);
    }
    const happy=this.mode==='done'?1:this.cheer;
    if(happy&&!this.options.reduced) lift+=.19*Math.max(0,Math.sin(t*8));
    bird.root.position.set(x,y+lift+.008,z);
    bird.root.scale.setScalar(size);
    const portrait=this.mode==='photo'&&this.photoFx;
    if(portrait)bird.face=angle=this.orbit.yaw;
    bird.pose(t,dt,{air,lift,face:angle,menu:portrait?clamp((.821-this.pitch)*1.55):m,
      land:this.land,happy,glide,still:this.options.reduced,portrait});
  }
  update(dt) {
    if (!this.scene) return;
    if(this.photoFx?.hold)dt=0;
    if (!this.options.reduced) this.t+=dt;
    const t=this.t;
    if(this.festival)this.festival.root.visible=!(this.coast||this.desk||this.sailing);
    if(this.coast)return this.coast.update(t,dt);
    if(this.desk)return this.desk.update(t,dt);
    this.advance(dt);
    this.lookAt(t);
    if(this.festival?.root.visible)this.festival.update(t,this.camera,this.visit);
    this.weather.update(t,this.camera,this.visit?.group?'group':this.mode,this.options.reduced);
    this.pond.update(t,dt,this.options.reduced,false);
    this.keys.light.motion=!this.options.reduced;
    this.keys.update(t,dt);
    this.beacon.update(this.keys,t,this.mode==='play'&&!this.flight);
    this.notes?.update(dt);
    this.island.space.position.y=smooth(this.island.space.position.y,.919-(this.spaceDown?.153:0),32,dt);
    const play=this.mode!=='home'&&this.mode!=='jam'&&!this.sailing&&!this.photoFx?.free&&
      (!this.photoFx||[0,5].includes(this.photoFx.index));
    const slot=this.keys.caps[this.b.mail[this.s.next]];
    this.box.visible=play&&!!slot;
    if (slot) {
      this.box.position.set(slot.x+.141,slot.y+.024,slot.z-.113);
      this.box.rotation.y=-.217+.106*Math.sin(t*2.47);
      this.box.scale.setScalar(.926);
    }
    const token=this.keys.caps[this.b.stamp];
    this.stamp.visible=this.stampShadow.visible=play&&!this.s.stamp;
    this.stamp.position.set(token.x+.117,token.y+.395+.042*Math.sin(t*3),token.z-.102);
    this.stamp.rotation.set(-this.pitch*.72,.31*Math.sin(t*2.54),.171+.095*Math.sin(t*2.1));
    this.stampShadow.position.set(token.x+.111,token.y+.012,token.z-.123);
    this.stampShadow.scale.set(.526,.419,.451);
    this.island.landmarks.tick(t,this.camera,!!this.visit||this.mode==='photo');
    this.island.resident.tick(t,this.visit,this.options.reduced);
    if (this.sailing) {
      this.ferry.place(this.sailing.x,this.sailing.z,1.642-.083*Math.cos(this.sailing.fraction*5),1.18);
      this.ferry.animate(t,1.26);
    } else this.ferry.cruise(t,this.menu,this.aspect);
    this.courier.root.visible=![2,3,4].includes(this.photoFx?.index);
    this.courier.ground.visible=!this.sailing&&this.courier.root.visible;
    if (this.sailing) {
      const bird=this.courier;
      this.ferry.carry(bird,1.081);
      bird.pose(t,dt,{face:.693,menu:.97,air:.098});
    } else this.updateBird(t,dt);
    this.fx.update(t,dt);
    this.draw();
  }
  draw() {
    if(this.visit?.group){
      this.env.mirror?.capture(this.renderer,this.camera);
      this.lens.present(this.scene,this.camera,this.focusDist+.58,.976,.018,this.palette.night,.89);
      return;
    }
    const aperture=this.mode==='photo'&&this.photoFx?lensDepth(this.focusDist,this.photoFx.glass):null;
    const blur=this.visit?1.214:this.sailing?1.121:aperture?.blur??this.menu*.718;
    const focus=this.focusDist-(aperture?(this.orbit.focus?0:.118):.23);
    this.env.mirror?.capture(this.renderer,this.camera);
    this.lens.present(this.scene,this.camera,focus,blur,aperture?.near??(this.mode==='home'?.061:.37),this.palette.night,aperture?.scale);
  }
  focusAt(px,py) {
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera({x:2*(px-rect.left)/rect.width-1,y:1-2*(py-rect.top)/rect.height},this.camera);
    const hit=this.ray.intersectObjects([this.root,this.ferry.body,this.env.surface],true).find(({object})=>{
      if(object.material?.depthWrite===false||object.material?.visible===false)return false;
      for(let node=object;node;node=node.parent)if(!node.visible)return false;
      return true;
    });
    if(!hit)return false;
    const {x,y,z}=hit.point;
    this.orbit.focus={x,y,z};
    return true;
  }
  feed(px,py,onBite) {
    if(this.options.reduced)return false;
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera({x:2*(px-rect.left)/rect.width-1,y:1-2*(py-rect.top)/rect.height},this.camera);
    const point=this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),tmp);
    if(!point)return false;
    return this.pond.feed(point.x,point.z,onBite);
  }
  pick(px,py) {
    const rect=this.canvas.getBoundingClientRect();
    this.ray.setFromCamera({x:2*(px-rect.left)/rect.width-1,y:1-2*(py-rect.top)/rect.height},this.camera);
    if(this.mode==='design'){
      const k=this.keys.hit(this.ray);
      if(k)return k;
      return this.ray.intersectObject(this.island.space,true).length?'space':'';
    }
    if (this.box.visible&&this.ray.intersectObject(this.box,true).length)return this.b.mail[this.s.next];
    if (this.stamp.visible&&this.ray.intersectObject(this.stamp,true).length)return this.b.stamp;
    if (this.mode==='home'&&this.ray.intersectObject(this.courier.root,true).length)return 'bird';
    if(this.mode==='home'&&this.ray.intersectObject(this.island.resident.root,true).length)return 'neighbor';
    const hit=this.keys.hit(this.ray);
    if(hit)return hit;
    if (this.ray.intersectObject(this.island.space,true).length)return 'space';
    if (this.mode==='home'&&this.ray.intersectObject(this.ferry.body,true).length)return 'ferry';
    const test=this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-1.26),tmp);
    if(test) {
      if (Math.abs(test.x+5.73)<.464&&Math.abs(test.z+1.5)<.465)return 'stamp';
      if (Math.abs(test.x-5.48)<.686&&Math.abs(test.z+1.5)<.466)return 'radio';
    }
    return '';
  }
  atScreen(k,y=0) {
    const a=this.keys.caps[k];
    const p=tmp.set(a.x,a.y+y,a.z).applyMatrix4(this.root.matrixWorld).project(this.camera);
    return {x:this.w*(p.x+1)*.5,y:this.h*(1-p.y)*.5};
  }
}
