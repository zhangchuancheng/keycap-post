import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PALETTES } from '../src/environment.mjs';
import { angles,glass,defaultOrbit,viewOf,printSize,localDay,lensDepth,lensScale,pan,clearFocus } from '../src/camera-book.mjs';
import { FLEET,boatPhase } from '../src/ferry.mjs';
import { cladding } from '../src/paintshop.mjs';
import { Studio } from '../src/kit.mjs';

test('A photograph retains its crop across phone, desktop, square and ultrawide displays',()=>{
  for(const [w,h]of [[320,568],[390,844],[568,320],[1001,1001],[1280,720],[1920,1080],[2559,1291],[7680,4320],[5120,1440]]){
    const [a,b]=printSize(w,h);
    assert.ok(Math.abs(a*h-b*w)<Math.max(w,h));
    assert.ok(a*b<4154000);
    assert.ok(Math.max(a,b)<=3200);
    assert.ok(Math.max(a,b)>=2036);
  }
  assert.deepEqual(printSize(1280,720),[2048,1152]);
  assert.deepEqual(printSize(720,1280),[1152,2048]);
  assert.equal(localDay(new Date(2028,1,29,0,0,0)),'2028.02.29');
});

test('Every camera preset has a finite target on all eight islands in both styles',()=>{
  for(const [city,palette]of PALETTES.entries())for(const flat of [false,true]){
    const w={city,palette,flat,s:{at:'F'},keys:{caps:{F:{x:.6,y:1.1,z:.4,py:.515}}}};
    for(let i=0;i<angles.length;i++){
      const o=viewOf(i,w);
      if(i===0)assert.deepEqual(o,defaultOrbit());
      else assert.ok(o.extent>0&&o.span>0);
      assert.equal(o.zoom,1);assert.ok(Object.values(o).every(Number.isFinite));
      assert.ok(lensScale(o,-10)>0);
      assert.ok(lensScale(o,100)<=6);
      const saved=[o.x,o.z];
      pan(o,9,-2,1024,768);
      pan(o,-9,2,1024,768);
      assert.ok(Math.hypot(saved[0]-o.x,saved[1]-o.z)<1e-9);
      pan(o,600000,-600000,390,860);
      assert.ok(Math.abs(o.x)<=7&&Math.abs(o.z)<=4.4);
    }
  }
});

test('Manual focus releases cleanly and macro mode has stronger foreground blur',()=>{
  const o={...defaultOrbit(),focus:{x:3,y:0,z:1}};
  clearFocus(o);assert.deepEqual(o,defaultOrbit());
  const [normal,macro,off]=glass.map((_,i)=>lensDepth(5,i));
  assert.ok(macro.blur>normal.blur&&macro.near>normal.near&&macro.scale>normal.scale);
  assert.equal(off.blur,0);
});

test('Mouse wheel speed integrates independently of frame rate and pauses without a jump',()=>{
  const run=hz=>Array.from({length:hz*10}).reduce(a=>boatPhase(1/hz,1.72,a),0);
  const phase=run(30);
  for(const rate of [60,120,144])assert.ok(Math.abs(run(rate)-phase)<1e-9);
  assert.equal(boatPhase(-4,1.72,phase),phase);
  assert.equal(boatPhase(8,2,phase),boatPhase(.125,2,phase));
  assert.equal(FLEET.length,8);
});

test('Boat livery maps the fore and aft edges without flipping the side numbers',()=>{
  const s=new Studio(),base=new T.Group(),mat=s.own(new T.MeshBasicMaterial());
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-.6,0,1.08,.6,0,-1.08,0,.12,0],3));
  const mesh=cladding(s,base,g,mat);
  assert.equal(mesh.parent,base);
  const u=g.attributes.uv;
  for(const i of [0,1,.5]) {
    const index=i===.5?2:i;
    assert.ok(Math.abs(u.getX(index)-i)<1e-6&&Math.abs(u.getY(index)-i)<1e-6);
  }
  s.dispose();
});
