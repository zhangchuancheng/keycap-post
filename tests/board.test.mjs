import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, NEAR, FAR, codeToKey, boardOf, start, obstacle, move, legal, edges, complete, solve, replay } from '../src/board.mjs';
import { CITIES, ROUTES } from '../src/routes.mjs';

test('Every keyboard step has a matching reverse, and distant keys are exactly two hops away', () => {
  assert.deepEqual(NEAR.F, ['R','T','D','G','C','V']);
  assert.equal(KEYS.length, 36);
  for (const k of KEYS) {
    assert.ok(NEAR[k].length >= 2);
    for (const x of NEAR[k]) assert.ok(NEAR[x].includes(k));
    for (const x of FAR[k]) {
      assert.ok(!NEAR[k].includes(x) && x !== k);
      assert.ok(NEAR[k].some(j => NEAR[j].includes(x)));
      assert.ok(FAR[x].includes(k));
    }
  }
});
test('Read physical codes; shortcuts stay outside the playable matrix', () => {
  for (const k of KEYS) assert.equal(codeToKey((isNaN(+k) ? 'Key' : 'Digit') + k), k);
  assert.equal(codeToKey('Numpad0'), '0');
  for (const k of ['Key', 'Space', 'F5', 'Enter', 'KeyCon', 'ShiftLeft', 'Unidentified','Key3'])
    assert.equal(codeToKey(k), null);
});

const simple = fields => boardOf({start:'F', mail:'K', stamp:'Y', ...fields});
test('Broken glass can be restored by undo and never consumes the previous state', () => {
  const b = simple({ glass:'GT' }), prev = Object.freeze(start(b)), g = move(b, prev, 'G').s;
  assert.equal(g.broken, 0);
  const next = move(b, g, 'H').s;
  assert.equal(move(b, next, 'G').fail, 'broken');
  assert.equal(next.broken, 1);
  assert.equal(g.broken, 0);
  assert.ok(move(b, prev, 'G').s);
});
test('Plunger toggles gate and tide alternates only on successful inputs', () => {
  const b = simple({ button:'R', gate:'G', high:'T', low:'D' }), prev = start(b);
  assert.equal(move(b, prev, 'G').fail, 'gate');
  assert.equal(move(b, prev, 'T').fail, 'tide');
  assert.equal(obstacle(b, prev, 'D'), '');
  const next = move(b, prev, 'R').s;
  assert.equal(obstacle(b, next, 'G'), '');
  assert.equal(obstacle(b, next, 'D'), 'tide');
  assert.equal(obstacle(b, next, 'T'), '');
  const back = move(b, next, 'F').s;
  assert.ok(!move(b, back, 'R').s.on);
});
test('Paired terminals and winds are atomic rides, including final delivery', () => {
  const b = simple({ portals:'GO', wind: { I:'K' } });
  const tele = move(b, start(b), 'G');
  assert.equal(tele.ride, 'port');
  assert.equal(tele.s.at, 'O');
  const wind = move(b, tele.s, 'I');
  assert.equal(wind.ride, 'wind');
  assert.ok(complete(b, wind.s));
  assert.equal(legal(b, wind.s).length, 0);
});
test('Gliding can clear a barrier, costs one use and cannot land on an immediate neighbor', () => {
  const b = simple({ spring: true, walls:'TG' }), s = start(b);
  assert.equal(move(b,s,'H').fail, 'far');
  assert.equal(move(b,s,'D',true).fail,'short');
  const air = move(b,s,'H',true).s;
  assert.equal(air.at, 'H');
  assert.equal(move(b,air,'K',true).fail, 'used');
});
test('An isolated player gets a definite negative answer and invalid boards are rejected', () => {
  const b = simple({ walls:'DRTGVC' });
  assert.equal(solve(b), null);
  assert.throws(() => simple({wall:'', glass:'F'}));
  assert.throws(() => simple({portals:'GLM'}));
  assert.throws(() => simple({wind:{A:'X',X:'A'}}));
});
test('Campaign order and stamp detour in route 1', () => {
  assert.equal(ROUTES.length, 24);
  assert.equal(CITIES.length, 8);
  assert.equal(solve(ROUTES[0]).length, 4);
  assert.equal(solve(ROUTES[0],start(ROUTES[0]),false).length,3);
});
for (const [i,b] of ROUTES.entries()) test('Deliver all, including stamp / ' + b.name, () => {
  assert.equal(i, b.id);
  const path = solve(b), direct = solve(b,start(b),false);
  assert.ok(path && direct);
  assert.ok(path.length >= direct.length);
  assert.ok(path.length <= 30 && direct.length >= 3);
  const history = replay(b,path);
  const end = history.at(-1).s;
  assert.equal(end.stamp, true);
  assert.ok(complete(b,end));
  assert.deepEqual(solve(b,end), []);
  assert.equal(end.at,b.mail.at(-1));
  assert.equal(edges(b,end).length,0);
  let current = start(b);
  for (const [index,step] of history.entries()) {
    assert.ok(legal(b,current,step.fly).some(x => x.k === step.k));
    if (index === Math.floor(path.length/2)) assert.equal(solve(b,current).length, path.length - index);
    current = step.s;
  }
});
