import test from 'node:test';
import assert from 'node:assert/strict';
import { Trip, grade, tally, newBook, readMoves, writeMoves, recordTrip, restoreBook, par } from '../src/trip.mjs';
import { solve, start, boardOf, replay, edges } from '../src/board.mjs';
import { ROUTES } from '../src/routes.mjs';

test('Stored controls encode an optional glide on the following physical press',()=>{
  const path='FG^U8^0';
  assert.deepEqual(readMoves(path).filter(m=>m.fly).map(m=>m.k),['U','0']);
  assert.equal(writeMoves(readMoves(path)),path);
  for(const bad of ['x','^^^^','^','Enter','^R^','&','\\','Q'.repeat(4001),null])assert.throws(()=>readMoves(bad));
});

test('A faster clear without postage does not erase a stamped clear',()=>{
  const book=newBook(),b=ROUTES[0];
  assert.equal(grade(book,b),0);
  assert.ok(recordTrip(book,new Trip(b,'GHJ')));
  assert.equal(grade(book,b),1);
  assert.ok(recordTrip(book,new Trip(b,'FT'.slice(1)+'GYUJ')));
  assert.equal(grade(book,b),2);
  assert.ok(recordTrip(book,new Trip(b,'TYHJ')));
  assert.equal(grade(book,b),3);
  assert.ok(!recordTrip(book,new Trip(b,'GHJ')));
  assert.equal(book.records[0].best,'GHJ');
  assert.equal(book.records[0].stamp,'TYHJ');
  assert.deepEqual(restoreBook(JSON.parse(JSON.stringify(book)),true),book);
});
test('Retreat reverses every mechanic, even after loading a half-finished saved trip',()=>{
  for(const b of ROUTES) {
    const trail=solve(b);
    const first=new Trip(b);
    for(const m of trail) {
      const step=first.try(m.k,m.fly);
      const before=JSON.stringify(first.s);
      first.accept(step);
      assert.ok(first.undo());
      assert.equal(JSON.stringify(first.s),before);
      first.accept(step);
      const loaded=new Trip(b,first.path);
      assert.deepEqual(loaded.s,first.s);
    }
    assert.ok(first.done);
    while(first.undo()){ /* empty the history */ }
    assert.equal(first.count,0);
    assert.deepEqual(first.s,start(b));
    assert.ok(!first.stuck);
  }
});
test('The hint given on each turn continues a shortest route all the way to the stamp and the final box',()=>{
  const book=newBook();
  for (const b of ROUTES) {
    const trip=new Trip(b);
    const limit=par(b);
    for(let i=0;i<limit;i++){
      const hint=trip.hint();
      assert.ok(hint&&!hint.miss);
      assert.equal(hint.remain,limit-i);
      trip.accept(trip.try(hint.k,hint.fly));
    }
    assert.ok(trip.s.stamp&&trip.done);
    assert.equal(trip.hint(),null);
    assert.ok(recordTrip(book,trip));
  }
  assert.deepEqual(tally(book),{routes:24,stamps:24,medals:24,letters:55});
  assert.deepEqual(restoreBook(book,true),book);
});
test('Loading progress without an available stamp can recover a direct delivery',()=>{
  const trip=new Trip(boardOf({start:'F',stamp:'P',mail:'G',walls:'0OL'}));
  assert.deepEqual(trip.hint(),{k:'G',fly:false,remain:1,miss:true});
  const jammed=new Trip(boardOf({start:'P',stamp:'F',mail:'G',walls:'0OL'}));
  assert.equal(jammed.hint(),null);
  assert.equal(jammed.stuck,true);
});
test('Imported saves accept verified trails but cannot inject text or impossible rewards',()=>{
  const book=newBook();
  book.records[0]={best:'GHJ',stamp:'GHJ'};
  book.position='<button>bad</button>';
  book.options.sound='on';
  book.options.quality='broken';
  book.options.volume=200;
  book.ending=true;
  const copy=restoreBook(book);
  assert.deepEqual(copy.records,{});
  assert.ok(copy.options.sound);
  assert.equal(copy.options.volume,1);
  assert.equal(copy.options.quality,'high');
  assert.equal(copy.position,'');
  assert.equal(copy.ending,false);
  assert.throws(()=>restoreBook(book,true));
  assert.throws(()=>restoreBook({v:7}));
});
test('Every puzzle can be entered and all valid opening steps are reversible',()=>{
  for(const b of ROUTES) {
    const trip=new Trip(b);
    const options=edges(b,trip.s);
    assert.ok(options.length>0);
    for(const choice of options) {
      trip.accept(choice);
      assert.deepEqual(replay(b,readMoves(trip.path)).at(-1).s,trip.s);
      trip.undo();
      assert.deepEqual(trip.s,start(b));
    }
  }
});
