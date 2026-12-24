import { start, solve, move, replay, complete, edges } from './board.mjs';
import { CITIES, ROUTES } from './routes.mjs';
import { parseSong } from './music.mjs';
import { logbook } from './navigation.mjs';
import { readMoves, writeMoves } from './trail.mjs';
import { restoreLab } from './scrapbook.mjs';
import { validVoice } from './key-voices.mjs';
import { bestOnEachIsland } from './echo-round.mjs';
export { readMoves, writeMoves };

export const BOOK_KEY = 'keycap-post/preview-book-v1';
const shortest = new WeakMap();
export function par(b) {
  if (!shortest.has(b)) shortest.set(b,solve(b)?.length ?? Infinity);
  return shortest.get(b);
}

export class Trip {
  constructor(board, path='') {
    this.b=board;
    this.history=replay(board,readMoves(path));
    this.s=this.history.length?this.history.at(-1).s:start(board);
    this.fly=false;
  }
  get done() {return complete(this.b,this.s);}
  get count() {return this.history.length;}
  get path() {return writeMoves(this.history);}
  get next() {return this.b.mail[this.s.next];}
  get stuck() {return !this.done&&!edges(this.b,this.s).length;}
  try(k,fly=this.fly) {return move(this.b,this.s,k,fly);}
  accept(m) {
    if (m.fail || !m.s) throw Error('Cannot commit a failed step');
    this.history.push(m);
    this.fly=false;
    this.s=m.s;
  }
  undo() {
    this.fly=false;
    if (!this.history.length) return false;
    this.history.pop();
    this.s=this.history.length?this.history.at(-1).s:start(this.b);
    return true;
  }
  hint(withStamp=true) {
    const route=solve(this.b,this.s,withStamp);
    if(route?.length) return {...route[0],remain:route.length,miss:false};
    if(route) return null;
    const alternate=withStamp?solve(this.b,this.s,false):null;
    return alternate?.length?{...alternate[0],remain:alternate.length,miss:true}:null;
  }
}

export const defaultOptions=()=>({
  sound:true,music:true,volume:.56,reduced:false,quality:'high',contrast:false,lanterns:false,scenery:0,voice:-1,
});
const defaultBook=()=>({
  v:1,options:defaultOptions(),records:{},last:0,position:'',ending:false,extras:{},
});
const validId=i=>Number.isInteger(i)&&i>=0&&i<ROUTES.length;
function checkedTrip(i,path) {
  if(!validId(i)) return null;
  try {return new Trip(ROUTES[i],path);} catch {return null;}
}
export function restoreBook(body,strict=false) {
  if(!body || typeof body!=='object'||body.v!==1||!body.records||typeof body.records!=='object') throw Error('这份文件不是《键帽邮局》的存档');
  const book=defaultBook();
  const o=body.options||{};
  for(const k of Object.keys(book.options)) {
    if (typeof book.options[k]==='boolean'&&typeof o[k]==='boolean') book.options[k]=o[k];
  }
  if (Number.isFinite(o.volume)) book.options.volume=Math.min(1,Math.max(0,o.volume));
  if (['low','normal','high','paper'].includes(o.quality)) book.options.quality=o.quality;
  if(validVoice(o.voice))book.options.voice=o.voice;
  if (Number.isInteger(o.scenery)&&o.scenery>=0&&o.scenery<CITIES.length) book.options.scenery=o.scenery;
  for(const b of ROUTES) {
    const record=body.records[b.id];
    if(!record) continue;
    const best=checkedTrip(b.id,record.best);
    const stamp=record.stamp?checkedTrip(b.id,record.stamp):null;
    if (!best?.done||record.stamp&&(!stamp?.done||!stamp?.s.stamp)) {
      if(strict) throw Error('有一段投递记录不完整');
      continue;
    }
    book.records[b.id]={best:best.path,stamp:stamp?.path|| (best.s.stamp?best.path:'')};
  }
  if(validId(body.last)) {
    book.last=body.last;
    const trip=checkedTrip(body.last,body.position||'');
    if (trip&&!trip.done) book.position=trip.path;
  }
  book.ending=!!body.ending&&Object.keys(book.records).length===ROUTES.length;
  if(Number.isInteger(body.extras?.visits)&&body.extras.visits>0&&body.extras.visits<=255)book.extras.visits=body.extras.visits;
  if(body.extras?.sea)book.extras.sea=logbook(body.extras.sea);
  if(body.extras?.lab)book.extras.lab=restoreLab(body.extras.lab);
  if(Array.isArray(body.extras?.echo))book.extras.echo=bestOnEachIsland(body.extras.echo);
  const radio=body.extras?.radio;
  if(radio&&Array.isArray(radio.songs)){
    const songs=[0,1,2].map(i=>parseSong(radio.songs[i]));
    const history=[0,1,2].map(i=>Array.isArray(radio.history?.[i])?
      radio.history[i].slice(-16).map(parseSong).filter(Boolean):[]);
    book.extras.radio={slot:[0,1,2].includes(radio.slot)?radio.slot:0,songs,history};
  }
  return book;
}

export function grade(book,b) {
  const rec=book.records[b.id];
  if (!rec) return 0;
  if (!rec.stamp) return 1;
  return readMoves(rec.stamp).length===par(b)?3:2;
}
export function tally(book) {
  const scores=ROUTES.map(b=>grade(book,b));
  return {routes:scores.filter(n=>n>0).length,stamps:scores.filter(n=>n>=2).length,
    medals:scores.filter(n=>n===3).length,letters:ROUTES.reduce((sum,b)=>sum+(scores[b.id]?b.mail.length:0),0)};
}
export function recordTrip(book,trip) {
  const b=trip.b;
  if (!trip.done||b!==ROUTES[b.id]) return false;
  const before=grade(book,b);
  const rec=book.records[b.id]||{best:'',stamp:''};
  if (!rec.best||readMoves(rec.best).length>trip.count) rec.best=trip.path;
  if (trip.s.stamp&&(!rec.stamp||readMoves(rec.stamp).length>trip.count)) rec.stamp=trip.path;
  book.records[b.id]=rec;
  book.position='';
  book.last=b.id+1<ROUTES.length?b.id+1:ROUTES.find(x=>!book.records[x.id])?.id??0;
  return before<grade(book,b);
}
export function newBook() {return defaultBook();}
export function loadBook() {
  try {
    const raw=localStorage.getItem(BOOK_KEY);
    if(raw) return restoreBook(JSON.parse(raw));
  } catch { /* Storage can be unavailable for a file: URL. Keep the current session usable. */ }
  const book=defaultBook();
  book.options.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  return book;
}
export function save(book) {
  try {localStorage.setItem(BOOK_KEY,JSON.stringify(book));return true;}
  catch {return false;}
}

export const hasEnding=book=>Object.keys(book.records).length===ROUTES.length;
export const showEnding=(book,b)=>hasEnding(book)&&(!book.ending||b.id===ROUTES.length-1);
