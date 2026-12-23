import test from 'node:test';
import assert from 'node:assert/strict';
import { originalLine, recipes, keyLine, sixCaps, lineError } from '../src/greeting.mjs';
import { positions, CELLS } from '../src/board.mjs';
import { keepsakeKey } from '../src/keyboard.mjs';
import { ROUTES } from '../src/routes.mjs';

test('Six souvenir legends center the note and reserve edge positions for envelopes',()=>{
  assert.deepEqual(sixCaps('见字如面'),['mail','见','字','如','面','mail']);
  assert.deepEqual(sixCaps('A'),['mail','spot','A','spot','spot','mail']);
  assert.equal(keyLine('  Ｆｊ　２  '),'FJ 2');
  assert.deepEqual(sixCaps('寄一片海给你'),[...'寄一片海给你']);
  for(const s of recipes)assert.equal(lineError(s),'');
});
test('Invalid captions cannot silently print blank keys or overflow the atlas',()=>{
  for(const s of ['','    ','海风来信有七字','<img>','🙂','a\nb','A\u0000B']){
    assert.ok(lineError(s));
    assert.equal(keyLine(s),originalLine);
    assert.equal(sixCaps(s).length,6);
  }
});
test('Special keycaps exist only in the posed photo and do not change a real route',()=>{
  const set={...ROUTES[0],greeting:sixCaps('keys68')};
  assert.deepEqual([...'XCVBNM'].map(k=>keepsakeKey(set,CELLS[k]).letter),[...'KEYS68']);
  for(const cap of positions)assert.equal(keepsakeKey(ROUTES[0],cap),null);
});
