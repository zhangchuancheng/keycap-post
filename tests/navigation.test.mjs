import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, Crossing, angle, bearing, dist, segmentDistance, shore, HULL, SEA_RADIUS,
  markResult, logbook, ghostAt, medal, timeText, REPLAY_HZ } from '../src/navigation.mjs';
import { newBook, restoreBook } from '../src/trip.mjs';

function pilot(run) {
  const aim=bearing(run,run.goal);
  const headway=Math.abs(angle(aim-run.h));
  return {throttle:1,boost:run.charge>.01&&headway<.14,aim};
}
for(const c of COURSES)test(c.name+' · all letters are reachable in sequence without a collision',()=>{
  const run=new Crossing(c);
  for(const [j,stop] of c.points.entries()){
    assert.ok(shore(stop)>2.33);
    assert.ok(Math.hypot(stop.x,stop.z)<SEA_RADIUS-.61);
    const approach=j?c.points[j-1]:c.start;
    for(const rock of c.rocks)assert.ok(segmentDistance(rock,approach,stop)>rock.r+HULL+1.49);
  }
  for(const rock of c.rocks)assert.ok(dist(rock,c.bottle)>rock.r+2.63);
  let minCharge=1;
  const track=[];
  while(!run.done&&run.time<c.gold){
    run.update(1/60,pilot(run));
    minCharge=Math.min(minCharge,run.charge);
    if(run.steps%(120/REPLAY_HZ)===0)track.push([run.time,run.x,run.z]);
    assert.ok(shore(run)>=HULL-.001);
  }
  assert.ok(run.done);
  assert.equal(run.index,c.points.length);
  assert.equal(run.bumps,0);
  assert.ok(minCharge<.83);
  assert.equal(run.events.filter(e=>e==='mail').length,c.points.length-1);
  assert.equal(run.events.at(-1),'finish');
  const book=logbook();
  assert.ok(markResult(book,run));
  assert.ok(!markResult(book,run));
  const saved=logbook(JSON.parse(JSON.stringify(book)));
  assert.deepEqual(saved,book);
  assert.equal(medal(c,saved.courses[c.id].best),3);
  for(const [t,x,z] of track){
    const pt=ghostAt(saved.courses[c.id].ghost,t);
    assert.ok(dist(pt,{x,z})<.008);
  }
  const t=run.time;
  run.update(1/30,{throttle:1});
  assert.equal(run.time,t);
});

test('Fixed simulation gives identical motion at 24, 30, 60, 120 and 144 display updates per second',()=>{
  function drive(hz) {
    const run=new Crossing(COURSES[3]);
    for(const control of [{throttle:1},{turn:.4,throttle:.9},{turn:.71,throttle:.5,boost:true},{throttle:0},{throttle:-1}]){
      for(let i=0;i<hz;i++)run.update(1/hz,control);
    }
    return [run.x,run.z,run.h,run.charge,run.time,run.ghost,run.index];
  }
  for(const hz of [30,60,120,144])assert.deepEqual(drive(hz),drive(24));
});
test('Coasting, reverse, boundary and hull impact remain finite, even near the centre of an obstacle',()=>{
  const r=new Crossing(COURSES[0],true);
  r.x=0;r.z=0;r.collide();
  assert.ok(shore(r)>HULL-.001);
  r.x=36;r.z=2;r.collide();
  assert.ok(Math.hypot(r.x,r.z)<SEA_RADIUS+.001);
  const b=r.c.rocks[0];
  r.x=b.x;r.z=b.z;r.collide();
  assert.ok(dist(r,b)>=HULL+b.r-.01);
  r.x=0;r.z=6;r.h=0;
  for(let i=0;i<90;i++)r.update(1/60,{throttle:1});
  assert.ok(r.bumps>=1);
  assert.ok(shore(r)>HULL-.001);
  for(let i=0;i<30;i++)r.update(1/60,{throttle:-1});
  assert.ok(r.vz>0);
  const startSpeed=r.speed;
  for(let i=0;i<70;i++)r.update(1/60,{});
  assert.ok(r.speed<startSpeed*.4);
});
test('Free sailing bottles are collected once and cannot replace a timed record',()=>{
  const r=new Crossing(COURSES[7],true);
  r.x=r.c.bottle.x;r.z=r.c.bottle.z;
  r.update(.21,{});
  assert.deepEqual(r.events,['bottle']);
  assert.ok(r.stowed&&!r.done);
  assert.ok(!markResult(logbook(),r));
  assert.equal(medal(r.c,0),0);
  assert.equal(medal(r.c,100),1);
  assert.equal(medal(r.c,44),2);
  assert.equal(timeText(9.05),'00:09.05');
  assert.equal(timeText(71.47),'01:11.47');
});
test('Malformed ghost locations, invalid ship and bogus time are discarded on import',()=>{
  const src=newBook();
  src.extras.sea={ship:-3,c:66,view:3,courses:[{best:5,ghost:'zzzzzzzz'.repeat(41)},{best:-5,ghost:'<bad>'}]};
  const sea=restoreBook(src).extras.sea;
  assert.ok(!sea.ship&&!sea.c&&!sea.view);
  assert.equal(sea.courses[0].ghost,'');
  assert.equal(sea.courses[1].best,0);
});
