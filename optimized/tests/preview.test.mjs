import test from 'node:test';
import assert from 'node:assert/strict';
import { Trip, BOOK_KEY, par, newBook, restoreBook } from '../../src/trip.mjs';
import { ROUTES } from '../../src/routes.mjs';
import { CELLS, edges, legal, canFly } from '../../src/board.mjs';
import { chooseLanding } from '../../src/landing.mjs';
import { Signpost } from '../../src/signpost.mjs';
import { atDusk } from '../../src/festival.mjs';
import { PALETTES } from '../../src/environment.mjs';
import { guide } from '../../src/views.mjs';

test('The preview ignores shipping settings and restores imported old books without enabling lamps',()=>{
  assert.equal(BOOK_KEY,'keycap-post/preview-book-v1');
  const body=newBook();
  delete body.options.lanterns;
  body.position='TY';
  const normal=restoreBook(body,true);
  assert.equal(normal.options.lanterns,false);
  assert.equal(normal.position,'TY');
  normal.options.lanterns=true;
  assert.deepEqual(restoreBook(normal,true),normal);
  normal.options.lanterns='false';
  assert.equal(restoreBook(normal).options.lanterns,false);
});
test('Night scenery preserves every island layout and every original swatch',()=>{
  const snapshot=JSON.stringify(PALETTES);
  const skies=new Set();
  for(const p of PALETTES){
    const q=atDusk(p,true);
    assert.ok(q.night&&q.lanterns);
    assert.equal(atDusk(p,false),p);
    for(const name of ['width','depth','i','keys','digit','socket','leaf','face','accent'])assert.equal(q[name],p[name]);
    skies.add(q.sky);
  }
  assert.equal(skies.size,8);assert.equal(JSON.stringify(PALETTES),snapshot);
});
test('Every keyboard recommendation in the first tutorial is a legal physical press after detours',()=>{
  const q=[''],seen=new Set();
  while(q.length){
    const path=q.shift(),trip=new Trip(ROUTES[0],path);
    const id=trip.s.at+trip.s.stamp+(path?'':'start');
    if(seen.has(id)||trip.done)continue;
    seen.add(id);
    const html=guide(trip);
    const offered=[...html.matchAll(/<kbd>([A-Z0-9])<\/kbd>/g)];
    assert.ok(offered.length,path);
    for(const [,key] of offered)assert.equal(trip.try(key).fail,undefined,path+' '+key);
    for(const m of edges(trip.b,trip.s))q.push(path+m.k);
  }
  assert.ok(seen.size>24);
});
test('The paper plane can be followed for all letters without consuming any inputs itself',()=>{
  let count=0,glides=0,rides=0;
  for(const b of ROUTES){
    const trip=new Trip(b),sign=new Signpost(trip);
    assert.equal(sign.left,par(b));
    while(!trip.done){
      const {k,fly}=sign.step;
      const path=trip.path,detail=sign.prompt(trip);
      assert.equal(path,trip.path);
      assert.ok(detail.includes('<kbd>'+k+'</kbd>'));
      const m=trip.try(k,fly);
      assert.ok(!m.fail);
      if(m.ride){rides++;assert.ok(detail.includes('<kbd>'+m.s.at+'</kbd>'));}
      if(fly)glides++;
      trip.accept(m);count++;
      const left=sign.left;
      sign.advance(trip,m);
      assert.equal(sign.left,left-1);
      assert.equal(!!sign.step,!trip.done);
    }
    assert.ok(trip.s.stamp);assert.equal(trip.count,par(b));
  }
  assert.deepEqual([count,glides,rides],[326,5,25]);
});
test('Every reachable next input remains selectable with left and right from every other legal input',()=>{
  let checked=0;
  for(const b of ROUTES){
    const trip=new Trip(b),sign=new Signpost(trip);
    while(!trip.done){
      for(const fly of [false,true]){
        if(fly&&!canFly(b,trip.s))continue;
        const keys=legal(b,trip.s,fly).map(m=>m.k).sort((a,c)=>CELLS[a].r-CELLS[c].r||CELLS[a].x-CELLS[c].x);
        if(!keys.length)continue;
        for(const code of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){
          const first=chooseLanding(trip.s.at,keys,'',code);
          assert.ok(keys.includes(first));
          for(const k of keys){
            const next=chooseLanding(trip.s.at,keys,k,code);
            assert.ok(keys.includes(next));
            if(keys.length>1)assert.notEqual(next,k);
          }
        }
        for(const start of keys)for(const direction of ['ArrowLeft','ArrowRight']){
          const visited=new Set();let k=start;
          for(let n=0;n<keys.length;n++){
            visited.add(k);k=chooseLanding(trip.s.at,keys,k,direction);
          }
          assert.equal(k,start);assert.equal(visited.size,keys.length);checked++;
        }
      }
      const m=trip.try(sign.step.k,sign.step.fly);trip.accept(m);sign.advance(trip,m);
    }
  }
  assert.ok(checked>1200);
});
test('A deviation and an undo each replan from the actual bridge, postmark and tide state',()=>{
  let detours=0;
  for(const b of ROUTES){
    const trip=new Trip(b),guide=new Signpost(trip);
    while(!trip.done){
      const first=guide.step;
      const different=edges(b,trip.s).find(m=>m.k!==first.k&&m.s.next<b.mail.length);
      if(different){
        detours++;
        const before=trip.path;
        trip.accept(different);guide.advance(trip,different);
        const expected=trip.hint();
        assert.equal(guide.step?.k,expected?.k);
        assert.equal(guide.step?.fly,expected?.fly);
        assert.ok(trip.undo()&&guide.resume(trip));
        assert.equal(trip.path,before);
        assert.deepEqual(guide.step,first);
      }
      const m=trip.try(first.k,first.fly);trip.accept(m);guide.advance(trip,m);
    }
  }
  assert.ok(detours>180);
});
test('Canceling the guide restores a manually selected glide while it is still available',()=>{
  const trip=new Trip(ROUTES.find(r=>r.spring));
  trip.fly=true;
  const sign=new Signpost(trip);
  trip.fly=false;sign.restore(trip);
  assert.equal(trip.fly,true);
  const m=edges(trip.b,trip.s).find(m=>m.fly);
  trip.accept(m);sign.restore(trip);
  assert.equal(trip.fly,false);
});
