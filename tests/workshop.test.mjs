import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, replay, start, KEYS } from '../src/board.mjs';
import { design, planCode, readCode, examine, preview, keySummary, paint } from '../src/blueprints.mjs';
import { daily, generate, dayIndex, isoDay, localDay } from '../src/puzzles.mjs';
import { freshPlan, dayPlan, restoreLab, noteTrial } from '../src/scrapbook.mjs';
import { newBook, restoreBook, Trip, writeMoves } from '../src/trip.mjs';
import { seeded } from '../src/random.mjs';

test('Daily seed uses calendar dates, including leap days and local midnight',()=>{
  assert.equal(localDay(new Date(2028,1,29,23,59,59)),'2028-02-29');
  assert.equal(isoDay(dayIndex('2028-02-29')+1),'2028-03-01');
  assert.equal(isoDay(dayIndex('2027-12-31')+1),'2028-01-01');
  for(const v of ['2027-02-29','2027-11-31','today',null,'','2030-01'])assert.throws(()=>daily(v));
  const a=daily('2026-12-23');
  assert.equal(planCode(a.map),'KP1-30KZ-YAL-0697INDU8VW-----23-SX-4POBCJ');
  assert.deepEqual(a,daily('2026-12-23'));
});
test('Two years of daily puzzles round-trip through text codes with a working stamped solution',()=>{
  const distinct=new Set(),seen=new Set();
  const base=dayIndex('2026-12-23');
  for(let id=0;id<730;id++){
    const entry=daily(isoDay(base+id));
    const code=planCode(entry.map);
    assert.ok(!distinct.has(code));
    distinct.add(code);
    const d=readCode(code.toLowerCase());
    assert.equal(planCode(d),code);
    seen.add(''+d.c+entry.level);
    const {b,path,issue}=examine(d);
    assert.equal(issue,'');
    assert.ok(path.length>=4);
    const end=replay(b,path).at(-1).s;
    assert.equal(end.next,b.mail.length);
    assert.ok(end.stamp);
  }
  assert.equal(seen.size,24);
});
test('Template examples and custom generation can be solved without an address conflict',()=>{
  for(const {code} of restoreLab().plans){
    const {path}=examine(readCode(code));
    assert.ok(path.length);
  }
  for(let c=0;c<8;c++)for(let d=0;d<3;d++){
    const draft=generate(c,d,c*1321+101+d);
    assert.deepEqual(readCode(planCode(draft)),draft);
    assert.deepEqual(draft,generate(c,d,c*1321+101+d));
  }
});
test('Postal map parser rejects invalid syntax, duplicate assignments, disconnected routes and unpaired devices',()=>{
  for(const v of ['<tag>','KP1-10FY-J-J','KP1-91FY-J','KP1-10FY-JAHA','KP1-10FY-J-------A-00',
    'KP1-10FY-J-----Q','KP1-10FY-J---G','KP1-10FY-J--AQZXCV','KP1-10FY-J--------Q',
    'KP1-10FY-J--------QWQE','KP1-10FY-J--------QQ','KP1-10FY-J-X-------QX',
    'KP1-10FY-J-DGRTCV',undefined,17,{},'KP1-10FY-J'+' '.repeat(200)])assert.throws(()=>readCode(v),String(v));
  const draft=readCode(' KP1-10FY-\nJ---G  ',true);
  assert.ok(examine(draft).issue.includes('灯桥'));
  assert.equal(preview(draft).button,'G');
});
test('Drawing keeps essential keys, rolls away stale arrows, and erases both ends of each portal',()=>{
  let d=design();
  assert.throws(()=>paint(d,'walls','F'));
  assert.throws(()=>paint(d,'erase','Y'));
  assert.throws(()=>paint(d,'glass','J'));
  d=paint(d,'mail','P');d=paint(d,'mail','Z');
  assert.throws(()=>paint(d,'mail','C'));
  d=paint(d,'erase','J');
  assert.equal(d.mail,'PZ');
  d=paint(d,'stamp','P');
  assert.equal(d.stamp,'P');assert.equal(d.mail,'YZ');
  d=paint(d,'portals','A','S');
  d=paint(d,'portals','N','M');
  assert.ok(keySummary(d,'M').includes('N'));
  d=paint(d,'wind','Q','T');
  d=paint(d,'glass','M');
  assert.equal(d.portals,'AS');
  d=paint(d,'walls','T');
  assert.deepEqual(d.wind,{});
  assert.equal(d.glass,'M');
  assert.throws(()=>paint(d,'wind','R','A'));
  d=paint(d,'start','Y');
  assert.equal(d.mail,'FZ');
  assert.equal(d.start,'Y');
});
test('Random editing always leaves a reopenable drawing, including incomplete gates',()=>{
  const rnd=seeded(4444);
  const key=()=>KEYS[Math.floor(rnd()*36)];
  const tools=['start','mail','stamp','wind','portals','button','gate','high','low','walls','glass','erase'];
  let draft=design();
  for(let i=0;i<1800;i++){
    try{draft=paint(draft,tools[Math.floor(rnd()*tools.length)],key(),key());}
    catch{continue;}
    assert.deepEqual(readCode(planCode(draft),true),draft);
  }
});
test('Daily and studio progress are kept separate from the unfinished campaign and other dates',()=>{
  const book=newBook();book.position='TY';book.last=0;
  const lab=book.extras.lab=restoreLab();
  const {map,record}=dayPlan(lab,'2027-03-04');
  const {b,path}=examine(map);
  const trial=new Trip(b,writeMoves(path.slice(0,-1)));
  noteTrial(record,trial);assert.equal(record.position,trial.path);
  const copy=restoreBook(book,true);assert.deepEqual(copy,book);
  noteTrial(record,new Trip(b,writeMoves(path)));
  assert.equal(record.best,record.stamp);assert.equal(record.position,'');
  const slot=lab.plans[0]=freshPlan(design());
  const board=preview(design());
  noteTrial(slot,new Trip(board,writeMoves(solve(board,start(board),false))));
  const best=slot.best;
  noteTrial(slot,new Trip(board,writeMoves(solve(board))));
  assert.equal(slot.best,best);
  assert.ok(slot.stamp);
  assert.equal(book.position,'TY');assert.deepEqual(book.records,{});
  assert.deepEqual(restoreBook(book,true),book);
});
test('Rolling archive has bounded size and ignores broken progress while retaining usable sheets',()=>{
  const lab=restoreLab();
  for(let i=0;i<36;i++)dayPlan(lab,isoDay(dayIndex('2026-11-01')+i));
  assert.equal(Object.keys(lab.dates).length,31);
  lab.plans[1].best='<invalid>';lab.plans[2].code='bad';
  lab.index=-30;
  const clean=restoreLab(lab);
  assert.equal(clean.index,0);assert.equal(clean.plans[1].best,'');
  assert.deepEqual(clean.plans[2],restoreLab().plans[2]);
});
