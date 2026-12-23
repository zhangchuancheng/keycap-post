import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Studio } from '../src/kit.mjs';
import { RESIDENTS } from '../src/residents.mjs';
import { Resident } from '../src/figurines.mjs';
import { recordVisit, visited } from '../src/visit.mjs';
import { caseMould, lightRail } from '../src/hardware.mjs';
import { PALETTES } from '../src/environment.mjs';
import { CITIES } from '../src/routes.mjs';
import { newBook,restoreBook } from '../src/trip.mjs';
import { ridgeSampler } from '../src/horizon.mjs';
import { AudioPost } from '../src/sound.mjs';

test('All eight resident sculptures have real lit surfaces and grounded meshes',()=>{
  assert.equal(RESIDENTS.length,CITIES.length);
  for(const [i,person]of RESIDENTS.entries()){
    const s=new Studio(),base=new T.Group();
    // Only the geometry is needed in Node. The browser checks the canvas shadow and actual colours.
    s.blurMap=s.own(new T.Texture());
    const n=new Resident(s,base,i);
    let count=0;
    n.tick(2.123,{enter:1,pulse:.396},false);
    base.updateMatrixWorld();
    const feet=new T.Box3().setFromObject(n.body,true);
    assert.ok(Math.abs(feet.min.y-.919)<.008);
    n.root.traverse(mesh=>{
      if(mesh.isMesh){
        assert.ok(mesh.material.isMaterial);
        if(mesh.material===s.down)count++;
        mesh.geometry.computeBoundingBox();
        assert.ok(Number.isFinite(mesh.geometry.boundingBox.max.length()));
        assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
      }
    });
    assert.ok(count>0,person.kind);
    assert.equal(person.speech.length,3);
    s.dispose();assert.equal(s.owned.size,0);
  }
  const draft=new Studio();
  const batch=draft.shape(null).coat('missing').box('#ffffff',0,0,0,1,1,1);
  assert.throws(()=>batch.seal(),/Unregistered model finish/);draft.dispose();
});

test('The case light strips stay on each straight edge with strictly positive dimensions',()=>{
  const distinct=new Set();
  for(const p of PALETTES) {
    const s=new Studio(),base=new T.Group(),b=s.shape(base);
    caseMould(b,p);b.seal();
    const rails=lightRail(p);
    distinct.add(rails.filter(v=>!v.yaw).length);
    for(const {x,y,z,w,h,yaw} of rails) {
      assert.ok(y-h*.5>.268&&y+h*.5<.572);
      assert.ok(w>0&&h>0);
      if(yaw)assert.ok(Math.abs(x)>p.width/2&&Math.abs(z)+w/2<p.depth/2);
      else assert.ok(z>p.depth/2&&Math.abs(x)+w/2<p.width/2);
    }
    s.dispose();
  }
  assert.equal(distinct.size,8);
});

test('Tree placement follows triangles on the slope rather than its bounding box',()=>{
  const terrain=new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute([-1,0,0, 0,1,1, 1,0,0],3));
  terrain.setIndex([0,1,2]);
  const height=ridgeSampler(terrain);
  for(const z of [.1,.2,.493,.8,.921]) assert.ok(Math.abs(height(0,z)-z)<1e-5);
  assert.equal(height(1.23,2.7),0);
  terrain.dispose();
});

test('Changing home scenery and listening to the neighbours is independent of delivery progress',()=>{
  for(const bad of ['1',NaN,Infinity,{},null,1.23,-1,8]) {
    const b=newBook();b.options.scenery=bad;
    assert.equal(restoreBook(b).options.scenery,0);
  }
  const book=newBook();book.position='G';book.options.scenery=7;
  for(let i=0;i<8;i++){
    recordVisit(book,i);recordVisit(book,i);assert.equal(visited(book),i+1);
    const loaded=restoreBook(JSON.parse(JSON.stringify(book)),true);
    assert.equal(visited(loaded),i+1);
    assert.equal(loaded.position,'G');assert.equal(loaded.options.scenery,7);
  }
  for(const bad of [-1,256,2.5,'255',{},null]) {
    book.extras.visits=bad;assert.equal(visited(restoreBook(book)),0);
  }
});

test('A greeting has eight motifs including a five-hit drum phrase, and respects mute',()=>{
  const a=new AudioPost({sound:true}),notes=[];
  a.ctx={currentTime:1.5};a.tone=(...args)=>notes.push(args);
  for(let i=0;i<8;i++) {
    a.arrive(i);
    for(let line=0;line<3;line++) {
      notes.length=0;a.greet(i,line);assert.ok(notes.length>0);
      if(i===5&&line===1)assert.equal(new Set(notes.map(v=>v[1])).size,5);
      assert.ok(notes.every(([pitch,when,duration])=>pitch>0&&when>=1.5&&duration>0));
    }
  }
  notes.length=0;a.options.sound=false;
  a.greet(5,1);assert.equal(notes.length,0);
});
