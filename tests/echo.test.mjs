import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/random.mjs';
import { KEYS } from '../src/board.mjs';
import { EchoRound, ROUNDS, phrase, bestOnEachIsland } from '../src/echo-round.mjs';
import { VOICES,renderKey,selectVoice } from '../src/key-voices.mjs';
import { newBook,restoreBook } from '../src/trip.mjs';
import { sequence,duration,travel } from '../src/tour.mjs';
import { PALETTES } from '../src/environment.mjs';

test('A thousand relay phrases grow from the home row and avoid immediate repeats',()=>{
  const all=new Set(),starts=new Set();
  for(let seed=0;seed<1000;seed++){
    const p=phrase(seeded(seed));
    assert.equal(p.length,10);
    assert.match(p.slice(0,3),/^[ASDFGHJKL]{3}$/);
    starts.add(p[0]);
    for(let j=0;j<10;j++){
      assert.ok(!p.slice(Math.max(0,j-3),j).includes(p[j]));
      all.add(p[j]);
    }
  }
  assert.equal(all.size,KEYS.length);assert.equal(starts.size,9);
});
function demonstrate(r,dt=.055){
  let time=0,seen='',rest=0;
  while(r.mode==='show'&&time<20){
    assert.equal(r.press('Z'),false);
    const note=r.tick(dt);
    if(note?.kind==='cue')seen+=note.k;
    if(note?.kind==='rest')rest++;
    time+=dt;
  }
  assert.equal(rest,r.target.length);
  assert.equal(seen,r.target);
  assert.equal(r.mode,'input');
  return time;
}
test('Every cue is shown exactly once across frame rates and long pauses do not lose an answer',()=>{
  for(const fps of [12,30,60,120]){
    const r=new EchoRound();
    assert.equal(r.score,0);
    r.start(seeded(1));
    for(let i=1;i<=ROUNDS;i++){
      if(i>1)r.next();
      assert.equal(r.score,i-1);
      demonstrate(r,1/fps);
      assert.equal(r.press('space'),false);
      for(const k of r.target) {
        r.tick(300);
        assert.equal(r.press(k),true);
      }
      assert.equal(r.mode,i===ROUNDS?'win':'pass');
      assert.equal(r.score,i);
      assert.equal(r.correct,r.target.length);
      assert.equal(r.press('W'),false);
    }
    r.next();assert.equal(r.round,1);assert.equal(r.score,0);
    r.reset();assert.equal(r.mode,'free');assert.equal(r.pattern,'');
  }
});
test('Retry preserves the target, slows it down, and clears a wrong key',()=>{
  const r=new EchoRound();r.start(seeded(50));
  const p=r.target;
  const normal=demonstrate(r);
  r.press(p[0]);r.press('Z');
  assert.equal(r.mode,'miss');assert.equal(r.correct,1);assert.equal(r.score,0);
  r.next();assert.equal(r.answer,'');assert.equal(r.target,p);
  assert.ok(demonstrate(r)>normal);
  r.next();assert.equal(r.mode,'show');assert.equal(r.target,p);
});
test('All eight sound models have bounded peaks and distinct key, space and return samples',()=>{
  assert.equal(VOICES.length,8);
  const fingerprints=new Set();
  for(const i of VOICES.keys()){
    const peak=a=>a.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
    for(const space of [false,true]){
      const down=renderKey(i,false,space),up=renderKey(i,true,space);
      assert.ok(peak(down)<.65&&peak(down)>.34);
      assert.ok(peak(up)<peak(down)*.52);
      for(const a of [down,up]){
        assert.equal(Math.abs(a[0]),0);
        assert.equal(Math.abs(a.at(-1)),0);
        assert.ok(a.every(Number.isFinite));
        assert.ok(peak(a.slice(-128))<.01);
        fingerprints.add(a.slice(475,500).join(','));
      }
    }
  }
  assert.equal(fingerprints.size,32);
});
test('Only the best round per island is persisted, with bad values discarded',()=>{
  const b=newBook();b.options.voice=4;
  b.extras.echo=[0,3,8,4,7,8,3,7];
  assert.deepEqual(restoreBook(b),b);
  assert.equal(selectVoice(b.options.voice,2),4);
  assert.equal(selectVoice(-2,2),-2);
  assert.equal(selectVoice(-1,2),2);
  assert.equal(selectVoice('4',2),2);
  b.extras.echo=[-1,null,2.3,'7',8,14,5,3,45];
  b.options.voice=8;
  const fixed=restoreBook(b);
  assert.deepEqual(fixed.extras.echo,[0,0,0,0,8,0,5,3]);
  assert.deepEqual(bestOnEachIsland('oops'),Array(8).fill(0));
  assert.equal(fixed.options.voice,-1);
  delete b.extras.echo;delete b.options.voice;
  assert.deepEqual(restoreBook(b),newBook());
});
test('The island tour stays inside valid camera poses at the aspect and quality limits',()=>{
  for(const [city,palette] of PALETTES.entries()){
    const shots=sequence(city);assert.equal(new Set(shots).size,4);
    for(const index of shots)for(const flat of [false,true]){
      const w={city,palette,flat,t:21.34,options:{reduced:false},photoFx:{free:true},
        keys:{caps:{F:{x:1,y:.951,z:.54,py:.56}}}};
      assert.ok(duration(city,index)>4);
      for(let i=0;i<=40;i++){
        const o=travel(w,index,i/40);
        assert.ok(o.zoom>.89&&o.zoom<1.21);
        assert.ok(Object.values(o).every(Number.isFinite));
      }
      w.options.reduced=true;
      assert.deepEqual(travel(w,index,0),travel(w,index,1));
    }
  }
});
