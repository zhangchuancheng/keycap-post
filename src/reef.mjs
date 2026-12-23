import * as T from 'three';
import { TAU, HALF, seeded, group, blend, clamp, mix, gradientDisc } from './kit.mjs';
import { SEA_RADIUS } from './navigation.mjs';
import { orchard, cabin, banner, lighthouse, envelope, hedge, parcel } from './architecture.mjs';

const milk='#fffbed',red='#ed4935',honey='#ffbd32',green='#1adfac';
const sand=['#ffda98','#ffceb9','#ffd490','#8091ae','#f0ce9e','#ecab81','#6278a2','#e7f5ff'];

function palmAt(g,p,x,y,z,s) {
  orchard(g,p,x,y,z,s,['palm','crown','palm','pine','crown','palm','pine','pine'][p.i]);
}
function rocksAt(b,p,rng,r) {
  const g=b.at(r.x,0,r.z,0,r.turn,0,r.r);
  const beach=sand[p.i], dark=blend(p.dark,p.flower||p.reef,.21);
  g.cyl(p.foam,0,.004,0,1.087,.024,1.067,18);
  g.cyl(beach,0,.067,0,1.03,.123,.933,16);
  const village=r.r>1.33;
  if(village){
    g.cyl(p.leaf,0,.163,-.044,.867,.086,.805,14);
    g.cyl(p.tree,.019,.196,-.057,.655,.056,.579,13);
    if(r.shape===0)lighthouse(g,p,-.161,.225,-.035,.496);
    if(r.shape===1||r.shape===2){
      cabin(g,p,-.246,.202,-.255,.916,-.24,r.shape);
      banner(g,.238,.202,.159,.789,red);
    }
    if(r.shape===3) {
      for(let j=0;j<3;j++)palmAt(g,p,-.416+.386*j,.204,-.219+.086*j,.84+.411*rng());
    }
    if(r.shape===4){
      cabin(g,p,.259,.201,-.369,.59,.454,1);
      parcel(g,-.219,.258,.211,.412,.319,p.roof);
      parcel(g,.09,.211,.231,.252,-.131);
    }
    if(r.shape!==3)palmAt(g,p,.467,.211,-.179,.813+.389*rng());
    hedge(g,p,-.382,.213,.217,.772);
    if(r.shape%2===0) {
      for(let i=0;i<5;i++)g.box('#c6864e',-.05,.156,.69+.128*i,.411,.072,.114);
      for(const x of [-.237,.137])for(const z of [.73,1.186])g.cyl(p.dark,x,.113,z,.026,.224,.026,7);
    }
  }else{
    for(let i=0;i<5;i++){
      const a=i*TAU/5,scale=.214+rng()*.237;
      const q=g.at(.412*Math.sin(a),.113,.403*Math.cos(a),.18*rng(),rng(),.357*rng());
      q.cyl(blend(dark,p.horizon,rng()*.17),0,.226,0,scale,.524+rng()*.27,scale*.534,6);
      if(p.i===7)q.ball(milk,0,.513,0,scale*.68,.115,scale*.635);
    }
    if(r.shape%2===0)banner(g,0,.309,0,1.145,honey);
    else palmAt(g,p,.12,.318,.052,.923);
  }
  for(let j=0;j<6;j++){
    const a=j*TAU/6;
    const s=.056+rng()*.078;
    g.ball(j%2?p.dark:p.rim,Math.cos(a)*.866,.14,Math.sin(a)*.866,s,s*.769,s*.77,0,rng(),0,7);
  }
}

function buoy(g,x,z,size,k) {
  const b=g.at(x,.011,z,0,k,0,size);
  b.cyl('#34455a',0,.074,0,.299,.177,.286,14);
  b.cyl(red,0,.204,0,.257,.209,.132,12);
  b.cyl(milk,0,.316,0,.14,.112,.113,12);
  b.cyl(red,0,.484,0,.088,.235,.074,10);
  b.ball('#ffd67b',0,.641,0,.105,.119,.105,0,0,0,9,'light');
}
function horizonFlags(b,p) {
  for(let i=0;i<54;i++){
    const a=i*TAU/54,r=SEA_RADIUS+.692;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    buoy(b,x,z,.798,i);
    if(i%6===0)banner(b,x,.421,z,1.418,i%12?p.roof:honey,a);
  }
}

export function seascape(w,course) {
  const {palette:p,studio,scene}=w;
  const b=studio.shape(scene),r=seeded(7201+course.id);
  for(const obj of course.rocks)rocksAt(b,p,r,obj);
  horizonFlags(b,p);
  const coast=b.seal();
  w.env.back.scale.set(1.62,1.17,1.62);
  w.env.surface.material.uniforms.racing.value=1;
  const cam=w.env.sun.shadow.camera;
  Object.assign(cam,{left:-15,right:15,top:15,bottom:-15,near:.31,far:65});
  cam.updateProjectionMatrix();
  scene.add(w.env.sun.target);
  return coast;
}

export class Marker {
  constructor(studio,parent,p,kind='mail') {
    const root=this.root=group(parent);
    this.kind=kind;
    const bottle=kind==='bottle',next=kind==='next';
    const paint=bottle?green:next?'#dffbff':honey;
    const pad=studio.shape(root);
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      const q=pad.at(Math.sin(a)*1.457,.057,Math.cos(a)*1.457,0,a);
      q.round(i%2?milk:paint,0,.013,0,.606,.138,.191,.28);
      if(!next&&i%3===0){
        q.box('#464860',0,.106,0,.065,.156,.079);
        q.glow(paint,0,.195,0,.112,.059,.11);
      }
    }
    pad.ring(milk,0,.019,0,1.287,.019,HALF,0,0,48,'light');
    this.pad=pad.seal(false);
    const g=studio.shape(root);
    if(bottle) {
      const vessel=g.at(0,0,0,0,.213,-.32);
      vessel.cyl('#08546a',0,-.432,0,.286,.132,.307,20);
      vessel.cyl('#25bdad',0,-.046,0,.307,.672,.307,20);
      vessel.cyl('#62f4be',0,.368,0,.309,.181,.139,20);
      vessel.cyl('#1fba9e',0,.514,0,.132,.196,.128,20);
      vessel.cyl('#a1ffe6',0,.631,0,.162,.108,.167,20);
      vessel.cyl('#b36e3e',0,.707,0,.109,.149,.127,12);
      vessel.cyl('#f7d89b',0,.78,0,.136,.034,.134,12);
      vessel.rod(milk,-.176,-.22,.247,-.176,.211,.247,.018);
      vessel.box(milk,.016,-.083,.3,.47,.33,.031);
      envelope(vessel,.013,-.082,.339,.42,milk,red);
      vessel.ring(red,0,.459,0,.157,.031,HALF);
      for(const side of [-1,1])vessel.box(red,.189,.425,.094*side,.162,.056,.051,0,-side*.54,-.419);
    }else{
      g.round(next?p.dark:'#bb4b28',0,0,-.058,1.376,.949,.082,.108);
      envelope(g,0,0,0,1.287,milk,next?'#51bcca':red);
      g.cyl(honey,0,-.095,.078,.141,.074,.143,18,HALF);
      g.ball(red,0,-.093,.124,.091,.091,.029);
      for(const s of [-1,1]) {
        g.rod('#e9a559',s*.6,-.382,.064,0,-.065,.065,.019);
        for(let j=0;j<2;j++)g.round(j?milk:honey,s*(.84-.066*j),.116-.174*j,0,.318-.076*j,.122,.086,.305,0,0,s*.125);
      }
    }
    this.item=g.seal();
    const hue=bottle?'#2affc4':next?'#dcfeff':'#ffdf55';
    this.glow=gradientDisc(studio,root,hue,next?.23:.64);
    this.glow.position.set(0,.023,0);
    this.glow.scale.setScalar(3.62);
    if(next){
      root.scale.setScalar(.628);
      return;
    }
    const grp=studio.shape(root);
    for(const side of [-1,1]){
      grp.rod(hue,0,0,0,side*.28,.278,0,.082);
      grp.rod(milk,0,.246,0,side*.25,.517,0,.056);
    }
    this.tip=grp.seal(false);
    const glowMat=studio.own(new T.MeshBasicMaterial({color:hue,transparent:true,opacity:.135,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
    const col=studio.own(new T.CylinderGeometry(.42,1.12,3.52,20,1,true));
    this.pillar=new T.Mesh(col,glowMat);
    this.pillar.position.y=1.81;
    root.add(this.pillar);
    if(bottle)root.scale.setScalar(.801);
  }
  set(pos,t,camera){
    this.root.visible=!!pos;
    if(!pos)return;
    this.root.position.set(pos.x,0,pos.z);
    const wave=Math.sin(t*3.7);
    this.item.position.y=1.182+.114*wave;
    this.item.quaternion.copy(camera.quaternion);
    this.item.rotateZ(Math.sin(t*2.43)*.094);
    this.pad.rotation.y=t*.42;
    if(this.tip) {
      this.tip.position.y=2.06+.168*wave;
      this.tip.quaternion.copy(camera.quaternion);
      this.pillar.material.opacity=.087+.039*wave;
    }
  }
}

export class Wake {
  constructor(studio,scene) {
    // Two ribbons follow the true previous path of the stern. Older samples
    // spread laterally, so turning leaves a curve in the foam.
    this.count=44;
    this.interval=.032;
    this.points=[];this.last=-1;
    const geo=studio.own(new T.BufferGeometry());
    const pos=new Float32Array(this.count*4*3);
    const tint=new Float32Array(this.count*4*4);
    this.pos=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
    this.tint=new T.BufferAttribute(tint,4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',this.pos);geo.setAttribute('color',this.tint);
    const idx=[];
    for(let i=1;i<this.count;i++)for(let j=0;j<2;j++){
      const n=4*i+2*j;
      idx.push(n-4,n-3,n,n-3,n+1,n);
    }
    geo.setIndex(idx);geo.setDrawRange(0,0);
    this.geo=geo;
    const paint=studio.own(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}));
    const mesh=new T.Mesh(geo,paint);
    mesh.frustumCulled=false;
    this.mesh=mesh;
    scene.add(mesh);
  }
  clear(){this.points.length=0;this.last=-1;this.geo.setDrawRange(0,0);}
  update(run,t) {
    if(run.time-this.last>this.interval){
      this.last=run.time;
      const c=Math.cos(run.h),s=Math.sin(run.h);
      this.points.unshift({c,s,age:run.time,x:run.x-.626*s,z:run.z+.626*c,speed:run.speed,surge:run.surge});
      this.points.length=Math.min(this.points.length,this.count);
    }
    const trail=this.points;
    for(let i=0;i<trail.length;i++){
      const p=trail[i],age=clamp((run.time-p.age)/(this.count*this.interval));
      for(let lane=0;lane<2;lane++){
        const sign=lane?1:-1;
        const wave=.066*Math.sin(i*.66+3*t+sign);
        const offset=.397+Math.pow(age,.73)*(1.42+.781*p.surge)+wave;
        const alpha=clamp(p.speed*.24)*(.729+.267*p.surge)*(1-age)**2;
        for(let edge=0;edge<2;edge++){
          const radius=sign*(offset+(edge?.064:-.094)*(1+.68*p.surge+age*2.51));
          const n=i*4+lane*2+edge;
          this.pos.setXYZ(n,p.x+radius*p.c,.036,p.z+radius*p.s);
          this.tint.setXYZW(n,mix(.85,.21,p.surge),.983,1,alpha*(edge?1:.19));
        }
      }
    }
    this.geo.setDrawRange(0,Math.max(0,trail.length-1)*12);
    this.pos.needsUpdate=this.tint.needsUpdate=true;
  }
}
