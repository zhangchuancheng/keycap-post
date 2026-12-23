import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, solve, replay } from '../src/board.mjs';
import { ROUTES } from '../src/routes.mjs';
import { newBook, restoreBook } from '../src/trip.mjs';
import { BEATS, Transport, preset, pitchText, pitch, tapCell, copySong, parseSong, noteCount, secondsPerStep, songFromTrail } from '../src/music.mjs';
import { Instrument, RATE, encodeWave } from '../src/synth.mjs';

test('Tuned instruments have named pitches across three rows, percussion has no MIDI pitch',()=>{
  assert.equal(pitchText('1',0),'C5');
  assert.equal(pitchText('Q',0),'C4');
  assert.equal(pitchText('A',0),'C2');
  assert.equal(pitch('V',3),null);
  for(let city=0;city<8;city++)for(const k of KEYS)assert.ok(pitchText(k,city));
});
test('Eight original presets each populate four tracks and valid chords',()=>{
  const seen=new Set();
  for(let city=0;city<8;city++) {
    const song=preset(city);
    assert.deepEqual(parseSong(song),song);
    assert.ok(noteCount(song)>20&&noteCount(song)<50);
    seen.add(song.pattern.join(','));
    const score=song.pattern.join('');
    for(const row of ['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'])assert.ok([...row].some(k=>score.includes(k)));
  }
  assert.equal(seen.size,8);
});
test('Every complete itinerary becomes a playable score, including stamp and glide landings',()=>{
  const tunes=new Set();
  for(const b of ROUTES){
    const steps=replay(b,solve(b));
    const song=songFromTrail(b,steps);
    assert.deepEqual(parseSong(song),song);
    assert.equal(song.c,b.c);
    if(steps.length<=16)steps.forEach((m,j)=>assert.ok(song.pattern[Math.floor(j*16/steps.length)].includes(m.k)));
    tunes.add(song.pattern.join('-'));
  }
  assert.equal(tunes.size,24);
});
test('Tapes restore separately, reject malformed notes and trim ancient undo snapshots',()=>{
  const fresh=newBook();
  fresh.extras.radio={slot:1,songs:[preset(2),preset(4),{c:29}],history:[Array(50).fill(preset(1)),[null,{}],null]};
  const radio=restoreBook(fresh).extras.radio;
  assert.equal(radio.slot,1);
  assert.equal(radio.songs[1].c,4);
  assert.equal(radio.songs[2],null);
  assert.equal(radio.history[0].length,16);
  assert.deepEqual(radio.history[1],[]);
});
test('Out of range or malformed saved songs fail validation',()=>{
  const song=preset(0,true);
  assert.equal(parseSong({...song,c:8}),null);
  assert.equal(parseSong({...song,bpm:9}),null);
  assert.equal(parseSong({...song,pattern:[]}),null);
  for(const chord of ['!!!','VV','<script>','ASDF','F2','z',1,null,{}]){
    song.pattern[4]=chord;assert.equal(parseSong(song),null);
  }
});
test('Grid editing toggles, playing overdubs, and changing a copy leaves the source intact',()=>{
  const base=preset(0,true),s=copySong(base);
  for(const k of 'ZQT21F')tapCell(s,4,k);
  assert.equal(s.pattern[4],'12QTFZ');
  assert.equal(tapCell(s,4,'T',true),false);
  tapCell(s,4,'Q');assert.equal(s.pattern[4],'12TFZ');
  tapCell(s,4,'3');tapCell(s,4,'5');
  assert.equal(s.pattern[4],'235TFZ');
  assert.equal(base.pattern[4],'');
  assert.ok(parseSong(s));
});
test('Recording waits for a note, snaps to the closest cell, and closes after one trip',()=>{
  const t=new Transport();
  t.arm(.16);assert.ok(t.armed);
  assert.equal(t.input(1.5,120),0);
  assert.equal(t.input(1.6,120),0);
  assert.equal(t.input(1.64,120),1);
  assert.equal(t.input(5.31,120),15);
  assert.equal(t.input(5.49,120),-1);
  assert.ok(t.advance(5.51,.1,()=>{}));
  assert.ok(t.running&&!t.armed&&!t.recording);
  assert.equal(t.cursor,0);
});
test('Lookahead has no duplicate events, stays on grid across tempo change and skips stale audio',()=>{
  const t=new Transport();t.play(22,100);
  const cells=[];
  const emit=(i,at)=>cells.push([i,at]);
  for(let n=0;n<300;n++)t.advance(22+n*.016,.08,emit);
  assert.equal(cells.length,BEATS+1);
  for(let i=0;i<=BEATS;i++){
    assert.equal(cells[i][0],i%BEATS);
    assert.ok(Math.abs(cells[i][1]-(22+i*.30))<1e-5);
  }
  const old=t.position(27);
  t.changeTempo(27,72);
  assert.ok(Math.abs(old-t.position(27))<.00001);
  const n=cells.length;
  t.advance(627,.1,emit);
  assert.ok(cells.length<=n+1);
  t.stop();assert.equal(t.cursor,-1);
});
test('Every key produces bounded stereo PCM and no clicks at the sample ends',()=>{
  const inst=new Instrument(3);
  for(const k of KEYS){
    const pair=inst.sample(k);
    assert.equal(pair[0].length,pair[1].length);
    assert.ok(pair[0].length>RATE*.3);
    for(const data of pair){
      assert.equal(Math.abs(data[0]),0);
      assert.equal(Math.abs(data.at(-1)),0);
      let level=0,peak=0;
      for(const v of data){level+=v*v;peak=Math.max(peak,Math.abs(v));}
      assert.ok(peak<1&&peak>.035&&Number.isFinite(peak),k+' peak '+peak);
      assert.ok(level>3,k+' signal power '+level);
    }
  }
});
test('Mixed RIFF payload carries stereo 16-bit 44100 Hz and a complete release',()=>{
  const s=preset(5),inst=new Instrument(s.c);
  const [l,r]=inst.mix(s,2);
  const n=Math.ceil(32*RATE*secondsPerStep(s.bpm));
  assert.ok(l.length>=n&&l.length<n+RATE*2);
  const out=encodeWave([l,r]);
  const buf=Buffer.from(out);
  assert.equal(buf.toString('ascii',0,4),'RIFF');
  assert.equal(buf.toString('ascii',8,12),'WAVE');
  assert.equal(buf.readUInt32LE(4),buf.length-8);
  assert.equal(buf.readUInt16LE(20),1);
  assert.equal(buf.readUInt16LE(22),2);
  assert.equal(buf.readUInt32LE(24),44100);
  assert.equal(buf.readUInt16LE(34),16);
  assert.equal(buf.readUInt32LE(40),buf.length-44);
  assert.equal(buf.length,44+l.length*4);
  let max=0,energy=0;
  for(let i=44;i<buf.length;i+=2){const v=buf.readInt16LE(i);max=Math.max(max,Math.abs(v));energy+=v*v;}
  assert.ok(max<31000&&max>21800);
  assert.ok(Math.sqrt(energy/(l.length*2))>650);
});
